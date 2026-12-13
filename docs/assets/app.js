import { drawCommand, drawArcade, phaseAt, titles } from "./labs.js";
import { activity, hit, drawDashboard, drawCity } from "./activity.js";
let stats;
const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const roof = new Image(),
  avatar = new Image(),
  dialog = $("dialog"),
  lab = $("#lab"),
  arcade = $("#arcade");
roof.src = "assets/dach.webp";
avatar.src = "assets/logo.png";
const canvases = all("article canvas"),
  contexts = canvases.map((v) => v.getContext("2d", { alpha: false })),
  areas = all("article");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
let time = 0,
  hour = 17.5,
  mode = "fast",
  playing = !reduced,
  last = 0,
  hover = -1,
  pin = -1,
  focus = -1,
  portrait = false,
  tour = -1,
  loaded = false;
const timeZone = new Intl.DateTimeFormat("de-DE", {
  timeZone: "Europe/Berlin",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});
const phases = all("[data-hour]"),
  nav = all("aside nav a");
const paints = ["#ffb285", "#ffe888", "#ff93b9", "#a3adff"];
function pressed(b, v) {
  b.setAttribute("aria-pressed", String(v));
}
function ui() {
  pressed($("#live"), mode === "live");
  pressed($("#fast"), mode === "fast");
  $("#tour").textContent = tour >= 0 ? "Tour beenden" : "Rundgang";
  pressed($("#tour"), tour >= 0);
  $("#play").setAttribute("aria-label", playing ? "Pause" : "Abspielen");
  $("#play").title = playing ? "Pause" : "Abspielen";
  $("#play").classList.toggle("stopped", !playing);
}
let current = -1;
function clock() {
  const h = Math.floor(hour),
    m = Math.floor((hour - h) * 60);
  $("#time").textContent = [h, m]
    .map((x) => String(x).padStart(2, "0"))
    .join(":");
  $("#mode").textContent =
    mode === "fast"
      ? tour >= 0 && tour < 12
        ? "24 h in 12 s"
        : "24 h in 48 s"
      : mode === "live"
        ? "Ortszeit"
        : "Fest eingestellt";
  const phase = phaseAt(hour);
  if (phase !== current) {
    current = phase;
    phases.forEach((v, i) => pressed(v, i === phase));
    document.documentElement.style.setProperty("--phase", paints[phase]);
  }
  $("#hand").style.left = (hour / 24) * 100 + "%";
}
function paint(i) {
  if (!loaded) return;

  const c = contexts[i];
  if (i === 0) drawCommand(c, roof, avatar, time % 12, false, -1, hour);
  if (i === 1 && stats) drawDashboard(c, stats, time);
  if (i === 2 && stats) drawCity(c, stats, time, hover >= 0 ? hover : pin);
  if (i === 3) {
    c.save();
    c.translate(0, -92);
    drawArcade(c, avatar, time % 18, false, focus, portrait);
    c.restore();
  }
}
async function loadStats() {
  try {
    const response = await fetch("live/profile.json", {
      cache: "no-cache",
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw Error("HTTP " + response.status);
    const next = activity(await response.json());
    if (stats?.at !== next.at) {
      hover = pin = -1;
    }
    stats = next;
    const summary =
      stats.total + " Beiträge in 365 Tagen, " + stats.active + " aktive Tage";
    $("#status").textContent =
      "Öffentliches GitHub-Profil · Stand " + stats.updated + " (Karlsruhe)";
    canvases[1].setAttribute(
      "aria-label",
      stats.repos +
        " öffentliche Repositories, " +
        stats.followers +
        " Follower. " +
        summary,
    );
    canvases[2].setAttribute(
      "aria-label",
      summary + ". Tag mit Pfeiltasten oder im Kalender auswählen.",
    );
    paint(1);
    pick();
  } catch {
    $("#status").textContent = stats
      ? "Letzte erfolgreiche Aktualisierung · " + stats.updated
      : "GitHub-Daten momentan nicht verfügbar. Erneuter Versuch in einer Minute.";
  }
  setTimeout(loadStats, stats ? 900000 : 60000);
}
const visible = new Set([0]);
const observer = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    const i = canvases.indexOf(entry.target);
    if (entry.isIntersecting) {
      visible.add(i);
      paint(i);
    } else visible.delete(i);
  }
});
function update() {
  clock();
  visible.forEach(paint);
}
function endTour() {
  if (tour >= 0) {
    tour = -1;
    ui();
  }
}
function setMode(m) {
  endTour();
  mode = m;
  if (mode === "live") localTime();
  if (m !== "fixed") playing = true;
  ui();
  update();
}
function localTime() {
  const [h, m, s] = timeZone.format(new Date()).split(":").map(Number);
  hour = h + m / 60 + s / 3600;
}
phases.forEach(
  (b) =>
    (b.onclick = () => {
      hour = Number(b.dataset.hour);
      setMode("fixed");
    }),
);
$("#fast").onclick = () => setMode("fast");
$("#live").onclick = () => setMode("live");
$("#play").onclick = () => {
  playing = !playing;
  ui();
};
const apps = [lab, arcade];
function openApp(index, action) {
  endTour();
  const frame = apps[index];
  $("#modal-title").textContent = index
    ? "Pixxession Arcade"
    : "Geheimes Pixxession-Labor";
  apps.forEach((f) => {
    f.hidden = f !== frame;
  });
  dialog.showModal();
  const reveal = () => {
    if (!dialog.open || frame.hidden) return;
    const doc = frame.contentDocument;
    if (action === "auto") {
      const playTour = doc.querySelector("#tour");
      if (playTour.hidden) doc.querySelector("#bonus").click();
      if (playTour.getAttribute("aria-pressed") === "true") playTour.click();
      playTour.click();
    }
    if (typeof action === "number")
      doc.querySelectorAll(".tile")[action].click();
    frame.contentWindow.focus();
  };
  if (!frame.hasAttribute("srcdoc")) {
    const html = JSON.parse($(index ? "#arcade-doc" : "#lab-doc").textContent);
    frame.addEventListener(
      "load",
      () => {
        const doc = frame.contentDocument;
        doc.addEventListener(
          "keydown",
          (e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              dialog.close();
            }
          },
          { capture: true },
        );
        const ready = () => {
          if (doc.body.dataset.ready) reveal();
          else if (dialog.open) requestAnimationFrame(ready);
        };
        ready();
      },
      { once: true },
    );
    frame.srcdoc = html.replaceAll("AVATAR_PATH", avatar.src);
  } else reveal();
}
$("#close").onclick = () => dialog.close();
dialog.onclose = () => {
  last = 0;
};
$("#robot").onclick = $("#vault").onclick = () => openApp(0);
const city = canvases[2];
function at(e) {
  const r = city.getBoundingClientRect();

  return stats
    ? hit(
        stats,
        ((e.clientX - r.left) * 1194) / r.width,
        ((e.clientY - r.top) * 631) / r.height,
      )
    : -1;
}
function pick() {
  const i = hover >= 0 ? hover : pin;
  $("#day").textContent =
    i < 0 ? "Wähle einen Tag im Raster" : stats.describe(i);
  paint(2);
}
city.onpointermove = (e) => {
  if (e.pointerType === "touch") return;
  hover = at(e);
  city.style.cursor = hover < 0 ? "default" : "pointer";
  pick();
};
city.onpointerleave = () => {
  hover = -1;
  pick();
};
city.onclick = (e) => {
  pin = pin === at(e) ? -1 : at(e);
  hover = -1;
  pick();
};
city.onkeydown = (e) => {
  const d = { ArrowLeft: -7, ArrowRight: 7, ArrowDown: 1, ArrowUp: -1 }[e.key];
  if (d && stats) {
    e.preventDefault();
    pin = Math.min(
      364,
      Math.max(0, pin < 0 ? (stats.last >= 0 ? stats.last : 364) : pin + d),
    );
    hover = -1;
    pick();
  }
};
const tiles = titles.map((name, i) => {
  const b = document.createElement("button");
  b.className = "tile";
  b.setAttribute("aria-label", name);
  b.onpointerenter = b.onfocus = () => {
    focus = i;
    paint(3);
  };
  b.onpointerleave = b.onblur = () => {
    focus = -1;
    paint(3);
  };
  b.onclick = () => openApp(1, i);
  $("#tiles").append(b);
  return b;
});
function fit() {
  portrait = innerWidth < 620;
  const n = portrait ? 2 : 3,
    w = portrait ? 802 : 1194,
    h = portrait ? 928 : 628;
  canvases[3].width = w;
  canvases[3].height = h;
  tiles.forEach((b, i) =>
    Object.assign(b.style, {
      left: ((24 + (i % n) * 386) / w) * 100 + "%",
      top: ((16 + Math.floor(i / n) * 301) / h) * 100 + "%",
      width: (374 / w) * 100 + "%",
      height: (284 / h) * 100 + "%",
    }),
  );
  paint(3);
  document.documentElement.style.setProperty(
    "--head",
    $("header").offsetHeight + "px",
  );
}
function mark() {
  const i = Math.max(
    0,
    areas.filter((el) => el.getBoundingClientRect().top < innerHeight * 0.42)
      .length - 1,
  );
  nav.forEach((a, j) =>
    a.setAttribute("aria-current", j === i ? "location" : "false"),
  );
}
window.addEventListener("scroll", mark, { passive: true });
nav.forEach((a) => a.addEventListener("click", endTour));
for (const event of ["wheel", "touchstart"])
  window.addEventListener(event, endTour, { passive: true });
