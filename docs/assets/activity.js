const tau = 2 * Math.PI;
const { floor, max, min, sin, cos } = Math;
const fract = (x) => x - floor(x);
const rand = (x) => fract(sin(72.721 * x + 34.63) * 76543.169);
const clamp = (x) => max(0, min(1, x));
const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const cyan = "#32eeff",
  pink = "#ff358d",
  white = "#f3f6ff",
  muted = "#a3afcf";
const hues = ["#1b2840", "#2462ae", "#13ccef", "#9564ff", "#ff358d", "#ffbf67"];
const bright = [
  "#344967",
  "#539cff",
  "#6ffeff",
  "#d296ff",
  "#ff89c0",
  "#fff39b",
];
const level = (n) =>
  n === 0 ? 0 : n <= 2 ? 1 : n <= 5 ? 2 : n <= 8 ? 3 : n <= 12 ? 4 : 5;
function brush(c) {
  const box = (x, y, w, h, col, r = 0) => {
    c.fillStyle = col;
    if (!r) {
      c.fillRect(x, y, w, h);
      return;
    }
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  };
  const line = (x, y, u, v, col, w = 1) => {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.stroke();
  };
  const shape = (pts, col) => {
    c.beginPath();
    for (const [x, y] of pts) c.lineTo(x, y);
    c.closePath();
    c.fillStyle = col;
    c.fill();
  };
  const dot = (x, y, r, col) => {
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.fill();
  };
  const glow = (x, y, r, col, power = 1, scale = 1) => {
    if (power <= 0) return;
    c.save();
    c.globalAlpha *= clamp(power);
    c.globalCompositeOperation = "lighter";
    c.translate(x, y);
    c.scale(scale, 1);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, col);
    g.addColorStop(0.38, col + "5a");
    g.addColorStop(1, col + "00");
    box(-r, -r, r * 2, r * 2, g);
    c.restore();
  };
  const text = (s, x, y, size, col = white, bold = false, align = "left") => {
    c.font = bold
      ? "800 " + size + "px Orbitron,monospace"
      : "400 " + size + 'px "Space Mono",monospace';
    c.fillStyle = col;
    c.textAlign = align;
    c.textBaseline = "middle";
    c.fillText(s, x, y);
  };
  const grad = (y, end, ...cols) => {
    const g = c.createLinearGradient(0, y, 0, end);
    cols.forEach((v, i) => g.addColorStop(i / (cols.length - 1), v));
    return g;
  };
  return { c, box, line, shape, dot, glow, text, grad };
}
function sky({ c, box, line, shape, dot, glow, grad }, f, light) {
  box(
    0,
    90,
    1194,
    410,
    light
      ? grad(90, 372, "#0e3276", "#707ccd", "#ff9d98", "#ffda8b")
      : grad(90, 356, "#070d26", "#1f195a", "#793687", "#fd6993"),
  );
  glow(829, 241, 247, light ? "#ffd06a" : "#ff357b", 0.5, 1.58);
  for (let i = 0; i < 195; i++) {
    const x = rand(i) * 1194,
      y = 95 + rand(i + 442) * 200,
      r = 0.6 + rand(i * 3) * 0.65;
    c.globalAlpha =
      (light ? 0.35 : 1) * (0.57 + 0.43 * cos(i + f * (3 + (i % 6))));
    dot(x, y, r, "#bddfff");
    if (i % 21 === 0) {
      line(x - 4, y, x + 4, y, white);
      line(x, y - 4, x, y + 4, white);
    }
  }
  c.globalAlpha = 1;
  const sy = 220 + 7 * sin(f);
  c.save();
  c.beginPath();
  c.arc(837, sy, 97, 0, tau);
  c.clip();
  const disc = grad(sy - 98, sy + 94, "#fff5b0", "#ffae72", "#ff417f");
  box(735, sy - 98, 204, 85, disc);
  for (let j = 0; j < 10; j++) box(735, sy - 12 + j * 12, 204, 11 - j, disc);
  c.restore();
  for (let j = 0; j < 17; j++) {
    const x = 1490 * fract(rand(j + 43) + f / tau) - 250,
      y = 137 + rand(j + 87) * 156;
    box(x, y, 62 + rand(j) * 162, 1.7, j % 2 ? "#ff8bcd59" : "#a6bdff46");
  }
  for (let k = 0; k < 3; k++) {
    const pts = [[-10, 420]];
    for (let x = -10; x < 1210; x += 5) {
      const u = x + 9 * k * sin(f);
      const y =
        273 +
        k * 24 +
        sin(u * 0.011 - k) * 24 +
        sin(u * 0.025 + k * 3) * 16 +
        cos(u * 0.067 - k) * 4 +
        rand(x + k) * 6;
      pts.push([x, y]);
    }
    pts.push([1210, 420]);
    shape(
      pts,
      (light
        ? ["#7762a3", "#424b91", "#253c76"]
        : ["#562777", "#2c215b", "#171945"])[k],
    );
  }
  for (let i = 0; i < 2; i++) {
    const a = fract(f / tau + i * 0.51);
    if (a < 0.14) {
      const x = 926 - 470 * i - a * 1645,
        y = 82 + a * 870;
      for (let k = 0; k < 34; k++) {
        c.globalAlpha = (1 - k / 34) * sin((a / 0.14) * Math.PI);
        line(
          x + k * 3,
          y - k * 1.6,
          x + k * 3 + 3,
          y - k * 1.6 - 1.6,
          "#a2edff",
          2,
        );
      }
      c.globalAlpha = 1;
      glow(x, y, 9, cyan, sin((a / 0.14) * Math.PI));
    }
  }
}
function city(b, s) {
  const { c, box, line, shape, dot, glow, grad } = b;
  const { f, values, pick, rise, profile } = s;
  sky(b, f, false);
  const tilt = sin(f) * 0.03,
    shift = 7 + sin(f) * 3;
  const project = (x, z) => [
    597 + (x - 26) * (19.7 + 0.17 * z) + (3 - z) * shift,
    351 + z * 13 + tilt * (x - 26) * 19,
  ];
  box(0, 314, 1194, 150, grad(314, 467, "#211d4d", "#0d1533", "#08122c"));
  for (let i = 0; i < 8; i++) {
    const [x, y] = project(-5, i - 0.5),
      [u, v] = project(56, i - 0.5);
    line(x, y, u, v, "#354376", 1.8);
    for (let k = 0; k < 6; k++) {
      const a = fract(((i % 2 ? 1 : -1) * f * 2) / tau + k * 0.166 + i * 0.27);
      line(
        x + (u - x) * a,
        y + (v - y) * a,
        x + (u - x) * a + 14,
        y + (v - y) * a + 14 * tilt,
        i % 2 ? pink : cyan,
        1.6,
      );
    }
  }
  for (let x = 0; x < 54; x++)
    line(...project(x - 0.5, -0.5), ...project(x - 0.5, 6.6), "#384372", 0.9);
  const roofs = [];
  for (let row = 0; row < 7; row++)
    for (let col = 0; col < 53; col++) {
      const i = col * 7 + row,
        n = values[i],
        lvl = level(n),
        a = rise(i);
      const [cx, cy] = project(col, row),
        w = 14 + row * 0.43;
      const x = cx - w * 0.5,
        y = cy + 4;
      const dx = shift * 0.69 - (col - 26) * 0.136,
        dep = 7.8;
      const hue = hues[lvl],
        rim = bright[lvl];
      const hei = (n ? 34 + 150 * Math.sqrt(n / s.peak) : 0) * a,
        top = y - hei;
      const seed = rand(i + 131);
      const side = dx > 0 ? x + w : x;
      if (n == null) {
        roofs.push([cx, cy]);
        continue;
      }
      roofs[i] = [cx + dx * 0.5, top - dep * 0.5];
      if (hei > 1) {
        const wall = grad(top, y, hue + "ac", "#111536", "#090e26");
        box(x, top, w, hei, "#0a142d");
        box(x, top, w, hei, wall);
        shape(
          [
            [side, top],
            [side + dx, top - dep],
            [side + dx, y - dep],
            [side, y],
          ],
          "#0c0b21",
        );
        line(side + dx, top - dep, side + dx, y - dep, hue + "8c", 1);
        if (seed > 0.32) line(x + 1.4, top, x + 1.4, y, rim + "bd", 1.3);
        const floors = floor(hei / 6);
        for (let k = 1; k < floors; k++) {
          const py = y - k * 6;
          if (seed > 0.7) {
            box(x + 3, py, w - 5, 2, k % 4 === 0 ? rim : hue + "bf");
          } else {
            for (let l = 0; l < 3; l++) {
              const p = rand(i * 120 + k * 3 + l);
              if (p > 0.48)
                box(
                  x + 3 + l * 3.8,
                  py,
                  2.4,
                  2.7,
                  p > 0.89 ? "#fff5c3" : rim + "d9",
                );
            }
          }
          if (k % 2 === 0)
            line(
              side + dx * 0.2,
              py - 1,
              side + dx * 0.78,
              py - 5,
              hue + "82",
              1.3,
            );
        }
        if (n >= 8) {
          box(x + 4, top, w * 0.4, hei, "#05103787");
          line(x + w - 1, top, x + w - 1, y, rim, 1);
        }
      }
      const roof = [
        [x, top],
        [x + dx, top - dep],
        [x + w + dx, top - dep],
        [x + w, top],
      ];
      shape(roof, n && a > 0.03 ? rim : "#26385c");
      shape(
        roof.map(([xx, yy]) => [
          cx + dx * 0.5 + (xx - cx - dx * 0.5) * 0.74,
          top - dep * 0.5 + (yy - top + dep * 0.5) * 0.64,
        ]),
        n && a > 0.03 ? hue : "#162139",
      );
      if (n > 0 && hei > 55) {
        const base = cx + dx * 0.5,
          tip = top - 10 - 19 * seed;
        box(base - 3, top - 10, 6, 6, "#1c2050");
        line(base, top - 10, base, tip, rim, 1.5);
        const pulse = 0.5 + 0.5 * sin(f * 16 + i);
        glow(base, tip, 8, hue, pulse);
        dot(base, tip, 1.6, white);
      }
      if ((n > 0 || i === pick || (a > 0 && a < 1)) && n > 0)
        glow(cx, top - 5, 16, hue, 0.45 + 0.25 * sin(f * 7 + i));
    }
  for (let x = 0; x < 1194; x += 48) box(x, 445, 5, 21, "#293660");
  box(0, 451, 1194, 14, "#090d25");
  box(0, 451, 1194, 2, "#36789d");
  const tx = fract((f / tau) * 2 + 0.11) * 1514 - 85;
  for (let i = 0; i < 4; i++) {
    const x = tx - i * 65;
    box(x, 440, 63, 10, "#adb6e5", 3);
    box(x, 441, 62, 7, "#251b5f", 2);
    for (let j = 0; j < 7; j++)
      box(x + j * 8 + 3, 442, 6, 3, i === 3 ? pink : cyan);
    box(x, 448, 61, 1, pink);
  }
  glow(tx + 64, 444, 10, "#56eaff", 1, 3);
  box(0, 464, 1194, 35, "#0d1942");
  const offX = 0,
    offY = -89;
  c.globalAlpha = 0.57;
  for (let y = 0; y < 35; y += 2) {
    c.drawImage(
      c.canvas,
      offX,
      offY + 450 - y * 4,
      1194,
      3,
      sin(y * 0.37 + f * 10) * 3,
      464 + y,
      1194,
      2,
    );
  }
  c.globalAlpha = 1;
  box(0, 464, 1194, 36, grad(464, 500, "#050b2000", "#090e24e0"));
  for (let k = 0; k < 72; k++) {
    const x = rand(k + 5) * 1194,
      y = 465 + rand(k + 317) * 33;
    box(
      x + sin(f * 3 + k) * 4,
      y,
      rand(k) * 18,
      1,
      k % 3 ? "#4bafff76" : "#ff6fb673",
    );
  }
  if (pick >= 0) s.pin(pick, ...roofs[pick]);
}

