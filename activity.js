import { animate, inView } from "https://cdn.jsdelivr.net/npm/motion@12/+esm";

/* Activity section: public GitHub activity from github-activity.json, which a daily
   GitHub Action refreshes (scripts/github_activity.py). Draws headline stats, the
   contribution calendar, recently pushed repositories and main languages. */

const $ = (id) => document.getElementById(id);
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const DAY = 86400000;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

// Calendar dates are plain days; keep them in UTC so no time zone shifts them.
const parseDay = (s) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
const fmtDay = (d, opts) => d.toLocaleDateString("en-CA", { timeZone: "UTC", ...opts });
const plural = (n, word) => `${n.toLocaleString("en-CA")} ${word}${n === 1 ? "" : "s"}`;

function ago(iso) {
  const days = Math.floor((Date.now() - new Date(iso)) / DAY);
  if (days < 1) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  const months = Math.round(days / 30);
  return months < 12 ? `${months} month${months === 1 ? "" : "s"} ago` : `${Math.round(days / 365)} yr ago`;
}

// GitHub-style levels: 0 for no contributions, then quartiles of the active days.
function levels(counts) {
  const active = counts.filter((c) => c > 0).sort((a, b) => a - b);
  const q = (p) => active[Math.min(active.length - 1, Math.floor(p * active.length))] ?? 1;
  const t = [q(0.25), q(0.5), q(0.75)];
  return (c) => (c === 0 ? 0 : c <= t[0] ? 1 : c <= t[1] ? 2 : c <= t[2] ? 3 : 4);
}

function stats(days) {
  let longest = 0, run = 0, busiest = days[0];
  for (const d of days) {
    run = d.count > 0 ? run + 1 : 0;
    longest = Math.max(longest, run);
    if (d.count > busiest.count) busiest = d;
  }
  return {
    active: days.filter((d) => d.count > 0).length,
    longest,
    busiest,
  };
}

function renderStats(data, days) {
  const s = stats(days);
  const items = [
    ["Contributions", data.total.toLocaleString("en-CA"), "in the last 12 months"],
    ["Active days", String(s.active), `of ${days.length}`],
    ["Longest streak", plural(s.longest, "day"), "in a row"],
    ["Busiest day", plural(s.busiest.count, "contribution"), fmtDay(s.busiest.date, { month: "short", day: "numeric", year: "numeric" })],
  ];
  $("gh-stats").replaceChildren(...items.map(([k, v, note]) => {
    const li = el("li");
    li.append(el("span", "k", k), el("span", "v", v), el("span", "n", note));
    return li;
  }));
}

function renderCalendar(data, days) {
  const cal = $("gh-cal");
  const level = levels(data.counts);
  const weeks = Math.ceil((days[0].date.getUTCDay() + days.length) / 7);
  cal.style.setProperty("--weeks", weeks);

  // Month labels sit above the first week that starts in each month.
  const months = el("div", "gh-months");
  let lastMonth = -1, lastCol = -3;
  for (let w = 0; w < weeks; w++) {
    const first = days[Math.max(0, w * 7 - days[0].date.getUTCDay())];
    const m = first.date.getUTCMonth();
    if (m !== lastMonth && w - lastCol >= 3) {
      const label = el("span", null, fmtDay(first.date, { month: "short" }));
      label.style.gridColumn = String(w + 1);
      months.append(label);
      lastCol = w;
    }
    lastMonth = m;
  }

  const wd = el("div", "gh-weekdays");
  ["", "Mon", "", "Wed", "", "Fri", ""].forEach((t) => wd.append(el("span", null, t)));

  const grid = el("div", "gh-grid");
  const offset = days[0].date.getUTCDay();
  for (let i = 0; i < offset; i++) grid.append(el("span", "gh-day pad"));
  for (const d of days) {
    const cell = el("span", "gh-day");
    cell.dataset.l = String(level(d.count));
    cell.dataset.tip = `${d.count === 0 ? "No" : d.count} contribution${d.count === 1 ? "" : "s"} on ${fmtDay(d.date, { weekday: "short", month: "short", day: "numeric", year: "numeric" })}`;
    grid.append(cell);
  }

  cal.replaceChildren(months, wd, grid);
  cal.setAttribute("aria-label",
    `Contribution calendar: ${data.total} contributions from ${fmtDay(days[0].date, { month: "long", day: "numeric", year: "numeric" })} to ${fmtDay(days.at(-1).date, { month: "long", day: "numeric", year: "numeric" })}. Monthly totals are in the table below.`);

  // Hover tooltip, placed over the cell inside the calendar's wrapper.
  const tip = $("gh-tip");
  const wrap = tip.parentElement;
  grid.addEventListener("pointerover", (e) => {
    const cell = e.target.closest(".gh-day:not(.pad)");
    if (!cell) return;
    tip.textContent = cell.dataset.tip;
    tip.hidden = false;
    const c = cell.getBoundingClientRect(), w = wrap.getBoundingClientRect();
    const x = Math.min(Math.max(c.left + c.width / 2 - w.left, tip.offsetWidth / 2), w.width - tip.offsetWidth / 2);
    tip.style.left = `${x}px`;
    tip.style.top = `${c.top - w.top - 6}px`;
  });
  grid.addEventListener("pointerleave", () => { tip.hidden = true; });

  // On narrow screens the calendar scrolls sideways; start at the most recent weeks.
  const scroll = $("gh-cal-scroll");
  requestAnimationFrame(() => { scroll.scrollLeft = scroll.scrollWidth; });
}

