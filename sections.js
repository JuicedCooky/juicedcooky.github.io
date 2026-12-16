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
