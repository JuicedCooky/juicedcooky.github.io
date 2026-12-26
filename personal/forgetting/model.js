// The learning half of the forgetting toy: drawings, a small neural network, and training with
// and without replay. No DOM in here, so it also runs in Node.

export const SHAPES = ["Circle", "Square", "Star", "Triangle"];
export const TASKS = [
  { id: "A", name: "Circles and squares", labels: [0, 1] },
  { id: "B", name: "Stars and triangles", labels: [2, 3] },
];

const SIZE = 28;                       // the network sees 28 × 28 pixels
const INPUTS = SIZE * SIZE;
const HIDDEN = 64;
const BATCH = 16;
const RATE = 0.003;
const MOMENTUM = 0.8;
const DECAY = 0.1;                     // weights nothing uses fade away, as in most real training
const DOODLE_SHARE = 0.35;             // how often a lesson uses the visitor's own drawings, once there are some

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[(Math.random() * list.length) | 0];

/* ---------- Drawings ----------
   A drawing is a list of strokes, and a stroke is a list of [x, y] points. Generated examples and
   the visitor's own go through the same rasterize(), so the network can't tell them apart. */

// Straight lines between corners, broken into short steps so they can be made to wobble.
function polyline(corners) {
  const out = [];
  for (let i = 1; i < corners.length; i++) {
    const [ax, ay] = corners[i - 1], [bx, by] = corners[i];
    for (let k = 0; k < 10; k++) out.push([ax + (bx - ax) * k / 10, ay + (by - ay) * k / 10]);
  }
  out.push(corners[corners.length - 1]);
  return out;
}

const ring = (n, r, turn = 0) => Array.from({ length: n }, (_, i) => {
  const a = turn + (i / n) * Math.PI * 2, q = typeof r === "function" ? r(i) : r;
  return [Math.cos(a) * q, Math.sin(a) * q];
});
const jitter = (points, by) => points.map(([x, y]) => [x + rand(-by, by), y + rand(-by, by)]);
const close = (points) => [...points, [points[0][0] + rand(-0.08, 0.08), points[0][1] + rand(-0.08, 0.08)]];

export function example(label) {
  let points;
  if (label === 0) {
    const from = rand(0, 6.28), sweep = rand(5.9, 6.7);
    points = Array.from({ length: 45 }, (_, i) => {
      const a = from + (i / 44) * sweep;
      return [Math.cos(a), Math.sin(a)];
    });
  } else if (label === 1) {
    points = polyline(close(jitter([[-1, -1], [1, -1], [1, 1], [-1, 1]], 0.13)));
  } else if (label === 2) {
    const up = -Math.PI / 2;
    points = Math.random() < 0.5
      ? polyline(close(jitter([0, 2, 4, 1, 3].map((i) => ring(5, 1, up)[i]), 0.08)))          // drawn in one go
      : polyline(close(jitter(ring(10, (i) => (i % 2 ? rand(0.38, 0.5) : 1), up), 0.06)));     // outline
  } else {
    points = polyline(close(jitter([[rand(-0.25, 0.25), -1], [1, 0.8], [-1, 0.8]], 0.12)));
  }
  const p1 = rand(0, 6.28), p2 = rand(0, 6.28), wobble = rand(0.01, 0.05);
  points = points.map(([x, y], i) => [x + Math.sin(i * 0.5 + p1) * wobble, y + Math.sin(i * 0.43 + p2) * wobble]);
  return vary([points], 0.3, 0.2);
}

// Turn and squash a drawing a little, so one doodle can stand in for many.
export function vary(strokes, turn = 0.2, squash = 0.12) {
  const a = rand(-turn, turn), c = Math.cos(a), s = Math.sin(a), sx = rand(1 - squash, 1 + squash);
  return strokes.map((stroke) => stroke.map(([x, y]) => [(x * c - y * s) * sx, x * s + y * c]));
}

// Centre a drawing, scale it to fill the frame, and turn it into pixels from 0 to 1.
export function rasterize(strokes) {
  const px = new Float32Array(INPUTS);
  const all = strokes.flat();
  if (!all.length) return px;
  const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const k = 21 / Math.max(x1 - x0, y1 - y0, 1e-6);
  const at = ([x, y]) => [(x - (x0 + x1) / 2) * k + SIZE / 2 - 0.5, (y - (y0 + y1) / 2) * k + SIZE / 2 - 0.5];
  const dot = (x, y) => {
    for (let j = Math.max(0, Math.floor(y - 1)); j <= Math.min(SIZE - 1, Math.ceil(y + 1)); j++) {
      for (let i = Math.max(0, Math.floor(x - 1)); i <= Math.min(SIZE - 1, Math.ceil(x + 1)); i++) {
        const v = Math.min(1, Math.max(0, 1.6 - Math.hypot(i - x, j - y)));
        if (v > px[j * SIZE + i]) px[j * SIZE + i] = v;
      }
    }
  };
  for (const stroke of strokes) {
    let prev = at(stroke[0]);
    dot(...prev);
    for (const point of stroke.slice(1)) {
      const next = at(point);
      const n = Math.ceil(Math.hypot(next[0] - prev[0], next[1] - prev[1]) * 2);
      for (let i = 1; i <= n; i++) dot(prev[0] + (next[0] - prev[0]) * i / n, prev[1] + (next[1] - prev[1]) * i / n);
      prev = next;
    }
  }
  return px;
}

