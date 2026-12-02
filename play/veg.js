"use strict";
window.MPVeg = (() => {
  const TAU = Math.PI * 2;
  const rng = (s) => {
    let a = s >>> 0 || 1;
    return () => {
      a = a + 1831565813 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  };
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = (a) => Math.hypot(a[0], a[1], a[2]), norm = (a) => {
    const l = len(a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  };
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const UP = [0, 1, 0];
  const perp = (t) => norm(Math.abs(t[1]) < 0.9 ? cross(t, UP) : cross(t, [1, 0, 0]));
  const rot = (v, k, a) => {
    const c = Math.cos(a), s = Math.sin(a), kv = cross(k, v), kd = dot(k, v) * (1 - c);
    return [v[0] * c + kv[0] * s + k[0] * kd, v[1] * c + kv[1] * s + k[1] * kd, v[2] * c + kv[2] * s + k[2] * kd];
  };
  const randUnit = (r) => {
    const z = r() * 2 - 1, a = r() * TAU, q = Math.sqrt(1 - z * z);
    return [q * Math.cos(a), z, q * Math.sin(a)];
  };
  const newBuf = () => ({ pos: [], nor: [], col: [], idx: [] });
  function vtx(b, p, n, c, a) {
    b.pos.push(p[0], p[1], p[2]);
    b.nor.push(n[0], n[1], n[2]);
    b.col.push(c[0], c[1], c[2], a);
    return b.pos.length / 3 - 1;
  }
  const tint = (c, k, h) => [clamp(c[0] * k * (0.94 + 0.12 * h), 0, 1), clamp(c[1] * k * (0.97 + 0.06 * h), 0, 1), clamp(c[2] * k * (1.05 - 0.1 * h), 0, 1)];
  function tube(b, P, R, seg, bark, r, ao) {
    const n = P.length;
    if (n < 2) return;
    let N = perp(norm(sub(P[1], P[0])));
    const ph = r() * TAU, fur = [];
    for (let i = 0; i < seg; i++) fur.push(0.8 + 0.28 * r());
    const base = b.pos.length / 3;
    for (let j = 0; j < n; j++) {
      const T = norm(j === 0 ? sub(P[1], P[0]) : j === n - 1 ? sub(P[j], P[j - 1]) : sub(P[j + 1], P[j - 1]));
      N = norm(sub(N, mul(T, dot(N, T))));
      const Bn = cross(T, N), k0 = ao ? ao(j / (n - 1)) : 1;
      for (let i = 0; i < seg; i++) {
        const a = i / seg * TAU + ph, d = add(mul(N, Math.cos(a)), mul(Bn, Math.sin(a))), w = 1 + 0.06 * Math.sin(a * 3 + j * 1.3 + ph);
        const k = fur[i] * k0 * (0.9 + 0.1 * Math.max(0, d[1]) + 0.08 * Math.max(0, -d[0]));
        vtx(b, add(P[j], mul(d, R[j] * w)), d, [bark[0] * k, bark[1] * k, bark[2] * k], 0.6);
      }
    }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < seg; i++) {
      const i2 = (i + 1) % seg, a = base + j * seg + i, q = base + j * seg + i2, c = base + (j + 1) * seg + i, d = base + (j + 1) * seg + i2;
      b.idx.push(a, c, q, q, c, d);
    }
    if (R[n - 1] > 4e-3) {
      const T = norm(sub(P[n - 1], P[n - 2])), tip = add(P[n - 1], mul(T, R[n - 1] * 0.8)), c0 = base + (n - 1) * seg;
      const ti = vtx(b, tip, T, mul(bark, fur[0] * 0.95), 0.6);
      for (let i = 0; i < seg; i++) b.idx.push(c0 + i, ti, c0 + (i + 1) % seg);
    }
  }
  function path(p, d, L, n, bend, wig, r) {
    const P = [p];
    let dir = norm(d), q = p;
    for (let i = 1; i <= n; i++) {
      dir = norm(add(add(dir, mul(bend, 1 / n)), mul(randUnit(r), wig)));
      q = add(q, mul(dir, L / n));
      P.push(q);
    }
    return P;
  }
  const along = (P, t) => {
    const f = t * (P.length - 1), i = Math.min(P.length - 2, Math.floor(f));
    return [lerp(P[i], P[i + 1], f - i), norm(sub(P[i + 1], P[i]))];
  };
  function core(b, cx, cz, yy, rr, col, sx = 1, sz = 1, seg = 10) {
    const base = b.pos.length / 3, n = yy.length;
    for (let j = 0; j < n; j++) {
      const dr = rr[Math.min(n - 1, j + 1)] - rr[Math.max(0, j - 1)], dy = yy[Math.min(n - 1, j + 1)] - yy[Math.max(0, j - 1)] || 1e-3, k = 0.62 + 0.38 * j / (n - 1);
      for (let i = 0; i < seg; i++) {
        const a = i / seg * TAU, ca = Math.cos(a), sa = Math.sin(a), nn = norm([ca * dy, -dr, sa * dy]);
        vtx(b, [cx + ca * rr[j] * sx, yy[j], cz + sa * rr[j] * sz], norm(add(mul(nn, 0.7), [0, 0.3, 0])), mul(col, k), 1);
      }
    }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < seg; i++) {
      const i2 = (i + 1) % seg, a = base + j * seg + i, q = base + j * seg + i2, c = base + (j + 1) * seg + i, d = base + (j + 1) * seg + i2;
      b.idx.push(a, c, q, q, c, d);
    }
  }
  function blob(b, c, R, seg, rings, colFn, r, wob = 0.1, aa = 1) {
    const base = b.pos.length / 3, p1 = r() * TAU, p2 = r() * TAU, k1 = 2 + Math.floor(r() * 2);
    for (let j = 0; j <= rings; j++) {
      const ph = Math.PI * j / rings, sy = Math.cos(ph), sr = Math.sin(ph);
      for (let i = 0; i < seg; i++) {
        const a = i / seg * TAU, w = 1 + wob * Math.sin(a * k1 + p1) * Math.sin(ph * 2 + p2) * sr;
        const e = [Math.cos(a) * sr * w, sy * w, Math.sin(a) * sr * w], p = [c[0] + e[0] * R[0], c[1] + e[1] * R[1], c[2] + e[2] * R[2]];
        const n = norm(add(mul(norm([e[0] / R[0], e[1] / R[1], e[2] / R[2]]), 0.8), [0, 0.2, 0]));
        vtx(b, p, n, colFn(p, n, e), aa);
      }
    }
    for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
      const i2 = (i + 1) % seg, a = base + j * seg + i, q = base + j * seg + i2, cc = base + (j + 1) * seg + i, d = base + (j + 1) * seg + i2;
      b.idx.push(a, cc, q, q, cc, d);
    }
  }
  function clump(b, c, R, seg, rings, colFn, r, amp = 0.3) {
    const nb = 9 + Math.floor(r() * 4), U = [], cw = [];
    for (let i = 0; i < nb; i++) {
      U.push(randUnit(r));
      cw.push(0.75 + 0.5 * r());
    }
    const W = (e) => {
      let m = 0, s2 = 0;
      for (let i = 0; i < nb; i++) {
        const t = sm(0.5, 0.96, dot(e, U[i])) * cw[i];
        s2 += t;
        if (t > m) m = t;
      }
      return 1 - amp * 0.55 + amp * (0.7 * Math.min(1, m) + 0.3 * Math.min(1, s2));
    };
    const E = (ph, a) => {
      const sr = Math.sin(ph);
      return [Math.cos(a) * sr, Math.cos(ph), Math.sin(a) * sr];
    };
    const P = (ph, a) => {
      const e = E(ph, a), w = W(e);
      return [c[0] + e[0] * R[0] * w, c[1] + e[1] * R[1] * w, c[2] + e[2] * R[2] * w];
    };
    const base = b.pos.length / 3, dph = Math.PI / rings * 0.5, da = TAU / seg * 0.5;
    for (let j = 0; j <= rings; j++) {
      const ph = Math.PI * j / rings;
      for (let i = 0; i < seg; i++) {
        const a = i / seg * TAU, e = E(ph, a), w = W(e), p = P(ph, a), ne = norm([e[0] / R[0], e[1] / R[1], e[2] / R[2]]);
        let n = ne;
        if (j > 0 && j < rings) {
          const tA = sub(P(ph, a + da), P(ph, a - da)), tP = sub(P(ph + dph, a), P(ph - dph, a));
          n = norm(cross(tA, tP));
          if (dot(n, e) < 0) n = mul(n, -1);
        }
        n = norm(add(add(mul(n, 0.62), mul(ne, 0.23)), [0, 0.15, 0]));
        const crease = sm(1 - amp * 0.55, 1 + amp * 0.3, w);
        vtx(b, p, n, mul(colFn(p, n, e), 0.78 + 0.27 * crease), 1);
      }
    }
    for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
      const i2 = (i + 1) % seg, a = base + j * seg + i, q = base + j * seg + i2, cc = base + (j + 1) * seg + i, d = base + (j + 1) * seg + i2;
      b.idx.push(a, cc, q, q, cc, d);
    }
  }
  const SUNV = norm([-0.45, 0.8, 0.35]);
  const crownTone = (pal, cr, p, n, k = 1, h = 0.5) => {
    const [, dist, e] = crownNormal(cr, p), lt = 0.5 + 0.5 * dot(n, SUNV);
    const ao = (0.62 + 0.38 * clamp(e[1] * 0.5 + 0.55, 0, 1)) * (0.7 + 0.3 * sm(0.3, 1, dist));
    return tint(lerp(pal[0], pal[1], clamp(0.15 + 0.7 * lt, 0, 1)), ao * k, h);
  };
  function leaf(b, p, dir, pn, L, W, c0, c1, n, fold) {
    const side = norm(cross(dir, pn)), up = norm(cross(side, dir));
    const P = (u, v) => add(add(p, mul(dir, u * L)), add(mul(side, v * W), mul(up, fold * Math.abs(v) * W)));
    const cm = lerp(c0, c1, 0.5), i0 = b.pos.length / 3;
    vtx(b, p, n, c0, 1);
    vtx(b, P(0.28, -0.46), n, cm, 1);
    vtx(b, P(0.66, -0.4), n, cm, 1);
    vtx(b, P(1, 0), n, c1, 1);
    vtx(b, P(0.66, 0.4), n, cm, 1);
    vtx(b, P(0.28, 0.46), n, cm, 1);
    b.idx.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3, i0, i0 + 3, i0 + 4, i0, i0 + 4, i0 + 5);
  }
  function cluster(b, P, d, cr, n, L, W, pal, r, opt = {}) {
    const C = cr.c, R = cr.r, hC = r(), kC = 0.95 + 0.1 * r();
    for (let k = 0; k < n; k++) {
      const q = add(P, add(mul(d, (r() - 0.3) * L * 0.9), mul(randUnit(r), L * (0.35 + 0.5 * r()))));
      const e = [(q[0] - C[0]) / R[0], (q[1] - C[1]) / R[1], (q[2] - C[2]) / R[2]], depth = len(e);
      const cn = norm([e[0] / R[0], e[1] / R[1], e[2] / R[2]]);
      let dir = norm(add(add(mul(d, 0.45), mul(randUnit(r), 0.75)), add(mul(cn, 0.12), [0, -(opt.droop ?? 0.25), 0])));
      dir = norm(sub(dir, mul(cn, 0.7 * dot(dir, cn))));
      let pn = norm(add(add(mul(cn, 0.8), mul(UP, 0.35)), mul(randUnit(r), 0.3)));
      if (opt.face) {
        pn = norm(add(mul(pn, 1 - opt.face), mul(VIEW, opt.face)));
        dir = norm(sub(dir, mul(pn, 0.85 * dot(dir, pn))));
      }
      pn = norm(sub(pn, mul(dir, dot(pn, dir))));
      if (len(pn) < 0.1) pn = perp(dir);
      const nl = norm(add(mul(cn, 0.9), mul(pn, dot(pn, cn) >= 0 ? 0.1 : -0.1)));
      const ao = ((opt.face ? 0.68 : 0.5) + (opt.face ? 0.32 : 0.5) * sm(0.35, 1, depth)) * (0.84 + 0.2 * clamp(e[1] * 0.5 + 0.5, 0, 1)) * (opt.ao ?? 1), h = hC + (r() - 0.5) * 0.15, kk = ao * kC * (0.97 + 0.06 * r());
      r();
      const c1 = tint(pal[1], kk, h), c0 = lerp(c1, tint(pal[0], kk * 0.86, h), 0.5), s = 0.8 + 0.4 * r();
      leaf(b, q, dir, pn, L * s, W * s, c0, c1, nl, 0.35 + 0.3 * r());
    }
  }
  function fill(b, cr, n, L, W, pal, r, opt = {}) {
    for (let k = 0; k < n; k++) {
      const u = randUnit(r);
      if (u[1] < (opt.ymin ?? -0.55)) continue;
      const dpt = 0.72 + 0.3 * Math.pow(r(), 0.7), q = [cr.c[0] + u[0] * cr.r[0] * dpt, cr.c[1] + u[1] * cr.r[1] * dpt, cr.c[2] + u[2] * cr.r[2] * dpt];
      const cn = norm([u[0] / cr.r[0], u[1] / cr.r[1], u[2] / cr.r[2]]);
      let dir = norm(add(add(mul(cn, 0.15), mul(randUnit(r), 0.8)), [0, -0.15, 0]));
      dir = norm(sub(dir, mul(cn, 0.7 * dot(dir, cn))));
      let pn = norm(add(add(mul(cn, 0.8), mul(UP, 0.35)), mul(randUnit(r), 0.3)));
      if (opt.face) {
        pn = norm(add(mul(pn, 1 - opt.face), mul(VIEW, opt.face)));
        dir = norm(sub(dir, mul(pn, 0.85 * dot(dir, pn))));
      }
      pn = norm(sub(pn, mul(dir, dot(pn, dir))));
      if (len(pn) < 0.1) pn = perp(dir);
      const nl = norm(add(mul(cn, 0.9), mul(pn, dot(pn, cn) >= 0 ? 0.1 : -0.1)));
      const ao = ((opt.face ? 0.7 : 0.55) + (opt.face ? 0.3 : 0.45) * sm(0.72, 1, dpt)) * (0.8 + 0.22 * clamp(u[1] * 0.5 + 0.5, 0, 1)), h = 0.5 + 0.35 * Math.sin(u[0] * 2.1 + u[2] * 1.7 + u[1]), kk = ao * (0.97 + 0.06 * r()), sz = 0.8 + 0.45 * r();
      const c1 = tint(pal[1], kk, h);
      leaf(b, q, dir, pn, L * sz, W * sz, lerp(c1, tint(pal[0], kk * 0.86, h), 0.5), c1, nl, 0.35 + 0.3 * r());
    }
  }
  const crownNormal = (cr, q) => {
    const e = [(q[0] - cr.c[0]) / cr.r[0], (q[1] - cr.c[1]) / cr.r[1], (q[2] - cr.c[2]) / cr.r[2]];
    return [norm([e[0] / cr.r[0], e[1] / cr.r[1], e[2] / cr.r[2]]), len(e), e];
  };
  const VIEW = norm([0, 0.3, -1]), FACE = 0.55;
  const LEAF_K = 1.45;
  const BROAD = {
    beech: { bark: [0.52, 0.47, 0.4], pal: [[0.19, 0.36, 0.12], [0.38, 0.56, 0.19]], L: 0.11, W: 0.066, lim: [2, 4], el: [0.75, 1.15], H: [1.9, 2.4], cw: [0.62, 0.8] },
    maple: { bark: [0.44, 0.35, 0.27], pal: [[0.25, 0.38, 0.13], [0.46, 0.56, 0.2]], L: 0.105, W: 0.088, lim: [3, 4], el: [0.6, 1], H: [1.8, 2.2], cw: [0.7, 0.9] },
    apple: { bark: [0.45, 0.38, 0.31], pal: [[0.2, 0.36, 0.12], [0.4, 0.56, 0.2]], L: 0.09, W: 0.058, lim: [3, 4], el: [0.45, 0.85], H: [1.5, 1.8], cw: [0.75, 0.92], fruit: true },
    birch: { bark: [0.8, 0.78, 0.72], pal: [[0.26, 0.42, 0.14], [0.5, 0.62, 0.23]], L: 0.085, W: 0.058, lim: [1, 2], el: [1.1, 1.35], H: [2.2, 2.6], cw: [0.42, 0.55] },
    pine: { bark: [0.46, 0.33, 0.25], pal: [[0.08, 0.24, 0.15], [0.2, 0.4, 0.24]], L: 0.08, W: 0.03, lim: [3, 4], el: [0.35, 0.8], H: [2, 2.4], cw: [0.62, 0.78] }
  };
  function broadleaf(b, x, y, z, s, sp, r, lod) {
    const S = BROAD[sp], H = (S.H[0] + (S.H[1] - S.H[0]) * r()) * s, cw = (S.cw[0] + (S.cw[1] - S.cw[0]) * r()) * s, tH = H * (0.34 + 0.1 * r());
    const lean = [(r() - 0.5) * 0.12, 0, (r() - 0.5) * 0.06], cr = { c: [x + lean[0] * H, y + H * 0.6, z + lean[2] * H], r: [cw, H * (0.36 + 0.06 * r()), cw * (0.85 + 0.2 * r())] };
    const R0 = 0.055 * s * (0.9 + 0.25 * r()), birch = sp === "birch";
    const bark = tint(S.bark, 0.92 + 0.16 * r(), r()), aoT = (t) => 0.72 + 0.28 * t;
    const trunk = path([x, y - 0.12, z], add(UP, lean), tH + 0.12, lod ? 3 : 5, mul(lean, 0.6), 0.04, r);
    tube(b, trunk, trunk.map((_, j) => R0 * (1.35 - 0.45 * j / (trunk.length - 1)) * (j === 0 ? 1.15 : 1)), lod ? 5 : 8, bark, r, aoT);
    if (birch && !lod) for (let k = 0; k < 7; k++) {
      const t = 0.15 + 0.8 * r(), [p] = along(trunk, t), a = r() * TAU;
      tube(b, [add(p, [Math.cos(a) * R0 * 0.98, -0.012 * s, Math.sin(a) * R0 * 0.98]), add(p, [Math.cos(a) * R0 * 0.98, 0.012 * s, Math.sin(a) * R0 * 0.98])], [R0 * 0.25, R0 * 0.25], 3, [0.12, 0.11, 0.1], r);
    }
    if (!lod) for (let k = 0; k < 4; k++) {
      const a = k / 4 * TAU + r();
      const d = [Math.cos(a), -0.55, Math.sin(a)];
      const P = path(add([x, y + 0.06 * s, z], mul([Math.cos(a), 0, Math.sin(a)], R0 * 0.6)), d, 0.2 * s, 2, [0, -0.3, 0], 0.05, r);
      tube(b, P, [R0 * 0.55, R0 * 0.35, R0 * 0.15], 5, bark, r, () => 0.78);
    }
    const top = trunk[trunk.length - 1], ctx = { b, r, lod, cr, S, bark, leaves: 0, s, tips: [] };
    const nl = S.lim[0] + Math.floor(r() * (S.lim[1] - S.lim[0] + 1));
    for (let k = 0; k < nl; k++) {
      const a = k / nl * TAU + r() * 0.8, el = S.el[0] + (S.el[1] - S.el[0]) * r(), d = norm([Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)]);
      grow(ctx, top, d, H * (0.42 + 0.12 * r()), R0 * 0.72, 0);
    }
    grow(ctx, top, norm(add(UP, mul(lean, 2))), H * 0.5, R0 * 0.6, 0);
    fill(b, cr, lod ? 120 : 130, S.L * s * (lod ? 1.5 : LEAF_K), S.W * s * (lod ? 1.5 : LEAF_K), S.pal, r, { ymin: -0.62, face: FACE });
    crownCore(b, cr, S, rng(r() * 4294967296 >>> 0), birch ? 0.64 : 0.76, ctx.tips, s, lod);
    return { H, cr };
  }
  function shadeLeaves(b, C, Rr, n, L, W, pal, cr, rc) {
    for (let i = 0; i < n; i++) {
      let u = randUnit(rc);
      if (dot(u, VIEW) < -0.2) u = mul(u, -1);
      const dpt = 0.92 + 0.32 * rc(), q = [C[0] + u[0] * Rr[0] * dpt, C[1] + u[1] * Rr[1] * dpt, C[2] + u[2] * Rr[2] * dpt];
      const cn = norm([u[0] / Rr[0], u[1] / Rr[1], u[2] / Rr[2]]);
      let pn = norm(add(add(mul(VIEW, 0.62), mul(cn, 0.38)), mul(randUnit(rc), 0.28)));
      let dir = norm(add(randUnit(rc), [0, -0.3, 0]));
      dir = sub(dir, mul(pn, dot(dir, pn)));
      dir = len(dir) < 0.1 ? perp(pn) : norm(dir);
      const sz = 0.85 + 0.4 * rc(), kk = 0.9 + 0.2 * rc(), nl = norm(add(mul(cn, 0.8), [0, 0.2, 0])), c1 = crownTone(pal, cr, q, nl, kk, rc());
      leaf(b, sub(q, mul(dir, L * sz * 0.5)), dir, pn, L * sz, W * sz, mul(c1, 0.88), c1, nl, 0.25 + 0.25 * rc());
    }
  }
  function crownCore(b, cr, S, rc, k, tips, s, lod) {
    if (!tips.length) return;
    const dark = [mul(S.pal[0], 0.8), mul(lerp(S.pal[0], S.pal[1], 0.4), 0.85)], col = (p, n) => crownTone(dark, cr, p, n, 0.92, 0.5);
    const mid = [mul(S.pal[0], 0.9), mul(lerp(S.pal[0], S.pal[1], 0.6), 0.9)];
    const G = mul(tips.reduce((a, t) => add(a, t), [0, 0, 0]), 1 / tips.length), ext = [0, 0, 0];
    for (const t of tips) for (let i = 0; i < 3; i++) ext[i] = Math.max(ext[i], Math.abs(t[i] - G[i]));
    const Gu = add(G, [0, ext[1] * 0.15, 0]);
    const Rm = ext.map((e, i) => Math.max(0.08 * s, e * (i === 1 ? 0.45 : 0.55) * k / 0.76)), L = S.L * s * (lod ? 1.5 : LEAF_K) * 1.25, W = S.W * s * (lod ? 1.5 : LEAF_K) * 1.4;
    blob(b, Gu, mul(Rm, 0.7), 8, 5, col, rc, 0.1);
    shadeLeaves(b, Gu, Rm, lod ? 30 : 44, L, W, mid, cr, rc);
    const st = Math.max(1, Math.floor(tips.length / 12));
    for (let i = 0; i < tips.length; i += st) {
      const t = tips[i], d = len(sub(t, G)), rr = clamp(0.36 * d * k / 0.76, 0.07 * s, 0.32 * Math.max(cr.r[0], cr.r[2])), c = lerp(Gu, t, 0.55);
      blob(b, c, [rr * 0.62, rr * 0.5, rr * 0.62], 6, 4, col, rc, 0.12);
      shadeLeaves(b, c, [rr, rr * 0.8, rr], lod ? 3 : 4, L * 0.9, W * 0.9, mid, cr, rc);
    }
  }
  function grow(ctx, p, d, L, r0, lvl) {
    const { b, r, lod, cr, S } = ctx, maxL = lod ? 2 : 3;
    const ns = lvl === 0 ? 4 : 3, bend = lvl < 2 ? [0, 0.25, 0] : [0, -0.12, 0];
    let P = path(p, d, L, ns, bend, lvl ? 0.12 : 0.06, r);
    const [, dist, e] = crownNormal(cr, P[P.length - 1]);
    if (dist > 1.02) {
      const k = 1.02 / dist;
      P = P.map((q, i) => i === 0 ? q : lerp(p, q, k));
    }
    const R = P.map((_, j) => Math.max(35e-4 * ctx.s, r0 * (1 - 0.5 * j / (P.length - 1))));
    if (lvl <= 1) tube(b, P, R, lvl === 0 ? lod ? 4 : 6 : lod ? 3 : 4, ctx.bark, r, (t) => 0.75 + 0.25 * t);
    const tip = P[P.length - 1], td = norm(sub(tip, P[P.length - 2]));
    if (lvl >= maxL || L < 0.12 * ctx.s) {
      const n = lod ? 8 : 7, sc = lod ? 1.6 : LEAF_K;
      ctx.tips.push(tip);
      cluster(b, tip, td, cr, n, S.L * ctx.s * sc, S.W * ctx.s * sc, S.pal, r, { face: FACE });
      if (S.fruit && r() < (lod ? 0.3 : 0.5)) for (let q = 0, nq = 1 + (r() < 0.4 ? 1 : 0); q < nq; q++) {
        const R2 = 0.026 * ctx.s * (0.85 + 0.3 * r()), c = add(tip, add(mul(randUnit(r), S.L * ctx.s * 0.6), [0, -R2 * 1.6, 0])), yy = [], rr = [], hue = r();
        for (let j = 0; j <= 4; j++) {
          const ph2 = -Math.PI / 2 + Math.PI * j / 4;
          yy.push(c[1] + Math.sin(ph2) * R2 * 0.92);
          rr.push(Math.max(R2 * 0.08, Math.cos(ph2) * R2));
        }
        core(b, c[0], c[2], yy, rr, lerp([0.74, 0.14, 0.09], [0.86, 0.62, 0.16], hue * 0.45), 1, 1, lod ? 5 : 7);
      }
      if (!lod && r() < 0.8) {
        const [q, qd] = along(P, 0.5);
        cluster(b, q, norm(add(qd, randUnit(r))), cr, 4, S.L * ctx.s * LEAF_K, S.W * ctx.s * LEAF_K, S.pal, r, { ao: 0.9, face: FACE });
      }
      return;
    }
    const nc = lvl === 0 ? 3 + (r() < 0.5 ? 1 : 0) : 2 + (r() < 0.45 ? 1 : 0), ph = r() * TAU;
    for (let k = 0; k < nc; k++) {
      const t = 0.4 + 0.6 * (k + 0.5 + (r() - 0.5) * 0.6) / nc, [q, qd] = along(P, t), ax = rot(perp(qd), qd, ph + k * 2.4);
      const cd = norm(add(rot(qd, ax, 0.55 + 0.35 * r()), [0, lvl ? 0.05 : 0.15, 0]));
      grow(ctx, q, cd, L * (0.5 + 0.18 * r()) * (1.1 - 0.3 * t), r0 * (0.75 - 0.25 * t), lvl + 1);
    }
    grow(ctx, tip, norm(add(td, mul(randUnit(r), 0.25))), L * (0.45 + 0.15 * r()), r0 * 0.55, lvl + 1);
  }
  const ARC5 = [-1, -0.5, 0, 0.5, 1].map((a) => [Math.sin(a * 1.2), Math.cos(a * 1.2) - 1, a]), ARC3 = [-1, 0, 1].map((a) => [Math.sin(a * 1.2), Math.cos(a * 1.2) - 1, a]);
  function frond(b, P, W, droop, pal, cn0, ao, r, M, thin, sref) {
    const ARC = thin ? ARC3 : ARC5, n = P.length, base = b.pos.length / 3, hF = r(), kF = 0.95 + 0.1 * r(), NA = ARC.length;
    for (let j = 0; j <= M; j++) {
      const u = 1 - Math.pow(1 - j / M, 1.4), [c, T] = along(P, u);
      let S = sref ? sub(sref, mul(T, dot(sref, T))) : cross(UP, T);
      if (len(S) < 0.2) S = perp(T);
      S = norm(S);
      let Nf = norm(cross(T, S));
      if (Nf[1] < 0 && !sref) Nf = mul(Nf, -1);
      const rise = 0.32 + 0.68 * Math.sin(Math.min(1, u / 0.42) * Math.PI / 2), fall = u > 0.42 ? Math.sqrt(Math.max(0, 1 - ((u - 0.42) / 0.58) ** 2)) : 1, w = W * rise * fall;
      const cc0 = cn0(c), young = sm(0.55, 1, u), aoJ = ao * kF * (0.72 + 0.28 * u), h = hF;
      r();
      const cc = lerp(pal[0], pal[2], young * 0.22), ce = lerp(pal[1], pal[2], young * 0.32);
      for (let k = 0; k < NA; k++) {
        const [sx, dy, a] = ARC[k], ea = Math.abs(a);
        const nA = norm(add(mul(S, sx), mul(Nf, 1 + dy))), nn = norm(add(mul(cc0, 0.66), mul(nA, 0.34)));
        vtx(b, add(c, add(mul(S, sx * w), mul(Nf, w * (0.14 + dy * droop * 0.85)))), nn, tint(lerp(cc, ce, ea), aoJ * (0.9 + 0.1 * ea) * (k === 0 ? 0.94 : 1), h), 1);
      }
    }
    for (let j = 0; j < M; j++) for (let k = 0; k < NA - 1; k++) {
      const a = base + j * NA + k, q = a + NA;
      b.idx.push(a, q, a + 1, a + 1, q, q + 1);
    }
    return n;
  }
  const CONIF = {
    spruce: { bark: [0.4, 0.28, 0.2], pal: [[0.08, 0.25, 0.15], [0.14, 0.36, 0.21], [0.38, 0.55, 0.24]], H: [2.1, 2.6], R: [0.5, 0.62], wh: [15, 19], k: [4, 6], droop: 1.15, W: 0.26, tilt: -0.5, up: 0.5, curt: 4, cl: 0.32, jit: 1 },
    fir: { bark: [0.5, 0.47, 0.43], pal: [[0.09, 0.28, 0.23], [0.15, 0.38, 0.32], [0.32, 0.53, 0.38]], H: [2.2, 2.7], R: [0.44, 0.55], wh: [13, 16], k: [5, 6], droop: 1, W: 0.3, tilt: -0.42, up: 0.38, curt: 2, cl: 0.28, jit: 1 },
    larch: { bark: [0.46, 0.3, 0.21], pal: [[0.25, 0.38, 0.17], [0.34, 0.48, 0.22], [0.46, 0.57, 0.27]], H: [2, 2.5], R: [0.46, 0.6], wh: [9, 11], k: [5, 6], droop: 1.3, W: 0.24, tilt: -0.55, up: 0.3, curt: 4, cl: 0.5, jit: 1 },
    young: { bark: [0.38, 0.27, 0.19], pal: [[0.09, 0.27, 0.15], [0.15, 0.39, 0.22], [0.4, 0.57, 0.25]], H: [0.9, 1.25], R: [0.34, 0.42], wh: [9, 12], k: [4, 5], droop: 1.1, W: 0.3, tilt: -0.45, up: 0.42, curt: 2, cl: 0.3, jit: 1 }
  };
  function conifer(b, x, y, z, s, sp, r, lod) {
    const S = CONIF[sp], H = (S.H[0] + (S.H[1] - S.H[0]) * r()) * s, Rb = (S.R[0] + (S.R[1] - S.R[0]) * r()) * s, h0 = H * (sp === "larch" ? 0.22 : 0.1 + 0.05 * r());
    const lean = [(r() - 0.5) * 0.06, 0, (r() - 0.5) * 0.04], R0 = 0.045 * s * (0.9 + 0.2 * r()), bark = tint(S.bark, 0.9 + 0.2 * r(), r());
    const ax = (h) => [x + lean[0] * h, y + h, z + lean[2] * h];
    const trunk = [];
    for (let j = 0; j <= 6; j++) trunk.push(ax(-0.1 + (H + 0.1) * j / 6));
    tube(b, trunk, trunk.map((_, j) => Math.max(4e-3 * s, R0 * (1.3 - 1.15 * j / 6))), lod ? 5 : 7, bark, r, (t) => 0.7 + 0.3 * t);
    const cone = { c: ax(H * 0.45), r: [Rb, H * 0.6, Rb] };
    {
      const yy = [], rr = [], kc = lod ? 0.86 : 0.58;
      for (let j = 0; j <= 6; j++) {
        const t = j / 6, h = h0 + (H * 0.9 - h0) * t;
        yy.push(y + h);
        rr.push(Math.max(0.01 * s, Rb * kc * Math.pow(1 - t * 0.97, 0.85)));
      }
      const a0 = ax(0);
      core(b, a0[0], a0[2], yy, rr, tint(lerp(S.pal[0], S.pal[1], 0.55), 0.85, 0.5), 1, 1, lod ? 8 : 10);
    }
    const cn0 = (q) => {
      const a = ax(q[1] - y), v = [q[0] - a[0], 0, q[2] - a[2]], l = len(v) || 1;
      return norm([v[0] / l, Rb / H * 1.4 + 0.25, v[2] / l]);
    };
    const NW = lod ? Math.max(6, S.wh[0] - 2) : S.wh[0] + Math.floor(r() * (S.wh[1] - S.wh[0] + 1)), M = 6, WL = lod ? 2.6 : 1;
    let az = r() * TAU;
    for (let w = 0; w < NW; w++) {
      const t = Math.pow(w / (NW - 1), 0.92), hw = h0 + (H * 0.93 - h0) * t, k = (lod ? S.k[0] - 2 : S.k[0] + Math.floor(r() * (S.k[1] - S.k[0] + 1))) - (t > 0.8 ? 1 : 0);
      const Lb = Rb * Math.pow(1 - t, 0.85) * (0.86 + 0.24 * r()) + 0.05 * s, aoW = 0.62 + 0.38 * t;
      const dH = (H * 0.93 - h0) / Math.max(1, NW - 1);
      for (let i = 0; i < k; i++) {
        az += TAU / k + (r() - 0.5) * 0.7;
        const out = [Math.cos(az), 0, Math.sin(az)], tilt = S.tilt * (1.2 - 0.7 * t) + (r() - 0.5) * (S.jit ? 0.3 : 0.12);
        const hb = S.jit ? hw + (r() - 0.5) * dH * 0.9 : hw, Lbi = S.jit ? Lb * (0.72 + 0.5 * r()) : Lb;
        const st = add(ax(hb), mul(out, R0 * 0.6)), d0 = norm(add(out, [0, tilt, 0]));
        const P = path(st, d0, Lbi, lod ? 3 : 5, [0, S.up, 0], 0.05, r);
        if (!lod || w % 2 === 0) tube(b, P.slice(0, 3), [R0 * 0.32 * (1 - t * 0.5), R0 * 0.22, R0 * 0.12], 3, bark, r, () => 0.7);
        frond(b, P.map((q, j) => j === 0 ? add(q, mul(out, Lb * 0.12)) : q), (Lb * S.W * (0.9 + 0.2 * r()) + 0.03 * s) * WL, S.droop, S.pal, cn0, aoW, r, M, false);
        if (!lod && S.curt && Lb > 0.14 * s) for (let q = 0; q < Math.min(S.curt, 3); q++) {
          const [p1] = along(P, 0.3 + 0.55 * (q + r() * 0.6) / Math.min(S.curt, 3)), dd = norm(add(add(mul(out, 0.3), [0, -1, 0]), mul(randUnit(r), 0.15)));
          frond(b, path(p1, dd, Lb * ((S.cl || 0.22) + 0.16 * r()) * (1 - 0.4 * t), 3, mul(out, 0.2), 0.04, r), Lb * S.W * 0.45 + 0.012 * s, 0.35, S.pal, cn0, aoW * 0.88, r, 3, true, out);
        }
        if (!lod && Lb > 0.18 * s) for (let q = 0; q < 2; q++) {
          const [p1, d1] = along(P, 0.45 + 0.25 * q), sd = q ? 1 : -1, dd = norm(add(rot(d1, UP, sd * (0.7 + 0.3 * r())), [0, -0.15, 0]));
          const P2 = path(p1, dd, Lb * (0.38 + 0.1 * r()), 3, [0, S.up * 0.5, 0], 0.05, r);
          frond(b, P2, Lb * S.W * 0.62 + 0.02 * s, S.droop, S.pal, cn0, aoW * 0.95, r, 3, false);
        }
      }
      if (!lod && sp === "spruce" && w < NW - 2 && w % 2 === 0) for (let i = 0; i < 1; i++) {
        const hm = hw + (H * 0.93 - h0) / (NW - 1) * (0.4 + 0.2 * i), a = r() * TAU, out = [Math.cos(a), 0, Math.sin(a)];
        const P = path(add(ax(hm), mul(out, R0 * 0.5)), norm(add(out, [0, -0.2, 0])), Lb * 0.55, 3, [0, S.up * 0.6, 0], 0.05, r);
        frond(b, P, Lb * 0.55 * S.W + 0.02 * s, S.droop, S.pal, cn0, aoW * 0.9, r, 3, false);
      }
    }
    const tipP = path(ax(H * 0.9), UP, H * 0.14, 3, [0, 0, 0], 0.02, r);
    {
      frond(b, tipP, 0.05 * s, 0.5, S.pal, cn0, 1, r, 4, false);
      const [p2, d2] = along(tipP, 0.2);
      for (let i = 0; i < 3; i++) {
        const a = i / 3 * TAU + r();
        frond(b, path(p2, norm([Math.cos(a) * 0.45, 1, Math.sin(a) * 0.45]), H * 0.055, 2, [0, 0.4, 0], 0.03, r), 0.035 * s, 0.5, S.pal, cn0, 1, r, 3, true);
      }
    }
    return { H, cr: cone };
  }
  function pine(b, x, y, z, s, r, lod) {
    const H = (2 + 0.4 * r()) * s, R0 = 0.06 * s, bark = tint([0.46, 0.33, 0.25], 0.9 + 0.2 * r(), r()), pal = [[0.09, 0.25, 0.16], [0.16, 0.37, 0.22], [0.32, 0.5, 0.26]];
    const trunk = path([x, y - 0.1, z], [0.08, 1, 0], H * 0.75, lod ? 3 : 5, [0.12, 0, 0], 0.05, r);
    tube(b, trunk, trunk.map((_, j) => R0 * (1.3 - 0.7 * j / (trunk.length - 1))), lod ? 5 : 7, bark, r, (t) => 0.72 + 0.28 * t);
    const top = trunk[trunk.length - 1], cr = { c: add(top, [0, 0.1 * s, 0]), r: [0.72 * s, 0.36 * s, 0.58 * s] };
    const nb = lod ? 6 : 10 + Math.floor(r() * 3), hT = r();
    const palP = [[0.18, 0.39, 0.25], [0.27, 0.51, 0.31], [0.47, 0.66, 0.36]], FV = norm([0, 0.75, -0.65]);
    const cnP = (q) => norm(add(add(crownNormal(cr, q)[0], [0, 0.7, 0]), mul(VIEW, 0.35)));
    const brush = (e, d, ks, n, thin) => {
      const a0 = r() * TAU;
      for (let i = 0; i < n; i++) {
        const a = a0 + i / n * TAU + (r() - 0.5) * 0.5, up = i === 0 ? 0.95 : 0.15 + 0.5 * r(), dd = norm(add(mul(d, 0.45), [Math.cos(a) * 0.85, up, Math.sin(a) * 0.75]));
        const Lf = (thin ? 0.2 : 0.31) * ks * (0.8 + 0.4 * r()), Pf = path(sub(e, mul(d, Lf * 0.15)), dd, Lf, 3, [0, 0.4, 0], 0.05, r);
        let sr = cross(FV, norm(sub(Pf[3], Pf[0])));
        if (len(sr) < 0.25) sr = cross(UP, norm(sub(Pf[3], Pf[0])));
        if (len(sr) < 0.25) sr = [1, 0, 0];
        frond(b, Pf, Lf * (thin ? 0.42 : 0.5), 0.7, palP, cnP, 0.86 + 0.14 * clamp((Pf[3][1] - cr.c[1]) / cr.r[1] * 0.5 + 0.5, 0, 1), r, thin ? 3 : 4, !!thin, norm(sr));
      }
    };
    for (let k = 0; k < nb; k++) {
      const t = 0.4 + 0.6 * (k + r()) / nb, [p] = along(trunk, t), a = k * 2.4 + r() * 0.6, d = norm([Math.cos(a), 0.25 + 0.45 * r() + 0.3 * t, Math.sin(a) * 0.85]);
      const P = path(p, d, (0.38 + 0.3 * r()) * s * (1.3 - t * 0.5), 3, [0, 0.3, 0], 0.08, r);
      tube(b, P, [R0 * 0.5, R0 * 0.35, R0 * 0.22, R0 * 0.14], lod ? 3 : 4, bark, r, () => 0.8);
      const e = P[P.length - 1], ks = (0.85 + 0.3 * r()) * s;
      brush(e, norm(sub(e, P[P.length - 2])), ks, lod ? 5 : 9 + Math.floor(r() * 2), false);
      if (!lod) {
        const [pm, dm] = along(P, 0.55);
        brush(pm, dm, ks * 0.8, 5, false);
      }
      if (!lod) for (let q = 0; q < 3; q++) {
        const [p1, d1] = along(P, 0.55 + 0.4 * q / 2), dd = norm(add(add(d1, mul(randUnit(r), 0.8)), [0, 0.3, 0]));
        const P2 = path(p1, dd, 0.15 * s * (0.8 + 0.4 * r()), 2, [0, 0.2, 0], 0.1, r);
        tube(b, P2, [R0 * 0.14, R0 * 0.1, R0 * 0.07], 3, bark, r, () => 0.85);
        const k2 = (0.75 + 0.35 * r()) * s;
        brush(P2[2], norm(sub(P2[2], P2[1])), k2, 4, true);
      }
    }
    return { H, cr };
  }
  function coniferLite(b, x, y, z, s, sp, r, q) {
    const S = CONIF[sp], H = (S.H[0] + (S.H[1] - S.H[0]) * r()) * s, Rb = (S.R[0] + (S.R[1] - S.R[0]) * r()) * s * 1.02, h0 = H * (sp === "larch" ? 0.2 : 0.09 + 0.05 * r());
    const lean = [(r() - 0.5) * 0.06, 0, (r() - 0.5) * 0.04], R0 = 0.045 * s * (0.9 + 0.2 * r()), bark = tint(S.bark, 0.9 + 0.2 * r(), r());
    const ax = (h) => [x + lean[0] * h, y + h, z + lean[2] * h];
    tube(b, [ax(-0.1), ax(h0 * 0.5), ax(h0 + 0.25 * H)], [R0 * 1.25, R0, R0 * 0.75], 5, bark, r, (t) => 0.7 + 0.3 * t);
    const seg = q ? 12 : 16, NT = Math.max(4, Math.round((sp === "young" ? 5 : sp === "larch" ? 6 : sp === "fir" ? 7 : 8) + (q ? -1 : 0) + r() * 1.4)), nL = (q ? 4 : 5) + Math.floor(r() * 2);
    const top = H * 0.985, hF = r(), kT = 0.94 + 0.12 * r(), hang = sp === "fir" ? 0.32 : sp === "larch" ? 0.5 : 0.42;
    for (let i = 0; i < NT; i++) {
      const u0 = i / NT, u1 = (i + 1) / NT, th = (top - h0) / NT, yHem = h0 + (top - h0) * u0, last = i === NT - 1;
      const yTop = last ? top : h0 + (top - h0) * u1 + th * 0.55, rHem = Rb * Math.pow(1 - u0 * 0.93, 0.92) * (0.9 + 0.18 * r()), ph = r() * TAU, aoT = 0.66 + 0.34 * u0;
      const prof = [[last ? 0 : rHem * 0.14, yTop, 0], [rHem, yHem, 1], [rHem * 0.74, yHem + th * 0.14, 0.7]];
      const base = b.pos.length / 3;
      for (let j = 0; j < prof.length; j++) {
        const [pr, py, lw] = prof[j], jn = prof[Math.min(2, j + 1)], jp = prof[Math.max(0, j - 1)], dr = jn[0] - jp[0], dy = jn[1] - jp[1];
        for (let k = 0; k < seg; k++) {
          const a = k / seg * TAU, lob = 0.5 + 0.5 * Math.cos(nL * a + ph), lr = 1 + 0.22 * lw * (lob - 0.5), ca = Math.cos(a), sa = Math.sin(a);
          const yy = py - lw * lob * th * hang * 0.35, c = ax(yy), p = [c[0] + ca * pr * lr, c[1], c[2] + sa * pr * lr];
          let n = j === 2 ? norm([ca * 0.4, -0.9, sa * 0.4]) : (() => {
            const l = Math.hypot(dr, dy) || 1, nr = -dy / l, ny = dr / l;
            return norm([ca * nr + ca * 0.25, ny + 0.15, sa * nr + sa * 0.25]);
          })();
          const lt = 0.5 + 0.5 * dot(n, SUNV), tip = lw * lob;
          const cc = j === 2 ? tint(lerp(S.pal[0], S.pal[1], 0.25), aoT * kT * 0.84, hF) : tint(lerp(lerp(S.pal[0], S.pal[1], clamp(0.2 + 0.6 * lt, 0, 1)), S.pal[2], 0.16 * tip * (j === 1 ? 1 : 0.5)), aoT * kT * (j === 0 ? 0.86 : 1), hF);
          vtx(b, p, n, cc, 1);
        }
      }
      for (let j = 0; j < prof.length - 1; j++) for (let k = 0; k < seg; k++) {
        const k2 = (k + 1) % seg, a = base + j * seg + k, bb = base + j * seg + k2, c = base + (j + 1) * seg + k, d = base + (j + 1) * seg + k2;
        b.idx.push(a, c, bb, bb, c, d);
      }
    }
    return { H, cr: { c: ax(H * 0.45), r: [Rb, H * 0.6, Rb] } };
  }
  function broadLite(b, x, y, z, s, sp, r, q) {
    const S = BROAD[sp], H = (S.H[0] + (S.H[1] - S.H[0]) * r()) * s, cw = (S.cw[0] + (S.cw[1] - S.cw[0]) * r()) * s, tH = H * (0.34 + 0.1 * r());
    const lean = [(r() - 0.5) * 0.12, 0, (r() - 0.5) * 0.06], cr = { c: [x + lean[0] * H, y + H * 0.6, z + lean[2] * H], r: [cw, H * (0.36 + 0.06 * r()), cw * (0.85 + 0.2 * r())] };
    const R0 = 0.055 * s * (0.9 + 0.25 * r()), birch = sp === "birch", bark = tint(S.bark, 0.92 + 0.16 * r(), r());
    const trunk = path([x, y - 0.12, z], add(UP, lean), tH + 0.12, 3, mul(lean, 0.6), 0.04, r);
    tube(b, trunk, trunk.map((_, j) => R0 * (1.35 - 0.45 * j / (trunk.length - 1)) * (j === 0 ? 1.15 : 1)), 6, bark, r, (t) => 0.72 + 0.28 * t);
    const top = trunk[trunk.length - 1], nl = S.lim[0] + Math.floor(r() * (S.lim[1] - S.lim[0] + 1)) + (birch ? 1 : 0), ends = [];
    for (let k = 0; k < nl; k++) {
      const a = k / nl * TAU + r() * 0.8, el = S.el[0] + (S.el[1] - S.el[0]) * r(), d = norm([Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)]);
      let P = path(top, d, H * (0.36 + 0.1 * r()), 2, [0, 0.2, 0], 0.08, r);
      const [, dist] = crownNormal(cr, P[2]);
      if (dist > 0.7) P = P.map((p, i) => i ? lerp(top, p, 0.7 / dist) : p);
      tube(b, P, [R0 * 0.7, R0 * 0.48, R0 * 0.3], 4, bark, r, (t) => 0.75 + 0.25 * t);
      ends.push(P[2]);
    }
    ends.push(add(cr.c, [0, cr.r[1] * 0.35, 0]));
    const pal = S.pal, kT = 0.95 + 0.1 * r(), hT = r(), col = (p, n) => crownTone(pal, cr, p, n, kT, hT);
    const sg = q ? 12 : 14, rg = q ? 7 : 8;
    clump(b, cr.c, [cr.r[0] * 0.56, cr.r[1] * 0.55, cr.r[2] * 0.56], q ? 9 : 10, 5, (p, n) => crownTone(pal, cr, p, n, kT * 0.84, hT), r, 0.2);
    for (let i = 0; i < 3; i++) {
      const a = r() * TAU, u = [Math.cos(a) * 0.62, 0.25 + 0.4 * r(), Math.sin(a) * 0.62];
      ends.push([cr.c[0] + u[0] * cr.r[0], cr.c[1] + u[1] * cr.r[1], cr.c[2] + u[2] * cr.r[2]]);
    }
    for (const e of ends) {
      const k = (birch ? 0.32 : 0.4) * (0.85 + 0.3 * r()), c = lerp(cr.c, e, 1.02), Rk = [cr.r[0] * k, cr.r[1] * k * (birch ? 0.8 : 0.92), cr.r[2] * k];
      clump(b, c, Rk, sg, rg, col, r, 0.36);
      const np = q ? 1 : 2;
      for (let j = 0; j < np; j++) {
        const o = norm(add(sub(c, cr.c), mul(randUnit(r), 0.9))), kp = 0.42 + 0.18 * r(), pc = [c[0] + o[0] * Rk[0] * 0.78, c[1] + o[1] * Rk[1] * 0.7 - Rk[1] * 0.1, c[2] + o[2] * Rk[2] * 0.78];
        clump(b, pc, mul(Rk, kp), 8, 5, col, r, 0.3);
      }
    }
    const nLf = q ? 48 : 56;
    for (let i = 0; i < nLf; i++) {
      const u = randUnit(r);
      if (u[1] < -0.3) continue;
      const pq = [cr.c[0] + u[0] * cr.r[0] * 0.86, cr.c[1] + u[1] * cr.r[1] * 0.86, cr.c[2] + u[2] * cr.r[2] * 0.86], cn = crownNormal(cr, pq)[0];
      let pn = norm(add(add(mul(cn, 0.4), mul(VIEW, 0.6)), mul(UP, 0.1))), dir = norm(add(randUnit(r), [0, -0.3, 0]));
      dir = norm(sub(dir, mul(pn, dot(dir, pn))));
      if (len(dir) < 0.1) dir = perp(pn);
      const c1 = crownTone(pal, cr, pq, cn, kT * 1.04, hT), sz = (q ? 2.4 : 2) * s * (0.8 + 0.4 * r());
      leaf(b, pq, dir, pn, S.L * sz, S.W * sz, mul(c1, 0.85), c1, norm(add(mul(cn, 0.85), [0, 0.15, 0])), 0.3);
    }
    if (S.fruit) for (let i = 0; i < 6; i++) {
      const u = randUnit(r), pq = [cr.c[0] + u[0] * cr.r[0] * 0.8, cr.c[1] - Math.abs(u[1]) * cr.r[1] * 0.5, cr.c[2] - Math.abs(u[2]) * cr.r[2] * 0.85], R = 0.03 * s, hue = r();
      blob(b, pq, [R, R * 0.92, R], 6, 4, () => lerp([0.74, 0.14, 0.09], [0.86, 0.62, 0.16], hue * 0.45), r, 0);
    }
    return { H, cr };
  }
  const triN = (b, i0, i1, i2) => {
    const P = b.pos, N = b.nor, a = i0 * 3, q = i1 * 3, c = i2 * 3;
    const ux = P[q] - P[a], uy = P[q + 1] - P[a + 1], uz = P[q + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const g = (uy * vz - uz * vy) * (N[a] + N[q] + N[c]) + (uz * vx - ux * vz) * (N[a + 1] + N[q + 1] + N[c + 1]) + (ux * vy - uy * vx) * (N[a + 2] + N[q + 2] + N[c + 2]);
    if (g > 0) b.idx.push(i0, i2, i1);
    else b.idx.push(i0, i1, i2);
  };
  const grid = (b, base, M, NA) => {
    for (let j = 0; j < M; j++) for (let k = 0; k < NA - 1; k++) {
      const a = base + j * NA + k;
      triN(b, a, a + 1, a + NA);
      triN(b, a + 1, a + NA + 1, a + NA);
    }
  };
  const pawY = (L, drop, curl, ue) => L * (-drop * (1 - (1 - ue) * (1 - ue)) + curl * ue * ue * ue);
  function paw(b, o, out, L, W, drop, curl, pal, cn, tone, M, NA) {
    const S = norm(cross(UP, out)), base = b.pos.length / 3;
    for (let j = 0; j <= M; j++) {
      const ue = 1 - Math.pow(1 - j / M, 1.25), yy = pawY(L, drop, curl, ue), c = [o[0] + out[0] * L * ue, o[1] + yy, o[2] + out[2] * L * ue];
      const rise = 0.3 + 0.7 * Math.sin(Math.min(1, ue / 0.55) * Math.PI / 2), fall = ue > 0.5 ? Math.sqrt(Math.max(0, 1 - ((ue - 0.5) / 0.5) ** 2)) : 1, w = W * rise * Math.max(fall, 0.1);
      const zig = j > 0 && j < M ? j % 2 ? 1.18 : 0.84 : 1, fwd = j > 0 && j < M && j % 2 ? 0.4 * L / M : 0, young = sm(0.5, 1, ue), aoU = tone.ao * (0.5 + 0.5 * sm(0, 0.55, ue));
      for (let k = 0; k < NA; k++) {
        const a = k / (NA - 1) * 2 - 1, ea = Math.abs(a), edge = ea > 0.99, ww = w * (edge ? zig : 1), back = ea * ea * w * 0.3;
        const bk = back - (edge ? fwd : 0), p = [c[0] + S[0] * a * ww - out[0] * bk, c[1] - 0.6 * ww * a * a, c[2] + S[2] * a * ww - out[2] * bk];
        const nn = norm(add(mul(cn, 0.55), add(mul(UP, 0.45 * (1 - 0.5 * a * a)), mul(S, 0.6 * a))));
        const col = lerp(lerp(pal[0], pal[1], sm(0.05, 0.6, ue) * (1 - 0.45 * ea * ea)), pal[2], young * (0.8 - 0.45 * ea) * tone.y);
        vtx(b, p, nn, tint(col, aoU * tone.k * (1 - 0.3 * a * a), tone.h), 1);
      }
    }
    grid(b, base, M, NA);
  }
  function curtain(b, o, out, L, drop, curl, hang, pal, cn, tone, r) {
    const S0 = norm(cross(UP, out)), S = dot(S0, VIEW) < 0 ? mul(S0, -1) : S0, base = b.pos.length / 3, n = 4, nn = norm(add(mul(cn, 0.7), mul(S, 0.5)));
    for (let j = 0; j <= n; j++) {
      const ue = 0.3 + 0.62 * j / n, c = [o[0] + out[0] * L * ue, o[1] + pawY(L, drop, curl, ue) - 0.012 * L, o[2] + out[2] * L * ue];
      const hg = hang * Math.sin((j + 0.6) / (n + 1.2) * Math.PI) * (0.65 + 0.7 * r()), sd = (r() - 0.5) * 0.35 * hang;
      vtx(b, c, nn, tint(pal[0], tone.ao * tone.k * 0.86, tone.h), 1);
      vtx(b, [c[0] + S[0] * sd, c[1] - hg, c[2] + S[2] * sd], nn, tint(lerp(pal[0], pal[1], 0.55), tone.ao * tone.k * 0.92, tone.h), 1);
    }
    grid(b, base, n, 2);
  }
  const CONIF2 = {
    spruce: { pal: [[0.05, 0.2, 0.12], [0.13, 0.37, 0.19], [0.47, 0.63, 0.27]], nt: 12, kb: 9, drop: 0.5, curl: 0.2, wk: 1, hang: 0.3 },
    fir: { pal: [[0.05, 0.21, 0.16], [0.13, 0.38, 0.27], [0.4, 0.61, 0.4]], nt: 11, kb: 9, drop: 0.3, curl: 0.12, wk: 1.08, hang: 0 },
    larch: { pal: [[0.19, 0.31, 0.13], [0.33, 0.47, 0.2], [0.58, 0.66, 0.29]], nt: 9, kb: 7, drop: 0.6, curl: 0.16, wk: 0.72, hang: 0.4 },
    young: { pal: [[0.06, 0.22, 0.12], [0.15, 0.4, 0.2], [0.5, 0.66, 0.28]], nt: 7, kb: 7, drop: 0.42, curl: 0.2, wk: 1.05, hang: 0 }
  };
  function conifer2(b, x, y, z, s, sp, r, lod) {
    const S = CONIF[sp], C = CONIF2[sp], H = (S.H[0] + (S.H[1] - S.H[0]) * r()) * s, Rb = (S.R[0] + (S.R[1] - S.R[0]) * r()) * s * 1.06, h0 = H * (sp === "larch" ? 0.2 : 0.09 + 0.05 * r());
    const lean = [(r() - 0.5) * 0.07, 0, (r() - 0.5) * 0.05], R0 = 0.045 * s * (0.9 + 0.2 * r()), bark = tint(S.bark, 0.9 + 0.2 * r(), r());
    const hT = r(), kT = 0.9 + 0.22 * r(), slim = 0.9 + 0.22 * r(), rd = rng(r() * 4294967296 >>> 0), rx = rng(r() * 4294967296 >>> 0), far = lod >= 2;
    const pal = C.pal.map((c, i) => tint(c, kT * (i === 2 ? 0.96 + 0.1 * hT : 1), 0.2 + 0.6 * hT)), dark = [mul(pal[0], 0.8), mul(lerp(pal[0], pal[1], 0.45), 0.8), pal[1]];
    const ax = (h) => [x + lean[0] * h, y + h, z + lean[2] * h];
    const trunk = [];
    for (let j = 0; j <= 5; j++) trunk.push(ax(-0.1 + (H * 0.9 + 0.1) * j / 5));
    tube(b, trunk, trunk.map((_, j) => Math.max(5e-3 * s, R0 * (1.3 - 1.2 * j / 5))), lod ? 5 : 7, bark, r, (t) => 0.62 + 0.3 * t);
    const NT = Math.max(4, Math.round(C.nt * (far ? 0.7 : 1) * (sp === "young" ? 1 : 0.9 + 0.2 * rd()))), kB = lod ? C.kb - 2 : C.kb, top = H * 0.9, dH = (top - h0) / (NT - 1);
    const M = lod === 0 ? 6 : 3, NA = lod === 0 ? 5 : 3;
    let az0 = rd() * TAU;
    for (let i = 0; i < NT; i++) {
      const t = i / (NT - 1), hw = h0 + (top - h0) * Math.pow(t, 0.82), Lt = Rb * slim * Math.pow(1 - t * 0.9, 0.82) + 0.03 * s;
      const k = Math.max(3, Math.round(kB * (0.5 + 0.5 * (1 - t)))), drop = C.drop * (1 - 1.7 * Math.pow(t, 2.2));
      az0 += 2.4;
      const Wk = Math.min(0.5, Math.tan(Math.PI / k) * 1.05) * (lod ? Math.max(C.wk, 0.95) : C.wk) * (far ? 1.45 : lod ? 1.15 : 1);
      if (i < NT - 1 && (!lod || i % 2 === 0)) {
        const k2 = lod ? 3 : k;
        for (let q = 0; q < k2; q++) {
          const az = az0 + (q + 0.5) / k2 * TAU, out = [Math.cos(az), 0, Math.sin(az)], cn = norm([out[0], 0.35, out[2]]), lt = 0.5 + 0.5 * dot(cn, SUNV);
          paw(b, add(ax(hw - dH * 0.3), mul(out, R0 * 0.4)), out, Lt * 0.7, Lt * 0.7 * Math.min(lod ? 1.1 : 0.75, Math.tan(Math.PI / k2) * 1.25), drop + 0.3, 0, dark, cn, { h: 0.15 + 0.3 * lt, k: 0.7 + 0.2 * lt, ao: 0.62 + 0.3 * t, y: 0 }, lod ? 2 : 3, 3);
        }
      }
      for (let q = 0; q < k; q++) {
        const az = az0 + (q + (rd() - 0.5) * 0.55) / k * TAU, out = [Math.cos(az), 0, Math.sin(az)], L = Lt * (0.74 + 0.42 * rd()), hb = hw + (rd() - 0.5) * dH * 0.95, dr = drop * (0.82 + 0.36 * rd());
        const cn = norm([out[0], 0.5 + 0.5 * t, out[2]]), lt = 0.5 + 0.5 * dot(cn, SUNV);
        const tone = { h: 0.12 + 0.7 * lt + (rd() - 0.5) * 0.14, k: (0.7 + 0.5 * lt) * (0.94 + 0.12 * rd()), ao: 0.66 + 0.34 * t, y: 0.45 + 0.75 * lt };
        const o = add(ax(hb), mul(out, R0 * 0.5));
        paw(b, o, out, L, L * Wk, dr, C.curl, pal, cn, tone, M, NA);
        if (!lod && C.hang && L > 0.16 * s) curtain(b, o, out, L, dr, C.curl, L * C.hang * (1 - 0.5 * t), pal, cn, tone, rx);
      }
    }
    const tp = [ax(top - dH * 0.3), ax(top + (H - top) * 0.55), ax(H)];
    tube(b, tp, [0.016 * s, 0.011 * s, 3e-3 * s], lod ? 4 : 5, tint(lerp(pal[1], pal[2], 0.35), 1.05, 0.5), r, (t) => 0.85 + 0.25 * t);
    for (let q = 0, n = far ? 3 : 4; q < n; q++) {
      const az = az0 + 1.2 + q / n * TAU, out = [Math.cos(az), 0, Math.sin(az)], cn = norm([out[0], 0.9, out[2]]), lt = 0.5 + 0.5 * dot(cn, SUNV);
      paw(b, ax(top + (H - top) * (0.05 + 0.3 * (q % 2))), out, H * 0.05, H * 0.014, -0.75, 0.3, pal, cn, { h: 0.2 + 0.6 * lt, k: 0.8 + 0.4 * lt, ao: 1, y: 0.9 }, lod ? 2 : 3, 3);
    }
    return { H, cr: { c: ax(H * 0.45), r: [Rb, H * 0.6, Rb] } };
  }
  const PINE2 = { bark: [0.5, 0.33, 0.23], pal: [[0.05, 0.19, 0.125], [0.14, 0.37, 0.2], [0.5, 0.64, 0.27]] };
  function needles(b, c, ax, Rs, K, cup, cC, cV, cT, nn, rd, vr = 0.22, u0 = null, st = 1) {
    const u = u0 ? norm(sub(u0, mul(ax, dot(u0, ax)))) : perp(ax), v = cross(ax, u), ph = u0 ? 0 : rd() * TAU, i0 = b.pos.length / 3, n2 = K * 2;
    vtx(b, sub(c, mul(ax, Rs * 0.12)), nn, cC, 1);
    for (let i = 0; i < n2; i++) {
      const a = ph + (i + (i % 2 ? 0 : (rd() - 0.5) * 0.5)) / n2 * TAU, tip = i % 2 === 0, rr = tip ? Rs * (0.78 + 0.4 * rd()) : Rs * vr, ca = Math.cos(a) * st, sa = Math.sin(a);
      const rad = [u[0] * ca + v[0] * sa, u[1] * ca + v[1] * sa, u[2] * ca + v[2] * sa], lf = tip ? cup * rr : cup * rr * 0.4;
      vtx(b, [c[0] + rad[0] * rr + ax[0] * lf, c[1] + rad[1] * rr + ax[1] * lf, c[2] + rad[2] * rr + ax[2] * lf], tip ? norm([nn[0] + rad[0] * 0.3, nn[1] + rad[1] * 0.3, nn[2] + rad[2] * 0.3]) : nn, tip ? cT : cV, 1);
    }
    for (let i = 0; i < n2; i++) triN(b, i0, i0 + 1 + i, i0 + 1 + (i + 1) % n2);
  }
  function pine2(b, x, y, z, s, r, lod) {
    const far = lod >= 2, H = (2.15 + 0.5 * r()) * s, R0 = 0.07 * s * (0.9 + 0.2 * r()), hT = r(), kT = 0.9 + 0.22 * r(), Wc = 0.72 * s * (0.92 + 0.22 * r());
    const bark = tint(PINE2.bark, 0.9 + 0.2 * r(), r()), pal = PINE2.pal.map((c, i) => tint(c, kT * (i === 2 ? 0.95 + 0.12 * hT : 1), 0.2 + 0.6 * hT));
    const lean = [(r() - 0.5) * 0.16, 0, (r() - 0.5) * 0.06], rd = rng(r() * 4294967296 >>> 0), hb = H * (0.2 + 0.1 * r()), skew = r() * TAU, skA = 0.1 + 0.14 * r(), topK = 0.16 + 0.12 * r(), bulge = 0.3 + 0.12 * r();
    const trunk = path([x, y - 0.1, z], norm(add(UP, lean)), H * 0.95 + 0.1, 6, mul(lean, -0.9), 0.03, r), top = trunk[6], yc = y + (hb + H) * 0.5;
    const tj = lod ? [0, 2, 4, 6] : [0, 1, 2, 3, 4, 5, 6];
    tube(b, tj.map((j) => trunk[j]), tj.map((j) => Math.max(6e-3 * s, R0 * (1.4 - 1.3 * j / 6) * (j === 0 ? 1.2 : 1))), lod ? 5 : 7, bark, r, (t) => (0.7 + 0.3 * sm(0, 0.2, t)) * (1 - 0.35 * sm(0.3, 0.6, t)));
    const NT = far ? 5 : lod ? 6 : 8 + Math.floor(r() * 2.99), K = lod ? 6 : 7, RS = (far ? 0.26 : lod ? 0.25 : 0.148) * s;
    const prof = (t) => t < bulge ? 0.62 + 0.38 * Math.sin(t / bulge * Math.PI / 2) : 1 - (1 - topK) * Math.pow((t - bulge) / (1 - bulge), 1.35);
    const NN = (cn) => norm([cn[0] * 0.6 + VIEW[0] * 0.3, cn[1] * 0.6 + 0.5 + VIEW[1] * 0.3, cn[2] * 0.6 + VIEW[2] * 0.3]);
    const tuft = (p, out, t, dp, under, k = 1, pad = null) => {
      const oz = out[2] < 0 ? out[2] * 0.35 : out[2];
      const ax = under ? norm([out[0] * 0.8 + (rd() - 0.5) * 0.4, -0.55, oz * 0.8]) : norm([out[0] * (0.3 + 0.35 * dp) + (rd() - 0.5) * 0.35, 0.8 + 0.5 * t + 0.3 * rd(), oz * (0.3 + 0.35 * dp) + (rd() - 0.5) * 0.25]);
      const cn = under ? norm([out[0], -0.25, out[2]]) : norm([out[0] * (0.5 + 0.5 * dp), 0.45 + 0.5 * t, out[2] * (0.5 + 0.5 * dp)]), lt = 0.5 + 0.5 * dot(cn, SUNV);
      const hRel = clamp((p[1] - y - hb) / (H - hb), 0, 1), ao = (under || pad ? 0.78 : 0.72 + 0.28 * sm(0.15, 0.9, dp)) * (0.74 + 0.26 * sm(0, 0.7, hRel)), kk = ao * (0.8 + 0.5 * lt) * (0.92 + 0.16 * rd());
      const h = 0.1 + 0.75 * lt + (rd() - 0.5) * 0.16, w = under ? 0 : sm(0.35, 0.95, lt) * (0.55 + 0.45 * dp);
      const cC = tint(lerp(pal[0], pal[1], 0.25 * lt), kk * 0.9, h), cV = tint(lerp(pal[0], pal[1], 0.45 + 0.55 * lt), kk * 0.96, h), cT = tint(lerp(pal[1], pal[2], w * (0.55 + 0.45 * rd())), kk * (1.05 + 0.12 * w), h);
      const fine = !lod && !under && (dp > 0.5 || k > 1.05);
      if (lod) needles(b, p, ax, RS * k * (0.85 + 0.3 * rd()), K, 0.85 + 0.4 * rd(), cC, cV, cT, NN(cn), rd, 0.45);
      else needles(b, p, ax, RS * k * (0.85 + 0.3 * rd()) * (under ? 1.15 : fine ? 1.08 : 1), fine ? 9 : 7, under ? 0.8 : 0.9 + 0.5 * rd(), cC, cV, cT, NN(cn), rd, fine ? 0.2 : 0.32);
    };
    let az = r() * TAU;
    for (let i = 0; i < NT; i++) {
      const t = i / (NT - 1), tt = Math.pow(t, 0.88), hw = hb + (H * 0.93 - hb) * tt, nbr = far ? i < 2 ? 4 : 3 : lod ? i < 3 ? 4 : 3 : Math.max(3, Math.round(5.4 - 2.6 * t));
      az += 2.4;
      for (let q = 0; q < nbr; q++) {
        const a = az + (q + (rd() - 0.5) * 0.6) / nbr * TAU, out = [Math.cos(a), 0, Math.sin(a)], back = out[2] > 0.45, sk = 1 + skA * Math.cos(a - skew);
        const L = Math.max(0.1 * s, Wc * prof(t) * sk * (0.8 + 0.38 * rd())) * (1 - 0.14 * Math.abs(out[2])) * (lod ? 0.86 : 1), hq = hw + (rd() - 0.5) * (H - hb) / NT * 0.9;
        const [p0] = along(trunk, clamp((hq + 0.1) / (H * 0.95 + 0.1), 0, 0.97)), el = -0.32 + 1.25 * tt + (rd() - 0.5) * 0.2;
        const P = path(p0, norm([out[0], el, out[2]]), L * (1 + 0.25 * Math.abs(el)), 3, [0, 0.55 - 0.25 * t, 0], 0.06, rd);
        if (!far && !(lod && back)) tube(b, lod ? [P[0], P[2], P[3]] : P, (lod ? [0.42, 0.2, 0.09] : [0.42, 0.3, 0.19, 0.09]).map((v) => R0 * v * (1 - 0.45 * t)), 3, bark, r, (u) => 0.62 - 0.12 * u);
        const side = [-out[2], 0, out[0]], nt = far ? back ? 1 : 3 : lod ? back ? 2 : 3 : back ? 3 : 10 + (rd() < 0.65 ? 1 : 0);
        for (let j = 0; j < nt; j++) {
          const last = j === nt - 1, u = last ? 1 : 0.2 + 0.74 * (j + 0.3 + 0.4 * rd()) / (nt - 1), [pc] = along(P, u), wd = L * 0.4 * sm(0.05, 0.75, u) * (last ? 0 : 1), sg = (j % 2 ? 1 : -1) * (0.45 + 0.55 * rd());
          const p = [pc[0] + side[0] * wd * sg + out[0] * RS * 0.25 * (last ? 1 : 0), pc[1] + RS * (last ? 0.1 : 0.2 + 0.25 * rd()), pc[2] + side[2] * wd * sg + out[2] * RS * 0.25 * (last ? 1 : 0)];
          tuft(p, norm([out[0] + side[0] * sg * 0.5 * (last ? 0 : 1), 0, out[2] + side[2] * sg * 0.5 * (last ? 0 : 1)]), t, clamp(u * L / (Wc * 0.9), 0, 1), false, last ? 1.08 : 1);
        }
      }
      if (!lod && i > 0 && i < NT - 1) tuft(add(along(trunk, clamp((hw + 0.1) / (H * 0.95 + 0.1), 0, 0.97))[0], [0, 0, -R0 * 1.5]), [0, 0, -1], t, 0.1, false, 1.1);
    }
    const ntp = lod ? 3 : 7;
    for (let q = 0; q < ntp; q++) {
      const a = az + q * 2.4, o = q === 0 ? 0 : 0.5 + 0.5 * rd(), out = [Math.cos(a), 0, Math.sin(a)];
      tuft([top[0] + out[0] * o * Wc * topK * 0.8, top[1] - o * 0.09 * H + (q === 0 ? 0.02 * H : 0), top[2] + out[2] * o * Wc * topK * 0.8], q === 0 ? [0, 0, -0.3] : out, 1, q === 0 ? 1 : 0.8, false, q === 0 ? 0.9 : 1);
    }
    if (!lod) for (let q = 0; q < 3; q++) {
      const a = az + q * 2.1, [p0] = along(trunk, clamp((hb * (0.45 + 0.22 * q) + 0.1) / (H * 0.95 + 0.1), 0, 1)), d = norm([Math.cos(a), 0.25 + 0.3 * rd(), Math.sin(a) * 0.5 - 0.3]);
      tube(b, [p0, add(p0, mul(d, (0.1 + 0.08 * rd()) * s))], [R0 * 0.26, R0 * 0.1], 3, mul(bark, 0.82), r, null);
    }
    return { H, cr: { c: [top[0], yc, top[2]], r: [Wc, (H - hb) * 0.55, Wc] } };
  }
  const CONIF3 = {
    spruce: { nt: [12, 8, 7], kb: 7, rs: [0.13, 0.2], cup: 1.35, K: 7, side: 1, hang: 1, air: 0, vr: 0.42, core: 0.4 },
    fir: { nt: [12, 8, 7], kb: 6, rs: [0.115, 0.18], cup: 1.15, K: 7, side: 1, hang: 0, air: 0, vr: 0.45, core: 0.42 },
    larch: { nt: [10, 6, 5], kb: 6, rs: [0.115, 0.17], cup: 1.5, K: 6, side: 1, hang: 1, air: 1, vr: 0.34, core: 0.34 },
    young: { nt: [7, 5, 4], kb: 5, rs: [0.1, 0.14], cup: 1.3, K: 7, side: 1, hang: 0, air: 0, vr: 0.42, core: 0.4 }
  };
  function fern(b, c, R, n, col0, col1, rd) {
    for (let i = 0; i < n; i++) {
      const az = (i + rd() * 0.7) / n * TAU, o = [Math.cos(az), 0, Math.sin(az)], sd = [-o[2], 0, o[0]], L = R * (0.75 + 0.5 * rd()), hh = L * (0.55 + 0.3 * rd()), i0 = b.pos.length / 3, kk = 0.85 + 0.3 * rd(), M = 4;
      for (let j = 0; j <= M; j++) {
        const u = j / M, d = L * u, yy = hh * Math.sin(Math.min(1, u * 1.25) * Math.PI * 0.62) * (1 - 0.35 * u * u), w = L * 0.17 * Math.pow(Math.sin(Math.PI * Math.min(0.999, u * 0.9 + 0.08)), 0.7) * (j === M ? 0.05 : 1);
        const p = [c[0] + o[0] * d, c[1] + yy, c[2] + o[2] * d], cc = mul(lerp(col0, col1, u), kk * (0.8 + 0.25 * u)), nn = norm([o[0] * 0.35, 1, o[2] * 0.35 - 0.3]);
        vtx(b, [p[0] - sd[0] * w, p[1] - w * 0.25, p[2] - sd[2] * w], nn, mul(cc, 0.9), 1);
        vtx(b, p, nn, cc, 1);
        vtx(b, [p[0] + sd[0] * w, p[1] - w * 0.25, p[2] + sd[2] * w], nn, mul(cc, 0.9), 1);
      }
      for (let j = 0; j < M; j++) for (let q = 0; q < 2; q++) {
        const a = i0 + j * 3 + q;
        triN(b, a, a + 1, a + 3);
        triN(b, a + 1, a + 4, a + 3);
      }
    }
  }
  const FLOWERS = [[[0.98, 0.96, 0.9], [0.95, 0.78, 0.2]], [[0.96, 0.84, 0.25], [0.8, 0.5, 0.1]], [[0.72, 0.62, 0.95], [0.95, 0.85, 0.35]], [[0.95, 0.6, 0.7], [0.95, 0.85, 0.4]]];
  function underbrush(b, base, Rb, s, pal, rd, lod) {
    const g0 = [0.1, 0.3, 0.12], g1 = [0.36, 0.6, 0.22], n = lod ? 1 : 3, a0 = -Math.PI / 2 - 2.2 + (rd() - 0.5) * 0.4;
    for (let i = 0; i < n; i++) {
      const az = lod ? -Math.PI / 2 + (rd() - 0.5) * 1.2 : a0 + i * 2.2 + (rd() - 0.5) * 0.6, d = Math.min(0.34, Rb * (0.35 + 0.25 * rd()));
      fern(b, [base[0] + Math.cos(az) * d, base[1] - 0.02, base[2] + Math.sin(az) * d * 0.8 - 0.05], (0.3 + 0.14 * rd()) * Math.min(1.2, Math.max(0.8, s)) * (lod ? 1.15 : 1), lod ? 4 : 7, tint(g0, 0.9 + 0.2 * rd(), rd()), tint(g1, 0.9 + 0.2 * rd(), rd()), rd);
    }
    if (!lod) for (let i = 0; i < 2; i++) {
      const az = -Math.PI / 2 + (rd() - 0.5) * 2.4, d = Math.min(0.34, Rb * 0.55), p = [base[0] + Math.cos(az) * d, base[1] - 0.02, base[2] + Math.sin(az) * d], hh = 0.3 + 0.16 * rd(), F = FLOWERS[Math.floor(rd() * 3.99)];
      const tp = [p[0] + (rd() - 0.5) * 0.04, p[1] + hh, p[2] - 0.02];
      tube(b, [p, tp], [6e-3, 4e-3], 3, [0.3, 0.5, 0.18], rd, null);
      needles(b, tp, norm([0, 0.75, -0.65]), 0.045, 5, 0.25, F[1], F[0], F[0], norm([0, 0.8, -0.6]), rd, 0.62);
    }
  }
  function conifer3(b, x, y, z, s, sp, r, lod) {
    const S = CONIF[sp], C = CONIF2[sp], Q = CONIF3[sp], H = (S.H[0] + (S.H[1] - S.H[0]) * r()) * s, Rb = (S.R[0] + (S.R[1] - S.R[0]) * r()) * s * 1.06, h0 = H * (sp === "larch" ? 0.1 : 0.04 + 0.04 * r());
    const lean = [(r() - 0.5) * 0.07, 0, (r() - 0.5) * 0.05], R0 = 0.045 * s * (0.9 + 0.2 * r()), bark = tint(S.bark, 0.9 + 0.2 * r(), r());
    const hT = r(), kT = 0.9 + 0.22 * r(), slim = 0.9 + 0.22 * r(), rd = rng(r() * 4294967296 >>> 0), far = lod >= 2;
    r();
    const pal = C.pal.map((c, i) => tint(c, kT * (i === 2 ? 0.96 + 0.1 * hT : 1), 0.2 + 0.6 * hT));
    const ax = (h) => [x + lean[0] * h, y + h, z + lean[2] * h];
    const trunk = [];
    for (let j = 0; j <= 3; j++) trunk.push(ax(-0.1 + (H * 0.5 + 0.1) * j / 3));
    tube(b, lod ? [trunk[0], trunk[3]] : trunk, (lod ? [0, 3] : [0, 1, 2, 3]).map((j) => Math.max(5e-3 * s, R0 * (1.3 - 0.9 * j / 3))), lod ? 4 : 6, bark, r, (t) => 0.62 + 0.3 * t);
    const NT = Q.nt[lod], RS = Q.rs[lod ? 1 : 0] * s * (far ? 1.08 : 1), K = lod ? 5 : Q.K, top = H * 0.9, dH = (top - h0) / (NT - 1);
    const NN = (cn) => norm([cn[0] * 0.6 + VIEW[0] * 0.3, cn[1] * 0.6 + 0.5 + VIEW[1] * 0.3, cn[2] * 0.6 + VIEW[2] * 0.3]);
    const brush = (p, d, out, t, dp, mode, k, kk = K) => {
      const dz = d[2] < 0 ? d[2] * 0.3 : d[2], a = norm([d[0], d[1] - (d[2] < 0 ? 0.7 * -d[2] : 0), dz]);
      const cn = mode ? norm([out[0], -0.2, out[2]]) : norm([out[0] * (0.5 + 0.5 * dp), 0.4 + 0.55 * t, out[2] * (0.5 + 0.5 * dp)]), lt = 0.5 + 0.5 * dot(cn, SUNV);
      const ao = (mode ? 0.66 : 0.7 + 0.3 * sm(0.1, 0.9, dp)) * (0.72 + 0.28 * sm(0, 0.75, t)), q = ao * (0.8 + 0.5 * lt) * (0.92 + 0.16 * rd());
      const h = 0.1 + 0.75 * lt + (rd() - 0.5) * 0.16, w = mode ? 0 : sm(0.35, 0.95, lt) * (0.4 + 0.6 * dp);
      const cC = tint(lerp(pal[0], pal[1], 0.2 * lt), q * 0.86, h), cV = tint(lerp(pal[0], pal[1], 0.4 + 0.6 * lt), q * 0.96, h), cT = tint(lerp(pal[1], pal[2], w * (0.5 + 0.5 * rd())), q * (1.05 + 0.12 * w), h);
      needles(b, p, a, RS * k * (0.86 + 0.28 * rd()), kk, Q.cup * (0.85 + 0.3 * rd()) * (mode ? 0.85 : 1), cC, cV, cT, NN(cn), rd, far ? Q.vr - 0.08 : lod ? Q.vr + 0.06 : Q.vr);
    };
    {
      const yy = [], rr = [], n = lod ? 4 : 6, a0 = ax((h0 + top) / 2), ct = h0 + (top - h0) * 0.84;
      for (let j = 0; j <= n; j++) {
        const t = j / n;
        yy.push(y + h0 * 0.8 + (ct - h0 * 0.8) * t);
        rr.push(j === n ? 4e-3 * s : Rb * slim * Math.pow(1 - t * 0.9, 0.82) * Q.core * (far ? 1.35 : lod ? 0.8 : 1) * (j === 0 ? 0.55 : 1));
      }
      const i0 = b.idx.length;
      core(b, a0[0], a0[2], yy, rr, mul(lerp(pal[0], pal[1], lod ? 0.4 : 0.32), lod ? 0.88 : 0.8), 1, 1, far ? 7 : lod ? 6 : 8);
      const tri = b.idx.splice(i0);
      for (let q = 0; q < tri.length; q += 3) triN(b, tri[q], tri[q + 1], tri[q + 2]);
    }
    let az0 = rd() * TAU;
    for (let i = 0; i < NT; i++) {
      const t = i / (NT - 1), hw = h0 + (top - h0) * Math.pow(t, 0.82), Lt = Rb * slim * Math.pow(1 - t * 0.9, 0.82) + 0.03 * s;
      const k = lod ? i < NT / 2 ? far ? 6 : 5 : 4 : Math.max(4, Math.round(Q.kb * (0.5 + 0.5 * (1 - t)))), drop = C.drop * (1 - 1.7 * Math.pow(t, 2.2));
      az0 += 2.4;
      for (let q = 0; q < k; q++) {
        const az = az0 + (q + (rd() - 0.5) * 0.55) / k * TAU, out = [Math.cos(az), 0, Math.sin(az)], side = [-out[2], 0, out[0]], back = out[2] > 0.5;
        const L = Math.max(RS * 0.5, Lt * (0.76 + 0.4 * rd()) - RS * Q.cup * 0.7), hb = hw + (rd() - 0.5) * dH * 0.9, el = -drop * (0.6 + 0.25 * rd()) - 0.1;
        const P = path(add(ax(hb), mul(out, R0 * 0.5)), norm([out[0], el, out[2]]), L * (1 + 0.2 * Math.abs(el)), 3, [0, 0.35 + C.curl * 2.2, 0], 0.05, rd);
        const nn = lod ? L > RS * 1.1 && !back ? 2 : 1 : back ? 1 + (L > RS * 2.4 ? 1 : 0) : clamp(Math.round(L / (RS * 1.05)), 1, 4);
        for (let j = 0; j < nn; j++) {
          const last = j === nn - 1, u = (j + 1) / nn, [pc, tg] = along(P, Math.min(0.999, u)), dp = clamp(u * L / (Rb * 0.9), 0, 1);
          brush(pc, norm([tg[0], tg[1] + (last && !lod ? 0.3 : 0.1), tg[2]]), out, t, dp, 0, last ? 1.05 : 0.95, last && !lod ? K + 1 : K);
          if (!lod && !back && Q.side && (j < nn - 1 || nn === 1) && L > RS * 1.2) for (const sg of [-1, 1]) {
            const pb = [pc[0] - tg[0] * RS * 0.5 + side[0] * sg * RS * 0.35, pc[1] - tg[1] * RS * 0.5 - RS * 0.1, pc[2] - tg[2] * RS * 0.5 + side[2] * sg * RS * 0.35];
            brush(pb, norm([tg[0] * 0.75 + side[0] * sg * 0.75, tg[1] * 0.75 - 0.12, tg[2] * 0.75 + side[2] * sg * 0.75]), out, t, dp * 0.9, 0, 0.82, K - 1);
          }
          if (!lod && !back && Q.hang && !last && (j + q) % 2 === 0) brush([pc[0], pc[1] - RS * 0.15, pc[2]], norm([out[0] * 0.4 + (rd() - 0.5) * 0.3, -1, out[2] * 0.4]), out, t, dp * 0.7, 1, 0.9, K - 1);
        }
      }
      if (lod) {
        if (i < NT - 1) for (let q = 0, n = far ? i % 2 ? 1 : 2 : 3; q < n; q++) {
          const az = -Math.PI / 2 + ((q + 0.5) / n - 0.5 + (rd() - 0.5) * 0.25) * 2.2 + (i % 2 ? 0.3 : -0.3), out = [Math.cos(az), 0, Math.sin(az)];
          brush(add(ax(hw + dH * 0.3), mul(out, Lt * Q.core * 0.5)), norm([out[0], -0.6, out[2]]), out, t, 0.6, 0, Math.min(1.1, 0.5 + Lt / (RS * 3)), K);
        }
      } else if (i < NT - 1) for (let q = 0; q < 4; q++) {
        const az = az0 + 0.6 + (q + 0.5 * rd()) / 4 * TAU, out = [Math.cos(az), 0, Math.sin(az)];
        if (out[2] > 0.6) continue;
        brush(add(ax(hw + dH * 0.35), mul(out, R0)), norm([out[0], -0.55, out[2]]), out, t, 0.15, 1, 1.5 * Math.min(1.2, 0.5 + Lt / (RS * 4)), K);
      }
    }
    for (let w = 0; w < (lod ? 2 : 3); w++) for (let q = 0, n = lod ? 3 : 4; q < n; q++) {
      const az = az0 + 1.2 + w * 0.9 + q / n * TAU, out = [Math.cos(az), 0, Math.sin(az)], f = w / 3;
      brush(ax(top + (H - top) * (-0.25 + 0.42 * w + 0.1 * (q % 2))), norm([out[0] * (0.8 - 0.3 * f), 0.6 + 0.5 * f, out[2] * (0.8 - 0.3 * f)]), out, 1, 0.9, 0, 0.62 - 0.14 * w, K);
    }
    brush(ax(top + (H - top) * 0.62), [0, 1, 0], [0, 0, -1], 1, 1, 0, 0.42, K);
    if (!far) underbrush(b, ax(0), Rb, s, pal, rd, lod);
    return { H, cr: { c: ax(H * 0.45), r: [Rb, H * 0.6, Rb] } };
  }
  const CONIF4 = {
    spruce: { nt: [11, 7, 6], kb: 8, droop: 0.34, val: 0.66, sw: 0.22, rs: 0.072, cup: 1.5 },
    fir: { nt: [12, 8, 6], kb: 9, droop: 0.15, val: 0.72, sw: 0.24, rs: 0.066, cup: 1.3 },
    larch: { nt: [9, 6, 5], kb: 7, droop: 0.42, val: 0.55, sw: 0.18, rs: 0.078, cup: 1.8 },
    young: { nt: [7, 5, 4], kb: 7, droop: 0.2, val: 0.7, sw: 0.23, rs: 0.07, cup: 1.4 }
  };
  function underbrush4(b, base, Rb, s, rd, lod, sl) {
    const g0 = [0.1, 0.3, 0.12], g1 = [0.36, 0.6, 0.22], n = lod ? 2 : 5, sc = Math.min(1.25, Math.max(0.8, s));
    for (let i = 0; i < n; i++) {
      const az = -Math.PI / 2 + ((i + 0.5) / n - 0.5) * 3.9 + (rd() - 0.5) * 0.5, d = Math.min(0.95, Rb * (0.6 + 0.45 * rd())), dx = Math.cos(az) * d;
      fern(b, [base[0] + dx, base[1] - 0.02 + sl * dx, base[2] + Math.sin(az) * d * 0.8 - 0.05], (0.26 + 0.14 * rd()) * sc * (lod ? 1.2 : 1), lod ? 4 : 7, tint(g0, 0.9 + 0.2 * rd(), rd()), tint(g1, 0.9 + 0.2 * rd(), rd()), rd);
    }
    if (!lod) for (let i = 0; i < 3; i++) {
      const az = -Math.PI / 2 + (rd() - 0.5) * 2.8, d = Math.min(1.05, Rb * (0.75 + 0.4 * rd())), dx = Math.cos(az) * d, p = [base[0] + dx, base[1] - 0.02 + sl * dx, base[2] + Math.sin(az) * d], hh = 0.3 + 0.16 * rd(), F = FLOWERS[Math.floor(rd() * 3.99)];
      const tp = [p[0] + (rd() - 0.5) * 0.04, p[1] + hh, p[2] - 0.02];
      tube(b, [p, tp], [6e-3, 4e-3], 3, [0.3, 0.5, 0.18], rd, null);
      needles(b, tp, norm([0, 0.75, -0.65]), 0.045, 5, 0.25, F[1], F[0], F[0], norm([0, 0.8, -0.6]), rd, 0.62);
    }
  }
  function conifer4(b, x, y, z, s, sp, r, lod, sl = 0) {
    const S = CONIF[sp], C = CONIF2[sp], Q = CONIF4[sp], H = (S.H[0] + (S.H[1] - S.H[0]) * r()) * s, Rb = (S.R[0] + (S.R[1] - S.R[0]) * r()) * s * 1.06;
    const lean = [(r() - 0.5) * 0.07, 0, (r() - 0.5) * 0.05], R0 = 0.045 * s * (0.9 + 0.2 * r()), bark = tint(S.bark, 0.9 + 0.2 * r(), r());
    const hT = r(), kT = 0.9 + 0.22 * r(), slim = 0.9 + 0.22 * r(), rd = rng(r() * 4294967296 >>> 0), far = lod >= 2;
    const pal = C.pal.map((c, i) => tint(c, kT * (i === 2 ? 0.96 + 0.1 * hT : 1), 0.2 + 0.6 * hT));
    const ax = (h) => [x + lean[0] * h, y + h, z + lean[2] * h];
    const NT = Q.nt[lod], h0 = (sp === "larch" ? 0.3 : 0.2) * s * (0.85 + 0.3 * rd()), top = H * 0.9, RS = Q.rs * s * (lod ? 1.45 : 1), VAL = far ? Q.val - 0.14 : Q.val;
    const prof = (t) => Rb * slim * Math.pow(1 - t * 0.92, 0.85) + 0.025 * s, hAt = (t) => h0 + (top - h0) * Math.pow(t, 0.92);
    tube(b, [ax(-0.1), ax(hAt(1 / (NT - 1)))], [R0 * 1.25, R0 * 0.9], lod ? 4 : 6, bark, r, (t) => 0.6 + 0.25 * t);
    const brush = (p, d, cn, t, k, K) => {
      const lt = 0.5 + 0.5 * dot(cn, SUNV), q = (0.76 + 0.24 * sm(0, 0.8, t)) * (0.84 + 0.4 * lt) * (0.93 + 0.14 * rd()), h = 0.1 + 0.75 * lt + (rd() - 0.5) * 0.16;
      needles(
        b,
        p,
        d,
        RS * k * (0.85 + 0.3 * rd()),
        K,
        Q.cup * (0.85 + 0.3 * rd()),
        tint(lerp(pal[0], pal[1], 0.3 * lt), q * 0.85, h),
        tint(lerp(pal[0], pal[1], 0.4 + 0.6 * lt), q * 0.95, h),
        tint(lerp(pal[1], pal[2], (0.45 + 0.5 * lt) * (0.6 + 0.4 * rd())), q * 1.14, h),
        norm([cn[0] * 0.7, cn[1] * 0.7 + 0.45, cn[2] * 0.7 - 0.25]),
        rd,
        0.36
      );
    };
    let az0 = rd() * TAU;
    for (let i = 0; i < NT; i++) {
      const last = i === NT - 1, t = i / (NT - 1), hw = hAt(t), gap = last ? H - hw : hAt((i + 1) / (NT - 1)) - hw, Lt = prof(t), Ln = last ? 0 : prof((i + 1) / (NT - 1));
      const k = last ? 4 : Math.max(far ? 4 : 5, Math.round((lod ? Q.kb - 2 : Q.kb) * (0.5 + 0.5 * (1 - t)))), per = lod ? 3 : 4, seg = k * per, pitch = TAU / k;
      const ha = last ? gap : gap * 1.5, ra = last ? 4e-3 * s : Math.max(R0 * 1.1, Ln * (far ? 0.4 : 0.52)), FL = last ? 1 : far ? 1.2 : 1.07, dk = Q.droop * (1 - 0.95 * t * t) * (far ? 1.25 : 1), aoH = 0.74 + 0.26 * sm(0, 0.8, t);
      az0 += 2.4;
      const ba = [], bl = [], bh = [], bv = [];
      for (let j = 0; j < k; j++) {
        ba.push(az0 + (j + (rd() - 0.5) * 0.5) * pitch);
        bl.push(last ? 1 : 0.84 + 0.32 * rd());
        bh.push(last ? 0 : (rd() - 0.5) * 0.34 * gap);
        bv.push(0.92 + 0.16 * rd());
      }
      const i0 = b.pos.length / 3, RIM = [], MID = [];
      for (let ring = 0; ring < 3; ring++) for (let j = 0; j < k; j++) for (let q = 0; q < per; q++) {
        const jp = (j + k - 1) % k, ap = j === 0 ? ba[jp] - TAU : ba[jp];
        let a, lobe, lf, jh, vv;
        if (q === 0) {
          a = (ap + ba[j]) / 2;
          lobe = 0;
          lf = 0.5 * (bl[jp] + bl[j]);
          jh = 0.5 * (bh[jp] + bh[j]);
          vv = 0.5 * (bv[jp] + bv[j]);
        } else {
          const o = lod ? q === 1 ? -1 : 1 : q - 2;
          a = ba[j] + o * Q.sw * pitch * (lod ? 0.85 : 1);
          lobe = o === 0 ? 1 : lod ? 1 : 0.8;
          lf = bl[j];
          jh = bh[j];
          vv = bv[j];
        }
        const ca = Math.cos(a), sa = Math.sin(a), rimR = Lt * FL * lf * (lobe ? lobe === 1 ? 1 : 0.9 : VAL), rimY = hw + jh + (lobe ? -dk * Lt * lf * (lobe === 1 ? 1 : 0.78) : 0.14 * gap);
        const lt = 0.5 + 0.5 * dot(norm([ca * 0.8, 0.6, sa * 0.8]), SUNV), hh = 0.1 + 0.75 * lt;
        let R, Y, n, c;
        if (ring === 0) {
          R = ra;
          Y = hw + ha;
          n = [ca * 0.45, 0.9, sa * 0.45];
          c = tint(pal[0], (far ? 0.5 : 0.6) * aoH, hh);
        } else if (ring === 1) {
          R = (ra + (rimR - ra) * 0.6) * (0.96 + 0.1 * lobe);
          Y = hw + ha + (rimY - hw - ha) * 0.6 + 0.13 * ha;
          n = [ca * 0.8, 0.62, sa * 0.8];
          c = tint(lerp(pal[0], pal[1], (far ? 0.05 : 0.25) + 0.6 * lt), aoH * ((far ? 0.72 : 0.84) + 0.3 * lt) * vv * (0.9 + 0.1 * lobe), hh);
        } else {
          R = rimR;
          Y = rimY;
          n = lobe ? [ca * 0.92, 0.38 - 0.5 * dk, sa * 0.92] : [ca * 0.5, 0.6, sa * 0.5];
          c = lobe ? tint(lerp(pal[1], pal[2], ((far ? 0.4 : 0.22) + 0.5 * lt) * lobe), aoH * ((far ? 1.08 : 0.95) + 0.28 * lt) * vv, hh) : tint(pal[0], 0.68 * aoH, hh);
        }
        const c0 = ax(Y), P = [c0[0] + ca * R, c0[1], c0[2] + sa * R];
        vtx(b, P, norm([n[0] * 0.8 + VIEW[0] * 0.2, n[1] * 0.8 + VIEW[1] * 0.2 + 0.1, n[2] * 0.8 + VIEW[2] * 0.2]), c, 1);
        if (ring === 1 && q === (lod ? 1 : 2)) MID[j] = P;
        if (ring === 2 && q === (lod ? 1 : 2)) RIM[j] = P;
      }
      for (let ring = 0; ring < 2; ring++) for (let n = 0; n < seg; n++) {
        const a = i0 + ring * seg + n, a2 = i0 + ring * seg + (n + 1) % seg;
        triN(b, a, a2, a + seg);
        triN(b, a2, a2 + seg, a + seg);
      }
      if (far) continue;
      for (let j = 0; j < k; j++) {
        const a = ba[j], out = [Math.cos(a), 0, Math.sin(a)], side = [-out[2], 0, out[0]], back = out[2] > 0.45, tip = lod ? add(RIM[j], mul(side, Q.sw * pitch * Lt * 0.8)) : RIM[j];
        if (last) {
          brush(ax(hw + gap * (0.25 + 0.5 * j / k)), norm([out[0] * 0.75, 0.75, out[2] * 0.75]), norm([out[0], 0.6, out[2]]), 1, 0.8, lod ? 4 : 6);
          continue;
        }
        if (lod && back) continue;
        const d = norm(sub(tip, MID[j])), cn = norm([out[0], 0.5, out[2]]), K = lod ? 5 : 6;
        brush(sub(tip, mul(d, RS * 0.5)), norm([d[0], d[1] + 0.12, d[2]]), cn, t, lod ? 1.15 : 1, K);
        if (lod || back) continue;
        for (const sg of [-1, 1]) brush(add(sub(tip, mul(d, RS * 1.5)), mul(side, sg * Q.sw * pitch * Lt * 0.75)), norm([d[0] * 0.8 + side[0] * sg * 0.55, d[1] * 0.8 + 0.05, d[2] * 0.8 + side[2] * sg * 0.55]), cn, t, 0.85, K - 1);
        const mp = lerp(MID[j], tip, 0.42);
        brush([mp[0] + out[0] * 0.02 * s, mp[1] + 0.035 * s, mp[2] + out[2] * 0.02 * s], norm([d[0], d[1] + 0.3, d[2]]), cn, t, 0.9, K - 1);
        if (t < 0.7) {
          const mq = lerp(MID[j], tip, -0.25);
          brush([mq[0], mq[1] + 0.03 * s, mq[2]], norm([d[0], d[1] + 0.35, d[2]]), cn, t, 0.8, K - 1);
        }
      }
    }
    brush(ax(H - RS * 0.6), [0, 1, 0], [0, 1, 0], 1, 0.7, lod ? 4 : 5);
    if (!far) underbrush4(b, ax(0), Rb, s, rd, lod, sl);
    return { H, cr: { c: ax(H * 0.45), r: [Rb, H * 0.6, Rb] } };
  }
  const HAZEL = { bark: [0.47, 0.38, 0.28], pal: [[0.13, 0.27, 0.09], [0.33, 0.51, 0.16], [0.6, 0.72, 0.26]] };
  function spray(b, P, t0, t1, n, L, W, S, r, C) {
    for (let i = 0; i < n; i++) {
      const last = i === n - 1, t = last ? 0.999 : t0 + (t1 - t0) * (i + 0.3 + 0.4 * r()) / n, [c, td] = along(P, t);
      let sv = cross(td, UP);
      sv = len(sv) < 0.15 ? perp(td) : norm(sv);
      const sg = i % 2 ? 1 : -1;
      const dir = last ? norm(add(td, [0, -0.15, 0])) : norm(add(add(mul(td, 0.5), mul(sv, sg * (0.75 + 0.4 * r()))), add([0, -0.12 - 0.3 * r(), 0], mul(randUnit(r), 0.22))));
      let pn = add(add(mul(UP, 0.8), mul(VIEW, 0.45)), mul(randUnit(r), 0.22));
      pn = sub(pn, mul(dir, dot(pn, dir)));
      pn = len(pn) < 0.1 ? perp(dir) : norm(pn);
      const hRel = clamp(dot(sub(c, C.base), C.up) / C.h, 0, 1), off = sub(c, C.mid), on = norm(add(norm([off[0], off[1] * 0.6, off[2]]), mul(UP, 0.35)));
      const nl = norm(add(mul(on, 0.72), mul(pn, 0.28))), lt = 0.5 + 0.5 * dot(nl, SUNV), ao = (0.58 + 0.42 * sm(0.1, 0.85, hRel)) * C.ao;
      const kk = ao * C.k * (0.78 + 0.32 * lt) * (0.95 + 0.1 * r()), sz = (0.78 + 0.4 * r()) * (last ? 1.1 : 1);
      const c1 = tint(lerp(lerp(S.pal[0], S.pal[1], clamp(0.3 + 0.8 * lt, 0, 1)), S.pal[2], hRel * lt * 0.5), kk, C.hT + (r() - 0.5) * 0.12);
      (last ? leafN : leafK)(b, add(c, mul(UP, 4e-3)), dir, pn, L * sz, W * sz, mul(c1, 0.72), c1, nl, 0.2 + 0.3 * r());
    }
  }
  function leafK(b, p, dir, pn, L, W, c0, c1, n, fold) {
    const side = norm(cross(dir, pn)), up = norm(cross(side, dir)), q = add(p, mul(dir, 0.48 * L)), e = add(mul(side, 0.52 * W), mul(up, fold * 0.5 * W)), e2 = add(mul(side, -0.52 * W), mul(up, fold * 0.5 * W)), i0 = b.pos.length / 3;
    vtx(b, p, n, c0, 1);
    vtx(b, add(q, e2), n, lerp(c0, c1, 0.7), 1);
    vtx(b, add(p, mul(dir, L)), n, c1, 1);
    vtx(b, add(q, e), n, lerp(c0, c1, 0.7), 1);
    triN(b, i0, i0 + 1, i0 + 2);
    triN(b, i0, i0 + 2, i0 + 3);
  }
  function leafN(b, p, dir, pn, L, W, c0, c1, n, fold) {
    const side = norm(cross(dir, pn)), up = norm(cross(side, dir));
    const P = (u, v) => add(add(p, mul(dir, u * L)), add(mul(side, v * W), mul(up, fold * Math.abs(v) * W)));
    const cm = lerp(c0, c1, 0.6), i0 = b.pos.length / 3;
    vtx(b, p, n, c0, 1);
    vtx(b, P(0.22, -0.4), n, cm, 1);
    vtx(b, P(0.62, -0.5), n, c1, 1);
    vtx(b, P(1, 0), n, c1, 1);
    vtx(b, P(0.62, 0.5), n, c1, 1);
    vtx(b, P(0.22, 0.4), n, cm, 1);
    triN(b, i0, i0 + 1, i0 + 2);
    triN(b, i0, i0 + 2, i0 + 3);
    triN(b, i0, i0 + 3, i0 + 4);
    triN(b, i0, i0 + 4, i0 + 5);
  }
  function hazel(b, x, y, z, w, h, seed, lod, gn) {
    const r = rng(seed), S = HAZEL, g = gn ? norm(gn) : UP, up = norm(add(UP, mul(g, 0.4)));
    const dk = clamp((z + 8.3) / 10, 1, 1.7);
    const base = add([x, y, z], mul(g, -0.03)), cr = { c: add(base, mul(up, h * 0.52)), r: [w, h * 0.56, w * (0.8 + 0.25 * r())] };
    const hT = 0.25 + 0.5 * r(), kT = 0.9 + 0.2 * r(), bark = tint(S.bark, 0.9 + 0.2 * r(), r()), sc0 = clamp(w / 0.3, 0.7, 1.5), sc = sc0 * dk * (lod ? 1.3 : 1);
    const ns = lod ? clamp(Math.round(2.5 + w * 4), 3, 5) : clamp(Math.round(4.4 + w * 10), 5, 9), L = 0.08 * sc, W = 0.064 * sc, a0 = r() * TAU, rl = rng(seed ^ 1374496523);
    for (let k = 0; k < ns; k++) {
      const mid = k % 3 === 1, a = a0 + (k + (r() - 0.5) * 0.7) / ns * TAU, el = mid ? 1.15 + 0.25 * r() : 0.62 + 0.4 * r(), hor = [Math.cos(a), 0, Math.sin(a)];
      const d = norm(add(mul(hor, Math.cos(el)), mul(up, Math.sin(el)))), Ls = (mid ? h * 1.05 : h * 0.72 + w * 0.5) * (0.78 + 0.34 * r()), st = add(base, mul(hor, w * 0.1 * r()));
      let P = path(st, d, Ls, 4, add(mul(hor, 0.38), [0, -0.14, 0]), 0.07, r);
      const tp = P[4], ex = Math.hypot(tp[0] - base[0], tp[2] - base[2]) / (w * 1.05);
      if (ex > 1) P = P.map((q, i) => i ? [st[0] + (q[0] - st[0]) / ex, q[1], st[2] + (q[2] - st[2]) / ex] : q);
      tube(b, P, [0.016, 0.013, 95e-4, 65e-4, 4e-3].map((v) => v * sc0), 3, bark, r, (t) => 0.55 + 0.5 * t);
      const C = { base, up, h, mid: add(base, mul(up, h * 0.35)), k: kT, hT, ao: 1 };
      spray(b, P, lod ? 0.36 : 0.26, 1, Math.max(5, Math.round((lod ? 9 : 13 + 3 * r()) / (lod ? 1 : dk * dk))), L, W, S, rl, C);
      if (!lod) for (let q = 0, nq = 2; q < nq; q++) {
        const [p1, d1] = along(P, 0.34 + 0.2 * q + 0.08 * r()), sd = (k + q) % 2 ? 1 : -1, dd = norm(add(rot(d1, UP, sd * (0.8 + 0.5 * r())), [0, 0.15, 0]));
        const P2 = path(p1, dd, Ls * (0.3 + 0.14 * r()), 2, [0, -0.2, 0], 0.08, r);
        r();
        spray(b, P2, 0.2, 1, Math.max(4, Math.round(6 / dk)), L, W, S, rl, { ...C, ao: 0.9 });
      }
    }
    return cr;
  }
  function tree(b, x, y, z, s, kind, seed, lod, sl = 0) {
    const r = rng(seed);
    if (lod >= 1) {
      const q = lod - 1;
      if (kind === 0) return conifer4(b, x, y, z, s, "spruce", r, lod, sl);
      if (kind === 1) return conifer4(b, x, y, z, s, "fir", r, lod, sl);
      if (kind === 4) return conifer4(b, x, y, z, s, "young", r, lod, sl);
      if (kind === 6) return conifer4(b, x, y, z, s, "larch", r, lod, sl);
      if (kind === 3) return pine2(b, x, y, z, s * 0.95, r, lod);
      if (kind === 5) return broadLite(b, x, y, z, s, "maple", r, q);
      if (kind === 7) return broadLite(b, x, y, z, s, "apple", r, q);
      return broadLite(b, x, y, z, s, r() < 0.3 ? "birch" : "beech", r, q);
    }
    if (kind === 0) return conifer4(b, x, y, z, s, "spruce", r, lod, sl);
    if (kind === 1) return conifer4(b, x, y, z, s, "fir", r, lod, sl);
    if (kind === 4) return conifer4(b, x, y, z, s, "young", r, lod, sl);
    if (kind === 6) return conifer4(b, x, y, z, s, "larch", r, lod, sl);
    if (kind === 3) return pine2(b, x, y, z, s, r, lod);
    if (kind === 5) return broadleaf(b, x, y, z, s, "maple", r, lod);
    if (kind === 7) return broadleaf(b, x, y, z, s, "apple", r, lod);
    return broadleaf(b, x, y, z, s, r() < 0.3 ? "birch" : "beech", r, lod);
  }
  const BUSH = {
    hazel: { bark: [0.4, 0.31, 0.22], pal: [[0.21, 0.37, 0.12], [0.4, 0.56, 0.19]], L: 0.085, W: 0.062 },
    rose: { bark: [0.34, 0.25, 0.19], pal: [[0.13, 0.29, 0.12], [0.28, 0.45, 0.17]], L: 0.058, W: 0.026, fl: [0.86, 0.36, 0.52] },
    berry: { bark: [0.3, 0.36, 0.18], pal: [[0.18, 0.36, 0.12], [0.38, 0.54, 0.18]], L: 0.042, W: 0.028 },
    mugo: { bark: [0.34, 0.27, 0.21], pal: [[0.08, 0.24, 0.14], [0.16, 0.36, 0.2], [0.34, 0.5, 0.24]], needle: true }
  };
  function bush(b, x, y, z, w, h, kind, seed, lod, gn) {
    if (kind === "hazel") return hazel(b, x, y, z, w, h, seed, lod, gn);
    const r = rng(seed), S = BUSH[kind], g = gn ? norm(gn) : UP, up = norm(add(UP, mul(g, 0.4)));
    const dk = clamp((z + 8.3) / 10, 1, 1.7), dk2 = dk * dk;
    const base = add([x, y, z], mul(g, -0.03)), cr = { c: add(base, mul(up, h * 0.52)), r: [w, h * 0.56, w * (0.8 + 0.25 * r())] };
    const ns = lod ? 3 : Math.min(7, 3 + Math.round(w * 8 * r()) + 1), bark = tint(S.bark, 0.9 + 0.2 * r(), r());
    const sc = Math.max(0.65, Math.min(1.5, w / 0.3));
    const tips = [];
    for (let k = 0; k < ns; k++) {
      const a = k / ns * TAU + r() * 0.9, el = (S.needle ? 0.35 : 0.75) + 0.5 * r(), d = norm(add(mul([Math.cos(a), 0, Math.sin(a)], Math.cos(el)), mul(up, Math.sin(el))));
      const st = add(base, mul([Math.cos(a), 0, Math.sin(a)], w * 0.18 * r())), Ls = (S.needle ? w * 1 : h * 0.85) * (0.75 + 0.35 * r());
      let P = path(st, d, Ls, 3, mul(up, S.needle ? 0.25 : 0.1), 0.12, r);
      const [, dist] = crownNormal(cr, P[3]);
      if (dist > 1.05) P = P.map((q, i) => i ? lerp(st, q, 1.05 / dist) : q);
      tube(b, P, [0.012 * sc * 1.3, 9e-3 * sc, 6e-3 * sc, 4e-3 * sc].map((v) => v * (S.needle ? 1.6 : 1)), lod ? 3 : 4, bark, r, (t) => 0.6 + 0.4 * t);
      tips.push(P);
      if (!lod) for (let q = 0; q < 2; q++) {
        const [p1, d1] = along(P, 0.45 + 0.3 * q), dd = norm(add(rot(d1, perp(d1), (r() - 0.5) * 1.6), mul(up, 0.2)));
        const P2 = path(p1, dd, Ls * (0.4 + 0.2 * r()), 2, [0, 0.05, 0], 0.15, r);
        tube(b, P2, [6e-3 * sc, 4e-3 * sc, 3e-3 * sc], 3, bark, r, () => 0.85);
        tips.push(P2);
      }
    }
    for (const P of tips) {
      const tip = P[P.length - 1], td = norm(sub(tip, P[P.length - 2]));
      if (S.needle) {
        for (let q = 0; q < (lod ? 2 : 3); q++) {
          const [c0] = along(P, 0.55 + 0.45 * q / 2), c = add(c0, mul(up, 0.01)), cn = crownNormal(cr, c)[0], m = lod ? 7 : Math.max(5, Math.round(11 / dk));
          for (let i = 0; i < m; i++) {
            const dir = norm(add(add(randUnit(r), mul(cn, 0.8)), mul(td, 0.5))), pn = perp(dir), ao = 0.6 + 0.4 * sm(0.2, 1, crownNormal(cr, c)[1]);
            leaf(b, c, dir, pn, 0.07 * sc * (0.75 + 0.4 * r()), 0.012 * sc, tint(S.pal[0], ao * 0.85, r()), tint(lerp(S.pal[1], S.pal[2], r() * 0.6), ao, r()), norm(add(mul(cn, 0.75), mul(pn, 0.25))), 0.25);
          }
        }
        continue;
      }
      const n = lod >= 2 ? 4 : lod ? 7 : Math.max(4, Math.round((9 + 5 * r()) / dk2));
      cluster(b, tip, td, cr, n, S.L * sc * dk, S.W * sc * dk, S.pal, r, { droop: 0.1 });
      if (!lod && w > 0.2) {
        const [q, qd] = along(P, 0.5);
        cluster(b, q, norm(add(qd, randUnit(r))), cr, Math.round(n * 0.6), S.L * sc * dk, S.W * sc * dk, S.pal, r, { droop: 0.1, ao: 0.9 });
      }
      if (S.fl && r() < 0.55) {
        const c = add(tip, mul(td, S.L * sc * 0.4)), cn = crownNormal(cr, c)[0];
        for (let i = 0; i < 6; i++) {
          const dir = norm(add(add(randUnit(r), mul(cn, 0.7)), [0, 0.4, 0])), pn = perp(dir), k = 0.85 + 0.25 * r();
          leaf(b, c, dir, pn, 0.022 * sc, 0.014 * sc, tint(S.fl, k * 0.8, r()), tint(S.fl, k * 1.1, r()), norm(add(mul(cn, 0.6), mul(UP, 0.4))), 0.8);
        }
      }
    }
    if (!lod) {
      const rc = rng(seed ^ 739982445), dark = [mul(S.pal[0], 0.8), mul(lerp(S.pal[0], S.pal[1], 0.4), 0.85)];
      const cc = add(cr.c, mul(up, -h * 0.04)), Rb = [w * 0.62, h * 0.4, cr.r[2] * 0.62], mid = [mul(S.pal[0], 0.9), mul(lerp(S.pal[0], S.pal[1], 0.6), 0.9)];
      blob(b, add(cc, mul(up, -h * 0.1)), [w * 0.36, h * 0.24, cr.r[2] * 0.36], 6, 4, (p, n) => crownTone(dark, cr, p, n, 0.9, 0.5), rc, 0.15);
      if (!S.needle) {
        const Ls = Math.max(S.L * sc * 1.3, 0.075 * sc) * dk, Ws = Math.max(S.W * sc * 1.6, Ls * 0.5);
        shadeLeaves(b, cc, Rb, Math.round(clamp(2.6 * 0.78 * w * h / (0.62 * Ls * Ws), 14, 80) / (dk > 1 ? 1.25 : 1)), Ls, Ws, mid, cr, rc);
      } else for (let i = 0; i < 26; i++) {
        let u = randUnit(rc);
        if (dot(u, VIEW) < -0.2) u = mul(u, -1);
        if (u[1] < -0.2) u[1] = -u[1];
        const q = [cc[0] + u[0] * Rb[0], cc[1] + u[1] * Rb[1], cc[2] + u[2] * Rb[2]], cn = norm([u[0] / Rb[0], u[1] / Rb[1], u[2] / Rb[2]]), dir = norm(add(add(randUnit(rc), mul(cn, 0.9)), [0, 0.3, 0])), k = 0.8 + 0.2 * rc();
        leaf(b, q, dir, perp(dir), 0.085 * sc * (0.8 + 0.4 * rc()), 0.016 * sc, tint(S.pal[0], 0.8 * k, rc()), tint(S.pal[1], 0.9 * k, rc()), norm(add(mul(cn, 0.75), [0, 0.25, 0])), 0.25);
      }
    }
    if (!S.needle) fill(b, cr, Math.round((lod >= 2 ? 0.14 : lod ? 0.45 : 0.5 / dk2) * clamp(400 * w * h / 0.09, 45, 300)), S.L * sc * 1.15 * dk, S.W * sc * 1.15 * dk, S.pal, r, { ymin: -0.35 });
    return cr;
  }
  function bushLite(b, x, y, z, w, h, kind, seed, gn) {
    const r = rng(seed ^ 1540483477), S = BUSH[kind], g = gn ? norm(gn) : UP, up = norm(add(UP, mul(g, 0.4)));
    const base = add([x, y, z], mul(g, -0.03)), cr = { c: add(base, mul(up, h * 0.45)), r: [w, h * 0.55, w * (0.8 + 0.25 * r())] };
    const pal = S.needle ? [S.pal[0], S.pal[1]] : S.pal, kT = 0.94 + 0.12 * r(), hT = r(), col = (p, n) => crownTone(pal, cr, p, n, kT, hT);
    const sc = Math.max(0.65, Math.min(1.5, w / 0.3)), nb = w > 0.22 ? 3 : w > 0.13 ? 2 : 1;
    blob(b, cr.c, [w * 0.85, h * 0.5, cr.r[2] * 0.85], 9, 5, col, r, 0.14);
    for (let i = 1; i < nb; i++) {
      const a = r() * TAU, d = [Math.cos(a) * w * 0.5, -h * 0.08, Math.sin(a) * cr.r[2] * 0.45], k = 0.55 + 0.15 * r();
      blob(b, add(cr.c, d), [w * k, h * 0.42 * k / 0.6, cr.r[2] * k], 8, 4, col, r, 0.14);
    }
    const nLf = Math.round(clamp(w * 40, 5, 14));
    for (let i = 0; i < nLf; i++) {
      const u = randUnit(r);
      if (u[1] < -0.1) continue;
      const pq = [cr.c[0] + u[0] * w * 0.88, cr.c[1] + u[1] * h * 0.48, cr.c[2] + u[2] * cr.r[2] * 0.88], cn = crownNormal(cr, pq)[0];
      let pn = norm(add(add(mul(cn, 0.45), mul(VIEW, 0.55)), mul(UP, 0.1))), dir = norm(add(randUnit(r), mul(cn, 0.3)));
      dir = norm(sub(dir, mul(pn, dot(dir, pn))));
      if (len(dir) < 0.1) dir = perp(pn);
      const c1 = crownTone(pal, cr, pq, cn, kT * 1.05, hT), L = S.needle ? 0.09 * sc : S.L * sc * 1.5, W = S.needle ? 0.025 * sc : S.W * sc * 1.5;
      leaf(b, pq, dir, pn, L, W, mul(c1, 0.85), c1, norm(add(mul(cn, 0.85), [0, 0.15, 0])), 0.3);
    }
    if (S.fl) for (let i = 0; i < 3; i++) {
      const u = randUnit(r), pq = [cr.c[0] + u[0] * w * 0.7, cr.c[1] + Math.abs(u[1]) * h * 0.5, cr.c[2] + u[2] * cr.r[2] * 0.7], k = 0.9 + 0.2 * r();
      blob(b, pq, [0.035 * sc, 0.025 * sc, 0.035 * sc], 5, 3, () => tint(S.fl, k, 0.5), r, 0);
    }
    return cr;
  }
  const BUSH_KINDS = ["hazel"];
  const bushKind = (seed) => BUSH_KINDS[(Math.imul(seed | 0, 2654435761) >>> 0) % BUSH_KINDS.length];
  let _mat = null;
  function material(B, scene) {
    if (_mat && _mat.getScene() === scene) return _mat;
    const m = new B.StandardMaterial("alps-vc-veg", scene);
    m.diffuseColor = B.Color3.White();
    m.specularColor = B.Color3.Black();
    m.backFaceCulling = false;
    if (window.MPSurface) window.MPSurface.attach(B, m, { far: 18, scale: [1.6, 1.1, 3.2, 2.8], bump: [1, 0.6, 0, 0.9], color: [0.5, 0.4, 0, 0.5] });
    _mat = m;
    return m;
  }
  function build(B, scene, name, b, size = 14, opt = {}) {
    const groups = /* @__PURE__ */ new Map(), out = [];
    for (let t = 0; t < b.idx.length; t += 3) {
      const k = Math.floor(b.pos[b.idx[t] * 3] / size);
      let g = groups.get(k);
      if (!g) groups.set(k, g = []);
      g.push(b.idx[t], b.idx[t + 1], b.idx[t + 2]);
    }
    for (const [k, tris] of [...groups.entries()].sort((a, c) => a[0] - c[0])) {
      const map = /* @__PURE__ */ new Map(), pos = [], nor = [], col = [], idx = [];
      for (const vi of tris) {
        let ni = map.get(vi);
        if (ni === void 0) {
          ni = pos.length / 3;
          map.set(vi, ni);
          pos.push(b.pos[vi * 3], b.pos[vi * 3 + 1], b.pos[vi * 3 + 2]);
          nor.push(b.nor[vi * 3], b.nor[vi * 3 + 1], b.nor[vi * 3 + 2]);
          col.push(b.col[vi * 4], b.col[vi * 4 + 1], b.col[vi * 4 + 2], b.col[vi * 4 + 3]);
        }
        idx.push(ni);
      }
      const m = new B.Mesh(name + k, scene), vd = new B.VertexData();
      vd.positions = pos;
      vd.normals = nor;
      vd.colors = col;
      vd.indices = idx;
      vd.applyToMesh(m);
      m.material = opt.material || material(B, scene);
      m.isPickable = false;
      m.checkCollisions = false;
      m.metadata = { decoration: true };
      m.freezeWorldMatrix();
      out.push(m);
    }
    return out;
  }
  return { rng, newBuf, tree, bush, bushLite, bushKind, build, material, tube, leaf, cluster, _v: { add, sub, mul, norm, cross, dot } };
})();
