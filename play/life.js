"use strict";
(() => {
  if (window.Life && window.Life._booted) return;
  const clock = () => performance.now() / 1e3;
  const SPEED = 12;
  const smooth = (u) => u * u * (3 - 2 * u);
  const env = (s) => s <= 0 ? 0 : s < 0.6 ? smooth(s / 0.6) : s < 3.1 ? 1 : s < 6.1 ? smooth(1 - (s - 3.1) / 3) : 0;
  const Wind = window.Wind = {
    t: clock(),
    w: 0.25,
    gustX: -999,
    dirX: 1,
    gust: { x0: 0, t0: -1e9, amp: 0 },
    at(x, t) {
      if (t === void 0) t = clock();
      const bg = 0.25 + 0.15 * Math.sin(0.31 * t) + 0.1 * Math.sin(0.73 * t + 1.3), g = this.gust;
      return Math.min(1, bg + g.amp * env(t - g.t0 - (x - g.x0) / SPEED));
    },
    gustAt(x, t) {
      if (t === void 0) t = clock();
      const g = this.gust;
      return g.amp * env(t - g.t0 - (x - g.x0) / SPEED);
    }
  };
  const boot = setInterval(() => {
    const G = window.ClassicGame, B = window.BABYLON, scene = B && B.Engine && B.Engine.LastCreatedScene;
    if (!G || !G.ready || !G.actor || !scene || !window.alpsPines) return;
    clearInterval(boot);
    if (scene._lifeBooted) return;
    scene._lifeBooted = true;
    try {
      init(B, G, scene);
    } catch (e) {
      console.warn("life.js: " + e.message);
    }
  }, 120);
  function init(B, G, scene) {
    const V3 = B.Vector3, Q = B.Quaternion, M4 = B.Matrix;
    const hillAt = window.alpsPines.hillAt || ((x) => G.groundHeight(x) + 0.12);
    const trees = window.alpsPines.trees.filter((a) => Array.isArray(a) && a.length >= 5 && isFinite(a[0]));
    let seed = 20261130;
    const rnd = () => {
      seed |= 0;
      seed = seed + 1831565813 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    const R = (a, b) => a + rnd() * (b - a);
    const isLow = () => {
      const q = G.getQuality && G.getQuality();
      return !!(q && q.quality === "low");
    };
    const mat = new B.StandardMaterial("life-mat", scene);
    mat.disableLighting = true;
    mat.emissiveColor = new B.Color3(1, 1, 1);
    mat.diffuseColor = new B.Color3(0, 0, 0);
    mat.specularColor = new B.Color3(0, 0, 0);
    mat.backFaceCulling = false;
    function mkMesh(name, pos, idx, col, count) {
      const m = new B.Mesh(name, scene), vd = new B.VertexData();
      vd.positions = pos;
      vd.indices = idx;
      vd.normals = pos.map((_, i) => i % 3 === 2 ? -1 : 0);
      if (col) vd.colors = col;
      vd.applyToMesh(m);
      m.material = mat;
      m.isPickable = false;
      m.alwaysSelectAsActiveMesh = true;
      m.receiveShadows = false;
      m.metadata = { decoration: true, noshadow: true, life: true };
      const mats = new Float32Array(count * 16), cols = new Float32Array(count * 4);
      for (let i = 0; i < count; i++) {
        mats[i * 16] = mats[i * 16 + 5] = mats[i * 16 + 10] = mats[i * 16 + 15] = 1;
        cols.set([1, 1, 1, 1], i * 4);
      }
      m.thinInstanceSetBuffer("matrix", mats, 16, false);
      m.thinInstanceSetBuffer("color", cols, 4, false);
      m.thinInstanceCount = 0;
      m.setEnabled(false);
      return { m, mats, cols, n: count };
    }
    function lobe(P, I, C, cx, cy, rx, ry, k, c0, c1, c2) {
      const b = P.length / 3, N = 10;
      P.push(cx, cy, 0);
      C.push(...c0, 1);
      for (let r = 0; r < 2; r++) for (let i = 0; i < N; i++) {
        const a = i / N * Math.PI * 2, q = r ? 1 : 0.78;
        P.push(cx + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q * (1 + 0.12 * Math.cos(a * 2)), 0);
        C.push(...r ? c2 : c1, 1);
      }
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N;
        I.push(b, b + 1 + i, b + 1 + j);
        I.push(b + 1 + i, b + 1 + N + i, b + 1 + j);
        I.push(b + 1 + j, b + 1 + N + i, b + 1 + N + j);
      }
    }
    const cache = new Float32Array(16), _s = new V3(1, 1, 1), _t = new V3(), _q = new Q(), _m = new M4();
    function put(o, i, sx, sy, sz, yaw, pitch, roll, x, y, z) {
      _s.set(sx, sy, sz);
      _t.set(x, y, z);
      Q.RotationYawPitchRollToRef(yaw, pitch, roll, _q);
      M4.ComposeToRef(_s, _q, _t, _m);
      _m.copyToArray(o.mats, i * 16);
    }
    const hide = (o, i) => {
      const k = i * 16;
      o.mats[k] = o.mats[k + 5] = o.mats[k + 10] = 0;
    };
    const setCol = (o, i, r, g, b) => {
      o.cols[i * 4] = r;
      o.cols[i * 4 + 1] = g;
      o.cols[i * 4 + 2] = b;
      o.cols[i * 4 + 3] = 1;
    };
    const BN = 8, PAL = [[1, 1, 0.95], [1, 0.93, 0.38], [0.58, 0.74, 1], [0.97, 0.56, 0.22]];
    let bf;
    {
      const P = [], I = [], C = [];
      for (const s of [-1, 1]) {
        lobe(P, I, C, s * 0.55, 0.42, 0.55, 0.48, 0, [1, 1, 1], [0.95, 0.95, 0.95], [0.62, 0.62, 0.66]);
        lobe(P, I, C, s * 0.42, -0.4, 0.38, 0.4, 0, [1, 0.97, 0.9], [0.92, 0.92, 0.9], [0.6, 0.6, 0.62]);
        lobe(P, I, C, s * 0.62, 0.5, 0.12, 0.11, 0, [0.6, 0.6, 0.62], [0.7, 0.7, 0.72], [0.78, 0.78, 0.8]);
      }
      lobe(P, I, C, 0, 0, 0.07, 0.62, 0, [0.22, 0.2, 0.2], [0.26, 0.24, 0.24], [0.3, 0.28, 0.28]);
      bf = mkMesh("life-butterflies", P, I, C, BN);
    }
    const MC = 6, MP = 34;
    let mg;
    {
      const P = [0, 0, 0], I = [];
      for (let i = 0; i < 8; i++) {
        const q = i / 8 * Math.PI * 2;
        P.push(Math.cos(q) * 0.5, Math.sin(q) * 0.5, 0);
        I.push(0, 1 + i, 1 + (i + 1) % 8);
      }
      mg = mkMesh("life-midges", P, I, null, MC * MP);
      const mm = mat.clone("life-mat-midges");
      mm.alpha = 0.5;
      mm.disableDepthWrite = true;
      mg.m.material = mm;
    }
    let bd, bw, eg;
    {
      const P = [], I = [], C = [], g = (v) => [v, v, v];
      const tri = (a, b2, c, ga, gb, gc) => {
        const k = P.length / 3;
        P.push(...a, 0, ...b2, 0, ...c, 0);
        C.push(...g(ga), 1, ...g(gb), 1, ...g(gc), 1);
        I.push(k, k + 1, k + 2);
      };
      tri([-0.3, 0.03], [-0.3, -0.035], [-0.6, 0.085], 0.6, 0.6, 0.5);
      tri([-0.3, 0.03], [-0.3, -0.035], [-0.6, -0.075], 0.55, 0.55, 0.45);
      tri([-0.3, 0.03], [-0.3, -0.035], [-0.5, 0], 0.62, 0.62, 0.55);
      lobe(P, I, C, -0.02, 0, 0.36, 0.13, 0, g(0.55), g(0.5), g(0.42));
      lobe(P, I, C, 0, -0.05, 0.29, 0.08, 0, g(1), g(0.95), g(0.8));
      lobe(P, I, C, 0.32, 0.05, 0.105, 0.1, 0, g(0.52), g(0.48), g(0.42));
      lobe(P, I, C, 0.34, 0.01, 0.06, 0.045, 0, g(0.95), g(0.9), g(0.75));
      tri([0.405, 0.075], [0.41, 0.03], [0.485, 0.045], 0.35, 0.35, 0.32);
      bd = mkMesh("life-birds", P, I, C, 6);
    }
    {
      const P = [], I = [], C = [], S = 12;
      for (let i = 0; i <= S; i++) {
        const t = i / S, y = t, tipk = t > 0.8 ? Math.sqrt(Math.max(0.03, 1 - ((t - 0.8) / 0.2) ** 2)) : 1, ch = (0.26 - 0.15 * t) * tipk;
        const xl = 0.12 - 0.4 * Math.pow(t, 1.5) - (1 - tipk) * 0.05, xt = xl - ch, gl = 0.55 + 0.1 * t, gt = 0.82 - 0.14 * t;
        P.push(xl, y, 0, xt, y, 0);
        C.push(gl, gl, gl, 1, gt, gt, gt, 1);
      }
      for (let i = 0; i < S; i++) {
        const a = i * 2;
        I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
      bw = mkMesh("life-bird-wings", P, I, C, 12);
    }
    {
      const P = [], I = [], C = [], g = (v) => [v, v, v], S = 12;
      for (const sg of [-1, 1]) {
        const b0 = P.length / 3;
        for (let i = 0; i <= S; i++) {
          const t = i / S, tipk = t > 0.82 ? Math.sqrt(Math.max(0.04, 1 - ((t - 0.82) / 0.18) ** 2)) : 1, ch = (0.4 - 0.1 * t) * tipk;
          const xl = 0.17 - 0.07 * t - 0.1 * t * t * t - (1 - tipk) * 0.1, xt = xl - ch + 0.03 * Math.sin(t * Math.PI), gl = 0.62 - 0.12 * t, gt = 0.5 - 0.14 * t;
          P.push(xl, sg * (0.05 + 0.95 * t), 0, xt, sg * (0.05 + 0.95 * t), 0);
          C.push(gl, gl, gl, 1, gt, gt, gt, 1);
        }
        for (let i = 0; i < S; i++) {
          const a = b0 + i * 2;
          I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
        }
      }
      lobe(P, I, C, -0.47, 0, 0.2, 0.15, 0, g(0.6), g(0.55), g(0.42));
      lobe(P, I, C, 0, 0, 0.4, 0.095, 0, g(0.72), g(0.68), g(0.56));
      lobe(P, I, C, 0.39, 0, 0.085, 0.07, 0, g(1), g(0.95), g(0.85));
      eg = mkMesh("life-eagle", P, I, C, 1);
    }
    const birdsOff = () => {
      bd.m.setEnabled(false);
      bw.m.setEnabled(false);
      eg.m.setEnabled(false);
    };
    const LN = 16, LPAL = [[0.52, 0.62, 0.18], [0.8, 0.64, 0.16], [0.78, 0.4, 0.13], [0.4, 0.55, 0.16], [0.66, 0.5, 0.12]];
    let lf;
    {
      const P = [0, 0.012, 0], I = [], N = 12;
      for (let r = 1; r <= 2; r++) for (let i = 0; i < N; i++) {
        const a = i / N * Math.PI * 2, q = r / 2;
        P.push(Math.cos(a) * q * 0.5 * (1 + 0.2 * Math.cos(a)), 0.012 * (1 - q * q) * 0 + (r === 2 ? 0 : 0.012), Math.sin(a) * q * 0.28);
      }
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N;
        I.push(0, 1 + i, 1 + j);
        I.push(1 + i, 1 + N + i, 1 + j);
        I.push(1 + j, 1 + N + i, 1 + N + j);
      }
      lf = mkMesh("life-leaves", P, I, null, LN);
    }
    const enemies = [], solids = [];
    for (const m of scene.meshes) {
      if (m.metadata && m.metadata.life) continue;
      const isE = /^(spike|crate|chalet-kit-thistle|kit-thistle|chalet-kit-wall|PLACEHOLDER:cow-trampoline)/.test(m.name);
      const isS = /^(chalet-body|PLACEHOLDER:village|alps-rock-outcrop|chalet-mailbox|chalet-kit-shed|chalet-kit-rock)/.test(m.name);
      if (!isE && !isS) continue;
      m.computeWorldMatrix(true);
      const bb = m.getBoundingInfo().boundingBox, a = bb.minimumWorld, b = bb.maximumWorld;
      if (b.x - a.x > (isE ? 6 : 16)) continue;
      (isE ? enemies : solids).push([a.x, a.y, a.z, b.x, b.y, b.z]);
    }
    const distBox = (x, y, z, e) => {
      const dx = Math.max(e[0] - x, 0, x - e[3]), dy = Math.max(e[1] - y, 0, y - e[4]), dz = Math.max(e[2] - z, 0, z - e[5]);
      return Math.hypot(dx, dy, dz);
    };
    const anchors = [], rej = { t: 0, s: 0, e: 0 };
    for (let x = -8, k = 0; x < 178; x += R(0.5, 1), k++) {
      const z = R(3.3, 7.7), hy = hillAt(x);
      if (trees.some((t) => Math.hypot(x - t[0], z - t[1]) < 1.5 * Math.max(t[2] || 1, 0.8))) {
        rej.t++;
        continue;
      }
      if (solids.some((s) => x > s[0] - 1.6 && x < s[3] + 1.6 && z > s[2] - 1.6 && z < s[5] + 1.6)) {
        rej.s++;
        continue;
      }
      if (enemies.some((e) => distBox(x, hy + 0.8, z, e) < 6)) {
        rej.e++;
        continue;
      }
      anchors.push({ x, z, used: false });
    }
    const bushes = trees.filter((t) => t[4] === 4).map((t) => ({ x: t[0], z: t[1], s: t[2], used: false }));
    const leafy = trees.filter((t) => t[4] === 2 || t[4] === 5);
    const bfs = [];
    for (let i = 0; i < BN; i++) {
      const pal = PAL[i % 4], v = R(0.9, 1.08);
      bfs.push({ a: -1, p: 0, perch: 0, sw: R(1, 4), f: R(9, 12.5), ph: R(0, 6.28), alt: R(0.55, 1.1), r1: R(0.6, 1.1), r2: R(0.3, 0.6), w1: R(0.7, 1.3), w2: R(0.9, 1.7), w3: R(1.6, 2.5), p1: R(0, 6.28), p2: R(0, 6.28), p3: R(0, 6.28), sz: R(0.15, 0.22), lx: 0, ly: 0 });
      setCol(bf, i, pal[0] * v, pal[1] * v, pal[2] * v);
    }
    function pickAnchor(lo, hi) {
      let c = anchors.filter((a) => !a.used && a.x >= lo && a.x <= hi);
      if (!c.length) c = anchors.filter((a) => !a.used && a.x >= lo);
      if (!c.length) c = anchors.filter((a) => a.x >= lo && a.x <= hi + 10);
      return c.length ? c[rnd() * c.length | 0] : null;
    }
    function giveAnchor(b, lo, hi) {
      if (b.a) b.a.used = false;
      b.a = pickAnchor(lo, hi);
      if (b.a) b.a.used = true;
      b.p = 0;
      b.perch = 0;
      b.sw = clock() + R(2, 6);
    }
    const clouds = [];
    for (let c = 0; c < MC; c++) {
      const pts = [];
      for (let i = 0; i < MP; i++) pts.push({ a: R(0.9, 2.4), b: R(1, 2.6), c: R(0.7, 2), p: R(0, 6.28), q: R(0, 6.28), r: R(0, 6.28), sz: R(0.012, 0.022), j: R(5, 9) });
      clouds.push({ bush: null, pts, rad: R(0.2, 0.32), cx: 0, cy: 0, cz: 0, fx: 0, fy: 0, fz: 0, tf: 0, dur: 1, stay: 0, init: false, wp: R(0, 6.28) });
      for (let i = 0; i < MP; i++) {
        const v = 0.26 + 0.12 * rnd();
        setCol(mg, c * MP + i, v, v * 0.95, v * 0.82);
      }
    }
    const cowTargets = () => (window.alpsCows || []).map((cw) => ({ x: cw.cx + (cw.dir || 1) * 0.55 * cw.s * (rnd() < 0.6 ? 1 : -0.6), z: cw.m.position.z - 0.25, y: cw.m.position.y + cw.h * 0.15, s: 0.8, used: false, cow: cw }));
    function targetPos(b) {
      return b.cow ? [b.x, b.y, b.z] : [b.x, hillAt(b.x) + 0.9 + 0.35 * b.s, Math.max(3.3, b.z - 0.5)];
    }
    const _tp = [0, 0, 0];
    function targetPosR(b) {
      if (b.cow) {
        _tp[0] = b.x;
        _tp[1] = b.y;
        _tp[2] = b.z;
      } else {
        _tp[0] = b.x;
        _tp[1] = hillAt(b.x) + 0.9 + 0.35 * b.s;
        _tp[2] = Math.max(3.3, b.z - 0.5);
      }
      return _tp;
    }
    function giveBush(cl, lo, hi, now) {
      if (cl.bush) {
        cl.bush.used = false;
        if (cl.bush.cow) cl.bush.cow.flies = false;
      }
      const cows = cowTargets().filter((b) => b.x >= lo && b.x <= hi && !clouds.some((o) => o !== cl && o.bush && o.bush.cow === b.cow));
      let c = bushes.filter((b) => !b.used && b.x >= lo && b.x <= hi);
      if (cows.length && (rnd() < 0.5 || !c.length)) c = cows;
      cl.bush = c.length ? c[rnd() * c.length | 0] : null;
      if (!cl.bush) return;
      cl.bush.used = true;
      if (cl.bush.cow) cl.bush.cow.flies = true;
      const [x, y, z] = targetPos(cl.bush);
      if (!cl.init) {
        cl.cx = cl.fx = x;
        cl.cy = cl.fy = y;
        cl.cz = cl.fz = z;
        cl.init = true;
        cl.dur = 0.01;
      } else {
        cl.fx = cl.cx;
        cl.fy = cl.cy;
        cl.fz = cl.cz;
        cl.dur = Math.min(4, 1.6 + Math.abs(x - cl.cx) * 0.25);
      }
      cl.tf = now;
      cl.stay = now + cl.dur + R(4, 10);
    }
    const leaves = [];
    for (let i = 0; i < LN; i++) leaves.push({ st: 0, x: 0, y: 0, z: 0, ph: 0, sz: 0.18, t0: 0, yaw: 0, tilt: 0, rest: 0 });
    function spawnLeaf(hx, near) {
      const c = leafy.filter((t2) => t2[0] > hx - 5 && t2[0] < hx + 17);
      const l = leaves.find((q) => q.st === 0);
      if (!l || !c.length) return false;
      const t = c[rnd() * c.length | 0], s = t[2] || 1;
      l.st = 1;
      l.x = t[0] + R(-1, 1) * 0.9 * s;
      l.z = Math.max(3.5, t[1] + R(-0.5, 0.5));
      l.y = hillAt(t[0]) + R(2.1, 3.1) * s;
      l.ph = R(0, 6.28);
      l.sz = R(0.07, 0.12);
      l.rest = R(7, 12);
      l.yaw = R(0, 6.28);
      const k = LPAL[rnd() * LPAL.length | 0], v = R(0.88, 1.1);
      setCol(lf, leaves.indexOf(l), k[0] * v, k[1] * v, k[2] * v);
      return true;
    }
    const SWALLOW_Z = 17;
    const birds = { on: false, kind: 0, t0: 0, dur: 0, dir: 1, n: 0, x0: 0, nextAt: clock() + R(12, 25), pts: [] };
    function startBird(kind) {
      const b = birds;
      b.on = true;
      b.kind = kind || (rnd() < 0.62 ? 1 : 2);
      b.t0 = clock();
      b.dir = rnd() < 0.5 ? -1 : 1;
      b.pts = [];
      b.x0 = G.actor.position.x;
      if (b.kind === 1) {
        b.n = 3 + (rnd() * 3 | 0);
        b.dur = R(5.5, 7.5);
        for (let i = 0; i < b.n; i++) b.pts.push({ dx: -i * R(1.4, 2.4) * b.dir + R(-0.8, 0.8), dy: R(-1.2, 1.2), dz: R(-1.2, 1.2), ph: R(0, 6.28), f: R(8, 11), wob: R(1.2, 2.2), sz: R(0.42, 0.58) * 1.2 * 1.15 });
      } else {
        b.n = 1;
        b.dur = 30;
        b.pts.push({ ph: R(0, 6.28) });
      }
      window.GameAudio?.bird?.(b.kind);
    }
    let nextSong = clock() + R(8, 20), colUp = false, lastHx = G.actor.position.x, lastT = clock(), initDone = false, nextGust = clock() + R(7, 13), nextLeaf = clock() + 2, leafBurst = 0;
    function reset(hx) {
      for (const a of anchors) a.used = false;
      for (const b of bushes) b.used = false;
      for (const b of bfs) {
        b.a = null;
      }
      for (const b of bfs) giveAnchor(b, hx - 5, hx + 17);
      for (const cw of window.alpsCows || []) cw.flies = false;
      const now0 = clock();
      for (const c of clouds) {
        c.bush = null;
      }
      for (const c of clouds) giveBush(c, hx - 6, hx + 22, now0);
      for (const l of leaves) l.st = 0;
      birds.on = false;
      birdsOff();
      birds.nextAt = clock() + R(12, 25);
      initDone = true;
    }
    function flies(t, hx, low) {
      const nc = low ? 2 : MC;
      mg.m.setEnabled(true);
      mg.m.thinInstanceCount = nc * MP;
      for (let c = 0; c < nc; c++) {
        const cl = clouds[c];
        if (cl.bush && (cl.bush.x < hx - 13 || cl.bush.x > hx + 30)) {
          cl.init = false;
          giveBush(cl, hx + 6 + c * 3, hx + 30, t);
        } else if (cl.bush && t > cl.stay) giveBush(cl, Math.max(hx - 6, cl.bush.x - 9), cl.bush.x + 9, t);
        if (!cl.bush) giveBush(cl, hx - 4, hx + 40, t);
        if (cl.bush) {
          const tp = targetPosR(cl.bush), tx = tp[0], ty = tp[1], tz = tp[2], f = Math.min(1, (t - cl.tf) / cl.dur), e = f * f * (3 - 2 * f), arc = Math.sin(f * Math.PI) * 0.5;
          cl.cx = cl.fx + (tx - cl.fx) * e + 0.25 * Math.sin(t * 0.37 + cl.wp);
          cl.cy = cl.fy + (ty - cl.fy) * e + arc + 0.12 * Math.sin(t * 0.53 + cl.wp * 2);
          cl.cz = cl.fz + (tz - cl.fz) * e + 0.15 * Math.sin(t * 0.29 + cl.wp);
        }
        const rr = cl.rad * (1 + 0.25 * Math.sin(t * 0.8 + cl.wp));
        const wv = cl.bush ? Wind.at(cl.cx, t) * 0.35 : 0, mgm = mg.mats, pts = cl.pts;
        for (let i = 0; i < MP; i++) {
          const k = (c * MP + i) * 16, p = pts[i];
          if (!cl.bush) {
            mgm[k] = 0;
            continue;
          }
          const jt = 0.03 * Math.sin(t * p.j * 3.1 + p.r);
          const x = cl.cx + (Math.sin(t * p.a + p.p) + 0.4 * Math.sin(t * p.a * 2.7 + p.q)) * rr + wv + jt;
          const y = cl.cy + Math.sin(t * p.b + p.q) * rr * 0.7 + 0.03 * Math.cos(t * p.j * 2.3 + p.p);
          const z = Math.max(3.3, cl.cz + Math.sin(t * p.c + p.r) * rr);
          mgm[k] = mgm[k + 5] = mgm[k + 10] = p.sz;
          mgm[k + 12] = x;
          mgm[k + 13] = y;
          mgm[k + 14] = z;
          mgm[k + 15] = 1;
        }
      }
      mg.m.thinInstanceBufferUpdated("matrix");
    }
    function butterflies(t, dt, hx, low) {
      const nb = low ? 3 : BN;
      bf.m.setEnabled(true);
      bf.m.thinInstanceCount = nb;
      for (let i = 0; i < nb; i++) {
        const b = bfs[i];
        if (b.a && (b.a.x < hx - 13 || b.a.x > hx + 30)) giveAnchor(b, hx + 17, hx + 30);
        if (!b.a) giveAnchor(b, hx + 6, hx + 30);
        if (!b.a) {
          hide(bf, i);
          continue;
        }
        if (t > b.sw) {
          b.perch = b.perch ? 0 : 1;
          b.sw = t + (b.perch ? R(2.5, 5) : R(5, 10));
        }
        b.p += (b.perch - b.p) * (1 - Math.exp(-dt * 1.7));
        const a = b.a, fl = 1 - b.p, wv = Wind.at(a.x, t);
        const ox = (Math.sin(t * b.w1 + b.p1) * b.r1 + Math.sin(t * b.w1 * 2.3 + b.p2) * 0.35) * fl + wv * 0.5 * fl;
        const oz = Math.sin(t * b.w2 + b.p2) * b.r2 * fl, x = a.x + ox, z = Math.max(2.8, a.z + oz);
        const gy = hillAt(x), fy = gy + b.alt + 0.28 * Math.sin(t * b.w3 + b.p3) + 0.12 * Math.sin(t * b.w3 * 3.1 + b.p1);
        const y = Math.max(gy + 0.25, fy) * fl + (gy + 0.17) * b.p;
        const vx = (x - b.lx) / dt, vy = (y - b.ly) / dt;
        b.lx = x;
        b.ly = y;
        b.ph += dt * (b.f * fl + 1.3 * b.p);
        const flap = fl * (0.16 + 0.84 * Math.abs(Math.cos(b.ph * Math.PI))) + b.p * (0.28 + 0.22 * Math.sin(b.ph * Math.PI * 2));
        const sz = b.sz;
        put(bf, i, sz * flap, sz, sz, Math.max(-0.5, Math.min(0.5, vx * 0.25)) * fl, 0, -Math.max(-0.4, Math.min(0.4, vx * 0.12)) * fl + 0.1 * Math.sin(b.ph * 3), x, y + sz * 0.5, z);
      }
      bf.m.thinInstanceBufferUpdated("matrix");
    }
    scene.onBeforeRenderObservable.add(() => {
      const t = clock(), dt = Math.min(0.1, Math.max(1e-3, t - lastT));
      lastT = t;
      const hx = G.actor.position.x, low = isLow();
      Wind.t = t;
      if (!initDone || Math.abs(hx - lastHx) > 14) reset(hx);
      lastHx = hx;
      if (t >= nextGust) {
        Wind.gust.x0 = hx - 28;
        Wind.gust.t0 = t;
        Wind.gust.amp = R(0.7, 1);
        nextGust = t + R(18, 40);
        leafBurst = 3.2;
      }
      Wind.gustX = Wind.gust.x0 + SPEED * (t - Wind.gust.t0);
      Wind.w = Wind.at(hx, t);
      butterflies(t, dt, hx, low);
      flies(t, hx, low);
      let anyLeaf = false;
      if (low) {
        for (let i = 0; i < LN; i++) if (leaves[i].st) {
          leaves[i].st = 0;
          hide(lf, i);
        }
      } else {
        if (t > nextLeaf) {
          spawnLeaf(hx);
          nextLeaf = t + R(2.2, 4.2);
        }
        if (leafBurst > 0) {
          leafBurst -= dt;
          if (rnd() < dt * 4) spawnLeaf(hx);
        }
        for (let i = 0; i < LN; i++) {
          const l = leaves[i];
          if (!l.st) {
            hide(lf, i);
            continue;
          }
          anyLeaf = true;
          if (l.x < hx - 15) {
            l.st = 0;
            hide(lf, i);
            continue;
          }
          let sc = l.sz;
          if (l.st === 1) {
            const wv = Wind.at(l.x, t);
            l.x += (0.2 + wv * 2.4 + 0.45 * Math.sin(t * 2.7 + l.ph)) * dt;
            l.z = Math.max(3.4, l.z + 0.25 * Math.sin(t * 2.1 + l.ph * 2) * dt);
            l.y -= (0.62 + 0.18 * Math.sin(t * 3.3 + l.ph)) * dt;
            const gy = hillAt(l.x) + 0.03;
            if (l.y <= gy) {
              l.y = gy;
              l.st = 2;
              l.t0 = t;
              l.tilt = Math.atan2(hillAt(l.x + 0.3) - hillAt(l.x - 0.3), 0.6);
            }
            const roll = Math.sin(t * 2.4 + l.ph) * 1, pitch = Math.cos(t * 1.9 + l.ph * 1.7) * 0.9;
            put(lf, i, sc, sc, sc, l.yaw + t * 1.6, pitch, roll, l.x, l.y, l.z);
          } else {
            const age = t - l.t0;
            if (age > l.rest) sc *= Math.max(0, 1 - (age - l.rest) / 1.6);
            if (age > l.rest + 1.6) {
              l.st = 0;
              hide(lf, i);
              continue;
            }
            put(lf, i, sc, sc, sc, l.yaw, 0, -l.tilt + 0.08, l.x, l.y, l.z);
          }
        }
        lf.m.setEnabled(anyLeaf);
        lf.m.thinInstanceCount = LN;
        lf.m.thinInstanceBufferUpdated("matrix");
        lf.m.thinInstanceBufferUpdated("color");
      }
      if (low) lf.m.setEnabled(false);
      if (t > nextSong) {
        const ok = window.GameAudio?.birdsong?.(1);
        nextSong = t + (ok ? R(28, 75) : 4);
      }
      if (low) {
        birds.on = false;
        birdsOff();
      } else {
        if (!birds.on && t > birds.nextAt && hx > 3) startBird(0);
        if (birds.on) {
          const u = (t - birds.t0) / birds.dur;
          if (u >= 1) {
            birds.on = false;
            birds.nextAt = t + R(25, 50);
            birdsOff();
          } else {
            const sw = birds.kind === 1;
            bd.m.setEnabled(sw);
            bd.m.thinInstanceCount = 6;
            bw.m.setEnabled(sw);
            bw.m.thinInstanceCount = 12;
            eg.m.setEnabled(!sw);
            eg.m.thinInstanceCount = 1;
            const gyAt = (x) => hillAt(x);
            const eN = Math.min(u, 1 - u) / 0.18, eS = eN >= 1 ? 0 : 1 - eN * eN * (3 - 2 * eN), xoff = (hx - birds.x0) * eS;
            for (let i = 0; i < 6; i++) hide(bd, i);
            for (let i = 0; i < 12; i++) hide(bw, i);
            const wings = (i, x, y, z, sz, dir, stroke, L, roll, tint) => {
              put(bw, 2 * i, sz * dir, sz * L * stroke, sz, 0, 0, roll, x + dir * 0.06 * sz, y + 0.06 * sz, z - 0.03);
              setCol(bw, 2 * i, tint[0], tint[1], tint[2]);
              put(bw, 2 * i + 1, sz * dir * 0.9, sz * L * 0.86 * stroke, sz, 0, 0, roll, x + dir * 0.13 * sz, y + 0.065 * sz, z + 0.05);
            };
            if (birds.kind === 1) {
              const dir = birds.dir, base = dir > 0 ? -24 + 52 * u : 28 - 52 * u, gy = gyAt(birds.x0 + base + xoff);
              for (let i = 0; i < birds.n; i++) {
                const p = birds.pts[i];
                const ph = t * p.f * 3.5 + p.ph, fl = Math.sin(ph), g = (() => {
                  const q = Math.max(0, Math.min(1, (Math.sin(t * 0.9 + p.ph) + 0.6) / 0.4));
                  return q * q * (3 - 2 * q);
                })();
                const beat = 0.22 + 0.78 * Math.sin(ph + 0.45 * Math.cos(ph)), stroke = 0.16 + (beat - 0.16) * g, roll = Math.sin(t * p.wob + p.ph) * 0.1 * dir;
                const x = birds.x0 + base + xoff + p.dx, y = gy + 3 + 1.4 * Math.sin(Math.PI * u) + p.dy + Math.sin(t * p.wob + p.ph) * 0.45 - 0.04 * p.sz * fl * g, z = SWALLOW_Z + p.dz;
                const tint = [0.4, 0.44, 0.6];
                put(bd, i, p.sz * dir, p.sz, p.sz, 0, 0, roll, x, y, z);
                setCol(bd, i, tint[0], tint[1], tint[2]);
                wings(i, x, y, z, p.sz, dir, stroke, 0.9, roll, tint);
              }
            } else {
              const fade = Math.min(1, u * 8, (1 - u) * 8), cx = birds.x0 + xoff + (birds.dir > 0 ? -22 + 44 * u : 22 - 44 * u), gy = gyAt(cx), w = t * 0.42, ph0 = birds.pts[0].ph;
              const vx = birds.dir * 44 / birds.dur + 6.5 * 0.42 * Math.cos(w + ph0), dir = Math.max(-1, Math.min(1, vx / 0.9));
              const x = cx + 6.5 * Math.sin(w + ph0), y = gy + 5.6 + 0.9 * Math.cos(w + ph0) + Math.sin(t * 0.3) * 0.8, z = 20 + 2.5 * Math.cos(w + ph0);
              const vz = -2.5 * 0.42 * Math.sin(w + ph0), psi = Math.atan2(vz, vx), cs = Math.cos(psi), sn = Math.sin(psi), E = 0.46 + 0.06 * Math.sin(w + ph0), sz = 1.15 * fade, bank = 1 - 0.1 * Math.cos(w + ph0 + 0.6);
              const m = eg.mats;
              m[0] = cs * sz;
              m[1] = -E * sn * sz;
              m[2] = 0;
              m[3] = 0;
              m[4] = -sn * sz * bank;
              m[5] = -E * cs * sz * bank;
              m[6] = 0;
              m[7] = 0;
              m[8] = 0;
              m[9] = 0;
              m[10] = sz;
              m[11] = 0;
              m[12] = x;
              m[13] = y;
              m[14] = z;
              m[15] = 1;
              setCol(eg, 0, 0.46, 0.34, 0.23);
              eg.m.thinInstanceBufferUpdated("matrix");
              eg.m.thinInstanceBufferUpdated("color");
            }
            bd.m.thinInstanceBufferUpdated("matrix");
            bd.m.thinInstanceBufferUpdated("color");
            bw.m.thinInstanceBufferUpdated("matrix");
            bw.m.thinInstanceBufferUpdated("color");
          }
        }
      }
      if (!colUp) {
        colUp = true;
        bf.m.thinInstanceBufferUpdated("color");
        mg.m.thinInstanceBufferUpdated("color");
      }
    });
    window.Life = {
      _booted: true,
      debugBird(kind) {
        startBird(kind || 1);
      },
      debugGust() {
        nextGust = 0;
      },
      debugLeaves(n) {
        for (let i = 0; i < (n || 8); i++) spawnLeaf(G.actor.position.x);
      },
      stats() {
        return { rej, anchors: anchors.length, enemies: enemies.length, solids: solids.length, bushes: bushes.length, leafy: leafy.length };
      },
      _anchors: anchors
    };
  }
  window.Life = window.Life || { _booted: false };
  if (window.Life) window.Life._booted = false;
})();
