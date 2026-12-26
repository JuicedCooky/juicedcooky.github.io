// Orbit slingshot: input, drawing and readouts. The physics is in physics.js.
import {
  G, DT, KINDS, LIMITS, HORIZON, isHole, captureDistance, makeBody, makeWorld, cloneWorld, step, load, STRENGTH, centreOfMass, zeroDrift, separate, circularSpeed, classify,
} from "./physics.js?v=20261226-3";

const $ = (id) => document.getElementById(id);
const canvas = $("orbit-canvas");
const ctx = canvas.getContext("2d");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const VIEW = 330;                 // world units from the centre to the nearest canvas edge at zoom 1
const PULL_POWER = 3;             // launch speed per unit of pull
const MAX_PULL = 210;
const THIRD_DISTANCE = 300;       // far enough for a few passes before anything collides
const SLOW = 0.1;                 // clock speed during a hard hit
const FRACTURE_TIME = 0.7;        // seconds a failing body spends cracking before it bursts
const TRAIL_TIME = 7;

const COLORS = { star: "#ffc978", planet: "#7cc4ff", third: "#d3a6ff" };
const TRAIL = { star: "255,201,120", planet: "124,196,255", third: "211,166,255" };
// Stress contours, as fractions of breaking strength.
const LEVELS = [
  [0.08, "#23509b"], [0.16, "#1f8fb5"], [0.3, "#4fc08d"], [0.5, "#f2d64b"], [0.75, "#f28a30"], [1.05, "#e8384f"],
];

const ORDER = ["star", "third", "planet"];
const DEFAULTS = Object.fromEntries(ORDER.map((id) => [id, { ...KINDS[id] }]));
let speed = 1;

let world, carry = 0, time = 0, chaos = false, paused = false, visible = true;
let aim = null;                   // { start, now, preview } while a shot is being lined up
let trails = {}, stress = {}, cracks = {}, breaking = {}, debris = [], lost = new Set();
let eaten = new Set(), ghosts = [];   // black hole victims, and their last moments
let camera = { x: 0, y: 0, zoom: 1 };
let size = { w: 0, h: 0, dpr: 1 };
let slowFor = 0, shake = 0, message = "";

const get = (id) => world.bodies.find((b) => b.id === id);

/* ---------- Setting up ---------- */

function add(body) {
  world.bodies = world.bodies.filter((b) => b.id !== body.id);
  for (const [key, c] of world.contacts) if (c.a.id === body.id || c.b.id === body.id) world.contacts.delete(key);
  world.bodies.push(body);
  world.bodies.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
  world.ready = false;
  trails[body.id] = [];
  stress[body.id] = {};
  cracks[body.id] = [];
  delete breaking[body.id];
  lost.delete(body.id);
  eaten.delete(body.id);
}

function reset() {
  world = makeWorld();
  trails = {}; stress = {}; cracks = {}; breaking = {}; debris = [];
  lost = new Set();
  eaten = new Set();
  ghosts = [];
  slowFor = shake = 0;
  message = "";
  camera = { x: 0, y: 0, zoom: 1 };
  add(makeBody("star", 0, 0));
  if (chaos) addThird();
}

function addThird() {
  const star = get("star"), planet = get("planet");
  // Start on the far side of the star from the planet, on what would be a circular orbit.
  const angle = planet ? Math.atan2(star.y - planet.y, star.x - planet.x) : Math.PI;
  const speed = circularSpeed("star", "third", THIRD_DISTANCE);
  add(makeBody(
    "third",
    star.x + Math.cos(angle) * THIRD_DISTANCE, star.y + Math.sin(angle) * THIRD_DISTANCE,
    star.vx - Math.sin(angle) * speed, star.vy + Math.cos(angle) * speed,
  ));
  zeroDrift(world);
}

// Put back any body that was destroyed, so there is always something to shoot at.
function restock() {
  if (!get("star") || (chaos && !get("third"))) reset();
}

function launch(x, y, vx, vy) {
  const star = get("star");
  add(makeBody("planet", x, y, vx + star.vx, vy + star.vy));
  zeroDrift(world);
  message = "";
  setPaused(false);
}

