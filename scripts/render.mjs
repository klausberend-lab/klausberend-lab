import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import { mkdtempSync, writeFileSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { activity, drawDashboard, drawCity } from "../docs/assets/activity.js";
const a = activity(JSON.parse(readFileSync("docs/live/profile.json", "utf8")));
const work = mkdtempSync(join(tmpdir(), "px-stats-"));
for (const font of readdirSync("docs/assets").filter((s) =>
  s.endsWith(".woff2"),
)) {
  if (!GlobalFonts.registerFromPath("docs/assets/" + font)) throw Error(font);
}
for (const [name, draw, height, seconds] of [
  ["dashboard", drawDashboard, 464, 12],
  ["stadt", drawCity, 631, 18],
]) {
  const main = createCanvas(1194, height),
    small = createCanvas(896, Math.round((height * 896) / 1194)),
    ctx = main.getContext("2d"),
    g = small.getContext("2d");
  const files = [];
  for (let n = 0; n < seconds * 4; n++) {
    draw(ctx, a, n / 4);
    g.imageSmoothingQuality = "high";
    g.drawImage(main, 0, 0, small.width, small.height);
    const file = join(work, name + n + ".png");
    writeFileSync(file, small.toBuffer("image/png"));
    files.push(file);
  }
  execFileSync(
    "img2webp",
    [
      "-loop",
      "0",
      "-kmin",
      "0",
      "-lossy",
      "-q",
      "84",
      "-m",
      "3",
      "-d",
      "167",
      ...files,
      "-o",
      "docs/live/" + name + ".webp",
    ],
    { stdio: "inherit" },
  );
}
console.log("Rendered at", work);
