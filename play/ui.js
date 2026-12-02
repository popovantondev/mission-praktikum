"use strict";
(() => {
  const root = document.querySelector("#ui");
  const stage = document.querySelector("#stage");
  const canvas = stage.querySelector("canvas");
  const game = () => window.ClassicGame;
  const KEY = "mp_settings_v1";
  const settings = Object.assign({ music: 70, sfx: 80, reduceFlash: false, showProgress: false, quality: "auto", gfxCustom: null, sharpness: 100, showFps: false, fpsLimit: 60, gfxLevel: "high", mouseLock: false, motionBlur: 40, cursorColor: "sapphire" }, (() => {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || {};
    } catch {
      return {};
    }
  })());
  if (!settings.mouseLockV2) {
    settings.mouseLockV2 = true;
    settings.mouseLock = false;
    try {
      localStorage.setItem(KEY, JSON.stringify(settings));
    } catch {
    }
  }
  function applySettings(save = true) {
    document.body.classList.toggle("reduce-flash", !!settings.reduceFlash);
    document.body.classList.toggle("show-progress", !!settings.showProgress);
    fpsApply();
    const g2 = game();
    if (g2?.hero) g2.hero.softFx = !!settings.reduceFlash;
    if (g2?.setGraphics) g2.setGraphics({ quality: settings.quality, custom: settings.gfxCustom, sharpness: settings.sharpness });
    else if (g2?.setQuality && g2.getQuality().quality !== settings.quality) g2.setQuality(settings.quality);
    if (g2) g2.fpsLimit = [0, 30, 60].includes(settings.fpsLimit) ? settings.fpsLimit : 60;
    g2?.gfx?.setMotionStrength?.(settings.motionBlur);
    if (save) {
      try {
        localStorage.setItem(KEY, JSON.stringify(settings));
      } catch {
      }
    }
    window.dispatchEvent(new CustomEvent("mp-settings", { detail: { ...settings } }));
  }
  const fpsBox = el0("div", "plank fps-box");
  function el0(tag, cls) {
    const n = document.createElement(tag);
    n.className = cls;
    return n;
  }
  const fpsFrames = [];
  const fpsTxt = el0("div", "fps-txt"), fpsCv = document.createElement("canvas");
  fpsCv.className = "fps-graph";
  fpsBox.append(fpsCv, fpsTxt);
  const fpsRec = document.createElement("button");
  fpsRec.type = "button";
  fpsRec.className = "fps-rec";
  fpsRec.tabIndex = -1;
  fpsBox.append(fpsRec);
  let manualRec = 0;
  function recLabel() {
    if (!manualRec) {
      fpsRec.classList.remove("on");
      fpsRec.textContent = "\u25C6 " + T("perfRec");
      return;
    }
    fpsRec.classList.add("on");
    fpsRec.textContent = "\u25CF " + Math.floor((performance.now() - manualRec) / 1e3) + " s \xB7 " + pCount + " " + T("perfFrames") + " \u2014 " + T("perfStop");
  }
  for (const ev of ["pointerdown", "mousedown"]) fpsRec.addEventListener(ev, (e) => {
    e.preventDefault();
    e.stopPropagation();
  });
  fpsRec.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!manualRec) {
      manualRec = performance.now();
      perfLog.clear();
      perfRec = true;
      fpsApply();
    } else {
      const L = perfLog();
      manualRec = 0;
      perfLog.downloadManual(L);
    }
    recLabel();
    if (document.activeElement === fpsRec) fpsRec.blur();
  });
  const GW = 224, GH = 58, GMAX = 50;
  let fpsRaf = 0, fpsLast = 0, fpsPaint = 0, fpsGraphAt = 0, perfRec = false;
  const PN = 24e3, pT = new Float32Array(PN), pDt = new Float32Array(PN), pX = new Float32Array(PN), pY = new Float32Array(PN), pV = new Float32Array(PN), pSl = new Float32Array(PN), pSc = new Float32Array(PN), pDr = new Uint16Array(PN), pSt = new Uint8Array(PN), pSf = new Uint8Array(PN), pFl = new Uint8Array(PN);
  const P_STATES = ["pause", "ground", "slope", "air", "charge", "dash", "dead"], P_SURF = [];
  let pHead = 0, pCount = 0, pT0 = 0, pDcPrev = 0;
  function perfPush(t, dt) {
    const g2 = game();
    if (!g2 || !g2.state || !g2.actor) return;
    const s = g2.state, x = g2.pos(), i = pHead, qs = g2.getQuality?.();
    let sl = 0;
    try {
      sl = g2.slopeAt(x);
    } catch {
    }
    pT[i] = (t - pT0) / 1e3;
    pDt[i] = dt;
    pX[i] = x;
    pY[i] = g2.actor.position.y;
    pV[i] = Math.abs(s.vx);
    pSl[i] = sl;
    pSt[i] = !g2.running || g2.paused ? 0 : !s.alive ? 6 : s.charging ? 4 : s.dash > 0 ? 5 : !s.grounded ? 3 : Math.abs(sl) > 0.1 ? 2 : 1;
    const sn = g2.surfaceAt ? g2.surfaceAt(x) : "";
    let si = P_SURF.indexOf(sn);
    if (si < 0) si = P_SURF.push(sn) - 1;
    pSf[i] = si;
    pFl[i] = (qs && qs.quality === "low" ? 1 : 0) | (g2.gfx && g2.gfx.degraded ? 2 : 0);
    pSc[i] = qs ? qs.autoScale : 1;
    const dc = g2.drawCalls ? g2.drawCalls() : 0;
    pDr[i] = dc >= pDcPrev ? dc - pDcPrev : dc;
    pDcPrev = dc;
    pHead = (pHead + 1) % PN;
    if (pCount < PN) pCount++;
  }
  function gfxMeta() {
    const q = game()?.getQuality?.();
    if (!q) return null;
    const b = q.bench;
    return { setting: q.setting, preset: q.preset, params: q.params, sharpness: q.sharpness, hw: q.hw, autoScale: q.autoScale, bench: b ? { gpu: b.gpu, pick: b.pick, high: b.high, medium: b.medium } : null };
  }
  function perfLog() {
    const frames = [], st = pCount < PN ? 0 : pHead;
    for (let k = 0; k < pCount; k++) {
      const i = (st + k) % PN;
      frames.push({
        t: +pT[i].toFixed(3),
        dtMs: +pDt[i].toFixed(2),
        x: +pX[i].toFixed(2),
        y: +pY[i].toFixed(2),
        speed: +pV[i].toFixed(2),
        slope: +pSl[i].toFixed(3),
        state: P_STATES[pSt[i]],
        surface: P_SURF[pSf[i]],
        preset: pFl[i] & 1 ? "low" : "auto",
        degraded: !!(pFl[i] & 2),
        scale: +pSc[i].toFixed(2),
        draws: pDr[i]
      });
    }
    return { meta: { frames: pCount, capacity: PN, ua: navigator.userAgent, w: innerWidth, h: innerHeight, dpr: devicePixelRatio, started: new Date(Date.now() - (performance.now() - pT0)).toISOString(), gfx: gfxMeta() }, frames };
  }
  perfLog.start = () => {
    perfRec = true;
    perfLog.clear();
    fpsApply();
  };
  perfLog.stop = () => {
    perfRec = false;
  };
  const RUNS_KEY = "mp_perf_runs", RUNS_MAX = 500;
  let runActive = false, runSaved = true;
  function runSummary(reason) {
    const L = perfLog(), fr = L.frames;
    if (fr.length < 30) return null;
    const dts = fr.map((f) => f.dtMs).sort((a, b) => a - b), n = dts.length, q = (p) => dts[Math.min(n - 1, Math.floor(n * p))], sum = dts.reduce((a, b) => a + b, 0);
    const spikes = fr.filter((f) => f.dtMs > 20).sort((a, b) => b.dtMs - a.dtMs).slice(0, 12).map((f) => ({ t: f.t, x: f.x, dtMs: f.dtMs, state: f.state, draws: f.draws, preset: f.preset, scale: f.scale }));
    const bins = {}, st = {};
    for (const f of fr) {
      const k = Math.floor(f.x / 20) * 20, b = bins[k] || (bins[k] = { x0: k, n: 0, sum: 0, max: 0, over20: 0, draws: 0 });
      b.n++;
      b.sum += f.dtMs;
      b.draws += f.draws;
      if (f.dtMs > b.max) b.max = f.dtMs;
      if (f.dtMs > 20) b.over20++;
      const s2 = st[f.state] || (st[f.state] = { n: 0, sum: 0, max: 0 });
      s2.n++;
      s2.sum += f.dtMs;
      if (f.dtMs > s2.max) s2.max = f.dtMs;
    }
    const r1 = (v) => +v.toFixed(1);
    return {
      at: (/* @__PURE__ */ new Date()).toISOString(),
      reason,
      version: document.title,
      ua: navigator.userAgent,
      w: innerWidth,
      h: innerHeight,
      dpr: devicePixelRatio,
      build: L.meta.started,
      frames: n,
      seconds: r1(fr[n - 1].t - fr[0].t),
      fpsAvg: r1(1e3 / (sum / n)),
      p50: r1(q(0.5)),
      p95: r1(q(0.95)),
      p99: r1(q(0.99)),
      max: r1(dts[n - 1]),
      over20: dts.filter((v) => v > 20).length,
      over33: dts.filter((v) => v > 33.3).length,
      preset: fr[n - 1].preset,
      scaleMin: Math.min(...fr.map((f) => f.scale)),
      degraded: fr.some((f) => f.degraded),
      spikes,
      sections: Object.values(bins).sort((a, b) => a.x0 - b.x0).map((b) => ({ x0: b.x0, n: b.n, avgMs: r1(b.sum / b.n), maxMs: r1(b.max), over20: b.over20, avgDraws: Math.round(b.draws / b.n) })),
      states: Object.fromEntries(Object.entries(st).map(([k, v]) => [k, { n: v.n, avgMs: r1(v.sum / v.n), maxMs: r1(v.max) }]))
    };
  }
  let lastRunFrames = null;
  function runFinalize(reason) {
    if (runSaved) return;
    runSaved = true;
    try {
      const sm = runSummary(reason);
      if (!sm) return;
      lastRunFrames = perfLog().frames;
      const all = perfLog.runs();
      all.push(sm);
      while (all.length > RUNS_MAX) all.shift();
      localStorage.setItem(RUNS_KEY, JSON.stringify(all));
    } catch (e) {
    }
  }
  perfLog.runs = () => {
    try {
      return JSON.parse(localStorage.getItem(RUNS_KEY) || "[]");
    } catch {
      return [];
    }
  };
  perfLog.download = () => {
    const blob = new Blob([JSON.stringify({ diag: window.MPDiag && window.MPDiag.dump(), runs: perfLog.runs(), currentFrames: runSaved && lastRunFrames ? lastRunFrames : perfLog().frames }, null, 1)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "perf_" + (/* @__PURE__ */ new Date()).toISOString().replace(/[:.]/g, "-").slice(0, 19) + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4e3);
  };
  perfLog.downloadManual = (L) => {
    const blob = new Blob([JSON.stringify({ kind: "manual", meta: L.meta, diag: window.MPDiag && window.MPDiag.dump(), runs: perfLog.runs(), currentFrames: L.frames }, null, 1)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "perf_manual_" + (/* @__PURE__ */ new Date()).toISOString().replace(/[:.]/g, "-").slice(0, 19) + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4e3);
    perfLog.lastManual = { frames: L.frames.length, seconds: L.frames.length ? +(L.frames[L.frames.length - 1].t - L.frames[0].t).toFixed(1) : 0 };
  };
  function runWatch() {
    const g2 = game();
    if (!g2 || !g2.state) return;
    const on = !!g2.running && !g2.state.finishing && !g2.state.finished;
    if (on && !runActive) {
      if (!manualRec) {
        pHead = 0;
        pCount = 0;
        pT0 = performance.now();
      }
      runSaved = false;
    }
    if (!on && runActive) {
      if (g2.running) setTimeout(() => runFinalize("finish"), 1200);
      else runFinalize("exit");
    }
    runActive = on;
  }
  window.addEventListener("pagehide", () => {
    if (runActive) runFinalize("pagehide");
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && runActive) runFinalize("hidden");
  });
  perfLog.clear = () => {
    pHead = 0;
    pCount = 0;
    pT0 = performance.now();
  };
  window.perfLog = perfLog;
  let fpsDrawSeen = null;
  function fpsTick(t) {
    if (!settings.showFps && !perfRec) {
      fpsRaf = 0;
      return;
    }
    const gg = game(), dt0 = gg && gg.drawT, drawn = dt0 != null && dt0 !== fpsDrawSeen;
    if (!drawn && gg && gg.running) {
      fpsRaf = requestAnimationFrame(fpsTick);
      runWatch();
      return;
    }
    const tt = drawn ? dt0 : t;
    if (drawn) fpsDrawSeen = dt0;
    if (fpsLast) {
      const d = tt - fpsLast;
      if (!pT0) pT0 = tt;
      runWatch();
      perfPush(tt, d);
      if (settings.showFps) {
        fpsFrames.push(d);
        let sum = 0;
        for (let i = fpsFrames.length - 1; i >= 0; i--) {
          sum += fpsFrames[i];
          if (sum > 1e4) {
            fpsFrames.splice(0, i);
            break;
          }
        }
        if (tt - fpsGraphAt > 100) {
          fpsGraphAt = tt;
          fpsGraph();
        }
      }
    }
    fpsLast = tt;
    if (settings.showFps && tt - fpsPaint > 400 && fpsFrames.length > 10) {
      fpsPaint = tt;
      fpsDraw();
      if (manualRec) recLabel();
    }
    fpsRaf = requestAnimationFrame(fpsTick);
  }
  function fpsGraph() {
    const dpr = Math.min(devicePixelRatio || 1, 2), W = GW * dpr, H = GH * dpr;
    if (fpsCv.width !== W) {
      fpsCv.width = W;
      fpsCv.height = H;
      fpsCv.style.width = GW + "px";
      fpsCv.style.height = GH + "px";
    }
    const c = fpsCv.getContext("2d");
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, GW, GH);
    const Y = (ms) => GH - 3 - Math.min(ms, GMAX) / GMAX * (GH - 6);
    c.fillStyle = "rgba(200,64,47,.10)";
    c.fillRect(0, 0, GW, Y(33.3));
    c.lineWidth = 1;
    c.setLineDash([3, 3]);
    c.strokeStyle = "rgba(122,74,42,.7)";
    c.font = "9px ui-monospace,Menlo,monospace";
    c.fillStyle = "#7a4a2a";
    for (const [ms, lab] of [[16.7, "60"], [33.3, "30"]]) {
      c.beginPath();
      c.moveTo(0, Y(ms));
      c.lineTo(GW, Y(ms));
      c.stroke();
      c.fillText(lab, 2, Y(ms) - 2);
    }
    c.setLineDash([]);
    const n = fpsFrames.length;
    if (n < 2) return;
    let x = GW, px = GW, py = Y(fpsFrames[n - 1]);
    const k = GW / 1e4;
    c.lineWidth = 1.6;
    c.lineJoin = "round";
    for (let i = n - 1; i >= 0; i--) {
      const d = fpsFrames[i], nx = x - d * k, ny = Y(d);
      c.strokeStyle = d > 33.3 ? "#c8402f" : "#2a74b8";
      c.beginPath();
      c.moveTo(px, py);
      c.lineTo(nx, ny);
      c.stroke();
      px = nx;
      py = ny;
      x = nx;
      if (x < 0) break;
    }
    const ly = Y(fpsFrames[n - 1]);
    c.save();
    c.translate(GW - 3, ly);
    c.rotate(Math.PI / 4);
    c.fillStyle = "#fff";
    c.strokeStyle = "#173f66";
    c.lineWidth = 1.5;
    c.fillRect(-3, -3, 6, 6);
    c.strokeRect(-3, -3, 6, 6);
    c.restore();
  }
  function fpsDraw() {
    const a = fpsFrames.slice().sort((x, y) => x - y), n = a.length;
    const avg = a.reduce((s, v) => s + v, 0) / n;
    const pct = (q) => a[Math.min(n - 1, Math.floor(n * q))];
    const f1 = pct(0.99), f01 = pct(0.999);
    const g2 = game(), qs = g2?.getQuality?.(), deg = !!g2?.gfx?.degraded;
    const fmt = (ms) => (1e3 / ms).toFixed(0) + " (" + ms.toFixed(1) + " ms)";
    fpsTxt.innerHTML = "<b>" + (1e3 / avg).toFixed(0) + " FPS</b> \xB7 " + avg.toFixed(1) + " ms<br>" + T("fpsLow1") + " " + fmt(f1) + "<br>" + T("fpsLow01") + " " + fmt(f01) + (qs ? "<br><small>" + (qs.setting === "auto" ? "AUTO \xB7 " : "") + String(qs.preset || qs.quality).toUpperCase() + (qs.sharpness && qs.sharpness !== 100 ? " \xB7 " + qs.sharpness + " %" : "") + (qs.setting === "auto" ? " \xB7 " + T("fpsScale") + " \xD7" + qs.autoScale.toFixed(2) : "") + "</small>" : "") + (deg ? '<br><small class="deg">' + T("fpsDegraded") + "</small>" : "");
  }
  function fpsApply() {
    if (!fpsBox.isConnected) stage.appendChild(fpsBox);
    fpsBox.style.display = settings.showFps ? "" : "none";
    if ((settings.showFps || perfRec) && !fpsRaf) {
      fpsFrames.length = 0;
      fpsLast = 0;
      fpsRaf = requestAnimationFrame(fpsTick);
    }
  }
  window.addEventListener("keydown", (e) => {
    if (e.code !== "F3" || e.repeat) return;
    e.preventDefault();
    if (e.shiftKey) {
      perfLog.download();
      return;
    }
    settings.showFps = !settings.showFps;
    applySettings();
  }, true);
  recLabel();
  perfRec = true;
  fpsApply();
  applySettings(false);
  const el = (tag, cls, html) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  };
  const LOCK = '<svg class="lock" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h1.5A1.5 1.5 0 0 1 20 11.5v9A1.5 1.5 0 0 1 18.5 22h-13A1.5 1.5 0 0 1 4 20.5v-9A1.5 1.5 0 0 1 5.5 10H7Zm2 0h6V7a3 3 0 0 0-6 0v3Zm3 4a1.8 1.8 0 0 0-1 3.3V19h2v-1.7A1.8 1.8 0 0 0 12 14Z"/></svg>';
  const button = (label, cls, act, onClick) => {
    const b = el("button", "btn " + (cls || ""), label);
    b.type = "button";
    b.dataset.act = act;
    if (onClick) b.addEventListener("click", onClick);
    return b;
  };
  let current = null;
  let overlayFrom = null;
  function show(name, node, onEsc, focusSel) {
    document.body.classList.add("ui-up");
    hideScreen(true);
    node.dataset.screen = name;
    root.appendChild(node);
    current = { name, node, onEsc };
    const f = focusSel && node.querySelector(focusSel) || node.querySelector("button:not(:disabled), input");
    f?.focus({ preventScroll: true });
    syncCursor();
    return node;
  }
  function hideScreen(quiet) {
    if (current) {
      current.node.remove();
      current = null;
    }
    if (!quiet) syncCursor();
  }
  function syncCursor() {
    document.body.classList.toggle("no-cursor", playing && !current);
    syncLock();
  }
  function kickCursor() {
    document.body.style.cursor = "default";
    requestAnimationFrame(() => requestAnimationFrame(() => {
      document.body.style.cursor = "";
    }));
  }
  function releaseCursorForDialog() {
    try {
      if (document.pointerLockElement) document.exitPointerLock();
    } catch {
    }
    hadLock = false;
    document.body.classList.remove("no-cursor");
    kickCursor();
  }
  let hadLock = false;
  const lockWanted = () => false;
  function syncLock() {
    try {
      const locked = document.pointerLockElement === canvas;
      if (lockWanted() && !locked && canvas.requestPointerLock) {
        const r = canvas.requestPointerLock();
        r?.catch?.(() => {
        });
      } else if (!lockWanted() && locked) {
        document.exitPointerLock();
        kickCursor();
      }
    } catch {
    }
  }
  document.addEventListener("pointerlockchange", () => {
    const locked = document.pointerLockElement === canvas;
    if (!locked && hadLock) setTimeout(() => {
      if (playing && !current && document.pointerLockElement !== canvas) pauseGame();
    }, 120);
    hadLock = locked;
    if (locked && !lockWanted()) {
      try {
        document.exitPointerLock();
      } catch {
      }
      hadLock = false;
    }
  });
  document.addEventListener("pointerlockerror", () => {
  });
  const blockPointer = (e) => {
    if (playing && !current) e.preventDefault();
  };
  document.addEventListener("wheel", blockPointer, { passive: false, capture: true });
  for (const t of ["gesturestart", "gesturechange", "gestureend"]) document.addEventListener(t, blockPointer, { passive: false, capture: true });
  document.addEventListener("contextmenu", (e) => e.preventDefault(), true);
  canvas.addEventListener("touchmove", blockPointer, { passive: false });
  canvas.addEventListener("mousedown", (e) => {
    if (playing && !current) {
      e.preventDefault();
    }
  }, true);
  const ui = (kind) => window.GameAudio?.ui?.(kind);
  const NAV = { ArrowDown: 1, KeyS: 1, ArrowRight: 1, KeyD: 1, ArrowUp: -1, KeyW: -1, ArrowLeft: -1, KeyA: -1 };
  const focusables = () => [...current.node.querySelectorAll("button:not(:disabled), input")];
  document.addEventListener("keydown", (event) => {
    if (!current || current.name === "title" || event.metaKey || event.ctrlKey || event.altKey) return;
    const items = focusables();
    if (!items.length) return;
    const t = document.activeElement, i = items.indexOf(t);
    if (event.code in NAV) {
      const dir = NAV[event.code];
      event.preventDefault();
      event.stopPropagation();
      if (t?.matches?.("input[type=range]") && (event.code === "ArrowLeft" || event.code === "ArrowRight" || event.code === "KeyA" || event.code === "KeyD")) {
        const step = +t.step || 1, v = Math.max(+t.min, Math.min(+t.max, +t.value + dir * step));
        if (v !== +t.value) {
          t.value = v;
          t.dispatchEvent(new Event("input", { bubbles: true }));
          ui("nav");
        }
        return;
      }
      if (event.repeat && i < 0) return;
      const next = items[i < 0 ? dir > 0 ? 0 : items.length - 1 : (i + dir + items.length) % items.length];
      next.focus({ preventScroll: true });
      if (current.name === "settings") next.scrollIntoView?.({ block: "nearest" });
      ui("nav");
    } else if ((event.code === "Space" || event.code === "Enter" || event.code === "NumpadEnter") && t && i >= 0) {
      if (t.matches("input[type=range]")) {
        if (event.code !== "Space") event.preventDefault();
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) t.click();
    }
  }, true);
  const BACK_ACTS = /* @__PURE__ */ new Set(["back", "confirm-no", "resume"]);
  root.addEventListener("click", (event) => {
    const b = event.target.closest?.("button, input[type=checkbox]");
    if (b && !b.disabled) ui(BACK_ACTS.has(b.dataset?.act) ? "back" : "ok");
  }, true);
  root.addEventListener("pointerover", (event) => {
    const b = event.target.closest?.("#ui [data-screen] button");
    if (!b || b.disabled || !current || b === document.activeElement || !current.node.contains(b) || event.pointerType === "touch") return;
    b.focus({ preventScroll: true });
    ui("nav");
  });
  function titleScreen() {
    stopGame();
    const s = el("div", "screen title");
    s.append(
      el("h1", "logo", "Mission<br>Praktikum<small>" + T("tagline") + "</small>"),
      el("div", "ribbon rauten"),
      el("div", "press", T("pressAny"))
    );
    const go = () => {
      s.removeEventListener("click", go);
      window.removeEventListener("keydown", onKey, true);
      mainMenu();
    };
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.code === "KeyF") return;
      if (current?.node !== s) return window.removeEventListener("keydown", onKey, true);
      e.preventDefault();
      e.stopPropagation();
      go();
    };
    s.addEventListener("click", go);
    window.addEventListener("keydown", onKey, true);
    show("title", s, null, "x");
    s.tabIndex = -1;
    s.focus({ preventScroll: true });
    s.dataset.act = "title";
  }
  function fsMenuBtn() {
    const b = button(T("fullscreen"), "", "fullscreen");
    b.id = "fullscreen";
    b.setAttribute("aria-pressed", String(!!document.fullscreenElement));
    return b;
  }
  function mainMenu() {
    stopGame();
    const s = el("div", "screen");
    const m = el("div", "menu");
    const custom = button(LOCK + "<span>" + T("customize") + "</span>", "", "custom");
    custom.disabled = true;
    custom.title = T("customizeSoon");
    m.append(
      button(T("play"), "primary", "play", modeScreen),
      custom,
      button(T("settings"), "", "settings", () => settingsScreen(mainMenu)),
      fsMenuBtn(),
      button(T("exit"), "", "exit", () => confirmBox(T("exitQ"), T("exitYes"), T("exitNo"), titleScreen))
    );
    s.append(el("h2", "heading", "Mission Praktikum"), el("div", "ribbon rauten"), m);
    show("menu", s, () => document.querySelector("[data-screen=menu] [data-act=exit]")?.click());
  }
  function modeScreen() {
    const s = el("div", "screen");
    const cards = el("div", "cards");
    const classic = el("button", "btn card primary", '<span class="big">\u2605</span><span class="name">Classic</span><small>' + T("classicSub") + "</small>");
    classic.type = "button";
    classic.dataset.act = "classic";
    classic.addEventListener("click", startGame);
    cards.append(classic);
    for (let i = 0; i < 2; i++) {
      const c = el("button", "btn card locked", '<span class="big">?</span><span class="note">' + LOCK + "</span>");
      c.type = "button";
      c.disabled = true;
      c.dataset.act = "locked-mode";
      c.setAttribute("aria-label", T("modeLocked"));
      c.style.display = "flex";
      cards.append(c);
    }
    s.append(el("h2", "heading", T("chooseMode")), cards, button(T("back"), "", "back", mainMenu));
    show("modes", s, mainMenu, '[data-act="classic"]');
  }
  function settingsScreen(back) {
    const s = el("div", back === mainMenu ? "screen" : "screen dim");
    const p = el("div", "plank panel");
    const slider = (id, label) => {
      const w = el("label", "setting");
      const out = el("output", "", settings[id] + "%");
      const top = el("span", "top");
      top.append(el("span", "", label), out);
      const r = el("input");
      r.type = "range";
      r.min = 0;
      r.max = 100;
      r.step = 5;
      r.value = settings[id];
      r.dataset.setting = id;
      r.addEventListener("input", () => {
        settings[id] = +r.value;
        out.textContent = r.value + "%";
        applySettings();
      });
      w.append(top, r);
      return w;
    };
    const flash = el("label", "check", '<input type="checkbox" data-setting="reduceFlash"><span>' + T("reduceFlash") + "<small>" + T("reduceFlashSub") + "</small></span>");
    const cb = flash.querySelector("input");
    cb.checked = !!settings.reduceFlash;
    cb.addEventListener("change", () => {
      settings.reduceFlash = cb.checked;
      applySettings();
    });
    const prog = el("label", "check", '<input type="checkbox" data-setting="showProgress"><span>' + T("progress") + "<small>" + T("progressSub") + "</small></span>");
    const pb = prog.querySelector("input");
    pb.checked = !!settings.showProgress;
    pb.addEventListener("change", () => {
      settings.showProgress = pb.checked;
      applySettings();
    });
    const fpsRow = el("label", "check", '<input type="checkbox" data-setting="showFps"><span>' + T("showFps") + "<small>" + T("showFpsSub") + "</small></span>");
    const fb = fpsRow.querySelector("input");
    fb.checked = !!settings.showFps;
    fb.addEventListener("change", () => {
      settings.showFps = fb.checked;
      applySettings();
    });
    const mlRow = el("label", "check", '<input type="checkbox" data-setting="mouseLock"><span>' + T("mouseLock") + "<small>" + T("mouseLockSub") + "</small></span>");
    const mb = mlRow.querySelector("input");
    mb.checked = !!settings.mouseLock;
    mb.addEventListener("change", () => {
      settings.mouseLock = mb.checked;
      applySettings();
    });
    const curRow = el("div", "setting");
    const cbtns = (window.MPCursor?.COLORS || ["sapphire", "amber", "emerald", "ruby"]).map((c) => {
      const b = el("button", "btn swatch", "");
      b.type = "button";
      b.dataset.act = "cursor-" + c;
      b.dataset.color = c;
      b.setAttribute("aria-label", T("cur_" + c));
      b.style.setProperty("--sw", "url(assets/cursor/" + c + "_hover@2x.png)");
      b.addEventListener("click", () => {
        settings.cursorColor = c;
        applySettings();
        csync();
      });
      return b;
    });
    const csync = () => cbtns.forEach((b) => {
      const on = b.dataset.color === settings.cursorColor;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", String(on));
    });
    csync();
    const cseg = el("div", "seg");
    cseg.append(...cbtns);
    curRow.append(el("span", "top", "<span>" + T("cursorColor") + "</span>"), cseg);
    const G = () => game();
    const effP = () => G()?.getQuality?.().params || { shadows: 2, aa: 4, fx: 1, veg: 1, mblur: true };
    const LEVELS = ["low", "medium", "high", "ultra"], lvName = (q) => T("gfx" + q[0].toUpperCase() + q.slice(1));
    if (!LEVELS.includes(settings.gfxLevel)) settings.gfxLevel = "high";
    const gfx = el("div", "setting");
    const seg = el("div", "seg");
    const gbtns = [["auto", T("gfxAuto")], ["manual", T("gfxManual")]].map(([q, label]) => {
      const b = el("button", "btn seg-btn", label);
      b.type = "button";
      b.dataset.act = "gfx-" + q;
      b.dataset.mode = q;
      b.addEventListener("click", () => {
        if (q === "auto") settings.quality = "auto";
        else if (settings.quality === "auto") {
          const base = G()?.getQuality?.().preset;
          if (LEVELS.includes(base)) settings.gfxLevel = base;
          settings.quality = settings.gfxLevel;
        }
        applySettings();
        gsync();
      });
      return b;
    });
    seg.append(...gbtns);
    const lvRow = el("label", "setting gfx-level"), lvOut = el("output", "", ""), lvTop = el("span", "top");
    lvTop.append(el("span", "", T("gfxQuality")), lvOut);
    const lvR = el("input");
    lvR.type = "range";
    lvR.min = 0;
    lvR.max = LEVELS.length - 1;
    lvR.step = 1;
    lvR.dataset.setting = "gfxLevel";
    lvR.addEventListener("input", () => {
      settings.gfxLevel = LEVELS[+lvR.value];
      settings.quality = settings.gfxLevel;
      applySettings();
      gsync();
    });
    lvRow.append(lvTop, lvR);
    const fpsLim = el("div", "setting"), flSeg = el("div", "seg");
    const flBtns = [[0, T("fpsNoLimit")], [60, "60"], [30, "30"]].map(([v, label]) => {
      const b = el("button", "btn seg-btn", label);
      b.type = "button";
      b.dataset.act = "fps-" + v;
      b.addEventListener("click", () => {
        settings.fpsLimit = v;
        applySettings();
        flSync();
      });
      return b;
    });
    const flSync = () => flBtns.forEach((b) => {
      const on = b.dataset.act === "fps-" + settings.fpsLimit;
      b.classList.toggle("primary", on);
      b.setAttribute("aria-pressed", String(on));
    });
    flSeg.append(...flBtns);
    fpsLim.append(el("span", "top", "<span>" + T("fpsLimit") + "</span>"), flSeg);
    flSync();
    const gsub = el("small", "sub gfx-sub", "");
    const benchBtn = button(T("benchRedo"), "small-btn", "gfx-bench", async () => {
      const g2 = G();
      if (!g2?.runBenchmark || benchBtn.dataset.busy) return;
      benchBtn.dataset.busy = "1";
      benchBtn.setAttribute("aria-busy", "true");
      benchBtn.textContent = T("benchRunning");
      try {
        await g2.runBenchmark();
      } finally {
        delete benchBtn.dataset.busy;
        benchBtn.removeAttribute("aria-busy");
        benchBtn.textContent = T("benchRedo");
        settings.quality = "auto";
        applySettings();
        gsync();
      }
    });
    const benchRow = el("div", "bench-row");
    const benchTxt = el("small", "sub", "");
    benchRow.append(benchTxt, benchBtn);
    gfx.append(el("span", "top", "<span>" + T("graphics") + "</span>"), seg, lvRow, gsub, benchRow);
    const detail = (key, label, opts) => {
      const w = el("div", "setting gfx-detail");
      const sg = el("div", "seg mini");
      const bs = opts.map(([v, txt]) => {
        const b = el("button", "btn seg-btn", txt);
        b.type = "button";
        b.dataset.act = "gfx-" + key + "-" + v;
        b.dataset.v = String(v);
        b.addEventListener("click", () => {
          settings.gfxCustom = { ...effP(), [key]: v };
          settings.quality = "custom";
          applySettings();
          gsync();
        });
        return b;
      });
      sg.append(...bs);
      w.append(el("span", "top", "<span>" + label + "</span>"), sg);
      w.sync = (P) => bs.forEach((b) => {
        const on = b.dataset.v === String(P[key]);
        b.classList.toggle("primary", on);
        b.setAttribute("aria-pressed", String(on));
        b.disabled = key === "aa" && !P.fx;
      });
      return w;
    };
    const details = [
      detail("shadows", T("gfxShadows"), [[0, T("optOff")], [1, T("gfxMedium")], [2, T("gfxHigh")], [3, T("gfxUltra")]]),
      detail("aa", T("gfxAA"), [[0, T("optOff")], [2, "2\xD7"], [4, "4\xD7"], [8, "8\xD7"]]),
      detail("fx", T("gfxFx"), [[0, T("optLight")], [1, T("optFull")]]),
      detail("veg", T("gfxVeg"), [[0, T("optSimple")], [1, T("optFull")]])
    ];
    const SH = G()?.SHARP || [50, 75, 100, 150, 200];
    const sharpRow = el("label", "setting");
    const shOut = el("output", "", settings.sharpness + " %");
    const shTop = el("span", "top");
    shTop.append(el("span", "", T("sharpness")), shOut);
    const shR = el("input");
    shR.type = "range";
    shR.min = 0;
    shR.max = SH.length - 1;
    shR.step = 1;
    shR.dataset.setting = "sharpness";
    shR.value = Math.max(0, SH.indexOf(settings.sharpness));
    shR.addEventListener("input", () => {
      settings.sharpness = SH[+shR.value];
      shOut.textContent = settings.sharpness + " %";
      applySettings();
    });
    sharpRow.append(shTop, shR, el("small", "sub", T("sharpnessSub")));
    const mbRow = slider("motionBlur", T("motionBlur")), mbOut = mbRow.querySelector("output"), mbR = mbRow.querySelector("input");
    mbR.addEventListener("input", () => {
      if (!effP().mblur && +mbR.value > 0) {
        settings.gfxCustom = { ...effP(), mblur: true };
        settings.quality = "custom";
        applySettings();
      }
      gsync();
    });
    const gpuShort = (g2) => {
      const m = /^ANGLE \([^,]*,\s*(.*)\)$/.exec(g2 || "");
      let s2 = m ? m[1] : String(g2 || "?");
      s2 = s2.replace(/^ANGLE \w+ Renderer:\s*/i, "").replace(/,\s*(Unspecified Version|D3D\d+|OpenGL.*|Vulkan.*)$/i, "").replace(/\s*\(0x[0-9a-f]+\)/ig, "").replace(/\s*Direct3D.*$/i, "").replace(/\((R|TM)\)/g, "").replace(/\s+/g, " ").trim();
      return s2 || "?";
    };
    function gsync() {
      const q = G()?.getQuality?.(), P = effP();
      const auto = settings.quality === "auto", base = q?.preset && q.preset !== "custom" ? q.preset : null;
      gbtns.forEach((b) => {
        const on = b.dataset.mode === "auto" === auto;
        b.classList.toggle("primary", on);
        b.setAttribute("aria-pressed", String(on));
      });
      const lv = auto ? LEVELS.includes(base) ? base : settings.gfxLevel : LEVELS.includes(settings.quality) ? settings.quality : settings.gfxLevel;
      lvR.value = LEVELS.indexOf(lv);
      lvR.disabled = auto;
      lvRow.classList.toggle("off", auto);
      lvOut.textContent = settings.quality === "custom" ? T("gfxCustom") : lvName(lv);
      gsub.textContent = settings.quality === "auto" ? T("gfxSub_auto").replace("{p}", base ? T("gfx" + base[0].toUpperCase() + base.slice(1)) : "\u2013") : T("gfxSub_" + settings.quality);
      const bn = q?.bench;
      benchTxt.textContent = bn ? T("benchInfo").replace("{gpu}", gpuShort(bn.gpu)).replace("{p}", T("gfx" + bn.pick[0].toUpperCase() + bn.pick.slice(1))).replace("{ms}", bn.high != null ? String(bn.medium != null ? bn.medium : bn.high).replace(".", ",") : "\u2013") : T("benchNone");
      details.forEach((d) => d.sync(P));
      mbOut.textContent = P.mblur ? settings.motionBlur + "%" : T("mbOffPreset");
    }
    gsync();
    p.append(el("h3", "", T("settings")), slider("music", T("music")), slider("sfx", T("sfx")), flash, prog, fpsRow, fpsLim, curRow, gfx, sharpRow, ...details, mbRow);
    s.append(p, button(T("done"), "primary", "back", back));
    show("settings", s, back);
  }
  function confirmBox(text, yes, no, onYes, onNo) {
    const prev = current;
    const s = el("div", "screen modal");
    const p = el("div", "plank panel center");
    p.append(el("h3", "", text));
    const row = el("div", "row-btns");
    const close = () => {
      s.remove();
      current = prev;
      syncCursor();
      prev?.node.querySelector("button:not(:disabled)")?.focus();
    };
    row.append(
      button(no, "", "confirm-no", () => {
        close();
        onNo?.();
      }),
      button(yes, "blue", "confirm-yes", () => {
        s.remove();
        current = prev;
        syncCursor();
        onYes?.();
      })
    );
    p.append(row);
    s.append(p);
    s.dataset.screen = "confirm";
    root.appendChild(s);
    current = { name: "confirm", node: s, onEsc: () => {
      ui("back");
      close();
      onNo?.();
    } };
    syncCursor();
    row.firstChild.focus();
  }
  let hud = null, playing = false;
  async function startGame() {
    const g2 = game();
    if (!g2) return;
    if (!g2.ready) {
      const wait = el("div", "screen", '<div class="press">' + T("loadingTrack") + "</div>");
      show("loading", wait, null);
      await Promise.race([g2.whenReady, new Promise((r) => setTimeout(r, 15e3))]);
      if (!g2.ready) return mainMenu();
    }
    hideScreen();
    buildHud();
    applySettings(false);
    g2.start();
    playing = true;
    syncCursor();
    window.GameAudio?.setMood("play");
    window.GameAudio?.music("level0", true);
  }
  function stopGame() {
    const g2 = game();
    playing = false;
    syncCursor();
    hud?.root.classList.add("off");
    if (g2?.running) g2.stop();
    window.GameAudio?.music("title");
  }
  function pauseGame() {
    const g2 = game();
    if (!playing || !g2 || g2.paused || current) return;
    g2.pause();
    pauseScreen();
  }
  function resumeGame() {
    hideScreen();
    game()?.resume();
  }
  function restartGame() {
    hideScreen();
    startGame();
  }
  function pauseScreen() {
    const s = el("div", "screen dim");
    const m = el("div", "menu");
    m.append(
      button(T("resume"), "primary", "resume", resumeGame),
      button(T("restart"), "", "restart", () => confirmBox(T("restartQ"), T("restartYes"), T("cancel"), restartGame)),
      button(T("settings"), "", "settings", () => settingsScreen(pauseScreen)),
      fsMenuBtn(),
      button(T("toMenu"), "", "to-menu", () => confirmBox(T("toMenuQ"), T("toMenuYes"), T("cancel"), mainMenu))
    );
    s.append(el("h2", "heading", T("pause")), m);
    show("pause", s, resumeGame);
  }
  function buildHud() {
    if (hud) {
      hud.root.classList.remove("off");
      resetHud();
      return;
    }
    const r = el("div");
    r.id = "hud";
    const prog = el("div", "plank hud-progress", '<div class="row"><small>' + T("toGoal") + '</small><span class="meters"></span></div><div class="trackrow"><div class="track"><i></i><u class="spark"></u><b class="ball"><span class="acc" data-slot="hat"></span></b></div><div class="goalflag" title="' + T("flagTitle") + '"><span class="pole"></span><span class="flag"></span></div></div>');
    const track = prog.querySelector(".track");
    const msX = game()?.checkpointXs || [];
    const milestones = msX.map((x) => {
      const m = el("s", "ms");
      m.title = T("checkpointTitle");
      m.style.left = x / (game()?.finishX || 165) * 100 + "%";
      m.dataset.x = x;
      track.append(m);
      return m;
    });
    const btns = el("div", "hud-buttons");
    const pauseBtn = el("button", "icon-btn", '<svg viewBox="0 0 24 24" shape-rendering="geometricPrecision"><rect x="6.2" y="4.5" width="3.8" height="15" rx="1.3"/><rect x="14" y="4.5" width="3.8" height="15" rx="1.3"/></svg>');
    pauseBtn.type = "button";
    pauseBtn.title = T("pauseTitle");
    pauseBtn.setAttribute("aria-label", T("pauseAria"));
    pauseBtn.dataset.act = "pause";
    pauseBtn.addEventListener("click", pauseGame);
    btns.append(pauseBtn);
    const top = el("div", "hud-top");
    const tip = el("div", "plank tip", '<span class="keys"></span><span class="txt"></span>');
    const toast = el("div", "toast");
    top.append(tip, toast);
    const broken = el("div", "plank hud-broken", "<small>" + T("broken") + '</small><span class="n"></span>');
    r.append(prog, btns, top, broken);
    root.prepend(r);
    if (window.ResizeObserver) new ResizeObserver(() => {
      const h = prog.offsetHeight;
      if (h) r.style.setProperty("--prog-b", h + "px");
    }).observe(prog);
    hud = {
      root: r,
      meters: prog.querySelector(".meters"),
      fill: prog.querySelector(".track i"),
      ball: prog.querySelector(".track .ball"),
      spark: prog.querySelector(".spark"),
      milestones,
      tip,
      keys: tip.querySelector(".keys"),
      txt: tip.querySelector(".txt"),
      toast,
      broken,
      brokenN: broken.querySelector(".n"),
      last: {},
      toastTimer: 0
    };
    resetHud();
  }
  const KEYGROUP = { D: "fwd", "\u2192": "fwd", W: "fwd", "\u2191": "fwd", S: "down", "\u2193": "down", A: "back", "\u2190": "back", Leertaste: "jump", Shift: "shift" };
  const CODEGROUP = {
    KeyD: "fwd",
    ArrowRight: "fwd",
    KeyW: "fwd",
    ArrowUp: "fwd",
    KeyS: "down",
    ArrowDown: "down",
    KeyA: "back",
    ArrowLeft: "back",
    Space: "jump",
    ShiftLeft: "shift",
    ShiftRight: "shift"
  };
  const heldCodes = /* @__PURE__ */ new Set();
  function paintKeys() {
    if (!hud) return;
    const on = new Set([...heldCodes].map((c) => CODEGROUP[c]));
    for (const k of hud.keys.querySelectorAll(".key")) k.classList.toggle("down", on.has(k.dataset.grp));
  }
  window.addEventListener("keydown", (e) => {
    if (e.code in CODEGROUP && !heldCodes.has(e.code)) {
      heldCodes.add(e.code);
      paintKeys();
    }
  }, { capture: true, passive: true });
  window.addEventListener("keyup", (e) => {
    if (heldCodes.delete(e.code)) paintKeys();
  }, { capture: true, passive: true });
  window.addEventListener("blur", () => {
    heldCodes.clear();
    paintKeys();
  });
  function resetHud() {
    hud.last = {};
    hud.tip.classList.remove("on");
    hud.toast.classList.remove("on");
    hud.broken.classList.remove("on");
  }
  function onFrame(f) {
    if (!hud || !playing) return;
    const L = hud.last;
    const m = Math.min(Math.floor(f.x), f.finishX);
    if (L.m !== m) {
      L.m = m;
      hud.meters.textContent = m + " / " + f.finishX + " " + T("m");
      const pct = Math.max(0, Math.min(1, f.x / f.finishX)) * 100;
      hud.fill.style.width = pct + "%";
      hud.ball.style.left = pct + "%";
      hud.spark.style.left = pct + "%";
      for (const ms of hud.milestones) ms.classList.toggle("lit", f.x >= +ms.dataset.x);
    }
    const nb = f.broken | 0;
    if (L.nb !== nb) {
      L.nb = nb;
      hud.brokenN.textContent = nb + " / " + (f.brokenTotal | 0);
      hud.broken.classList.toggle("on", nb > 0);
      if (nb > 0) {
        hud.broken.classList.remove("bump");
        void hud.broken.offsetWidth;
        hud.broken.classList.add("bump");
      }
    }
    const tipKeys = f.charging ? ["Shift"] : f.tipKeys, tipText = f.charging ? T("tipRelease") : f.tipText;
    const tipKey = f.finished ? "" : tipKeys.join("|") + "#" + tipText;
    if (L.tip !== tipKey) {
      L.tip = tipKey;
      if (!f.finished) {
        const key = (k) => {
          const n = el("kbd", "key");
          n.append(el("span", "cap", k));
          n.dataset.grp = KEYGROUP[k] || "";
          return n;
        };
        hud.keys.replaceChildren(...tipKeys.flatMap((k, i) => i ? [el("em", "", T("or")), key(k)] : [key(k)]));
        hud.keys.style.display = tipKeys.length ? "" : "none";
        hud.txt.textContent = tipText;
        paintKeys();
      }
      hud.tip.classList.toggle("on", !f.finished);
    }
    if (L.hint !== f.hint) {
      L.hint = f.hint;
      clearTimeout(hud.toastTimer);
      if (f.hint && !f.finished) {
        hud.toast.textContent = f.hint;
        hud.toast.classList.add("on");
        hud.toastTimer = setTimeout(() => hud.toast.classList.remove("on"), 2600);
      } else hud.toast.classList.remove("on");
    }
  }
  const finishHooks = [];
  function showFinishPlate() {
    if (!playing || current && current.name !== "pause") return;
    try {
      localStorage.setItem("mp_level0_done", "1");
    } catch {
    }
    hud?.tip.classList.remove("on");
    const s = el("div", "screen finish");
    const p = el("div", "plank panel center");
    p.append(el("div", "finish-star", "\u2605"), el("h3", "", T("thanks")), el("p", "finish-more", T("more")));
    const row = el("div", "row-btns");
    row.append(button(T("again"), "primary", "again", restartGame), button(T("quit"), "", "quit", () => {
      stopGame();
      mainMenu();
    }));
    p.append(row);
    s.append(p);
    show("finish", s, null, '[data-act="again"]');
    releaseCursorForDialog();
  }
  function onFinish() {
    releaseCursorForDialog();
    for (const fn of finishHooks) {
      try {
        fn();
      } catch (e) {
        console.warn(e);
      }
    }
    if (!window.MPUI.holdFinishPlate) setTimeout(showFinishPlate, 700);
  }
  document.addEventListener("keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === "Escape") {
      event.preventDefault();
      if (current?.onEsc) {
        if (current.name !== "confirm") ui("back");
        current.onEsc();
      } else if (!current) pauseGame();
    } else if (event.code === "KeyP" && !event.repeat) {
      if (current?.name === "pause") resumeGame();
      else if (!current) pauseGame();
    }
  }, true);
  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement && Date.now() - (window.__fsToggleAt || 0) > 800) pauseGame();
  });
  window.addEventListener("blur", () => pauseGame());
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pauseGame();
  });
  window.MPUI = {
    settings,
    onFinish: (fn) => finishHooks.push(fn),
    showFinishPlate,
    holdFinishPlate: false,
    pause: pauseGame,
    get playing() {
      return playing;
    }
  };
  const statusEl = document.querySelector("#status");
  const line = el("div", "loadline");
  function syncLoad() {
    const t = statusEl.textContent;
    line.textContent = /bereit/.test(t) ? "" : t;
  }
  new MutationObserver(syncLoad).observe(statusEl, { childList: true, characterData: true, subtree: true });
  const g = game();
  if (g) {
    g.onFrame = onFrame;
    g.onFinish = onFinish;
  }
  titleScreen();
  root.appendChild(line);
  syncLoad();
})();
