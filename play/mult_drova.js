"use strict";
(function() {
  const MP = window.MPMult;
  if (!MP) return;
  MP.ustanovki.push(({ B, scene, gfx, api, est, ctx, snyat }) => {
    const steny = [2, 4, 7].map((i) => ({ i, m: scene.getMeshByName("chalet-kit-wall-" + i), k: scene.getMeshByName("chalet-kit-wall-stones-" + i), b: scene.getMeshByName("crate-" + i) })).filter((w) => w.m && w.b);
    const src = Array.from({ length: 8 }, (_, i) => scene.getMeshByName("kit-debris-log-src-" + i));
    if (!est("drova") || !steny.length || src.some((s) => !s)) return;
    let seed = 5519;
    const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, R2 = (a, b) => a + (b - a) * R(), TAU = 6.283185, cl = (v) => v < 0 ? 0 : v > 1 ? 1 : v, sm = (a, b, x) => {
      x = cl((x - a) / (b - a));
      return x * x * (3 - 2 * x);
    };
    const srTs = (c, a, n) => {
      let r = 0, b = 0;
      for (let i = a; i < a + n; i++) {
        r += c[i * 4];
        b += c[i * 4 + 2];
      }
      return r / b > 1.6 ? "B" : "D";
    };
    const vidy = src.map((s) => srTs(s.getVerticesData("color"), 29 * 18, 29 * 8));
    const N = 1024, NH = 1536, T = new Uint8Array(N * NH * 4), H = new Float32Array(N * NH), LAT = new Float32Array(4096);
    for (let i = 0; i < 4096; i++) LAT[i] = R();
    const sh = (x, y) => {
      const i = Math.floor(x), j = Math.floor(y);
      let u = x - i, v = y - j;
      u = u * u * (3 - 2 * u);
      v = v * v * (3 - 2 * v);
      const q = (a2, b2) => LAT[(a2 & 63) + (b2 & 63) * 64], a = q(i, j), b = q(i + 1, j), c = q(i, j + 1), d = q(i + 1, j + 1);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    };
    const put = (x, y, r, g, b, h) => {
      const k = y * N + x;
      T[k * 4] = cl(r) * 255;
      T[k * 4 + 1] = cl(g) * 255;
      T[k * 4 + 2] = cl(b) * 255;
      T[k * 4 + 3] = 255;
      H[k] = h;
    };
    {
      const cher = [];
      for (let i = 0; i < 210; i++) cher.push([R() * N, R() * 320, R2(6, 34) * (R() < 0.2 ? 1.8 : 1), R2(1.2, 3.2), R2(0.45, 0.95)]);
      const glaz = [];
      for (let i = 0; i < 9; i++) glaz.push([R() * N, R2(20, 300), R2(16, 34), R2(16, 36)]);
      const polosy = Array.from({ length: 64 }, () => []);
      for (const c of cher) for (let k = Math.max(0, Math.floor((c[0] - 5) / 16)); k <= Math.min(63, Math.floor((c[0] + 5) / 16)); k++) polosy[k].push(c);
      for (let y = 0; y < 320; y++) for (let x = 0; x < N; x++) {
        const n = sh(x / 90, y / 46), m = sh(x / 9 + 9, y / 34), f = sh(x / 3, y / 11 + 4), z = sh(x / 26 + 30, y / 90);
        let t = 0, h = 0.55 + 0.12 * n + 0.06 * f;
        let r = 0.8 + 0.12 * n - 0.1 * m * m, g = 0.76 + 0.12 * n - 0.11 * m * m, b = 0.68 + 0.12 * n - 0.12 * m * m;
        const ros = sm(0.66, 0.82, z);
        r += 0.02 * ros;
        g -= 0.1 * ros;
        b -= 0.16 * ros;
        h -= 0.1 * ros;
        for (const c of polosy[x >> 4]) {
          const dx = (x - c[0]) / c[3], dy = (y - c[1]) / c[2];
          if (dx * dx < 1 && dy * dy < 1) t = Math.max(t, (1 - dx * dx) * (1 - dy * dy * dy * dy) * c[4]);
        }
        for (const c of glaz) {
          const dx = (x - c[0]) / c[2], dy = (y - c[1]) / c[3], d = Math.hypot(dx, dy) + (f - 0.5) * 0.5 + (m - 0.5) * 0.4;
          if (d < 1) t = Math.max(t, sm(1, 0.72, d));
          else if (Math.abs(dx) < 1.9 && Math.abs(Math.abs(dx) * 0.55 - (dy - 0.55)) < 0.16) t = Math.max(t, 0.75 * sm(1.9, 0.6, Math.abs(dx)));
        }
        const k = t * (0.82 + 0.3 * f);
        put(x, y, r + (0.13 - r) * k, g + (0.11 - g) * k, b + (0.1 - b) * k, h - 0.3 * k);
      }
    }
    {
      const PX = 60, PY = 30, cx = Math.ceil(N / PX), cy = Math.ceil(320 / PY), P = Array.from({ length: (cx + 2) * (cy + 2) }, () => [R(), R(), R()]);
      for (let y = 0; y < 320; y++) for (let x = 0; x < N; x++) {
        const wx = x + (sh(x / 22, y / 18) - 0.5) * 34, wy = y + (sh(x / 30 + 11, y / 20) - 0.5) * 22, i0 = Math.floor(wx / PX), j0 = Math.floor(wy / PY);
        let d1 = 9, d2 = 9, q = P[0];
        for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) {
          const c = P[(i + cx + 2) % (cx + 2) + (j + cy + 2) % (cy + 2) * (cx + 2)], d = Math.hypot(i + c[0] - wx / PX, j + c[1] - wy / PY);
          if (d < d1) {
            d2 = d1;
            d1 = d;
            q = c;
          } else if (d < d2) d2 = d;
        }
        const shch = sm(0.02, 0.24, d2 - d1), f = sh(x / 5, y / 2.4), n = sh(x / 40, y / 24 + 50), sl = sm(0.55, 0.75, sh(x / 15 + 5, y / 9)), t = 0.72 + 0.34 * q[2] + 0.22 * (f - 0.5);
        const r = (0.47 + 0.12 * n + 0.05 * sl) * t, g = (0.315 + 0.05 * n + 0.05 * sl) * t, b = (0.215 + 0.02 * n + 0.06 * sl) * t;
        put(x, y + 320, 0.13 + (r - 0.13) * shch, 0.085 + (g - 0.085) * shch, 0.06 + (b - 0.06) * shch, 0.25 + 0.5 * shch + 0.1 * f + 0.08 * q[2]);
      }
    }
    const SREZ = [
      [0.16, -0.1, 9, 0.75, 0.34, 0.45, 0.05, 0.3, 0.35, [[0.7, 1, 0.075]], 0],
      [-0.05, 0.04, 17, 0.6, 0.5, 0.9, 0, 1.4, 0.2, [[2.1, 0.5, 0.05], [3.6, 0.65, 0.06], [5.2, 0.45, 0.05], [0.4, 0.7, 0.05]], 0],
      [-0.2, -0.13, 12, 0.9, 0.24, 0.25, 0.6, 2.2, 0.45, [[1.2, 0.95, 0.05], [4.2, 0.8, 0.06]], 0.5],
      [0.06, 0.18, 7, 0.55, 0.62, 0.55, 0.1, 0.9, 0.15, [[5.6, 0.6, 0.05]], 0],
      [0.02, -0.03, 21, 0.7, 0.4, 0.7, 0.28, 2.8, 0.3, [[0.2, 0.9, 0.04], [1.9, 0.55, 0.05], [3, 0.98, 0.07]], 0.25],
      [-0.12, 0.1, 10, 1, 0.3, 1, 0, 0.1, 0.25, [[4.7, 0.4, 0.05]], 0],
      [0.22, 0.05, 14, 0.8, 0.45, 0.35, 0.45, 1.9, 0.5, [[2.6, 1, 0.09], [5.9, 0.5, 0.04]], 0.7],
      [-0.03, -0.2, 8, 0.65, 0.55, 0.8, 0.15, 1.1, 0.1, [[0.9, 0.45, 0.05], [3.4, 0.75, 0.05]], 0]
    ];
    SREZ.forEach(([sx, sy, kolc, kont, sr, ss, ser0, pu, ps, tr, sin], q) => {
      const D = vidy[q] === "D", X0 = (q & 3) * 256, Y0 = 640 + (q >> 2) * 256, z = q * 7.3, A = D ? [0.88, 0.74, 0.53] : [0.84, 0.63, 0.39], C = D ? [0.66, 0.48, 0.29] : [0.54, 0.31, 0.15], S = D ? [0.56, 0.37, 0.22] : [0.6, 0.29, 0.14], cu = Math.cos(pu), su = Math.sin(pu);
      const shir = Array.from({ length: 40 }, () => R2(0.55, 1.5)), kr = [0];
      for (const v of shir) kr.push(kr[kr.length - 1] + v);
      const vs = kolc * 1.02;
      for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
        const dx = (x - 127.5) / 114, dy = (y - 127.5) / 114, ro = Math.hypot(dx, dy), an0 = Math.atan2(dy, dx), m = 1 - Math.min(ro, 1), ex = dx - sx * m, ey = dy - sy * m, an = Math.atan2(ey, ex), e = Math.hypot(ex, ey) * (1 + (0.035 * Math.sin(an * 2 + z) + 0.03 * Math.sin(an * 5 + z * 2) + 0.12 * (sh(ex * 2.4 + 20 + z, ey * 2.4 + 20) - 0.5)) * cl(m * 3 + 0.15));
        const k = e * vs + 0.5 * (sh(ex * 7 + z, ey * 7 + 9) - 0.5);
        let g = 0;
        while (g < 39 && kr[g + 1] <= k) g++;
        const kf = cl((k - kr[g]) / (kr[g + 1] - kr[g])), kol2 = Math.pow(kf, 2.2) * (0.65 + 0.35 * shir[g * 7 % 40]) * kont;
        const pila = sh((dx * cu + dy * su) * 34 + 40 + z, (dy * cu - dx * su) * 1.6 + 20), f = sh(an * 20 + 60, e * 5 + z), srd = ss * (1 - sm(sr * 0.72, sr * 1.08, e + 0.1 * (sh(an * 2 + 9 + z, 3) - 0.5)));
        let c = [0, 1, 2].map((i) => {
          const a = A[i] + (C[i] - A[i]) * kol2 * 0.8;
          return a + (S[i] * (1 - 0.22 * kol2) - a) * srd * 0.62;
        }), h = 0.6 - 0.1 * kol2 + 0.16 * ps * pila, t = 0;
        for (const w of tr) {
          let d = Math.abs(an + 0.1 * (sh(e * 9 + z, w[0]) - 0.5) - w[0]) % TAU;
          d = Math.min(d, TAU - d);
          const sh1 = w[2] * (w[1] > 0.9 ? 0.4 + e : 1.1 - e);
          if (e < w[1] && d < sh1) t = Math.max(t, (1 - d / sh1) * sm(w[1], w[1] - 0.18, e) * 1.25);
        }
        if (e < 0.03) t = Math.max(t, 0.75);
        const pyat = sin * sm(0.5, 0.72, sh(dx * 2.1 + 30 + z, dy * 2.1 + 11)) * sm(0.2, 0.5, e), L = (c[0] + c[1] + c[2]) / 3, sv = ser0 * (0.7 + 0.5 * sh(dx * 4 + z, dy * 4 + 40));
        c = c.map((v, i) => {
          v += (L * [0.93, 0.92, 0.9][i] - v) * cl(sv);
          return v * (1 - pyat * [0.42, 0.36, 0.26][i]);
        });
        const vl = (0.9 + 0.13 * f + 0.34 * ps * (pila - 0.5) - 0.08 * sm(0.6, 1, ro)) * (1 - 0.8 * cl(t));
        c = c.map((v) => v * vl);
        const tk = (D ? 0.055 : 0.105) * (0.6 + 0.8 * sh(an0 * 3 + 20 + z, 7)), kb = sm(1 - tk - 0.02, 1 - tk + 0.012, ro), kn = 0.8 + 0.5 * (sh(an0 * 26 + 80, ro * 30) - 0.5), kc = D ? ro > 1 - tk * 0.35 ? [0.74, 0.7, 0.62] : [0.36, 0.2, 0.11] : [0.3, 0.175, 0.105];
        put(X0 + x, Y0 + y, ...c.map((v, i) => v + (kc[i] * kn - v) * kb), h - 0.5 * cl(t) - 0.12 * kb);
      }
    });
    for (const [Y0, A, S, z] of [[1152, [0.85, 0.7, 0.49], [0.62, 0.43, 0.26], 0], [1344, [0.8, 0.56, 0.33], [0.55, 0.29, 0.14], 31]]) for (let y = 0; y < 192; y++) for (let x = 0; x < 768; x++) {
      const w = y + 9 * (sh(x / 110 + z, y / 60) - 0.5) + 3 * (sh(x / 28 + z, y / 30 + 7) - 0.5), f = sh(x / 60 + z, w / 1.7), g = sh(x / 170 + 5 + z, w / 7), b = sh(x / 34 + z, w / 3.2 + 30), srd = sm(0.45, 0.75, sh(x / 260 + z, w / 40 + 12)), zan = sm(0.74, 0.84, b), pr = sm(0.1, 0.02, Math.abs(g - 0.5));
      const t = 0.8 + 0.26 * f + 0.2 * (g - 0.5) + 0.14 * zan - 0.3 * pr;
      put(x, Y0 + y, ...[0, 1, 2].map((i) => (A[i] + (S[i] - A[i]) * srd * 0.7) * t), 0.45 + 0.28 * f + 0.3 * g + 0.3 * zan - 0.35 * pr);
    }
    for (let y = 1152; y < NH; y++) for (let x = 768; x < N; x++) {
      const v = y - 1152, n = sh(x / 26, v / 160 + 5), f = sh(x / 2.6, v / 60), tr = sm(0.13, 0.02, Math.abs(sh(x / 12 + 3, v / 130) - 0.5));
      if (v < 320) {
        const t = 0.8 + 0.3 * f + 0.22 * (n - 0.5) - 0.42 * tr;
        put(x, y, 0.47 * t, 0.355 * t, 0.255 * t, 0.6 + 0.2 * f - 0.4 * tr);
      } else {
        const s = Math.abs((x + v * 0.9) / 16 % 1 - 0.5) * 2, t = 0.55 + 0.45 * (1 - s * s) + 0.15 * (f - 0.5);
        put(x, y, 0.74 * t, 0.6 * t, 0.39 * t, 1 - s * s);
      }
    }
    const Nn = new Uint8Array(N * NH * 4);
    for (let y = 0; y < NH; y++) for (let x = 0; x < N; x++) {
      const k = y * N + x, a = H[y * N + (x ? x - 1 : x)] - H[y * N + (x < N - 1 ? x + 1 : x)], b = H[(y ? y - 1 : y) * N + x] - H[(y < NH - 1 ? y + 1 : y) * N + x], gx = a * 2.6, gy = b * 2.6, l = Math.hypot(gx, gy, 1);
      Nn[k * 4] = (gx / l * 0.5 + 0.5) * 255;
      Nn[k * 4 + 1] = (gy / l * 0.5 + 0.5) * 255;
      Nn[k * 4 + 2] = (1 / l * 0.5 + 0.5) * 255;
      Nn[k * 4 + 3] = 255;
    }
    const tex = (d, im) => {
      const t = B.RawTexture.CreateRGBATexture(d, N, NH, scene, true, false, B.Texture.TRILINEAR_SAMPLINGMODE);
      t.name = im;
      t.wrapU = t.wrapV = B.Texture.CLAMP_ADDRESSMODE;
      t.anisotropicFilteringLevel = 8;
      return t;
    };
    const mt = new B.StandardMaterial("mult-drova", scene);
    mt.specularColor = new B.Color3(0, 0, 0);
    mt.diffuseTexture = tex(T, "mult-drova-c");
    mt.bumpTexture = tex(Nn, "mult-drova-n");
    mt.backFaceCulling = false;
    const buf = () => ({ p: [], u: [], c: [], i: [], n: null }), v3 = B.Vector3;
    const gotov = (b) => {
      b.n = [];
      B.VertexData.ComputeNormals(b.p, b.i, b.n);
      return b;
    };
    const FORMA = [
      ["krug", 0.14, 0, 0, 0.1, 0.03, 0.1, 0.06, 1, 0],
      ["klin", 0.285, 0.62, 1.75, 0.05, 0.01, -0.08, 0.05, 1.04, 0.05],
      ["skol", 0.158, 0.42, 2.5, -0.09, 0.022, 0.05, -0.09, 0.9, 0.35],
      ["krug", 0.128, 0, 0, -0.13, -0.034, -0.06, -0.05, 1.05, 0],
      ["klin", 0.27, 0.68, -1.3, -0.04, -0.012, 0.09, 0.08, 0.94, 0.2],
      ["krug", 0.146, 0, 0, 0.07, 0.024, 0.04, -0.1, 0.97, 0.1],
      ["skol", 0.16, 0.34, -0.5, 0.08, -0.026, -0.09, 0.04, 0.92, 0.3],
      ["klin", 0.28, 0.6, 3.6, 0.04, 0.012, 0.03, -0.07, 1.02, 0.1]
    ];
    const brevno = (vid, s0) => {
      seed = 7001 + s0 * 977;
      const b = buf(), D = vid === "D", [tip, R0, par, pov, suz, izg, tx, ty, ton, ser] = FORMA[s0], f = [0, 1, 2, 3].map(() => R() * TAU), y0 = D ? 8 : 328, fl = R() < 0.5, u0 = R() * 0.25, ud = R() * TAU, dl = R2(0.94, 1.03), zz = [-0.5, -0.488, -0.42, -0.33, -0.22, -0.11, 0, 0.11, 0.22, 0.33, 0.42, 0.488, 0.5];
      const cv = [1, 0.985, 0.96].map((v, i) => ton * (v + ([0.8, 0.82, 0.84][i] - v) * ser)), a0 = tip === "klin" ? -par : tip === "skol" ? Math.acos(par) : 0, a1 = tip === "klin" ? par : TAU - a0;
      const such = Array.from({ length: 1 + (R() < 0.7) }, () => [R2(-0.34, 0.34), a0 + (a1 - a0) * R2(0.15, 0.85), R2(0.019, 0.031)]), kk = 0.137 / R0;
      const rad = (z, a) => {
        let k = 1 + 0.055 * Math.sin(a * 2 + f[0] + z * 1.2) + 0.03 * Math.sin(a * 3 + f[1] - z * 2) + 0.022 * Math.sin(a * 5 + f[2] + z * 7) + 0.03 * Math.sin(z * 8 + f[3] + a) + suz * z * 2;
        for (const q of such) {
          let d = Math.abs(a - q[1]) % TAU;
          d = Math.min(d, TAU - d);
          k += 0.14 * kk * Math.exp(-((z - q[0]) ** 2) / 4e-3 - d * d / (0.1 * kk));
        }
        return R0 * k * (Math.abs(z) > 0.499 ? 1 - 0.035 * kk : 1);
      };
      const cs = Math.cos(pov), sn = Math.sin(pov), sx = tip === "klin" ? -R0 * 0.6 : tip === "skol" ? R0 * (1 - par) * 0.42 : 0, bx = Math.cos(f[0]) * izg, by = Math.sin(f[0]) * izg;
      const mesto = (z, ro, a) => {
        const r = rad(z, a) * ro, x = r * Math.cos(a) + sx, y = r * Math.sin(a), g = 1 - 4 * z * z, X = x * cs - y * sn, Y = x * sn + y * cs, w = Math.pow(Math.abs(z) * 2, 6);
        return [X + bx * g, Y + by * g, z * dl + w * (X * tx + Y * ty) * (z < 0 ? 1 : -1)];
      };
      const kach = (z) => 0.035 * Math.sin(z * 6 + f[1]) + 0.02 * Math.sin(z * 15 + f[2]);
      const LUCH = 0.07, pol = tip === "krug" ? [["kora", 26, (t) => [1, t * TAU]]] : tip === "klin" ? [["kora", 14, (t, z) => [1, a0 + (a1 - a0) * t + kach(z)]], ["skol", 5, (t, z) => [1 + (LUCH - 1) * t, a1 + kach(z) + 0.05 * Math.sin(t * 3.14) * Math.sin(z * 9 + f[0])]], ["skol", 5, (t, z) => [LUCH + (1 - LUCH) * t, a0 + kach(z) + 0.05 * Math.sin(t * 3.14) * Math.sin(z * 8 + f[3])]]] : [["kora", 21, (t, z) => [1, a0 + kach(z) + (a1 - a0) * t]], ["skol", 6, (t, z) => {
        const p = a1 + kach(z), q = a0 + kach(z), x = Math.cos(p) + (Math.cos(q) - Math.cos(p)) * t, y = Math.sin(p) + (Math.sin(q) - Math.sin(p)) * t, v = 1 - 0.1 * Math.sin(t * 3.14) * Math.sin(z * 7 + t * 4 + f[0]);
        return [Math.hypot(x * v, y), Math.atan2(y, x * v)];
      }]];
      const X0 = (s0 & 3) * 256 + 128, Y0 = 640 + (s0 >> 2) * 256 + 128, naruzhu = [];
      let vf = 0;
      for (const [t0, sh0, fn] of pol) {
        const o2 = b.p.length / 3, W = sh0 + 1;
        for (const z of zz) {
          const os = tip === "klin" ? mesto(z, 0.62, kach(z)) : tip === "skol" ? mesto(z, 0.35, Math.PI) : mesto(z, 0, 0);
          for (let k = 0; k <= sh0; k++) {
            const [ro, a] = fn(k / sh0, z), q = mesto(z, ro, a), t = u0 + (z + 0.5) * 0.74;
            b.p.push(...q);
            naruzhu.push([q[0] - os[0], q[1] - os[1], 0]);
            if (t0 === "kora") b.u.push(fl ? 1 - t : t, (y0 + 304 * k / sh0 * Math.min(1, (a1 - a0) / TAU * R0 / 0.137)) / NH);
            else b.u.push(0.01 + (fl ? 0.72 - (z + 0.5) * 0.7 : (z + 0.5) * 0.7), ((D ? 1158 : 1350) + 20 * vf + 150 * k / sh0) / NH);
            b.c.push(...t0 === "kora" ? cv : cv.map((v) => v * 1.02), 1);
          }
        }
        for (let j = 0; j < zz.length - 1; j++) for (let k = 0; k < sh0; k++) {
          const q = o2 + j * W + k;
          b.i.push(q, q + W, q + 1, q + 1, q + W, q + W + 1);
        }
        if (t0 !== "kora") vf++;
        if (tip === "krug") b.shov = [o2, W, zz.length];
      }
      b.bok = b.p.length / 3;
      for (const s of [-1, 1]) {
        const K = [];
        for (const [, sh0, fn] of pol) for (let k = 0; k < sh0; k++) K.push(fn(k / sh0, s * 0.5));
        const M = K.length, P = K.map(([ro, a]) => mesto(s * 0.5, ro, a)), U = K.map(([ro, a]) => [ro * Math.cos(a + ud), ro * Math.sin(a + ud)]), sr = (A) => A[0].map((_, i) => A.reduce((v, q) => v + q[i], 0) / M), pc = tip === "krug" ? mesto(s * 0.5, 0, 0) : sr(P), uc = tip === "krug" ? [0, 0] : sr(U), c0 = b.p.length / 3;
        const dob = (p, u, z) => {
          b.p.push(p[0], p[1], p[2] + s * z);
          naruzhu.push([0, 0, s]);
          b.u.push((X0 + u[0] * 113) / N, (Y0 + u[1] * 113) / NH);
          b.c.push(...cv, 1);
        };
        dob(pc, uc, 3e-3);
        for (const t of [0.6, 1]) for (let k = 0; k <= M; k++) {
          const p = P[k % M], u = U[k % M];
          dob(p.map((v, i) => pc[i] + (v - pc[i]) * t), u.map((v, i) => uc[i] + (v - uc[i]) * t), t < 1 ? 3e-3 : 0);
        }
        for (let k = 0; k < M; k++) {
          const q = c0 + 1 + k, w = q + M + 1;
          for (const t of [[c0, q, q + 1], [q, w, q + 1], [q + 1, w, w + 1]]) s > 0 ? b.i.push(t[0], t[1], t[2]) : b.i.push(t[0], t[2], t[1]);
        }
      }
      b.torc = b.p.length / 3;
      for (const [z, a, r0] of such) {
        const p0 = mesto(z, 1, a), os = mesto(z, 0, 0), d = [p0[0] - os[0], p0[1] - os[1], R2(-0.4, 0.4) * R0], l = Math.hypot(...d), Q = d.map((v) => v / l), l2 = Math.hypot(Q[0], Q[1]), S = [-Q[1] / l2, Q[0] / l2, 0], W = [Q[1] * S[2] - Q[2] * S[1], Q[2] * S[0] - Q[0] * S[2], Q[0] * S[1] - Q[1] * S[0]], c0 = b.p.length / 3, vy = R2(0.022, 0.045);
        const t3 = (h, x, y) => {
          b.p.push(...[0, 1, 2].map((m) => p0[m] + Q[m] * h + S[m] * x + W[m] * y));
          naruzhu.push([Q[0] * 0.3 + S[0] * x / r0 + W[0] * y / r0, Q[1] * 0.3 + S[1] * x / r0 + W[1] * y / r0, Q[2] * 0.3 + S[2] * x / r0 + W[2] * y / r0]);
        };
        [[-0.022, 1.5], [vy * 0.5, 1.02], [vy, 0.92]].forEach(([h, k], j) => {
          for (let i = 0; i <= 9; i++) {
            const an = i % 9 / 9 * TAU;
            t3(h, Math.cos(an) * r0 * k, Math.sin(an) * r0 * k);
            b.u.push(0.3 + j * 0.02, (y0 + 20 + i * 8) / NH);
            b.c.push(...cv.map((v) => v * 0.8), 1);
          }
        });
        for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) {
          const g = c0 + j * 10 + i;
          b.i.push(g, g + 1, g + 10, g + 1, g + 11, g + 10);
        }
        const e = b.p.length / 3;
        for (let i = 0; i <= 9; i++) {
          const an = i % 9 / 9 * TAU, k = i === 9 ? 0 : 0.92;
          t3(vy, Math.cos(an) * r0 * k, Math.sin(an) * r0 * k);
          naruzhu[naruzhu.length - 1] = Q.slice();
          b.u.push((X0 + Math.cos(an) * 45 * k) / N, (Y0 + Math.sin(an) * 45 * k) / NH);
          b.c.push(...cv, 1);
        }
        for (let i = 0; i < 9; i++) b.i.push(e + i, e + (i + 1) % 9, e + 9);
      }
      gotov(b);
      if (b.shov) {
        const [o2, W, n] = b.shov;
        for (let j = 0; j < n; j++) {
          const a = o2 + j * W, w = a + W - 1;
          for (let m = 0; m < 3; m++) b.n[a * 3 + m] = b.n[w * 3 + m] = b.n[a * 3 + m] + b.n[w * 3 + m];
          for (const q of [a, w]) {
            const l = Math.hypot(b.n[q * 3], b.n[q * 3 + 1], b.n[q * 3 + 2]) || 1;
            for (let m = 0; m < 3; m++) b.n[q * 3 + m] /= l;
          }
        }
      }
      naruzhu.forEach((d, q) => {
        if (b.n[q * 3] * d[0] + b.n[q * 3 + 1] * d[1] + b.n[q * 3 + 2] * d[2] < 0) for (let m = 0; m < 3; m++) b.n[q * 3 + m] = -b.n[q * 3 + m];
      });
      return b;
    };
    const bylo = [], zamen = (m, b) => {
      const vd = new B.VertexData();
      vd.positions = b.p;
      vd.normals = b.n;
      vd.colors = b.c;
      vd.uvs = b.u;
      vd.indices = b.i;
      const sg = m.geometry;
      bylo.push([m, { positions: m.getVerticesData("position"), normals: m.getVerticesData("normal"), colors: m.getVerticesData("color"), uvs: m.getVerticesData("uv"), indices: m.getIndices() }, m.material]);
      new B.Geometry("mult-drova-" + m.name, scene, vd).applyToMesh(m);
      m.releaseSubMeshes();
      new B.SubMesh(0, 0, m.getTotalVertices(), 0, m.getTotalIndices(), m);
      m.material = mt;
      if (sg && sg !== m.geometry) sg.dispose();
      m.refreshBoundingInfo();
    };
    const RYAD = 29 * 13, G = vidy.map((v, i) => brevno(v, i));
    for (const w of steny) {
      const p = w.m.getVerticesData("position"), c = w.m.getVerticesData("color"), tochka = (q) => {
        for (let k = 1; k < 29; k++) if (Math.abs(p[q * 3] - p[(q + k) * 3]) + Math.abs(p[q * 3 + 1] - p[(q + k) * 3 + 1]) > 1e-5) return false;
        return true;
      };
      const sp = [];
      for (let q = 0; sp.length < 8 && q + 58 < p.length / 3; ) {
        if (!tochka(q)) break;
        let e = q + 29;
        while (!tochka(e)) e += 29;
        const kol2 = (e - q) / 29 + 1, s = q + Math.floor(kol2 / 2) * 29;
        let rr = 0;
        const cx = (p[q * 3] + p[e * 3]) / 2, cy = (p[q * 3 + 1] + p[e * 3 + 1]) / 2, cz = (p[q * 3 + 2] + p[e * 3 + 2]) / 2;
        let my = 0, mx = 0;
        for (let k = 0; k < 28; k++) {
          mx += p[(s + k) * 3] / 28;
          my += p[(s + k) * 3 + 1] / 28;
        }
        for (let k = 0; k < 28; k++) rr += Math.hypot(p[(s + k) * 3] - mx, p[(s + k) * 3 + 1] - my) / 28;
        sp.push({ x: cx, y: cy, z: cz, h: Math.abs(p[e * 3 + 2] - p[q * 3 + 2]) / 2, rr: Math.min(rr, 0.15), v: srTs(c, q + 29 * 18, 29 * 8) });
        q = e + 29;
      }
      if (sp.length !== 8) {
        console.warn("mult drova: \u0440\u0430\u0441\u043A\u043B\u0430\u0434\u043A\u0430 \u043D\u0435 \u043F\u0440\u043E\u0447\u0438\u0442\u0430\u043B\u0430\u0441\u044C", w.i, sp.length);
        return;
      }
      const zan = /* @__PURE__ */ new Set(), b = buf();
      b.n = [];
      vidy.forEach((v, i) => {
        let k = sp.findIndex((s2, q) => !zan.has(q) && s2.v === v);
        if (k < 0) k = sp.findIndex((s2, q) => !zan.has(q));
        zan.add(k);
        const s = sp[k], g = G[i], o2 = b.p.length / 3, kr = s.rr / 0.137, kh = s.h / 0.5;
        for (let q = 0; q < g.p.length; q += 3) {
          const x = g.p[q] * kr + s.x, y = g.p[q + 1] * kr + s.y, z = g.p[q + 2] * kh + s.z;
          b.p.push(x, y, z);
          let nx = g.n[q] / kr, ny = g.n[q + 1] / kr, nz = g.n[q + 2] / kh;
          const l = Math.hypot(nx, ny, nz) || 1;
          b.n.push(nx / l, ny / l, nz / l);
          let ao = 1;
          if (q / 3 < g.bok || q / 3 >= g.torc) sp.forEach((t, e) => {
            if (e !== k) ao *= 0.45 + 0.55 * sm(t.rr, t.rr + 0.1, Math.hypot(x - t.x, y - t.y));
          });
          ao *= 0.6 + 0.4 * sm(-0.53, -0.36, y);
          for (let m = 0; m < 3; m++) b.c.push(g.c[q / 3 * 4 + m] * ao);
          b.c.push(1);
        }
        for (const u of g.u) b.u.push(u);
        for (const e of g.i) b.i.push(e + o2);
      });
      zamen(w.m, b);
    }
    src.forEach((s, i) => zamen(s, G[i]));
    const kol = buf();
    {
      const S = 12, zz = [[-0.12, 0.058], [0.05, 0.057], [0.5, 0.054], [0.93, 0.051], [1.1, 0.049], [1.135, 0.04], [1.15, 1e-3]];
      zz.forEach(([y, r]) => {
        for (let k = 0; k <= S; k++) {
          const a = k % S / S * TAU, q = r * (1 + 0.05 * Math.sin(a * 3 + y * 4));
          kol.p.push(Math.cos(a) * q, y, Math.sin(a) * q);
          kol.u.push((778 + k / S * 236) / N, (1160 + cl(y / 1.2) * 300) / NH);
          const c = 0.55 + 0.45 * sm(-0.02, 0.22, y);
          kol.c.push(c, c, c, 1);
        }
      });
      for (let j = 0; j < zz.length - 1; j++) for (let k = 0; k < S; k++) {
        const q = j * (S + 1) + k;
        kol.i.push(q, q + S + 1, q + 1, q + 1, q + S + 1, q + S + 2);
      }
      for (let v = 0; v < 4; v++) {
        const o2 = kol.p.length / 3, y0 = 0.86 + v * 0.026, A = 16, C = 6;
        for (let i = 0; i <= A; i++) for (let j = 0; j <= C; j++) {
          const a = i / A * TAU, t = j / C * TAU, r = 0.056 + Math.cos(t) * 0.014;
          kol.p.push(Math.cos(a) * r, y0 + a / TAU * 0.026 + Math.sin(t) * 0.014, Math.sin(a) * r);
          kol.u.push((780 + i / A * 230) / N, (1478 + j / C * 48) / NH);
          kol.c.push(1, 1, 1, 1);
        }
        for (let i = 0; i < A; i++) for (let j = 0; j < C; j++) {
          const q = o2 + i * (C + 1) + j;
          kol.i.push(q, q + 1, q + C + 1, q + 1, q + C + 2, q + C + 1);
        }
      }
      gotov(kol);
      let z = 0;
      for (let q = 0; q < 65; q++) z += kol.n[q * 3] * kol.p[q * 3] + kol.n[q * 3 + 2] * kol.p[q * 3 + 2];
      if (z < 0) for (let q = 0; q < zz.length * 39; q++) kol.n[q] = -kol.n[q];
    }
    const gh = ctx.groundHeight, vdk = new B.VertexData();
    vdk.positions = kol.p;
    vdk.normals = kol.n;
    vdk.colors = kol.c;
    vdk.uvs = kol.u;
    vdk.indices = kol.i;
    const gk = new B.Geometry("mult-kol", scene, vdk);
    const set = [], letyat = Array.from({ length: 8 }, (_, i) => scene.getMeshByName("kit-debris-log-" + i)).filter(Boolean);
    for (const w of steny) {
      const X = w.b.position.x;
      w.x = X;
      w.kol = [];
      w.byl = true;
      w.t = 9;
      w.nap = 1;
      if (w.k) {
        w.kp = w.k.parent;
        w.k.setParent(null);
        w.k.freezeWorldMatrix();
      }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const m = new B.Mesh("mult-kol-" + w.i + (sx > 0 ? "p" : "z") + (sz > 0 ? "d" : "b"), scene);
        gk.applyToMesh(m);
        m.material = mt;
        m.isPickable = false;
        m.receiveShadows = false;
        const x = X + sx * 0.315;
        m.position.set(x, gh(x), sz * 0.7);
        m.rotation.set(sz * 0.03, sz * 1.3 + sx, -sx * 0.045);
        m.metadata = { decoration: true, noshadow: true };
        w.kol.push({ m, sx, sz, x, a: 0, v: 0, z0: -sx * 0.045 });
        set.push(m);
      }
    }
    MP.stat.drova = { sten: steny.length, vershin: G.reduce((s, g) => s + g.p.length / 3, 0) };
    try {
      mt.forceCompilation(steny[0].m);
      mt.forceCompilation(src[0], null, { useInstances: true });
    } catch (e) {
      console.warn("mult drova:", e.message);
    }
    let tik = 0, do1 = -1, prosh = performance.now();
    const hero = () => api.actor ? api.actor.position.x : 0;
    const o = scene.onBeforeRenderObservable.add(() => {
      const now = performance.now(), dt = Math.min(0.033, (now - prosh) / 1e3);
      prosh = now;
      if (api.paused) return;
      for (const w of steny) {
        const est1 = w.b.isEnabled(), hx = hero();
        if (w.byl && !est1) {
          w.nap = api.state && api.state.vx < 0 ? -1 : 1;
          do1 = now + 3200;
        }
        w.byl = est1;
        if (Math.abs(hx - w.x) > 40) {
          if (est1) {
            for (const k of w.kol) if (k.a || k.k) {
              k.a = k.v = k.k = 0;
              k.m.rotation.z = k.z0;
            }
          }
          continue;
        }
        const vstat = est1 && (w.m.isVisible || Math.abs(hx - w.x) < 8.8);
        for (const k of w.kol) {
          if (!est1 && k.sx === w.nap) {
            const pol = 1.5708 - Math.atan2(gh(k.x + w.nap * 1.1) - gh(k.x), 1.1) - 0.045;
            if (k.a < pol || k.v < 0) {
              k.v += (k.v ? 0 : 3.2) + 15 * Math.sin(Math.min(k.a + 0.25, 1.57)) * dt;
              k.a += k.v * dt;
              if (k.a >= pol) {
                k.a = pol;
                k.v = k.v > 1.2 ? -k.v * 0.22 : 0;
                if (!k.v) k.v = 0;
              }
              k.m.rotation.z = k.z0 - w.nap * k.a;
              k.s = w.nap;
            }
          } else if (!est1 && !k.sz0) {
            k.k = (k.k || 0) + dt;
            k.m.rotation.z = k.z0 - w.nap * 0.1 * Math.exp(-5 * k.k) * Math.sin(26 * k.k);
          } else if (vstat && (k.a > 0 || k.k)) {
            k.k = 0;
            k.v = 0;
            k.a = Math.max(0, k.a - 3.6 * dt);
            k.m.rotation.z = k.z0 - (k.s || 1) * k.a;
            do1 = Math.max(do1, now + 300);
          }
        }
      }
      if (now < do1) {
        if (!(tik++ & 1)) gfx.refreshShadows();
      } else if (do1 > 0) {
        do1 = -1;
        gfx.refreshShadows();
      }
    });
    let zhivo = true;
    const upd0 = gfx.updateSun;
    gfx.updateSun = (hx) => {
      const x0 = gfx.mapX;
      upd0(hx);
      if (!zhivo || gfx.mapX === x0) return;
      const l = gfx.shadows.getShadowMap().renderList;
      for (const m of set) if (Math.abs(m.position.x - gfx.mapX) < 24) l.push(m);
      for (const m of letyat) if (m.isEnabled()) l.push(m);
    };
    MP.drova = { steny, set, mt };
    snyat.push(() => {
      zhivo = false;
      scene.onBeforeRenderObservable.remove(o);
      if (gfx.updateSun !== upd0) gfx.updateSun = upd0;
      for (const m of set) m.dispose();
      for (const w of steny) if (w.k) {
        w.k.unfreezeWorldMatrix();
        w.k.setParent(w.kp);
      }
      for (const [m, s, mm] of bylo) {
        const g = m.geometry;
        new B.Geometry("drova-" + m.name, scene, Object.assign(new B.VertexData(), s)).applyToMesh(m);
        m.releaseSubMeshes();
        new B.SubMesh(0, 0, m.getTotalVertices(), 0, m.getTotalIndices(), m);
        m.material = mm;
        if (g !== m.geometry) g.dispose();
      }
      mt.diffuseTexture.dispose();
      mt.bumpTexture.dispose();
      mt.dispose();
    });
  });
})();
