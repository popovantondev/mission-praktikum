"use strict";
(function() {
  const MP = window.MPMult;
  if (!MP) return;
  MP.ustanovki.push(({ B, scene, est, snyat }) => {
    const TAU = 6.283185, cl = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
    const zabor = est("zabor") && scene.getMeshByName("chalet-kit-zusage-fence");
    if (zabor) {
      const V0 = B.VertexData.ExtractFromMesh(zabor), p0 = V0.positions, n0 = V0.normals, I0 = V0.indices, p = [], n = [], c = [], uv = [], I = [];
      let seed = 7717;
      const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, R2 = (a, b) => a + (b - a) * R();
      const obh = (P, N, a, b, d) => {
        const u = [0, 1, 2].map((k) => P[b * 3 + k] - P[a * 3 + k]), v2 = [0, 1, 2].map((k) => P[d * 3 + k] - P[a * 3 + k]);
        return (u[1] * v2[2] - u[2] * v2[1]) * N[a * 3] + (u[2] * v2[0] - u[0] * v2[2]) * N[a * 3 + 1] + (u[0] * v2[1] - u[1] * v2[0]) * N[a * 3 + 2];
      };
      let zn = 0;
      for (let t = 0; t < Math.min(900, I0.length); t += 3) zn += Math.sign(obh(p0, n0, I0[t], I0[t + 1], I0[t + 2]));
      const tri = (a, b, d) => {
        obh(p, n, a, b, d) * zn >= 0 ? I.push(a, b, d) : I.push(a, d, b);
      };
      const brus = (L, os, A, Bb, D, ra, rb, col, o = {}) => {
        const M = o.M || 14, K = 16, base = p.length / 3, ph = R() * 9, gr = Array.from({ length: K }, () => R2(0.94, 1.06)), u0 = R() * 3, v0 = R() * 3, tk = [];
        for (let j = 0; j <= M; j++) {
          const t = j / M, C = os(t), s2 = (1 - (o.suzh || 0) * t) * (1 + 0.035 * Math.sin(t * 9 + ph) + 0.02 * Math.sin(t * 23 + ph * 2)), ker = j === 0 || j === M ? 0.9 : 1, ks = j === M && o.kos ? o.kos : 0;
          tk[j] = [];
          for (let k = 0; k <= K; k++) {
            const a = k / K * TAU, ca = Math.cos(a), sa = Math.sin(a), q = 1 / Math.pow(Math.pow(Math.abs(ca), 3) + Math.pow(Math.abs(sa), 3), 1 / 3), r = q * s2 * ker * gr[k % K] * (1 + 0.03 * Math.sin(a * 3 + t * 6 + ph)), x = ca * r * ra, z = sa * r * rb, P = [0, 1, 2].map((e) => C[e] + A[e] * x + Bb[e] * z + D[e] * ks * x);
            tk[j][k] = P;
            p.push(...P);
            n.push(0, 0, 0);
            uv.push(t * L * 0.85 + u0, k / K * 0.55 + v0);
            const reb = 0.86 + 0.34 * cl((q - 1) / 0.25) * gr[k % K], f = reb * (0.93 + 0.09 * Math.sin(t * 13 + k * 1.9 + ph)), m = o.moh ? cl(1 - t * L / o.moh) * (0.7 + 0.3 * Math.sin(k * 2.1 + ph)) : 0;
            c.push(col[0] * f * (1 - m * 0.45), col[1] * f * (1 + m * 0.1), col[2] * f * (1 - m * 0.35), 1);
          }
        }
        const T = [];
        for (let j = 0; j < M; j++) for (let k = 0; k < K; k++) {
          const g = base + j * (K + 1) + k;
          T.push(g, g + 1, g + K + 1, g + 1, g + K + 2, g + K + 1);
        }
        const N = [];
        B.VertexData.ComputeNormals(p, T, N);
        let s = 0;
        {
          const j = M >> 1, C = os(j / M);
          for (let k = 0; k < K; k++) {
            const g = (base + j * (K + 1) + k) * 3;
            s += [0, 1, 2].reduce((w, e) => w + N[g + e] * (p[g + e] - C[e]), 0);
          }
        }
        s = s < 0 ? -1 : 1;
        for (let j = 0; j <= M; j++) {
          const a = (base + j * (K + 1)) * 3, b = a + K * 3, w = [0, 1, 2].map((e) => N[a + e] + N[b + e]), l = Math.hypot(...w) || 1;
          for (let e = 0; e < 3; e++) N[a + e] = N[b + e] = w[e] / l;
        }
        for (let i = base * 3; i < p.length; i++) n[i] = N[i] * s;
        for (let t = 0; t < T.length; t += 3) tri(T[t], T[t + 1], T[t + 2]);
        for (const [j, z] of [[0, -1], [M, 1]]) {
          const e = p.length / 3, C = os(j / M), nn = [0, 1, 2].map((i) => D[i] * z - (j ? A[i] * (o.kos || 0) : 0)), l = Math.hypot(...nn);
          for (const [r, f] of [[0, 1.3], [0.35, 1.75], [0.62, 1.45], [0.86, 1.85], [1, 1.05]]) for (let k = 0; k <= K; k++) {
            p.push(...[0, 1, 2].map((i) => C[i] + (tk[j][k][i] - C[i]) * r));
            n.push(...nn.map((v2) => v2 / l));
            uv.push(u0 + r * 0.05, v0 + k * 4e-3);
            c.push(col[0] * f * 1.12, col[1] * f * 1.08, col[2] * f, 1);
          }
          for (let q = 0; q < 4; q++) for (let k = 0; k < K; k++) {
            const g = e + q * (K + 1) + k;
            if (q) tri(g, g + 1, g + K + 1);
            tri(g + 1, g + K + 2, g + K + 1);
          }
        }
      };
      const gvozd = (x, y, z) => {
        const e = p.length / 3, r = 0.011;
        p.push(x, y, z - 6e-3);
        n.push(0, 0, -1);
        uv.push(0, 0);
        c.push(0.62, 0.62, 0.66, 1);
        for (let k = 0; k <= 8; k++) {
          const a = k / 8 * TAU;
          p.push(x + Math.cos(a) * r, y + Math.sin(a) * r, z);
          n.push(Math.cos(a) * 0.7, Math.sin(a) * 0.7, -0.71);
          uv.push(0, 0);
          c.push(0.28, 0.25, 0.24, 1);
        }
        for (let k = 1; k <= 8; k++) tri(e, e + k, e + k + 1);
      };
      const TON = [[0.47, 0.33, 0.21], [0.41, 0.3, 0.21], [0.52, 0.36, 0.22]], X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
      [-0.85, 0, 0.85].forEach((px, q) => {
        const h = [1.04, 0.95, 1.1][q], nx = [0.035, -0.02, -0.045][q], nz = R2(-0.015, 0.015), iz = R2(6e-3, 0.012), f = R() * 6;
        brus(h + 0.15, (t) => {
          const y = -0.15 + (h + 0.15) * t;
          return [px + nx * y + iz * Math.sin(y * 4 + f), y, nz * y + 0.045];
        }, X, Z, Y, R2(0.056, 0.066), R2(0.05, 0.058), TON[q], { suzh: 0.14, kos: [0.45, -0.35, 0.5][q], moh: 0.42 });
      });
      [[0.5, -1.02, 0.98, 0.022, 0.044], [0.78, -0.96, 1.06, -0.03, 0.05]].forEach(([y, x0, x1, nk, r], q) => {
        const f = R() * 6;
        brus(x1 - x0, (t) => {
          const x = x0 + (x1 - x0) * t;
          return [x, y + nk * x + 0.01 * Math.sin(x * 2.3 + f) - 0.01 * (1 - x * x), -0.022 + 5e-3 * Math.sin(x * 3 + f)];
        }, Y, Z, X, r, 0.026, TON[2 - q].map((v2) => v2 * 1.12), { suzh: q ? 0.2 : -0.18, M: 24, kos: q ? 0.3 : -0.2 });
        for (const px of [-0.85, 0, 0.85]) for (const s of [-1, 1]) if (s > 0 || R() < 0.7) gvozd(px + R2(-0.018, 0.018), y + nk * px + s * r * 0.38, -0.053);
      });
      const v = new B.VertexData();
      v.positions = p;
      v.normals = n;
      v.colors = c;
      v.uvs = uv;
      v.indices = I;
      const zam = (vd) => {
        const g = zabor.geometry;
        new B.Geometry("mult-zabor", scene, vd).applyToMesh(zabor);
        zabor.releaseSubMeshes();
        new B.SubMesh(0, 0, zabor.getTotalVertices(), 0, zabor.getTotalIndices(), zabor);
        if (g && g !== zabor.geometry) g.dispose();
        zabor.refreshBoundingInfo();
      };
      zam(v);
      MP.stat.zabor = I.length / 3;
      snyat.push(() => zam(V0));
    }
    if (est("babochki")) {
      let zz = 0;
      const P = [], C = [], I = [], vert = (x, y, q) => {
        P.push(x, y, zz);
        C.push(q[0], q[1], q[2], 1);
        return P.length / 3 - 1;
      }, kr = (L, t) => {
        const N = L.length, f = t * (N - 1), i = Math.min(N - 2, Math.floor(f)), u = f - i, g = (j) => L[Math.max(0, Math.min(N - 1, j))];
        return [0, 1].map((e) => {
          const a = g(i - 1)[e], b = g(i)[e], d = g(i + 1)[e], h = g(i + 2)[e];
          return b + 0.5 * u * (d - a + u * (2 * a - 5 * b + 4 * d - h + u * (3 * (b - d) + h - a)));
        });
      };
      const krylo = (s, K0, L, zhil, temno) => {
        const M = 28, RR = [0, 0.3, 0.58, 0.8, 0.88, 1], b = P.length / 3;
        for (const r of RR) for (let i = 0; i <= M; i++) {
          const t = i / M, q = kr(L, t), kra = 1 + 0.018 * Math.cos(t * TAU * zhil), z = Math.pow(Math.abs(Math.cos(t * Math.PI * zhil)), 10), x = K0[0] + (q[0] - K0[0]) * r * (r === 1 ? kra : 1), y = K0[1] + (q[1] - K0[1]) * r * (r === 1 ? kra : 1);
          const f = r >= 0.88 ? temno : r < 0.1 ? 0.55 : (0.8 + 0.22 * Math.sin(r * 2.6)) * (1 - 0.32 * z);
          vert(s * x, y, [f, f * (r >= 0.88 ? 0.92 : 0.98), f * (r >= 0.88 ? 0.95 : 0.94)]);
        }
        for (let j = 0; j < RR.length - 1; j++) for (let i = 0; i < M; i++) {
          const g = b + j * (M + 1) + i;
          I.push(g, g + 1, g + M + 1, g + 1, g + M + 2, g + M + 1);
        }
        zz = -6e-3;
        for (let k = 0; k < zhil; k++) {
          const q = kr(L, 0.3 + 0.46 * k / (zhil - 1)), x = s * (K0[0] + (q[0] - K0[0]) * 0.93), y = K0[1] + (q[1] - K0[1]) * 0.93, e = vert(x, y, [1.1, 1.1, 1.05]);
          for (let i = 0; i <= 6; i++) vert(x + Math.cos(i / 6 * TAU) * 0.032, y + Math.sin(i / 6 * TAU) * 0.032, [1, 1, 0.95]);
          for (let i = 1; i <= 6; i++) I.push(e, e + i, e + i + 1);
        }
        zz = 0;
      };
      for (const s of [-1, 1]) {
        zz = 4e-3;
        krylo(s, [0.04, -0.02], [[0.05, -0.02], [0.45, 0.06], [0.84, 0], [0.95, -0.26], [0.84, -0.58], [0.58, -0.84], [0.34, -0.76], [0.14, -0.42], [0.04, -0.12]], 5, 0.34);
        krylo(s, [0.04, 0.1], [[0.04, 0.16], [0.3, 0.56], [0.72, 0.93], [1.04, 1.02], [1.15, 0.88], [1.04, 0.52], [0.92, 0.18], [0.52, 0], [0.06, 0.02]], 6, 0.27);
      }
      zz = -0.01;
      const oval = (x, y, rx, ry, q) => {
        const e = vert(x, y, q.map((v) => v * 1.7));
        for (let i = 0; i <= 12; i++) vert(x + Math.cos(i / 12 * TAU) * rx, y + Math.sin(i / 12 * TAU) * ry, q);
        for (let i = 1; i <= 12; i++) I.push(e, e + i, e + i + 1);
      }, TEL = [0.17, 0.14, 0.13];
      oval(0, -0.2, 0.05, 0.36, TEL);
      oval(0, 0.16, 0.07, 0.17, TEL);
      oval(0, 0.37, 0.058, 0.06, TEL);
      for (const s of [-1, 1]) {
        const a = vert(s * 0.015, 0.4, TEL), b = vert(s * 0.045, 0.4, TEL), d = vert(s * 0.2, 0.72, TEL), e = vert(s * 0.225, 0.71, TEL);
        I.push(a, b, d, b, e, d);
        oval(s * 0.215, 0.735, 0.026, 0.026, TEL);
      }
      let n = 0, sn = false;
      const stav = () => {
        if (sn) return;
        const m = scene.getMeshByName("life-butterflies");
        if (!m) {
          if (++n < 150) setTimeout(stav, 200);
          return;
        }
        const V0 = B.VertexData.ExtractFromMesh(m), zam = (vd) => {
          for (const [k, a, sz] of [["position", vd.positions, 3], ["normal", vd.normals, 3], ["color", vd.colors, 4]]) m.setVerticesData(k, a, false, sz);
          m.setIndices(vd.indices, vd.positions.length / 3);
        };
        zam({ positions: P, normals: P.map((_, i) => i % 3 === 2 ? -1 : 0), colors: C, indices: I });
        MP.stat.babochki = I.length / 3;
        snyat.push(() => zam(V0));
      };
      stav();
      snyat.push(() => {
        sn = true;
      });
    }
  });
})();
