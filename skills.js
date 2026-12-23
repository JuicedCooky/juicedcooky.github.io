import { animate } from "https://cdn.jsdelivr.net/npm/motion@12/+esm";
import { BRANCHES } from "./skills-data.js";

/* Skill tree: a hub ring in the middle, one branch per category, skills on a first ring
   and their children on an outer ring. Positions are recomputed whenever the panel resizes. */

const SVG_NS = "http://www.w3.org/2000/svg";
const COMPACT_BELOW = 640;    // px of panel width; below this nodes shrink and labels hide
const SECTOR_PAD = 5;         // degrees left empty at each edge of a branch's sector
const HUB_GAP = 26;           // px between the hub ring and a branch node
const TICK_SPAN = [4, 13];    // degrees from a branch's angle where the hub's bracket ticks start and end
const RING_GAP = 3.5;         // degrees of empty ring each side of a branch's connection point

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (id) => document.getElementById(id);

const els = {
  section: $("skills"),
  panel: $("tree"),
  lines: $("tree-lines"),
  nodes: $("tree-nodes"),
  hub: $("tree-hub"),
  ring: $("tree-ring"),
  hubKicker: $("hub-kicker"),
  hubName: $("hub-name"),
  path: $("readout-path"),
  name: $("readout-name"),
  note: $("readout-note"),
};

// Small line icons for the branch nodes, drawn on a 24px grid.
const GLYPHS = {
  cloud: '<path d="M7 18h10.5a4 4 0 0 0 .4-7.98A6 6 0 0 0 6.3 9.1 4.5 4.5 0 0 0 7 18z"/>',
  ml: '<circle cx="5" cy="6" r="2"/><circle cx="5" cy="18" r="2"/><circle cx="19" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><path d="M7 6.8l3.2 4M7 17.2l3.2-4M14 12h3"/>',
  systems: '<rect x="7" y="7" width="10" height="10" rx="1"/><path d="M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4"/>',
  web: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14"/>',
};

const rad = (deg) => (deg * Math.PI) / 180;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function svg(tag, attrs) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}

/* Model ------------------------------------------------------------ */

const nodes = [];   // { kind, name, abbr, note, branch, parent, el, x, y }
const edges = [];   // { from, to, path } where from is null for the hub

function addNode(kind, data, branch, parent) {
  const node = { kind, name: data.name, abbr: data.abbr, note: data.note, branch, parent, x: 0, y: 0 };
  const btn = el("button", `node node-${kind}`);
  btn.type = "button";
  btn.style.setProperty("--c", branch.color);
  btn.setAttribute("aria-label", kind === "branch" ? `${data.name} branch` : `${data.name}, ${branch.name}`);
  if (kind === "branch") {
    btn.innerHTML = `<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true">${GLYPHS[branch.id] ?? ""}</svg>`;
  } else {
    btn.append(el("span", "abbr", data.abbr));
  }
  btn.append(el("span", "node-label", data.name));
  node.el = btn;
  nodes.push(node);

  const path = svg("path", { class: `edge edge-${kind}`, stroke: branch.color, pathLength: 1 });
  edges.push({ from: parent, to: node, path });
  return node;
}

for (const branch of BRANCHES) {
  const root = addNode("branch", branch, branch, null);
  root.skills = branch.skills.map((skill) => {
    const node = addNode("skill", skill, branch, root);
    node.children = (skill.children ?? []).map((child) => addNode("leaf", child, branch, node));
    return node;
  });
  branch.root = root;
}

// Edges first so lines sit under the hub ticks; nodes in branch order for a sensible tab order.
els.lines.append(...edges.map((e) => e.path));
const ticks = BRANCHES.map((b) => {
  const g = svg("g", { class: "hub-ticks", stroke: b.color });
  g.append(svg("path", {}), svg("path", {}));
  els.lines.append(g);
  return g;
});
els.nodes.append(...nodes.map((n) => n.el));

// Hub ring: a conic gradient through the branch colors, with a gap where each branch connects.
function paintRing() {
  const sorted = [...BRANCHES].sort((a, b) => a.angle - b.angle);
  // CSS conic angles start at the top and run clockwise; ours start at the right.
  const css = (b) => (((b.angle + 90) % 360) + 360) % 360;
  const start = css(sorted[0]) - RING_GAP;
  const at = (b) => (((css(b) - start) % 360) + 360) % 360;
  const stops = [`transparent 0deg ${2 * RING_GAP}deg`, `${sorted[0].color} ${2 * RING_GAP}deg`];
  for (const b of sorted.slice(1)) {
    const p = at(b);
    stops.push(`${b.color} ${p - RING_GAP}deg`, `transparent ${p - RING_GAP}deg ${p + RING_GAP}deg`, `${b.color} ${p + RING_GAP}deg`);
  }
  stops.push(`${sorted[0].color} 360deg`);
  els.ring.style.background = `conic-gradient(from ${start}deg, ${stops.join(", ")})`;
}
paintRing();

