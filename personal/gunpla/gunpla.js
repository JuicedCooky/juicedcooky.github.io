// Gunpla builds page: one section per grade, filter chips, and a photo viewer.
// The grade filter is kept in the URL (#hg, #mg...). All content comes from builds.js.

import { BUILDS, GRADES } from "./builds.js?v=20261225-3";

const $ = (id) => document.getElementById(id);
const PHOTO_DIR = "photos/";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

const photoSrc = (p) => (/^(https?:)?\//.test(p) ? p : PHOTO_DIR + p);

function formatMonth(ym) {
  const [y, m] = String(ym || "").split("-");
  return y ? (m ? `${MONTHS[Number(m) - 1]} ${y}` : y) : "";
}

// Newest finished first; undated builds keep their order at the end.
const builds = BUILDS
  .filter((b) => b && b.name && Array.isArray(b.photos) && b.photos.length)
  .map((b) => ({ ...b, grade: GRADES.some((g) => g.id === b.grade) ? b.grade : "other" }))
  .sort((a, b) => String(b.finished || "").localeCompare(String(a.finished || "")));

const byGrade = new Map(GRADES.map((g) => [g.id, builds.filter((b) => b.grade === g.id)]));
const shownGrades = GRADES.filter((g) => g.core || byGrade.get(g.id).length);

// A photo that fails to load shows its path instead of a broken image icon.
function photo(src, alt) {
  const img = el("img");
  img.src = photoSrc(src);
  img.alt = alt;
  img.loading = "lazy";
  img.decoding = "async";
  img.addEventListener("error", () => {
    const miss = el("span", "photo-missing", `Missing: ${PHOTO_DIR}${src}`);
    img.replaceWith(miss);
  }, { once: true });
  return img;
}

// ---------- Header counts ----------

$("build-count").textContent = `${builds.length} BUILD${builds.length === 1 ? "" : "S"} LOGGED`;

// ---------- Grade sections ----------

const groups = $("grade-groups");
const sections = new Map();

for (const g of shownGrades) {
  const list = byGrade.get(g.id);
  const section = el("section", "grade-group");
  section.id = `grade-${g.id}`;
  section.setAttribute("aria-labelledby", `grade-${g.id}-title`);

  const head = el("div", "grade-head");
  const title = el("h3", "grade-title");
  title.id = `grade-${g.id}-title`;
  title.append(el("span", "grade-badge", g.label), ` ${g.name}`);
  const meta = el("p", "grade-meta", `${g.scale} // ${list.length} build${list.length === 1 ? "" : "s"}`);
  head.append(title, meta);
  section.append(head);

  if (list.length) {
    const grid = el("ol", "build-grid");
    for (const b of list) grid.append(card(b));
    section.append(grid);
  } else {
    section.append(el("p", "grade-empty", `No ${g.label} builds posted yet.`));
  }

  groups.append(section);
  sections.set(g.id, section);
}

function card(b) {
  const li = el("li", "build-card");
  const button = el("button", "build-open");
  button.type = "button";
  button.setAttribute("aria-label", `View ${b.photos.length} photo${b.photos.length === 1 ? "" : "s"} of ${b.name}`);

  const media = el("span", "build-media");
  media.append(photo(b.photos[0], b.name));
  if (b.photos.length > 1) media.append(el("span", "build-count", `${b.photos.length} photos`));

  const body = el("span", "build-body");
  body.append(el("span", "build-name", b.name));
  const sub = [b.series, formatMonth(b.finished)].filter(Boolean).join(" // ");
  if (sub) body.append(el("span", "build-sub", sub));

  button.append(media, body);
  button.addEventListener("click", () => viewer.open(b, 0, button));
  li.append(button);
  return li;
}

// ---------- Filters ----------

const filters = $("grade-filters");
const chips = new Map();

function addChip(id, label, count) {
  const chip = el("button", "filter-chip", `${label} (${count})`);
  chip.type = "button";
  chip.setAttribute("aria-pressed", "false");
  chip.addEventListener("click", () => {
    history.replaceState(null, "", id === "all" ? location.pathname : `#${id}`);
    applyFilter(id);
  });
  filters.append(chip);
  chips.set(id, chip);
}

addChip("all", "All", builds.length);
for (const g of shownGrades) addChip(g.id, g.label, byGrade.get(g.id).length);

function applyFilter(id) {
  if (!chips.has(id)) id = "all";
  for (const [key, chip] of chips) chip.setAttribute("aria-pressed", String(key === id));
  for (const [key, section] of sections) section.hidden = id !== "all" && key !== id;
}

applyFilter(location.hash.slice(1).toLowerCase() || "all");
window.addEventListener("hashchange", () => applyFilter(location.hash.slice(1).toLowerCase() || "all"));

// ---------- Photo viewer ----------

const viewer = (() => {
  const dialog = $("viewer");
  const frame = $("viewer-frame");
  const name = $("viewer-name");
  const meta = $("viewer-meta");
  const notes = $("viewer-notes");
  const counter = $("viewer-counter");
  const prev = $("viewer-prev");
  const next = $("viewer-next");
  let build = null;
  let index = 0;
  let returnTo = null;

  function show(i) {
    const n = build.photos.length;
    index = (i + n) % n;
    frame.replaceChildren(photo(build.photos[index], `${build.name}, photo ${index + 1} of ${n}`));
    counter.textContent = `${String(index + 1).padStart(2, "0")} / ${String(n).padStart(2, "0")}`;
    prev.hidden = next.hidden = n < 2;
  }

  function open(b, i, from) {
    build = b;
    returnTo = from;
    const grade = GRADES.find((g) => g.id === b.grade);
    name.textContent = b.name;
    meta.textContent = [`${grade.label} ${grade.scale}`, b.series, formatMonth(b.finished)].filter(Boolean).join(" // ");
    notes.textContent = b.notes || "";
    notes.hidden = !b.notes;
    show(i);
    dialog.showModal();
  }

  prev.addEventListener("click", () => show(index - 1));
  next.addEventListener("click", () => show(index + 1));
  $("viewer-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => returnTo?.focus());
  dialog.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") show(index - 1);
    if (e.key === "ArrowRight") show(index + 1);
  });
  // A click on the dimmed backdrop (the dialog itself, outside its panel) closes it.
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });

  // Swipe between photos on touch screens.
  let startX = null;
  frame.addEventListener("pointerdown", (e) => { startX = e.clientX; });
  frame.addEventListener("pointerup", (e) => {
    if (startX == null) return;
    const dx = e.clientX - startX;
    startX = null;
    if (Math.abs(dx) > 40) show(index + (dx < 0 ? 1 : -1));
  });

  return { open };
})();