window.addEventListener("keydown", (e) => {
  if (
    [
      "ArrowDown",
      "ArrowUp",
      "PageDown",
      "PageUp",
      "Home",
      "End",
      "Escape",
    ].includes(e.key)
  )
    endTour();
});
const schedule = [0, 12, 18, 25, 31];
function guide() {
  const i = schedule.filter((n) => tour >= n).length - 1;
  if (i === 4) {
    openApp(0, "auto");
    return;
  }
  const q = Math.min(1, (tour - schedule[i]) / 1.4);
  const pos = (j) =>
    j === 0
      ? 0
      : areas[j].getBoundingClientRect().top +
        scrollY -
        $("header").offsetHeight -
        18;
  const y =
    i === 0 ? 0 : pos(i - 1) + (pos(i) - pos(i - 1)) * q * q * (3 - 2 * q);
  window.scrollTo(0, y);
}
$("#tour").onclick = () => {
  if (tour >= 0) {
    endTour();
    return;
  }
  mode = "fast";
  playing = true;
  tour = 0;
  hour = 17.5;
  ui();
  guide();
  update();
};
function route() {
  if (!loaded || dialog.open) return;
  const id = location.hash.slice(1);
  if (id === "labor") openApp(0);
  else if (id === "rundgang") $("#tour").click();
  else if (/^demo-[0-5]$/.test(id)) openApp(1, Number(id.at(-1)));
  else if (["profil", "dashboard", "stadt", "experimente"].includes(id)) {
    document.getElementById(id).scrollIntoView({ block: "start" });
  }
}
window.addEventListener("hashchange", route);
function tick(now) {
  if (!last || dialog.open || document.hidden) last = now;
  if (now - last > 31) {
    const dt = Math.min(0.12, (now - last) / 1000);
    last = now;
    if (playing) {
      time += dt;
      if (tour >= 0) {
        tour += dt;
        guide();
      }
      if (mode === "fast")
        hour = (hour + dt * (tour >= 0 && tour < 12 ? 2 : 0.5)) % 24;
      if (mode === "live") localTime();
      update();
    }
  }
  requestAnimationFrame(tick);
}
Promise.all([
  avatar.decode(),
  roof.decode(),
  document.fonts.load("800 32px Orbitron"),
  document.fonts.load('400 28px "Space Mono"'),
  document.fonts.load('400 45px "Jersey 10"'),
])
  .then(() => {
    const profile = $("#avatar").getContext("2d");
    profile.drawImage(avatar, 58, 128, 238, 238, 0, 0, 238, 238);
    loaded = true;
    loadStats();
    canvases.forEach((v, i) => {
      paint(i);
      observer.observe(v);
    });
    fit();
    ui();
    update();
    mark();
    route();
    new ResizeObserver(fit).observe($("header"));
    window.addEventListener("resize", fit);
    requestAnimationFrame(tick);
  })
  .catch((e) => {
    console.error(e);
    $("#mode").textContent = "Fehler beim Laden";
  });