/* Layout ----------------------------------------------------------- */

let size = { w: 0, h: 0, cx: 0, cy: 0, hubR: 0 };

function layout() {
  const w = els.panel.clientWidth;
  const h = els.panel.clientHeight;
  if (!w || !h) return;
  const compact = w < COMPACT_BELOW;
  els.panel.classList.toggle("compact", compact);

  const S = compact ? { branch: 42, skill: 34, leaf: 28, label: 4 } : { branch: 54, skill: 42, leaf: 36, label: 22 };
  const cx = w / 2;
  const cy = h / 2;
  // On a phone the side branches have little width to grow into, so the hub gives some up.
  const hubR = compact ? 42 : Math.max(48, Math.min(92, Math.min(w, h) * 0.16));
  const hubGap = compact ? 12 : HUB_GAP;
  const sx = w / 2 - S.skill / 2 - (compact ? 4 : 48);   // room for labels at the sides
  const sy = h / 2 - S.skill / 2 - S.label - 8;
  const diag = (Math.atan2(sy, sx) * 180) / Math.PI;   // angle of the panel's corner from the center
  size = { w, h, cx, cy, hubR };

  // Distance from the center to the edge of the usable ellipse, along angle a.
  const edge = (a) => 1 / Math.hypot(Math.cos(rad(a)) / sx, Math.sin(rad(a)) / sy);
  const place = (node, a, d, px) => {
    node.x = cx + Math.cos(rad(a)) * d;
    node.y = cy + Math.sin(rad(a)) * d;
    node.el.style.setProperty("--size", `${px}px`);
    node.el.style.left = `${node.x}px`;
    node.el.style.top = `${node.y}px`;
  };

  for (const branch of BRANCHES) {
    const a0 = branch.angle;
    const d0 = hubR + hubGap + S.branch / 2;
    place(branch.root, a0, d0, S.branch);

    // Branches pointing at the long sides of the panel get the wider sectors.
    const horizontal = Math.abs(Math.cos(rad(a0))) > Math.abs(Math.sin(rad(a0)));
    const half = (horizontal ? diag : 90 - diag) - SECTOR_PAD;
    const slots = branch.root.skills.reduce((n, s) => n + Math.max(1, s.children.length), 0);
    const slot = (2 * half) / slots;

    // A skill sits halfway between the middle of its children and an even spacing of the skills,
    // so a skill with one child doesn't crowd its neighbour.
    const count = branch.root.skills.length;
    let cursor = a0 - half;
    branch.root.skills.forEach((skill, k) => {
      const span = Math.max(1, skill.children.length) * slot;
      const even = a0 - half + ((k + 0.5) * 2 * half) / count;
      const a1 = (cursor + span / 2 + even) / 2;
      const outer = edge(a1);
      // Every other skill steps inward, into the free space by the branch node, so neighbours
      // on a crowded ring don't touch.
      const minGap = S.branch / 2 + S.skill / 2 + (compact ? 6 : 14);
      const d1 = count > 2 && k % 2
        ? d0 + Math.max(minGap, (outer - d0) * 0.32)
        : d0 + Math.max(minGap, (outer - d0) * 0.5);
      place(skill, a1, d1, S.skill);

      skill.children.forEach((leaf, i) => {
        const a2 = cursor + (i + 0.5) * slot;
        const far = edge(a2);
        const stagger = skill.children.length > 1 && i % 2 ? (far - d1) * 0.2 : 0;
        place(leaf, a2, far - stagger, S.leaf);
      });
      cursor += span;
    });
  }

  els.lines.setAttribute("viewBox", `0 0 ${w} ${h}`);
  els.hub.style.setProperty("--hub", `${hubR * 2}px`);

  for (const e of edges) {
    const fromX = e.from ? e.from.x : cx + Math.cos(rad(e.to.branch.angle)) * (hubR + 2);
    const fromY = e.from ? e.from.y : cy + Math.sin(rad(e.to.branch.angle)) * (hubR + 2);
    e.path.setAttribute("d", `M${fromX.toFixed(1)} ${fromY.toFixed(1)}L${e.to.x.toFixed(1)} ${e.to.y.toFixed(1)}`);
  }

  BRANCHES.forEach((b, i) => {
    const r = hubR + 8;
    const arc = (a, b2) => {
      const p = (deg) => `${(cx + Math.cos(rad(deg)) * r).toFixed(1)} ${(cy + Math.sin(rad(deg)) * r).toFixed(1)}`;
      return `M${p(a)}A${r} ${r} 0 0 1 ${p(b2)}`;
    };
    const [left, right] = ticks[i].children;
    left.setAttribute("d", arc(b.angle - TICK_SPAN[1], b.angle - TICK_SPAN[0]));
    right.setAttribute("d", arc(b.angle + TICK_SPAN[0], b.angle + TICK_SPAN[1]));
  });
}

