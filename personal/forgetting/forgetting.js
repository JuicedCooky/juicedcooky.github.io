// The forgetting machine: drawing pad, lessons and charts. The learning itself is in model.js.
import { SHAPES, TASKS, Classroom, example, rasterize } from "./model.js?v=20261226-1";

const $ = (id) => document.getElementById(id);
const LESSON_STEPS = 300;
const STEPS_PER_SECOND = 60;
const SCORE_EVERY = 5;
const MAX_MEMORY = 40;
const NETS = ["plain", "replay"];
const percent = (v) => `${Math.round(v * 100)}%`;
const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

let room, lessons, history, running, doodles, drawing = [], stroke = null;

/* ---------- Drawing pad ---------- */

const pad = $("pad"), pen = pad.getContext("2d");

function fitCanvas(canvas) {
  const box = canvas.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(box.width * dpr);
  canvas.height = Math.round(box.height * dpr);
  return box.width * dpr;
}

// Strokes are stored from 0 to 1, so they survive resizing.
function drawPad() {
  const w = fitCanvas(pad);
  pen.strokeStyle = pen.fillStyle = css("--ink");
  pen.lineWidth = w * 0.035;
  pen.lineCap = pen.lineJoin = "round";
  for (const s of drawing) {
    pen.beginPath();
    for (const [x, y] of s) pen.lineTo(x * w, y * w);
    if (s.length === 1) pen.lineTo(s[0][0] * w + 0.1, s[0][1] * w);
    pen.stroke();
  }
}

function setDrawing(strokes) {
  drawing = strokes;
  drawPad();
  showGuesses();
}

