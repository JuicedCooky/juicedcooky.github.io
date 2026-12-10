import { animate } from "https://cdn.jsdelivr.net/npm/motion@12/+esm";

const grid = document.getElementById("grid");
const checker = document.getElementById("checker");

const TARGET_CELL = 80;       // approximate square size in px
const LINE_DURATION = 1.1;    // seconds for each line to grow
const MAX_DELAY = 1.4;        // lines start at random times within this window
const PARALLAX = 40;          // max drift in px; must not exceed --parallax in style.css
const PARALLAX_SPRING = { type: "spring", stiffness: 50, damping: 18, mass: 1 };
const CROSS_DURATION = 1.6;   // seconds for each diagonal to grow (they are longer)
const CROSS_START = 0.6;      // seconds before the diagonals begin
const SHOW_CHECKER = false;   // fill alternate squares to make a checkerboard
const SVG_NS ="http://www.w3.org/2000/svg";
const reduceMotion =window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let running = [];

function build(animated) {
  running.forEach((a) => a.stop());
  running = [];
  grid.querySelectorAll(".line, .cross").forEach((el) => el.remove());

  // The grid is larger than the viewport (see --parallax); its center is still the screen center.
  const w = grid.clientWidth;
  const h = grid.clientHeight;

  // Fit whole squares to the shorter side, then center the grid on the screen.
  const cell = Math.min(w, h) / Math.max(1, Math.round(Math.min(w, h) / TARGET_CELL));
  const offsetX = ((w / 2) % cell);
  const offsetY = ((h / 2) % cell);

  checker.style.backgroundSize = `${cell * 2}px ${cell * 2}px`;
  checker.style.backgroundPosition = `${w / 2 - cell}px ${h / 2 - cell}px`;

  const lines = [];

  for (let y = offsetY; y <= h; y += cell) {
    const el = document.createElement("div");
    el.className = "line h";
    el.style.top = `${Math.round(y)}px`;
    // Grow from the left or right edge at random.
    el.style.transformOrigin = Math.random() < 0.5 ? "left center" : "right center";
    grid.appendChild(el);
    lines.push({ el, prop: "scaleX" });
  }

  for (let x = offsetX; x <= w; x += cell) {
    const el = document.createElement("div");
    el.className = "line v";
    el.style.left = `${Math.round(x)}px`;
    // Grow from the top or bottom edge at random.
    el.style.transformOrigin = Math.random() < 0.5 ? "center top" : "center bottom";
    grid.appendChild(el);
    lines.push({ el, prop: "scaleY" });
  }

  const crosses = buildCrossLines(w, h, cell, offsetX, offsetY);

  if (!animated || reduceMotion) {
    lines.forEach(({ el, prop }) => (el.style.transform = `${prop}(1)`));
    crosses.forEach((line) => line.setAttribute("stroke-dashoffset", "0"));
    checker.style.opacity = SHOW_CHECKER ? "1" : "0";
    return;
  }

  // Diagonals draw in after the main grid has started, from a random end of each line.
  crosses.forEach((line) => {
    running.push(
      animate(1, 0, {
        duration: CROSS_DURATION * (0.75 + Math.random() * 0.5),
        delay: CROSS_START + Math.random() * MAX_DELAY,
        ease: [0.65, 0, 0.35, 1],
        onUpdate: (v) => line.setAttribute("stroke-dashoffset", v),
      })
    );
  });

  checker.style.opacity = "0";

  lines.forEach(({ el, prop }) => {
    running.push(
      animate(
        el,
        { [prop]: [0, 1] },
        {
          duration: LINE_DURATION * (0.75 + Math.random() * 0.5),
          delay: Math.random() * MAX_DELAY,
          ease: [0.65, 0, 0.35, 1],
        }
      )
    );
  });

  // Once the lines are (nearly) drawn, fade in the alternating squares.
  if (SHOW_CHECKER) {
    running.push(
      animate(checker, { opacity: [0, 1] }, { duration: 1.2, delay: MAX_DELAY + LINE_DURATION * 0.9, ease: "easeOut" })
    );
  }
}

// Diagonal "cross" lines through every grid intersection, in both directions, so each
// square gets an X. Drawn as SVG so they can grow along their length like the main lines.
function buildCrossLines(w, h, cell, offsetX, offsetY) {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", "cross");
  svg.setAttribute("width", w);
  svg.setAttribute("height", h);

  const segments = [];

  // "\" lines: y = x + c. Intersections sit at c = offsetY - offsetX + k * cell.
  let c = offsetY - offsetX;
  while (c > -w) c -= cell;
  for (; c < h; c += cell) {
    const x1 = Math.max(0, -c);
    const x2 = Math.min(w, h - c);
    if (x2 > x1) segments.push([x1, x1 + c, x2, x2 + c]);
  }

  // "/" lines: y = -x + c. Intersections sit at c = offsetX + offsetY + k * cell.
  c = offsetX + offsetY;
  while (c > 0) c -= cell;
  for (; c < w + h; c += cell) {
    const x1 = Math.max(0, c - h);
    const x2 = Math.min(w, c);
    if (x2 > x1) segments.push([x1, c - x1, x2, c - x2]);
  }

  const lines = segments.map(([x1, y1, x2, y2]) => {
    // Randomly flip which end the line grows from.
    if (Math.random() < 0.5) [x1, y1, x2, y2] = [x2, y2, x1, y1];
    const line = document.createElementNS(SVG_NS, "line");
    line.setAttribute("x1", x1);
    line.setAttribute("y1", y1);
    line.setAttribute("x2", x2);
    line.setAttribute("y2", y2);
    // Normalised length makes the dash trick work for any line: offset 1 = hidden, 0 = drawn.
    line.setAttribute("pathLength", "1");
    line.setAttribute("stroke-dasharray", "1");
    line.setAttribute("stroke-dashoffset", "1");
    svg.appendChild(line);
    return line;
  });

  // Behind the main lines.
  grid.insertBefore(svg, checker.nextSibling);
  return lines;
}

build(true);

// Rebuild instantly (no replay) when the window size changes.
let resizeTimer;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => build(false), 150);
});

// Parallax: the grid drifts opposite to the mouse, following it on a spring.
if (!reduceMotion) {
  const drift = (x, y) => animate(grid, { x, y }, PARALLAX_SPRING);

  window.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const nx = e.clientX / window.innerWidth - 0.5;   // -0.5 .. 0.5
    const ny = e.clientY / window.innerHeight - 0.5;
    drift(-nx * 2 * PARALLAX, -ny * 2 * PARALLAX);
  });

  // Ease back to center when the mouse leaves the window.
  document.documentElement.addEventListener("mouseleave", () => drift(0, 0));
}
