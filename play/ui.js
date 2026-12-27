"use strict";
(() => {
  const root = document.querySelector("#ui");
  const stage = document.querySelector("#stage");
  const canvas = stage.querySelector("canvas");
  const game = () => window.ClassicGame;
  const KEY = "mp_settings_v1";
  const settings = Object.assign({ music: 70, sfx: 80, reduceFlash: false, showProgress: false, quality: "auto", gfxCustom: null, sharpness: 100, showFps: false, fpsLimit: 60, gfxLevel: "high", motionBlur: 40, cursorColor: "sapphire", touchMode: "float", touchSize: 100, touchAlpha: 80, touchLeft: false, touchVib: true, touchStyle: "A" }, (() => {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || {};
    } catch {
      return {};
    }
  })());
  delete settings.mouseLock;
  delete settings.mouseLockV2;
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
  fpsBox.addEventListener("click", (e) => {
    if (e.target.closest(".fps-rec")) return;
    fpsBox.classList.toggle("full");
  });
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
    const blob = new Blob([JSON.stringify({ diag: window.MPDiag && window.MPDiag.dump(), trend: window.MPDiag && window.MPDiag.trend, texReport: window.MPDiag && window.MPDiag.texReport, mem: window.MPDiag && window.MPDiag.mem ? window.MPDiag.mem(true) : null, runs: perfLog.runs(), currentFrames: runSaved && lastRunFrames ? lastRunFrames : perfLog().frames }, null, 1)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "perf_" + (/* @__PURE__ */ new Date()).toISOString().replace(/[:.]/g, "-").slice(0, 19) + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4e3);
  };
  perfLog.downloadManual = (L) => {
    const blob = new Blob([JSON.stringify({ kind: "manual", meta: L.meta, diag: window.MPDiag && window.MPDiag.dump(), trend: window.MPDiag && window.MPDiag.trend, texReport: window.MPDiag && window.MPDiag.texReport, mem: window.MPDiag && window.MPDiag.mem ? window.MPDiag.mem(true) : null, runs: perfLog.runs(), currentFrames: L.frames }, null, 1)], { type: "application/json" });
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
    fpsTxt.innerHTML = "<b>" + (1e3 / avg).toFixed(0) + " FPS</b> \xB7 " + avg.toFixed(1) + ' ms<span class="fps-more"><br>' + // 13.12: .fps-more — на касании прячется до тапа (ui.css)
    T("fpsLow1") + " " + fmt(f1) + "<br>" + T("fpsLow01") + " " + fmt(f01) + (qs ? "<br><small>" + (qs.setting === "auto" ? "AUTO \xB7 " : "") + String(qs.preset || qs.quality).toUpperCase() + (qs.sharpness && qs.sharpness !== 100 ? " \xB7 " + qs.sharpness + " %" : "") + (qs.setting === "auto" ? " \xB7 " + T("fpsScale") + " " + qs.pct + " %" : "") + "</small>" : "") + (deg ? '<br><small class="deg">' + T("fpsDegraded") + "</small>" : "") + (window.MPDiag && window.MPDiag.memLast ? "<br><small>\u2248 " + Math.round(window.MPDiag.memLast.gpuMB) + " MB Grafik</small>" : "") + "</span>";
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
  const MPScroll = (() => {
    const ROWS = "button,label,input,output,select,textarea,h1,h2,h3,h4,h5,p,svg,img,canvas,.setting,.check,.fold,.bench-row,.bench-info,.gfx-status,.note,.logo,.heading,.press,[data-row]";
    const SKIP = ".keyhint,.sbar,.plank-mark,.sfade,[aria-hidden=true].sr-only";
    const own = (e) => {
      for (const n of e.childNodes) if (n.nodeType === 3 && n.nodeValue.trim()) return true;
      return false;
    };
    const rowsOf = (sc) => {
      const out = [], walk = (e) => {
        for (const c of e.children) {
          if (c.matches(SKIP) || c.hidden) continue;
          if ((c.matches(ROWS) || own(c)) && !(c.tagName !== "BUTTON" && c.firstElementChild && c.offsetHeight > sc.clientHeight * 0.4 && c.querySelector(ROWS))) out.push(c);
          else walk(c);
        }
      };
      walk(sc);
      return out;
    };
    const band = (sc) => Math.max(10, Math.min(28, (parseFloat(getComputedStyle(sc).fontSize) || 16) * 1.1));
    const smooth = (x) => {
      x = Math.max(0, Math.min(1, x));
      return x * x * (3 - 2 * x);
    };
    const state = /* @__PURE__ */ new WeakMap();
    function update(sc) {
      const st = state.get(sc);
      if (!st) return;
      const over = sc.scrollHeight > sc.clientHeight + 1;
      const rect = sc.getBoundingClientRect(), top = rect.top + sc.clientTop, bot = top + sc.clientHeight, max = sc.scrollHeight - sc.clientHeight;
      const F = band(sc), Ft = F * Math.min(1, sc.scrollTop / F), Fb = F * Math.min(1, Math.max(0, max - sc.scrollTop) / F);
      const rows = rowsOf(sc), meas = rows.map((r) => r.getBoundingClientRect());
      const now = new Set(rows);
      for (const r of st.styled) if (!now.has(r)) {
        r.style.opacity = "";
        st.styled.delete(r);
      }
      rows.forEach((r, i) => {
        const b = meas[i];
        let o = 1;
        if (over && b.height > 0) {
          const dt = b.top - top, db = bot - b.bottom;
          o = Math.min(Ft > 0 ? smooth(dt / Ft) : 1, Fb > 0 ? smooth(db / Fb) : 1);
        }
        const v = o >= 0.995 ? "" : o.toFixed(3);
        if (r.style.opacity !== v) r.style.opacity = v;
        if (v) st.styled.add(r);
        else st.styled.delete(r);
      });
      if (st.band !== F) {
        st.band = F;
        sc.style.setProperty("--mp-band", F + "px");
      }
      if (st.over !== over) {
        st.over = over;
        sc.classList.toggle("mp-scrolls", over);
      }
      if (st.bar) {
        const bar = st.bar;
        bar.classList.toggle("on", over);
        if (over) {
          const d = bar.firstChild, room = bar.clientHeight - d.offsetHeight;
          d.style.top = Math.round(room * Math.min(1, Math.max(0, sc.scrollTop / Math.max(1, max)))) + "px";
        }
      }
    }
    function attach(sc, opts = {}) {
      if (state.has(sc)) return state.get(sc);
      const st = { bar: null, styled: /* @__PURE__ */ new Set() };
      state.set(sc, st);
      sc.classList.add("mp-scroll");
      if (opts.bar !== false) {
        const bar = el("div", "sbar mp-sbar");
        bar.append(el("i"));
        sc.append(bar);
        st.bar = bar;
      }
      if (sc.classList.contains("screen")) {
        const items = [...sc.children].filter((c) => !c.matches(SKIP));
        items[0]?.classList.add("mp-first");
        items[items.length - 1]?.classList.add("mp-last");
      }
      const run = () => {
        if (sc.isConnected) update(sc);
      };
      sc.addEventListener("scroll", run, { passive: true });
      sc.addEventListener("focusin", (e) => {
        if (e.target.matches?.(":focus-visible")) reveal(e.target);
      });
      const ro = new ResizeObserver(run);
      ro.observe(sc);
      const mo = new MutationObserver(run);
      mo.observe(sc, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "class"] });
      st.stop = () => {
        ro.disconnect();
        mo.disconnect();
      };
      update(sc);
      return st;
    }
    function reveal(e) {
      let sc = e.parentElement;
      while (sc && !state.has(sc)) sc = sc.parentElement;
      if (!sc || sc.scrollHeight <= sc.clientHeight + 1) return;
      const rect = sc.getBoundingClientRect(), top = rect.top + sc.clientTop, bot = top + sc.clientHeight, F = band(sc) + 2;
      const row = rowsOf(sc).find((r) => r.contains(e)), rb = row && row.getBoundingClientRect(), b = rb && rb.height + 2 * F <= sc.clientHeight ? rb : e.getBoundingClientRect();
      const max = sc.scrollHeight - sc.clientHeight;
      let d = 0;
      if (b.top < top + F) d = b.top - top - F;
      else if (b.bottom > bot - F) d = b.bottom - bot + F;
      if (d) sc.scrollTop = Math.max(0, Math.min(max, sc.scrollTop + d));
      update(sc);
    }
    const autoAttach = (n) => {
      if (n.nodeType === 1 && n.classList.contains("screen") && /auto|scroll/.test(getComputedStyle(n).overflowY)) attach(n);
    };
    new MutationObserver((ms) => {
      for (const m of ms) m.addedNodes.forEach(autoAttach);
    }).observe(root, { childList: true });
    return { attach, update, reveal, rowsOf };
  })();
  let current = null;
  let overlayFrom = null;
  function show(name, node, onEsc, focusSel) {
    document.body.classList.add("ui-up");
    hideScreen(true);
    node.dataset.screen = name;
    addKeyHint(node, name, !!onEsc);
    root.appendChild(node);
    current = { name, node, onEsc, at: performance.now() };
    const f = focusSel && node.querySelector(focusSel) || node.querySelector("button:not(:disabled), input");
    f?.focus({ preventScroll: true });
    syncCursor();
    return node;
  }
  function addKeyHint(node, name, esc) {
    if (name === "title" || name === "loading") return;
    const k = (t) => "<kbd>" + t + "</kbd>";
    const h = el("div", "keyhint", "<span>" + k("\u2191") + k("\u2193") + " " + T("hintNav") + "</span>" + (name === "settings" ? "<span>" + k("\u2190") + k("\u2192") + " " + T("hintAdjust") + "</span>" : "") + "<span>" + k(T("keySpace")) + " / " + k("Enter") + " " + T("hintOk") + "</span>" + (esc ? "<span>" + k("Esc") + " " + T("back") + "</span>" : ""));
    h.setAttribute("aria-hidden", "true");
    node.append(h);
  }
  function hideScreen(quiet) {
    if (current) {
      current.node.remove();
      current = null;
    }
    if (!quiet) syncCursor();
  }
  function syncCursor() {
    const was = document.body.classList.contains("no-cursor");
    document.body.classList.toggle("no-cursor", playing && !current);
    if (was && !document.body.classList.contains("no-cursor")) kickCursor();
    syncLock();
    window.dispatchEvent(new Event("mp-playstate"));
  }
  function kickCursor() {
    const kick = () => {
      document.body.style.cursor = "default";
      requestAnimationFrame(() => requestAnimationFrame(() => {
        document.body.style.cursor = "";
      }));
    };
    kick();
    setTimeout(kick, 150);
    setTimeout(kick, 500);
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
  const focusables = () => [...current.node.querySelectorAll("button:not(:disabled), input:not(:disabled)")].filter((e) => e.offsetParent !== null);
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
      MPScroll.reveal(next);
      ui("nav");
    } else if ((event.code === "Space" || event.code === "Enter" || event.code === "NumpadEnter") && t && i >= 0) {
      if (current.name === "finish" && performance.now() - (current.at || 0) < 1200) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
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
      el("div", "press", T(window.MPDevice?.touch ? "pressTap" : "pressAny"))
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
  const fsSupported = () => !!(document.fullscreenEnabled && document.querySelector("#stage")?.requestFullscreen);
  function fsMenuBtn() {
    if (!fsSupported()) return null;
    const on = !!document.fullscreenElement;
    const b = button(T(on ? "fullscreenOff" : "fullscreen"), "", "fullscreen");
    b.id = "fullscreen";
    b.setAttribute("aria-pressed", String(on));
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
      ...[fsMenuBtn()].filter(Boolean)
    );
    s.append(el("h2", "heading", "Mission Praktikum"), el("div", "ribbon rauten"), m);
    const D = window.MPDevice;
    if (D?.ios && !D.standalone && !fsSupported()) s.append(el("p", "a2hs", T("a2hs")));
    window.MPNachalo?.zagruzit();
    show("menu", s, null);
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
  let fineOpen = false, ctlOpen = false;
  function settingsScreen(back) {
    const s = el("div", back === mainMenu ? "screen" : "screen dim");
    const p = el("div", "plank panel");
    let syncRanges = () => {
    }, doFit = null;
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
    const check = (id, label, sub) => {
      const w = el("label", "check", '<input type="checkbox" data-setting="' + id + '"><span>' + T(label) + "<small>" + T(sub) + "</small></span>");
      w.title = T(sub);
      const c = w.querySelector("input");
      c.checked = !!settings[id];
      c.addEventListener("change", () => {
        settings[id] = c.checked;
        applySettings();
      });
      return w;
    };
    const fold = (key, label, open, onToggle, kids) => {
      const head = el("button", "fold", "<span>" + label + '</span><i aria-hidden="true"></i>');
      head.type = "button";
      head.dataset.act = "fold-" + key;
      const body = el("div", "fold-body");
      body.append(...kids);
      body.hidden = !open;
      head.setAttribute("aria-expanded", String(open));
      head.addEventListener("click", () => {
        const o = body.hidden;
        body.hidden = !o;
        head.setAttribute("aria-expanded", String(o));
        onToggle(o);
        doFit?.(true);
        if (o) MPScroll.reveal(head);
      });
      const w = el("div", "fold-wrap fold-" + key);
      w.append(head, body);
      return w;
    };
    const curRow = el("div", "setting");
    const cbtns = (window.MPCursor?.COLORS || ["sapphire", "amber", "emerald", "ruby"]).map((c) => {
      const b = el("button", "btn swatch", "");
      b.type = "button";
      b.dataset.act = "cursor-" + c;
      b.dataset.color = c;
      b.setAttribute("aria-label", T("cur_" + c));
      b.style.setProperty("--sw", "url(assets/cursor/" + c + "_hover@2x.png)");
      b.append(el("i", "drop"));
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
    const gsub = el("small", "gfx-status gfx-sub", "");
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
    benchRow.append(gsub, benchBtn);
    const benchTxt = el("small", "sub bench-info", "");
    gfx.append(el("span", "top", "<span>" + T("graphics") + "</span>"), seg, lvRow, benchRow, benchTxt);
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
      gsync();
    });
    const shSub = el("small", "sub", T("sharpnessSub"));
    sharpRow.append(shTop, shR, shSub);
    const mbRow = slider("motionBlur", T("motionBlur")), mbOut = mbRow.querySelector("output"), mbR = mbRow.querySelector("input");
    mbR.addEventListener("input", () => {
      if (!effP().mblur && +mbR.value > 0) {
        settings.gfxCustom = { ...effP(), mblur: true };
        settings.quality = "custom";
        applySettings();
      }
      gsync();
    });
    const fine = fold("fine", T("gfxFine"), fineOpen, (o) => {
      fineOpen = o;
    }, [sharpRow, mbRow, ...details]);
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
      lvRow.hidden = auto;
      fine.hidden = auto;
      benchBtn.hidden = !auto;
      const real = q?.pct, autoSh = auto && real;
      const pName = base ? T("gfx" + base[0].toUpperCase() + base.slice(1)) : "\u2013";
      gsub.textContent = auto ? T("gfxStatusAuto").replace("{p}", pName) + (real ? T("gfxStatusSharp").replace("{n}", real) : "") : T("gfxSub_" + settings.quality);
      gsub.classList.toggle("sub", !auto);
      const bn = q?.bench;
      benchTxt.textContent = bn ? T("benchInfo").replace("{gpu}", gpuShort(bn.gpu)).replace("{p}", T("gfx" + bn.pick[0].toUpperCase() + bn.pick.slice(1))).replace("{ms}", bn.high != null ? String(bn.medium != null ? bn.medium : bn.high).replace(".", ",") : "\u2013") : T("benchNone");
      benchTxt.hidden = !auto;
      gsub.title = auto ? T("gfxSub_auto").replace("{p}", pName) + " " + benchTxt.textContent : "";
      shR.disabled = !!autoSh;
      sharpRow.classList.toggle("off", !!autoSh);
      shOut.textContent = autoSh ? real + " % \xB7 Auto" : settings.sharpness + " %";
      if (autoSh) shR.value = SH.reduce((bi, v, i) => Math.abs(v - real) < Math.abs(SH[bi] - real) ? i : bi, 0);
      shSub.textContent = autoSh ? T("sharpnessAuto") : T("sharpnessSub") + (real ? " " + T("resNow").replace("{n}", real).replace("{auto}", "") : "");
      details.forEach((d) => d.sync(P));
      mbOut.textContent = P.mblur ? settings.motionBlur + "%" : T("mbOffPreset");
      syncRanges();
      doFit?.(false);
    }
    gsync();
    let ctlFold = null;
    if (window.MPDevice?.touch) {
      const tm = el("div", "setting");
      tm.append(el("span", "top", "<span>" + T("ctlMode") + "</span>"));
      const tseg = el("div", "seg");
      const tbtns = [["float", "ctlFloat"], ["fixed", "ctlFixed"], ["arrows", "ctlArrows"]].map(([v, k]) => {
        const b = el("button", "btn seg-btn", T(k));
        b.type = "button";
        b.dataset.act = "ctl-" + v;
        b.addEventListener("click", () => {
          settings.touchMode = v;
          applySettings();
          tsync();
        });
        return b;
      });
      const tsync = () => tbtns.forEach((b) => {
        const on = b.dataset.act === "ctl-" + settings.touchMode;
        b.classList.toggle("on", on);
        b.setAttribute("aria-pressed", String(on));
      });
      tsync();
      tseg.append(...tbtns);
      tm.append(tseg);
      const ts = el("div", "setting");
      ts.append(el("span", "top", "<span>" + T("ctlStyle") + "</span>"));
      const sseg = el("div", "seg");
      const sbtns = [["A", "ctlStyleA"], ["B", "ctlStyleB"], ["C", "ctlStyleC"]].map(([v, k]) => {
        const b = el("button", "btn seg-btn", T(k));
        b.type = "button";
        b.dataset.act = "ctlstyle-" + v;
        b.addEventListener("click", () => {
          settings.touchStyle = v;
          applySettings();
          ssync();
        });
        return b;
      });
      const ssync = () => sbtns.forEach((b) => {
        const on = b.dataset.act === "ctlstyle-" + settings.touchStyle;
        b.classList.toggle("on", on);
        b.setAttribute("aria-pressed", String(on));
      });
      ssync();
      sseg.append(...sbtns);
      ts.append(sseg);
      const rng = (id, label, min, max) => {
        const w = el("label", "setting");
        const out = el("output", "", settings[id] + "%");
        const top = el("span", "top");
        top.append(el("span", "", label), out);
        const r = el("input");
        r.type = "range";
        r.min = min;
        r.max = max;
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
      ctlFold = fold("ctl", T("controls"), ctlOpen, (o) => {
        ctlOpen = o;
      }, [tm, ts, rng("touchSize", T("ctlSize"), 60, 140), rng("touchAlpha", T("ctlAlpha"), 30, 100), check("touchLeft", "ctlLeft", "ctlLeftSub"), ...navigator.vibrate ? [check("touchVib", "ctlVib", "ctlVibSub")] : []]);
    }
    const grp = (cls, ...kids) => {
      const g2 = el("div", "sgroup " + cls);
      g2.append(...kids);
      return g2;
    };
    const gSound = grp("g-sound", slider("music", T("music")), slider("sfx", T("sfx")));
    const gGfx = grp("g-gfx", gfx, fpsLim, fine);
    const gCursor = grp("g-cursor", curRow);
    const gShow = grp("g-show", check("reduceFlash", "reduceFlash", "reduceFlashSub"), check("showProgress", "progress", "progressSub"), check("showFps", "showFps", "showFpsSub"));
    const gCtl = ctlFold ? grp("g-ctl", ctlFold) : null;
    const pc = el("div", "pcols");
    const colL = el("div", "pcol pcol-l"), colR = el("div", "pcol pcol-r"), full = el("div", "pfull");
    pc.append(colL, colR, full);
    let arranged = "";
    const arrange = (cols, showRight) => {
      const k = cols + "|" + (cols === 2 && !!showRight);
      if (arranged === k) return;
      const had = document.activeElement;
      if (cols === 2) {
        colL.append(...[gSound, gCursor, showRight ? null : gShow, gCtl].filter(Boolean));
        colR.append(...[gGfx, showRight ? gShow : null].filter(Boolean));
        full.append(fine);
      } else {
        gGfx.append(fine);
        colL.append(...[gSound, gGfx, gCursor, gShow, gCtl].filter(Boolean));
      }
      p.classList.toggle("cols2", cols === 2);
      arranged = k;
      if (had && had !== document.activeElement && p.contains(had)) had.focus({ preventScroll: true });
    };
    arrange(1);
    p.append(el("h3", "", T("settings")), pc);
    const rangeFill = (r) => r.style.setProperty("--f", ((+r.value - +r.min) / Math.max(1e-9, +r.max - +r.min)).toFixed(4));
    syncRanges = () => p.querySelectorAll("input[type=range]").forEach(rangeFill);
    p.addEventListener("input", (e) => {
      if (e.target.type === "range") rangeFill(e.target);
    });
    syncRanges();
    const doneBtn = button(T("done"), "primary", "back", back);
    const sbar = el("div", "sbar");
    sbar.append(el("i"));
    const topMark = el("div", "plank-mark");
    s.append(p, doneBtn, sbar, topMark);
    MPScroll.attach(p, { bar: false });
    show("settings", s, back);
    let fitBusy = false, fitKey = "";
    const vis = (e) => e.offsetParent !== null;
    const rowsOf = () => [...p.querySelectorAll(".setting, .check, .fold, .bench-row, .bench-info")].filter(vis).filter((e) => !e.querySelector(".setting, .check, .fold"));
    const keyOf = () => {
      const hint = s.querySelector(".keyhint");
      return s.clientWidth + "x" + s.clientHeight + "|" + (hint && getComputedStyle(hint).display !== "none") + "|" + p.textContent.length + "|" + rowsOf().length;
    };
    const fit = (force) => {
      if (!s.isConnected || fitBusy) return;
      const key = keyOf();
      if (!force && key === fitKey) return;
      fitBusy = true;
      try {
        s.style.fontSize = "";
        const baseF = parseFloat(getComputedStyle(s).fontSize) || 16, MINF = Math.min(baseF, 10.5);
        const hint = s.querySelector(".keyhint"), hv = hint && getComputedStyle(hint).display !== "none";
        const padT = 24;
        let padB = 16;
        const setPad = () => {
          padB = hv ? Math.max(16, s.clientHeight - hint.offsetTop + 6) : 16;
          s.style.paddingTop = padT + "px";
          s.style.paddingBottom = padB + "px";
        };
        p.style.flex = "none";
        const set = (cols, roomy, f) => {
          arrange(cols, false);
          p.style.setProperty("--cols", cols);
          p.style.maxHeight = "none";
          s.style.fontSize = f + "px";
          p.classList.toggle("lean", !roomy);
          p.classList.toggle("compact", f < 12.5);
          p.classList.remove("scrolls");
          setPad();
          if (cols === 2) {
            const h0 = p.offsetHeight;
            arrange(2, true);
            if (p.offsetHeight >= h0 - 1) arrange(2, false);
          }
        };
        const avail = () => s.clientHeight - padT - padB - doneBtn.offsetHeight - parseFloat(getComputedStyle(s).rowGap || 8) - 8;
        const test = (cols, roomy, f) => {
          set(cols, roomy, f);
          const need = p.offsetHeight, av2 = avail();
          const colOk = cols === 1 || Math.min(colL.offsetWidth, colR.offsetWidth) >= 15 * f;
          const clip = [...p.querySelectorAll(".btn, .fold")].filter(vis).some((b) => b.scrollWidth > b.clientWidth + 1);
          return { ok: need <= av2 - 1 && colOk && !clip, need, av: av2 };
        };
        let best = null;
        for (const [cols, roomy] of [[2, true], [1, true], [2, false], [1, false]]) if (test(cols, roomy, baseF).ok) {
          best = { cols, roomy, f: baseF };
          break;
        }
        if (!best) for (const cols of [2, 1]) {
          if (!test(cols, false, MINF).ok) continue;
          let lo = MINF, hi = baseF;
          for (let k = 0; k < 7; k++) {
            const mid = (lo + hi) / 2;
            if (test(cols, false, mid).ok) lo = mid;
            else hi = mid;
          }
          if (!best || lo > best.f * 1.04) best = { cols, roomy: false, f: lo };
        }
        const scroll = !best;
        if (scroll) best = { cols: 1, roomy: false, f: Math.max(MINF, Math.min(baseF, 13)) };
        set(best.cols, best.roomy, best.f);
        p.style.maxHeight = "";
        const av = Math.max(80, avail() + 2);
        if (scroll && p.offsetHeight > av) {
          p.classList.add("scrolls");
          const cs = getComputedStyle(p), bb = parseFloat(cs.borderBottomWidth) || 0, bt = parseFloat(cs.borderTopWidth) || 0;
          const rel = (e) => {
            let y = 0, n = e;
            while (n && n !== p) {
              y += n.offsetTop;
              n = n.offsetParent;
            }
            return y;
          };
          const rows = rowsOf().map((e) => {
            const t = rel(e);
            return [t, t + e.offsetHeight];
          });
          let cut = 0;
          for (const [, b] of rows) {
            const y = b + 3;
            if (bt + y + bb <= av && y > cut && !rows.some(([t2, b2]) => t2 < y && y < b2)) cut = y;
          }
          p.style.maxHeight = Math.max(80, cut ? bt + cut + bb : av) + "px";
        } else p.style.maxHeight = av + "px";
        p.classList.toggle("scrolls", p.scrollHeight > p.clientHeight + 1);
        upd();
        fitKey = keyOf();
      } finally {
        fitBusy = false;
      }
    };
    doFit = fit;
    const upd = () => {
      topMark.style.left = p.offsetLeft + "px";
      topMark.style.top = p.offsetTop + 1.5 + "px";
      topMark.style.width = p.offsetWidth + "px";
      const on = p.scrollHeight > p.clientHeight + 1;
      sbar.classList.toggle("on", on);
      const cs = getComputedStyle(p), bt = parseFloat(cs.borderTopWidth) || 0, bb = parseFloat(cs.borderBottomWidth) || 0;
      MPScroll.update(p);
      if (!on) return;
      sbar.style.left = p.offsetLeft + p.offsetWidth - sbar.offsetWidth - 6 + "px";
      sbar.style.top = p.offsetTop + 16 + "px";
      sbar.style.height = Math.max(20, p.offsetHeight - 32) + "px";
      const d = sbar.firstChild, room = sbar.clientHeight - d.offsetHeight, r = p.scrollTop / Math.max(1, p.scrollHeight - p.clientHeight);
      d.style.top = Math.round(room * Math.min(1, Math.max(0, r))) + "px";
    };
    p.addEventListener("scroll", upd, { passive: true });
    let fitRaf = 0;
    const refit = () => {
      cancelAnimationFrame(fitRaf);
      fitRaf = requestAnimationFrame(() => fit(true));
    };
    const ro = new ResizeObserver(() => {
      if (!s.isConnected) {
        ro.disconnect();
        return;
      }
      fit(false);
      upd();
    });
    ro.observe(s);
    ro.observe(p);
    const mo = new MutationObserver(() => {
      if (!s.isConnected) {
        mo.disconnect();
        return;
      }
      fit(false);
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    refitSettings = refit;
    fit(true);
    document.fonts?.ready?.then(() => {
      if (s.isConnected) {
        fit(true);
        upd();
      }
    });
  }
  let refitSettings = () => {
  };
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
    addKeyHint(s, "confirm", true);
    s.dataset.screen = "confirm";
    root.appendChild(s);
    current = { name: "confirm", node: s, at: performance.now(), onEsc: () => {
      ui("back");
      close();
      onNo?.();
    } };
    syncCursor();
    row.firstChild.focus();
  }
  let hud = null, playing = false;
  async function startGame(levelId) {
    const izMenu = typeof levelId !== "string", NA = window.MPNachalo;
    NA?.stop();
    if (typeof levelId !== "string") levelId = "L0";
    const g2 = game();
    if (!g2) return;
    if (!g2.ready) {
      const wait = el("div", "screen", '<div class="press">' + T("loadingTrack") + "</div>");
      show("loading", wait, null);
      await Promise.race([g2.whenReady, new Promise((r) => setTimeout(r, 15e3))]);
      if (!g2.ready) return mainMenu();
    }
    hideScreen();
    let ubrat = null;
    if (izMenu && NA) {
      window.GameAudio?.stopMusic?.(0.6);
      ubrat = await NA.kino(Math.max(settings.music, settings.sfx) / 100, T("skipFilm"));
    }
    buildHud();
    applySettings(false);
    g2.start(levelId);
    playing = true;
    window.MPMult?.birka?.nadet();
    if (izMenu && NA) {
      NA.zhdi = !!ubrat;
      NA.vyezd(g2);
      ubrat?.(() => {
        NA.zhdi = false;
      });
    }
    syncCursor();
    window.GameAudio?.setMood("play");
    window.GameAudio?.music("level0", true, ubrat && NA.vhod());
  }
  function stopGame() {
    const g2 = game();
    playing = false;
    syncCursor();
    hud?.root.classList.add("off");
    if (g2?.running) g2.stop();
    window.MPNachalo?.stop();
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
    window.dispatchEvent(new Event("mp-playstate"));
  }
  function restartGame() {
    hideScreen();
    startGame(game()?.levelId || "L0");
  }
  function pauseScreen() {
    const s = el("div", "screen dim");
    const m = el("div", "menu");
    m.append(
      button(T("resume"), "primary", "resume", resumeGame),
      button(T("restart"), "", "restart", () => confirmBox(T("restartQ"), T("restartYes"), T("cancel"), restartGame)),
      button(T("settings"), "", "settings", () => settingsScreen(pauseScreen)),
      ...[fsMenuBtn()].filter(Boolean),
      button(T("toMenu"), "", "to-menu", () => confirmBox(T("toMenuQ"), T("toMenuYes"), T("cancel"), mainMenu))
    );
    const D = window.MPDevice;
    if (D?.rot) m.insertBefore(button("\u21BB " + T("rotFlip"), "", "rot-flip", () => {
      D.flipRot();
    }), m.lastChild);
    s.append(el("h2", "heading", T("pause")), m);
    if (D?.ios && !D.standalone && !fsSupported()) s.append(el("p", "a2hs", T("a2hs")));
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
    if (fsSupported()) {
      const fsB = el("button", "icon-btn fs-btn", '<svg viewBox="0 0 24 24" class="stroke" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path class="fs-in" d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><path class="fs-out" d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>');
      fsB.type = "button";
      fsB.dataset.act = "fs-hud";
      fsB.title = T("fsHud") + " (F)";
      fsB.setAttribute("aria-label", T("fsHud"));
      btns.append(fsB);
    }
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
    p.append(el("div", "finish-star", "\u2605"), el("h3", "", T("thanks")));
    const row = el("div", "row-btns");
    const next = button(T("next"), "", "next", nextLevel);
    row.append(button(T("again"), "primary", "again", restartGame), next, button(T("quit"), "", "quit", () => {
      stopGame();
      mainMenu();
    }));
    p.append(row);
    s.append(p);
    show("finish", s, null, '[data-act="again"]');
    releaseCursorForDialog();
  }
  function nextLevel() {
    const g2 = game();
    if (g2?.levels?.L1?.ready) {
      hideScreen();
      startGame("L1");
      return;
    }
    stopGame();
    mainMenu();
    toastSoon();
  }
  function toastSoon() {
    const n = el("div", "toast on soon", T("soon"));
    n.style.cssText = "position:fixed;left:50%;" + (document.documentElement.classList.contains("is-phone") ? "top:3%;" : "bottom:12%;") + "transform:translateX(-50%);z-index:50;pointer-events:none";
    root.appendChild(n);
    setTimeout(() => n.remove(), 2600);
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
  document.addEventListener("fullscreenchange", () => {
    if (!playing || current) kickCursor();
  });
  let curChk = 0;
  window.addEventListener("mousemove", (e) => {
    if (!e.isTrusted || !current) return;
    const t = performance.now();
    if (t - curChk < 250) return;
    curChk = t;
    try {
      if (getComputedStyle(e.target).cursor === "none" || document.body.classList.contains("no-cursor")) {
        document.body.classList.remove("no-cursor");
        kickCursor();
      }
    } catch {
    }
  }, { passive: true, capture: true });
  window.addEventListener("blur", () => pauseGame());
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pauseGame();
  });
  window.MPUI = {
    MPScroll,
    settings,
    onFinish: (fn) => finishHooks.push(fn),
    showFinishPlate,
    holdFinishPlate: false,
    pause: pauseGame,
    get playing() {
      return playing;
    },
    get screenOpen() {
      return !!current;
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
