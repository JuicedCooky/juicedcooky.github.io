// Snake mode: a snake that roams the page and collides with the layout.
// Desktop: WASD or arrow keys steer. Mobile: on-screen joystick (bottom left), or tilt the phone.
// The snake lives in document coordinates and is drawn on a fixed, click-through canvas.

const SPEED = 190;           // px per second
const TURN_RATE = 6;         // radians per second the head can turn while moving
const SNAP_TURN = 2.6;       // radians (~150°): a sharper turn than this happens at once, so the
                             // snake can double straight back over its own body
const HEAD_R = 11;           // collision radius of the head, px
const SEGMENTS = 26;         // body pieces drawn behind the head
const SPACING = 9;           // px between body pieces along the path
// Camera: the page scrolls to follow once the head is this share of the screen height from the
// top or bottom edge. Raise it to make the camera move earlier (0.1 = late, 0.4 = very early).
const FOLLOW_MARGIN = 0.25;
const TILT_DEADZONE = 4;     // degrees of tilt ignored around the resting position
const STICK_DEADZONE = 0.15; // share of the joystick's reach ignored around its centre
const COLLIDERS = [
  "#title",
  ".menu-item",
  ".intro-panel",
  ".contact-panel",
  ".dossier",
  ".paper",
  ".gh-panel",
  ".project-btn",
  ".snake-toggle",
  ".theme-toggle",
  ".snake-joystick",
  ".burger.shown .burger-button",
  ".burger-panel:not([hidden])",
  ".feature-card",
  ".archive-card",
  ".filter-chip",
  ".contact-card",
  ".hub-card",
  ".build-track",
  ".slide-nav:not([hidden])",
  { text: ".section-title" },
  { text: ".section-sub" },
  { text: ".crumbs" },
];

const toggle = document.createElement("button");
toggle.type = "button";
toggle.className = "snake-toggle";
toggle.setAttribute("aria-pressed", "false");
toggle.innerHTML = '<span class="box"></span><span class="label">Snake: Off</span>';
document.body.append(toggle);

const hint = document.createElement("p");
hint.className = "snake-hint";
hint.setAttribute("role", "status");
document.body.append(hint);

// Joystick, shown on touch screens while the snake is running.
const stick = document.createElement("div");
stick.className = "snake-joystick";
stick.setAttribute("aria-hidden", "true");
stick.innerHTML = '<span class="knob"></span>';
const knob = stick.querySelector(".knob");

const canvas = document.createElement("canvas");
canvas.className = "snake-canvas";
canvas.setAttribute("aria-hidden", "true");
const ctx = canvas.getContext("2d");

// Colours come from style.css and change with the theme (theme.js fires "themechange").
let INK, ACCENT, BG;
function readColors() {
  const css = getComputedStyle(document.documentElement);
  INK = css.getPropertyValue("--ink").trim() || "#1f2b38";
  ACCENT = css.getPropertyValue("--accent").trim() || "#2f6fb3";
  BG = css.getPropertyValue("--bg").trim() || "#faf8f3";
}
readColors();
window.addEventListener("themechange", readColors);

const isTouch = matchMedia("(pointer: coarse)").matches;

let running = false;
let rafId = 0;
let lastTime = 0;
let head = { x: 0, y: 0 };
let heading = 0;            // radians, 0 = right
let moving = false;         // the snake only moves while it's being steered
let path = [];              // recent head positions, newest first
const keys = new Set();
let tilt = null;            // { x, y } steering vector from the phone's tilt
let tiltBase = null;        // resting tilt captured on the first reading
let stickDir = null;        // { x, y } from the joystick while a thumb is on it
let stickPointer = null;
let hintTimer = 0;

/* ---------- Layout colliders ---------- */

function collectRects() {
  const sx = window.scrollX;
  const sy = window.scrollY;
  const rects = [];
  const range = document.createRange();
  for (const entry of COLLIDERS) {
    const textOnly = typeof entry === "object";
    for (const node of document.querySelectorAll(textOnly ? entry.text : entry)) {
      let r;
      if (textOnly) {
        // Block elements span the full width; collide with the text itself instead.
        range.selectNodeContents(node);
        r = range.getBoundingClientRect();
      } else {
        r = node.getBoundingClientRect();
      }
      if (r.width < 1 || r.height < 1) continue;
      rects.push({ l: r.left + sx, t: r.top + sy, r: r.right + sx, b: r.bottom + sy });
    }
  }
  return rects;
}

