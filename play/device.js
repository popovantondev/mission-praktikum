"use strict";
(() => {
  const q = location.search, ua = navigator.userAgent, nav = navigator;
  const mobUA = /Android|iPhone|iPad|iPod|Mobi/i.test(ua) || /Macintosh/.test(ua) && nav.maxTouchPoints > 1;
  const coarse = !!(window.matchMedia && matchMedia("(pointer: coarse)").matches) || mobUA || /[?&]touch=1/.test(q);
  const phone = coarse && !/[?&]phone=0/.test(q) && (/[?&]phone=1/.test(q) || Math.min(screen.width, screen.height) <= 520);
  const ios = /iPhone|iPad|iPod/.test(ua) || /Macintosh/.test(ua) && nav.maxTouchPoints > 1;
  const webkit = ios || /AppleWebKit/.test(ua) && !/Chrome|Chromium|Android|Edg\//.test(ua);
  const browser = /CriOS/.test(ua) ? "chrome-ios" : /FxiOS/.test(ua) ? "firefox-ios" : /EdgiOS/.test(ua) ? "edge-ios" : /Android/.test(ua) ? "android" : webkit ? "safari" : "other";
  const standalone = !!(nav.standalone || window.matchMedia && matchMedia("(display-mode: standalone)").matches);
  const D = window.MPDevice = {
    touch: coarse,
    phone,
    tablet: coarse && !phone,
    ios,
    webkit,
    browser,
    standalone,
    rot: 0,
    mem: nav.deviceMemory || 0,
    cores: nav.hardwareConcurrency || 0,
    weakHw: nav.deviceMemory && nav.deviceMemory <= 4 || nav.hardwareConcurrency && nav.hardwareConcurrency <= 4 || false,
    portrait: () => innerHeight > innerWidth,
    lockLandscape() {
      try {
        const r = screen.orientation && screen.orientation.lock && screen.orientation.lock("landscape");
        if (r && r.then) {
          r.then(() => {
            D._locked = true;
          }, () => {
          });
        }
      } catch {
      }
    },
    unlockOrientation() {
      try {
        if (D._locked && screen.orientation && screen.orientation.unlock) screen.orientation.unlock();
      } catch {
      }
      D._locked = false;
    }
  };
  const root = document.documentElement, cl = root.classList;
  cl.toggle("is-touch", coarse);
  cl.toggle("is-phone", phone);
  cl.toggle("is-tablet", D.tablet);
  cl.toggle("is-ios", ios);
  cl.toggle("is-webkit", webkit);
  const sa = /[?&]sa=(-?\d+),(-?\d+),(-?\d+),(-?\d+)/.exec(q);
  if (sa) ["t", "r", "b", "l"].forEach((k, i) => root.style.setProperty("--e-" + k, sa[i + 1] + "px"));
  const I = window.MPInput = { hw: false };
  cl.toggle("kbd-on", !coarse);
  const setHw = (v) => {
    if (!coarse || I.hw === v) return;
    I.hw = v;
    cl.toggle("hw-input", v);
    cl.toggle("kbd-on", v);
    window.dispatchEvent(new Event("mp-input"));
  };
  addEventListener("keydown", (e) => {
    if (e.isTrusted && !e.metaKey && !e.ctrlKey && e.key !== "Unidentified") setHw(true);
  }, true);
  cl.toggle("mouse-on", !coarse);
  const setMouse = (v) => {
    if (coarse && cl.contains("mouse-on") !== v) cl.toggle("mouse-on", v);
  };
  addEventListener("pointerdown", (e) => {
    if (e.isTrusted) setMouse(e.pointerType === "mouse");
  }, true);
  addEventListener("pointermove", (e) => {
    if (e.isTrusted && e.pointerType === "mouse") setMouse(true);
  }, { capture: true, passive: true });
  addEventListener("pointerdown", (e) => {
    if (!e.isTrusted) return;
    if (e.pointerType === "touch" || e.pointerType === "pen") setHw(false);
    else if (e.pointerType === "mouse") setHw(true);
  }, true);
  addEventListener("pointermove", (e) => {
    if (e.isTrusted && e.pointerType === "mouse") setHw(true);
  }, { capture: true, passive: true });
  const vv = window.visualViewport;
  const visH = () => Math.round(Math.min(innerHeight, vv && vv.height || innerHeight));
  let lastVH = -1, lastShort = false, lastIW = innerWidth, lastIH = innerHeight;
  const fitVis = () => {
    const h = visH(), short = D.browser === "android" && h < innerHeight - 2;
    root.style.setProperty("--vvh", h + "px");
    cl.toggle("vv-short", short);
    if (short !== lastShort || short && h !== lastVH) {
      lastShort = short;
      lastVH = h;
      window.dispatchEvent(new Event("resize"));
    }
  };
  const onResize = () => {
    lastIW = innerWidth;
    lastIH = innerHeight;
    fitVis();
  };
  const settle = () => {
    fitVis();
    for (const t of [100, 300, 700]) setTimeout(() => {
      fitVis();
      if (innerWidth !== lastIW || innerHeight !== lastIH) window.dispatchEvent(new Event("resize"));
    }, t);
  };
  D.visH = visH;
  if (coarse) {
    fitVis();
    vv && vv.addEventListener("resize", fitVis);
    addEventListener("resize", onResize);
    document.addEventListener("fullscreenchange", settle);
    addEventListener("orientationchange", () => setTimeout(settle, 120));
  }
  if (!phone) return;
  let dir = 90;
  try {
    dir = localStorage.getItem("mp_rotdir") === "-90" ? -90 : 90;
  } catch {
  }
  const hint = document.createElement("div");
  hint.id = "rotate-hint";
  hint.setAttribute("role", "status");
  hint.innerHTML = '<div class="rh-icon" aria-hidden="true"></div><p class="rh-t">Ger\xE4t drehen</p><p class="rh-s">Quer spielen ist besser \u2013 oder Richtung wechseln.</p><button type="button" class="rh-flip" data-act="rot-flip">\u21BB Richtung wechseln</button>';
  (document.querySelector("#stage") || document.body).appendChild(hint);
  let hintTimer = 0;
  const showHint = () => {
    hint.classList.add("on");
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => hint.classList.remove("on"), 7e3);
  };
  D.flipRot = () => {
    dir = -dir;
    try {
      localStorage.setItem("mp_rotdir", String(dir));
    } catch {
    }
    apply(true);
  };
  hint.querySelector(".rh-flip").addEventListener("click", (e) => {
    e.stopPropagation();
    D.flipRot();
    showHint();
  });
  addEventListener("pointerdown", (e) => {
    if (!hint.contains(e.target)) {
      clearTimeout(hintTimer);
      hint.classList.remove("on");
    }
  }, { passive: true, capture: true });
  const apply = (force) => {
    const p = D.portrait() && !/[?&]rot=0/.test(q), r = p ? dir : 0;
    root.style.setProperty("--fw", innerWidth + "px");
    root.style.setProperty("--fh", visH() + "px");
    cl.toggle("portrait", D.portrait());
    if (r === D.rot && !force) return;
    const was = D.rot;
    D.rot = r;
    cl.toggle("fake-cw", r === 90);
    cl.toggle("fake-ccw", r === -90);
    if (r) showHint();
    else hint.classList.remove("on");
    if (was !== r) {
      try {
        window.MPUI && window.MPUI.playing && window.MPUI.pause();
      } catch {
      }
    }
    window.dispatchEvent(new Event("resize"));
    window.dispatchEvent(new Event("mp-rot"));
  };
  addEventListener("resize", () => apply(false));
  addEventListener("orientationchange", () => setTimeout(() => apply(false), 120));
  apply(true);
  addEventListener("pointerdown", () => D.lockLandscape(), { passive: true });
})();