function launchCircular() {
  restock();
  const r = Math.max(180, KINDS.star.radius + KINDS.planet.radius + 30);
  launchFrom(r, 0, 0, -circularSpeed("star", "planet", r));
}

// Launch relative to the star, turned so the planet starts on the side away from the third body.
function launchFrom(x, y, vx, vy) {
  const star = get("star"), third = get("third");
  const a = third ? Math.atan2(star.y - third.y, star.x - third.x) : 0;
  const c = Math.cos(a), s = Math.sin(a);
  launch(star.x + x * c - y * s, star.y + x * s + y * c, vx * c - vy * s, vx * s + vy * c);
}

/* ---------- Each frame ---------- */

function advance(seconds) {
  for (const id in stress) {
    for (const key in stress[id]) {
      const s = stress[id][key];
      s.force *= Math.exp(-seconds / 0.8);
      if (load(KINDS[id], s.force) < 0.02) delete stress[id][key];
    }
  }
  slowFor = Math.max(0, slowFor - seconds);
  shake *= Math.exp(-seconds * 7);
  for (const c of world.contacts.values()) {
    if (Math.max(load(c.a, c.force), load(c.b, c.force)) > 0.25) slowFor = Math.max(slowFor, 0.12);
  }
  const rate = slowFor > 0 || Object.keys(breaking).length ? Math.min(SLOW, speed) : speed;
  carry += seconds * rate;
  while (carry >= DT) {
    carry -= DT;
    time += DT;
    const ended = step(world);
    for (const c of world.contacts.values()) {
      record(c.a, c, 1);
      record(c.b, c, -1);
      if (!c.felt && Math.max(load(c.a, c.force), load(c.b, c.force)) > 0.25) {
        c.felt = true;
        slowFor = 0.35;
        carry = Math.min(carry, seconds * SLOW);   // slow down now, not next frame
        if (!reduceMotion) shake = 5;
      }
    }
    for (const c of ended) { crack(c.a, c, 1); crack(c.b, c, -1); }
    for (const b of world.bodies) {
      if (b.broken && !breaking[b.id]) {
        breaking[b.id] = { left: FRACTURE_TIME };
        const c = [...world.contacts.values()].find((k) => k.a === b || k.b === b) || ended.find((k) => k.a === b || k.b === b);
        if (c) crack(b, c, c.a === b ? 1 : -1, 1.6);
      }
    }
    for (const b of world.bodies.filter((k) => k.swallowed)) swallow(b);
    moveDebris(DT);
  }

  for (const g of ghosts) g.left -= seconds * Math.max(1, speed);
  ghosts = ghosts.filter((g) => g.left > 0);
  for (const b of world.bodies) {
    // Bodies near a black hole are strained by it: stretched, and stressed on the near side.
    const h = nearestHole(b);
    b.tide = h ? Math.max(0, 1 - (Math.hypot(h.x - b.x, h.y - b.y) - captureDistance(b)) / 150) : 0;
    if (!b.tide) continue;
    b.tideAngle = Math.atan2(h.y - b.y, h.x - b.x);
    stress[b.id][h.id] = { force: b.tide ** 2 * STRENGTH * 2 * b.radius, angle: b.tideAngle - b.angle };
  }

  for (const id in breaking) {
    breaking[id].left -= seconds;
    if (breaking[id].left <= 0) burst(id);
  }
  for (const id in cracks) for (const c of cracks[id]) c.grown = Math.min(1, c.grown + seconds * 3);

  for (const b of world.bodies) {
    const t = trails[b.id];
    const last = t[t.length - 1];
    if (!last || Math.hypot(b.x - last.x, b.y - last.y) > 3) t.push({ x: b.x, y: b.y, t: time });
    while (t.length && time - t[0].t > TRAIL_TIME) t.shift();
  }
  for (const id of lost) {
    const t = trails[id];
    while (t?.length && time - t[0].t > TRAIL_TIME) t.shift();
  }
  followCamera(seconds);
}

// Remember the strongest recent force on a body so the stress stays readable after a brief hit.
function record(body, c, side) {
  const other = side === 1 ? c.b.id : c.a.id;
  const s = (stress[body.id][other] ||= { force: 0, angle: 0 });
  if (c.force >= s.force) {
    s.force = c.force;
    s.angle = Math.atan2(c.ny * side, c.nx * side) - body.angle;   // turns with the body
  }
}

