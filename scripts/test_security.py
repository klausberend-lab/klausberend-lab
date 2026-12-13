import json
import tempfile
import unittest
from datetime import date, timedelta
from pathlib import Path
from unittest.mock import patch

from scripts import security as guard


class TestPrivacy(unittest.TestCase):
    def setUp(self):
        end = date(2026, 12, 13)
        self.data = {
            "at": "2026-12-13T15:00:00.000Z",
            "repos": 1, "followers": 2, "following": 3,
            "days": [[(end - timedelta(days=364-i)).isoformat(), i % 4]
                     for i in range(365)],
        }

    def encode(self):
        return (json.dumps(self.data, separators=(",", ":")) + "\n").encode()

    def test_calendar(self):
        guard.profile(self.encode())
        self.data["days"][42].append("extra")
        with self.assertRaises(guard.Blocked):
            guard.profile(self.encode())
        self.data["days"][42].pop()
        self.data["days"][1][0] = self.data["days"][0][0]
        with self.assertRaises(guard.Blocked):
            guard.profile(self.encode())

    def test_hidden_data(self):
        with self.assertRaises(guard.Blocked):
            guard.profile(b'{"repos":"extra",' + self.encode()[1:])
        self.data["repoNames"] = ["fixture"]
        with self.assertRaises(guard.Blocked):
            guard.profile(self.encode())

    def test_non_numeric(self):
        for value in (True, "1", -1, 0.1, None):
            self.data["followers"] = value
            with self.assertRaises(guard.Blocked):
                guard.profile(self.encode())

    def test_text(self):
        guard.text_checks(b"account" + b"@users.noreply.github.com")
        for sample in [b"person" + b"@example.invalid", b"/Users" + b"/example/x",
                       b"password" + b"=example-value", b"192.168." + b"10.25",
                       b"github.com/klausberend-lab" + b"/other"]:
            with self.assertRaises(guard.Blocked):
                guard.text_checks(sample)

    def test_real_scanner_with_synthetic_input(self):
        # Assemble an inert fixture in memory. Never print the fixture or the report.
        sample = b"gh" + b"p_" + b"A1bcDEfG9" * 4
        with self.assertRaisesRegex(guard.Blocked, "Gitleaks finding"):
            guard.scan([sample])

    def test_scanner_error_blocks(self):
        with patch.object(guard.subprocess, "run", return_value=guard.subprocess.CompletedProcess([], 2)):
            with patch.object(guard, "scanner", return_value=Path("scanner")):
                with self.assertRaisesRegex(guard.Blocked, "failed"):
                    guard.scan([b"clean"])

    def test_pages_extra_file_and_symlink(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "extra").write_bytes(b"")
            with patch.object(guard, "Path", return_value=root):
                with self.assertRaisesRegex(guard.Blocked, "file list"):
                    guard.pages()
                (root / "alias").symlink_to(root / "extra")
                with self.assertRaisesRegex(guard.Blocked, "symlink"):
                    guard.pages()

    def test_webp_metadata(self):
        def chunk(name, body):
            return name + len(body).to_bytes(4, "little") + body + b"\0" * (len(body) % 2)

        def wrap(parts):
            return chunk(b"RIFF", b"WEBP" + parts)

        header = chunk(b"VP8X", b"\x02"+bytes(9)) + chunk(b"ANIM", bytes(6))
        frame = chunk(b"ANMF", bytes(16) + chunk(b"VP8 ", b"test"))
        guard.animation(wrap(header + frame * 2))
        with self.assertRaises(guard.Blocked):
            guard.animation(wrap(header + frame * 2 + chunk(b"EXIF", b"test")))
        with self.assertRaises(guard.Blocked):
            guard.animation(wrap(header + frame * 2) + b"trailing")
