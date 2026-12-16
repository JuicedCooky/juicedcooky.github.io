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

  renderPreview(p);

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

/* Preview slideshow ------------------------------------------------ */

const SLIDE_INTERVAL = 4500;          // ms each screenshot stays before sliding on
const SLIDE_DURATION = 0.7;           // seconds for the slide itself
const SLIDE_EASE = [0.65, 0, 0.35, 1];

let slideshow = null;                 // the live slideshow, so it can be paused or torn down

function renderPreview(p) {
  slideshow?.destroy();
  slideshow = null;

  // `image` may be one path or a list of paths.
  const images = (Array.isArray(p.image) ? p.image : [p.image]).filter(Boolean);
  els.preview.classList.toggle("has-image", images.length > 0);

  if (!images.length) {
    const ph = el("div", "preview-placeholder");
    ph.append(el("div", "big", pad(current + 1)), el("div", "small", "PREVIEW // PENDING"));
    els.preview.replaceChildren(ph);
    return;
  }

  slideshow = createSlideshow(images, p.name);
  els.preview.replaceChildren(slideshow.root);
}

// Screenshots can be images or short looping videos (.webm / .mp4).
const isVideo = (src) => /\.(webm|mp4)(\?.*)?$/i.test(src);

function createMedia(src, label) {
  if (isVideo(src)) {
    const v = el("video");
    v.src = src;
    v.muted = true;                   // muted + playsinline lets browsers autoplay it
    v.playsInline = true;
    v.setAttribute("aria-label", label);
    return v;
  }
  const img = el("img");
  img.src = src;
  img.alt = label;
  img.draggable = false;
  return img;
}

// Calls hide() when el leaves the screen and show() when it comes back.
function watchOffscreen(el, hide, show) {
  const io = new IntersectionObserver(([entry]) => (entry.isIntersecting ? show() : hide()));
  io.observe(el);
  return io;
}

function createSlideshow(images, name) {
  const n = images.length;
  const root = el("div", "slideshow");
  const viewport = el("div", "slides-viewport");
  const track = el("div", "slides-track");
  let swiped = false;

  const makeSlide = (src, i) => {
    const btn = el("button", "preview-zoom slide");
    btn.type = "button";
    btn.setAttribute("aria-label", `Expand ${name} screenshot ${i + 1} of ${n}`);
    const label = `${name} screenshot ${i + 1}`;
    const media = createMedia(src, label);
    if (isVideo(src)) {
      media.loop = true;
      media.autoplay = !reduceMotion && i === 0;   // others start when they slide in
      media.preload = "auto";
    }
    btn.append(media, el("span", "zoom-hint", "⤢ EXPAND"));
    btn.addEventListener("click", () => {
      if (!swiped) openLightbox(src, label);
    });
    return btn;
  };

  const slides = images.map(makeSlide);
  track.append(...slides);
  viewport.append(track);
  root.append(viewport);

  if (n < 2) {
    // A lone video still shouldn't decode while it's scrolled out of sight.
    const v = slides[0].querySelector("video");
    const io = v && watchOffscreen(root, () => v.pause(), () => !reduceMotion && v.play().catch(() => {}));
    return { root, destroy() { io?.disconnect(); }, hold() {}, release() {} };
  }

  // A copy of the first slide at the end, so last → first keeps sliding forward.
  const clone = makeSlide(images[0], 0);
  clone.tabIndex = -1;
  clone.setAttribute("aria-hidden", "true");
  const cloneVideo = clone.querySelector("video");
  if (cloneVideo) cloneVideo.autoplay = false;   // only seen mid-slide; shows its first frame
  track.append(clone);

  const videoAt = (i) => slides[i].querySelector("video");

  // Restart the clip on the slide coming in; pause the rest so only one decodes at a time.
  function playActive() {
    slides.forEach((s, i) => {
      const v = s.querySelector("video");
      if (!v) return;
      if (i === index && !reduceMotion) {
        v.currentTime = 0;
        v.play().catch(() => {});
      } else {
        v.pause();
      }
    });
  }

  // Controls: ← dots counter →
  const controls = el("div", "slide-controls");
  const prev = el("button", "slide-arrow", "←");
  const next = el("button", "slide-arrow", "→");
  prev.type = next.type = "button";
  prev.setAttribute("aria-label", "Previous screenshot");
  next.setAttribute("aria-label", "Next screenshot");
  const dotsWrap = el("div", "slide-dots");
  const dots = images.map((_, i) => {
    const d = el("button", "slide-dot");
    d.type = "button";
    d.setAttribute("aria-label", `Show screenshot ${i + 1}`);
    d.addEventListener("click", () => go(i));
    return d;
  });
  dotsWrap.append(...dots);
  const counter = el("span", "slide-counter");
  controls.append(prev, dotsWrap, counter, next);
  root.append(controls);

  let index = 0;
  let busy = false;
  let timer = null;
  const holds = new Set();            // reasons auto-advance is paused: hover, focus, lightbox, hidden

  // Track position in slides (0 = first). Driven directly so instant jumps and animations never disagree.
  let pos = 0;
  const place = (v) => {
    pos = v;
    track.style.transform = `translateX(${-v * 100}%)`;
  };
  const moveTo = (to) => {
    if (reduceMotion) {
      place(to);
      return Promise.resolve();
    }
    return animate(pos, to, { duration: SLIDE_DURATION, ease: SLIDE_EASE, onUpdate: place });
  };

  function update() {
    dots.forEach((d, i) => d.setAttribute("aria-current", i === index ? "true" : "false"));
    counter.textContent = `${pad(index + 1)} / ${pad(n)}`;
    slides.forEach((s, i) => {
      s.tabIndex = i === index ? 0 : -1;
      s.setAttribute("aria-hidden", i === index ? "false" : "true");
    });
  }

  function go(to) {
    if (busy || to === index) return;
    busy = true;
    let target = to;
    if (to < 0) {
      // Going back from the first slide: jump to the copy at the end, then slide back to the last.
      place(n);
      target = n - 1;
    }
    index = ((to % n) + n) % n;
    update();
    playActive();
    moveTo(target).then(() => {
      if (target === n) place(0);       // landed on the copy: swap to the real first slide
      busy = false;
    });
    schedule();
  }

  function schedule() {
    clearTimeout(timer);
    if (reduceMotion || holds.size > 0) return;
    // A video slide stays up for one full play-through (or the usual interval, if longer).
    const v = videoAt(index);
    const wait = v && Number.isFinite(v.duration) ? Math.max(SLIDE_INTERVAL, v.duration * 1000) : SLIDE_INTERVAL;
    timer = setTimeout(() => go(index + 1), wait);
  }

  // A clip's length is only known once it has loaded; re-time if it's the one showing.
  slides.forEach((s, i) => {
    s.querySelector("video")?.addEventListener("loadedmetadata", () => i === index && schedule());
  });

  const hold = (reason) => {
    holds.add(reason);
    clearTimeout(timer);
  };
  const release = (reason) => {
    holds.delete(reason);
    schedule();
  };

  prev.addEventListener("click", () => go(index - 1));
  next.addEventListener("click", () => go(index + 1));

  // Pause while the visitor is looking at or using it.
  root.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && hold("hover"));
  root.addEventListener("pointerleave", () => release("hover"));
  root.addEventListener("focusin", () => hold("focus"));
  root.addEventListener("focusout", (e) => !root.contains(e.relatedTarget) && release("focus"));
  const onVisibility = () => (document.hidden ? hold("hidden") : release("hidden"));
  document.addEventListener("visibilitychange", onVisibility);

  // Off screen: stop advancing and stop decoding video, so scrolling elsewhere stays smooth.
  const io = watchOffscreen(
    root,
    () => {
      hold("offscreen");
      videoAt(index)?.pause();
    },
    () => {
      release("offscreen");
      if (!reduceMotion) videoAt(index)?.play().catch(() => {});
    }
  );

  // Swipe on touch screens (and drag with a mouse).
  let startX = null;
  viewport.addEventListener("pointerdown", (e) => (startX = e.clientX));
  viewport.addEventListener("pointerup", (e) => {
    if (startX == null) return;
    const dx = e.clientX - startX;
    startX = null;
    if (Math.abs(dx) > 40) {
      swiped = true;                    // stop the click that follows from opening the lightbox
      setTimeout(() => (swiped = false), 0);
      go(dx < 0 ? index + 1 : index - 1);
    }
  });

  update();
  schedule();

  return {
    root,
    hold,
    release,
    destroy() {
      clearTimeout(timer);
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    },
  };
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