function crack(body, c, side, boost = 1) {
  const l = load(body, c.peak);
  if (l < 0.15) return;
  const from = Math.atan2(c.ny * side, c.nx * side) - body.angle;
  const count = Math.min(9, 2 + Math.round(l * 5 * boost));
  for (let i = 0; i < count; i++) {
    let a = from + Math.PI + ((i + 0.5) / count - 0.5) * 2.3;
    let x = Math.cos(from), y = Math.sin(from);
    const points = [[x, y]];
    const segments = 3 + Math.round(Math.min(1, l) * 5 * boost);
    for (let k = 0; k < segments; k++) {
      a += (Math.random() - 0.5) * 0.9;
      x += Math.cos(a) * 0.2;
      y += Math.sin(a) * 0.2;
      if (Math.hypot(x, y) > 1) break;
      points.push([x, y]);
    }
    if (points.length > 1) cracks[body.id].push({ points, grown: 0 });
  }
  if (cracks[body.id].length > 60) cracks[body.id].splice(0, cracks[body.id].length - 60);
}

function nearestHole(b) {
  if (b.hole) return null;
  const from = (h) => Math.hypot(h.x - b.x, h.y - b.y);
  return world.bodies.filter((h) => h.hole).sort((p, q) => from(p) - from(q))[0];
}

function dropContacts(id) {
  for (const [key, c] of world.contacts) if (c.a.id === id || c.b.id === id) world.contacts.delete(key);
}

function swallow(b) {
  const h = get(b.swallowed);
  // The hole takes on the victim's momentum, so it doesn't coast away after its last meal.
  const m = h.mass + b.mass;
  h.vx = (h.vx * h.mass + b.vx * b.mass) / m;
  h.vy = (h.vy * h.mass + b.vy * b.mass) / m;
  world.bodies = world.bodies.filter((k) => k !== b);
  dropContacts(b.id);
  zeroDrift(world);
  delete breaking[b.id];
  world.ready = false;
  lost.add(b.id);
  eaten.add(b.id);
  ghosts.push({ id: b.id, host: h.id, radius: b.hole ? HORIZON : b.radius, dx: b.x - h.x, dy: b.y - h.y, left: 0.6 });
  message = b.hole ? "Black holes merged" : `${KINDS[b.id].name} swallowed`;
  if (!reduceMotion) shake = 6;
}

function burst(id) {
  const b = get(id);
  delete breaking[id];
  if (!b) return;
  const pieces = Math.round(b.radius * 0.9);
  for (let i = 0; i < pieces; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * b.radius * 0.85;
    const out = 40 + Math.random() * 190;
    const s = b.radius * (0.1 + Math.random() * 0.17);
    debris.push({
      x: b.x + Math.cos(a) * r, y: b.y + Math.sin(a) * r,
      vx: b.vx + Math.cos(a) * out, vy: b.vy + Math.sin(a) * out,
      angle: a, spin: (Math.random() - 0.5) * 12, life: 2.5 + Math.random() * 2.5, color: COLORS[id],
      shape: [0, 1, 2, 3, 4].map((k) => {
        const t = (k / 5) * Math.PI * 2, q = s * (0.6 + Math.random() * 0.6);
        return [Math.cos(t) * q, Math.sin(t) * q];
      }),
    });
  }
  world.bodies = world.bodies.filter((k) => k !== b);
  for (const [key, c] of world.contacts) if (c.a === b || c.b === b) world.contacts.delete(key);
  world.ready = false;
  lost.add(id);
  message = `${KINDS[id].name} destroyed`;
  if (!reduceMotion) shake = 8;
}

// Debris feels gravity but is too light to pull back, and burns up when it lands.
function moveDebris(dt) {
  for (const d of debris) {
    for (const b of world.bodies) {
      const dx = b.x - d.x, dy = b.y - d.y, r2 = dx * dx + dy * dy;
      if (r2 < (b.hole ? HORIZON : b.radius * 0.9) ** 2 && !breaking[b.id]) d.life = 0;
      const k = (G * b.mass) / Math.pow(r2 + 100, 1.5);
      d.vx += dx * k * dt;
      d.vy += dy * k * dt;
    }
    d.x += d.vx * dt; d.y += d.vy * dt; d.angle += d.spin * dt;
    d.life -= dt;
  }
  if (debris.some((d) => d.life <= 0)) debris = debris.filter((d) => d.life > 0);
}

