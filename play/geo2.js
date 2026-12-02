"use strict";
window.MPGeo = (() => {
  const VEG = window.MPVeg, { add, sub, mul, norm, cross, dot } = VEG._v, TAU = Math.PI * 2, rng = VEG.rng;
  const lerp = (a, b, t) => a + (b - a) * t, lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const len = (a) => Math.hypot(a[0], a[1], a[2]);
  const UP = [0, 1, 0], SUN = norm([-0.45, 0.8, 0.35]), VIEW = norm([0, 0.3, -1]);
  const perp = (t) => norm(Math.abs(t[1]) < 0.9 ? cross(t, UP) : cross(t, [1, 0, 0]));
  const rot = (v, k, a) => {
    const c = Math.cos(a), s = Math.sin(a), kv = cross(k, v), kd = dot(k, v) * (1 - c);
    return [v[0] * c + kv[0] * s + k[0] * kd, v[1] * c + kv[1] * s + k[1] * kd, v[2] * c + kv[2] * s + k[2] * kd];
  };
  const randUnit = (r) => {
    const z = r() * 2 - 1, a = r() * TAU, q = Math.sqrt(1 - z * z);
    return [q * Math.cos(a), z, q * Math.sin(a)];
  };
  const tint = (c, k, h = 0.5) => [clamp(c[0] * k * (0.94 + 0.12 * h), 0, 1), clamp(c[1] * k * (0.97 + 0.06 * h), 0, 1), clamp(c[2] * k * (1.05 - 0.1 * h), 0, 1)];
  const newBuf = () => ({ pos: [], nor: [], col: [], idx: [] });
  const newTexBuf = () => ({ pos: [], nor: [], col: [], idx: [], uv: [] });
  function vtx(b, p, n, c, a = 1, u = 0, v = 0) {
    b.pos.push(p[0], p[1], p[2]);
    b.nor.push(n[0], n[1], n[2]);
    b.col.push(c[0], c[1], c[2], a);
    if (b.uv) b.uv.push(u, v);
    return b.pos.length / 3 - 1;
  }
  function stitch(b, base, rings, seg, closed = true) {
    const m = closed ? seg : seg - 1;
    for (let j = 0; j < rings; j++) for (let i = 0; i < m; i++) {
      const i2 = (i + 1) % seg, a = base + j * seg + i, q = base + j * seg + i2, c = base + (j + 1) * seg + i, d = base + (j + 1) * seg + i2;
      b.idx.push(a, c, q, q, c, d);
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
    const f = clamp(t, 0, 1) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(f));
    return [lerp3(P[i], P[i + 1], f - i), norm(sub(P[i + 1], P[i]))];
  };
  function tube(b, P, R, seg, colFn, alpha = 1) {
    const n = P.length;
    if (n < 2) return;
    let N = perp(norm(sub(P[1], P[0])));
    const base = b.pos.length / 3;
    for (let j = 0; j < n; j++) {
      const T = norm(j === 0 ? sub(P[1], P[0]) : j === n - 1 ? sub(P[j], P[j - 1]) : sub(P[j + 1], P[j - 1]));
      N = norm(sub(N, mul(T, dot(N, T))));
      const Bn = cross(T, N), rj = Array.isArray(R) ? R[Math.min(R.length - 1, j)] : R;
      for (let i = 0; i < seg; i++) {
        const a = i / seg * TAU, d = add(mul(N, Math.cos(a)), mul(Bn, Math.sin(a)));
        vtx(b, add(P[j], mul(d, rj)), d, colFn(j / (n - 1), a, d), alpha, j / (n - 1), i / seg);
      }
    }
    stitch(b, base, n - 1, seg);
  }
  const barkFn = (bark, r, k0 = 0.62) => {
    const ph = r() * TAU, v = 0.9 + 0.2 * r();
    return (t, a, d) => mul(bark, v * (k0 + (1 - k0) * t) * (0.9 + 0.1 * Math.max(0, d[1]) + 0.08 * Math.max(0, -d[0]) + 0.06 * Math.sin(a * 3 + ph + t * 9)));
  };
  function ell(b, c, R, seg, rings, colFn, r, wob = 0, alpha = 1) {
    const base = b.pos.length / 3, p1 = r ? r() * TAU : 0, p2 = r ? r() * TAU : 0;
    for (let j = 0; j <= rings; j++) {
      const ph = Math.PI * j / rings, sy = Math.cos(ph), sr = Math.sin(ph);
      for (let i = 0; i < seg; i++) {
        const a = i / seg * TAU, w = 1 + wob * Math.sin(a * 2 + p1) * Math.sin(ph * 2 + p2) * sr;
        const e = [Math.cos(a) * sr * w, sy * w, Math.sin(a) * sr * w], p = [c[0] + e[0] * R[0], c[1] + e[1] * R[1], c[2] + e[2] * R[2]];
        const n = norm(add(mul(norm([e[0] / R[0], e[1] / R[1], e[2] / R[2]]), 0.85), [0, 0.15, 0]));
        vtx(b, p, n, colFn(p, n, e), alpha, i / seg, j / rings);
      }
    }
    stitch(b, base, rings, seg);
  }
  function lathe(b, o, ax, prof, seg, colFn, alpha = 1) {
    const A = norm(ax), N = perp(A), Bn = cross(A, N), n = prof.length, base = b.pos.length / 3;
    for (let j = 0; j < n; j++) {
      const a0 = prof[Math.max(0, j - 1)], a1 = prof[Math.min(n - 1, j + 1)], dr = a1[0] - a0[0], dh = a1[1] - a0[1], l = Math.hypot(dr, dh) || 1;
      for (let i = 0; i < seg; i++) {
        const a = i / seg * TAU, rad = add(mul(N, Math.cos(a)), mul(Bn, Math.sin(a))), nn = norm(add(mul(rad, dh / l), mul(A, -dr / l)));
        vtx(b, add(add(o, mul(A, prof[j][1])), mul(rad, prof[j][0])), nn, colFn(j / (n - 1), a, nn), alpha, i / seg, j / (n - 1));
      }
    }
    stitch(b, base, n - 1, seg);
  }
  const geo = {};
  const lit = (n) => 0.66 + 0.46 * Math.max(0, dot(n, SUN)) + 0.06 * Math.max(0, n[1]);
  const hz = (a, e) => [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)];
  function spiny(b, p, dir, upH, L, W, o) {
    const lobes = o.lobes ?? 4, n = lobes * 2 + 2, jag = o.jag ?? 0.5, fold = o.fold ?? 0.35, droop = o.droop ?? 1.2, wave = o.wave ?? 0.12, ph = o.ph ?? 0, k = o.k ?? 1;
    const P = [p];
    let d = norm(dir), q = p;
    for (let j = 1; j < n; j++) {
      d = norm(add(d, [0, -droop / (n - 1), 0]));
      q = add(q, mul(d, L / (n - 1)));
      if (o.floor !== void 0 && q[1] < o.floor) q = [q[0], o.floor, q[2]];
      P.push(q);
    }
    const base = b.pos.length / 3;
    let Sd = null;
    for (let j = 0; j < n; j++) {
      const t = j / (n - 1), T = norm(j === 0 ? sub(P[1], P[0]) : j === n - 1 ? sub(P[j], P[j - 1]) : sub(P[j + 1], P[j - 1]));
      let sd = cross(T, upH);
      sd = len(sd) < 0.05 ? Sd || perp(T) : norm(sd);
      Sd = sd;
      const N = norm(cross(sd, T)), tooth = j % 2 === 1 && j < n - 1;
      const env = j === n - 1 ? 0 : Math.max(Math.pow(Math.sin(Math.PI * Math.pow(t, 0.72)), 0.8), 0.2 * (1 - t));
      const w = W * env * (tooth ? 1 : 1 - jag), fs = tooth ? 0.42 * L / (n - 1) : 0, wv = wave * W * Math.sin(j * 2.3 + ph) * env, lift = fold * w;
      const pm = P[j], pl = add(add(add(pm, mul(sd, -w)), mul(T, fs)), mul(N, lift + wv)), pr = add(add(add(pm, mul(sd, w)), mul(T, fs)), mul(N, lift - wv));
      const nm = norm(add(mul(N, 0.8), [0, 0.2, 0])), nl = norm(add(nm, mul(sd, fold * 0.9))), nr = norm(add(nm, mul(sd, -fold * 0.9)));
      const ao = (0.6 + 0.4 * sm(0, 0.45, t)) * k, ce = tooth ? lerp3(o.col, o.tip, 0.75) : mul(o.col, 0.9), cm = lerp3(o.col, o.vein, 0.6 - 0.25 * t);
      vtx(b, pl, nl, mul(ce, ao * lit(nl)));
      vtx(b, pm, nm, mul(cm, ao * lit(nm)));
      vtx(b, pr, nr, mul(ce, ao * lit(nr)));
    }
    for (let j = 0; j < n - 1; j++) {
      const a = base + j * 3, m = a + 1, r2 = a + 2, a2 = a + 3, m2 = a + 4, r3 = a + 5;
      b.idx.push(a, a2, m, m, a2, m2, m, m2, r2, r2, m2, r3);
    }
  }
  function hairs(b, c, ax, Rr, Ra, lat, cnt, Lf, wK, cb, ct, r, lift = 0, jit = 0.14) {
    const A = norm(ax), N = perp(A), Bn = cross(A, N), ph = r() * TAU, cl = Math.cos(lat), sl = Math.sin(lat);
    for (let i = 0; i < cnt; i++) {
      const a = ph + (i + (r() - 0.5) * 0.4) / cnt * TAU, rad = add(mul(N, Math.cos(a)), mul(Bn, Math.sin(a))), tg = cross(A, rad);
      const out = norm(add(mul(rad, cl), mul(A, sl))), bp = add(c, add(mul(rad, Rr * cl * 0.92), mul(A, Ra * sl * 0.92)));
      const hw = wK * Math.PI * Rr * Math.max(cl, 0.3) / cnt, td = norm(add(add(out, mul(A, lift)), mul(randUnit(r), jit))), tip = add(bp, mul(td, Lf * (0.8 + 0.4 * r())));
      const nb = norm(add(out, [0, 0.35, 0])), nt = norm(add(add(out, mul(td, 0.4)), [0, 0.6, 0])), kb = 0.92 + 0.16 * r(), i0 = b.pos.length / 3;
      vtx(b, add(bp, mul(tg, -hw)), nb, mul(cb, kb * lit(out)));
      vtx(b, add(bp, mul(tg, hw)), nb, mul(cb, kb * lit(out)));
      vtx(b, tip, nt, mul(ct, kb * lit(nt)));
      b.idx.push(i0, i0 + 2, i0 + 1);
    }
  }
  const scaly = (b, o, ax, prof, seg, c0, c1) => lathe(b, o, ax, prof, seg, (t, a, nn) => {
    const j = Math.round(t * (prof.length - 1)), i = Math.round(a / TAU * seg);
    return mul(lerp3(c0, c1, ((i + j) % 2 ? 0.75 : 0.2) * (0.5 + 0.5 * t)), (0.72 + 0.28 * t) * lit(nn));
  });
  const stemCol = (c) => (t, a, d) => mul(c, (0.78 + 0.26 * t) * lit(d));
  function stemLeaves(b, P, ts, out0, s, pal, r, low, o = {}) {
    ts.forEach((t, i) => {
      const [p, dr] = along(P, t), a = Math.atan2(out0[2], out0[0]) + i * 2.4 + r() * 0.8, out = [Math.cos(a), 0, Math.sin(a)], dir = norm(add(mul(out, 0.8), mul(dr, 0.75)));
      spiny(b, p, dir, UP, (o.L ?? 0.11) * s * (1 - 0.45 * t) * (0.85 + 0.3 * r()), (o.W ?? 0.03) * s * (1 - 0.3 * t), { lobes: low ? 2 : 3, jag: o.jag ?? 0.5, fold: 0.4, droop: o.droop ?? 1, wave: 0.15, ph: r() * 6, col: pal.leaf, vein: pal.vein, tip: pal.tip, k: 0.92 + 0.14 * r() });
    });
  }
  function rosette(b, x, y, z, s, n, pal, r, low, o = {}) {
    const a0 = r() * TAU;
    for (let i = 0; i < n; i++) {
      const a = a0 + (i + (r() - 0.5) * 0.5) / n * TAU, e = (o.e ?? 0.62) + 0.3 * r(), L = (o.L ?? 0.22) * s * (0.8 + 0.4 * r());
      spiny(
        b,
        [x + Math.cos(a) * 0.012 * s, y + 0.012, z + Math.sin(a) * 0.012 * s],
        hz(a, e),
        UP,
        L,
        (o.W ?? 0.052) * s * (0.85 + 0.3 * r()),
        { lobes: low ? 2 : o.lobes ?? 4, jag: o.jag ?? 0.52, fold: o.fold ?? 0.32, droop: (o.droop ?? 1.5) + 0.4 * r(), wave: o.wave ?? 0.14, ph: r() * 6, floor: y + 0.014 + 0.01 * r(), col: tint(pal.leaf, 0.92 + 0.16 * r(), r()), vein: pal.vein, tip: pal.tip }
      );
    }
    const n2 = low ? 3 : o.n2 ?? 5, a1 = r() * TAU;
    for (let i = 0; i < n2; i++) {
      const a = a1 + (i + (r() - 0.5) * 0.5) / n2 * TAU;
      spiny(
        b,
        [x + Math.cos(a) * 0.016 * s, y + 0.02, z + Math.sin(a) * 0.016 * s],
        hz(a, 1.02 + 0.2 * r()),
        UP,
        (o.L ?? 0.22) * s * (0.72 + 0.25 * r()),
        (o.W ?? 0.052) * s * 0.85,
        { lobes: low ? 2 : 3, jag: o.jag ?? 0.52, fold: 0.4, droop: 1 + 0.3 * r(), wave: o.wave ?? 0.14, ph: r() * 6, col: tint(pal.leaf, 1 + 0.12 * r(), r()), vein: pal.vein, tip: pal.tip }
      );
    }
  }
  const soften = (b, v0, k = 0.75) => {
    for (let i = v0 * 3; i < b.nor.length; i += 3) {
      const n = norm([b.nor[i], b.nor[i + 1] + k, b.nor[i + 2]]);
      b.nor[i] = n[0];
      b.nor[i + 1] = n[1];
      b.nor[i + 2] = n[2];
    }
  };
  geo.thistleB = (b, x, y, z, s, seed, low, opt = {}) => {
    const v0 = b.pos.length / 3, r = rng(seed), h = r(), pal = { leaf: tint([0.17, 0.46, 0.15], 0.95 + 0.1 * r(), h), vein: [0.62, 0.82, 0.46], tip: [0.8, 0.9, 0.52] };
    const stC = tint([0.5, 0.74, 0.36], 0.95 + 0.08 * r(), h), inv0 = [0.3, 0.52, 0.28], inv1 = [0.74, 0.9, 0.5], pb = tint([0.62, 0.12, 0.84], 0.95 + 0.1 * r(), h), pt = tint([1, 0.46, 1], 0.97 + 0.06 * r(), h);
    if (opt.deck) rosette(b, x, y, z, s, 7, pal, r, false, { L: 0.24, W: 0.05, jag: 0.62, lobes: 3, wave: 0.2, n2: 3, e: 0.5 });
    else rosette(b, x, y, z, s, low ? 5 : 6 + Math.floor(r() * 2), pal, r, low, { L: 0.2, W: 0.046, jag: 0.62, lobes: 4, wave: 0.2 });
    const head = (o, ax, q, bud) => {
      const prof = [[6e-3, 0], [0.027, 0.01], [0.037, 0.03], [0.035, 0.052], [0.023, 0.07], [0.017, 0.079]].map(([a, c]) => [a * q, c * q]), ce = add(o, mul(ax, 0.038 * q));
      scaly(b, o, ax, low ? [prof[0], prof[1], prof[2], prof[3], prof[5]] : prof, 8, inv0, inv1);
      for (const [lt, cnt] of low ? [[0.1, 7]] : [[-0.55, 7], [0.05, 8], [0.6, 7]]) hairs(b, ce, ax, 0.037 * q, 0.04 * q, lt, cnt, 0.02 * q, 0.55, mul(inv1, 0.85), pal.tip, r, 0.35, 0.1);
      const nk = add(o, mul(ax, 0.074 * q));
      if (bud) {
        hairs(b, nk, ax, 0.014 * q, 8e-3 * q, 0.9, 5, 0.022 * q, 1.4, pb, pt, r, 1.6, 0.05);
        return;
      }
      lathe(b, nk, ax, [[0.017, 0], [0.024, 0.02], [0.018, 0.042], [2e-3, 0.054]].map(([a, c]) => [a * q, c * q]), low ? 5 : 6, (t, ang, nn) => mul(lerp3(pb, pt, 0.15 + 0.5 * t), lit(nn)));
      for (const [lt, cnt, lf] of low ? [[0.15, 10, 0.45], [0.7, 8, 0.9], [1.2, 5, 1.4]] : [[0.1, 13, 0.4], [0.5, 11, 0.75], [0.9, 8, 1.1], [1.3, 5, 1.5]])
        hairs(b, add(nk, mul(ax, 0.012 * q)), ax, 0.022 * q, 0.02 * q, lt, cnt, 0.05 * q, low ? 1.3 : 1.2, lerp3(pb, pt, 0.2), pt, r, lf, 0.12);
    };
    const a0 = r() * TAU, out0 = [Math.cos(a0), 0, Math.sin(a0)], lean = 0.03 + 0.1 * r(), H = (0.42 + 0.06 * r()) * s;
    const P = path([x, y, z], norm(add(mul(out0, Math.sin(lean)), [0, Math.cos(lean), 0])), H, low ? 3 : 5, [0, 0.2, 0], 0.03, r), np = P.length;
    tube(b, P, P.map((_, i) => (0.0135 - 5e-3 * i / (np - 1)) * s), low ? 4 : 5, stemCol(stC));
    stemLeaves(b, P, low ? [0.25, 0.55] : [0.14, 0.32, 0.5, 0.68, 0.84], out0, s, pal, r, low, { L: 0.18, W: 0.042, jag: 0.6, droop: 1.15 });
    head(P[np - 1], norm(sub(P[np - 1], P[np - 2])), s * (1 + 0.12 * r()), false);
    const nb = low ? 2 : 3 + Math.floor(r() * 2);
    for (let k = 0; k < nb; k++) {
      const t = 0.3 + 0.5 * (k + r() * 0.6) / nb, [p] = along(P, t), a = a0 + 1.3 + k * 2.3 + r() * 0.7, out = [Math.cos(a), 0, Math.sin(a)], Lb = (0.15 + 0.07 * r()) * s * (1 - 0.3 * t);
      const Q = path(p, norm(add(out, [0, 0.55, 0])), Lb, low ? 2 : 3, [0, 1.3, 0], 0.02, r), nq = Q.length;
      tube(b, Q, Q.map((_, i) => (8e-3 - 25e-4 * i / (nq - 1)) * s), low ? 3 : 4, stemCol(stC));
      if (!low) stemLeaves(b, Q, [0.4], out, s, pal, r, low, { L: 0.1, W: 0.028, jag: 0.6 });
      head(Q[nq - 1], norm(sub(Q[nq - 1], Q[nq - 2])), s * (0.62 + 0.14 * r()), k % 2 === 1 || r() < 0.3);
    }
    soften(b, v0);
  };
  const SP = {
    maple: { name: "\u041A\u043B\u0451\u043D", H: [2.15, 2.5], fork: 0.33, cw: 0.44, ch: 0.36, cy: 0.65, R0: 0.064, bark: [0.53, 0.45, 0.37], pal: [[0.27, 0.45, 0.13], [0.62, 0.74, 0.24]], young: [0.74, 0.8, 0.3], L: 0.115, W: 0.105, limbs: [4, 5], el: [0.35, 0.8], e0: 0.85, taper: 0.12, lobe: 0.2, droop: 0.2, lift: 0.2, wig: 0.08, ymin: -0.42, dens: 1, shape: "maple" },
    beech: { name: "\u0411\u0443\u043A", H: [2.5, 2.9], fork: 0.3, cw: 0.31, ch: 0.4, cy: 0.63, R0: 0.058, bark: [0.6, 0.59, 0.54], pal: [[0.2, 0.43, 0.15], [0.47, 0.68, 0.24]], young: [0.62, 0.78, 0.3], L: 0.105, W: 0.064, limbs: [4, 5], el: [0.5, 1], e0: 1, taper: 0.2, lobe: 0.16, droop: 0.15, lift: 0.15, wig: 0.06, ymin: -0.45, dens: 1, shape: null },
    birch: { name: "\u0411\u0435\u0440\u0451\u0437\u0430", H: [2.5, 2.9], fork: 0.3, cw: 0.23, ch: 0.4, cy: 0.6, R0: 0.042, bark: [0.88, 0.86, 0.8], pal: [[0.3, 0.48, 0.14], [0.66, 0.77, 0.27]], young: [0.8, 0.84, 0.34], L: 0.07, W: 0.056, limbs: [6, 7], el: [0.2, 0.9], e0: 0.95, taper: 0.3, lobe: 0.2, droop: 0.9, lift: 0.6, wig: 0.07, ymin: -0.8, dens: 0.95, leader: true, shape: "birch" },
    linden: { name: "\u041B\u0438\u043F\u0430", H: [2.3, 2.7], fork: 0.27, cw: 0.4, ch: 0.41, cy: 0.62, R0: 0.064, bark: [0.5, 0.46, 0.4], pal: [[0.23, 0.44, 0.14], [0.53, 0.7, 0.24]], young: [0.7, 0.8, 0.32], L: 0.1, W: 0.094, limbs: [5, 6], el: [0.4, 0.95], e0: 0.95, taper: 0.34, lobe: 0.15, droop: 0.3, lift: 0.2, wig: 0.06, ymin: -0.5, dens: 1.05, shape: "heart" },
    oak: { name: "\u0414\u0443\u0431", H: [2.1, 2.4], fork: 0.28, cw: 0.56, ch: 0.33, cy: 0.63, R0: 0.086, bark: [0.47, 0.41, 0.34], pal: [[0.22, 0.39, 0.12], [0.48, 0.62, 0.2]], young: [0.66, 0.72, 0.28], L: 0.118, W: 0.074, limbs: [4, 5], el: [0.15, 0.7], e0: 0.55, taper: 0.1, lobe: 0.26, droop: 0.12, lift: 0.1, wig: 0.16, ymin: -0.38, dens: 1.1, shape: "oak" },
    apple: { name: "\u042F\u0431\u043B\u043E\u043D\u044F", H: [1.55, 1.85], fork: 0.28, cw: 0.5, ch: 0.34, cy: 0.66, R0: 0.06, bark: [0.45, 0.37, 0.3], pal: [[0.22, 0.42, 0.14], [0.52, 0.68, 0.24]], young: [0.66, 0.78, 0.3], L: 0.075, W: 0.05, limbs: [4, 5], el: [0.2, 0.7], e0: 0.7, taper: 0.1, lobe: 0.22, droop: 0.25, lift: 0.15, wig: 0.14, ymin: -0.3, dens: 1, fruit: [0.82, 0.16, 0.12] }
  };
  const STYLE = {
    A: { name: "A. \u0412\u043E\u0437\u0434\u0443\u0448\u043D\u044B\u0435", sub: "\u043F\u0440\u043E\u0441\u0432\u0435\u0442\u044B, \u0432\u0435\u0442\u0432\u0438 \u0432\u0438\u0434\u043D\u044B, \u043B\u0438\u0441\u0442 \u0441\u0440\u0435\u0434\u043D\u0438\u0439", n: 60, m: 9, k: 1.45, inner: 0.2, lobe: 1, shaped: false, young: 0.16, f1: 0.56, f2: 0.42, face: 0.5 },
    B: { name: "B. \u0413\u0443\u0441\u0442\u044B\u0435", sub: "\u043F\u043B\u043E\u0442\u043D\u0430\u044F \u043A\u0440\u043E\u043D\u0430, \u043F\u0440\u043E\u0441\u0432\u0435\u0442\u043E\u0432 \u043C\u0430\u043B\u043E", n: 78, m: 11, k: 1.6, inner: 0.3, lobe: 0.8, shaped: false, young: 0.12, f1: 0.5, f2: 0.36, face: 0.55 },
    C: { name: "C. \u041A\u0440\u0443\u043F\u043D\u043E\u043B\u0438\u0441\u0442\u043D\u044B\u0435", sub: "\u0440\u0438\u0441\u043E\u0432\u0430\u043D\u043D\u044B\u0435: \u043A\u0440\u0443\u043F\u043D\u044B\u0439 \u043B\u0438\u0441\u0442 \u043F\u043E \u0444\u043E\u0440\u043C\u0435 \u0432\u0438\u0434\u0430", n: 46, m: 5, k: 2.4, inner: 0.16, lobe: 1.35, shaped: true, young: 0.28, f1: 0.66, f2: 0.6, face: 0.62 }
  };
  geo.TREE2_SPECIES = SP;
  geo.TREE2_STYLES = STYLE;
  const HALF = {
    maple: [[0.16, 0.3], [0.3, 0.5], [0.42, 0.33], [0.64, 0.44], [0.72, 0.21], [0.9, 0.1]],
    oak: [[0.2, 0.25], [0.36, 0.37], [0.48, 0.28], [0.66, 0.37], [0.75, 0.23], [0.9, 0.24], [0.97, 0.1]],
    heart: [[0.04, 0.34], [0.22, 0.5], [0.5, 0.44], [0.78, 0.22]],
    birch: [[0.2, 0.44], [0.5, 0.38], [0.8, 0.16]]
  };
  const OUTL = {};
  for (const k in HALF) OUTL[k] = [...HALF[k].map(([u, v]) => [u, -v]), [1, 0], ...HALF[k].slice().reverse()];
  function leafS(b, p, dir, pn, L, W, c0, c1, n, fold, shape) {
    const o = OUTL[shape];
    if (!o) return VEG.leaf(b, p, dir, pn, L, W, c0, c1, n, fold);
    const side = norm(cross(dir, pn)), up = norm(cross(side, dir)), i0 = vtx(b, p, n, c0);
    for (const [u, v] of o) vtx(b, add(add(p, mul(dir, u * L)), add(mul(side, v * W), mul(up, fold * Math.abs(v) * W))), n, lerp3(c0, c1, 0.25 + 0.75 * u));
    for (let j = 1; j < o.length; j++) b.idx.push(i0, i0 + j, i0 + j + 1);
  }
  function bez(p0, d0, p1, n, r, wig) {
    const L = len(sub(p1, p0)), c = add(add(p0, mul(d0, L * 0.5)), mul(randUnit(r), wig * L)), P = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, a = (1 - t) * (1 - t), q = 2 * t * (1 - t), w = t * t;
      P.push([a * p0[0] + q * c[0] + w * p1[0], a * p0[1] + q * c[1] + w * p1[1], a * p0[2] + q * c[2] + w * p1[2]]);
    }
    for (let i = 1; i < n; i++) P[i] = add(P[i], mul(randUnit(r), wig * L * 0.12));
    return P;
  }
  const pick = (P, ids) => ids.map((i) => P[i]);
  const centroid = (A) => {
    let c = [0, 0, 0];
    for (const a of A) c = add(c, a.p);
    return mul(c, 1 / A.length);
  };
  function split(A, g) {
    if (g <= 1 || A.length <= g) return g <= 1 ? [A] : A.map((a) => [a]);
    const C = [A[0].p];
    while (C.length < g) {
      let best = null, bd = -1;
      for (const a of A) {
        let d = 1e9;
        for (const c of C) d = Math.min(d, len(sub(a.p, c)));
        if (d > bd) {
          bd = d;
          best = a.p;
        }
      }
      C.push(best);
    }
    let G = [];
    for (let it = 0; it < 3; it++) {
      G = C.map(() => []);
      for (const a of A) {
        let bi = 0, bd = 1e9;
        C.forEach((c, i) => {
          const d = len(sub(a.p, c));
          if (d < bd) {
            bd = d;
            bi = i;
          }
        });
        G[bi].push(a);
      }
      G.forEach((q, i) => {
        if (q.length) C[i] = centroid(q);
      });
    }
    return G.filter((q) => q.length);
  }
  geo.tree2 = (b, x, y, z, s, spName, seed, lod, styleName) => {
    const sp = SP[spName], st = STYLE[styleName], r = rng(seed);
    const H = (sp.H[0] + (sp.H[1] - sp.H[0]) * r()) * s, R0 = sp.R0 * s * (0.9 + 0.25 * r()), lean = [(r() - 0.5) * 0.16, 0, (r() - 0.5) * 0.08];
    const tL = H * (sp.leader ? 0.8 : sp.fork * (0.9 + 0.25 * r()));
    const trunk = path([x, y - 0.1, z], norm(add(UP, lean)), tL + 0.1, 6, mul(lean, -0.7), 0.03 + sp.wig * 0.25, r), top = trunk[6];
    const rT = (t) => R0 * lerp(1, sp.leader ? 0.13 : 0.6, t) * (1 + 0.7 * Math.pow(Math.max(0, 1 - t * 7), 2));
    const cc = sp.leader ? along(trunk, 0.66)[0] : top;
    const cr = { c: [cc[0] + (r() - 0.5) * 0.1 * s, y + H * sp.cy, cc[2]], r: [H * sp.cw * (0.92 + 0.16 * r()), H * sp.ch, H * sp.cw * (0.8 + 0.15 * r())] };
    const p1 = r() * TAU, p2 = r() * TAU, lobeK = sp.lobe * st.lobe;
    const hull = (d) => {
      const az = Math.atan2(d[2], d[0]), m2 = (1 + lobeK * (0.6 * Math.sin(2 * az + p1) + 0.4 * Math.sin(3 * az + p2 + d[1] * 2.5)) * (1 - 0.5 * Math.abs(d[1]))) * (1 - sp.taper * Math.max(0, d[1])) * (1 - 0.2 * Math.max(0, -d[1]));
      return [d[0] * cr.r[0] * m2, d[1] * cr.r[1] * m2, d[2] * cr.r[2] * m2];
    };
    const N = Math.round(st.n * sp.dens), T = [];
    for (let i = 0; i < N; i++) {
      let best = null, bd = -2;
      for (let q = 0; q < 7; q++) {
        const u = randUnit(r);
        if (u[1] < sp.ymin) u[1] = -u[1];
        let d = 2;
        for (const t of T) d = Math.min(d, 1 - dot(u, t.d));
        if (d > bd) {
          bd = d;
          best = u;
        }
      }
      const inner = r() < st.inner, rho = inner ? 0.42 + 0.26 * r() : 0.8 + 0.2 * r();
      T.push({ d: best, p: add(cr.c, mul(hull(best), rho)), rho, i });
    }
    const nL = sp.limbs[0] + Math.floor(r() * (sp.limbs[1] - sp.limbs[0] + 1)), a0 = r() * TAU, limbs = [];
    for (let k = 0; k < nL; k++) {
      const f = (k + r() * 0.6) / nL, az = a0 + k * 2.4 + (r() - 0.5) * 0.6, el = sp.leader ? lerp(-0.35, 0.85, f) : sp.el[0] + (sp.el[1] - sp.el[0]) * r();
      const d = [Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)];
      limbs.push({ t0: sp.leader ? 0.3 + 0.58 * f : 0.72 + 0.25 * f, a: add(cr.c, mul(hull(d), 0.7)), e0: sp.e0 + (r() - 0.5) * 0.35, T: [] });
    }
    limbs.push({ t0: sp.leader ? 0.97 : 1, a: add(cr.c, mul(hull([0, 1, 0]), 0.7)), top: true, e0: 1.4, T: [] });
    for (let it = 0; it < 2; it++) {
      for (const l of limbs) l.T = [];
      for (const t of T) {
        let bl = null, bd = 1e9;
        for (const l of limbs) {
          const d = len(sub(t.p, l.a));
          if (d < bd) {
            bd = d;
            bl = l;
          }
        }
        bl.T.push(t);
      }
      for (const l of limbs) if (l.T.length) l.a = centroid(l.T);
    }
    const avg = N / limbs.length;
    const twigs = [];
    for (const l of limbs) {
      if (!l.T.length) continue;
      const [o, ot] = along(trunk, l.t0), hz2 = norm([l.a[0] - o[0], 0, l.a[2] - o[2]]), d0 = l.top ? ot : norm(add(mul(hz2, Math.cos(l.e0)), [0, Math.sin(l.e0), 0]));
      l.P = bez(o, d0, lerp3(o, l.a, l.top ? 0.6 : 0.55), 5, r, sp.wig);
      l.r0 = rT(l.t0) * (l.top ? 1 : 0.62 * clamp(Math.sqrt(l.T.length / avg), 0.72, 1.12));
      l.rAt = (t) => l.r0 * lerp(1, 0.5, t);
      const ax = norm(sub(l.P[5], o)), G = split(l.T, clamp(Math.round(l.T.length / 4.5), 1, 4)).map((g) => ({ T: g, c: centroid(g) })).sort((g1, g2) => dot(g1.c, ax) - dot(g2.c, ax));
      l.subs = G.map((g, j) => {
        const last = j === G.length - 1, ts = last ? 1 : 0.42 + 0.48 * (j + 0.5) / G.length, [so, stn] = along(l.P, ts), to = norm(sub(g.c, so));
        const P = bez(so, norm(add(add(mul(stn, 0.5), mul(to, 0.6)), [0, 0.25, 0])), lerp3(so, g.c, 0.6), 4, r, sp.wig), r0 = l.rAt(ts) * (last ? 1 : 0.62), rAt = (t) => r0 * lerp(1, 0.42, t), sub2 = { P, rAt, tw: [] };
        for (const t of g.T) {
          const tt = 0.4 + 0.6 * r(), [q, qt] = along(P, tt), dq = norm(sub(t.p, q));
          const tw = { P: bez(q, norm(add(add(mul(qt, 0.5), mul(dq, 0.5)), [0, sp.lift, 0])), t.p, 3, r, sp.wig * 0.6), r0: Math.max(65e-4 * s, rAt(tt) * 0.5), t };
          sub2.tw.push(tw);
          twigs.push(tw);
        }
        return sub2;
      });
    }
    const rb = rng(seed ^ 1540483477), barkC = tint(sp.bark, 0.92 + 0.16 * rb(), rb()), ph1 = rb() * 9, ph2 = rb() * 9, vK = 0.9 + 0.2 * rb();
    const shadeH = (p) => 1 - 0.34 * sm(cr.c[1] - cr.r[1] * 0.5, cr.c[1], p);
    const bark = spName === "birch" ? (k) => (t, a, d) => {
      const m2 = k < 0.5 ? 0.75 * sm(0.1, 0.7, t) : sm(0.5, 0.8, Math.sin(t * 41 + ph1) * Math.sin(a * 2 + t * 13 + ph2)) * (0.5 + 0.5 * sm(0.75, 0.2, t)) + sm(0.1, 0, t) * 0.7;
      return mul(lerp3(sp.bark, k < 0.5 ? [0.4, 0.3, 0.24] : [0.22, 0.2, 0.19], clamp(m2, 0, 1)), 0.86 + 0.14 * Math.max(0, d[1]) + 0.08 * Math.max(0, -d[0]));
    } : (k) => (t, a, d) => mul(barkC, vK * k * (0.9 + 0.1 * Math.max(0, d[1]) + 0.08 * Math.max(0, -d[0]) + 0.06 * Math.sin(a * 3 + ph1 + t * 9)));
    const M = lod === 0 ? N : Math.max(8, Math.round(N * (lod === 1 ? st.f1 : st.f2)));
    const ti = lod === 0 ? [0, 1, 2, 3, 4, 5, 6] : lod === 1 ? [0, 2, 4, 6] : [0, 3, 6], tk = bark(1);
    tube(b, pick(trunk, ti), ti.map((i) => rT(i / 6)), lod === 0 ? 8 : lod === 1 ? 6 : 5, (t, a, d) => mul(tk(t, a, d), (0.7 + 0.3 * sm(0, 0.35, t)) * (sp.leader ? 1 : 1 - 0.12 * sm(0.6, 1, t))));
    if (lod === 0) for (let k = 0; k < 4; k++) {
      const a = k / 4 * TAU + rb() * 1.2, d = [Math.cos(a), -0.5, Math.sin(a)], p0 = [x, y + 0.12 * s, z];
      tube(b, [p0, add(p0, mul(d, 0.09 * s)), add(p0, mul([d[0], -1.1, d[2]], 0.17 * s))], [R0 * 0.62, R0 * 0.5, R0 * 0.22], 5, (t, aa, dd) => mul(tk(0, aa, dd), 0.72));
    }
    for (const l of limbs) {
      if (!l.T.length || !l.T.some((t) => t.i < M)) continue;
      const li = lod === 0 ? [0, 1, 2, 3, 4, 5] : lod === 1 ? [0, 2, 4, 5] : [0, 3, 5], lk = bark(0.86);
      tube(b, pick(l.P, li), li.map((i) => l.rAt(i / 5)), lod === 0 ? 6 : lod === 1 ? 5 : 4, (t, a, d) => mul(lk(0.5 + 0.5 * t, a, d), shadeH(lerp(l.P[0][1], l.P[5][1], t))));
      for (const q of l.subs) {
        if (!q.tw.some((w) => w.t.i < M)) continue;
        const si = lod === 0 ? [0, 1, 2, 3, 4] : lod === 1 ? [0, 2, 4] : [0, 4], sk = bark(spName === "birch" ? 0.3 : 0.78);
        tube(b, pick(q.P, si), si.map((i) => q.rAt(i / 4)), lod === 0 ? 5 : lod === 1 ? 4 : 3, (t, a, d) => mul(sk(t, a, d), 0.8 * shadeH(q.P[2][1])));
        if (lod < 2) for (const w of q.tw) {
          if (w.t.i >= M) continue;
          const wi = lod === 0 ? [0, 1, 2, 3] : [0, 2, 3];
          tube(b, pick(w.P, wi), wi.map((i) => w.r0 * lerp(1, 0.45, i / 3)), 3, (t, a, d) => mul(sk(t, a, d), 0.72));
        }
      }
    }
    const m = lod === 0 ? st.m : lod === 1 ? Math.max(4, Math.round(st.m * 0.55)) : 3, kL = lod === 0 ? st.k : lod === 1 ? Math.min(st.k * 1.35, 2.7) : Math.min(st.k * 1.8, 3), L = sp.L * s * kL, W = sp.W * s * kL;
    const face = lod === 2 ? 0.75 : st.face, shaped = st.shaped && lod < 2 ? sp.shape : null;
    for (const w of twigs) {
      const t = w.t;
      if (t.i >= M) continue;
      const rl = rng((seed ^ Math.imul(t.i + 1, 2654435761)) >>> 0), [tip] = along(w.P, 1), e = [(tip[0] - cr.c[0]) / cr.r[0], (tip[1] - cr.c[1]) / cr.r[1], (tip[2] - cr.c[2]) / cr.r[2]];
      const cn = norm([e[0] / cr.r[0], e[1] / cr.r[1], e[2] / cr.r[2]]), out = norm(sub(tip, cr.c)), lt = sm(0.1, 0.9, 0.5 + 0.5 * dot(cn, SUN));
      const ao0 = (0.5 + 0.5 * sm(0.3, 0.95, t.rho)) * (0.64 + 0.36 * clamp(e[1] * 0.5 + 0.58, 0, 1)) * (0.8 + 0.2 * lt);
      const ao = lod === 0 ? ao0 : lerp(ao0, 1, lod === 1 ? 0.3 : 0.45);
      let tone = lerp3(sp.pal[0], sp.pal[1], clamp(0.08 + 0.92 * lt, 0, 1));
      if (rl() < st.young && t.rho > 0.7) tone = lerp3(tone, sp.young, 0.25 + 0.3 * lt);
      const kS = 0.9 + 0.2 * rl(), hT = rl(), hint = norm(add(add(mul(out, 1 - face), mul(VIEW, face)), [0, 0.3, 0])), nl = norm(add(add(mul(cn, 0.45), mul(VIEW, 0.25)), [0, 0.75, 0]));
      for (let j = 0; j < m; j++) {
        const f = m > 1 ? j / (m - 1) : 1, term = j === m - 1, [q, dq] = along(w.P, 0.32 + 0.68 * f), sg = j % 2 ? 1 : -1;
        let side = cross(dq, hint);
        side = len(side) < 0.1 ? perp(dq) : norm(side);
        const base = term ? q : add(add(q, mul(side, sg * L * (0.1 + 0.45 * rl()) * (1 - 0.4 * f))), mul(hint, (rl() - 0.5) * L * 0.6));
        let dir = term ? add(add(dq, mul(randUnit(rl), 0.25)), [0, -sp.droop * 0.6, 0]) : add(add(add(mul(side, sg * (0.55 + 0.5 * rl())), mul(dq, 0.3 + 0.5 * rl())), [0, -sp.droop, 0]), mul(randUnit(rl), 0.25));
        let pn = add(hint, mul(randUnit(rl), 0.35));
        dir = norm(dir);
        pn = sub(pn, mul(dir, dot(pn, dir)));
        pn = len(pn) < 0.1 ? perp(dir) : norm(pn);
        const sc = (0.8 + 0.4 * rl()) * (term ? 1.1 : 1), c1 = tint(tone, ao * kS * (0.94 + 0.12 * rl()), hT);
        leafS(b, base, dir, pn, L * sc, W * sc, mul(c1, 0.84), c1, nl, 0.22 + 0.2 * rl(), shaped);
      }
      if (sp.fruit && lod < 2 && rl() < 0.4) {
        const fc = add(tip, [0, -0.035 * s, 0]), fk = lt > 0.5 ? 1 : 0.7;
        ell(b, fc, [0.03 * s, 0.027 * s, 0.03 * s], 6, 4, (pp, nn) => mul(sp.fruit, fk * (0.75 + 0.35 * Math.max(0, nn[1]))), rl, 0.05);
      }
    }
    return { H, cr, N, M };
  };
  const hsh = (seed, k = 1) => (Math.imul((seed >>> 0) + k, 2654435761) >>> 0) / 4294967296;
  const origTree = VEG.tree;
  VEG.tree = (b, x, y, z, s, kind, seed, lod) => {
    if (kind === 0 || kind === 1 || kind === 3 || kind === 4 || kind === 6) return origTree(b, x, y, z, s, kind, seed, lod);
    const h = hsh(seed), style = ["A", "B", "C"][Math.floor(hsh(seed, 7) * 3)];
    const sp = kind === 7 ? "apple" : kind === 5 ? h < 0.5 ? "maple" : "linden" : h < 0.2 ? "birch" : h < 0.45 ? "beech" : h < 0.7 ? "linden" : h < 0.85 ? "oak" : "maple";
    return geo.tree2(b, x, y, z, s, sp, seed, lod, style);
  };
  const toKit = (b) => ({ p: b.pos, n: b.nor, c: b.col, i: b.idx, u: new Array(b.pos.length / 3 * 2).fill(0) });
  return { newBuf, toKit, thistleB: geo.thistleB, geo, _h: { VEG, add, sub, mul, norm, cross, dot, len, lerp, lerp3, clamp, sm, TAU, UP, SUN, VIEW, path, along, tube, lathe, randUnit, tint, perp, vtx, stitch, rng } };
})();