/* Lightbox --------------------------------------------------------- */

const lightbox = $("lightbox");
const lightboxImg = $("lightbox-img");
const lightboxVideo = $("lightbox-video");
let closing = false;

function openLightbox(src, alt) {
  const video = isVideo(src);
  lightboxImg.hidden = video;
  lightboxVideo.hidden = !video;
  if (video) {
    lightboxImg.removeAttribute("src");
    lightboxVideo.src = src;
    lightboxVideo.setAttribute("aria-label", alt);
    lightboxVideo.play().catch(() => {});
  } else {
    lightboxImg.src = src;
    lightboxImg.alt = alt;
  }
  closing = false;
  slideshow?.hold("lightbox");
  lightbox.showModal();
  document.documentElement.style.overflow = "hidden";   // stop the page scrolling underneath
  if (!reduceMotion) {
    animate(lightbox, { opacity: [0, 1], scale: [0.94, 1] }, { duration: 0.25, ease: [0.22, 1, 0.36, 1] });
  }
}

async function closeLightbox() {
  if (closing || !lightbox.open) return;
  closing = true;
  if (!reduceMotion) {
    await animate(lightbox, { opacity: [1, 0], scale: [1, 0.96] }, { duration: 0.18, ease: "easeIn" });
  }
  lightbox.close();
  lightboxVideo.pause();
  lightboxVideo.removeAttribute("src");   // stop it downloading in the background
  lightboxVideo.load();
  document.documentElement.style.overflow = "";
  slideshow?.release("lightbox");
}

// Clicking the image, the backdrop (the dialog itself) or the × closes it.
lightbox.addEventListener("click", (e) => {
  if (e.target === lightbox || e.target === lightboxImg) closeLightbox();
});
$("lightbox-close").addEventListener("click", closeLightbox);

// Escape: play the close animation instead of the browser's instant close.
lightbox.addEventListener("cancel", (e) => {
  e.preventDefault();
  closeLightbox();
});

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
