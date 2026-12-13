"""Local pre-push check and release gate for the public Pixxession profile."""
import hashlib
import io
import json
import os
import platform
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile
import urllib.request
from datetime import datetime, timedelta
from pathlib import Path

HERE = Path(__file__).resolve().parent
VERSION = "8.30.1"
BINARIES = {
    "darwin_arm64": "ba52fb1bfabbcde42f032afad3d6e0b19dff8ed105229a16e7caa338bbc0e84f",
    "linux_x64": "88f91962aa2f93ac6ab281d553b9e125f5197bbbce38f9f2437f7299c32e5509",
}
STATIC = {"docs/.nojekyll", "docs/index.html", "docs/assets/app.js",
          "docs/assets/activity.js", "docs/assets/labs.js"}
SOURCE = STATIC | {"README.md", "SECURITY.md", ".gitignore", "package.json",
                   "package-lock.json", ".github/workflows/profile.yml",
                   "scripts/assets.sha256"}
LIVE = {"docs/live/profile.json", "docs/live/dashboard.webp", "docs/live/stadt.webp"}
NOREPLY = r"(?:users\.)?noreply\.github\.com"
RULES = {
    "email": r"[\w.+-]+@(?!" + NOREPLY + r"(?![\w.-]))[\w.-]+\.[a-z]{2,}",
    "local path": r"/(?:Users|home)/[^/\s]+/|[A-Z]:[\\/]+Users[\\/]",
    "private network": r"\b(?:192\.168|10\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01]))(?:\.\d{1,3}){2}\b",
    "other repository": r"\bgithub\.com/(?:repos/)?klausberend-lab/(?!klausberend-lab(?:[/?#\s\"']|$))[\w.-]+",
    "credential": r"""(?:api[_-]?key|password|passwd|secret|access[_-]?token|auth[_-]?token|github_token)["']?\s*[:=]\s*["']?[\w+/.=-]{6,}|(?:basic|bearer)\s+[a-z0-9._+/=-]{10,}|://[^/\s]+:[^/\s]+@|discord(?:app)?\.com/api/webhooks/""",
}


class Blocked(Exception):
    pass


def require(ok, reason):
    if not ok:
        raise Blocked(reason)


def git(*args):
    return subprocess.check_output(["git", "--no-replace-objects", *args],
                                   stderr=subprocess.DEVNULL)


def guard_dir():
    return Path(git("rev-parse", "--git-common-dir").decode().strip()).resolve() / "profile-guard"


def digest(data):
    return hashlib.sha256(data).hexdigest()


def scanner(install=False):
    target = guard_dir() / "gitleaks"
    arch = platform.system().lower() + "_" + platform.machine().replace("x86_64", "x64")
    require(arch in BINARIES, "unsupported scanner platform")
    if install and not target.exists():
        target.parent.mkdir(exist_ok=True)
        url = (f"https://github.com/gitleaks/gitleaks/releases/download/v{VERSION}/"
               f"gitleaks_{VERSION}_{arch}.tar.gz")
        with urllib.request.urlopen(url, timeout=60) as response:
            with tarfile.open(fileobj=io.BytesIO(response.read()), mode="r:gz") as archive:
                data = archive.extractfile("gitleaks").read()
        require(digest(data) == BINARIES[arch], "scanner integrity")
        target.write_bytes(data)
        target.chmod(0o700)
    require(target.is_file() and digest(target.read_bytes()) == BINARIES[arch],
            "scanner missing or checksum mismatch")
    return target


def scan(files):
    # No raw findings, user-controlled filenames or reports in Actions logs.
    tool = scanner()
    with tempfile.TemporaryDirectory() as tmp:
        for i, data in enumerate(files):
            (Path(tmp) / f"{i}.txt").write_bytes(data)
        result = subprocess.run(
            [str(tool), "dir", "--redact=100", "--ignore-gitleaks-allow",
             "--exit-code=23", "--no-banner", "."], cwd=tmp,
            env={"PATH": os.environ["PATH"], "HOME": tmp},
            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=120)
        require(result.returncode != 23, "Gitleaks finding")
        require(result.returncode == 0, "Gitleaks failed")


def text_checks(data):
    text = data.decode("utf8")
    text = text.replace("noreply@github.com", "github-web-editor")
    require("\x00" not in text, "unexpected binary")
    for kind, pattern in RULES.items():
        require(not re.search(pattern, text, re.I), kind)


def assets():
    approved = {}
    for line in (HERE / "assets.sha256").read_text().splitlines():
        checksum, name = line.split()
        require(re.fullmatch(r"(?:docs/assets|media)/[\w.-]+\.(?:webp|png|woff2)", name)
                and re.fullmatch("[0-9a-f]{64}", checksum), "asset manifest")
        approved.setdefault(name, set()).add(checksum)
    return approved


def history(refs):
    require(git("rev-parse", "--is-shallow-repository").strip() == b"false",
            "full history required")
    approved = assets()
    seen, texts = set(), []
    commits = git("rev-list", *refs).splitlines()
    require(commits, "no commits")
    for sha in commits:
        # Scan the actual commit message and identities, not the working tree.
        meta = git("show", "-s", "--format=%an <%ae>%n%cn <%ce>%n%B", sha)
        for address in git("show", "-s", "--format=%ae%n%ce", sha).decode().splitlines():
            require(address == "noreply@github.com" or
                    re.fullmatch(r"[\w.+-]+@" + NOREPLY, address), "commit email")
        text_checks(meta)
        texts.append(meta)
        for entry in git("ls-tree", "-r", "-z", sha).split(b"\0"):
            if not entry:
                continue
            desc, name = entry.split(b"\t", 1)
            mode, kind, oid = desc.split()
            name = name.decode("utf8")
            require(mode in (b"100644", b"100755") and kind == b"blob", "link or submodule")
            if (name, oid) in seen:
                continue
            seen.add((name, oid))
            require(name in SOURCE or name in approved or
                    re.fullmatch(r"scripts/[a-zA-Z0-9_.-]+\.(?:mjs|py)", name), "unexpected file")
            data = git("cat-file", "blob", oid)
            if name in approved:
                require(digest(data) in approved[name], "unreviewed binary")
            else:
                text_checks(data)
                texts.append(data)
    scan(texts)
    print(f"Profile history passed ({len(commits)} commits, {len(seen)} file versions).")


