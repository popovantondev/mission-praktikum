"use strict";
(function() {
  const Q = new URLSearchParams(location.search).get("konec") ?? (navigator.webdriver ? "0" : null);
  const FILM = "../assets/film/mission-praktikum-de.mp4?v=1", OT = 39.875;
  const ZHDAT = 3e3, RANO = 1200;
  const VERH = 0.62;
  const ui = window.MPUI, game = () => window.ClassicGame;
  if (!ui || Q === "0") return;
  let v = null, zakazan = false, tm = 0, idet = null;
  const S = window.MPKonec = { stat: {}, get film() {
    return v;
  } };
  const mozhno = () => !navigator.connection?.saveData;
  function plejer() {
    if (v) return v;
    v = document.createElement("video");
    v.playsInline = true;
    v.setAttribute("playsinline", "");
    v.preload = "none";
    v.disablePictureInPicture = true;
    return v;
  }
  const zhest = () => {
    plejer();
    if (!v.getAttribute("src")) v.load();
  };
  for (const ev of ["keydown", "pointerup", "touchend", "click"]) addEventListener(ev, zhest, { capture: true, passive: true });
  function zagruzit() {
    if (zakazan || !mozhno()) return;
    zakazan = true;
    plejer();
    v.preload = "auto";
    v.addEventListener("loadedmetadata", () => {
      if (!idet) v.currentTime = OT;
    }, { once: true });
    v.addEventListener("error", () => {
      if (!idet) {
        zakazan = false;
        v.removeAttribute("src");
      }
    }, { once: true });
    v.src = FILM;
    v.load();
  }
  setInterval(() => {
    const g = game();
    if (ui.playing && g?.actor && g.actor.position.x > g.finishX * 0.6) zagruzit();
  }, 1e3);
  ui.onFinish(() => {
    ui.holdFinishPlate = false;
    clearInterval(tm);
    if (!mozhno()) return;
    ui.holdFinishPlate = true;
    zagruzit();
    S.stat = { zhdem: true };
    let bylo = performance.now(), proshlo = 0;
    tm = setInterval(() => {
      const n = performance.now(), d = n - bylo;
      bylo = n;
      const g = game();
      if (!ui.playing || g.actor.position.x < g.finishX - 3) {
        clearInterval(tm);
        S.stat = { otmena: true };
        return;
      }
      if (g.paused || ui.screenOpen) return;
      if ((proshlo += d) >= ZHDAT) {
        clearInterval(tm);
        pokazat();
      }
    }, 100);
  });
  function pokazat() {
    const g = game(), A = window.GameAudio, s = ui.settings || {}, T = window.T;
    zagruzit();
    plejer();
    g.pause();
    A?.stopMusic?.(0.8);
    A?.hush?.(true);
    const box = document.createElement("div");
    box.className = "nachalo konec";
    const knopka = (cls, txt) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = cls;
      b.textContent = txt;
      return b;
    };
    const propusk = knopka("nachalo-weiter", T("skipFilm")), dalshe = knopka("konec-igrat", "\u25B6 " + T("playFilm"));
    dalshe.hidden = true;
    box.append(v, propusk, dalshe);
    (document.querySelector("#stage") || document.body).append(box);
    document.body.classList.add("konec-film");
    document.body.classList.remove("no-cursor");
    const t0 = performance.now(), gromk = Math.max(s.music ?? 70, s.sfx ?? 80) / 100, cel = Math.max(0, Math.min(1, gromk * 1.12)) * VERH;
    let poshlo = false, konchen = false, zhdem = 0, fade = 0;
    const rano = () => performance.now() - t0 < RANO;
    const gromkost = (ot, do_, ms, potom) => {
      clearInterval(fade);
      const a = performance.now();
      fade = setInterval(() => {
        const k = Math.min(1, (performance.now() - a) / ms);
        try {
          v.volume = ot + (do_ - ot) * k;
        } catch {
        }
        if (k >= 1) {
          clearInterval(fade);
          potom?.();
        }
      }, 30);
    };
    const igrat = () => {
      const p = v.play();
      p?.catch((e) => {
        if (konchen || e.name === "AbortError") return;
        if (e.name === "NotAllowedError") {
          dalshe.hidden = false;
          S.stat.nuzhno_nazhatie = true;
        } else zakryt("nelzya");
      });
    };
    const pauza = () => {
      if (v.paused) igrat();
      else v.pause();
    };
    const klavisha = (e) => {
      if (e.code === "KeyF" || e.code === "Tab" || e.metaKey || e.ctrlKey || e.altKey || /^F\d+$/.test(e.key)) return;
      e.stopImmediatePropagation();
      const nazhat = e.key === "Enter" || e.code === "Space";
      if (nazhat && box.contains(document.activeElement)) return;
      e.preventDefault();
      if (e.repeat || rano()) return;
      if (e.key === "Escape") zakryt("propusk");
      else if (nazhat || e.code === "KeyK" || e.code === "KeyP") pauza();
    };
    const skryto = () => {
      if (document.hidden) v.pause();
    };
    addEventListener("keydown", klavisha, true);
    document.addEventListener("visibilitychange", skryto);
    box.addEventListener("click", (e) => {
      if (e.target === propusk || e.target === dalshe) return;
      if (!rano()) pauza();
    });
    propusk.addEventListener("click", () => {
      if (!rano()) zakryt("propusk");
    });
    dalshe.addEventListener("click", () => igrat());
    v.onplaying = () => {
      dalshe.hidden = true;
      box.classList.add("idet");
      if (!poshlo) {
        poshlo = true;
        clearTimeout(zhdem);
        gromkost(0, cel, 1400);
      }
    };
    v.onpause = () => {
      if (!konchen && !v.ended) dalshe.hidden = false;
    };
    v.onended = () => zakryt("dosmotren");
    v.onerror = () => zakryt("oshibka");
    v.muted = gromk <= 0;
    try {
      v.volume = 0;
    } catch {
    }
    if (v.readyState >= 1) {
      try {
        v.currentTime = OT;
      } catch {
      }
    } else v.addEventListener("loadedmetadata", () => {
      if (!konchen) v.currentTime = OT;
    }, { once: true });
    idet = box;
    S.stat = { idet: true };
    zhdem = setTimeout(() => {
      if (!poshlo && dalshe.hidden) zakryt("ne-zagruzilsya");
    }, 12e3);
    igrat();
    function zakryt(kak) {
      if (konchen) return;
      konchen = true;
      clearTimeout(zhdem);
      removeEventListener("keydown", klavisha, true);
      document.removeEventListener("visibilitychange", skryto);
      v.onplaying = v.onpause = v.onended = v.onerror = null;
      S.stat = { konec: kak, t: +v.currentTime.toFixed(2) };
      if (kak === "propusk" || kak === "dosmotren") gromkost(v.volume, 0, 300, () => v.pause());
      else {
        zakazan = false;
        v.pause();
        v.removeAttribute("src");
        v.load();
      }
      box.classList.add("uhodit");
      setTimeout(() => {
        box.remove();
        idet = null;
      }, 500);
      document.body.classList.remove("konec-film");
      g.resume();
      A?.hush?.(false);
      ui.showFinishPlate();
    }
  }
})();