// Push a circle out of every rect it overlaps. Returns the summed push normal.
function resolve(p, rects) {
  let nx = 0;
  let ny = 0;
  for (const rc of rects) {
    const cx = Math.max(rc.l, Math.min(p.x, rc.r));
    const cy = Math.max(rc.t, Math.min(p.y, rc.b));
    const dx = p.x - cx;
    const dy = p.y - cy;
    const d2 = dx * dx + dy * dy;
    if (d2 >= HEAD_R * HEAD_R) continue;

    if (d2 > 0.0001) {
      // Centre outside the rect: push away from the nearest point.
      const d = Math.sqrt(d2);
      const push = HEAD_R - d;
      p.x += (dx / d) * push;
      p.y += (dy / d) * push;
      nx += dx / d;
      ny += dy / d;
    } else {
      // Centre inside the rect: leave by the closest side.
      const exits = [
        { d: p.x - rc.l, x: -1, y: 0 },
        { d: rc.r - p.x, x: 1, y: 0 },
        { d: p.y - rc.t, x: 0, y: -1 },
        { d: rc.b - p.y, x: 0, y: 1 },
      ].sort((a, b) => a.d - b.d)[0];
      p.x += exits.x * (exits.d + HEAD_R);
      p.y += exits.y * (exits.d + HEAD_R);
      nx += exits.x;
      ny += exits.y;
    }
  }
  return { nx, ny };
}

function pageBounds() {
  const doc = document.documentElement;
  return { w: doc.scrollWidth, h: Math.max(doc.scrollHeight, window.innerHeight) };
}

/* ---------- Input ---------- */

const KEY_DIRS = {
  w: [0, -1], arrowup: [0, -1],
  s: [0, 1], arrowdown: [0, 1],
  a: [-1, 0], arrowleft: [-1, 0],
  d: [1, 0], arrowright: [1, 0],
};

function isTyping(e) {
  const t = e.target;
  return t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
}

window.addEventListener("keydown", (e) => {
  if (!running || isTyping(e) || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === "escape") return setRunning(false);
  if (!KEY_DIRS[k]) return;
  keys.add(k);
  if (k.startsWith("arrow")) e.preventDefault();   // steer, don't scroll
});
window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
window.addEventListener("blur", () => keys.clear());

function onOrientation(e) {
  if (e.beta == null || e.gamma == null) return;
  // Map device axes to screen axes for the current rotation.
  const angle = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
  let x = e.gamma;
  let y = e.beta;
  if (angle === 90) [x, y] = [e.beta, -e.gamma];
  else if (angle === -90 || angle === 270) [x, y] = [-e.beta, e.gamma];
  else if (angle === 180) [x, y] = [-e.gamma, -e.beta];
  if (!tiltBase) tiltBase = { x, y };          // however the phone is held right now is "level"
  const dx = x - tiltBase.x;
  const dy = y - tiltBase.y;
  tilt = Math.hypot(dx, dy) > TILT_DEADZONE ? { x: dx, y: dy } : null;
}

function onStick(e) {
  if (e.pointerId !== stickPointer) return;
  const r = stick.getBoundingClientRect();
  const reach = r.width / 2;
  let dx = (e.clientX - (r.left + reach)) / reach;
  let dy = (e.clientY - (r.top + reach)) / reach;
  const len = Math.hypot(dx, dy);
  if (len > 1) {
    dx /= len;
    dy /= len;
  }
  knob.style.transform = `translate(${dx * reach * 0.6}px, ${dy * reach * 0.6}px)`;
  stickDir = Math.min(len, 1) > STICK_DEADZONE ? { x: dx, y: dy } : null;
}

stick.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  stickPointer = e.pointerId;
  stick.setPointerCapture(e.pointerId);
  stick.classList.add("active");
  onStick(e);
});
stick.addEventListener("pointermove", onStick);
const releaseStick = (e) => {
  if (e.pointerId !== stickPointer) return;
  stickPointer = null;
  stickDir = null;                     // the snake keeps its current heading
  knob.style.transform = "";
  stick.classList.remove("active");
};
stick.addEventListener("pointerup", releaseStick);
stick.addEventListener("pointercancel", releaseStick);