function renderTable(days) {
  const rows = new Map();
  for (const d of days) {
    const key = fmtDay(d.date, { month: "short", year: "numeric" });
    const r = rows.get(key) || { total: 0, active: 0 };
    r.total += d.count;
    if (d.count) r.active += 1;
    rows.set(key, r);
  }
  $("gh-months").tBodies[0].replaceChildren(...[...rows].map(([month, r]) => {
    const tr = el("tr");
    tr.append(el("th", null, month), el("td", null, String(r.total)), el("td", null, String(r.active)));
    tr.firstChild.scope = "row";
    return tr;
  }));
}

function renderRepos(data) {
  $("gh-repos").replaceChildren(...data.recent.map((r) => {
    const li = el("li", "gh-repo");
    const top = el("div", "gh-repo-top");
    const name = el("a", "gh-repo-name", r.name);
    name.href = r.url;
    name.target = "_blank";
    name.rel = "noopener";
    top.append(name, el("span", "gh-repo-when", ago(r.commit?.date || r.pushedAt)));
    li.append(top);
    if (r.commit) {
      const msg = el("a", "gh-repo-commit", r.commit.message);
      msg.href = r.commit.url;
      msg.target = "_blank";
      msg.rel = "noopener";
      li.append(msg);
    }
    const meta = [r.language, r.stars ? `★ ${r.stars}` : ""].filter(Boolean).join(" // ");
    if (meta) li.append(el("span", "gh-repo-meta", meta));
    return li;
  }));
}

function renderLanguages(data) {
  const max = Math.max(...data.languages.map((l) => l.repos));
  $("gh-lang-scope").textContent = `// ${data.languageScope} public repos`;
  $("gh-langs").replaceChildren(...data.languages.map((l, i) => {
    const li = el("li", "gh-lang");
    const bar = el("span", `gh-lang-bar${i === 0 ? " top" : ""}`);
    bar.style.setProperty("--w", l.repos / max);
    const track = el("span", "gh-lang-track");
    track.append(bar);
    li.append(el("span", "gh-lang-name", l.name), track, el("span", "gh-lang-val", plural(l.repos, "repo")));
    li.title = `${l.name}: main language of ${plural(l.repos, "public repo")}`;
    return li;
  }));
}

async function load() {
  try {
    const res = await fetch("github-activity.json", { cache: "no-cache" });
    if (!res.ok) throw new Error(res.status);
    const data = await res.json();
    const start = parseDay(data.start);
    const days = data.counts.map((count, i) => ({ count, date: new Date(start.getTime() + i * DAY) }));

    $("gh-updated").textContent = `UPDATED ${fmtDay(new Date(data.generated), { month: "short", day: "numeric", year: "numeric" }).toUpperCase()}`;
    renderStats(data, days);
    renderCalendar(data, days);
    renderTable(days);
    renderRepos(data);
    renderLanguages(data);
  } catch {
    $("gh-updated").textContent = "OFFLINE";
    for (const id of ["gh-stats", "gh-cal-scroll", "gh-repos"]) $(id).closest(".gh-lower, .gh-cal-wrap, .gh-stats").hidden = true;
    document.querySelector(".gh-table").hidden = true;
    $("gh-error").hidden = false;
  }
}

load();

// Fade the panel in the first time it scrolls into view.
const section = $("activity");
if (!reduceMotion) {
  section.classList.add("pre-reveal");
  inView(section, () => {
    animate(".activity .section-head", { opacity: [0, 1], y: [12, 0] }, { duration: 0.5 });
    animate("#gh-panel", { opacity: [0, 1], y: [16, 0] }, { duration: 0.6, delay: 0.1 });
  }, { amount: 0.15 });
}
