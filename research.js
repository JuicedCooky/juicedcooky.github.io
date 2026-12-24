import { animate, inView } from "https://cdn.jsdelivr.net/npm/motion@12/+esm";
import { METHODS, METRICS } from "./research-data.js";

/* Research section: a bar chart of the thesis results, one metric at a time.
   Bars start at zero; negative metrics grow leftward from a zero line on the right.
   The best method in each metric is drawn in the accent colour, the rest in muted ink. */

const $ = (id) => document.getElementById(id);
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const els = {
  section: $("research"),
  tabs: $("r-tabs"),
  title: $("r-chart-title"),
  chart: $("r-chart"),
  caption: $("r-caption"),
  takeaway: $("r-takeaway"),
  tip: $("r-tip"),
};

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

// A true minus sign reads better than a hyphen in a column of numbers.
const fmt = (v, unit) => `${v > 0 && unit === "" ? "+" : ""}${v.toFixed(2)}${unit}`.replace("-", "\u2212");

function bestIndex(m) {
  const score = (v) => (m.better === "high" ? v : m.better === "low" ? -v : -Math.abs(v));
  return m.values.reduce((best, v, i) => (score(v) > score(m.values[best]) ? i : best), 0);
}

function rankText(m, i) {
  const score = (v) => (m.better === "high" ? v : m.better === "low" ? -v : -Math.abs(v));
  const rank = 1 + m.values.filter((v) => score(v) > score(m.values[i])).length;
  return rank === 1 ? "Best of 5" : `${rank} of 5`;
}

/* Rows are built once; switching metric only changes widths and text, so bars animate. */
const rows = METHODS.map((name) => {
  const row = el("li", "r-row");
  const label = el("span", "r-label", name);
  const track = el("span", "r-track");
  const bar = el("span", "r-bar");
  const value = el("span", "r-value");
  track.append(bar);
  row.append(label, track, value);
  els.chart.append(row);
  return { row, bar, value, track };
});

const ref = el("span", "r-ref");
ref.append(el("span", "r-ref-label"));
els.chart.append(ref);

let current = METRICS[0];

function render(m) {
  current = m;
  const best = bestIndex(m);
  const negative = m.values.every((v) => v <= 0);
  els.chart.classList.toggle("negative", negative);
  els.title.textContent = m.title;
  els.caption.textContent = m.caption;
  els.takeaway.textContent = m.takeaway;

  rows.forEach((r, i) => {
    const v = m.values[i];
    r.bar.style.width = `${Math.min(100, (Math.abs(v) / m.max) * 100)}%`;
    r.value.textContent = fmt(v, m.unit);
    r.row.classList.toggle("best", i === best);
    r.row.dataset.rank = rankText(m, i);
  });

  if (m.ref) {
    ref.hidden = false;
    ref.style.setProperty("--at", String(m.ref.value / m.max));
    ref.firstChild.textContent = `${m.ref.label} ${m.ref.value.toFixed(2)}${m.unit}`;
  } else {
    ref.hidden = true;
  }

  for (const btn of els.tabs.children) {
    const on = btn.dataset.key === m.key;
    btn.setAttribute("aria-selected", String(on));
    btn.tabIndex = on ? 0 : -1;
  }
}

/* Tabs ------------------------------------------------------------- */

METRICS.forEach((m) => {
  const btn = el("button", "tab", m.tab);
  btn.type = "button";
  btn.setAttribute("role", "tab");
  btn.setAttribute("aria-controls", "r-chart-box");
  btn.dataset.key = m.key;
  btn.addEventListener("click", () => render(m));
  els.tabs.append(btn);
});

// Arrow keys move between tabs, as in the project dossier.
els.tabs.addEventListener("keydown", (e) => {
  const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
  if (!dir) return;
  const i = METRICS.indexOf(current);
  const next = METRICS[(i + dir + METRICS.length) % METRICS.length];
  render(next);
  els.tabs.querySelector(`[data-key="${next.key}"]`).focus();
});

/* Hover tooltip ------------------------------------------------------ */

rows.forEach((r, i) => {
  r.row.addEventListener("pointerenter", () => {
    els.tip.replaceChildren(
      el("strong", null, METHODS[i]),
      el("span", null, `${current.tab}: ${fmt(current.values[i], current.unit)}`),
      el("span", "r-tip-rank", r.row.dataset.rank),
    );
    els.tip.hidden = false;
  });
  r.row.addEventListener("pointermove", (e) => {
    const box = els.tip.parentElement.getBoundingClientRect();
    els.tip.style.left = `${e.clientX - box.left}px`;
    els.tip.style.top = `${e.clientY - box.top}px`;
  });
  r.row.addEventListener("pointerleave", () => { els.tip.hidden = true; });
});

render(METRICS[0]);

/* Reveal ----------------------------------------------------------- */

if (!reduceMotion) {
  const stop = inView(els.section, () => {
    stop();
    const ease = [0.22, 1, 0.36, 1];
    animate(els.section.querySelector(".section-head"), { opacity: [0, 1], y: [12, 0] }, { duration: 0.5, ease: "easeOut" });
    animate(els.section.querySelector(".paper"), { opacity: [0, 1], y: [16, 0] }, { duration: 0.6, delay: 0.1, ease });
    els.section.querySelectorAll(".finding").forEach((card, i) => {
      animate(card, { opacity: [0, 1], y: [12, 0] }, { duration: 0.45, delay: 0.35 + i * 0.1, ease: "easeOut" });
    });
  }, { amount: 0.2 });
}
