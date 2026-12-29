"use strict";
(() => {
  let ctx = null, master = null, musicMaster = null, musicLP = null, bed = {}, noiseBuf = null, enabled = true, vol = 0.8, musicVol = 0.42, wantTrack = null, sparkleKick = 0, duckUntil = 0;
  const A = window.GameAudio = {
    ready: false,
    surface: "grass",
    woodKind: 0,
    rollLevel: 0,
    mood: "play",
    last: {},
    events: { jump: 0, land: 0, bounce: 0, wall: 0, dash: 0, charge: 0, smash: 0, detach: 0, checkpoint: 0, finish: 0, pop: 0, chargeFull: 0, bav: 0, step: 0, blink: 0, eyes: 0, ui_nav: 0, ui_ok: 0, ui_back: 0 },
    diag() {
      return ctx ? { st: ctx.state, ct: +ctx.currentTime.toFixed(1), lat: +(ctx.outputLatency || ctx.baseLatency || 0).toFixed(3) } : null;
    },
    state() {
      return { surface: this.surface, rollLevel: +this.rollLevel.toFixed(3), ctx: ctx?.state || "none", events: { ...this.events }, last: { ...this.last }, music: musicInfo() };
    },
    jump(speed = 0) {
      this.events.jump++;
      this.last.jump = +(280 + speed * 18).toFixed(0);
      if (!ctx || !enabled) return;
      boing(speed);
      tap(this.surface, 0.5);
    },
    land(impact = 0, surface) {
      this.events.land++;
      this.last.land = { impact: +impact.toFixed(2), surface: surface || this.surface };
      if (!ctx || !enabled) return;
      thud(impact, surface || this.surface);
    },
    bounce(vn = 0, surface) {
      this.events.bounce++;
      this.last.bounce = +vn.toFixed(2);
      if (!ctx || !enabled) return;
      bounceNote(vn, surface || this.surface);
    },
    wall(hit = 0, surface) {
      this.events.wall++;
      this.last.wall = +hit.toFixed(2);
      if (!ctx || !enabled) return;
      wallKnock(hit, surface || this.surface);
    },
    dash(charge = 0) {
      this.events.dash++;
      this.last.dash = +charge.toFixed(2);
      stopChargeVoice();
      if (!ctx || !enabled) return;
      dashSweep(charge);
    },
    charge() {
      this.events.charge++;
      if (!ctx || !enabled) return;
      startChargeVoice();
    },
    magic(level = 0.3) {
      this.events.magic = (this.events.magic || 0) + 1;
      this.last.magic = +level.toFixed(2);
      if (!ctx || !enabled) return;
      magicTwinkle(level);
    },
    cursorSpin() {
      this.events.cursorSpin = (this.events.cursorSpin || 0) + 1;
      if (!ctx || !enabled) return;
      const b = 4 + (Math.random() * 3 | 0);
      bell(noteHz(b, 3), 0.028, 0.34);
      bell(noteHz(b + 2, 3), 0.024, 0.34, 0.09);
      bell(noteHz(b + 4, 3), 0.022, 0.5, 0.18);
    },
    chargeFull() {
      this.events.chargeFull++;
      if (!ctx || !enabled) return;
      chargeFullChime();
    },
    smash() {
      this.events.smash++;
      if (!ctx || !enabled) return;
      smashSound();
    },
    crate(kind = 0) {
      this.events.crate = (this.events.crate || 0) + 1;
      this.last.crate = kind;
      if (!ctx || !enabled) return;
      crateSound(kind);
    },
    detach(vy = 0) {
      this.events.detach++;
      if (!ctx || !enabled) return;
      airWhoosh(vy);
    },
    checkpoint() {
      this.events.checkpoint++;
      sparkleKick = 2;
      if (!ctx || !enabled) return;
      if (!playCue("ckpt", 0.8)) stingerUp();
    },
    finish() {
      this.events.finish++;
      if (!ctx || !enabled) return;
      if (!playCue("fin", 0.85)) fanfare();
      fadeMusic(4);
    },
    ui(kind = "nav") {
      const k = "ui_" + kind;
      if (k in this.events) this.events[k]++;
      if (!ctx || !enabled) return;
      uiClick(kind);
    },
    blink() {
      this.events.blink++;
      if (!ctx || !enabled) return;
      blinkSound();
    },
    eyes(seg = 1) {
      this.events.eyes++;
      this.last.eyes = seg;
      if (!ctx || !enabled) return;
      eyeSound(seg);
    },
    pop() {
      this.events.pop++;
      stopChargeVoice();
      duckUntil = ctx ? ctx.currentTime + 0.8 : 0;
      if (!ctx || !enabled) return;
      popSound();
    },
    music(name, restart = false, vhod = null) {
      wantTrack = name;
      if (ctx) switchTrack(name, restart, vhod);
    },
    stopMusic(sec = 1.5) {
      wantTrack = null;
      fadeMusic(sec);
    },
    hush(on) {
      if (ctx && master) master.gain.setTargetAtTime(on || !enabled ? 0 : vol, ctx.currentTime, 0.3);
    },
    setMood(m) {
      this.mood = m;
    },
    moo(seed = 1, vol2 = 0.5) {
      this.events.moo = (this.events.moo || 0) + 1;
      this.last.moo = { seed, vol: +vol2.toFixed(2), kind: mooBufs.length ? "sample" : "synth", buffers: mooBufs.length };
      if (!ctx || !enabled || vol2 < 0.02) return 0;
      return mooSound(seed, vol2);
    },
    bleat(vol2 = 0.5) {
      this.events.bleat = (this.events.bleat || 0) + 1;
      this.last.bleat = { vol: +vol2.toFixed(2), at: ctx ? +ctx.currentTime.toFixed(3) : null, buf: !!bleatBuf };
      loadBleat();
      if (!ctx || !enabled || vol2 < 0.02 || !bleatBuf) return null;
      const t = ctx.currentTime + 0.02, src = ctx.createBufferSource(), g = ctx.createGain();
      src.buffer = bleatBuf;
      g.gain.value = Math.min(1, vol2);
      src.connect(g);
      g.connect(master);
      src.start(t);
      return { at: t, dur: bleatBuf.duration, lat: (ctx.outputLatency || ctx.baseLatency || 0) + 0.02 };
    },
    bird(kind = 1) {
      this.events.bird = (this.events.bird || 0) + 1;
      this.last.bird = kind;
      if (!ctx || !enabled) return;
      birdCall(kind);
    },
    birdsong(vol2 = 1) {
      loadBirds();
      if (!ctx || !enabled || !birdBufs.length) return false;
      this.events.birdsong = (this.events.birdsong || 0) + 1;
      birdSong(vol2);
      return true;
    },
    update() {
    }
  };
  const CUE_FILES = { ckpt: ["ckpt_4_synth_bell", "ckpt_4_synth_bell", "ckpt_5_synth_harp", "ckpt_6_synth_whoosh"], fin: ["fin_magical"] };
  const cueBufs = {};
  let cueLoading = false, cueLast = { ckpt: -1, fin: -1 };
  function loadCues() {
    if (cueLoading || !ctx) return;
    cueLoading = true;
    const get = (n, ext) => fetch("assets/audio/" + n + "." + ext).then((r) => {
      if (!r.ok) throw new Error(r.status);
      return r.arrayBuffer();
    }).then((b) => ctx.decodeAudioData(b));
    for (const n of new Set([].concat(...Object.values(CUE_FILES)))) get(n, "ogg").catch(() => get(n, "m4a")).then((buf) => {
      cueBufs[n] = buf;
    }).catch(() => {
      A.events.cueFail = (A.events.cueFail || 0) + 1;
    });
  }
  function playCue(kind, gain) {
    loadCues();
    const list = CUE_FILES[kind].filter((n) => cueBufs[n]);
    if (!list.length) return false;
    let i = Math.floor(Math.random() * list.length);
    if (list.length > 1 && list[i] === cueLast[kind]) i = (i + 1) % list.length;
    cueLast[kind] = list[i];
    const src = ctx.createBufferSource();
    src.buffer = cueBufs[list[i]];
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(g);
    g.connect(master);
    src.start(ctx.currentTime + 0.01);
    A.last.cue = list[i];
    return true;
  }
  const BIRD_FILES = ["bird_finch_a", "bird_finch_b", "bird_finch_c", "bird_finch_d", "bird_amsel_a", "bird_amsel_b"];
  const birdBufs = [];
  let birdLoading = false, birdLast = -1;
  function loadBirds() {
    if (birdLoading || !ctx) return;
    birdLoading = true;
    const get = (n, ext) => fetch("assets/audio/" + n + "." + ext).then((r) => {
      if (!r.ok) throw new Error(r.status);
      return r.arrayBuffer();
    }).then((b) => ctx.decodeAudioData(b));
    for (const n of BIRD_FILES) get(n, "ogg").catch(() => get(n, "m4a")).then((buf) => {
      birdBufs.push({ n, buf });
    }).catch(() => {
      A.events.birdFail = (A.events.birdFail || 0) + 1;
    });
  }
  function birdSong(vol2) {
    let i = Math.floor(Math.random() * birdBufs.length);
    if (i === birdLast && birdBufs.length > 1) i = (i + 1) % birdBufs.length;
    birdLast = i;
    const src = ctx.createBufferSource();
    src.buffer = birdBufs[i].buf;
    src.playbackRate.value = 0.96 + Math.random() * 0.08;
    const g = ctx.createGain();
    g.gain.value = Math.min(1, vol2) * (0.1 + Math.random() * 0.07);
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 5200 + Math.random() * 2500;
    src.connect(lp);
    lp.connect(g);
    if (ctx.createStereoPanner) {
      const pn = ctx.createStereoPanner();
      pn.pan.value = Math.random() * 1.4 - 0.7;
      g.connect(pn);
      pn.connect(master);
    } else g.connect(master);
    src.start(ctx.currentTime + 0.02);
    A.last.birdsong = birdBufs[i].n;
  }
  function birdCall(kind) {
    if (kind === 2) {
      tone(1900, 2700, 0.07, 0.05, 0.55, "sine", 0.05);
      tone(2700, 1500, 0.06, 0.02, 0.7, "sine", 0.6);
      return;
    }
    for (let i = 0; i < 6; i++) {
      const f = 3e3 + Math.random() * 1200, t = i * 0.17 + Math.random() * 0.04;
      tone(f, f * (1.2 + Math.random() * 0.3), 0.07, 6e-3, 0.09, "sine", t);
      tone(f * 1.5, f * 1.1, 0.025, 6e-3, 0.07, "sine", t + 0.03);
    }
  }
  const MOO_FILES = ["cow3_a", "cow3_b", "cow3_c", "cow3_d", "cow4_a", "cow4_b", "cow4_c", "cow4_d"];
  const mooBufs = [];
  let mooLoading = false;
  function loadMoos() {
    if (mooLoading || !ctx) return;
    mooLoading = true;
    const get = (n, ext) => fetch("assets/audio/" + n + "." + ext).then((r) => {
      if (!r.ok) throw new Error(r.status);
      return r.arrayBuffer();
    }).then((b) => ctx.decodeAudioData(b));
    for (const n of MOO_FILES) get(n, "ogg").catch(() => get(n, "m4a")).then((buf) => {
      mooBufs.push(buf);
    }).catch(() => {
      A.events.mooFail = (A.events.mooFail || 0) + 1;
    });
  }
  let bleatBuf = null, bleatLoading = false;
  function loadBleat() {
    if (bleatLoading || !ctx) return;
    bleatLoading = true;
    const get = (ext) => fetch("assets/audio/sheep_bleat." + ext).then((r) => {
      if (!r.ok) throw new Error(r.status);
      return r.arrayBuffer();
    }).then((b) => ctx.decodeAudioData(b));
    get("ogg").catch(() => get("m4a")).then((b) => {
      bleatBuf = b;
    }).catch(() => {
      A.events.bleatFail = (A.events.bleatFail || 0) + 1;
    });
  }
  function mooSound(seed, vol2) {
    loadMoos();
    if (!mooBufs.length) {
      mooSynth(seed, vol2);
      return 1.6;
    }
    const r = (() => {
      let x = (seed * 9301 + 49297) % 233280;
      return () => (x = (x * 9301 + 49297) % 233280) / 233280;
    })();
    const buf = mooBufs[Math.floor(Math.random() * mooBufs.length)];
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = (0.9 + r() * 0.2) * (0.97 + Math.random() * 0.06);
    const g = ctx.createGain();
    g.gain.value = Math.min(1, vol2) * 0.9;
    src.connect(g);
    g.connect(master);
    src.start(ctx.currentTime + 0.02);
    A.events.mooSample = (A.events.mooSample || 0) + 1;
    if (buf._audEnd === void 0) {
      const d = buf.getChannelData(0);
      let pk = 0;
      for (let i = 0; i < d.length; i += 8) {
        const v = Math.abs(d[i]);
        if (v > pk) pk = v;
      }
      let e = d.length - 1;
      const th = pk * 0.06;
      while (e > 0 && Math.abs(d[e]) < th) e--;
      buf._audEnd = (e + 1) / buf.sampleRate;
    }
    return buf._audEnd / src.playbackRate.value;
  }
  function mooSynth(seed, vol2) {
    const r = (() => {
      let x = (seed * 9301 + 49297) % 233280;
      return () => (x = (x * 9301 + 49297) % 233280) / 233280;
    })();
    const base = 95 + r() * 55, dur = 1.1 + r() * 0.9, t0 = ctx.currentTime + 0.02;
    const k = 0.85 + Math.random() * 0.3;
    const o = ctx.createOscillator();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(base * 0.8, t0);
    o.frequency.linearRampToValueAtTime(base * (1.05 + r() * 0.15) * k, t0 + dur * 0.25);
    o.frequency.linearRampToValueAtTime(base * (0.9 + r() * 0.2) * k, t0 + dur * 0.7);
    o.frequency.linearRampToValueAtTime(base * 0.62, t0 + dur);
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 5 + r() * 2;
    const lg = ctx.createGain();
    lg.gain.value = base * 0.03;
    lfo.connect(lg);
    lg.connect(o.frequency);
    const f1 = ctx.createBiquadFilter(), f2 = ctx.createBiquadFilter();
    f1.type = f2.type = "bandpass";
    f1.Q.value = 5;
    f2.Q.value = 7;
    f1.frequency.setValueAtTime(420 + r() * 120, t0);
    f1.frequency.linearRampToValueAtTime(260 + r() * 60, t0 + dur);
    f2.frequency.setValueAtTime(900 + r() * 200, t0);
    f2.frequency.linearRampToValueAtTime(600, t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(1e-4, t0);
    g.gain.linearRampToValueAtTime(vol2 * 0.5, t0 + 0.12);
    g.gain.setValueAtTime(vol2 * 0.5, t0 + dur * 0.6);
    g.gain.exponentialRampToValueAtTime(1e-4, t0 + dur);
    o.connect(f1);
    o.connect(f2);
    f1.connect(g);
    f2.connect(g);
    g.connect(master);
    o.start(t0);
    lfo.start(t0);
    o.stop(t0 + dur + 0.05);
    lfo.stop(t0 + dur + 0.05);
  }
  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      ctx = new AC({ latencyHint: "interactive" });
    } catch {
      try {
        ctx = new AC();
      } catch {
        return;
      }
    }
    master = ctx.createGain();
    master.gain.value = vol;
    master.connect(ctx.destination);
    loadCues();
    loadBirds();
    loadSpin();
    loadMoos();
    musicLP = ctx.createBiquadFilter();
    musicLP.type = "lowpass";
    musicLP.frequency.value = 3e3;
    musicLP.Q.value = 0.4;
    musicMaster = ctx.createGain();
    musicMaster.gain.value = musicVol;
    musicLP.connect(musicMaster);
    musicMaster.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const mk = (name, type, freq, q) => {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = freq;
      f.Q.value = q;
      const g = ctx.createGain();
      g.gain.value = 0;
      src.connect(f);
      f.connect(g);
      g.connect(master);
      src.start();
      bed[name] = { f, g, freq };
    };
    mk("grass", "lowpass", 1300, 0.5);
    mk("gravel", "bandpass", 1900, 0.8);
    mk("wood", "lowpass", 260, 0.9);
    mk("stone", "bandpass", 1800, 1.4);
    startWind();
    loadBleat();
    loadSpin();
    A.ready = true;
    applyVol();
    if (wantTrack) switchTrack(wantTrack);
  }
  let windG = null, windLoF = null, windHiF = null, windHiG = null;
  function startWind() {
    const mkw = (type, f, q, g0) => {
      const s = ctx.createBufferSource();
      s.buffer = noiseBuf;
      s.loop = true;
      s.playbackRate.value = 0.9 + Math.random() * 0.2;
      const fl = ctx.createBiquadFilter();
      fl.type = type;
      fl.frequency.value = f;
      fl.Q.value = q;
      const g = ctx.createGain();
      g.gain.value = g0;
      s.connect(fl);
      fl.connect(g);
      g.connect(master);
      s.start(0, Math.random() * 1.5);
      return { f: fl, g };
    };
    const lo = mkw("bandpass", 380, 0.6, 0), hi = mkw("bandpass", 2400, 0.8, 0);
    windG = lo.g;
    windLoF = lo.f;
    windHiG = hi.g;
    windHiF = hi.f;
    A.events.wind = A.events.wind || 0;
    const gust = () => {
      if (!ctx) return;
      const t = ctx.currentTime, s = A.rollLevel || 0;
      const peak = 0.018 + Math.random() * 0.03 + s * 0.02, rise = 1.2 + Math.random() * 1.8, hold = 0.4 + Math.random() * 1.5, fall = 1.5 + Math.random() * 2.5, base = 6e-3;
      windG.gain.cancelScheduledValues(t);
      windG.gain.setTargetAtTime(peak, t, rise / 3);
      windG.gain.setTargetAtTime(base, t + rise + hold, fall / 3);
      windHiG.gain.cancelScheduledValues(t);
      windHiG.gain.setTargetAtTime(peak * 0.55, t + 0.2, rise / 3);
      windHiG.gain.setTargetAtTime(base * 0.4, t + rise + hold + 0.3, fall / 3);
      windLoF.frequency.setTargetAtTime(300 + Math.random() * 260, t, 1);
      windHiF.frequency.setTargetAtTime(1800 + Math.random() * 1800, t, 1);
      A.events.wind++;
      A.last.wind = +peak.toFixed(3);
      setTimeout(gust, (rise + hold + fall) * 1e3 * (0.7 + Math.random() * 0.6));
    };
    windG.gain.value = 6e-3;
    windHiG.gain.value = 25e-4;
    gust();
  }
  function applyVol() {
    if (!master) return;
    master.gain.setTargetAtTime(enabled ? vol : 0, ctx.currentTime, 0.05);
    musicMaster.gain.setTargetAtTime(musicVol, ctx.currentTime, 0.1);
  }
  const unlock = () => {
    init();
    if (ctx && ctx.state === "suspended") ctx.resume();
  };
  for (const ev of ["keydown", "pointerdown", "touchstart"]) window.addEventListener(ev, unlock, { capture: true, passive: true });
  window.addEventListener("mp-settings", (e) => {
    vol = Math.max(0, Math.min(1, (e.detail.sfx ?? 80) / 100)) * 0.9;
    enabled = vol > 0;
    musicVol = Math.max(0, Math.min(1, (e.detail.music ?? 70) / 100)) * 0.6;
    applyVol();
  });
  function env(g, t0, a, peak, d) {
    g.gain.cancelScheduledValues(t0);
    g.gain.setValueAtTime(1e-4, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + a);
    g.gain.exponentialRampToValueAtTime(1e-4, t0 + a + d);
  }
  function burst(freq, q, type, peak, a, d, when = 0) {
    const t0 = ctx.currentTime + when, s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    env(g, t0, a, peak, d);
    s.connect(f);
    f.connect(g);
    g.connect(master);
    s.start(t0, Math.random() * 1.5, a + d + 0.05);
  }
  function tone(f0, f1, peak, a, d, type = "sine", when = 0) {
    const t0 = ctx.currentTime + when, o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t0);
    o.frequency.exponentialRampToValueAtTime(f1, t0 + a + d * 0.8);
    const g = ctx.createGain();
    env(g, t0, a, peak, d);
    o.connect(g);
    g.connect(master);
    o.start(t0);
    o.stop(t0 + a + d + 0.05);
  }
  function boing(speed) {
    const base = 300 + speed * 22 + Math.random() * 12;
    tone(base, base * 1.55, 0.16, 0.012, 0.2, "sine");
    tone(base * 2, base * 2.9, 0.04, 0.012, 0.14, "triangle");
  }
  function tap(surface, k) {
    if (surface === "gravel") {
      for (let i = 0; i < 4; i++) crunch(0.16 * k, i * 0.02);
    } else if (surface === "wood") {
      const v = woodV();
      woodHit(k, 0, v);
      for (let i = 0; i < v.rat; i++) woodHit(0.45 * k, 0.06 * (i + 1), v);
    } else if (surface === "stone") {
      tone(900, 700, 0.1 * k, 2e-3, 0.05, "triangle");
      burst(3e3, 2, "bandpass", 0.08 * k, 2e-3, 0.04);
    } else burst(1200, 0.6, "lowpass", 0.22 * k, 0.012, 0.16);
  }
  function crunch(peak, when = 0) {
    burst(900 + Math.random() * 1900, 1.1, "bandpass", peak * (0.5 + Math.random() * 0.5), 6e-3, 0.05 + Math.random() * 0.05, when);
    if (Math.random() < 0.35) tone(260 + Math.random() * 260, 150 + Math.random() * 60, peak * 0.22, 3e-3, 0.035, "sine", when);
  }
  function thud(impact, surface) {
    const k = Math.max(0.15, Math.min(1.2, impact / 6));
    tap(surface, 0.4 + k);
    tone(110, 62, 0.18 * k, 4e-3, 0.14, "sine");
  }
  function blinkSound() {
    const f = noteHz(4, 3);
    tone(f * 0.8, f * 1.5, 0.05, 2e-3, 0.07, "sine");
    tone(f * 2.4, f * 3, 0.02, 1e-3, 0.035, "triangle");
    burst(3500, 0.8, "highpass", 0.05, 1e-3, 0.02);
  }
  function eyeSound(seg) {
    burst(seg === 2 ? 2600 : 1800, 1.2, "bandpass", 0.045, 0.01, 0.09);
    tone(seg === 2 ? 700 : 520, seg === 2 ? 520 : 760, 0.012, 0.01, 0.09, "sine");
  }
  function popSound() {
    burst(900, 0.5, "lowpass", 0.3, 6e-3, 0.28);
    tone(520, 180, 0.2, 6e-3, 0.22, "sine");
    for (let i = 0; i < 4; i++) tone(900 + Math.random() * 700, 1500 + Math.random() * 600, 0.05, 5e-3, 0.18, "sine", 0.05 + i * 0.06);
  }
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const TRACKS = {
    title: { bpm: 72, root: 50, scale: [0, 3, 5, 7, 10], bars: [[0, [0, 3, 7]], [8, [0, 4, 7]], [3, [0, 4, 7]], [10, [0, 4, 7]]], seed: 7, intro: false, calm: true },
    level0: { bpm: 104, root: 57, scale: [0, 3, 5, 7, 10], bars: [[0, [0, 3, 7]], [8, [0, 4, 7]], [3, [0, 4, 7]], [10, [0, 4, 7]], [0, [0, 3, 7]], [8, [0, 4, 7]], [3, [0, 4, 7]], [10, [0, 4, 7]]], seed: 21, intro: true, calm: false }
  };
  let M = null, schedTimer = 0, mixTimer = 0;
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = a + 1831565813 >>> 0;
      let t = a;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function buildMelody(T) {
    const ladder = [];
    for (let o = 0; o < 3; o++) for (const d of T.scale) ladder.push(T.root + 12 + o * 12 + d);
    const rnd = rng(T.seed), out = [];
    let idx = 5;
    const rhythms = [[0, 3, 6, 8, 11, 14], [0, 2, 4, 8, 10, 12], [0, 6, 8, 12, 14], [0, 3, 8, 10, 13]];
    for (let b = 0; b < T.bars.length; b++) {
      const [co, iv] = T.bars[b], tones = iv.map((i) => T.root + 12 + co + i);
      const row = new Array(16).fill(-1), rh = rhythms[Math.floor(rnd() * rhythms.length)];
      for (const s of rh) {
        if (s % 8 === 0) {
          let best = idx, bd = 99;
          for (let k = 0; k < ladder.length; k++) {
            const d = Math.min(...tones.map((t) => Math.abs(((ladder[k] - t) % 12 + 12) % 12)));
            const dist = Math.abs(k - idx) + d * 2;
            if (dist < bd) {
              bd = dist;
              best = k;
            }
          }
          idx = best;
        } else idx = Math.max(2, Math.min(ladder.length - 3, idx + [-2, -1, -1, 1, 1, 2][Math.floor(rnd() * 6)]));
        row[s] = ladder[idx];
      }
      out.push(row);
    }
    return out;
  }
  function buildSparkle(T) {
    return T.bars.map(([co, iv], b) => {
      const row = new Array(16).fill(-1);
      const pat = b % 2 ? [2, 6, 10, 14] : [0, 4, 7, 10, 13];
      pat.forEach((s, k) => {
        row[s] = T.root + 24 + co + iv[k % iv.length] + (k >= iv.length ? 12 : 0);
      });
      return row;
    });
  }
  function switchTrack(name, restart = false, vhod = null) {
    if (!ctx) {
      wantTrack = name;
      return;
    }
    const T = TRACKS[name];
    if (!T) return;
    if (M && M.name === name && !M.fading && !restart) return;
    if (M) retire(M, 0.9);
    const bus = ctx.createGain();
    bus.gain.value = 1;
    bus.connect(musicLP);
    const L = {};
    for (const n of ["base", "rhythm", "melody", "sparkle", "bavaria"]) {
      L[n] = ctx.createGain();
      L[n].gain.value = 0;
      L[n].connect(bus);
    }
    M = { name, T, bus, L, mel: buildMelody(T), spk: buildSparkle(T), step: 0, bar: 0, loops: 0, next: ctx.currentTime + 0.06 + (vhod?.cherez || 0), stepDur: 60 / T.bpm / 4, started: ctx.currentTime, intro: T.intro, want: T.calm ? { base: 1, rhythm: 0, melody: 0.8, sparkle: 0.45 } : T.intro ? { base: 1, rhythm: 0.6, melody: 1, sparkle: 0.8 } : { base: 1, rhythm: 0, melody: 0, sparkle: 0 }, introHold: !!T.intro, shown: {}, fading: false, notes: 0 };
    bus.gain.setValueAtTime(1e-4, ctx.currentTime);
    if (vhod) {
      bus.gain.setValueAtTime(1e-4, ctx.currentTime + vhod.cherez);
      bus.gain.linearRampToValueAtTime(1, ctx.currentTime + vhod.cherez + vhod.za);
    } else bus.gain.exponentialRampToValueAtTime(1, ctx.currentTime + 0.35);
    musicLP.frequency.setValueAtTime(T.calm ? 2600 : 3200, ctx.currentTime);
    if (!schedTimer) schedTimer = setInterval(schedule, 25);
  }
  function retire(m, sec) {
    m.fading = true;
    const t = ctx.currentTime;
    m.bus.gain.cancelScheduledValues(t);
    m.bus.gain.setValueAtTime(Math.max(1e-4, m.bus.gain.value), t);
    m.bus.gain.exponentialRampToValueAtTime(1e-4, t + sec);
    setTimeout(() => {
      try {
        m.bus.disconnect();
      } catch {
      }
      if (M === m) M = null;
    }, sec * 1e3 + 120);
    if (M === m) M = null;
  }
  function fadeMusic(sec) {
    if (M && ctx) {
      const m = M;
      retire(m, sec);
    }
  }
  function musicInfo() {
    return { track: M ? M.name : null, bar: M ? M.bar : -1, loops: M ? M.loops : 0, bpm: M ? M.T.bpm : 0, layers: M ? Object.keys(M.L).length : 0, want: M ? { ...M.want } : null, notes: M ? M.notes : 0, mood: A.mood, key: M ? M.T.root : null };
  }
  function mNote(L, f, t, dur, type, peak, atk = 0.01, detune = 0) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = f;
    if (detune) o.detune.value = detune;
    const g = ctx.createGain();
    g.gain.setValueAtTime(1e-4, t);
    g.gain.exponentialRampToValueAtTime(peak, t + atk);
    g.gain.exponentialRampToValueAtTime(1e-4, t + dur);
    o.connect(g);
    g.connect(L);
    o.start(t);
    o.stop(t + dur + 0.05);
    if (M) M.notes++;
  }
  function mKick(L, t, k) {
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(130, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.13);
    const g = ctx.createGain();
    g.gain.setValueAtTime(1e-4, t);
    g.gain.exponentialRampToValueAtTime(0.5 * k, t + 4e-3);
    g.gain.exponentialRampToValueAtTime(1e-4, t + 0.22);
    o.connect(g);
    g.connect(L);
    o.start(t);
    o.stop(t + 0.26);
    if (M) M.notes++;
  }
  function mHat(L, t, k) {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = "highpass";
    f.frequency.value = 6500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(1e-4, t);
    g.gain.exponentialRampToValueAtTime(0.09 * k, t + 3e-3);
    g.gain.exponentialRampToValueAtTime(1e-4, t + 0.05);
    s.connect(f);
    f.connect(g);
    g.connect(L);
    s.start(t, Math.random() * 1.5, 0.08);
    if (M) M.notes++;
  }
  function playStep(m, step, t) {
    const T = m.T, bar = m.bar, [co, iv] = T.bars[bar], L = m.L, sd = m.stepDur, surf = A.surface;
    const rootMidi = T.root + co;
    if (step === 0) {
      const dur = sd * 16 * 1.04;
      for (const i of iv) for (const dt of [-6, 6]) mNote(L.base, mtof(rootMidi + 12 + i), t, dur, "triangle", 0.034, 0.25, dt);
      mNote(L.base, mtof(rootMidi - 12), t, sd * 7.5, "sine", 0.2, 0.02);
      mNote(L.base, mtof(rootMidi - 12), t + sd * 8, sd * 7.5, "sine", 0.17, 0.02);
    }
    if (!T.calm && (step === 6 || step === 14)) mNote(L.base, mtof(rootMidi - 12 + (step === 6 ? 7 : 12)), t, sd * 1.8, "sine", 0.11, 0.01);
    if (!T.calm) {
      const lv = m.shown.rhythm || 0;
      if (step % 8 === 0 || lv > 0.7 && step % 4 === 0 && step % 8 !== 0) mKick(L.rhythm, t, step % 8 === 0 ? 1 : 0.6);
      if (step % 4 === 2) mHat(L.rhythm, t, 1);
      else if (lv > 0.8 && step % 2 === 1) mHat(L.rhythm, t, 0.5);
    }
    const mn = m.mel[bar][step];
    if (mn >= 0) {
      const f = mtof(mn), lastStep = [...m.mel[bar].keys()].filter((k) => m.mel[bar][k] >= 0 && k > step)[0];
      const len = ((lastStep ?? 16) - step) * sd * 0.95;
      if (surf === "wood") {
        mNote(L.melody, f, t, Math.min(len, 0.5), "triangle", 0.12, 4e-3);
        mNote(L.melody, f * 4, t, 0.1, "sine", 0.03, 2e-3);
      } else if (surf === "gravel") mNote(L.melody, f, t, Math.min(len, 0.6), "triangle", 0.1, 6e-3, 4);
      else {
        mNote(L.melody, f, t, Math.min(len, 0.8), "sine", 0.14, 0.012);
        mNote(L.melody, f * 2, t, 0.25, "sine", 0.035, 0.01);
      }
    }
    if (!T.calm && (m.shown.bavaria || 0) > 0.01) {
      const bm = rootMidi, tri = [0, 4, 7];
      if (step === 0 || step === 8) mNote(L.bavaria, mtof(bm - 12 + (step === 8 ? 7 : 0)), t, sd * 3, "triangle", 0.16, 8e-3);
      if (step === 4 || step === 12) for (const i of tri) {
        mNote(L.bavaria, mtof(bm + i), t, sd * 2.4, "sawtooth", 0.018, 0.01, -5);
        mNote(L.bavaria, mtof(bm + i), t, sd * 2.4, "sawtooth", 0.018, 0.01, 5);
      }
      if (step % 4 === 2) {
        const k = (step >> 2) + bar;
        const n = bm + 24 + [0, 4, 7, 12, 7, 4][k % 6];
        mNote(L.bavaria, mtof(n), t, sd * 1.6, "triangle", 0.07, 3e-3);
        mNote(L.bavaria, mtof(n) * 2.01, t, sd * 0.9, "sine", 0.025, 2e-3);
        A.events.bav++;
      }
    }
    const sp = m.spk[bar][step];
    if (sp >= 0) {
      const f = mtof(sp);
      mNote(L.sparkle, f, t, 0.5, "sine", 0.07, 4e-3);
      mNote(L.sparkle, f * 2.01, t, 0.3, "sine", 0.025, 4e-3);
      mNote(L.sparkle, f, t + sd * 3, 0.4, "sine", 0.03, 4e-3);
    }
  }
  function introPhrase(m, t) {
    const T = m.T, sd = m.stepDur, seq = [0, 1, 2, 3, 4, 5, 7].map((k) => T.root + 12 + T.scale[k % 5] + 12 * Math.floor(k / 5));
    seq.forEach((n, i) => {
      mNote(m.L.melody, mtof(n), t + i * sd * 2, sd * 3, "triangle", 0.12, 6e-3);
      mNote(m.L.sparkle, mtof(n + 12), t + i * sd * 2 + sd, sd * 3, "sine", 0.05, 4e-3);
    });
    mKick(m.L.rhythm, t, 1);
  }
  function schedule() {
    if (!ctx || !M || ctx.state !== "running") {
      if (M && ctx && ctx.state === "suspended") M.next = ctx.currentTime + 0.06;
      return;
    }
    const m = M, T = m.T, ahead = ctx.currentTime + 0.2;
    if (m.next < ctx.currentTime - 0.3) {
      const skip = Math.floor((ctx.currentTime - m.next) / m.stepDur);
      m.step += skip;
      m.next += skip * m.stepDur;
      while (m.step >= 16) {
        m.step -= 16;
        m.bar = (m.bar + 1) % T.bars.length;
      }
    }
    while (m.next < ahead) {
      if (m.step === 0) applyLayers(m, m.next);
      if (m.step === 0 && m.bar === 0 && m.loops === 0 && m.intro) introPhrase(m, m.next);
      playStep(m, m.step, m.next);
      m.next += m.stepDur;
      m.step++;
      if (m.step >= 16) {
        m.step = 0;
        m.bar++;
        if (m.bar >= T.bars.length) {
          m.bar = 0;
          m.loops++;
        }
      }
    }
  }
  function applyLayers(m, t) {
    if (m.introHold && (m.bar !== 0 || m.loops !== 0)) m.introHold = false;
    for (const n of Object.keys(m.L)) {
      const w = m.want[n] ?? 0;
      m.shown[n] = w;
      m.L[n].gain.cancelScheduledValues(t);
      m.L[n].gain.setTargetAtTime(w * LAYER_GAIN[n], t, w > m.L[n].gain.value / LAYER_GAIN[n] ? 0.18 : 0.35);
    }
  }
  const BAV_VILLAGE = [98, 138], BAV_FINISH_FROM = 150;
  const LAYER_GAIN = { base: 1, rhythm: 0.95, melody: 1, sparkle: 0.9, bavaria: 0.9 };
  function mixFromGame(s) {
    const m = M;
    if (!m || !ctx) return;
    const T = m.T, now = ctx.currentTime, sp = s.speed || 0, mood = A.mood;
    if (T.calm) return;
    if (m.introHold) {
      if (sparkleKick > 0) sparkleKick -= (s.dt || 0.016) / 3;
      return;
    }
    let w;
    if (T.calm) w = { base: 1, rhythm: 0, melody: 0.8, sparkle: 0.45 };
    else {
      const air = !s.grounded && s.alive, down = (s.slope || 0) < -0.04, charging = !!s.charging;
      const moving = sp > 1.2;
      w = {
        base: 1,
        rhythm: !s.alive ? 0 : moving || charging || air ? Math.min(1, 0.45 + sp / 9 + (charging ? s.charge * 0.3 : 0)) : 0,
        melody: !s.alive ? 0 : sp > 3 || s.dash || down && sp > 2 ? 1 : 0,
        sparkle: !s.alive ? 0 : air && sp > 1.5 || s.dash || sp > 6.5 || down && sp > 4 || sparkleKick > 0 ? 1 : 0
      };
      w.bavaria = s.alive && !s.paused && (s.finished || s.x >= BAV_VILLAGE[0] && s.x <= BAV_VILLAGE[1] || s.x >= BAV_FINISH_FROM) ? 1 : 0;
      if (s.finished) w = { base: 1, rhythm: 0, melody: 0, sparkle: 1, bavaria: 1 };
    }
    let lp = 3200 + sp * 350 + (s.charging ? s.charge * 3500 : 0) + (s.grounded ? 0 : 900);
    if (T.calm) lp = 2600;
    if (mood === "idle" || mood === "bored1") {
      w.rhythm *= 0.5;
      w.sparkle = 0;
      w.melody *= 0.6;
      lp = 1500;
    } else if (mood === "bored2") {
      w.rhythm = 0;
      w.sparkle = 0;
      w.melody = 0;
      w.base = 0.55;
      lp = 800;
    }
    if (s.paused) {
      w.rhythm *= 0.4;
      w.sparkle = 0;
      lp = 600;
    }
    if (now < duckUntil) lp = 380;
    m.want = w;
    musicLP.frequency.setTargetAtTime(Math.min(12e3, lp), now, 0.08);
    if (sparkleKick > 0) sparkleKick -= (s.dt || 0.016) / 3;
  }
  function noteHz(n, oct = 1) {
    const T = M?.T || TRACKS.level0, k = (n % 5 + 5) % 5, o = Math.floor(n / 5);
    return mtof(T.root + 12 * oct + T.scale[k] + 12 * o);
  }
  function chordRootHz(oct = -1) {
    const T = M?.T || TRACKS.level0, co = M ? T.bars[M.bar][0] : 0;
    return mtof(T.root + co + 12 * oct);
  }
  function bounceNote(vn, surface) {
    const k = Math.max(0.05, Math.min(1, vn / 4)), deg = Math.round(1 + k * 7);
    const f = noteHz(deg, 1), type = surface === "wood" ? "triangle" : "sine";
    tone(f * 1.03, f, 0.04 + 0.1 * k, 4e-3, 0.16 + 0.1 * k, type);
    if (surface === "gravel") crunch(0.05 * k);
  }
  function magicTwinkle(level) {
    const deg = [2, 4, 6, 7, 9][Math.random() * 5 | 0], f = noteHz(deg, 3), v = 0.012 + 0.03 * Math.min(1, level);
    tone(f, f * 0.998, v, 3e-3, 0.35 + 0.25 * level, "sine");
    tone(f * 2.01, f * 2, v * 0.35, 3e-3, 0.2, "sine");
    if (level > 0.5) tone(f * 1.5, f * 1.5, v * 0.5, 4e-3, 0.3, "sine");
  }
  function wallKnock(hit, surface) {
    const k = Math.max(0.12, Math.min(1.2, hit / 6)), f = chordRootHz(-1);
    tone(f * 1.5, f * 0.8, 0.3 * k, 3e-3, 0.17, "sine");
    burst(surface === "wood" ? 600 : 1400, 0.9, "bandpass", 0.12 * k, 3e-3, 0.07);
    tone(noteHz(0, 2), noteHz(-1, 2), 0.05 * k, 3e-3, 0.12, "triangle");
  }
  function bell(f, peak, dur, when = 0) {
    tone(f, f, peak, 4e-3, dur, "sine", when);
    tone(f * 2.76, f * 2.76, peak * 0.22, 3e-3, dur * 0.4, "sine", when);
    tone(f * 4.2, f * 4.2, peak * 0.08, 3e-3, dur * 0.25, "sine", when);
  }
  function dashSweep(charge) {
    const k = 0.4 + 0.6 * charge, steps = 5 + Math.round(charge * 3), base = Math.round(charge * 2);
    for (let i = 0; i < steps; i++) bell(noteHz(base + i, 1), 0.07 * k * (0.7 + 0.3 * i / steps), 0.38, i * 0.035);
    bell(noteHz(base + steps + 1, 2), 0.06 * k, 0.7, steps * 0.035);
    tone(chordRootHz(-1), chordRootHz(-1) * 0.98, 0.18 * k, 0.01, 0.34, "sine");
    const t0 = ctx.currentTime, s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = "highpass";
    f.frequency.value = 6500;
    const g = ctx.createGain();
    env(g, t0, 0.05, 0.025 * k, 0.3);
    s.connect(f);
    f.connect(g);
    g.connect(master);
    s.start(t0, Math.random() * 1.5, 0.4);
  }
  const ChargeSpec = window.ChargeSpec = { rise: 0.75, total: 2, fade: 0.4, file: "assets/audio/spin_bc.m4a" };
  let spinBuf = null, spinLoading = false;
  function loadSpin() {
    if (spinLoading || !ctx) return;
    spinLoading = true;
    fetch(ChargeSpec.file).then((r) => {
      if (!r.ok) throw new Error(r.status);
      return r.arrayBuffer();
    }).then((b) => ctx.decodeAudioData(b)).then((b) => {
      spinBuf = b;
      ChargeSpec.soundLen = +b.duration.toFixed(3);
    }).catch(() => {
      A.events.spinFail = (A.events.spinFail || 0) + 1;
    });
  }
  let chargeVoice = null, chargeBellAt = 0;
  const chargeHz = (c) => noteHz(2, 1) * (1 + 1.35 * c);
  function startChargeVoice() {
    if (chargeVoice) return;
    loadSpin();
    if (spinBuf) {
      const t2 = ctx.currentTime + 0.01, bus = ctx.createGain();
      bus.gain.value = 0.5;
      bus.connect(master);
      const src = ctx.createBufferSource();
      src.buffer = spinBuf;
      src.connect(bus);
      src.start(t2);
      chargeVoice = { spin: true, bus, src, t0: t2 };
      A.last.chargeStart = +t2.toFixed(3);
      return;
    }
    const t = ctx.currentTime, o = ctx.createOscillator(), o2 = ctx.createOscillator(), o3 = ctx.createOscillator(), g = ctx.createGain();
    const tg = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    o.type = "sine";
    o2.type = "sine";
    o3.type = "sine";
    const f0 = chargeHz(0);
    o.frequency.value = f0;
    o2.frequency.value = f0 * 1.5;
    o3.frequency.value = f0 * 3.01;
    const gc = ctx.createGain();
    gc.gain.value = 0.35;
    const gs = ctx.createGain();
    gs.gain.value = 0.08;
    tg.gain.value = 0.72;
    lfo.frequency.value = 3.2;
    lg.gain.value = 0.22;
    lfo.connect(lg);
    lg.connect(tg.gain);
    g.gain.setValueAtTime(1e-4, t);
    g.gain.exponentialRampToValueAtTime(0.02, t + 0.18);
    o.connect(tg);
    o2.connect(gc);
    gc.connect(tg);
    o3.connect(gs);
    gs.connect(tg);
    tg.connect(g);
    g.connect(master);
    o.start(t);
    o2.start(t);
    o3.start(t);
    lfo.start(t);
    chargeVoice = { o, o2: o3, o2b: o2, lfo, g };
    chargeVoice.core = o2;
    chargeVoice.shim = o3;
    chargeVoice.lfoRate = lfo;
    chargeBellAt = t + 0.25;
  }
  function stopChargeVoice() {
    if (!chargeVoice || !ctx) {
      chargeVoice = null;
      return;
    }
    if (chargeVoice.spin) {
      const v = chargeVoice, t2 = ctx.currentTime, el = t2 - v.t0;
      chargeVoice = null;
      if (el >= ChargeSpec.total - 0.05) {
        A.last.chargeEnd = { at: +t2.toFixed(3), el: +el.toFixed(3), mode: "tail" };
        return;
      }
      const fade = ChargeSpec.fade;
      A.last.chargeEnd = { at: +t2.toFixed(3), el: +el.toFixed(3), mode: "fade" };
      v.bus.gain.cancelScheduledValues(t2);
      v.bus.gain.setValueAtTime(Math.max(1e-4, v.bus.gain.value), t2);
      v.bus.gain.exponentialRampToValueAtTime(1e-4, t2 + fade);
      try {
        v.src.stop(t2 + fade + 0.05);
      } catch {
      }
      setTimeout(() => {
        try {
          v.bus.disconnect();
        } catch {
        }
      }, (fade + 0.3) * 1e3);
      return;
    }
    const { o, o2, o2b, lfo, g } = chargeVoice, t = ctx.currentTime;
    chargeVoice = null;
    g.gain.cancelScheduledValues(t);
    g.gain.setTargetAtTime(1e-4, t, 0.06);
    for (const n of [o, o2, o2b, lfo]) n.stop(t + 0.35);
  }
  function chargeFullChime() {
    [2, 4, 6].forEach((d, i) => bell(noteHz(d, 2), 0.05, 0.45, i * 0.06));
    bell(noteHz(9, 2), 0.04, 0.9, 0.2);
  }
  function smashSound() {
    burst(2e3, 1.3, "bandpass", 0.2, 2e-3, 0.07);
    burst(750, 0.9, "bandpass", 0.26, 3e-3, 0.16, 0.012);
    tone(125, 52, 0.3, 4e-3, 0.26, "sine");
    burst(320, 0.7, "lowpass", 0.2, 0.01, 0.45, 0.05);
    for (let i = 0; i < 5; i++) {
      const t = 0.1 + i * 0.075 + Math.random() * 0.05, f = 150 + Math.random() * 120, k = 1 - i * 0.14;
      tone(f, f * 0.55, 0.13 * k, 3e-3, 0.09, "triangle", t);
      burst(900 + Math.random() * 500, 1.2, "bandpass", 0.05 * k, 3e-3, 0.05, t);
    }
  }
  function crateSound(kind) {
    const rustle = (n, p, w0 = 0) => {
      for (let i = 0; i < n; i++) burst(3200 + Math.random() * 2600, 0.7, "bandpass", p * (0.5 + Math.random() * 0.5), 0.012, 0.09 + Math.random() * 0.1, w0 + i * 0.045 + Math.random() * 0.03);
    };
    if (kind === 1) {
      burst(1400, 0.8, "bandpass", 0.22, 4e-3, 0.09);
      tone(190, 110, 0.16, 4e-3, 0.12, "sine");
      for (let i = 0; i < 3; i++) burst(1e3 + Math.random() * 600, 1, "bandpass", 0.1 * (1 - i * 0.25), 4e-3, 0.05, 0.06 + i * 0.06);
      rustle(4, 0.05, 0.08);
    } else if (kind === 2) {
      const f = 560 + Math.random() * 60;
      [1, 2.4, 3.9].forEach((m, i) => tone(f * m, f * m * 0.985, 0.075 / (1 + i), 2e-3, 0.28 - i * 0.07, "sine"));
      burst(2400, 1.4, "bandpass", 0.1, 2e-3, 0.04);
      tone(170, 95, 0.12, 4e-3, 0.1, "sine");
      rustle(4, 0.05, 0.07);
    } else {
      tone(210, 120, 0.15, 4e-3, 0.1, "sine");
      burst(1100, 1, "bandpass", 0.12, 4e-3, 0.06);
      rustle(7, 0.08, 0.02);
    }
  }
  const WOOD_VAR = [
    null,
    { p: 0.78, d: 1.5, g: 1, rat: 0 },
    { p: 1.12, d: 0.9, g: 1, rat: 0 },
    { p: 1.45, d: 0.7, g: 1.25, rat: 0 },
    { p: 1.9, d: 0.45, g: 1.2, rat: 2 }
  ];
  const woodV = () => WOOD_VAR[A.woodKind] || { p: 1, d: 1, g: 1, rat: 0 };
  const WOOD_HIT = {
    A: { modes: [[215, 0.6, 0.16], [322, 1, 0.13], [441, 0.35, 0.09], [592, 0.3, 0.07], [968, 0.12, 0.04]], lp: 2400, click: [1500, 1.2, 0.35, 0.012] },
    B: { modes: [[161, 0.55, 0.2], [215, 0.7, 0.18], [322, 1, 0.15], [441, 0.25, 0.1]], lp: 1100, click: [900, 0.8, 0.16, 0.014] }
  };
  const WOOD_HIT_GAIN = 0.25;
  function woodMode(dst, t0, f, amp, dec) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(f, t0);
    o.frequency.exponentialRampToValueAtTime(f * 0.97, t0 + dec);
    g.gain.setValueAtTime(1e-4, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 3e-3);
    g.gain.exponentialRampToValueAtTime(1e-4, t0 + 3e-3 + dec);
    o.connect(g);
    g.connect(dst);
    o.start(t0);
    o.stop(t0 + dec + 0.05);
  }
  function woodHitOne(kind, t0, v, level) {
    const H = WOOD_HIT[kind], g = ctx.createGain(), lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = H.lp * Math.min(1.6, v.p);
    lp.Q.value = 0.5;
    g.gain.value = WOOD_HIT_GAIN * level * v.g;
    g.connect(lp);
    lp.connect(master);
    for (const [f, a, d] of H.modes) woodMode(g, t0, f * v.p * (1 + (Math.random() - 0.5) * 0.03), a, d * v.d);
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = H.click[0] * v.p;
    bp.Q.value = H.click[1];
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(H.click[2], t0);
    cg.gain.exponentialRampToValueAtTime(1e-4, t0 + H.click[3] * v.d);
    s.connect(bp);
    bp.connect(cg);
    cg.connect(g);
    s.start(t0, Math.random() * 1.5, H.click[3] * v.d + 0.02);
  }
  function woodHit(level = 1, when = 0, v = woodV()) {
    const t0 = ctx.currentTime + when;
    woodHitOne("A", t0, v, level);
    if (Math.random() < 0.25) woodHitOne("B", t0 + 4e-3, v, level * 0.42);
    A.events.woodhit = (A.events.woodhit || 0) + 1;
  }
  function plankClop(roll) {
    const k = 0.6 + 0.4 * roll, v = woodV();
    woodHit(k, 0, v);
    for (let i = 0; i < v.rat; i++) woodHit(0.5 * k, 0.07 * (i + 1), v);
  }
  function airWhoosh(vy) {
    const k = Math.max(0.2, Math.min(1, Math.abs(vy) / 2)), t0 = ctx.currentTime, s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.Q.value = 0.8;
    f.frequency.setValueAtTime(900, t0);
    f.frequency.exponentialRampToValueAtTime(2600, t0 + 0.2);
    const g = ctx.createGain();
    env(g, t0, 0.05, 0.07 * k, 0.2);
    s.connect(f);
    f.connect(g);
    g.connect(master);
    s.start(t0, Math.random() * 1.5, 0.3);
    tone(noteHz(4, 1), noteHz(5, 1), 0.03 * k, 0.02, 0.16, "sine");
  }
  function uiClick(kind) {
    if (kind === "nav") {
      tone(noteHz(2, 2) * 1.02, noteHz(2, 2), 0.05, 2e-3, 0.07, "triangle");
    } else if (kind === "ok") {
      tone(noteHz(0, 2), noteHz(0, 2), 0.06, 3e-3, 0.12, "triangle");
      tone(noteHz(2, 2), noteHz(2, 2), 0.06, 3e-3, 0.2, "triangle", 0.06);
      tone(noteHz(4, 2), noteHz(4, 2), 0.025, 3e-3, 0.2, "sine", 0.06);
    } else {
      tone(noteHz(2, 2), noteHz(0, 2), 0.055, 3e-3, 0.16, "triangle");
      tone(noteHz(0, 1) * 2, noteHz(-2, 1) * 2, 0.03, 3e-3, 0.18, "sine", 0.05);
    }
  }
  function stingerUp() {
    const T = M?.T || TRACKS.level0;
    [0, 3, 7, 12].forEach((i, k) => {
      const f = mtof(T.root + 24 + i);
      tone(f, f, 0.1, 6e-3, 0.42, "sine", k * 0.07);
      tone(f * 2, f * 2, 0.03, 6e-3, 0.3, "sine", k * 0.07);
    });
  }
  function fanfare() {
    const T = M?.T || TRACKS.level0;
    [[0, 4, 7], [5, 9, 12], [7, 11, 14], [12, 16, 19]].forEach((ch, k) => ch.forEach((i) => {
      const f = mtof(T.root + 12 + i);
      tone(f, f, 0.07, 0.01, 0.55, "triangle", 0.12 + k * 0.2);
    }));
  }
  let stepAcc = 0, lastSurf = "grass";
  A.update = function(s) {
    if (!ctx || !s) return;
    const now = ctx.currentTime;
    A.surface = s.surface;
    A.woodKind = s.wood || 0;
    mixFromGame(s);
    if (chargeVoice) {
      if (!s.charging || s.paused) stopChargeVoice();
      else if (chargeVoice.spin) {
        chargeVoice.bus.gain.setTargetAtTime(0.42 + 0.2 * s.charge, now, 0.1);
        if (now >= chargeBellAt) chargeBellAt = 1e9;
      } else {
        const f = chargeHz(s.charge);
        chargeVoice.o.frequency.setTargetAtTime(f, now, 0.12);
        chargeVoice.core.frequency.setTargetAtTime(f * 1.5, now, 0.12);
        chargeVoice.shim.frequency.setTargetAtTime(f * 3.01, now, 0.12);
        chargeVoice.lfoRate.frequency.setTargetAtTime(3.2 + 6 * s.charge, now, 0.15);
        chargeVoice.g.gain.setTargetAtTime(0.02 + 0.03 * s.charge, now, 0.08);
        if (now >= chargeBellAt) {
          chargeBellAt = now + 0.6 - 0.3 * s.charge;
          bell(noteHz(Math.round(s.charge * 6) + [2, 4, 3, 5][Math.floor(Math.random() * 4)], 2), 0.018 + 0.02 * s.charge, 0.35);
        }
      }
    }
    const roll = s.grounded && s.alive && !s.paused ? Math.min(1, s.speed / 6) : 0;
    A.rollLevel = roll;
    if (s.surface !== lastSurf) {
      if (s.surface === "wood" && s.grounded && roll > 0.1) {
        A.events.plank = (A.events.plank || 0) + 1;
        plankClop(roll);
      }
      lastSurf = s.surface;
      stepAcc = 0;
    }
    for (const name of Object.keys(bed)) {
      const on = name === s.surface ? 1 : 0, b = bed[name];
      const peak = { grass: 0.17, gravel: 0.045, wood: 0.22, stone: 0.08 }[name];
      b.g.gain.setTargetAtTime(on * roll * roll * peak + on * roll * peak * 0.25, now, on ? 0.06 : 0.12);
      b.f.frequency.setTargetAtTime(b.freq * (0.75 + 0.7 * roll), now, 0.08);
    }
    if (roll > 0.04 && (s.surface === "gravel" || s.surface === "wood")) {
      stepAcc += s.speed * (s.dt || 0.016);
      const every = s.surface === "wood" ? 0.47 : 0.085;
      while (stepAcc >= every) {
        stepAcc -= every;
        A.events.step++;
        if (s.surface === "wood") {
          const v = woodV();
          woodHit(0.35 + 0.45 * roll, 0, v);
          if (Math.random() < 0.25) burst(1700 + Math.random() * 500, 7, "bandpass", 0.035 * roll, 0.01, 0.09);
        } else crunch((0.06 + 0.1 * roll) * (0.5 + Math.random() * 0.5));
      }
    } else stepAcc = 0;
  };
})();