async function startMotion() {
  tilt = null;
  tiltBase = null;
  const DOE = window.DeviceOrientationEvent;
  if (!DOE) return false;
  if (typeof DOE.requestPermission === "function") {
    // iOS asks for permission, and only from inside a tap.
    try {
      if ((await DOE.requestPermission()) !== "granted") return false;
    } catch {
      return false;
    }
  }
  window.addEventListener("deviceorientation", onOrientation);
  return true;
}

function desiredDirection() {
  let x = 0;
  let y = 0;
  for (const k of keys) {
    x += KEY_DIRS[k][0];
    y += KEY_DIRS[k][1];
  }
  if (x || y) return { x, y };
  if (stickDir) return stickDir;       // the joystick wins over tilt while it's held
  if (tilt) return tilt;
  return null;
}

/* ---------- Simulation ---------- */

function spawn() {
  const rects = collectRects();
  const sy = window.scrollY;
  const candidates = [
    [40, sy + window.innerHeight * 0.5],
    [40, sy + 60],
    [window.innerWidth - 40, sy + window.innerHeight * 0.5],
    [40, sy + window.innerHeight - 60],
    [window.innerWidth / 2, sy + window.innerHeight - 60],
  ];
  let spot = candidates[0];
  for (const c of candidates) {
    const p = { x: c[0], y: c[1] };
    resolve(p, rects);
    if (Math.abs(p.x - c[0]) + Math.abs(p.y - c[1]) < 0.5) {
      spot = c;
      break;
    }
  }
  head = { x: spot[0], y: spot[1] };
  heading = spot[0] > window.innerWidth / 2 ? Math.PI : 0;
  // Lay the body out straight behind the head.
  path = [];
  for (let i = 0; i <= SEGMENTS * SPACING; i += 3) {
    path.push({ x: head.x - Math.cos(heading) * i, y: head.y - Math.sin(heading) * i });
  }
}

function step(dt) {
  const want = desiredDirection();
  if (!want) {
    moving = false;                    // no input: stay still
    return;
  }
  const target = Math.atan2(want.y, want.x);
  let diff = target - heading;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  if (!moving || Math.abs(diff) > SNAP_TURN) {
    heading = target;                  // starting off, or reversing: face the new way at once
  } else {
    const maxTurn = TURN_RATE * dt;
    heading += Math.max(-maxTurn, Math.min(maxTurn, diff));
  }
  moving = true;

  const prevViewY = head.y - window.scrollY;
  const next = {
    x: head.x + Math.cos(heading) * SPEED * dt,
    y: head.y + Math.sin(heading) * SPEED * dt,
  };

  // Keep inside the page.
  const { w, h } = pageBounds();
  let hitX = false;
  let hitY = false;
  if (next.x < HEAD_R) { next.x = HEAD_R; hitX = true; }
  if (next.x > w - HEAD_R) { next.x = w - HEAD_R; hitX = true; }
  if (next.y < HEAD_R) { next.y = HEAD_R; hitY = true; }
  if (next.y > h - HEAD_R) { next.y = h - HEAD_R; hitY = true; }

  const { nx, ny } = resolve(next, collectRects());
  let normalX = nx + (hitX ? (next.x < w / 2 ? 1 : -1) : 0);
  let normalY = ny + (hitY ? (next.y < h / 2 ? 1 : -1) : 0);

  // Slide along whatever we hit: drop the part of the heading that points into it.
  const n = Math.hypot(normalX, normalY);
  if (n > 0) {
    normalX /= n;
    normalY /= n;
    const vx = Math.cos(heading);
    const vy = Math.sin(heading);
    const into = vx * normalX + vy * normalY;
    if (into < 0) {
      const tx = vx - into * normalX;
      const ty = vy - into * normalY;
      if (Math.hypot(tx, ty) > 0.05) heading = Math.atan2(ty, tx);
    }
  }

  head = next;

  if (Math.hypot(head.x - path[0].x, head.y - path[0].y) > 1) {
    path.unshift({ x: head.x, y: head.y });
    if (path.length > 600) path.length = 600;
  }

  // Scroll the page to keep the head in view, only in the direction the snake moved.
  const viewY = head.y - window.scrollY;
  const dy = viewY - prevViewY;
  const margin = window.innerHeight * FOLLOW_MARGIN;
  let scroll = 0;
  if (dy > 0 && viewY > window.innerHeight - margin) scroll = viewY - (window.innerHeight - margin);
  if (dy < 0 && viewY < margin) scroll = viewY - margin;
  if (scroll) window.scrollBy({ top: scroll, behavior: "instant" });
}