const dayMs = 86400000;
const stamp = new Intl.DateTimeFormat("de-DE", {
  timeZone: "Europe/Berlin",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
const label = new Intl.DateTimeFormat("de-DE", {
  timeZone: "UTC",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});
const dateLabel = (iso) => label.format(new Date(iso));
const count = (n) => n.toLocaleString("de-DE");
const amount = (n) => count(n) + (n === 1 ? " Beitrag" : " Beiträge");
export function validate(data) {
  const number = (n) => Number.isSafeInteger(n) && n >= 0;
  if (
    !data ||
    Object.keys(data).sort().join(",") !== "at,days,followers,following,repos" ||
    typeof data.at !== "string" ||
    ![data.repos, data.followers, data.following].every(number) ||
    !Array.isArray(data.days) ||
    data.days.length !== 365 ||
    !Number.isFinite(Date.parse(data.at)) ||
    new Date(data.at).toISOString() !== data.at
  )
    throw Error("Invalid profile summary");
  const last = Date.parse(new Date(data.at).toISOString().slice(0, 10));
  data.days.forEach((row, i) => {
    if (
      !Array.isArray(row) || row.length !== 2 ||
      row[0] !== new Date(last + (i - 364) * dayMs).toISOString().slice(0, 10) ||
      !number(row[1])
    )
      throw Error("Invalid daily contribution " + i);
  });
}
export function activity(data) {
  validate(data);
  const { days } = data,
    values = days.map((d) => d[1]),
    active = days.filter((d) => d[1] > 0);
  const peak = max(...values),
    offset = new Date(days[0][0]).getUTCDay();
  const cells = Array(371).fill(null);
  values.forEach((v, i) => (cells[offset + i] = v));
  const recent = active.at(-1),
    best = active.findLast((d) => d[1] === peak);
  const total = values.reduce((n, v) => n + v, 0);
  return {
    ...data,
    values,
    offset,
    cells,
    total,
    active: active.length,
    peak,
    recent,
    best,
    updated: stamp.format(new Date(data.at)) + " Uhr",
    last: recent ? days.indexOf(recent) : -1,
    describe: (i) => dateLabel(days[i][0]) + " · " + amount(values[i]),
  };
}
export function hit(a, x, y) {
  const col = floor((x - 65 + 2) / 20.8),
    row = floor((y - 449 + 2) / 17.6),
    i = col * 7 + row - a.offset;
  return col >= 0 && col < 53 && row >= 0 && row < 7 && i >= 0 && i < 365
    ? i
    : -1;
}
export function drawCity(c, a, seconds, selection = -1) {
  c.save();
  c.translate(0, -89);
  const b = brush(c),
    { box, line, glow, dot, text } = b;
  const f = (seconds * tau) / 18;
  const id = selection >= 0 ? selection : a.last,
    pick = id < 0 ? -1 : id + a.offset;
  box(0, 89, 1194, 631, "#080e20");
  c.save();
  c.beginPath();
  c.rect(0, 89, 1194, 410);
  c.clip();
  city(b, {
    values: a.cells,
    peak: max(1, a.peak),
    f,
    t: seconds,
    pick,
    profile: false,
    rise: (i) => 0.88 + 0.12 * ease(0.5 + 0.5 * sin(f * 2 + i * 0.14)),
    pin: (_, x, y) => {
      const bx = max(180, min(x, 1014)),
        by = max(129, y - 62);
      const color = a.values[id] ? cyan : muted;
      line(x, y, bx, by + 19, color, 1.8);
      glow(x, y, 18, color, 0.85);
      dot(x, y, 4, white);
      c.beginPath();
      c.strokeStyle = color;
      c.arc(x, y, 8 + 7 * fract(seconds), 0, tau);
      c.stroke();
      box(bx - 161, by - 20, 322, 40, color, 8);
      box(bx - 159, by - 18, 318, 36, "#08122c", 7);
      text(a.describe(id), bx, by, 18, white, false, "center");
    },
  });
  c.restore();
  const months = [
    "Jan",
    "Feb",
    "Mär",
    "Apr",
    "Mai",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Okt",
    "Nov",
    "Dez",
  ];
  ["So", "Di", "Do", "Sa"].forEach((v, i) =>
    text(v, 18, 545 + i * 35.2, 16, muted),
  );
  let lastLabel = -100;
  for (let i = 0; i < 365; i++) {
    const j = i + a.offset,
      col = floor(j / 7),
      row = j % 7,
      x = 65 + col * 20.8,
      y = 538 + row * 17.6;
    const d = new Date(a.days[i][0]);
    if ((!i || d.getUTCDate() === 1) && x - lastLabel > 41 && x < 1147) {
      text(months[d.getUTCMonth()], x, 519, 16, muted);
      lastLabel = x;
    }
    if (j === pick) {
      box(x - 2, y - 2, 21, 18, white, 4);
      box(x - 1, y - 1, 19, 16, "#080e20", 4);
    }
    box(x, y, 17, 14, hues[level(a.values[i])], 3);
    if (a.values[i] > 0) glow(x + 9, y + 7, 16, cyan, 0.36 + 0.2 * cos(f * 6));
  }
  line(24, 670, 1170, 670, "#344669");
  text(
    dateLabel(a.days[0][0]) + " – " + dateLabel(a.days.at(-1)[0]),
    24,
    694,
    17,
    muted,
  );
  text(amount(a.total), 461, 694, 20, cyan, false, "center");
  text("Pro Tag", 634, 694, 16, muted);
  ["0", "1–2", "3–5", "6–8", "9–12", "13+"].forEach((s, i) => {
    const x = [728, 788, 868, 954, 1035, 1113][i];
    box(x, 687, 14, 14, hues[i], 3);
    text(s, x + 20, 694, 15, white);
  });
  c.restore();
}

export function drawDashboard(c, a, t) {
  c.save();
  const { box, glow, text, line, grad, dot } = brush(c),
    f = (t * tau) / 12;
  box(0, 0, 1194, 464, "#080f20");
  function panel(x, y, w, h, tint) {
    box(x, y, w, h, "#263950", 14);
    box(x + 1.5, y + 1.5, w - 3, h - 3, grad(y, y + h, tint, "#0a1322"), 13);
  }
  const series = a.values.slice(-28),
    peak = max(1, ...series),
    sum = series.reduce((n, v) => n + v, 0);
  const tiles = [
    ["Öffentliche Repos", a.repos, cyan, "#0c2d3e"],
    ["Follower", a.followers, "#bd98ff", "#291c40"],
    ["Folge ich", a.following, "#ff6fb7", "#301a37"],
  ];
  tiles.forEach(([title, n, col, tint], i) => {
    const x = 24 + 386 * i;
    panel(x, 18, 374, 144, tint);
    text(title, x + 24, 55, 23, white, true);
    text(count(n), x + 23, 112, 48, col, true);
    // Decorative orbital paths are independent of the reported values.
    const cx = x + 306,
      cy = 93;
    glow(cx, cy, 57, col, 0.2);
    for (let j = 0; j < 3; j++) {
      const r = 24 + j * 9,
        u = f * (j + 1) + i + j,
        theta = i * 0.6 + j * 1.04;
      c.beginPath();
      c.ellipse(cx, cy, r, r * 0.49, theta, 0, tau);
      c.strokeStyle = col + "6c";
      c.lineWidth = 1.5;
      c.stroke();
      const px = cx + r * (cos(u) * cos(theta) - 0.49 * sin(u) * sin(theta)),
        py = cy + r * (cos(u) * sin(theta) + 0.49 * sin(u) * cos(theta));
      glow(px, py, 12, col, 0.8);
      dot(px, py, 3, col);
    }
    dot(cx, cy, 6, white);
  });
  panel(24, 180, 616, 226, "#0c2032");
  panel(658, 180, 512, 226, "#191932");
  text("Letzte 28 Tage", 48, 214, 21, white, true);
  text(amount(sum), 616, 214, 21, cyan, false, "right");
  const base = 358;
  for (let j = 0; j < 3; j++)
    line(49, base - j * 49, 614, base - j * 49, "#24384f");
  series.forEach((n, j) => {
    const x = 50 + j * 20.1,
      h = (98 * n) / peak;
    if (n) {
      box(
        x,
        base - h,
        14,
        h,
        grad(
          base - h,
          base,
          j === 27 ? pink : cyan,
          j === 27 ? "#92235e" : "#1261a3",
        ),
        2,
      );
      glow(
        x + 7,
        base - h,
        15,
        j === 27 ? pink : cyan,
        0.36 + 0.2 * sin(f * 3 + j),
      );
      if (n === peak)
        text(count(n), x + 7, base - h - 14, 16, white, false, "center");
    } else box(x, base - 3, 14, 3, "#38516a", 1);
  });
  const sweep = 50 + 557 * fract(t / 6);
  glow(sweep, base, 12, cyan, 0.54);
  dot(sweep, base, 2, cyan);
  if (!sum)
    text(
      "Keine Beiträge in diesem Zeitraum",
      332,
      308,
      20,
      muted,
      false,
      "center",
    );
  [0, 7, 14, 21, 27].forEach((j) =>
    text(
      dateLabel(a.days[j + 337][0]).slice(0, 6),
      j === 27 ? 616 : 49 + j * 20.1,
      383,
      16,
      muted,
      false,
      j === 27 ? "right" : "left",
    ),
  );
  text("Letzte 365 Tage", 682, 214, 21, white, true);
  text(amount(a.total), 1146, 214, 21, cyan, false, "right");
  [
    ["Aktive Tage", count(a.active)],
    ["Zuletzt aktiv", a.recent ? dateLabel(a.recent[0]) : "–"],
    ["Tagesrekord", a.best ? amount(a.peak) : "–"],
  ].forEach(([s, v], i) => {
    const y = 263 + i * 52;
    line(682, y - 25, 1146, y - 25, "#2a3353");
    text(s, 682, y, 20, muted);
    text(v, 1146, y, 21, white, false, "right");
  });
  text("github.com/klausberend-lab", 26, 435, 18, muted);
  text(
    "Stand in Karlsruhe · " + a.updated,
    1168,
    435,
    18,
    muted,
    false,
    "right",
  );
  c.restore();
}