function followCamera(seconds) {
  if (!world.bodies.length) return;
  const c = centreOfMass(world.bodies);
  const ease = 1 - Math.exp(-seconds * 3);
  camera.x += (c.x - camera.x) * ease;
  camera.y += (c.y - camera.y) * ease;
  const halfW = size.w / 2 / baseScale(), halfH = size.h / 2 / baseScale();
  let zoom = 1;
  for (const b of world.bodies) {
    zoom = Math.min(zoom, halfW / (Math.abs(b.x - c.x) + b.radius + 20), halfH / (Math.abs(b.y - c.y) + b.radius + 20));
  }
  camera.zoom += (Math.max(0.3, zoom) - camera.zoom) * ease;
}

/* ---------- Drawing ---------- */

const baseScale = () => Math.min(size.w, size.h) / 2 / VIEW;

function resize() {
  const box = canvas.getBoundingClientRect();
  size = { w: box.width, h: box.height, dpr: Math.min(2, window.devicePixelRatio || 1) };
  canvas.width = Math.round(size.w * size.dpr);
  canvas.height = Math.round(size.h * size.dpr);
}

const STARS = Array.from({ length: 130 }, () => [Math.random(), Math.random(), 0.4 + Math.random() * 0.9, 0.15 + Math.random() * 0.5]);

function draw() {
  const scale = baseScale() * camera.zoom;
  ctx.setTransform(size.dpr, 0, 0, size.dpr, 0, 0);
  ctx.fillStyle = "#0b1118";
  ctx.fillRect(0, 0, size.w, size.h);
  const holes = world.bodies.filter((b) => b.hole).map((b) => [
    size.w / 2 + (b.x - camera.x) * scale, size.h / 2 + (b.y - camera.y) * scale,
  ]);
  for (const [x, y, r, o] of STARS) {
    let sx = x * size.w, sy = y * size.h;
    for (const [hx, hy] of holes) {
      // Gravitational lensing: light passing a point mass appears pushed out from it.
      const d = Math.hypot(sx - hx, sy - hy) || 1;
      const k = (1 + Math.sqrt(1 + (4 * (HORIZON * 3 * scale) ** 2) / (d * d))) / 2;
      sx = hx + (sx - hx) * k;
      sy = hy + (sy - hy) * k;
    }
    ctx.fillStyle = `rgba(227,233,239,${o})`;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, 7);
    ctx.fill();
  }
  ctx.translate(size.w / 2 + (Math.random() - 0.5) * shake, size.h / 2 + (Math.random() - 0.5) * shake);
  ctx.scale(scale, scale);
  ctx.translate(-camera.x, -camera.y);

  ctx.lineCap = ctx.lineJoin = "round";
  for (const id in trails) drawTrail(id, scale);
  if (aim) drawAim(scale);
  for (const b of world.bodies) if (!b.hole) drawBody(b, scale);
  for (const g of ghosts) drawGhost(g);
  for (const b of world.bodies) if (b.hole) drawHole(b, scale);
  for (const d of debris) {
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.rotate(d.angle);
    ctx.globalAlpha = Math.min(1, d.life);
    ctx.fillStyle = d.color;
    ctx.beginPath();
    for (const [x, y] of d.shape) ctx.lineTo(x, y);
    ctx.fill();
    ctx.restore();
  }
}

