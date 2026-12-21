// Full project archive: the featured projects with full detail, then every other project
// from the resume, with filters by area. The filter is kept in the URL (#ml, #android...).

import { PROJECTS } from "../projects-data.js";
import { ARCHIVE, FEATURED_TAGS, FILTERS } from "../projects-archive.js";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (id) => document.getElementById(id);
const pad = (n) => String(n).padStart(2, "0");

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function linkButtons(links) {
  const row = el("div", "card-links");
  for (const { label, href } of links) {
    if (!href) continue;
    const a = el("a", "action", label);
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener";
    row.append(a);
  }
  return row;
}

// Image paths in projects-data.js are relative to the home page.
const fromRoot = (src) => (/^(https?:)?\//.test(src) ? src : `../${src}`);

function media(src, label) {
  if (/\.(webm|mp4)(\?.*)?$/i.test(src)) {
    const v = el("video");
    v.src = fromRoot(src);
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    v.preload = "metadata";
    v.setAttribute("aria-label", label);
    // Play only while on screen, so scrolling the page stays smooth.
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !reduceMotion) v.play().catch(() => {});
      else v.pause();
    }).observe(v);
    return v;
  }
  const img = el("img");
  img.src = fromRoot(src);
  img.alt = label;
  img.loading = "lazy";
  return img;
}

/* ---------- Featured ---------- */

function featureCard(p, i) {
  const card = el("article", "feature-card brackets");
  card.dataset.tags = (FEATURED_TAGS[p.id] || []).join(" ");

  const images = [].concat(p.image || []);
  const mediaBox = el("div", "feature-media");
  if (images.length) mediaBox.append(media(images[0], `${p.name} screenshot`));

  const body = el("div", "feature-body");
  body.append(
    el("p", "feature-num", `${pad(i + 1)} // FEATURED`),
    el("h3", "feature-title", p.name),
    el("p", "feature-stack", p.stack),
    linkButtons(p.links || [])
  );
  const stats = el("ul", "stat-list");
  for (const s of p.stats || []) {
    const li = el("li");
    li.append(el("span", "k", s.label), s.value);
    stats.append(li);
  }
  body.append(stats);

  const details = el("div", "feature-details");
  const arch = el("div");
  const steps = el("ol");
  for (const step of p.architecture || []) steps.append(el("li", null, step));
  arch.append(el("h4", null, "Architecture flow"), steps);
  const solved = el("div");
  const list = el("ul");
  for (const e of p.edgeCases || []) {
    const li = el("li");
    li.append(el("b", null, e.title), e.text);
    list.append(li);
  }
  solved.append(el("h4", null, "Problems solved"), list);
  details.append(arch, solved);

  card.append(mediaBox, body, details);
  return card;
}

/* ---------- Archive ---------- */

const TAG_LABEL = Object.fromEntries(FILTERS);

function archiveCard(p, i) {
  const li = el("li", "archive-card");
  li.dataset.tags = p.tags.join(" ");

  const top = el("div", "card-top");
  top.append(el("span", null, `${pad(i + PROJECTS.length + 1)} //`), el("span", null, p.date));
  const tags = el("ul", "card-tags");
  for (const t of p.tags) tags.append(el("li", null, TAG_LABEL[t] || t));

  li.append(top, el("h4", "card-title", p.name), el("p", "card-tech", p.tech), tags, el("p", "card-summary", p.bullets[0]));

  if (p.bullets.length > 1) {
    const more = el("details", "card-more");
    more.append(el("summary", null, `More details (${p.bullets.length - 1})`));
    const ul = el("ul");
    for (const b of p.bullets.slice(1)) ul.append(el("li", null, b));
    more.append(ul);
    li.append(more);
  }
  if (p.links?.length) li.append(linkButtons(p.links));
  return li;
}

/* ---------- Filters ---------- */

const featured = PROJECTS.map(featureCard);
const archive = ARCHIVE.map(archiveCard);
const all = [...featured, ...archive];
$("featured").append(...featured);
$("archive").append(...archive);
$("entry-count").textContent = `${all.length} ENTRIES`;

const chips = FILTERS.map(([key, label]) => {
  const b = el("button", "filter-chip", label);
  b.type = "button";
  b.dataset.filter = key;
  b.addEventListener("click", () => {
    history.replaceState(null, "", key === "all" ? location.pathname : `#${key}`);
    apply(key);
  });
  return b;
});
$("filters").append(...chips);

function apply(key) {
  if (!TAG_LABEL[key]) key = "all";
  let shown = 0;
  for (const card of all) {
    const match = key === "all" || card.dataset.tags.split(" ").includes(key);
    card.hidden = !match;
    if (match) shown++;
  }
  for (const c of chips) c.setAttribute("aria-pressed", String(c.dataset.filter === key));
  const featuredShown = featured.some((c) => !c.hidden);
  $("featured").previousElementSibling.hidden = !featuredShown;
  $("empty-note").hidden = shown > 0;
  $("filter-count").textContent = key === "all" ? `Showing all ${all.length} projects` : `Showing ${shown} of ${all.length} projects`;
}

apply(location.hash.slice(1) || "all");
window.addEventListener("hashchange", () => apply(location.hash.slice(1) || "all"));
