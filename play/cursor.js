"use strict";
(() => {
  const COLORS = ["sapphire", "amber", "emerald", "ruby"];
  const DIR = "assets/cursor/", HOT = "1 1", V = "?v=play14";
  const st = document.createElement("style");
  st.id = "mp-cursor";
  const cur = (c, s, fb) => `cursor:url(${DIR}${c}_${s}.png${V}) ${HOT},${fb};cursor:-webkit-image-set(url(${DIR}${c}_${s}.png${V}) 1x,url(${DIR}${c}_${s}@2x.png${V}) 2x) ${HOT},${fb};`;
  function apply(color) {
    const c = COLORS.includes(color) ? color : COLORS[0];
    st.textContent = `html,body,#stage,.screen,.btn,.check,input{${cur(c, "rest", "auto")}}.btn:not(:disabled),.check,.icon-btn,.card:not(.locked),input[type=range]{${cur(c, "hover", "pointer")}}.btn:not(:disabled):active,.icon-btn:active,.card:not(.locked):active{${cur(c, "pressed", "pointer")}}.btn:disabled,.card.locked{${cur(c, "locked", "not-allowed")}}body.no-cursor,body.no-cursor #stage,body.no-cursor canvas,body.no-cursor #ui,body.no-cursor #hud,body.no-cursor .screen{cursor:none}body.no-cursor .icon-btn{${cur(c, "hover", "pointer")}}`;
    window.MPCursor.color = c;
  }
  let saved = null;
  try {
    saved = (JSON.parse(localStorage.getItem("mp_settings_v1")) || {}).cursorColor;
  } catch {
  }
  window.MPCursor = { COLORS, DIR, apply, color: COLORS[0] };
  document.head.appendChild(st);
  apply(saved);
  window.addEventListener("mp-settings", (e) => {
    if (e.detail && e.detail.cursorColor !== window.MPCursor.color) apply(e.detail.cursorColor);
  });
  const warmed = /* @__PURE__ */ new Set();
  const warm = (c) => {
    if (!COLORS.includes(c)) return;
    ["rest", "hover", "pressed", "locked"].forEach((st2) => ["", "@2x"].forEach((sx) => {
      const u = `${DIR}${c}_${st2}${sx}.png${V}`;
      if (warmed.has(u)) return;
      warmed.add(u);
      const im = new Image();
      im.decoding = "async";
      im.src = u;
    }));
  };
  window.MPCursor.warm = warm;
  warm(window.MPCursor.color);
  window.addEventListener("mp-settings", (e) => {
    if (e.detail && e.detail.cursorColor) warm(e.detail.cursorColor);
  });
  (window.requestIdleCallback || ((f) => setTimeout(f, 1500)))(() => COLORS.forEach(warm));
})();