export const sample = (label, doodles) => {
  const own = doodles?.[label];
  const strokes = own?.length && Math.random() < DOODLE_SHARE ? vary(pick(own)) : example(label);
  return { x: rasterize(strokes), label };
};

/* ---------- Network ----------
   784 pixels → 64 hidden units (ReLU) → 4 scores (softmax), trained by backpropagation. */

export class Network {
  constructor() {
    this.w1 = Float32Array.from({ length: INPUTS * HIDDEN }, () => rand(-1, 1) * Math.sqrt(3 / INPUTS));
    this.w2 = Float32Array.from({ length: HIDDEN * 4 }, () => rand(-1, 1) * Math.sqrt(3 / HIDDEN));
    this.b1 = new Float32Array(HIDDEN);
    this.b2 = new Float32Array(4);
    this.hidden = new Float32Array(HIDDEN);
    this.out = new Float32Array(4);
    this.params = ["w1", "w2", "b1", "b2"];
    this.reset();
  }

  // Clear gradients and momentum.
  reset() {
    this.grad = {}; this.speed = {};
    for (const p of this.params) {
      this.grad[p] = new Float32Array(this[p].length);
      this.speed[p] = new Float32Array(this[p].length);
    }
  }

  copy() {
    const twin = new Network();
    for (const p of this.params) twin[p].set(this[p]);
    return twin;
  }

  // Chance of each shape. The returned array is reused by the next call.
  predict(x) {
    const { w1, w2, b1, b2, hidden, out } = this;
    hidden.set(b1);
    for (let i = 0; i < INPUTS; i++) {
      const v = x[i];
      if (v === 0) continue;                       // most of a drawing is blank
      const row = i * HIDDEN;
      for (let j = 0; j < HIDDEN; j++) hidden[j] += v * w1[row + j];
    }
    out.set(b2);
    for (let j = 0; j < HIDDEN; j++) {
      if (hidden[j] <= 0) { hidden[j] = 0; continue; }
      for (let k = 0; k < 4; k++) out[k] += hidden[j] * w2[j * 4 + k];
    }
    const top = Math.max(...out);
    let sum = 0;
    for (let k = 0; k < 4; k++) sum += out[k] = Math.exp(out[k] - top);
    for (let k = 0; k < 4; k++) out[k] /= sum;
    return out;
  }

  train(batch) {
    const { w2, hidden, grad } = this;
    for (const p of this.params) grad[p].fill(0);
    const back = new Float32Array(HIDDEN);
    for (const { x, label } of batch) {
      const out = this.predict(x);
      back.fill(0);
      for (let k = 0; k < 4; k++) {
        const error = (out[k] - (k === label ? 1 : 0)) / batch.length;
        grad.b2[k] += error;
        for (let j = 0; j < HIDDEN; j++) {
          if (!hidden[j]) continue;
          grad.w2[j * 4 + k] += error * hidden[j];
          back[j] += error * w2[j * 4 + k];
        }
      }
      for (let j = 0; j < HIDDEN; j++) grad.b1[j] += back[j];
      for (let i = 0; i < INPUTS; i++) {
        const v = x[i];
        if (v === 0) continue;
        const row = i * HIDDEN;
        for (let j = 0; j < HIDDEN; j++) grad.w1[row + j] += v * back[j];
      }
    }
    for (const p of this.params) {
      const w = this[p], g = grad[p], s = this.speed[p];
      for (let i = 0; i < w.length; i++) w[i] += s[i] = MOMENTUM * s[i] - RATE * (g[i] + DECAY * w[i]);
    }
  }
}

/* ---------- Lessons ---------- */

// Two networks that start identical and see the same lessons. The only difference is that one
// also keeps a few old drawings and mixes them into later lessons.
export class Classroom {
  constructor(memorySize = 20) {
    this.plain = new Network();
    this.replay = this.plain.copy();
    this.memorySize = memorySize;
    this.memory = { A: [], B: [] };
    // Fresh drawings that never appear in a lesson, used only for scoring.
    this.exam = Object.fromEntries(TASKS.map((t) => [t.id, Array.from({ length: 80 }, (_, i) => sample(t.labels[i % 2]))]));
  }

  begin(task) {
    this.task = task;
    this.plain.reset();
    this.replay.reset();
  }

  step(doodles) {
    const { task } = this;
    const fresh = Array.from({ length: BATCH }, (_, i) => sample(task.labels[i % 2], doodles));
    const old = this.oldDrawings();
    this.plain.train(fresh);
    this.replay.train(old.length ? [...fresh.slice(0, BATCH / 2), ...Array.from({ length: BATCH / 2 }, () => pick(old))] : fresh);
  }

  // What replay may look back at during this lesson: drawings kept from the other task.
  oldDrawings() {
    return TASKS.filter((t) => t !== this.task).flatMap((t) => this.memory[t.id]).slice(0, this.memorySize);
  }

  // Keep some drawings from the lesson that just ended. More than needed are kept, so the
  // memory slider can be raised later.
  finish(doodles, keep) {
    this.memory[this.task.id] = Array.from({ length: keep }, (_, i) => sample(this.task.labels[i % 2], doodles));
  }

  score(network, taskId) {
    const exam = this.exam[taskId];
    let right = 0;
    for (const { x, label } of exam) {
      const out = network.predict(x);
      if (out.indexOf(Math.max(...out)) === label) right++;
    }
    return right / exam.length;
  }
}