const at = (e) => {
  const box = pad.getBoundingClientRect();
  return [(e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height];
};

let fresh = false;    // true while the pad holds a ready-made shape, which the first stroke replaces
pad.addEventListener("pointerdown", (e) => {
  if (stroke || e.button !== 0) return;
  if (fresh) drawing = [];
  fresh = false;
  stroke = { id: e.pointerId, points: [at(e)] };
  setDrawing([...drawing, stroke.points]);
  pad.setPointerCapture(e.pointerId);
  $("pad-note").textContent = "";
  e.preventDefault();
});
pad.addEventListener("pointermove", (e) => {
  if (!stroke || e.pointerId !== stroke.id) return;
  for (const p of e.getCoalescedEvents?.() || [e]) stroke.points.push(at(p));
  setDrawing(drawing);
});
for (const type of ["pointerup", "pointercancel"]) {
  pad.addEventListener(type, (e) => { if (e.pointerId === stroke?.id) stroke = null; });
}

function drawExample(label) {
  const points = example(label).map((s) => s.map(([x, y]) => [0.5 + x * 0.3, 0.5 + y * 0.3]));
  setDrawing(points);
  fresh = true;
}

$("pad-clear").addEventListener("click", () => { fresh = false; setDrawing([]); $("pad-note").textContent = ""; });
for (const b of document.querySelectorAll("[data-example]")) {
  b.addEventListener("click", () => { drawExample(+b.dataset.example); $("pad-note").textContent = ""; });
}
for (const b of document.querySelectorAll("[data-teach]")) {
  b.addEventListener("click", () => {
    if (!drawing.length) { $("pad-note").textContent = "Draw something first."; return; }
    const label = +b.dataset.teach, name = SHAPES[label].toLowerCase();
    doodles[label].push(drawing.map((s) => s.slice()));
    const n = doodles[label].length, task = TASKS.find((t) => t.labels.includes(label));
    $("pad-note").textContent = `Added. It has ${n} ${name}${n === 1 ? "" : "s"} from you, used whenever you teach ${task.name.toLowerCase()}.`;
  });
}

/* ---------- Guesses ---------- */

const guessRows = Object.fromEntries(NETS.map((net) => [net, SHAPES.map((shape, i) => {
  const li = document.createElement("li");
  li.dataset.task = i < 2 ? "A" : "B";
  li.innerHTML = `<span>${shape}</span><span class="guess-bar"><i></i></span><span class="guess-value"></span>`;
  $(`net-${net}`).querySelector(".guesses").append(li);
  return { bar: li.querySelector("i"), value: li.querySelector(".guess-value") };
})]));

function showGuesses() {
  const x = rasterize(drawing);
  for (const net of NETS) {
    const says = $(`net-${net}`).querySelector(".net-says");
    const out = drawing.length ? [...room[net].predict(x)] : null;
    guessRows[net].forEach(({ bar, value }, i) => {
      bar.style.width = out ? `${out[i] * 100}%` : "0";
      value.textContent = out ? percent(out[i]) : "–";
    });
    const best = out && out.indexOf(Math.max(...out));
    says.textContent = !out ? "Waiting for a drawing" : !history.length ? "Untrained, so just guessing" : `Says: ${SHAPES[best]}`;
  }
}

/* ---------- Charts ----------
   One small chart per network, on the same scale. Each line is the exam score for one lesson. */

const SVG = "http://www.w3.org/2000/svg";
const H = 190, TOP = 22, BOTTOM = 24, LEFT = 40, RIGHT = 16;
let hover = null;      // index into history, shared by both charts

function el(name, attrs, text) {
  const node = document.createElementNS(SVG, name);
  for (const k in attrs) node.setAttribute(k, attrs[k]);
  if (text !== undefined) node.textContent = text;
  return node;
}

const charts = Object.fromEntries(NETS.map((net) => {
  const host = $(`net-${net}`).querySelector(".chart");
  const legend = document.createElement("ul");
  legend.className = "chart-legend";
  for (const t of TASKS) {
    const li = document.createElement("li");
    li.dataset.task = t.id;
    li.innerHTML = `<i></i><span>${t.name}</span><b></b>`;
    legend.append(li);
  }
  const plot = document.createElement("div");
  plot.className = "chart-plot";
  const svg = el("svg", { role: "img", height: H });
  const tip = document.createElement("div");
  tip.className = "chart-tip";
  tip.hidden = true;
  plot.append(svg, tip);
  host.append(legend, plot);
  plot.addEventListener("pointermove", (e) => {
    if (!history.length) return;
    const box = svg.getBoundingClientRect();
    const step = ((e.clientX - box.left - LEFT) / (box.width - LEFT - RIGHT)) * span();
    hover = history.reduce((best, p, i) => (Math.abs(p.step - step) < Math.abs(history[best].step - step) ? i : best), 0);
    drawCharts();
  });
  plot.addEventListener("pointerleave", () => { hover = null; drawCharts(); });
  return [net, { svg, tip, legend, plot }];
}));

// Always leave room for two lessons, so the first one doesn't fill the chart and then shrink.
const span = () => Math.max(2, lessons.length) * LESSON_STEPS;

function drawCharts() {
  for (const net of NETS) {
    const { svg, tip, legend, plot } = charts[net];
    const w = plot.clientWidth || 300;
    const x = (step) => LEFT + (step / span()) * (w - LEFT - RIGHT);
    const y = (v) => TOP + (1 - v) * (H - TOP - BOTTOM);
    svg.setAttribute("width", w);
    svg.setAttribute("viewBox", `0 0 ${w} ${H}`);
    const parts = [];
    for (const v of [0, 0.5, 1]) {
      parts.push(el("line", { class: "grid-line", x1: LEFT, x2: w - RIGHT, y1: y(v), y2: y(v) }));
      parts.push(el("text", { x: LEFT - 6, y: y(v) + 4, "text-anchor": "end" }, percent(v)));
    }
    const slots = Math.max(2, lessons.length);
    for (let i = 0; i < slots; i++) {
      if (i) parts.push(el("line", { class: "lesson-line", x1: x(i * LESSON_STEPS), x2: x(i * LESSON_STEPS), y1: TOP - 8, y2: H - BOTTOM }));
      const narrow = slots > 3;
      const label = lessons[i] ? (narrow ? shapesOf(lessons[i]) : `Teaching ${shapesOf(lessons[i])}`) : "";
      if (slots <= 6) parts.push(el("text", { x: x((i + 0.5) * LESSON_STEPS), y: H - 7, "text-anchor": "middle" }, label));
    }
    for (const t of TASKS) {
      if (history.length) {
        parts.push(el("polyline", { class: "score-line", "data-task": t.id, points: history.map((p) => `${x(p.step).toFixed(1)},${y(p[net][t.id]).toFixed(1)}`).join(" ") }));
      }
      const p = history[hover ?? history.length - 1];
      if (p) parts.push(el("circle", { class: "score-dot", "data-task": t.id, r: 4, cx: x(p.step), cy: y(p[net][t.id]) }));
      legend.querySelector(`[data-task="${t.id}"] b`).textContent = history.length ? percent(history[history.length - 1][net][t.id]) : "–";
    }
    if (hover !== null && history[hover]) {
      const p = history[hover];
      parts.push(el("line", { class: "cross-hair", x1: x(p.step), x2: x(p.step), y1: TOP, y2: H - BOTTOM }));
      tip.replaceChildren(...[`Step ${p.step}`, ...TASKS.map((t) => `${percent(p[net][t.id])} ${shapesOf(t)}`)].map((text, i) => {
        const row = document.createElement("div");
        if (i) row.dataset.task = TASKS[i - 1].id;
        row.textContent = text;
        return row;
      }));
      tip.style.left = `${Math.min(w - 150, Math.max(0, x(p.step) + (x(p.step) > w / 2 ? -150 : 10)))}px`;
    }
    tip.hidden = hover === null || !history[hover];
    const last = history[history.length - 1];
    svg.setAttribute("aria-label", last
      ? `Exam scores over time. Now ${TASKS.map((t) => `${percent(last[net][t.id])} on ${t.name.toLowerCase()}`).join(", ")}.`
      : "Exam scores over time. No lessons yet.");
    svg.replaceChildren(...parts);
  }
}

const shapesOf = (task) => (task.id === "A" ? "○ □" : "☆ △");

/* ---------- Replay memory ---------- */

function drawMemory() {
  const canvas = $("memory"), ctx = canvas.getContext("2d");
  const size = +$("memory-size").value;
  $("memory-count").textContent = size;
  room.memorySize = size;
  const kept = TASKS.flatMap((t) => room.memory[t.id].slice(0, size).map((m) => ({ ...m, task: t.id })));
  canvas.hidden = !kept.length;
  if (!kept.length) return;
  const cell = 26, columns = Math.max(1, Math.floor(canvas.parentElement.querySelector(".chart").clientWidth / cell));
  const rows = Math.ceil(kept.length / columns);
  canvas.width = columns * cell * 2;
  canvas.height = rows * cell * 2;
  canvas.style.width = `${columns * cell}px`;
  canvas.style.height = `${rows * cell}px`;
  const tile = document.createElement("canvas");
  tile.width = tile.height = 28;
  const tctx = tile.getContext("2d");
  kept.forEach(({ x, task }, i) => {
    const hex = css(task === "A" ? "--task-a" : "--task-b");
    const image = tctx.createImageData(28, 28);
    x.forEach((v, k) => {
      for (let c = 0; c < 3; c++) image.data[k * 4 + c] = parseInt(hex.slice(1 + c * 2, 3 + c * 2), 16);
      image.data[k * 4 + 3] = v * 255;
    });
    tctx.putImageData(image, 0, 0);
    ctx.drawImage(tile, (i % columns) * cell * 2, Math.floor(i / columns) * cell * 2, cell * 2 - 4, cell * 2 - 4);
  });
}
$("memory-size").addEventListener("input", drawMemory);

/* ---------- Lessons ---------- */

function record() {
  const step = (lessons.length - 1) * LESSON_STEPS + running.done;
  const scores = (net) => Object.fromEntries(TASKS.map((t) => [t.id, room.score(room[net], t.id)]));
  history.push({ step, plain: scores("plain"), replay: scores("replay") });
}

function teach(task) {
  if (running) return;
  lessons.push(task);
  room.begin(task);
  running = { task, done: 0, owed: 0, last: performance.now() };
  if (!history.length) record();
  setButtons();
  $("lesson-status").textContent = `Teaching ${task.name.toLowerCase()}…`;
  requestAnimationFrame(tick);
}

function tick(now) {
  if (!running) return;
  running.owed = Math.min(4, running.owed + ((now - running.last) / 1000) * STEPS_PER_SECOND);
  running.last = now;
  while (running.owed >= 1 && running.done < LESSON_STEPS) {
    running.owed--;
    room.step(doodles);
    running.done++;
    if (running.done % SCORE_EVERY === 0) record();
  }
  showGuesses();
  drawCharts();
  if (running.done < LESSON_STEPS) requestAnimationFrame(tick);
  else finish();
}

function finish() {
  const { task } = running;
  room.finish(doodles, MAX_MEMORY);
  running = null;
  setButtons();
  drawMemory();
  const last = history[history.length - 1];
  const other = TASKS.find((t) => t !== task);
  for (const net of NETS) {
    const row = document.createElement("tr");
    row.innerHTML = `<th scope="row">Lesson ${lessons.length}: ${task.name.toLowerCase()}</th><td>${net === "plain" ? "No protection" : "With replay"}</td><td>${percent(last[net].A)}</td><td>${percent(last[net].B)}</td>`;
    $("score-rows").append(row);
  }
  $("lesson-status").textContent = lessons.includes(other)
    ? `${other.name} now: ${percent(last.plain[other.id])} with no protection, ${percent(last.replay[other.id])} with replay. Try drawing one, or teach a lesson again.`
    : `Both networks have learned ${task.name.toLowerCase()}. Now teach ${other.name.toLowerCase()} and watch the guesses for your drawing.`;
}

function setButtons() {
  for (const t of TASKS) {
    const b = $(`teach-${t.id}`);
    b.disabled = Boolean(running);
    // Point to the next useful lesson.
    b.classList.toggle("next", !running && (lessons[lessons.length - 1] || TASKS[1]) !== t && lessons.length < 2);
  }
  $("memory-size").disabled = Boolean(running);
}

function startOver() {
  running = null;
  room = new Classroom(+$("memory-size").value);
  lessons = [];
  history = [];
  hover = null;
  doodles = SHAPES.map(() => []);
  $("score-rows").replaceChildren();
  $("pad-note").textContent = "";
  $("lesson-status").textContent = "Start with lesson 1. Keep an eye on the guesses for the drawing on the pad.";
  setButtons();
  drawExample(0);
  drawCharts();
  drawMemory();
}

for (const t of TASKS) $(`teach-${t.id}`).addEventListener("click", () => teach(t));
$("start-over").addEventListener("click", startOver);

startOver();
const redraw = () => { drawPad(); drawCharts(); drawMemory(); };
new ResizeObserver(redraw).observe(document.querySelector(".forget-grid"));
window.addEventListener("themechange", redraw);