function drawTrail(id, scale) {
  const t = trails[id];
  ctx.lineCap = "butt";          // round ends would overlap and show as dots
  ctx.lineWidth = 2 / scale;
  for (let i = 1; i < t.length; i++) {
    const fresh = 1 - (time - t[i].t) / TRAIL_TIME;
    ctx.strokeStyle = `rgba(${TRAIL[id]},${(0.75 * fresh * fresh).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(t[i - 1].x, t[i - 1].y);
    ctx.lineTo(t[i].x, t[i].y);
    ctx.stroke();
  }
}

function drawHole(b, scale) {
  const spin = reduceMotion ? 0 : time * 2.5;
  ctx.save();
  ctx.translate(b.x, b.y);
  const glow = ctx.createRadialGradient(0, 0, HORIZON, 0, 0, HORIZON * 3.4);
  glow.addColorStop(0, `rgba(${TRAIL[b.id]},0.55)`);
  glow.addColorStop(0.35, `rgba(${TRAIL[b.id]},0.18)`);
  glow.addColorStop(1, `rgba(${TRAIL[b.id]},0)`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, HORIZON * 3.4, 0, 7);
  ctx.fill();
  // Streaks of the disc, the inner ones turning faster.
  ctx.lineCap = "round";
  for (let i = 0; i < 9; i++) {
    const r = HORIZON * (1.25 + i * 0.17), a = i * 2.4 + spin * (10 / (i + 5));
    ctx.strokeStyle = i % 3 ? `rgba(${TRAIL[b.id]},${0.75 - i * 0.07})` : `rgba(255,255,255,${0.7 - i * 0.07})`;
    ctx.lineWidth = HORIZON * 0.09;
    ctx.beginPath();
    ctx.arc(0, 0, r, a, a + 2.2);
    ctx.stroke();
  }
  ctx.fillStyle = "#000";
  ctx.beginPath();
  ctx.arc(0, 0, HORIZON, 0, 7);
  ctx.fill();
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 1.8 / scale;
  ctx.stroke();
  ctx.restore();
}

// A swallowed body, drawn as a thinning thread winding into the hole.
function drawGhost(g) {
  const h = get(g.host);
  if (!h) return;
  const f = g.left / 0.6, turn = (1 - f) * 2.5;
  ctx.save();
  ctx.translate(h.x, h.y);
  ctx.rotate(Math.atan2(g.dy, g.dx) + turn);
  ctx.translate(Math.hypot(g.dx, g.dy) * f, 0);
  ctx.scale(g.radius * f * 1.6, g.radius * f * f * 0.5);
  ctx.fillStyle = COLORS[g.id];
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, 7);
  ctx.fill();
  ctx.restore();
}

function drawBody(b, scale) {
  const R = b.radius;
  const marks = Object.values(stress[b.id]);
  ctx.save();

  if (b.id === "star") {
    const glow = ctx.createRadialGradient(b.x, b.y, R * 0.9, b.x, b.y, R * 1.7);
    glow.addColorStop(0, "rgba(255,201,120,0.28)");
    glow.addColorStop(1, "rgba(255,201,120,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(b.x, b.y, R * 1.7, 0, 7);
    ctx.fill();
  }

  // Touching bodies are cut along the line where they meet, so they look pressed flat.
  for (const c of world.contacts.values()) {
    if (c.a !== b && c.b !== b) continue;
    const o = c.a === b ? c.b : c.a;
    const d = Math.hypot(o.x - b.x, o.y - b.y);
    const face = (d * d + R * R - o.radius ** 2) / (2 * d);
    ctx.translate(b.x, b.y);
    const a = Math.atan2(o.y - b.y, o.x - b.x);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.rect(-R * 4, -R * 4, R * 4 + face, R * 8);
    ctx.rotate(-a);
    ctx.translate(-b.x, -b.y);
    ctx.clip();
  }

  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  const main = marks.reduce((m, s) => (!m || s.force > m.force ? s : m), null);
  if (b.tide) {
    const q = 1 + b.tide ** 2 * 0.9;
    ctx.rotate(b.tideAngle - b.angle);
    ctx.scale(q, 1 / q);
    ctx.rotate(b.angle - b.tideAngle);
  } else if (main) {
    // Squash toward the contact (exaggerated), keeping the contact point where it is.
    const q = Math.min(0.16, load(b, main.force) * 0.14);
    ctx.rotate(main.angle);
    ctx.translate(R * q, 0);
    ctx.scale(1 - q, 1 + q * 0.7);
    ctx.rotate(-main.angle);
  }

  ctx.beginPath();
  ctx.arc(0, 0, R, 0, 7);
  ctx.fillStyle = COLORS[b.id];
  ctx.fill();
  ctx.save();
  ctx.clip();

  // Under a point load the lines of equal stress are circles touching the contact point,
  // with diameter 2F / (π × stress). These are the fringes seen in photoelastic tests.
  for (const [level, color] of LEVELS) {
    for (const s of marks) {
      const r = load({ radius: 0.5 }, s.force) / (Math.PI * level);
      if (r < 0.8) continue;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(Math.cos(s.angle) * (R - r), Math.sin(s.angle) * (R - r), r, 0, 7);
      ctx.fill();
    }
  }

  ctx.lineCap = "round";
  ctx.strokeStyle = "#0b1118";
  ctx.lineWidth = Math.max(1.2 / scale, R * 0.045);
  for (const c of cracks[b.id]) {
    const shown = c.grown * (c.points.length - 1);
    ctx.beginPath();
    c.points.forEach(([x, y], i) => {
      if (i <= shown) ctx.lineTo(x * R, y * R);
      else if (i - 1 < shown) {
        const [px, py] = c.points[i - 1], f = shown - (i - 1);
        ctx.lineTo((px + (x - px) * f) * R, (py + (y - py) * f) * R);
      }
    });
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 1.2 / scale;
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, 7);
  ctx.stroke();
  ctx.restore();
}

function drawAim(scale) {
  const { start, now, preview } = aim;
  ctx.lineCap = "round";
  ctx.setLineDash([5 / scale, 6 / scale]);
  ctx.lineWidth = 1.8 / scale;
  ctx.strokeStyle = preview.hit ? "#ff7a8f" : "#e3e9ef";
  ctx.beginPath();
  for (const [x, y] of preview.path) ctx.lineTo(x, y);
  ctx.stroke();
  ctx.setLineDash([]);
  if (preview.hit) {
    const [x, y] = preview.path[preview.path.length - 1], k = 6 / scale;
    ctx.beginPath();
    ctx.moveTo(x - k, y - k); ctx.lineTo(x + k, y + k);
    ctx.moveTo(x + k, y - k); ctx.lineTo(x - k, y + k);
    ctx.stroke();
  }
  ctx.strokeStyle = COLORS.planet;
  ctx.lineWidth = 3 / scale;
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  ctx.lineTo(now.x, now.y);
  ctx.stroke();
  ctx.fillStyle = COLORS.planet;
  ctx.beginPath();
  ctx.arc(start.x, start.y, KINDS.planet.radius, 0, 7);
  ctx.fill();
}

/* ---------- Aiming ---------- */

function toWorld(e) {
  const box = canvas.getBoundingClientRect();
  const s = baseScale() * camera.zoom;
  return { x: (e.clientX - box.left - size.w / 2) / s + camera.x, y: (e.clientY - box.top - size.h / 2) / s + camera.y };
}

const shot = () => ({ vx: (aim.start.x - aim.now.x) * PULL_POWER, vy: (aim.start.y - aim.now.y) * PULL_POWER });

// Run a copy of the world ahead to see where this shot goes.
function predict() {
  const w = cloneWorld(world);
  w.bodies = w.bodies.filter((b) => b.id !== "planet");
  const star = w.bodies.find((b) => b.id === "star");
  const { vx, vy } = shot();
  const planet = makeBody("planet", aim.start.x, aim.start.y, vx + star.vx, vy + star.vy);
  w.bodies.push(planet);
  zeroDrift(w);
  aim.course = classify(star, planet);
  aim.hole = w.bodies.some((b) => b.hole);
  const path = [[planet.x, planet.y]];
  let hit = false;
  for (let i = 1; i <= 1400 && !hit; i++) {
    step(w, 1 / 400);
    hit = planet.swallowed || [...w.contacts.values()].some((c) => c.a === planet || c.b === planet);
    if (i % 5 === 0 || hit) path.push([planet.x, planet.y]);
  }
  aim.preview = { path, hit };
}

canvas.addEventListener("pointerdown", (e) => {
  if (aim || e.button !== 0) return;
  restock();
  const p = toWorld(e);
  // Starting on top of a body slides the planet out to its surface.
  for (const b of world.bodies) {
    if (b.id === "planet") continue;
    const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy) || 1, min = b.radius + KINDS.planet.radius + 8;
    if (d < min) { p.x = b.x + (dx / d || 1) * min; p.y = b.y + (dy / d) * min; }
  }
  aim = { id: e.pointerId, start: p, now: { ...p } };
  predict();
  canvas.setPointerCapture(e.pointerId);
  e.preventDefault();
});

canvas.addEventListener("pointermove", (e) => {
  if (!aim || e.pointerId !== aim.id) return;
  const p = toWorld(e);
  const dx = p.x - aim.start.x, dy = p.y - aim.start.y, d = Math.hypot(dx, dy);
  const k = d > MAX_PULL ? MAX_PULL / d : 1;
  aim.now = { x: aim.start.x + dx * k, y: aim.start.y + dy * k };
  aim.stale = true;
});

canvas.addEventListener("pointerup", (e) => {
  if (!aim || e.pointerId !== aim.id) return;
  const { start } = aim, { vx, vy } = shot();
  aim = null;
  launch(start.x, start.y, vx, vy);
});
canvas.addEventListener("pointercancel", () => { aim = null; });
window.addEventListener("keydown", (e) => { if (e.key === "Escape") aim = null; });

/* ---------- Readouts and buttons ---------- */

function describe() {
  const star = get("star"), planet = get("planet");
  if (aim) {
    const speed = Math.round(Math.hypot(...Object.values(shot())));
    if (aim.hole) return `Launch speed ${speed} // Nothing escapes a black hole`;
    if (get("third")) return `Launch speed ${speed} // ${aim.preview.hit ? "On course to hit" : "Three bodies, good luck"}`;
    const { type, e } = aim.course;
    const names = { impact: "On course to hit", escape: "Will escape", orbit: e < 0.08 ? "Near-circular orbit" : "Stable oval orbit" };
    return `Launch speed ${speed} // ${names[type]}`;
  }
  if (Object.keys(breaking).length) return "Structural failure";
  if (world.bodies.some((b) => b.hole)) {
    if (world.bodies.length === 1) return message ? `${message} // Nothing left. Launch another?` : "Black hole // Feed it a planet";
    return message || "Black hole // Nothing escapes";
  }
  if (message) return message;
  if (!star) return "Drag anywhere to launch a planet";
  if (world.contacts.size) return "Contact";
  if (!planet) return get("third") ? "Two stars, no planet. Drag to launch one" : "Drag anywhere to launch a planet";
  if (get("third")) return "Three bodies // No simple formula predicts this";
  const { type, e } = classify(star, planet);
  if (type === "impact") return "Falling in";
  if (type === "escape") return "Escaping, never to return";
  return `${e < 0.08 ? "Near-circular" : "Oval"} orbit // Eccentricity ${e.toFixed(2)}`;
}

