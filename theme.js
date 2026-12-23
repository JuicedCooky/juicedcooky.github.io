// Light / dark theme. Loaded as a plain script in <head>, before the stylesheet paints, so a dark
// page never flashes light. Sets data-theme on <html>; style.css swaps its colour variables on it.
//
// Until the visitor presses the toggle, the theme follows their system setting, live.
// Once they press it, their choice is remembered on this device.
(function () {
  var KEY = "theme";
  var root = document.documentElement;
  var system = window.matchMedia("(prefers-color-scheme: dark)");

  function stored() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }

  function apply(theme) {
    root.dataset.theme = theme;
    var btn = document.querySelector(".theme-toggle");
    if (btn) {
      btn.setAttribute("aria-pressed", String(theme === "dark"));
      btn.querySelector(".label").textContent = theme === "dark" ? "Dark: On" : "Dark: Off";
    }
    // Canvas drawings (snake.js) read colours from CSS and need telling.
    window.dispatchEvent(new CustomEvent("themechange", { detail: theme }));
  }

  apply(stored() || (system.matches ? "dark" : "light"));

  system.addEventListener("change", function (e) {
    if (!stored()) apply(e.matches ? "dark" : "light");
  });

  function addToggle() {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "theme-toggle";
    btn.setAttribute("aria-label", "Dark mode");
    btn.innerHTML = '<span class="box"></span><span class="label"></span>';
    btn.addEventListener("click", function () {
      var next = root.dataset.theme === "dark" ? "light" : "dark";
      try { localStorage.setItem(KEY, next); } catch (e) { /* private mode: still switches */ }
      apply(next);
    });
    document.body.append(btn);
    apply(root.dataset.theme);
  }

  if (document.body) addToggle();
  else document.addEventListener("DOMContentLoaded", addToggle);
})();
