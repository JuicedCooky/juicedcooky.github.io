// Burger menu: once the header's menu bar scrolls out of view, a button appears in the
// bottom-right corner that opens the same links in a small panel.

const menu = document.getElementById("menu");

if (menu) {
  const wrap = document.createElement("div");
  wrap.className = "burger";

  const panel = document.createElement("nav");
  panel.className = "burger-panel";
  panel.id = "burger-panel";
  panel.setAttribute("aria-label", "Main");
  panel.hidden = true;
  for (const item of menu.querySelectorAll(".menu-item")) {
    const a = document.createElement("a");
    a.className = "burger-link";
    a.href = item.getAttribute("href");
    a.textContent = item.textContent.trim();
    if (item.getAttribute("aria-current")) a.setAttribute("aria-current", "page");
    a.addEventListener("click", () => setOpen(false));
    panel.append(a);
  }

  const button = document.createElement("button");
  button.type = "button";
  button.className = "burger-button";
  button.setAttribute("aria-label", "Menu");
  button.setAttribute("aria-expanded", "false");
  button.setAttribute("aria-controls", panel.id);
  button.innerHTML = '<span class="bars" aria-hidden="true"><span></span><span></span><span></span></span>';
  button.addEventListener("click", () => setOpen(panel.hidden));

  wrap.append(panel, button);
  document.body.append(wrap);

  function setOpen(open) {
    panel.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
    wrap.classList.toggle("open", open);
  }

  // Show the burger only while the real menu bar is off screen; hide it (and close it) otherwise.
  new IntersectionObserver(([entry]) => {
    const show = !entry.isIntersecting;
    wrap.classList.toggle("shown", show);
    button.tabIndex = show ? 0 : -1;
    if (!show) setOpen(false);
  }).observe(menu);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !panel.hidden) {
      setOpen(false);
      button.focus();
    }
  });
  document.addEventListener("pointerdown", (e) => {
    if (!panel.hidden && !wrap.contains(e.target)) setOpen(false);
  });
}