const meters = Object.fromEntries(Object.keys(KINDS).map((id) => {
  const el = document.createElement("li");
  el.className = "stress-meter";
  el.innerHTML = `<span class="stress-name"><i style="background:${COLORS[id]}"></i>${KINDS[id].name}</span><span class="stress-state"></span><span class="stress-bar"><span></span></span>`;
  $("stress-list").append(el);
  return [id, { el, state: el.querySelector(".stress-state"), bar: el.querySelector(".stress-bar span") }];
}));

function setText(el, text) { if (el.textContent !== text) el.textContent = text; }

function readouts() {
  setText($("orbit-status"), describe());
  for (const id in meters) {
    const { el, state, bar } = meters[id];
    const b = get(id);
    el.hidden = !b && !lost.has(id);
    const l = b ? Math.max(0, ...Object.values(stress[id]).map((s) => load(b, s.force))) : 0;
    const color = [...LEVELS].reverse().find(([v]) => l >= v * 0.95)?.[1] || LEVELS[0][1];
    bar.style.width = `${Math.min(100, l * 100)}%`;
    bar.style.background = color;
    const condition = !b ? (eaten.has(id) ? "Swallowed" : "Destroyed") : b.hole ? "Black hole" : breaking[id] ? "Failing" : cracks[id].length ? "Cracked" : "Intact";
    setText(state, b ? `${condition} // ${Math.round(l * 100)}%` : condition);
  }
}

