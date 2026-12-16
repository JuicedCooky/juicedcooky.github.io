// Marks which section is in view (data-section on <body>) so style.css can shade the background.
// A section counts as "in view" once it crosses a line 40% of the way down the screen.

const LINE = 0.4;
const sections = [...document.querySelectorAll("[data-section]")];

let current = null;
let queued = false;

function update() {
  queued = false;
  const y = window.innerHeight * LINE;
  let name = sections[0]?.dataset.section;
  for (const el of sections) {
    if (el.getBoundingClientRect().top <= y) name = el.dataset.section;
  }
  // At the very bottom of the page the last section may never reach the line; count it as current.
  const doc = document.documentElement;
  if (window.scrollY + window.innerHeight >= doc.scrollHeight - 2) name = sections.at(-1)?.dataset.section ?? name;
  if (name !== current) {
    current = name;
    document.body.dataset.section = name;
  }
}

function queue() {
  if (!queued) {
    queued = true;
    requestAnimationFrame(update);
  }
}

window.addEventListener("scroll", queue, { passive: true });
window.addEventListener("resize", queue);
update();

// Section tickers: repeat the label enough to cover wide screens, twice over, for a seamless loop.
const REPEATS = 8;
for (const ticker of document.querySelectorAll(".ticker")) {
  const track = document.createElement("div");
  track.className = "ticker-track";
  const parts = ticker.dataset.text.split(" // ");
  for (let i = 0; i < REPEATS * 2; i++) {
    const item = document.createElement("span");
    parts.forEach((part, j) => {
      if (j) item.append(" ", Object.assign(document.createElement("b"), { textContent: "//" }), " ");
      item.append(part);
    });
    track.append(item);
  }
  ticker.append(track);
}
