import { animate, inView } from "https://cdn.jsdelivr.net/npm/motion@12/+esm";
import { PROJECTS, SEE_MORE_HREF } from "./projects-data.js";

const TABS = [
  { key: "architecture", label: "Architecture flow" },
  { key: "edgeCases", label: "Edge cases solved" },
  { key: "logs", label: "System logs" },
];

/* ------------------------------------------------------------------ */

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (id) => document.getElementById(id);

const els = {
  section: $("projects"),
  dossier: $("dossier"),
  inner: $("dossier-inner"),
  title: $("p-title"),
  stack: $("p-stack"),
  actions: $("p-actions"),
  preview: $("p-preview"),
  tabs: $("p-tabs"),
  stats: $("p-stats"),
  detailHead: $("p-detail-head"),
  detail: $("p-detail"),
  list: $("project-list"),
  crumb: $("crumb-current"),
};

let current = 0;
let currentTab = "edgeCases";

const pad = (n) => String(n).padStart(2, "0");

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

/* Selector list ---------------------------------------------------- */

function renderList() {
  els.list.replaceChildren(
    ...PROJECTS.map((p, i) => {
      const li = el("li");
      const btn = el("button", "project-btn");
      btn.type = "button";
      btn.append(el("span", "num", `${pad(i + 1)} //`), el("span", "name", p.name), el("span", "tag", "[Selected]"));
      btn.addEventListener("click", () => select(i));
      li.append(btn);
      return li;
    }),
    renderSeeMore()
  );
}

function renderSeeMore() {
  const li = el("li");
  const a = el("a", "project-btn see-more");
  a.href = SEE_MORE_HREF;
  if (/^https?:/.test(SEE_MORE_HREF)) {
    a.target = "_blank";
    a.rel = "noopener";
  }
  a.append(el("span", "name", "See more"), el("span", "arrow", "→"));
  li.append(a);
  return li;
}

function markSelected() {
  els.list.querySelectorAll("button.project-btn").forEach((btn, i) => {
    btn.setAttribute("aria-current", i === current ? "true" : "false");
  });
}

/* Dossier ---------------------------------------------------------- */

function renderDossier() {
  const p = PROJECTS[current];

  els.title.textContent = `Project ${pad(current + 1)}: ${p.name}`;
  els.stack.textContent = `(${p.stack})`;
  els.crumb.textContent = `${p.id.toUpperCase()}.SYS`;

  els.actions.replaceChildren(
    ...p.links.map(({ label, href }) => {
      const a = el("a", "action", label);
      if (href) {
        a.href = href;
        a.target = "_blank";
        a.rel = "noopener";
      } else {
        a.setAttribute("aria-disabled", "true");
      }
      return a;
    })
  );

  if (p.image) {
    const img = el("img");
    img.src = p.image;
    img.alt = `${p.name} screenshot`;
    els.preview.replaceChildren(img);
  } else {
    const ph = el("div", "preview-placeholder");
    ph.append(el("div", "big", pad(current + 1)), el("div", "small", "PREVIEW // PENDING"));
    els.preview.replaceChildren(ph);
  }

  els.stats.replaceChildren(
    ...p.stats.map(({ label, value, meter }) => {
      const card = el("div", "stat");
      card.append(el("div", "stat-label", `${label}:`), el("div", "stat-value", value));
      if (meter != null) {
        const bar = el("div", "meter");
        const fill = el("span");
        fill.style.width = `${Math.round(meter * 100)}%`;
        bar.append(fill);
        card.append(bar);
      }
      return card;
    })
  );

  renderTabs();
  renderDetail();
}

function renderTabs() {
  els.tabs.replaceChildren(
    ...TABS.map(({ key, label }) => {
      const btn = el("button", "tab", `[ ${label} ]`);
      btn.type = "button";
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", key === currentTab ? "true" : "false");
      btn.addEventListener("click", () => {
        if (key === currentTab) return;
        currentTab = key;
        renderTabs();
        renderDetail(true);
      });
      return btn;
    })
  );
}

function renderDetail(animated = false) {
  const p = PROJECTS[current];
  els.detailHead.textContent = TABS.find((t) => t.key === currentTab).label;

  let content;
  if (currentTab === "architecture") {
    content = el("ol");
    p.architecture.forEach((step, i) => {
      const li = el("li");
      li.append(el("span", "step-num", `${pad(i + 1)} →`), document.createTextNode(step));
      content.append(li);
    });
  } else if (currentTab === "edgeCases") {
    content = el("ul");
    p.edgeCases.forEach(({ title, text }) => {
      const li = el("li");
      li.append(el("div", "item-title", `${title}:`), el("div", "item-text", text));
      content.append(li);
    });
  } else {
    content = el("div", "log");
    p.logs.forEach(([tag, line], i) => {
      const b = el("b", null, `[${tag.toUpperCase()}]`);
      content.append(b, document.createTextNode(` ${line}${i < p.logs.length - 1 ? "\n" : ""}`));
    });
  }

  els.detail.replaceChildren(content);

  if (animated && !reduceMotion) {
    animate(els.detail, { opacity: [0, 1], y: [6, 0] }, { duration: 0.3, ease: "easeOut" });
  }
}

function select(i) {
  if (i === current) return;
  current = i;
  markSelected();
  renderDossier();

  if (!reduceMotion) {
    animate(els.inner, { opacity: [0, 1], x: [14, 0] }, { duration: 0.35, ease: [0.22, 1, 0.36, 1] });
    // Meters fill from empty each time a project is shown.
    els.stats.querySelectorAll(".meter span").forEach((fill) => {
      animate(fill, { scaleX: [0, 1] }, { duration: 0.8, delay: 0.15, ease: "easeOut" });
    });
  }
}

/* Init ------------------------------------------------------------- */

renderList();
markSelected();
renderDossier();

// Reveal once, when the section scrolls into view. Same left-anchored grow as the menu.
if (!reduceMotion) {
  const stop = inView(
    els.section,
    () => {
      animate(els.section.querySelector(".section-head"), { opacity: [0, 1], y: [12, 0] }, { duration: 0.5, ease: "easeOut" });

      animate(
        els.dossier,
        { clipPath: ["inset(-10px 100% -10px -10px)", "inset(-10px -10px -10px -10px)"] },
        { duration: 0.8, delay: 0.15, ease: [0.22, 1, 0.36, 1] }
      );

      els.list.querySelectorAll("li").forEach((li, i) => {
        animate(li, { opacity: [0, 1], x: [16, 0] }, { duration: 0.4, delay: 0.35 + i * 0.08, ease: "easeOut" });
      });

      els.stats.querySelectorAll(".meter span").forEach((fill) => {
        animate(fill, { scaleX: [0, 1] }, { duration: 0.9, delay: 0.7, ease: "easeOut" });
      });

      stop();
    },
    { amount: 0.15 }
  );
}
