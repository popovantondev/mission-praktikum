"use strict";
(() => {
  const DIR = "assets/cow_r8/";
  const A = { rig: null, tex: null, texKind: null, mats: [], loading: false, ready: false, waiters: [], want: "hi" };
  const all = [];
  let shMat = null, shBase = null;
  function lowNow() {
    const G = window.ClassicGame, q = G && G.getQuality && G.getQuality();
    return !!(q && q.quality === "low") || !!(window.MPDevice && window.MPDevice.phone) || /[?&]lowcow=1/.test(location.search);
  }
  function loadRig(cb) {
    if (A.rig) return cb();
    A.waiters.push(cb);
    if (A.loading) return;
    A.loading = true;
    fetch(DIR + "rig.json").then((r) => r.json()).then((r) => {
      A.rig = r;
      A.waiters.splice(0).forEach((w) => w());
    }).catch((e) => console.warn("cow_r8.js: rig.json", e));
  }
  function setTexture(scene, B, kind) {
    if (A.texKind === kind || A.pending === kind) return;
    A.pending = kind;
    const t = new B.Texture(DIR + "atlas_" + kind + ".png", scene, true, true, B.Texture.BILINEAR_SAMPLINGMODE, () => {
      const old = A.tex;
      A.tex = t;
      A.texKind = kind;
      A.pending = null;
      t.hasAlpha = true;
      for (const m of A.mats) {
        m.diffuseTexture = t;
        m.emissiveTexture = t;
      }
      if (old) old.dispose();
      A.ready = true;
      for (const c of all) {
        if (A.rig.anim && c.frame < 0) c.fi = A.rig.anim[c.variant % A.rig.anim.length].loop.from;
        c.frame = c.fi;
        uv(c);
        c.m.setEnabled(true);
      }
    });
    t.hasAlpha = true;
    A.tmpTex = t;
  }
  function uv(c) {
    const R = A.rig, g = R[A.texKind], n = R.total || R.frames, cols = g.cols, rows = Math.ceil(n / cols), f = c.fi;
    const col = f % cols, row = Math.floor(f / cols), u0 = col / cols, u1 = (col + 1) / cols, v1 = 1 - row / rows, v0 = 1 - (row + 1) / rows, e = 4e-4;
    const d = [u0 + e, v0 + e, u1 - e, v0 + e, u1 - e, v1 - e, u0 + e, v1 - e];
    c.m.updateVerticesData(c.B.VertexBuffer.UVKind, d);
  }
  function makeShadowMat(scene, B) {
    if (shMat) return shMat;
    const dt = new B.DynamicTexture("cow-shadow-tex", { width: 128, height: 64 }, scene, true), g = dt.getContext();
    const gr = g.createRadialGradient(64, 32, 2, 64, 32, 62);
    gr.addColorStop(0, "rgba(10,20,5,0.85)");
    gr.addColorStop(0.65, "rgba(10,20,5,0.6)");
    gr.addColorStop(1, "rgba(10,20,5,0)");
    g.save();
    g.scale(1, 0.5);
    g.translate(0, 32);
    g.fillStyle = gr;
    g.fillRect(0, -32, 128, 128);
    g.restore();
    dt.update();
    dt.hasAlpha = true;
    shMat = new B.StandardMaterial("cow-shadow-r8", scene);
    shMat.diffuseTexture = dt;
    shMat.useAlphaFromDiffuseTexture = true;
    shMat.disableLighting = true;
    shMat.emissiveColor = new B.Color3(0, 0, 0);
    shMat.specularColor = new B.Color3(0, 0, 0);
    shMat.zOffset = -2;
    return shMat;
  }
  const HOOF = { uR: 32.5 / 256, uF: 153.5 / 256, vB: 1.5 / 162 };
  function create(scene, B, hillAt, o) {
    const s = o.s || 1, seed = o.seed || 1, dir = o.dir || 1, z = o.z || 7.25, x = o.x, tn = o.tint || [1, 1, 1], gnd = o.ground || ((xx) => hillAt(xx));
    const w = 1.75 * s, h = w * 162 / 256;
    const xr = x + dir * (HOOF.uR - 0.5) * w, xf = x + dir * (HOOF.uF - 0.5) * w, yr = gnd(xr, z), yf = gnd(xf, z), k = Math.max(-0.62, Math.min(0.62, (yf - yr) / (xf - xr)));
    const yc = yr + k * (x - xr) - HOOF.vB * h - 0.015 * s + h * 0.5 + (o.lift || 0), kl = k * dir * w * 0.5;
    const m = B.MeshBuilder.CreatePlane("purple-cow-" + x, { width: w, height: h, updatable: true }, scene);
    m.updateVerticesData(B.VertexBuffer.PositionKind, [-w / 2, -h / 2 - kl, 0, w / 2, -h / 2 + kl, 0, w / 2, h / 2 + kl, 0, -w / 2, h / 2 - kl, 0]);
    m.refreshBoundingInfo();
    m.isPickable = false;
    m.scaling.x = dir;
    m.position.set(x, yc, z);
    m.freezeWorldMatrix();
    const mt = new B.StandardMaterial("cow-r8-" + all.length, scene);
    mt.disableLighting = true;
    mt.specularColor = new B.Color3(0, 0, 0);
    mt.backFaceCulling = false;
    mt.fogEnabled = true;
    mt.useAlphaFromDiffuseTexture = true;
    mt.transparencyMode = B.Material.MATERIAL_ALPHATESTANDBLEND;
    mt.alphaCutOff = 0.35;
    mt.emissiveColor = new B.Color3(1.7 * tn[0], 1.7 * tn[1], 1.7 * tn[2]);
    m.material = mt;
    A.mats.push(mt);
    m.setEnabled(false);
    let rs = seed * 7919 % 2147483647;
    const rnd = () => (rs = rs * 48271 % 2147483647) / 2147483647;
    const c = {
      m,
      B,
      cx: x,
      cz: z,
      s,
      w,
      h,
      dir,
      seed,
      rnd,
      variant: o.variant === void 0 ? all.length : o.variant,
      fi: 0,
      frame: -1,
      ph: rnd() * 2,
      rate: (0.9 + rnd() * 0.2) * (o.far ? 0.7 : 1),
      flies: false,
      mat: mt,
      mute: !!o.mute,
      far: !!o.far,
      k,
      hoof: [[xr, yr], [xf, yf]]
    };
    const sl = Math.atan(k), gy = yr + k * (x - xr);
    if (!shBase) {
      shBase = B.MeshBuilder.CreateGround("cowshade-base", { width: 1, height: 1 }, scene);
      shBase.material = makeShadowMat(scene, B);
      shBase.isPickable = false;
      shBase.isVisible = false;
    }
    const sh = shBase.createInstance("cowshade-" + x);
    sh.isPickable = false;
    sh.scaling.set(w * 0.95, 1, w * 0.32);
    sh.rotation.z = sl;
    sh.position.set(x + 0.05 * w, gy + 0.03, z + 0.05);
    sh.freezeWorldMatrix();
    sh.alwaysSelectAsActiveMesh = true;
    c.sh = sh;
    c.slope = sl;
    all.push(c);
    loadRig(() => {
      setTexture(scene, B, lowNow() ? "lo" : "hi");
    });
    hook(scene, B);
    return c;
  }
  let hooked = false;
  function hook(scene, B) {
    if (hooked) return;
    hooked = true;
    let chk = 0;
    scene.onBeforeRenderObservable.add(() => {
      if (!A.rig) return;
      const eng = scene.getEngine(), dt = Math.min(0.1, eng.getDeltaTime() / 1e3), G = window.ClassicGame, bx = G && G.actor ? G.actor.position.x : 0;
      if ((chk += dt) > 0.5) {
        chk = 0;
        const want = lowNow() ? "lo" : "hi";
        if (want !== A.texKind && want !== A.pending) setTexture(scene, B, want);
      }
      if (!A.ready || G && (G.paused || !G.running)) return;
      const R = A.rig;
      for (const c of all) {
        const an = R.anim ? R.anim[c.variant % R.anim.length] : { loop: { from: 0, count: R.frames }, fps: R.fps, moo: R.moo }, n = an.loop.count, per = 2 * (n - 1), moo = an.moo;
        const dx = Math.abs(c.cx - bx);
        if (moo && !c.mute && dx < 24 && G && G.alive !== false && window.GameAudio && window.GameAudio.moo) {
          if (c.mooT === void 0) c.mooT = 6 + c.rnd() * 14;
          if ((c.mooT -= dt) <= 0) {
            c.mooT = 20 + c.rnd() * 20;
            const dur = window.GameAudio.moo(c.seed, 0.55 * Math.pow(1 - dx / 24, 1.5));
            if (dur > 0) c.mooE = {
              t0: performance.now() / 1e3 + 0.02 + (window.GameAudio.diag?.()?.lat || 0),
              dur
              /* рот — по настоящему времени, как у овцы (27.12) */
            };
          }
        }
        if (c.mooE) {
          const e = c.mooE;
          e.u = performance.now() / 1e3 - e.t0;
          const sm = (v) => {
            v = Math.max(0, Math.min(1, v));
            return v * v * (3 - 2 * v);
          };
          c.mouth = sm((e.u - 0.02) / 0.2) * sm((e.dur - e.u) / 0.22);
          if (e.u > e.dur + 0.1) {
            c.mooE = null;
            c.mouth = 0;
          }
        } else c.mouth = 0;
        if (Math.abs(c.cx - bx) > 34) continue;
        c.ph = (c.ph + dt * an.fps * c.rate / per * 1) % 1;
        let f;
        {
          const p = Math.floor(c.ph * per);
          f = an.loop.from + (p < n ? p : per - p);
        }
        if (moo && c.mouth > 0.02) f = moo.from + Math.round(c.mouth * (moo.count - 1));
        if (f !== c.fi || c.frame < 0) {
          c.fi = f;
          c.frame = f;
          uv(c);
        }
      }
    });
  }
  window.CowR8 = { create, all, stats: () => ({ tex: A.texKind, ready: A.ready, cows: all.length, frames: A.rig && A.rig.frames }) };
})();
