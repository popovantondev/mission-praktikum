"use strict";
(() => {
  const stage = document.querySelector("#stage");
  const canvas = stage.querySelector("canvas");
  const button = () => document.querySelector("#fullscreen");
  function sync() {
    const fullscreen = document.fullscreenElement === stage;
    document.body.classList.toggle("is-fullscreen", fullscreen);
    const b = button();
    if (b) {
      b.setAttribute("aria-pressed", String(fullscreen));
      b.title = fullscreen ? "Vollbild verlassen (F)" : "Vollbild (F)";
      b.setAttribute("aria-label", b.title);
    }
  }
  async function toggle() {
    window.__fsToggleAt = Date.now();
    try {
      if (document.fullscreenElement === stage) await document.exitFullscreen();
      else if (stage.requestFullscreen) await stage.requestFullscreen();
    } catch {
    }
    sync();
    if (document.activeElement === document.body) canvas.focus({ preventScroll: true });
  }
  document.addEventListener("click", (event) => {
    if (event.target.closest?.("#fullscreen")) toggle();
  });
  document.addEventListener("fullscreenchange", sync);
  document.addEventListener("keydown", (event) => {
    if (event.code !== "KeyF" || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.target.matches?.("input, textarea")) return;
    event.preventDefault();
    toggle();
  });
  sync();
})();