function setPaused(on) {
  paused = on;
  $("orbit-pause").setAttribute("aria-pressed", String(on));
}

$("orbit-chaos").addEventListener("click", (e) => {
  chaos = !chaos;
  e.currentTarget.setAttribute("aria-pressed", String(chaos));
  message = "";
  if (!chaos) {
    world.bodies = world.bodies.filter((b) => b.id !== "third");
    for (const [key, c] of world.contacts) if (c.a.id === "third" || c.b.id === "third") world.contacts.delete(key);
    world.ready = false;
    delete trails.third; delete breaking.third;
    lost.delete("third");
    if (!get("star")) reset();
    zeroDrift(world);
    return;
  }
  if (!get("star")) reset();
  else addThird();
  if (!get("planet")) launchCircular();
  setPaused(false);
});
$("orbit-circular").addEventListener("click", launchCircular);
$("orbit-crash").addEventListener("click", () => {
  restock();
  launchFrom(Math.max(230, KINDS.star.radius + KINDS.planet.radius + 50), -60, -330, 60);
});
$("orbit-pause").addEventListener("click", () => setPaused(!paused));
$("orbit-reset").addEventListener("click", () => { reset(); setPaused(false); });

/* ---------- Settings ---------- */

// Every slider runs 0 to 1 on a log scale, so small and large values are equally easy to set.
function slider(host, label, name, min, max, value, format, change) {
  const row = document.createElement("label");
  row.className = "setting";
  row.innerHTML = `<span>${label}</span><output></output><input type="range" min="0" max="1" step="0.005">`;
  const input = row.querySelector("input"), output = row.querySelector("output");
  input.setAttribute("aria-label", name);
  const show = (v) => { output.textContent = format(v); input.setAttribute("aria-valuetext", format(v)); };
  const set = (v) => { input.value = Math.log(v / min) / Math.log(max / min); show(v); };
  input.addEventListener("input", () => {
    const v = min * (max / min) ** input.value;
    show(v);
    change(v);
  });
  set(value);
  host.append(row);
  return () => { set(value); change(value); };
}

