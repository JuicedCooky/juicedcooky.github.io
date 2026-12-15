import { animate } from "https://cdn.jsdelivr.net/npm/motion@12/+esm";

const START_DELAY = 1.4;   // seconds; begins as the title finishes settling
const STAGGER = 0.15;      // seconds between boxes
const GROW = 0.6;          // seconds for each box to reach full width

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (!reduceMotion) {
  document.querySelectorAll("#menu .menu-item").forEach((item, i) => {
    const box = item.querySelector(".box");
    const label = item.querySelector(".label");
    const delay = START_DELAY + i * STAGGER;

    // Reveal the box from right to left of its clip, so the left edge stays put
    // and the right edge travels outward. Clipping (not scaling) keeps borders crisp.
    // The clip sits 3px outside the box so pixel rounding can't trim the borders,
    // and is removed entirely once the box is open.
    animate(
      box,
      { clipPath: ["inset(-3px 100% -3px -3px)", "inset(-3px -3px -3px -3px)"] },
      { duration: GROW, delay, ease: [0.22, 1, 0.36, 1] }
    ).then(() => {
      box.style.clipPath = "none";
    });

    // Fade the text in once the box is mostly open.
    animate(
      label,
      { opacity: [0, 1], x: [-6, 0] },
      { duration: 0.35, delay: delay + GROW * 0.6, ease: "easeOut" }
    );
  });
}
