"use strict";
(() => {
  const KEY = "mp_run_v1";
  const read = () => {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || {};
    } catch {
      return {};
    }
  };
  const write = (d) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(d));
    } catch {
    }
  };
  let pending = [], timer = 0;
  const flush = () => {
    if (timer) {
      clearTimeout(timer);
      timer = 0;
    }
    const q = pending;
    pending = [];
    for (const a of q) window.MPRun._apply(...a);
  };
  addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) flush();
  });
  window.MPRun = {
    save(event, levelId, t) {
      pending.push([event, levelId, t]);
      if (!timer) timer = setTimeout(flush, 300);
    },
    _apply(event, levelId, t) {
      const d = read();
      d.levels = d.levels || {};
      const L = d.levels[levelId] = d.levels[levelId] || {};
      L.lastT = +t.toFixed(3);
      if (event === "finish") {
        L.runs = (L.runs || 0) + 1;
        if (!(L.bestT <= t)) L.bestT = +t.toFixed(3);
        d.totalT = +((d.totalT || 0) + t).toFixed(3);
      }
      d.last = { event, levelId, t: +t.toFixed(3) };
      write(d);
    },
    get() {
      flush();
      return read();
    },
    best(levelId) {
      flush();
      return read().levels?.[levelId]?.bestT ?? null;
    },
    totalT() {
      flush();
      return read().totalT || 0;
    },
    clear() {
      pending = [];
      try {
        localStorage.removeItem(KEY);
      } catch {
      }
    }
  };
})();