def profile(data):
    p = json.loads(data)
    require(set(p) == {"at", "repos", "followers", "following", "days"}, "profile fields")
    # Reject duplicate keys, alternate encodings and trailing hidden information.
    require(data == (json.dumps(p, separators=(",", ":")) + "\n").encode(), "noncanonical JSON")
    require(re.fullmatch(r"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z", p["at"]), "timestamp")
    end = datetime.strptime(p["at"], "%Y-%m-%dT%H:%M:%S.%fZ").date()
    require(type(p["days"]) is list and len(p["days"]) == 365, "calendar length")
    counts = [p[k] for k in ("repos", "followers", "following")]
    for i, row in enumerate(p["days"]):
        require(type(row) is list and len(row) == 2 and
                row[0] == (end - timedelta(days=364-i)).isoformat(), "daily fields")
        counts.append(row[1])
    require(all(type(n) is int and 0 <= n < 2**53 for n in counts), "numeric counts")


def chunks(data):
    while data:
        require(len(data) >= 8, "truncated WebP")
        size = int.from_bytes(data[4:8], "little")
        end = 8 + size + size % 2
        require(end <= len(data), "WebP chunk length")
        yield data[:4], data[8:8+size]
        data = data[end:]


def animation(data):
    require(data[:4] == b"RIFF" and data[8:12] == b"WEBP" and
            int.from_bytes(data[4:8], "little") == len(data)-8, "WebP format")
    parts = iter(chunks(data[12:]))
    header, flags = next(parts)
    require(header == b"VP8X" and len(flags) == 10 and flags[0] in (2, 18), "WebP flags")
    name, payload = next(parts)
    require(name == b"ANIM" and len(payload) == 6, "animation header")
    frames = 0
    for name, payload in parts:
        require(name == b"ANMF" and len(payload) > 16, "unexpected image metadata")
        tags = [key for key, _ in chunks(payload[16:])]
        require(tags in ([b"VP8 "], [b"VP8L"], [b"ALPH", b"VP8 "]), "frame metadata")
        frames += 1
    require(frames > 1, "empty animation")


def pages():
    expected = STATIC | LIVE | {p for p in assets() if p.startswith("docs/")}
    root = Path("docs")
    require(root.is_dir() and not root.is_symlink(), "invalid Pages directory")
    files = set()
    for path in root.rglob("*"):
        require(not path.is_symlink(), "symlink in Pages")
        if path.is_dir():
            require(str(path) in ("docs/assets", "docs/live"), "unexpected directory")
            continue
        require(path.is_file() and path.stat().st_nlink == 1, "invalid file")
        files.add(str(path))
    require(files == expected, "Pages file list")
    texts = []
    for name in sorted(files):
        data = Path(name).read_bytes()
        if name not in LIVE:
            require(data == git("show", "HEAD:"+name), "modified static file")
        elif name.endswith(".json"):
            profile(data)
        else:
            animation(data)
        if name in STATIC or name.endswith(".json"):
            text_checks(data)
            texts.append(data)
    scan(texts)
    print("Pages passed (approved files, aggregate data, animation metadata, Gitleaks).")


def install():
    hook = guard_dir().parent / "hooks/pre-push"
    content = """#!/bin/sh
# Local Pixxession guard. Never execute scripts from the checkout on push.
set -eu
dir=$(git rev-parse --git-common-dir)
exec python3 -I "$dir/profile-guard/security.py" pre-push
"""
    require(not hook.is_symlink() and (not hook.exists() or hook.read_text() == content),
            "existing pre-push hook; integrate manually")
    require(subprocess.run(["git", "config", "--get", "core.hooksPath"],
                           stdout=subprocess.DEVNULL).returncode == 1, "custom hooks path")
    scanner(install=True)
    history(["HEAD"])
    for filename in ["security.py", "assets.sha256"]:
        shutil.copyfile(HERE / filename, guard_dir() / filename)
    hook.parent.mkdir(exist_ok=True)
    hook.write_text(content)
    hook.chmod(0o755)
    print("Pre-push guard installed in this repository.")


def main(action):
    if action == "install":
        install()
    elif action == "pre-push":
        tips = []
        for line in sys.stdin:
            _, sha, remote, _ = line.split()
            if sha.strip("0"):
                require(remote.startswith(("refs/heads/", "refs/tags/")), "unexpected ref")
                text_checks(remote.encode())
                require(git("cat-file", "-t", sha).strip() == b"commit", "not a commit")
                tips.append(sha)
        if tips:
            history(tips)
    elif action == "history":
        scanner(install=True)
        history(["HEAD"])
    elif action == "pages":
        pages()
    else:
        raise Blocked("unknown check")


if __name__ == "__main__":
    try:
        main(sys.argv[1])
    except Blocked as error:
        sys.exit(f"Profile check blocked ({error}).")
    except Exception:
        sys.exit("Profile check failed. Check input format, Git history and scanner availability.")
