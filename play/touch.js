"use strict";
(() => {
  if (!(window.matchMedia && matchMedia("(pointer: coarse)").matches) && !/[?&]touch=1/.test(location.search)) return;
  const css = document.createElement("style");
  css.textContent = `#tc{position:fixed;inset:0;z-index:6;pointer-events:none;display:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
#tc button{position:absolute;pointer-events:auto;touch-action:none;border:2px solid rgba(255,255,255,.55);background:rgba(20,30,40,.38);color:#fff;font:600 22px system-ui,sans-serif;border-radius:50%;width:72px;height:72px;display:flex;align-items:center;justify-content:center;-webkit-tap-highlight-color:transparent;padding:0;line-height:1}
#tc button.on{background:rgba(255,255,255,.45)}
#tc .l{left:calc(14px + env(safe-area-inset-left));bottom:calc(18px + env(safe-area-inset-bottom))}
#tc .r{left:calc(100px + env(safe-area-inset-left));bottom:calc(18px + env(safe-area-inset-bottom))}
#tc .j{right:calc(14px + env(safe-area-inset-right));bottom:calc(18px + env(safe-area-inset-bottom))}
#tc .s{right:calc(100px + env(safe-area-inset-right));bottom:calc(18px + env(safe-area-inset-bottom));font-size:15px}
/*unused*/#tc .p{right:calc(14px + env(safe-area-inset-right));top:calc(12px + env(safe-area-inset-top));width:48px;height:48px;font-size:18px}`;
  document.head.appendChild(css);
  const root = document.createElement("div");
  root.id = "tc";
  const down = /* @__PURE__ */ new Map();
  const send = (type, code, key) => window.dispatchEvent(new KeyboardEvent(type, { code, key, bubbles: true, cancelable: true }));
  const mk = (cls, label, code, key, tap) => {
    const b = document.createElement("button");
    b.className = cls;
    b.textContent = label;
    b.setAttribute("aria-label", code);
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      b.classList.add("on");
      down.set(e.pointerId, [code, key, b]);
      send("keydown", code, key);
      if (tap) {
        send("keyup", code, key);
      }
    });
    const up = (e) => {
      const d = down.get(e.pointerId);
      if (!d) return;
      down.delete(e.pointerId);
      b.classList.remove("on");
      if (!tap) send("keyup", d[0], d[1]);
    };
    b.addEventListener("pointerup", up);
    b.addEventListener("pointercancel", up);
    b.addEventListener("lostpointercapture", up);
    root.appendChild(b);
  };
  mk("l", "\u25C0", "KeyA", "a");
  mk("r", "\u25B6", "KeyD", "d");
  mk("j", "\u25B2", "Space", " ");
  mk("s", "\u21E7", "ShiftLeft", "Shift");
  document.body.appendChild(root);
  window.addEventListener("blur", () => {
    for (const [, d] of down) send("keyup", d[0], d[1]);
    down.clear();
    root.querySelectorAll(".on").forEach((b) => b.classList.remove("on"));
  });
  setInterval(() => {
    const g = window.ClassicGame, u = window.MPUI;
    root.style.display = u && u.playing && g && g.running && !g.paused ? "block" : "none";
  }, 250);
})();