// Applies to the body already in play as well as the next one launched.
function setBody(id, key, value) {
  KINDS[id][key] = value;
  const b = get(id);
  if (!b) return;
  b[key] = value;
  const was = b.hole;
  b.hole = isHole(b);
  if (b.hole && !was) {
    dropContacts(id);
    delete breaking[id];
    b.broken = false;
    b.damage = b.tide = 0;
    cracks[id] = [];
    stress[id] = {};
    message = "";
    setPaused(false);
    if (!reduceMotion) shake = 10;
  }
  if (key === "radius") separate(world);
  zeroDrift(world);
  world.ready = false;
}

const restore = [slider($("speed-setting"), "Speed", "Simulation speed", 0.1, 4, 1, (v) => `${v.toFixed(v < 1 ? 2 : 1)}×`, (v) => { speed = v; })];
for (const id of ["star", "planet", "third"]) {
  const group = document.createElement("div");
  group.className = "setting-group";
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", KINDS[id].name);
  group.innerHTML = `<p class="stress-name"><i style="background:${COLORS[id]}"></i>${KINDS[id].name}</p>`;
  $("body-settings").append(group);
  const whole = (v) => String(Math.round(v));
  restore.push(
    slider(group, "Size", `${KINDS[id].name} size`, ...LIMITS.radius, DEFAULTS[id].radius, whole, (v) => setBody(id, "radius", v)),
    slider(group, "Mass", `${KINDS[id].name} mass`, ...LIMITS.mass, DEFAULTS[id].mass, whole, (v) => setBody(id, "mass", v)),
  );
}
$("orbit-defaults").addEventListener("click", () => restore.forEach((f) => f()));

for (const [level, color] of LEVELS) {
  const li = document.createElement("li");
  li.innerHTML = `<i style="background:${color}"></i>${Math.round(level * 100)}%`;
  $("stress-key").append(li);
}

/* ---------- Run ---------- */

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const seconds = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (!visible) return;
  if (aim?.stale) { aim.stale = false; predict(); }
  if (!aim && !paused) advance(seconds);
  draw();
  readouts();
}

new ResizeObserver(resize).observe(canvas);
new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(canvas);
resize();
reset();
requestAnimationFrame(frame);
