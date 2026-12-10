import { animate } from "https://cdn.jsdelivr.net/npm/motion@12/+esm";

const title = document.getElementById("title");
const text = title.textContent;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ#%&@$*+=/<>?!0123456789";
const START_DELAY = 0.3;     // seconds before the first letter appears
const STAGGER = 0.07;        // seconds between letters
const GROW = 0.9;            // seconds for each letter to grow in
const SCRAMBLE_MS = 45;      // how often a scrambling letter changes glyph

const randomGlyph = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
const rand = (min, max) => min + Math.random() * (max - min);

// Split the title into one span per letter. Screen readers use the h1's aria-label.
title.textContent = "";
const chars = [...text].map((ch) => {
  const span = document.createElement("span");
  span.className = "char";
  span.setAttribute("aria-hidden", "true");
  span.textContent = ch === " " ? " " : ch;
  span.dataset.char = span.textContent;
  title.appendChild(span);
  return { span, ch };
});

if (!reduceMotion) {
  title.classList.add("glitching");

  const finishes = chars.map(({ span, ch }, i) => {
    const delay = START_DELAY + i * STAGGER;
    span.style.opacity = "0";

    // Grow in from small, with a jittery horizontal/skew shake that settles to rest.
    const grow = animate(
      span,
      {
        opacity: [0, 1, 0.4, 1],
        scale: [0.2, 1.15, 0.95, 1],
        x: [rand(-12, 12), rand(-6, 6), rand(-3, 3), 0],
        skewX: [rand(-20, 20), rand(-10, 10), 0, 0],
      },
      { duration: GROW, delay, ease: "easeOut", times: [0, 0.55, 0.75, 1] }
    );

    if (ch === " ") return grow.finished;

    // Scramble through random glyphs until the letter has grown in, then lock it.
    const lockAt = (delay + GROW * 0.85) * 1000;
    const started = performance.now();
    const timer = setInterval(() => {
      if (performance.now() - started >= lockAt) {
        clearInterval(timer);
        span.textContent = ch;
        span.dataset.char = ch;
        return;
      }
      const g = randomGlyph();
      span.textContent = g;
      span.dataset.char = g;
    }, SCRAMBLE_MS);

    return grow.finished;
  });

  // Let the colour split linger a moment after the last letter settles.
  Promise.all(finishes).then(() => {
    setTimeout(() => title.classList.remove("glitching"), 250);
  });
}