// Points spaced evenly along the recorded path, starting at the head.
function bodyPoints() {
  const pts = [path[0]];
  let need = SPACING;
  for (let i = 1; i < path.length && pts.length <= SEGMENTS; i++) {
    const a = path[i - 1];
    const b = path[i];
    let seg = Math.hypot(b.x - a.x, b.y - a.y);
    let t0 = 0;
    while (seg - t0 >= need && pts.length <= SEGMENTS) {
      t0 += need;
      const t = t0 / seg;
      pts.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      need = SPACING;
    }
    need -= seg - t0;
  }
  return pts;
}

/* ---------- Drawing ---------- */

function resize() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function draw() {
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  const ox = window.scrollX;
  const oy = window.scrollY;
  const pts = bodyPoints();

  // Tail to head so the head sits on top. A thin outline keeps coils readable where the
  // snake crosses over itself.
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = BG;
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    const t = i / SEGMENTS;
    const r = HEAD_R * (1 - t * 0.6);
    ctx.beginPath();
    ctx.arc(p.x - ox, p.y - oy, r, 0, Math.PI * 2);
    ctx.fillStyle = i % 4 === 2 ? ACCENT : INK;
    ctx.fill();
    ctx.stroke();
  }

  // Eyes.
  const hx = head.x - ox;
  const hy = head.y - oy;
  const fx = Math.cos(heading);
  const fy = Math.sin(heading);
  for (const side of [-1, 1]) {
    const ex = hx + fx * 4 - fy * 5 * side;
    const ey = hy + fy * 4 + fx * 5 * side;
    ctx.beginPath();
    ctx.arc(ex, ey, 3, 0, Math.PI * 2);
    ctx.fillStyle = BG;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex + fx * 1.2, ey + fy * 1.2, 1.4, 0, Math.PI * 2);
    ctx.fillStyle = INK;
    ctx.fill();
  }
}

function frame(time) {
  const dt = Math.min(0.05, (time - lastTime) / 1000 || 0);
  lastTime = time;
  step(dt);
  draw();
  rafId = requestAnimationFrame(frame);
}

/* ---------- On / off ---------- */

function showHint(text) {
  hint.textContent = text;
  hint.classList.add("show");
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => hint.classList.remove("show"), 4000);
}

async function setRunning(on) {
  if (on === running) return;
  running = on;
  toggle.setAttribute("aria-pressed", String(on));
  toggle.querySelector(".label").textContent = on ? "Snake: On" : "Snake: Off";

  if (on) {
    keys.clear();
    stickDir = null;
    if (isTouch) {
      document.body.append(stick);
      // Must run inside the tap for iOS to show its motion permission prompt.
      const motion = await startMotion();
      showHint(motion ? "Steer with the joystick, or tilt your phone." : "Steer with the joystick.");
    } else {
      showHint("Steer with WASD or the arrow keys. Esc to stop.");
    }
    document.body.classList.add("snake-on");   // opens lanes beside the content; see style.css
    document.body.append(canvas);
    resize();
    spawn();
    moving = false;
    lastTime = performance.now();
    rafId = requestAnimationFrame(frame);
  } else {
    cancelAnimationFrame(rafId);
    canvas.remove();
    document.body.classList.remove("snake-on");
    window.removeEventListener("deviceorientation", onOrientation);
    stick.remove();
    stickPointer = null;
    stickDir = null;
    knob.style.transform = "";
    keys.clear();
    hint.classList.remove("show");
  }
}

toggle.addEventListener("click", () => setRunning(!running));
window.addEventListener("resize", () => running && resize());
