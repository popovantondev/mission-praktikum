"use strict";
(() => {
  const sin = Math.sin, cos = Math.cos, PI = Math.PI, abs = Math.abs;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const sstep = (t) => {
    t = clamp(t, 0, 1);
    return t * t * (3 - 2 * t);
  };
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const rng = (seed) => {
    let a = seed * 2654435761 >>> 0;
    return () => {
      a = a + 1831565813 >>> 0;
      let t = a;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  };
  const hash = (x, y) => {
    const s = sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const vnoise = (x, y) => {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  };
  function spline(pts, k) {
    const n = pts.length, out = [];
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i + n - 1) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      for (let j = 0; j < k; j++) {
        const t = j / k, t2 = t * t, t3 = t2 * t, f = (c) => 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3);
        out.push([f(0), f(1)]);
      }
    }
    return out;
  }
  const area = (p) => {
    let s = 0;
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length];
      s += a[0] * b[1] - b[0] * a[1];
    }
    return s / 2;
  };
  const inside = (poly, x, y) => {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if (a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  };
  const ell = (cx, cy, rx, ry, n = 8, rot = 0) => Array.from({ length: n }, (_, i) => {
    const a = i / n * PI * 2, x = cos(a) * rx, y = sin(a) * ry;
    return [cx + x * cos(rot) - y * sin(rot), cy + x * sin(rot) + y * cos(rot)];
  });
  const blob = (cx, cy, rx, ry, rot, a, b, n = 10) => Array.from({ length: n }, (_, j) => {
    const t = j / n * PI * 2, rr = 1 + 0.2 * sin(2 * t + a) + 0.13 * sin(3 * t + b), x = cos(t) * rx * rr, y = sin(t) * ry * rr;
    return [cx + x * cos(rot) - y * sin(rot), cy + x * sin(rot) + y * cos(rot)];
  });
  const CREAM = [0.97, 0.95, 0.91];
  function paint(base, t) {
    const sh = mix([base[0] * 0.66, base[1] * 0.72, base[2] * 0.84], [0.2, 0.45, 0.46], 0.28), li = mix([Math.min(1, base[0] * 1.1 + 0.03), Math.min(1, base[1] * 1.12 + 0.03), Math.min(1, base[2] * 1.04 + 0.02)], [0.97, 0.76, 0.86], 0.26);
    return t < 0.5 ? mix(sh, base, t / 0.5) : mix(base, li, (t - 0.5) / 0.5);
  }
  const outlineOf = (base) => mix(base.map((v) => v * 0.5), [0.3, 0.13, 0.33], 0.55);
  const RINGS = [1, 0.5];
  function addShape(buf, ctrl, o) {
    let bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9;
    for (const p of ctrl) {
      bx0 = Math.min(bx0, p[0]);
      bx1 = Math.max(bx1, p[0]);
      by0 = Math.min(by0, p[1]);
      by1 = Math.max(by1, p[1]);
    }
    const dim = Math.max(bx1 - bx0, by1 - by0), seg0 = o.seg || 22, seg = dim < 0.04 ? Math.min(seg0, 12) : dim < 0.07 ? Math.min(seg0, 18) : seg0;
    let poly = spline(ctrl, Math.max(1, Math.ceil(seg / ctrl.length)));
    if (area(poly) < 0) poly.reverse();
    let cx = 0, cy = 0;
    for (const p of poly) {
      cx += p[0];
      cy += p[1];
    }
    cx /= poly.length;
    cy /= poly.length;
    if (o.clip) {
      const c0 = o.center || [cx, cy], np = poly.length;
      const edge = poly.map((p) => {
        if (inside(o.clip, p[0], p[1])) return 1;
        let lo = 0, hi = 1;
        for (let it = 0; it < 14; it++) {
          const m = (lo + hi) / 2;
          if (inside(o.clip, c0[0] + (p[0] - c0[0]) * m, c0[1] + (p[1] - c0[1]) * m)) lo = m;
          else hi = m;
        }
        return lo * 0.97;
      });
      let f = edge.slice();
      for (let it = 0; it < 4; it++) {
        for (let pass = 0; pass < 3; pass++) f = f.map((v, i) => (f[(i + np - 1) % np] + 2 * v + f[(i + 1) % np]) / 4);
        f = f.map((v, i) => Math.min(v, edge[i] * (it < 3 ? 1 : 0.995)));
      }
      poly = poly.map((p, i) => [c0[0] + (p[0] - c0[0]) * f[i], c0[1] + (p[1] - c0[1]) * f[i]]);
    }
    const n = poly.length;
    let y0 = 1e9, y1 = -1e9;
    for (const p of poly) {
      y0 = Math.min(y0, p[1]);
      y1 = Math.max(y1, p[1]);
    }
    const sd = o.seed || 0, dk = o.dark || 1, z = o.z || 0, gb = o.gradBox, yo = o.yOff || 0, mu = o.mul || 1;
    const colAt = (x, y) => {
      let t = o.flat !== void 0 ? o.flat : gb ? clamp((y + yo - gb[0]) / (gb[1] - gb[0]), 0, 1) : y1 > y0 ? (y - y0) / (y1 - y0) : 0.5;
      if (o.flat === void 0) t = 0.5 + (t - 0.5) * (o.gk ?? 0.62);
      let c = paint(o.base, t);
      if (o.cool) c = mix(c, [c[0] * 0.62, c[1] * 0.78, c[2] * 0.98], o.cool);
      const nz = 1 + 0.06 * (vnoise(x * 13 + sd, y * 13 - sd) - 0.5) * 2, m = dk * nz * mu;
      return [c[0] * m, c[1] * m, c[2] * m];
    };
    const V = (x, y, c) => {
      buf.pos.push(x, y, z);
      buf.nor.push(0, 0, -1);
      buf.col.push(c[0], c[1], c[2], 1);
      return buf.pos.length / 3 - 1;
    };
    const quad = (a, b, c, d) => buf.idx.push(a, b, c, a, c, d);
    if (o.outline) {
      const oc = o.outline.col || outlineOf(o.base), w = o.outline.w, outer = [], edge = [];
      let arc = 0;
      for (let i = 0; i < n; i++) {
        const a = poly[(i + n - 1) % n], b = poly[(i + 1) % n], p = poly[i];
        arc += Math.hypot(p[0] - a[0], p[1] - a[1]);
        let tx = b[0] - a[0], ty = b[1] - a[1];
        const l = Math.hypot(tx, ty) || 1;
        tx /= l;
        ty /= l;
        const top = clamp(-tx, 0, 1);
        let f = (0.75 + 0.5 * vnoise(arc * 22 + sd, 3.7 + sd)) * (1 - 0.6 * top);
        if (top > 0.3 && vnoise(arc * 8 + sd * 1.7, 9.1) > 0.44) f *= 0.03;
        const ww = w * f, c = mix(oc, paint(o.base, 0.85), 0.5 * top * top);
        outer.push(V(p[0] + ty * ww, p[1] - tx * ww, c));
        edge.push(V(p[0], p[1], c));
      }
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        quad(outer[i], outer[j], edge[j], edge[i]);
      }
    }
    const rs = o.rings || RINGS, rings = [];
    for (let r = 0; r < rs.length; r++) rings.push(poly.map((p) => {
      const x = cx + (p[0] - cx) * rs[r], y = cy + (p[1] - cy) * rs[r];
      const c = colAt(x, y), k = r === 0 ? 0.95 : 1;
      return V(x, y, [c[0] * k, c[1] * k, c[2] * k]);
    }));
    const cv = V(cx, cy, colAt(cx, cy));
    for (let r = 0; r + 1 < rings.length; r++) for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(rings[r][i], rings[r][j], rings[r + 1][j], rings[r + 1][i]);
    }
    const last = rings[rings.length - 1];
    for (let i = 0; i < n; i++) buf.idx.push(last[i], last[(i + 1) % n], cv);
    return poly;
  }
  const newBuf = () => ({ pos: [], nor: [], col: [], idx: [] });
  function crescent(bx, by, len, w0, fx, fy, N = 7) {
    const c = Array.from({ length: N + 1 }, (_, i) => {
      const t = i / N;
      return [bx + fx(t) * len, by + fy(t) * len, t];
    }), L = [], R = [];
    c.forEach((q, i) => {
      const a = c[Math.max(0, i - 1)], b = c[Math.min(N, i + 1)];
      let tx = b[0] - a[0], ty = b[1] - a[1];
      const l = Math.hypot(tx, ty) || 1;
      tx /= l;
      ty /= l;
      const w = w0 * (1 - 0.8 * q[2] * q[2] * (3 - 2 * q[2])) * 0.5 + 4e-3;
      L.push([q[0] - ty * w, q[1] + tx * w]);
      R.push([q[0] + ty * w, q[1] - tx * w]);
    });
    const e = c[N], d = [L[N][0] - R[N][0], L[N][1] - R[N][1]], tp = [e[0] + (e[0] - c[N - 1][0]) * 0.35, e[1] + (e[1] - c[N - 1][1]) * 0.35];
    return L.concat([tp], R.reverse());
  }
  function makeParams(seed) {
    const r = rng(seed * 7919 + 13), R = (a, b) => a + (b - a) * r(), pick = (a) => a[Math.floor(r() * a.length) % a.length];
    const P = { seed, scale: R(0.86, 1.14), L: R(0.76, 1.08), H: R(0.92, 1.3), Lt: R(0.44, 0.56), Ln: R(0.42, 0.5), hs: R(0.94, 1.1), hornS: R(0.85, 1.3), earS: R(0.9, 1.15), tailL: R(0.9, 1.2), sag: R(0.7, 1.5) };
    const A = [0.56, 0.49, 0.65], Bc = [0.47, 0.48, 0.66], C = [0.73, 0.52, 0.6], w1 = r(), w2 = r(), br = R(0.92, 1.08);
    let coat = mix(mix(A, Bc, w1), C, w2 * w2).map((v) => clamp(v * br, 0, 0.85));
    const lum = coat[0] * 0.3 + coat[1] * 0.59 + coat[2] * 0.11;
    P.coat = coat.map((v) => v + (lum - v) * 0.18);
    P.collar = pick([[0.66, 0.3, 0.3], [0.28, 0.46, 0.56], [0.74, 0.5, 0.22], [0.36, 0.52, 0.34]]);
    P.gold = pick([[0.95, 0.76, 0.22], [0.9, 0.66, 0.2], [0.97, 0.82, 0.36]]);
    P.horned = r() < 0.72;
    P.lightMuzzle = r() < 0.45;
    P.blaze = r() < 0.5;
    P.socks = r() < 0.35;
    P.neckSpot = r() < 0.5;
    const spots = [], ns = 2 + (r() < 0.5 ? 1 : 0);
    for (let tries = 0; spots.length < ns && tries < 80; tries++) {
      const sp = { x: R(-0.4, 0.36) * P.L, dy: R(0.06, 0.42) * P.H, rx: R(0.11, 0.2), k: R(0.55, 0.95), rot: R(-0.5, 0.5), a: R(0, 6), b: R(0, 6) };
      if (spots.every((q) => ((sp.x - q.x) / ((sp.rx + q.rx) * 1.25)) ** 2 + ((sp.dy - q.dy) / ((sp.rx * sp.k + q.rx * q.k) * 1.25)) ** 2 > 1)) spots.push(sp);
    }
    P.spots = spots;
    P.anim = { off: R(0, 40), period: R(19.5, 24), bellDelay: R(0, 1) };
    P.ph = R(0, 6.28);
    return P;
  }
  const TG = 8.5, T_RAISE = 1.2, T_CHEW = 3.2, W0 = TG + T_RAISE + T_CHEW, WD = 2.6, TURN0 = W0 + WD + 0.4, TURN = 0.8, LS = TURN0 + TURN + 0.2, T_LOWER = 1.2;
  const AW = 0.26, PHI = 2 * PI;
  const gint = (f) => {
    const m = Math.floor((f + PI / 2) / PI);
    return 2 * m + sin(f - m * PI);
  };
  const STATES = { graze: 1, lookup: 4.4, raise: TG + 0.9, chew: TG + T_RAISE + 1.6, walk: W0 + 0.95, walk2: W0 + 1.65, turnA: TURN0 + 0.24, turn: TURN0 + 0.4, turnB: TURN0 + 0.58, lower: LS + 0.6 };
  function cow2d(seed) {
    const B = window.BABYLON, P = makeParams(seed);
    const self = { seed, params: P, meshes: [], verts: 0, chimes: 0, root: null, name: "cow2d-" + seed };
    const L = P.L, H = P.H, Lt = P.Lt, Y0 = Lt - 0.12, Lu = Lt * 0.52, Ll = Lt * 0.48, Ln = P.Ln, hs = P.hs;
    const SX = 0.35 * L, SY = Y0 + 0.31 * H;
    const BY0 = -0.05 * H, BY1 = 0.43 * H;
    let nodes = null, mat = null, scene = null, opt = null, frozen = false, shadow = null, pivot = null, frontOn = false, grass = null;
    const sim = { th: 0, w: 0, lastT: null, prevHb: null, prevV: null, ax: 0, lastChime: -9, lastX: null, vroot: 0 };
    self.timeFor = (state, extra = 0) => P.anim.period * 3 - P.anim.off + (STATES[state] ?? 0) + extra;
    self.stateTimes = STATES;
    self.addTo = (sc, o = {}) => {
      scene = sc;
      opt = o;
      const far = !!o.far, base = P.coat, dark = base.map((v) => v * 0.86);
      mat = o.material || sc._cow2dMat;
      if (!mat) {
        mat = new B.StandardMaterial("cow2d-mat", sc);
        mat.diffuseColor = B.Color3.Black();
        mat.specularColor = B.Color3.Black();
        mat.emissiveColor = B.Color3.White();
        mat.disableLighting = true;
        mat.backFaceCulling = false;
        sc._cow2dMat = mat;
      }
      if (o.shadow !== false && window.Shadow2d) shadow = window.Shadow2d.create(sc, { name: self.name + "-shadow", groundAt: (x, z) => o.groundAt ? o.groundAt(x, z) : o.y || 0, maxPts: far ? 10 : 14 });
      const reg = (node, poly, mp) => {
        if (!shadow) return;
        const op = typeof mp === "number" ? { maxPts: mp } : Object.assign({}, mp || {});
        if (far && op.maxPts) op.maxPts = Math.min(op.maxPts, 10);
        shadow.addPart(node, poly, op);
      };
      const patch = (cx, cz, rx, rz, y) => ell(0, 0, rx, rz, 16).map((q) => [cx + q[0], y, cz + q[1]]);
      const ellH = (cx, cy, cz, ax, az, n = 16) => Array.from({ length: n }, (_, i) => {
        const a = i / n * PI * 2;
        return [cx + cos(a) * ax, cy, cz + sin(a) * az];
      });
      const OL = (w, col) => far ? null : { w, col };
      const mk = (name, par, x, y, z) => {
        const t = new B.TransformNode(self.name + "-" + name, sc);
        t.parent = par;
        t.position.set(x, y, z);
        return t;
      };
      const toMesh = (name, buf, node) => {
        const m = new B.Mesh(self.name + "-" + name, sc), vd = new B.VertexData();
        vd.positions = buf.pos;
        vd.normals = buf.nor;
        vd.colors = buf.col;
        vd.indices = buf.idx;
        vd.applyToMesh(m);
        m.material = mat;
        m.isPickable = false;
        m.parent = node;
        m.alwaysSelectAsActiveMesh = true;
        self.meshes.push(m);
        self.verts += buf.pos.length / 3;
        return m;
      };
      const S = P.seed, CR = P.lightMuzzle ? [0.97, 0.88, 0.86] : [0.94, 0.72, 0.76], NOSE = [0.93, 0.55, 0.62];
      const root = mk("root", null, o.x || 0, o.y || 0, o.z || 0);
      self.root = root;
      const torso = mk("torso", root, 0, 0, 0);
      const bodyNode = mk("body", torso, 0, Y0, 0);
      let bodyPoly;
      {
        const b = newBuf(), s = P.sag;
        const bodyC = [[-0.28, 0.03], [-0.1, -0.045 * s], [0.1, -0.05 * s], [0.3, -0.01], [0.43, 0.08], [0.465, 0.24], [0.4, 0.375], [0.2, 0.395], [0, 0.385], [-0.2, 0.39], [-0.355, 0.43], [-0.47, 0.385], [-0.515, 0.25], [-0.47, 0.1]].map((p) => [p[0] * L, p[1] * H]);
        if (!far) addShape(b, ell(-0.2 * L, 0, 0.07, 0.05, 8), { base: [0.96, 0.72, 0.76], z: 6e-3, seed: S + 1, outline: OL(4e-3), seg: 18, rings: [1, 0.5] });
        bodyPoly = addShape(b, bodyC, { base, z: 0, seed: S, outline: OL(6e-3), seg: 56, gradBox: [BY0, BY1] });
        const gb = [BY0, BY1];
        if (!far) {
          const j = S % 5 * 0.01;
          [{ cx: 0.05 * L, cy: 0.32 * H, rx: 0.3 * L, ry: 0.06 * H, rot: -0.03, mul: 1, flat: 0.86 }, { cx: -0.02 * L, cy: 0.06 * H, rx: 0.27 * L, ry: 0.06 * H, rot: 0.02, mul: 0.9, flat: 0.12 }, { cx: -0.31 * L, cy: (0.24 + j) * H, rx: 0.09 * L, ry: 0.13 * H, rot: 0.3, mul: 0.95, flat: 0.32 }].forEach((st, i) => addShape(b, blob(st.cx, st.cy, st.rx, st.ry, st.rot, S + i, S * 0.3 + i), { base, z: -4e-4 * (i + 1), seed: S + 5 + i, clip: bodyPoly, center: [st.cx, st.cy], seg: 40, rings: [1, 0.5], flat: st.flat, mul: st.mul }));
        }
        P.spots.slice(0, far ? 2 : 4).forEach((sp, i) => {
          addShape(b, blob(sp.x, sp.dy, sp.rx, sp.rx * sp.k, sp.rot, sp.a, sp.b), { base: CREAM, z: -18e-4 - 2e-4 * i, seed: S + 10 + i, clip: bodyPoly, center: [sp.x, sp.dy], seg: 48, rings: [1, 0.5], gradBox: gb, gk: 0.4 });
        });
        toMesh("body", b, bodyNode);
        reg(bodyNode, ellH(-0.03 * L, -0.02 * H, 0, 0.42 * L, 0.17, 20), { maxPts: 20, soft: 0.16, alpha: 0.4 });
      }
      const tl = 0.12 * P.tailL, tailNode = mk("tail", torso, -0.49 * L, Y0 + 0.31 * H, -0.01), tailB = mk("tailB", tailNode, 0, -tl, 5e-4), tuftNode = mk("tuft", tailB, 0, -tl * 0.95, 5e-4);
      {
        let b = newBuf(), poly = addShape(b, [[-0.013, 0.015], [0, 0.019], [0.013, 0.015], [0.012, -tl * 0.5], [9e-3, -tl * 1.05], [0, -tl * 1.1], [-9e-3, -tl * 1.05], [-0.012, -tl * 0.5]], { base: dark, seed: S + 20, outline: OL(35e-4), seg: 24, rings: [1, 0.5] });
        toMesh("tail", b, tailNode);
        b = newBuf();
        poly = addShape(b, [[-0.011, 0.012], [0, 0.015], [0.011, 0.012], [0.01, -tl * 0.5], [7e-3, -tl * 1], [0, -tl * 1.05], [-7e-3, -tl * 1], [-0.01, -tl * 0.5]], { base: dark, seed: S + 21, outline: OL(35e-4), seg: 24, rings: [1, 0.5] });
        toMesh("tailB", b, tailB);
        b = newBuf();
        poly = addShape(b, [[0, 0.012], [0.018, -6e-3], [0.028, -0.035], [0.027, -0.07], [0, -0.108], [-0.027, -0.07], [-0.028, -0.035], [-0.018, -6e-3]], { base: [0.3, 0.15, 0.4], seed: S + 22, outline: OL(35e-4), seg: 28, rings: [1, 0.5] });
        toMesh("tuft", b, tuftNode);
      }
      const legs = [];
      const legDefs = [{ x: 0.3 * L, front: true, near: true, pair: 0 }, { x: 0.3 * L + 0.075, front: true, near: false, pair: 1 }, { x: -0.31 * L, front: false, near: true, pair: 1 }, { x: -0.31 * L + 0.07, front: false, near: false, pair: 0 }];
      legDefs.forEach((d, i) => {
        const fr = d.front, wT = fr ? 0.066 : 0.088, wm = fr ? 0.043 : 0.053, wk = fr ? 0.032 : 0.038, wa = 0.025, dk = d.near ? 0.95 : 0.75, cool = d.near ? 0 : 0.25, zL = d.near ? -3e-3 : 0.06, a0 = fr ? 0 : -0.14, b0 = fr ? 0 : 0.3;
        const up = mk("leg" + i, torso, d.x, Lt, zL), lo = mk("shin" + i, up, 0, -Lu, 1e-3), hoof = mk("hoof" + i, lo, 0, -Ll + 0.05, -1e-3);
        const b1 = newBuf();
        const pt = addShape(b1, [[-wT * 0.8, 0.055], [0, 0.075], [wT * 0.8, 0.055], [wT, 0], [wm, -Lu * 0.5], [wk, -Lu], [0, -Lu - 0.025], [-wk, -Lu], [-wm, -Lu * 0.5], [-wT, 0]], { base, dark: dk, cool, seed: S + 30 + i, outline: OL(4e-3), seg: 28, rings: [1, 0.55], gradBox: [BY0 - 0.02, BY1], yOff: Lt - Y0 - Lu * 0.5 });
        toMesh("thigh" + i, b1, up);
        const b2 = newBuf();
        const sh = fr ? [[-wk * 0.9, 0.03], [0, 0.05], [wk * 0.9, 0.03], [wk * 1.1, -0.02], [wa * 1.25, -Ll * 0.25], [wa, -Ll * 0.7], [wa * 1.05, -Ll + 0.05], [-wa * 1.05, -Ll + 0.05], [-wa, -Ll * 0.7], [-wa * 1.25, -Ll * 0.25], [-wk * 1.1, -0.02]] : [[-wk * 1.3, 0.035], [0, 0.05], [wk * 0.9, 0.03], [wk * 1, -0.02], [wa * 1.25, -Ll * 0.25], [wa, -Ll * 0.7], [wa * 1.05, -Ll + 0.05], [-wa * 1.05, -Ll + 0.05], [-wa, -Ll * 0.7], [-wa * 1.3, -Ll * 0.25], [-wk * 1.75, -0.015]];
        const shin = addShape(b2, sh, { base, dark: dk, cool, seed: S + 40 + i, outline: OL(4e-3), seg: 24, rings: [1, 0.55] });
        if (P.socks && !far) addShape(b2, [[-0.08, -Ll * 0.35], [0, -Ll * 0.38], [0.08, -Ll * 0.35], [0.08, -Ll * 0.8], [0, -Ll * 0.9], [-0.08, -Ll * 0.8]], { base: CREAM, dark: dk, cool, z: -1e-3, seed: S + 50 + i, clip: shin, center: [0, -Ll * 0.6], k: 2, rings: [1, 0.5] });
        toMesh("shin" + i, b2, lo);
        const b3 = newBuf();
        const hp = addShape(b3, [[-0.032, 0.012], [4e-3, 0.017], [0.036, 0.012], [0.052, -4e-3], [0.06, -0.028], [0.054, -0.049], [0.034, -0.058], [4e-3, -0.06], [-0.032, -0.058], [-0.052, -0.049], [-0.058, -0.028], [-0.05, -7e-3]], { base: [0.34, 0.2, 0.32], dark: dk, cool, seed: S + 60 + i, outline: OL(3e-3), seg: 28, rings: [1, 0.5] });
        toMesh("hoof" + i, b3, hoof);
        reg(hoof, patch(4e-3, d.near ? -0.045 : 0.045, 0.09, 0.07, -0.055), { maxPts: 16, flat: true, alpha: 0.5, soft: 0.12 });
        legs.push({ up, lo, hoof, pair: d.pair, a0, b0, front: fr, near: d.near, x: d.x });
      });
      if (!far) [[legs[0], 0.085, 0.057, 0.078, 0.12], [legs[2], 0.092, 0.07, 0.08, -0.1]].forEach(([lg, cy, rx, ry, rot], i) => {
        const jn = mk("joint" + i, torso, lg.x, Lt, -45e-4), b = newBuf(), gb = [BY0, BY1], yo = Lt - Y0;
        addShape(b, ell(-8e-3, cy - 0.022, rx * 1, ry * 0.98, 10, rot), { base, dark: 0.74, cool: 0.3, z: 1e-3, seed: S + 120 + i, seg: 40, rings: [1, 0.5], gradBox: gb, yOff: yo });
        addShape(b, ell(0, cy, rx, ry, 10, rot), { base, dark: 1, seed: S + 124 + i, seg: 48, gradBox: gb, yOff: yo });
        toMesh("joint" + i, b, jn);
        lg.jn = jn;
      });
      const neckNode = mk("neck", torso, SX, SY, 0.012);
      {
        const b = newBuf();
        const nc = [[-0.05, 0.075], [0.04, 0.125], [Ln * 0.3, 0.14], [Ln * 0.6, 0.125], [Ln * 0.9, 0.095], [Ln + 0.035, 0.035], [Ln + 0.03, -0.06], [Ln * 0.82, -0.125], [Ln * 0.58, -0.185], [Ln * 0.3, -0.25], [0.02, -0.3], [-0.05, -0.22], [-0.06, -0.05]];
        const poly = addShape(b, nc, { base, seed: S + 70, outline: OL(6e-3), seg: 36 });
        if (P.neckSpot && !far) addShape(b, blob(Ln * 0.28, -0.05, 0.07, 0.06, 0.4, S, S + 1, 8), { base: CREAM, z: -1e-3, seed: S + 71, clip: poly, center: [Ln * 0.28, -0.05], k: 2, rings: [1, 0.5] });
        if (!far) {
          const x0 = Ln * 0.4, x1 = Ln * 0.6, xm = (x0 + x1) / 2;
          addShape(b, [[x0, 0.2], [xm, 0.2], [x1, 0.2], [x1, 0], [x1, -0.4], [xm, -0.4], [x0, -0.4], [x0, 0]], { base: P.collar, z: -2e-3, seed: S + 72, clip: poly, center: [xm, -0.08], outline: { w: 3e-3, col: mix(P.collar.map((v) => v * 0.4), [0.3, 0.13, 0.33], 0.4) }, k: 2, rings: [1, 0.5] });
        }
        toMesh("neck", b, neckNode);
      }
      const headNode = mk("head", neckNode, Ln, 0, -0.024);
      headNode.scaling.set(hs * 0.9, hs * 1.03, 1);
      {
        const b = newBuf(), hc = [[-0.075, 0.035], [-0.04, 0.09], [0.02, 0.108], [0.09, 0.092], [0.15, 0.062], [0.205, 0.045], [0.248, 0.03], [0.266, 0], [0.262, -0.035], [0.238, -0.066], [0.19, -0.076], [0.13, -0.07], [0.07, -0.088], [0, -0.096], [-0.055, -0.078], [-0.088, -0.02]];
        const hk = P.hornS, hornCol = [0.96, 0.91, 0.78], hLen = 0.095 * hk, hW = 0.07;
        const hornOl = { w: 35e-4, col: [0.5, 0.4, 0.3] };
        if (P.horned && !far) {
          addShape(b, crescent(0.012, 0.092, hLen, hW, (t) => 0.22 * (1 - (1 - t) * (1 - t)), (t) => t ** 1.2), { base: hornCol, z: 6e-3, seed: S + 81, outline: hornOl, seg: 26, rings: [1, 0.5] });
        }
        const poly = addShape(b, hc, { base, dark: far ? 1.07 : 1, seed: S + 82, outline: OL(5e-3), seg: 36 });
        if (P.blaze && !far) addShape(b, blob(0.14, 0.02, 0.045, 0.022, -0.15, S, S + 2, 8), { base: CREAM, z: -15e-4, seed: S + 83, clip: poly, center: [0.14, 0.02], seg: 28, rings: [1, 0.5] });
        addShape(b, [[0.19, 0.045], [0.248, 0.03], [0.268, 0], [0.264, -0.035], [0.24, -0.068], [0.19, -0.078], [0.165, -0.01]], { base: CR, z: -25e-4, seed: S + 84, clip: poly, center: [0.23, -0.01], seg: 28, rings: [1, 0.5], flat: 0.7 });
        addShape(b, [[0.244, 0.03], [0.268, 4e-3], [0.264, -0.04], [0.245, -0.062], [0.236, -0.02]], { base: NOSE, z: -35e-4, flat: 0.6, seed: S + 85, seg: 20, rings: [1] });
        if (!far) {
          addShape(b, ell(0.254, 0.01, 6e-3, 8e-3, 6), { base: [0.35, 0.14, 0.24], z: -45e-4, flat: 0.5, seed: S + 88, seg: 14, rings: [1] });
        }
        if (far) addShape(b, ell(0.09, 0.05, 0.02, 0.02, 8), { base: [0.14, 0.07, 0.18], z: -35e-4, flat: 0.5, seed: S + 86, seg: 12, rings: [1] });
        if (!far) {
          addShape(b, ell(0.092, 0.052, 0.017, 0.018, 8), { base: [0.12, 0.06, 0.16], z: -35e-4, flat: 0.5, seed: S + 86, seg: 18, rings: [1] });
          addShape(b, ell(0.098, 0.059, 6e-3, 6e-3, 6), { base: [1, 1, 1], z: -45e-4, flat: 0.5, seed: S + 87, seg: 12, rings: [1] });
        }
        toMesh("head", b, headNode);
        reg(headNode, ellH(0.09, 0, 0, 0.17, 0.07, 16), { maxPts: 16, soft: 0.08, alpha: 0.4, upright: true });
      }
      const jawNode = mk("jaw", headNode, 0.03, -0.024, 8e-3);
      {
        const b = newBuf();
        const jp = addShape(b, [[-0.05, 0.02], [0.05, 0.03], [0.2, 0.025], [0.24, 0], [0.232, -0.024], [0.15, -0.034], [0.04, -0.038], [-0.04, -0.03], [-0.065, -5e-3]], { base: CR, dark: 0.96, seed: S + 90, outline: OL(4e-3), seg: 26, rings: [1, 0.5], flat: 0.45 });
        toMesh("jaw", b, jawNode);
      }
      const es = P.earS, earC = [[0.012, 0.02], [-0.03, 0.04], [-0.085, 0.048], [-0.135, 0.032], [-0.15, 4e-3], [-0.105, -0.016], [-0.05, -0.026], [5e-3, -0.014]].map((p) => [p[0] * es, p[1] * es]);
      const ears = (far ? [{ z: -0.012, dk: 1, name: "earN" }] : [{ z: -0.012, dk: 1, name: "earN" }, { z: 0.014, dk: 0.78, name: "earF" }]).map((d, i) => {
        const nd = mk(d.name, headNode, -0.045, 0.045, d.z), b = newBuf();
        const poly = addShape(b, earC, { base, dark: d.dk, seed: S + 100 + i, outline: OL(35e-4), seg: 26, rings: [1, 0.5] });
        addShape(b, [[-0.03 * es, 0.012 * es], [-0.08 * es, 0.02 * es], [-0.12 * es, 5e-3 * es], [-0.075 * es, -8e-3 * es], [-0.03 * es, -4e-3 * es]], { base: [0.96, 0.72, 0.76], dark: d.dk, z: -1e-3, seed: S + 104 + i, clip: poly, center: [-0.07 * es, 5e-3 * es], seg: 20, rings: [1] });
        toMesh(d.name, b, nd);
        return nd;
      });
      const hingeL = [Ln * 0.5, -0.19];
      const bellNode = mk("bell", neckNode, hingeL[0], hingeL[1], -0.03);
      const bellShape = (b, gold) => {
        if (far) {
          addShape(b, ell(0, -0.04, 0.03, 0.04, 6), { base: gold, flat: 0.6, seed: S + 110, k: 2, rings: [1] });
          return;
        }
        const bp = addShape(b, [[-0.014, 0.02], [0.014, 0.02], [0.03, -5e-3], [0.045, -0.065], [0.058, -0.12], [0.06, -0.14], [0, -0.148], [-0.06, -0.14], [-0.058, -0.12], [-0.045, -0.065], [-0.03, -5e-3]], { base: gold, seed: S + 110, outline: { w: 3e-3, col: [0.42, 0.26, 0.1] }, k: 2, rings: [1, 0.5] });
        addShape(b, ell(0, -0.142, 0.05, 0.011, 6), { base: [0.35, 0.2, 0.1], z: -1e-3, flat: 0.5, seed: S + 111, k: 2, rings: [1] });
        addShape(b, ell(-0.027, -0.07, 7e-3, 0.04, 6, -0.16), { base: [1, 0.95, 0.72], z: -15e-4, flat: 0.5, seed: S + 112, clip: bp, center: [-0.027, -0.07], k: 2, rings: [1] });
      };
      {
        const b = newBuf();
        bellShape(b, P.gold);
        toMesh("bell", b, bellNode);
      }
      const mkGrass = (xs, parent, name, sd) => {
        const b = newBuf(), rg = rng(sd), blade = (x, h, lean, w, c0, c1) => {
          const i0 = b.pos.length / 3;
          for (let k = 0; k <= 4; k++) {
            const t = k / 4, cx = x + lean * t * t * 1.4, hw = w * (1 - 0.88 * t * t), c = mix(c0, c1, t);
            for (const sx of [-1, 1]) {
              b.pos.push(cx + sx * hw, h * t, -0.05);
              b.nor.push(0, 0, -1);
              b.col.push(c[0], c[1], c[2], 1);
            }
          }
          for (let k = 0; k < 4; k++) {
            const q = i0 + k * 2;
            b.idx.push(q, q + 1, q + 3, q, q + 3, q + 2);
          }
        };
        for (const x of xs) for (let j = 0; j < 3; j++) {
          const g = rg(), h = 0.04 + 0.05 * rg();
          blade(x + (j - 1) * 0.035 + (g - 0.5) * 0.02, h, (rg() - 0.5) * 0.07, 0.011, [0.22, 0.4, 0.15], [0.58, 0.74, 0.3]);
        }
        return toMesh(name, b, parent);
      };
      if (!far) grass = mkGrass(legs.map((lg) => lg.x), root, "grass", S + 777);
      let front = null;
      if (!far) {
        const fn = mk("front", root, 0, 0, 0), top = Y0 + 0.39 * H, bot = Y0 - 0.03 * H, mid = (top + bot) / 2, hy = Lt + 0.04, FX = 0.215 * L;
        fn.setEnabled(false);
        const fb = (name, build) => {
          const b = newBuf(), nd = mk(name, fn, 0, 0, 0);
          const polys = build(b, nd);
          toMesh(name, b, nd);
          return nd;
        };
        const flegs = [];
        for (const sx of [-1, 1]) for (const fr of [false, true]) {
          const x = sx * (fr ? 0.085 : 0.125) * L, w = fr ? 0.047 : 0.04, top2 = fr ? Lt + 0.02 : Lt + 0.06, dk = fr ? 0.95 : 0.75, cool = fr ? 0 : 0.25;
          const nd = mk("fleg", fn, x, 0, fr ? 0.01 : 0.07), b = newBuf();
          const p = addShape(b, [[-w * 1.1, top2], [w * 1.1, top2], [w * 0.95, Lt * 0.5], [w * 0.7, 0.07], [w * 0.75, 0], [-w * 0.75, 0], [-w * 0.7, 0.07], [-w * 0.95, Lt * 0.5]], { base, dark: dk, cool, seed: S + 140 + flegs.length, outline: OL(4e-3), k: 2, rings: [1, 0.55], gradBox: [0, Lt + 0.2], yOff: 0 });
          addShape(b, [[-0.046, 0.05], [0.046, 0.05], [0.052, 0], [-0.052, 0]], { base: [0.34, 0.2, 0.32], dark: dk, cool, z: -1e-3, seed: S + 150 + flegs.length, outline: OL(3e-3), k: 2, rings: [1, 0.5] });
          toMesh("fleg", b, nd);
          reg(nd, patch(0, fr ? -0.07 : 0.05, w * 1.6, 0.08, 0), { maxPts: 16, flat: true, alpha: 0.5, soft: 0.12 });
          flegs.push(nd);
        }
        mkGrass(flegs.map((nd) => nd.position.x), fn, "fgrass", S + 888);
        {
          const nd = mk("fbody", fn, 0, 0, 0.03), b = newBuf();
          const cc = [[0, top], [0.12, top - 0.01], [0.2, top - 0.07], [0.215, mid], [0.19, bot + 0.05], [0.1, bot], [0, bot - 0.01], [-0.1, bot], [-0.19, bot + 0.05], [-0.215, mid], [-0.2, top - 0.07], [-0.12, top - 0.01]].map((p) => [p[0] * L / 0.215 * 0.215, p[1]]);
          const bp = addShape(b, cc, { base, seed: S + 160, outline: OL(6e-3), k: 3, rings: RINGS, gradBox: [bot, top] });
          [[-0.1, 0.8, 0.09, 0.07], [0.1, 0.3, 0.1, 0.08]].slice(0, P.spots.length).forEach(([sx, sy, rx, ry], i) => addShape(b, blob(sx * L, bot + (top - bot) * sy, rx, ry, 0.3 * i, S + i, S + 2 * i, 8), { base: CREAM, z: -4e-3, seed: S + 165 + i, clip: bp, center: [sx * L, bot + (top - bot) * sy], k: 2, rings: [1, 0.5], gradBox: [bot, top] }));
          toMesh("fbody", b, nd);
          {
            const zb = 0.03, cyb = mid, ax = 0.2 * L, ay = (top - bot) / 2, az = 0.46 * L * P.scale / P.scale;
            const sec = (f) => Array.from({ length: 20 }, (_, i) => {
              const t = i / 20 * PI * 2;
              return f(cos(t), sin(t));
            });
            reg(nd, ellH(0, bot + 0.02, 0, 0.15 * L, 0.4 * L, 20), { maxPts: 20, soft: 0.16, alpha: 0.4 });
          }
          ;
        }
        {
          const nd = mk("fneck", fn, 0, 0, 0), b = newBuf();
          const np = addShape(b, ell(0, hy + 0.1, 0.11, 0.2, 10), { base, seed: S + 170, outline: OL(6e-3), k: 2, rings: [1, 0.6, 0.25], gradBox: [bot, top + 0.1] });
          toMesh("fneck", b, nd);
        }
        const fhead = mk("fhead", fn, 0, hy, -0.02);
        fhead.scaling.set(hs, hs, 1);
        {
          const b = newBuf(), hcF = [[-0.08, 0.11], [0, 0.125], [0.08, 0.11], [0.084, 0.04], [0.072, -0.04], [0.06, -0.095], [0.04, -0.128], [0, -0.136], [-0.04, -0.128], [-0.06, -0.095], [-0.072, -0.04], [-0.084, 0.04]];
          if (P.horned) for (const sx of [-1, 1]) addShape(b, crescent(sx * 0.055, 0.1, 0.12 * P.hornS, 0.062, (t) => sx * 0.95 * (1 - (1 - t) * (1 - t)), (t) => t ** 1.4), { base: [0.96, 0.91, 0.78], z: 6e-3, seed: S + 180, outline: { w: 35e-4, col: [0.5, 0.4, 0.3] }, seg: 26, rings: [1, 0.5] });
          for (const sx of [-1, 1]) addShape(b, ell(sx * 0.14 * P.earS ** 0.5, 0.078, 0.062 * P.earS, 0.026 * P.earS, 10, sx * 0.25), { base, z: 4e-3, seed: S + 185 + sx, outline: OL(35e-4), seg: 24, rings: [1, 0.5] });
          const hp = addShape(b, hcF, { base, seed: S + 190, outline: OL(5e-3), seg: 32 });
          if (P.blaze) addShape(b, ell(0, 0.04, 0.026, 0.065, 8), { base: CREAM, z: -15e-4, seed: S + 191, clip: hp, center: [0, 0.04], seg: 22, rings: [1, 0.5] });
          addShape(b, [[-0.054, -0.07], [0, -0.066], [0.054, -0.07], [0.058, -0.108], [0.04, -0.13], [0, -0.136], [-0.04, -0.13], [-0.058, -0.108]], { base: CR, z: -25e-4, seed: S + 192, clip: hp, center: [0, -0.1], seg: 26, rings: [1, 0.5], flat: 0.7 });
          for (const sx of [-1, 1]) {
            addShape(b, ell(sx * 0.032, -0.108, 0.013, 8e-3, 8, sx * 0.45), { base: [0.35, 0.14, 0.24], z: -45e-4, flat: 0.5, seed: S + 194, seg: 14, rings: [1] });
            addShape(b, ell(sx * 0.056, 0.045, 0.014, 0.016, 6), { base: [0.12, 0.06, 0.16], z: -35e-4, flat: 0.5, seed: S + 195, seg: 12, rings: [1] });
          }
          toMesh("fhead", b, fhead);
          reg(fhead, ellH(0, 0, -0.1, 0.09, 0.13, 14), { maxPts: 14, soft: 0.08, alpha: 0.4, upright: true });
        }
        const fbell = mk("fbell", fn, 0, hy - 0.2, -0.03);
        {
          const b = newBuf(), x0 = 0.11;
          addShape(b, [[-x0, 0.025], [0, 0.03], [x0, 0.025], [x0 + 6e-3, 0], [x0, -0.025], [0, -0.03], [-x0, -0.025], [-x0 - 6e-3, 0]], { base: P.collar, z: 0.012, seed: S + 200, outline: { w: 3e-3, col: mix(P.collar.map((v) => v * 0.4), [0.3, 0.13, 0.33], 0.4) }, k: 2, rings: [1, 0.5] });
          bellShape(b, P.gold);
          toMesh("fbell", b, fbell);
        }
        front = { fn, fhead, fbell, flegs };
      }
      nodes = { root, torso, bodyNode, neckNode, headNode, jawNode, ears, bellNode, tailNode, tailB, tuftNode, legs, hingeL, front };
      sim.lastT = null;
      self.update(0);
      return self;
    };
    self.headPos = () => {
      if (!nodes) return null;
      const h = nodes.front && frontOn ? nodes.front.fhead : nodes.headNode;
      return h.getAbsolutePosition().clone();
    };
    const clearance = (nu, eta, lift) => {
      const hx = SX + Ln * cos(nu), hy = SY + Ln * sin(nu), ce = cos(eta), se = sin(eta);
      let m = 1e9;
      for (const [lx, ly] of [[0.27, -0.06], [0.2, -0.1], [0.27, -0.02], [0.12, -0.1]]) m = Math.min(m, lift + hy + hs * (lx * se + ly * ce));
      return m;
    };
    const faceCamera = () => {
      if (!opt.billboard || !scene || !scene.activeCamera) return;
      const cam = scene.activeCamera, r = frozen ? pivot : nodes.root, yaw = cam.rotationQuaternion ? cam.rotationQuaternion.toEulerAngles().y : cam.rotation.y;
      if (r) r.rotation.y = yaw;
    };
    self.refresh = () => {
      faceCamera();
      if (shadow && !frozen && nodes) shadow.update();
    };
    self.update = (t) => {
      if (frozen) {
        faceCamera();
        return;
      }
      if (!nodes) return;
      const A = P.anim, u = t + A.off, c = Math.floor(u / A.period), k = u - c * A.period, odd = (c % 2 + 2) % 2;
      const D = Lt * AW * gint(PHI), roam = opt.roam !== false;
      let tau = clamp((k - W0) / WD, 0, 1), phi = PHI * sstep(tau), s = k < W0 ? 0 : k > W0 + WD ? D : Lt * AW * gint(phi);
      const dir = roam ? opt.dir || 1 : 0, fc = odd ? -1 : 1, fac = opt.facing || 1;
      const xw = (opt.x || 0) + dir * (odd ? D - s : s);
      const tt = sstep((k - TURN0) / TURN), turning = roam && k >= TURN0 && k < TURN0 + TURN;
      let sgn = fc, mag = 1, front = false, headX = 1;
      if (roam && k >= TURN0) {
        if (!turning) sgn = -fc;
        else {
          if (tt < 0.4) mag = 1 - 0.6 * (tt / 0.4);
          else if (tt < 0.6) front = true;
          else {
            sgn = -fc;
            mag = 0.4 + 0.6 * ((tt - 0.6) / 0.4);
          }
          if (tt < 0.6) {
            const hv = cos(PI * sstep((tt - 0.05) / 0.3));
            headX = (hv < 0 ? -1 : 1) * Math.max(0.5, abs(hv));
          }
        }
      }
      const walking = k > W0 - 0.05 && k < W0 + WD + 0.05 && roam, face = fac * sgn * mag;
      const gy = opt.groundAt ? opt.groundAt(xw, nodes.root.position.z) : opt.y || 0;
      nodes.root.position.x = xw;
      nodes.root.position.y = gy + 4e-3;
      const sc = (opt.scale || 1) * P.scale;
      nodes.root.scaling.set(sc * face, sc, sc);
      if (nodes.front && front !== frontOn) {
        frontOn = front;
        nodes.torso.setEnabled(!front);
        nodes.front.fn.setEnabled(front);
        if (grass) grass.setEnabled(!front);
      }
      faceCamera();
      const wDown = k < TG ? 1 : k < TG + T_RAISE ? 1 - sstep((k - TG) / T_RAISE) : k < LS ? 0 : sstep((k - LS) / T_LOWER);
      const wk = sstep((k - W0) / 0.5) * (1 - sstep((k - (W0 + WD - 0.4)) / 0.5));
      let nuR = 0.02 + (-0.2 - 0.02) * wk, etaR = -0.42 + (-0.62 + 0.42) * wk;
      if (walking) nuR += 0.05 * sin(phi * 1 + 0.5) * wk;
      const look = wDown > 0 ? sin(PI * clamp((k - 3.6) / 1.7, 0, 1)) ** 2 : 0;
      const bite = 0.06 * sin(2 * PI * t / 2.3 + P.ph) + 0.05 * Math.max(0, sin(2 * PI * t / 2.3 + 1.2 + P.ph)) ** 6;
      const nuG = -0.85 + bite + 0.75 * look, etaG = -1.2 - 0.5 * bite + 0.45 * look;
      let nu = nuR + (nuG - nuR) * wDown, eta = etaR + (etaG - etaR) * wDown;
      const fl = [], env = sstep(tau / 0.2) * sstep((1 - tau) / 0.2);
      nodes.legs.forEach((Lg) => {
        const ph = Lg.pair === 0 ? phi : phi + PI, a = walking ? AW * sin(ph) : 0, kn = walking ? -0.9 * Math.max(0, cos(ph)) ** 1.3 * env : 0, t1 = Lg.a0 + a, t2 = t1 + Lg.b0 + kn;
        Lg.up.rotation.z = t1;
        Lg.lo.rotation.z = Lg.b0 + kn;
        const stance = walking ? sstep((-cos(ph) + 0.15) / 0.5) : 1;
        Lg.hoof.rotation.z = -t2 * stance + (1 - stance) * 0.1;
        if (Lg.jn) Lg.jn.rotation.z = 0.35 * a;
        fl.push(Lt - Lu * cos(t1) - (Ll - 0.05) * cos(t2) - 0.05 * (stance < 0.5 ? cos(t2 + 0.1) : 1));
      });
      let lift = -Math.min(...fl);
      for (let i = 0; i < 70 && wDown > 0.5 && clearance(nu, eta, lift) > 0.025 && nu > -1.2; i++) {
        nu -= 0.012;
        eta -= 3e-3;
      }
      for (let i = 0; i < 120 && clearance(nu, eta, lift) < 0.012; i++) {
        nu += 0.012;
        eta += 6e-3;
      }
      nodes.torso.position.y = lift;
      nodes.neckNode.rotation.z = nu;
      nodes.headNode.rotation.z = eta - nu;
      const chew = (0.1 + 0.05 * look) * (0.55 + 0.45 * (1 - wk)), jw = 0.5 + 0.5 * sin(2 * PI * 2.3 * t + P.ph * 2);
      nodes.jawNode.rotation.z = -chew * jw * (wDown > 0.5 || k > TG && k < W0 + 0.6 ? 1 : 0.3);
      const pe = (t + P.ph * 3) / 6.3 % 1, flick = pe < 0.09 ? sin(pe / 0.09 * PI) ** 2 * sin(pe * 160) : 0;
      if (nodes.ears.length) {
        const earDrop = clamp(-0.8 * eta, -0.2, 1);
        nodes.ears[0].rotation.z = earDrop + 0.05 + 0.05 * sin(1.3 * t + P.ph) - 0.35 * flick;
        if (nodes.ears[1]) nodes.ears[1].rotation.z = earDrop - 0.08 + 0.05 * sin(1.1 * t + P.ph + 1) + 0.12 * sin(0.7 * t);
      }
      const sw = Math.max(0, sin(2 * PI * t / 9.5 + P.ph)) ** 5, tw = 2 * PI * t / 1.7 + P.ph;
      nodes.tailNode.rotation.z = -0.3 + 0.04 * sin(1.1 * t + P.ph) + 0.3 * sw * sin(tw) + (walking ? 0.05 * sin(phi * 2) : 0);
      nodes.tailB.rotation.z = 0.36 + 0.45 * sw * sin(tw - 0.8);
      nodes.tuftNode.rotation.z = 0.2 + 0.6 * sw * sin(tw - 1.6);
      nodes.bodyNode.scaling.y = 1 + 0.012 * sin(2 * PI * t / 3.4 + P.ph);
      const hx = SX + cos(nu) * nodes.hingeL[0] - sin(nu) * nodes.hingeL[1], hy = SY + sin(nu) * nodes.hingeL[0] + cos(nu) * nodes.hingeL[1];
      let dt = sim.lastT === null ? 0 : t - sim.lastT;
      sim.lastT = t;
      if (dt < 0 || dt > 0.25) {
        dt = 0;
        sim.prevHb = null;
        sim.prevV = null;
        sim.lastX = null;
      }
      const fsign = face >= 0 ? 1 : -1;
      if (dt > 1e-3) {
        const vx = sim.prevHb ? (hx - sim.prevHb[0]) / dt : 0, vroot = sim.lastX === null ? 0 : (xw - sim.lastX) / dt * fsign * fac;
        const vtot = vx + vroot, ax = sim.prevV === null ? 0 : (vtot - sim.prevV) / dt;
        sim.ax = sim.ax * 0.6 + clamp(ax, -40, 40) * 0.4;
        sim.prevV = vtot;
        const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
        for (let i = 0; i < n; i++) {
          const acc = -121 * sin(sim.th) - 2.4 * sim.w - 8 * sim.ax * cos(sim.th);
          const wOld = sim.w;
          sim.w += acc * h;
          sim.th = clamp(sim.th + sim.w * h, -1.1, 1.1);
          if (wOld * sim.w < 0 && abs(sim.th) > 0.2 && t - sim.lastChime > 0.3) {
            sim.lastChime = t;
            self.chimes++;
            const hook = window.CowAnim && window.CowAnim.onChime;
            if (hook) hook({ cow: self, vol: clamp(abs(sim.th) * 1.4, 0.1, 1), pitch: 1 + P.seed % 7 * 0.02 });
          }
        }
      }
      sim.prevHb = [hx, hy];
      sim.lastX = xw;
      nodes.bellNode.rotation.z = sim.th - nu;
      if (frontOn) {
        const f = nodes.front;
        f.fhead.position.y = Lt + 0.04 + 6e-3 * sin(2 * PI * t / 2.1 + P.ph);
        f.fhead.rotation.z = 0.05 * sin(1.7 * t + P.ph);
        f.fbell.rotation.z = 0.5 * sim.th;
      }
      self.pose = { k, nu, eta, lift, wDown, tau, face, front };
      if (shadow) shadow.update();
    };
    self.freezeStatic = () => {
      if (frozen || !nodes) return self;
      if (nodes.front) {
        nodes.front.fn.setEnabled(false);
        nodes.torso.setEnabled(true);
        frontOn = false;
      }
      const bb = opt.billboard, rotY = nodes.root.rotation.y, p0 = nodes.root.position.clone();
      if (bb) nodes.root.rotation.y = 0;
      nodes.root.computeWorldMatrix(true);
      if (shadow) {
        shadow.freeze();
      }
      const parts = self.meshes.filter((m) => m.isEnabled(false) && m !== (shadow && shadow.mesh) && !/-(fleg|fbody|fneck|fhead|fbell|fgrass)$/.test(m.name) && !/-front/.test(m.name));
      parts.forEach((m) => m.computeWorldMatrix(true));
      const merged = B.Mesh.MergeMeshes(parts, true, true, void 0, false, false);
      merged.name = self.name + "-static";
      merged.material = mat;
      merged.isPickable = false;
      merged.alwaysSelectAsActiveMesh = true;
      const keep = [merged];
      self.meshes.filter((m) => !parts.includes(m)).forEach((m) => {
        if (shadow && m === shadow.mesh) return;
        m.dispose();
      });
      if (bb) {
        merged.bakeTransformIntoVertices(B.Matrix.Translation(-p0.x, -p0.y, -p0.z));
        pivot = new B.TransformNode(self.name + "-pivot", scene);
        pivot.position.copyFrom(p0);
        pivot.rotation.y = rotY;
        merged.parent = pivot;
        self.root = pivot;
      } else {
        merged.freezeWorldMatrix();
        self.root = merged;
      }
      nodes.root.dispose(false, false);
      if (shadow && shadow.mesh) keep.push(shadow.mesh);
      self.meshes = keep;
      frozen = true;
      return self;
    };
    self.dispose = () => {
      if (nodes) nodes.root.dispose(false, false);
      if (pivot) pivot.dispose();
      if (shadow) shadow.dispose();
      self.meshes.forEach((m) => {
        try {
          m.dispose();
        } catch (e) {
        }
      });
      self.meshes = [];
      nodes = null;
    };
    return self;
  }
  cow2d.makeParams = makeParams;
  window.cow2d = cow2d;
})();
