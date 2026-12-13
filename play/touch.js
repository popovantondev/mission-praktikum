"use strict";
(() => {
  if (!(window.MPDevice ? window.MPDevice.touch : window.matchMedia && matchMedia("(pointer: coarse)").matches || /[?&]touch=1/.test(location.search))) return;
  const stage = document.querySelector("#stage") || document.body;
  const css = document.createElement("style");
  css.textContent = `
html.is-touch,html.is-touch body{touch-action:pan-x pan-y}
#tc{--k:1;--ta:.8;--bc:42,116,184;--bl:140,196,242;--bd:23,63,102;--u:calc(clamp(40px,12vmin,64px)*var(--k));--g:max(10px,2.6vmin);--sl:var(--sal);--sr:var(--sar);--sb:var(--sab);
  position:absolute;inset:0;z-index:6;pointer-events:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:none}
#tc[hidden]{display:none}
#tc *{touch-action:none;-webkit-tap-highlight-color:transparent}
#tc .tc-zone{position:absolute;pointer-events:auto;top:calc(var(--sat) + 15vmin);bottom:0;left:0;width:50%}
#tc.lefty .tc-zone{left:auto;right:0}
#tc[data-mode=fixed] .tc-zone{top:auto;bottom:0;height:calc(var(--u)*3.8 + var(--g));width:calc(var(--u)*3.8 + var(--g) + var(--sl))}
#tc[data-mode=arrows] .tc-zone,#tc[data-mode=arrows] .tc-ring{display:none}
#tc.lefty[data-mode=fixed] .tc-zone{width:calc(var(--u)*3.8 + var(--g) + var(--sr))}
/* ---- \u043E\u0431\u0449\u0430\u044F \u043F\u0430\u043B\u0438\u0442\u0440\u0430: \u043A\u0440\u0435\u043C\u043E\u0432\u0430\u044F \u043B\u0438\u043D\u0438\u044F 2\u20133 px, \u043E\u0434\u0438\u043D \u0440\u043E\u043C\u0431, \u043C\u044F\u0433\u043A\u0430\u044F \u0442\u0435\u043D\u044C; \u0446\u0432\u0435\u0442 \u0448\u0430\u0440\u0430 --bc/--bl/--bd (\u0438\u0437 \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B\u0430 \u0433\u0435\u0440\u043E\u044F, window.MPHeroColor) ---- */
/* \u0431\u0430\u0437\u0430 \u0441\u0442\u0438\u043A\u0430: \u0442\u043E\u043D\u043A\u043E\u0435 \u043A\u043E\u043B\u044C\u0446\u043E \u0441 \u0440\u043E\u043C\u0431\u043E\u043C \u0441\u0432\u0435\u0440\u0445\u0443 \u0438 \u0434\u0443\u0433\u043E\u0439 \u0434\u0435\u043B\u0435\u043D\u0438\u0439 \u0432 \u0446\u0432\u0435\u0442 \u0448\u0430\u0440\u0430 */
#tc .tc-ring{position:absolute;left:0;top:0;width:calc(var(--u)*2.5);height:calc(var(--u)*2.5);margin:calc(var(--u)*-1.25) 0 0 calc(var(--u)*-1.25);border-radius:50%;pointer-events:none;
  border:2px solid rgba(255,248,228,.85);background:radial-gradient(rgba(20,34,52,.10),rgba(20,34,52,.30));box-shadow:0 4px 14px rgba(10,20,40,.28),inset 0 0 0 1px rgba(10,20,40,.2);opacity:0;transition:opacity .15s;will-change:transform}
#tc .tc-ring::before{content:"";position:absolute;left:50%;top:-7.5px;width:9px;height:9px;margin-left:-6.5px;background:#fff8e4;border:2px solid #173f66;transform:rotate(45deg)}
#tc .tc-ring::after{content:"";position:absolute;inset:11%;border-radius:50%;border:2px dashed rgba(var(--bl),.7);opacity:.85}
#tc .tc-ring.on,#tc[data-mode=fixed] .tc-ring{opacity:var(--ta)}
/* \u0440\u0443\u0447\u043A\u0430: \u0441\u0442\u0435\u043A\u043B\u044F\u043D\u043D\u044B\u0439 \u0448\u0430\u0440\u0438\u043A \u043A\u0430\u043A \u0433\u0435\u0440\u043E\u0439 \u2014 \u0442\u0435\u043B\u043E \u0432 \u0446\u0432\u0435\u0442 \u0448\u0430\u0440\u0430, \u0431\u043B\u0438\u043A-\u0434\u0443\u0433\u0430 \u0441\u0432\u0435\u0440\u0445\u0443, \u0441\u043F\u0435\u043A\u0443\u043B\u044F\u0440, \u043E\u0433\u043E\u043D\u0451\u043A \u0432\u043D\u0443\u0442\u0440\u0438 */
#tc .tc-knob{position:absolute;left:50%;top:50%;width:calc(var(--u)*1.15);height:calc(var(--u)*1.15);margin:calc(var(--u)*-.575) 0 0 calc(var(--u)*-.575);border-radius:50%;
  background:radial-gradient(circle at 50% 72%,rgba(var(--bl),.95) 0,rgba(var(--bc),.9) 45%,rgba(var(--bd),.95) 100%);border:2px solid rgba(255,255,255,.8);
  box-shadow:0 3px 8px rgba(10,20,40,.45),inset 0 -5px 10px rgba(var(--bd),.7),inset 0 0 10px rgba(255,255,255,.25),0 0 14px rgba(var(--bc),.55);will-change:transform}
#tc .tc-knob::before{content:"";position:absolute;left:14%;right:14%;top:7%;height:42%;border-radius:50% 50% 45% 45%/70% 70% 35% 35%;background:linear-gradient(rgba(255,255,255,.85),rgba(255,255,255,.05));filter:blur(.3px)}
#tc .tc-knob::after{content:"";position:absolute;left:50%;top:60%;width:22%;height:22%;margin:-11% 0 0 -11%;border-radius:50%;background:radial-gradient(#fff,rgba(var(--bl),.2) 70%,transparent);opacity:.9}
#tc[data-mode=fixed] .tc-ring{left:calc(var(--g) + var(--u)*1.25 + var(--sl));top:auto;bottom:calc(var(--g) + var(--u)*1.25 + var(--sb));margin:calc(var(--u)*-1.25) 0 0 calc(var(--u)*-1.25);transform:none}
#tc.lefty[data-mode=fixed] .tc-ring{left:auto;right:calc(var(--g) + var(--u)*1.25 + var(--sr));margin:calc(var(--u)*-1.25) calc(var(--u)*-1.25) 0 0}
/* \u043A\u043D\u043E\u043F\u043A\u0438: \u0435\u0434\u0438\u043D\u043E\u0435 \u0441\u0442\u0435\u043A\u043B\u043E \u2014 \u043A\u0440\u0435\u043C\u043E\u0432\u043E\u0435 \u043A\u043E\u043B\u044C\u0446\u043E, \u0442\u0435\u043B\u043E \u0432 \u0446\u0432\u0435\u0442 \u0448\u0430\u0440\u0430, \u0441\u0432\u0435\u0447\u0435\u043D\u0438\u0435 \u043F\u0440\u0438 \u043D\u0430\u0436\u0430\u0442\u0438\u0438 */
#tc .tc-b{position:absolute;pointer-events:auto;padding:0;border:3px solid #fff8e4;border-radius:50%;color:#fff8e4;opacity:var(--ta);display:flex;align-items:center;justify-content:center;
  background:radial-gradient(circle at 50% 28%,rgba(var(--bl),.55),rgba(var(--bc),.7) 55%,rgba(var(--bd),.85));box-shadow:0 4px 10px rgba(10,20,40,.4),inset 0 -6px 12px rgba(var(--bd),.55),inset 0 3px 8px rgba(255,255,255,.28);transition:transform .06s,box-shadow .08s}
#tc .tc-b::before{content:"";position:absolute;left:18%;right:18%;top:6%;height:30%;border-radius:50%;background:linear-gradient(rgba(255,255,255,.55),rgba(255,255,255,0));pointer-events:none}
#tc .tc-b.on{transform:scale(.94);box-shadow:0 2px 6px rgba(10,20,40,.4),0 0 0 4px rgba(var(--bl),.5),0 0 22px 6px rgba(var(--bc),.8),inset 0 -6px 12px rgba(var(--bd),.4)}
#tc .tc-b svg{width:54%;height:54%;pointer-events:none;overflow:visible;filter:drop-shadow(0 1px 1px rgba(10,20,40,.5))}
#tc .tc-j{width:calc(var(--u)*2);height:calc(var(--u)*2);right:calc(var(--g) + var(--sr));bottom:calc(var(--g) + var(--sb))}
#tc .tc-c{width:calc(var(--u)*1.5);height:calc(var(--u)*1.5);right:calc(var(--g) + var(--sr) + var(--u)*.25);bottom:calc(var(--g)*1.6 + var(--sb) + var(--u)*2)}
#tc.lefty .tc-j{right:auto;left:calc(var(--g) + var(--sl))}
#tc.lefty .tc-c{right:auto;left:calc(var(--g) + var(--sl) + var(--u)*.25)}
#tc .tc-c svg.ring{position:absolute;inset:-10px;width:calc(100% + 20px);height:calc(100% + 20px);pointer-events:none;filter:none}
#tc .tc-c svg.glyph{position:absolute;left:50%;top:50%;width:62%;height:62%;margin:-31% 0 0 -31%}
#tc .tc-c .trail{transform-origin:21px 12px;transform-box:view-box;transition:none}
#tc .tc-c.rdy{animation:tcrdy .5s ease-out 1;box-shadow:0 0 0 4px rgba(255,255,255,.85),0 0 26px 10px rgba(var(--bl),.95);filter:brightness(1.2)}
@keyframes tcrdy{0%{transform:scale(1.22)}100%{transform:scale(1)}}
@media (prefers-reduced-motion:reduce){#tc .tc-c.rdy{animation:none}}
/* ---- \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u044B \u043E\u0444\u043E\u0440\u043C\u043B\u0435\u043D\u0438\u044F (?controls=A|B|C, \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \xABAussehen\xBB): A \u2014 \u0441\u0442\u0435\u043A\u043B\u043E (\u043F\u043E \u0443\u043C\u043E\u043B\u0447\u0430\u043D\u0438\u044E), B \u2014 \xAB\u0431\u0443\u043C\u0430\u0433\u0430 \u0438 \u0434\u0435\u0440\u0435\u0432\u043E\xBB \u043A\u0430\u043A \u043A\u043D\u043E\u043F\u043A\u0438 HUD, C \u2014 \u0442\u043E\u043D\u043A\u0430\u044F \u043B\u0438\u043D\u0438\u044F ---- */
#tc[data-ctl=B] .tc-b{background:radial-gradient(circle at 35% 28%,#fffaf0,#fbf1d8 70%);border:3px solid #7a4a2a;color:#3a2414;box-shadow:0 3px 0 #4e2e18,0 6px 12px rgba(30,20,10,.3)}
#tc[data-ctl=B] .tc-b::before{display:none}
#tc[data-ctl=B] .tc-b.on{box-shadow:0 1px 0 #4e2e18,0 0 0 4px rgba(var(--bl),.6),0 0 18px 4px rgba(var(--bc),.7)}
#tc[data-ctl=B] .tc-b svg{filter:none;color:rgb(var(--bd))}
#tc[data-ctl=B] .tc-ring{border-color:#7a4a2a;background:radial-gradient(rgba(251,241,216,.25),rgba(251,241,216,.5))}
#tc[data-ctl=B] .tc-ring::before{background:#fbf1d8;border-color:#7a4a2a}
#tc[data-ctl=C] .tc-b{background:rgba(10,20,40,.18);border:2px solid rgba(255,248,228,.9);box-shadow:0 0 0 1px rgba(10,20,40,.35),0 0 10px rgba(var(--bc),.5)}
#tc[data-ctl=C] .tc-b::before{display:none}
#tc[data-ctl=C] .tc-b.on{background:rgba(var(--bc),.55);box-shadow:0 0 0 1px rgba(10,20,40,.35),0 0 24px 6px rgba(var(--bl),.9)}
#tc[data-ctl=C] .tc-ring{border-width:1.5px;background:none;box-shadow:0 0 0 1px rgba(10,20,40,.3)}
#tc[data-ctl=C] .tc-ring::after{display:none}
#tc[data-ctl=C] .tc-knob{background:radial-gradient(circle at 50% 60%,rgba(var(--bl),.55),rgba(var(--bc),.4));border:2px solid rgba(255,248,228,.95);box-shadow:0 0 14px rgba(var(--bc),.8)}
#tc[data-ctl=C] .tc-knob::before,#tc[data-ctl=C] .tc-knob::after{display:none}
/* \u0441\u0442\u0440\u0435\u043B\u043A\u0438 */
#tc .tc-a{display:none;width:calc(var(--u)*1.35);height:calc(var(--u)*1.35);bottom:calc(var(--g) + var(--sb));font:700 calc(var(--u)*.5)/1 system-ui,sans-serif}
#tc[data-mode=arrows] .tc-a{display:flex}
#tc .tc-al{left:calc(var(--g) + var(--sl))}
#tc .tc-ad{left:calc(var(--g)*2 + var(--u)*1.35 + var(--sl));width:calc(var(--u)*1.05);height:calc(var(--u)*1.05)}
#tc .tc-ar{left:calc(var(--g)*3 + var(--u)*2.4 + var(--sl))}
#tc.lefty .tc-al{left:auto;right:calc(var(--g)*3 + var(--u)*2.4 + var(--sr))}
#tc.lefty .tc-ad{left:auto;right:calc(var(--g)*2 + var(--u)*1.35 + var(--sr))}
#tc.lefty .tc-ar{left:auto;right:calc(var(--g) + var(--sr))}`;
  document.head.appendChild(css);
  const NS = "http://www.w3.org/2000/svg";
  const root = document.createElement("div");
  root.id = "tc";
  root.hidden = true;
  const mk = (tag, cls, parent, html) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    (parent || root).appendChild(n);
    return n;
  };
  const zone = mk("div", "tc-zone"), ring = mk("div", "tc-ring"), knob = mk("div", "tc-knob", ring);
  const held = /* @__PURE__ */ new Set();
  const send = (type, code, key) => window.dispatchEvent(new KeyboardEvent(type, { code, key, bubbles: true, cancelable: true }));
  const press = (code, key) => {
    if (held.has(code)) return;
    held.add(code);
    send("keydown", code, key);
  };
  const lift = (code, key) => {
    if (!held.delete(code)) return;
    send("keyup", code, key);
  };
  const KEYS = { KeyA: "a", KeyD: "d", KeyS: "s", Space: " ", ShiftLeft: "Shift" };
  const liftAll = () => {
    for (const c of [...held]) lift(c, KEYS[c]);
  };
  const vib = (ms) => {
    try {
      if (S.vib && navigator.vibrate) navigator.vibrate(ms);
    } catch {
    }
  };
  const S = { mode: "float", size: 100, alpha: 80, left: false, vib: true };
  const hold = (b, code, onDown, onUp) => {
    const ids = /* @__PURE__ */ new Set();
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      if (ids.has(e.pointerId)) return;
      try {
        b.setPointerCapture(e.pointerId);
      } catch {
      }
      ids.add(e.pointerId);
      b.classList.add("on");
      press(code, KEYS[code]);
      onDown && onDown();
    });
    const up = (e) => {
      if (!ids.delete(e.pointerId)) return;
      if (!ids.size) {
        b.classList.remove("on");
        lift(code, KEYS[code]);
        onUp && onUp();
      }
    };
    b.addEventListener("pointerup", up);
    b.addEventListener("pointercancel", up);
    b.addEventListener("lostpointercapture", up);
    return b;
  };
  const jump = mk("button", "tc-b tc-j", null, '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 15l7-7 7 7M5 21l7-7 7 7" opacity=".95"/></svg>');
  jump.setAttribute("aria-label", "Springen");
  jump.type = "button";
  hold(jump, "Space", () => vib(12));
  const charge = mk(
    "button",
    "tc-b tc-c",
    null,
    '<svg class="ring" viewBox="0 0 100 100" fill="none"><circle cx="50" cy="50" r="46" stroke="rgba(255,248,228,.25)" stroke-width="6"/><circle class="prog" cx="50" cy="50" r="46" stroke="rgb(var(--bl))" stroke-width="7" stroke-linecap="round" stroke-dasharray="289" stroke-dashoffset="289" transform="rotate(-90 50 50)"/><g class="spin" opacity="0"><path d="M50 12a38 38 0 0 1 34 21" stroke="#fff3cf" stroke-width="5" stroke-linecap="round"/><path d="M50 88a38 38 0 0 1-34-21" stroke="#fff3cf" stroke-width="5" stroke-linecap="round"/><path d="M50 22a28 28 0 0 1 24 14" stroke="rgb(var(--bl))" stroke-width="4" stroke-linecap="round" opacity=".8"/><path d="M50 78a28 28 0 0 1-24-14" stroke="rgb(var(--bl))" stroke-width="4" stroke-linecap="round" opacity=".8"/></g></svg><svg class="glyph" viewBox="0 0 24 24"><defs><radialGradient id="tcb" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#cfe6fb"/><stop offset="1" stop-color="#6fb0ea"/></radialGradient></defs><g class="trail" fill="none" stroke="#fff8e4" stroke-linecap="round"><path d="M16 12H2.5" stroke-width="3.2" opacity=".95"/><path d="M15.5 8.4L5 6.6" stroke-width="2.2" opacity=".6"/><path d="M15.5 15.6L5 17.4" stroke-width="2.2" opacity=".6"/></g><circle cx="17.6" cy="12" r="4.6" fill="url(#tcb)" stroke="#fff8e4" stroke-width="1.2"/><path d="M15.4 10.2a3 3 0 0 1 2.6-1.5" stroke="#fff" stroke-width="1.1" stroke-linecap="round" fill="none"/></svg>'
  );
  charge.setAttribute("aria-label", "Laden");
  charge.type = "button";
  const trail = charge.querySelector(".trail"), prog = charge.querySelector(".prog"), spin = charge.querySelector(".spin"), gauge = document.querySelector("#charge");
  let raf = 0, ang = 0, last = 0, wasReady = false, active = false;
  const frame = (t) => {
    if (!active) {
      raf = 0;
      return;
    }
    const c = gauge ? +gauge.value || 0 : 0, dt = Math.min(0.05, (t - last) / 1e3 || 0.016);
    last = t;
    prog.style.strokeDashoffset = String(289 * (1 - c));
    ang = (ang + dt * (140 + 760 * c * c)) % 360;
    spin.setAttribute("transform", "rotate(" + ang.toFixed(1) + " 50 50)");
    spin.setAttribute("opacity", c > 0.02 ? String(0.5 + 0.5 * c) : "0");
    trail.style.transform = "scaleX(" + (1 + 0.6 * c).toFixed(2) + ")";
    const rdy = c >= 0.999;
    if (rdy && !wasReady) {
      charge.classList.remove("rdy");
      void charge.offsetWidth;
      charge.classList.add("rdy");
      vib(25);
    }
    wasReady = rdy;
    raf = requestAnimationFrame(frame);
  };
  const chargeEnd = () => {
    trail.style.transform = "";
    active = false;
    wasReady = false;
    charge.classList.remove("rdy");
    prog.style.strokeDashoffset = "289";
    spin.setAttribute("opacity", "0");
  };
  hold(charge, "ShiftLeft", () => {
    active = true;
    last = performance.now();
    vib(8);
    if (!raf) raf = requestAnimationFrame(frame);
  }, () => {
    chargeEnd();
    vib(15);
  });
  const arrow = (cls, glyph, code) => {
    const b = mk("button", "tc-b tc-a " + cls, null, glyph);
    b.type = "button";
    b.setAttribute("aria-label", code);
    return hold(b, code);
  };
  arrow("tc-al", "\u25C0", "KeyA");
  arrow("tc-ad", "\u25BC", "KeyS");
  arrow("tc-ar", "\u25B6", "KeyD");
  const loc = (e) => {
    const r = window.MPDevice ? window.MPDevice.rot : 0;
    return r === 90 ? { x: e.clientY, y: innerWidth - e.clientX } : r === -90 ? { x: innerHeight - e.clientY, y: e.clientX } : { x: e.clientX, y: e.clientY };
  };
  const box = (n) => {
    const w = n.offsetWidth, h = n.offsetHeight;
    let l = 0, t = 0;
    for (let o = n; o && o !== root; o = o.offsetParent) {
      l += o.offsetLeft;
      t += o.offsetTop;
    }
    return { left: l, top: t, right: l + w, bottom: t + h, width: w, height: h };
  };
  let sid = -1, ox = 0, oy = 0, R = 50;
  const dir = { l: false, r: false, d: false };
  const setDir = (l, r, d) => {
    if (l !== dir.l) {
      dir.l = l;
      l ? press("KeyA", "a") : lift("KeyA", "a");
    }
    if (r !== dir.r) {
      dir.r = r;
      r ? press("KeyD", "d") : lift("KeyD", "d");
    }
    if (d !== dir.d) {
      dir.d = d;
      d ? press("KeyS", "s") : lift("KeyS", "s");
    }
  };
  const place = (x, y) => {
    ring.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
  };
  const stickStart = (e) => {
    if (sid !== -1) return;
    e.preventDefault();
    sid = e.pointerId;
    try {
      zone.setPointerCapture(sid);
    } catch {
    }
    const z = box(zone), q = loc(e);
    R = ring.offsetWidth / 2 || 50;
    if (S.mode === "fixed") {
      const r = box(ring);
      ox = r.left + r.width / 2;
      oy = r.top + r.height / 2;
    } else {
      ox = Math.min(Math.max(q.x, z.left + R + 6), z.right - R - 6);
      oy = Math.min(Math.max(q.y, z.top + R + 6), z.bottom - R - 6);
      place(ox, oy);
    }
    ring.classList.add("on");
    stickMove(e);
    vib(6);
  };
  const stickMove = (e) => {
    if (e.pointerId !== sid) return;
    const q = loc(e);
    let dx = q.x - ox, dy = q.y - oy;
    const m = Math.hypot(dx, dy);
    if (m > R) {
      dx *= R / m;
      dy *= R / m;
    }
    knob.style.transform = "translate(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px)";
    const on = 0.28 * R, off = 0.18 * R;
    setDir(dir.l ? dx < -off : dx < -on, dir.r ? dx > off : dx > on, dir.d ? dy > 0.4 * R : dy > 0.55 * R);
  };
  const stickEnd = (e) => {
    if (e.pointerId !== sid) return;
    sid = -1;
    setDir(false, false, false);
    knob.style.transform = "";
    ring.classList.remove("on");
  };
  zone.addEventListener("pointerdown", stickStart);
  zone.addEventListener("pointermove", stickMove);
  zone.addEventListener("pointerup", stickEnd);
  zone.addEventListener("pointercancel", stickEnd);
  zone.addEventListener("lostpointercapture", stickEnd);
  const applyS = () => {
    const u = window.MPUI && window.MPUI.settings;
    if (!u) return;
    S.mode = ["float", "fixed", "arrows"].includes(u.touchMode) ? u.touchMode : "float";
    S.size = Math.min(140, Math.max(60, +u.touchSize || 100));
    S.alpha = Math.min(100, Math.max(30, +u.touchAlpha || 80));
    const st = String((/[?&]controls=([ABC])/i.exec(location.search) || [])[1] || u.touchStyle).toUpperCase();
    root.dataset.ctl = ["A", "B", "C"].includes(st) ? st : "A";
    S.left = !!u.touchLeft;
    S.vib = u.touchVib !== false;
    root.dataset.mode = S.mode;
    root.classList.toggle("lefty", S.left);
    root.style.setProperty("--k", (S.size / 100).toFixed(2));
    root.style.setProperty("--ta", (S.alpha / 100).toFixed(2));
    if (S.mode !== "float") place(0, 0), ring.style.transform = "";
  };
  const sync = () => {
    const u = window.MPUI, g = window.ClassicGame;
    const vis = !(window.MPInput && window.MPInput.hw) && !!(u && u.playing && !u.screenOpen && g && g.running && !g.paused);
    if (!vis) {
      liftAll();
      sid = -1;
      setDir(false, false, false);
      knob.style.transform = "";
      ring.classList.remove("on");
      chargeEnd();
      jump.classList.remove("on");
      charge.classList.remove("on");
    }
    root.hidden = !vis;
  };
  stage.appendChild(root);
  window.addEventListener("mp-playstate", sync);
  window.addEventListener("mp-input", sync);
  window.addEventListener("mp-rot", sync);
  window.addEventListener("mp-settings", () => {
    applyS();
  });
  window.addEventListener("blur", sync);
  window.addEventListener("resize", () => {
    if (sid !== -1) {
      sid = -1;
      setDir(false, false, false);
      knob.style.transform = "";
      ring.classList.remove("on");
    }
  });
  window.addEventListener("orientationchange", () => {
    liftAll();
    sync();
  });
  for (const t of ["gesturestart", "gesturechange", "gestureend"]) document.addEventListener(t, (e) => e.preventDefault(), { passive: false });
  document.addEventListener("contextmenu", (e) => {
    if (!root.hidden) e.preventDefault();
  });
  stage.addEventListener("touchmove", (e) => {
    if (!root.hidden || !e.target.closest("[data-screen]")) e.preventDefault();
  }, { passive: false });
  let lastEnd = 0;
  document.addEventListener("touchend", (e) => {
    const n = Date.now();
    if (n - lastEnd < 320 && !e.target.closest("input,[data-screen=settings] .panel")) e.preventDefault();
    lastEnd = n;
  }, { passive: false });
  const paintBall = () => {
    const c = window.MPHeroColor && window.MPHeroColor.rgb || [0.25, 0.55, 1];
    const m = (v, k) => Math.min(255, Math.round(255 * v * k));
    root.style.setProperty("--bc", [m(c[0], 0.85), m(c[1], 0.85), m(c[2], 0.85)].join(","));
    root.style.setProperty("--bl", [m(c[0], 1.1), m(c[1], 1.1), m(c[2], 1.1)].map((v) => Math.min(255, v + 45)).join(","));
    root.style.setProperty("--bd", [m(c[0], 0.38), m(c[1], 0.38), m(c[2], 0.38)].join(","));
  };
  window.addEventListener("mp-ballcolor", paintBall);
  paintBall();
  applyS();
  sync();
})();
