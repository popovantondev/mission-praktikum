"use strict";
(() => {
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, Number.isFinite(v) ? v : 0));
  const smooth = (v) => {
    v = clamp(v);
    return v * v * (3 - 2 * v);
  };
  const TAU = Math.PI * 2;
  const pulse = (t, start, attack, hold, release) => smooth((t - start) / attack) * smooth((start + attack + hold + release - t) / release);
  const DIR = "assets/sheep_v4/";
  const BLEAT_ENV = [0.12, 0.14, 0.16, 0.11, 0.09, 0.12, 0.09, 0.18, 0.19, 0.18, 0.3, 0.59, 0.96, 0.92, 0.95, 0.98, 0.95, 0.93, 0.92, 0.96, 0.97, 1, 1, 0.92, 0.89, 0.9, 0.88, 0.84, 0.86, 0.84, 0.87, 0.84, 0.79, 0.8, 0.82, 0.85, 0.79, 0.82, 0.82, 0.74, 0.73, 0.67, 0.83, 0.68, 0.7, 0.56, 0.32, 0.28, 0.25, 0.45, 0.16, 0.11, 0.12, 0.17, 0.2, 0.16, 0.09, 0.01], BLEAT_HZ = 25;
  const bleatLevel = (u) => {
    const k = u * BLEAT_HZ, i = Math.floor(k);
    if (i < 0 || i >= BLEAT_ENV.length - 1) return 0;
    return BLEAT_ENV[i] + (BLEAT_ENV[i + 1] - BLEAT_ENV[i]) * (k - i);
  };
  const A = { rig: null, img: {}, ready: false, loading: false, waiters: [] };
  const all = [];
  function load(cb) {
    if (A.ready) return cb();
    A.waiters.push(cb);
    if (A.loading) return;
    A.loading = true;
    fetch(DIR + "rig.json").then((r) => r.json()).then((rig) => {
      A.rig = rig;
      const names = { body: "body.png", head: "head.png", earL: "ear_l.png", earR: "ear_r.png" };
      for (const k of Object.keys(rig.atlases)) names[k] = rig.atlases[k].file;
      let left = Object.keys(names).length;
      for (const [k, f] of Object.entries(names)) {
        const im = new Image();
        im.onload = () => {
          (window.createImageBitmap ? createImageBitmap(im).catch(() => im) : Promise.resolve(im)).then((bm) => {
            A.img[k] = bm;
            if (!--left) {
              A.ready = true;
              api.ready = true;
              A.waiters.splice(0).forEach((w) => w());
            }
          });
        };
        im.onerror = () => console.warn("sheep.js: \u043D\u0435 \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u043B\u0441\u044F", f);
        im.src = DIR + f;
      }
    }).catch((e) => console.warn("sheep.js: rig.json", e));
  }
  function makeComposer(W, H) {
    const mk = () => {
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      return c;
    };
    const head = mk(), body = mk(), hc = head.getContext("2d"), bc = body.getContext("2d");
    const tmp = document.createElement("canvas"), tc = tmp.getContext("2d"), mix = document.createElement("canvas"), mc = mix.getContext("2d");
    const rig = A.rig, im = A.img;
    function patch(c, name, v, strength = 1) {
      v = clamp(v);
      strength = clamp(strength);
      if (!v && name !== "chew" || !strength) return;
      const a = rig.atlases[name], [x, y, w, h] = a.box, k = v * (a.count - 1), lo = Math.floor(k), hi = Math.min(lo + 1, a.count - 1), f = k - lo;
      tmp.width = w;
      tmp.height = h;
      tc.globalCompositeOperation = "lighter";
      for (const [id, al] of [[lo, 1 - f], [hi, f]]) {
        if (al <= 0) continue;
        tc.globalAlpha = al;
        tc.drawImage(im[name], id % a.columns * w, Math.floor(id / a.columns) * h, w, h, 0, 0, w, h);
      }
      if (strength < 1) {
        mix.width = w;
        mix.height = h;
        mc.globalCompositeOperation = "lighter";
        mc.globalAlpha = 1 - strength;
        mc.drawImage(c.canvas, x, y, w, h, 0, 0, w, h);
        mc.globalAlpha = strength;
        mc.drawImage(tmp, 0, 0);
        c.clearRect(x, y, w, h);
        c.drawImage(mix, x, y);
      } else {
        c.clearRect(x, y, w, h);
        c.drawImage(tmp, x, y);
      }
    }
    const rot = (c, p, a) => {
      c.translate(p[0], p[1]);
      c.rotate(a * Math.PI / 180);
      c.translate(-p[0], -p[1]);
    };
    return function render(ctx, p) {
      hc.clearRect(0, 0, W, H);
      hc.drawImage(im.head, 0, 0);
      const s = clamp(p.surprise), m = clamp(p.mouth), q = clamp(p.chew) * (1 - m) * (1 - s);
      if (q > 1e-3) patch(hc, "chew", p.chewPhase, q);
      patch(hc, "blink", p.blink);
      if (p.mouthOver) {
        patch(hc, "surprise", s, s);
        patch(hc, "mouth", m, m);
      } else {
        patch(hc, "mouth", m, m);
        patch(hc, "surprise", s, s);
      }
      bc.clearRect(0, 0, W, H);
      bc.drawImage(im.body, 0, 0);
      patch(bc, "breath", p.breath);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(body, 0, 0);
      const L = rig.limits;
      ctx.save();
      rot(ctx, rig.head_pivot, clamp(p.head, L.head[0], L.head[1]) + (p.headBase || 0));
      ctx.save();
      rot(ctx, rig.ear_pivots["4"], clamp(p.right, L.right_ear[0], L.right_ear[1]));
      ctx.drawImage(im.earR, 0, 0);
      ctx.restore();
      ctx.drawImage(head, 0, 0);
      ctx.save();
      rot(ctx, rig.ear_pivots["3"], clamp(p.left, L.left_ear[0], L.left_ear[1]));
      ctx.drawImage(im.earL, 0, 0);
      ctx.restore();
      ctx.restore();
    };
  }
  const mul = (seed) => {
    let s = seed * 2654435761 >>> 0 || 1;
    return () => {
      s ^= s << 13;
      s >>>= 0;
      s ^= s >>> 17;
      s ^= s << 5;
      s >>>= 0;
      return s / 4294967296;
    };
  };
  const R = (S, a, b) => a + S.rnd() * (b - a);
  const ev = (e, t) => e ? e.amp * pulse(t, e.t0, e.at, e.hold, e.rel) : 0;
  const alive = (e, t) => e && t < e.t0 + e.at + e.hold + e.rel;
  const slew = (cur, target, dt, up, down) => {
    const rate = target > cur ? up : down;
    const d = target - cur, st = dt / rate;
    return Math.abs(d) <= st ? target : cur + Math.sign(d) * st;
  };
  function bleatLogic(S, t, ad, vis) {
    if (ad > S.RB + 3) {
      S.bleatAt = 0;
      return;
    }
    if (!S.bleatAt && S.bleatNext > 0 && !S.bleatE && ad < S.RB && t >= S.bleatNext) S.bleatAt = t;
    if (!S.bleatAt || t < S.bleatAt || !vis || S.bleatE) return;
    const vol = 0.12 + 0.6 * Math.pow(clamp(1 - ad / (S.RB + 6)), 1.3), A2 = window.GameAudio, res = A2 && A2.bleat ? A2.bleat(vol) : null;
    S.bleatAt = 0;
    S.bleatNext = t + R(S, 30, 60);
    S.bleatE = { t0: performance.now() / 1e3 + (res ? res.lat : 0.02), dur: res ? res.dur : 2.3 };
    api.log.push({ at: +(performance.now() / 1e3).toFixed(3), t: +t.toFixed(2), ad: +ad.toFixed(2), vol: +vol.toFixed(2), sound: !!res, alert: S.alertOn });
    if (api.log.length > 50) api.log.shift();
  }
  function step(S, dt, bx, vis) {
    S.t += dt;
    const t = S.t, P = S.P;
    const dx = S.x - bx, ad = Math.abs(dx);
    if (!S.alertOn && S.armed && ad < S.RA && dx > -S.RA * 0.5) {
      S.alertOn = true;
      S.armed = false;
      S.alertT0 = t;
    }
    if (S.alertOn && t - S.alertT0 > 2.2 && (ad > S.RB || dx < -S.RB * 0.6)) S.alertOn = false;
    if (S.alertOn && t === S.alertT0 && t >= S.bleatNext) S.bleatAt = t + R(S, 0.7, 1.1);
    bleatLogic(S, t, ad, vis);
    if (!S.alertOn && !S.armed && ad > S.RB + 3) S.armed = true;
    S.surprise = slew(S.surprise, S.alertOn ? 1 - 0.35 * (S.bleatE ? 1 : 0) : 0, dt, 0.45, 0.8);
    if (S.grazing) {
      S.chewWant = true;
      S.chewNext = t + 1e9;
    } else if (t > S.chewNext) {
      if (S.chewWant) {
        S.chewWant = false;
        S.chewNext = t + R(S, 2, 6);
      } else {
        S.chewWant = true;
        S.chewNext = t + R(S, 4, 9);
      }
    }
    S.chewAmp = slew(S.chewAmp, S.chewWant && !S.alertOn ? 1 : 0, dt, 0.8, 0.9);
    S.chewPh = (S.chewPh + dt / 1.6) % 1;
    if (!S.blinkE && t > S.blinkNext) {
      S.blinkE = { t0: t, at: 0.105, hold: 0.035, rel: 0.16, amp: 1 };
      S.blinkNext = t + (S.rnd() < 0.15 ? 0.45 : R(S, 3, 8));
    }
    if (S.blinkE && !alive(S.blinkE, t)) S.blinkE = null;
    if (!alive(S.earLE, t) && t > S.earLNext) {
      S.earLE = { t0: t, at: R(S, 0.16, 0.25), hold: R(S, 0.07, 0.1), rel: R(S, 0.45, 0.6), amp: (S.rnd() < 0.5 ? -1 : 1) * R(S, 2.8, 3.3) };
      S.earLNext = t + R(S, 3, 7);
    }
    if (!alive(S.earRE, t) && t > S.earRNext) {
      S.earRE = { t0: t, at: R(S, 0.2, 0.23), hold: R(S, 0.07, 0.1), rel: R(S, 0.5, 0.6), amp: (S.rnd() < 0.5 ? -1 : 1) * R(S, 2.1, 3) };
      S.earRNext = t + R(S, 3.5, 7.5);
    }
    if (!alive(S.headE, t) && t > S.headNext) {
      S.headE = { t0: t, at: R(S, 0.8, 1.1), hold: R(S, 0.4, 0.5), rel: R(S, 1.3, 1.5), amp: (S.rnd() < 0.5 ? -1 : 1) * R(S, 1.4, 1.7) };
      S.headNext = t + R(S, 4, 9);
    }
    const nast = performance.now() / 1e3, dn = Math.min(0.1, nast - (S.nast || nast));
    S.nast = nast;
    let mt = 0;
    if (S.bleatE) {
      const u = nast - S.bleatE.t0 + 0.07;
      if (u > S.bleatE.dur + 0.3) S.bleatE = null;
      else mt = 0.95 * Math.pow(clamp((bleatLevel(u) - 0.12) / 0.88), 0.85);
    }
    S.mouthV = slew(S.mouthV || 0, mt, dn, 0.07, 0.08);
    const sup = S.surprise;
    P.surprise = sup;
    P.mouth = S.mouthV;
    P.mouthOver = S.mouthV > 1e-3 && sup > 1e-3;
    P.chewPhase = S.chewPh;
    P.chew = S.chewAmp;
    P.blink = ev(S.blinkE, t) * (1 - sup);
    P.breath = 0.5 - 0.5 * Math.cos(TAU * t / 4 + S.breathPh);
    const calm = 1 - 0.85 * sup;
    P.headBase = S.grazing ? 7 * (1 - sup) : 0;
    P.left = ev(S.earLE, t) * calm - 3.2 * sup;
    P.right = ev(S.earRE, t) * calm + 3.2 * sup;
    P.head = ev(S.headE, t) * calm;
  }
  function create(scene, B, o) {
    const seed = o.seed || 1, s = o.s || 1, dir = o.dir || 1;
    const sz = () => A.rig.size;
    const h = 1.25 * s, w = h * 375 / 512;
    const m = B.MeshBuilder.CreatePlane("sheep-" + all.length, { width: w, height: h }, scene);
    m.isPickable = false;
    m.scaling.x = dir;
    m.position.set(o.x, o.y + h * 0.5 - 0.02 * s + (o.lift || 0), o.z);
    m.freezeWorldMatrix();
    const S = { m, x: o.x, seed, rnd: null, t: 0, P: { head: 0, left: 0, right: 0, breath: 0, chew: 0, chewPhase: 0, blink: 0, mouth: 0, surprise: 0 }, composer: null, dt: null, ctx: null, acc: 0, rendered: false };
    S.rnd = mul(seed);
    S.t = S.rnd() * 16;
    S.breathPh = S.rnd() * TAU;
    S.chewPh = S.rnd();
    S.chewWant = S.rnd() < 0.5;
    S.chewNext = S.t + R(S, 1, 5);
    S.blinkNext = S.t + R(S, 0.5, 5);
    S.earLNext = S.t + R(S, 0.5, 4);
    S.earRNext = S.t + R(S, 1, 5);
    S.headNext = S.t + R(S, 1, 6);
    S.grazing = !!o.graze;
    if (S.grazing) {
      S.chewWant = true;
      S.blinkNext = S.t + R(S, 1, 3);
    }
    S.surprise = 0;
    S.chewAmp = S.chewWant ? 1 : 0;
    S.alertOn = false;
    S.armed = true;
    S.bleatAt = 0;
    S.bleatNext = 0;
    S.bleatE = null;
    S.mouthV = 0;
    S.RA = R(S, 9, 12);
    S.RB = S.RA + R(S, 3, 4);
    S.phase = S.rnd();
    const mat = new B.StandardMaterial("sheep-mat-" + all.length, scene);
    mat.disableLighting = true;
    mat.specularColor = new B.Color3(0, 0, 0);
    mat.backFaceCulling = false;
    mat.fogEnabled = true;
    const tone = 1.12 + (S.rnd() - 0.5) * 0.16;
    mat.emissiveColor = new B.Color3(tone, tone * (1 - 0.01 * S.rnd()), tone * (1 - 0.03 * S.rnd()));
    mat.transparencyMode = B.Material.MATERIAL_ALPHATESTANDBLEND;
    mat.alphaCutOff = 0.3;
    m.material = mat;
    S.mat = mat;
    m.setEnabled(false);
    if (!create.shMat) {
      const dt = new B.DynamicTexture("sheep-shadow-tex", { width: 128, height: 64 }, scene, true), g = dt.getContext();
      const gr = g.createRadialGradient(64, 32, 2, 64, 32, 62);
      gr.addColorStop(0, "rgba(10,20,5,0.8)");
      gr.addColorStop(0.65, "rgba(10,20,5,0.55)");
      gr.addColorStop(1, "rgba(10,20,5,0)");
      g.save();
      g.scale(1, 0.5);
      g.translate(0, 32);
      g.fillStyle = gr;
      g.fillRect(0, -32, 128, 128);
      g.restore();
      dt.update();
      dt.hasAlpha = true;
      const sm = new B.StandardMaterial("sheep-shadow", scene);
      sm.diffuseTexture = dt;
      sm.useAlphaFromDiffuseTexture = true;
      sm.disableLighting = true;
      sm.emissiveColor = new B.Color3(0, 0, 0);
      sm.specularColor = new B.Color3(0, 0, 0);
      sm.zOffset = -2;
      create.shMat = sm;
    }
    S.sh = B.MeshBuilder.CreateGround("sheep-shadow-" + all.length, { width: w * 0.8, height: w * 0.3 }, scene);
    S.sh.material = create.shMat;
    S.sh.isPickable = false;
    S.sh.rotation.z = o.slope || 0;
    S.sh.position.set(o.x + 0.05 * w, o.y + 0.03, o.z + 0.05);
    S.sh.freezeWorldMatrix();
    load(() => {
      const [W, H] = A.rig.size;
      S.dt = new B.DynamicTexture("sheep-tex-" + seed, { width: W, height: H }, scene, false, B.Texture.BILINEAR_SAMPLINGMODE);
      S.dt.hasAlpha = true;
      S.ctx = S.dt.getContext();
      S.composer = makeComposer(W, H);
      mat.diffuseTexture = S.dt;
      mat.emissiveTexture = S.dt;
      mat.useAlphaFromDiffuseTexture = true;
      step(S, 0, o.x - 1e3, false);
      S.composer(S.ctx, S.P);
      S.dt.update(true);
      S.rendered = true;
      m.setEnabled(true);
    });
    all.push(S);
    hook(scene, B);
    return S;
  }
  let hooked = false;
  function hook(scene, B) {
    if (hooked) return;
    hooked = true;
    scene.onBeforeRenderObservable.add(() => {
      const eng = scene.getEngine(), dt = Math.min(0.1, eng.getDeltaTime() / 1e3), G = window.ClassicGame, bx = G && G.actor ? G.actor.position.x : 0;
      const paused = !!(G && (G.paused || !G.running)), q = G && G.getQuality && G.getQuality(), low = !!(q && q.quality === "low");
      const period = low ? 1 / 10 : 1 / 15;
      for (const S of all) {
        if (!S.rendered) continue;
        const near = Math.abs(S.x - bx) < 40;
        if (!near) {
          S.wasFar = true;
          continue;
        }
        if (paused) continue;
        const d = S.wasFar ? 0 : dt;
        S.wasFar = false;
        const vis = !!(scene.activeCamera && S.m.isEnabled() && scene.activeCamera.isInFrustum(S.m));
        step(S, d, bx, vis);
        S.acc += d;
        if (S.acc >= (S.mouthV > 1e-3 ? low ? 1 / 15 : 1 / 30 : period)) {
          S.acc = 0;
          S.composer(S.ctx, S.P);
          S.dt.update(true);
        }
      }
    });
  }
  const api = window.SheepV4 = { create, all, ready: false, log: [] };
})();