new ResizeObserver(layout).observe(els.panel);
layout();

/* Selection -------------------------------------------------------- */

const DEFAULT = {
  kicker: "SKILL TREE",
  name: "Skills",
  path: "// SKILL.TREE",
  title: `${BRANCHES.length} branches, ${nodes.length - BRANCHES.length} skills`,
  note: "Hover or tap a node to inspect it. Pick a branch to light up everything in it.",
};

let pinned = null;

function chain(node) {
  const out = [];
  for (let n = node; n; n = n.parent) out.unshift(n);
  return out;
}

function show(node) {
  els.panel.classList.toggle("has-active", !!node);
  const lit = new Set();
  if (node) {
    chain(node).forEach((n) => lit.add(n));
    if (node.kind === "branch") nodes.filter((n) => n.branch === node.branch).forEach((n) => lit.add(n));
  }
  for (const n of nodes) {
    n.el.classList.toggle("lit", lit.has(n));
    n.el.classList.toggle("current", n === node);
    n.el.setAttribute("aria-pressed", String(n === pinned));
  }
  for (const e of edges) e.path.classList.toggle("lit", lit.has(e.to));

  if (!node) {
    els.hub.style.removeProperty("--c");
    els.path.parentElement.style.removeProperty("--c");
    els.hubKicker.textContent = DEFAULT.kicker;
    els.hubName.textContent = DEFAULT.name;
    els.path.textContent = DEFAULT.path;
    els.name.textContent = DEFAULT.title;
    els.note.textContent = DEFAULT.note;
    return;
  }

  const branch = node.branch;
  els.hub.style.setProperty("--c", branch.color);
  els.hubKicker.textContent = node.kind === "branch" ? "BRANCH" : branch.name.toUpperCase();
  els.hubName.textContent = node.name;
  els.path.textContent = "// SKILL.TREE > " + chain(node).map((n) => n.name.toUpperCase()).join(" > ");
  els.name.textContent = node.name;
  if (node.kind === "branch") {
    const count = nodes.filter((n) => n.branch === branch && n.kind !== "branch").length;
    els.note.textContent = `${count} skills: ${branch.root.skills.map((s) => s.name).join(", ")}.`;
  } else {
    const kids = node.children?.length ? `Leads to ${node.children.map((c) => c.name).join(", ")}.` : "";
    els.note.textContent = [node.note, kids].filter(Boolean).join(" ") || `Part of the ${branch.name} branch.`;
  }
  els.path.parentElement.style.setProperty("--c", branch.color);
}

for (const n of nodes) {
  n.el.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") show(n); });
  n.el.addEventListener("focus", () => show(n));
  n.el.addEventListener("click", () => {
    pinned = pinned === n ? null : n;
    show(pinned ?? n);
  });
}
els.panel.addEventListener("pointerleave", () => show(pinned));
els.nodes.addEventListener("focusout", (e) => { if (!els.nodes.contains(e.relatedTarget)) show(pinned); });
// Clicking empty space in the panel clears the pinned node.
els.panel.addEventListener("click", (e) => {
  if (!e.target.closest(".node")) { pinned = null; show(null); }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && pinned) { pinned = null; show(null); }
});
show(null);

/* Reveal ----------------------------------------------------------- */

// Runs once the section first becomes the current one, so the tree builds over the faded-in backdrop.
function whenFocused(run) {
  const focused = () => document.body.dataset.section === "skills";
  if (focused()) return run();
  const watch = new MutationObserver(() => {
    if (focused()) { watch.disconnect(); run(); }
  });
  watch.observe(document.body, { attributes: true, attributeFilter: ["data-section"] });
}

if (!reduceMotion) {
  whenFocused(() => {
    const ease = [0.22, 1, 0.36, 1];
    animate(els.section.querySelector(".section-head"), { opacity: [0, 1], y: [12, 0] }, { duration: 0.5, ease: "easeOut" });
    animate(els.hub, { opacity: [0, 1], scale: [0.6, 1] }, { duration: 0.6, ease });
    animate(els.ring, { rotate: [-120, 0] }, { duration: 1.1, ease });
    const depth = { branch: 0, skill: 1, leaf: 2 };
    for (const e of edges) {
      const d = depth[e.to.kind];
      // Web Animations, not Motion: Motion writes an SVG attribute, which the CSS starting state overrides.
      e.path.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
        duration: 450, delay: 350 + d * 350, easing: "ease-out", fill: "forwards",
      });
    }
    nodes.forEach((n) => {
      const d = depth[n.kind];
      animate(n.el, { opacity: [0, 1], scale: [0.4, 1] }, { duration: 0.4, delay: 0.6 + d * 0.35 + Math.random() * 0.15, ease });
    });
    animate(ticks, { opacity: [0, 1] }, { duration: 0.4, delay: 0.5 });
  });
}
