"use strict";
(function() {
  const MP = window.MPMult;
  if (!MP) return;
  MP.ustanovki.push(({ B, scene, est, ctx, snyat }) => {
    const m = est("doski") && scene.getMeshByName("brake-stripe");
    if (!m) return;
    const V0 = B.VertexData.ExtractFromMesh(m), p0 = V0.positions, n0 = V0.normals, I0 = V0.indices, NV = 294, gh = ctx.groundHeight;
    if (!p0 || p0.length % (NV * 3)) {
      console.warn("mult doski: \u0441\u0435\u0442\u043A\u0430 \u0440\u0435\u0435\u043A \u043D\u0435 \u0442\u0430");
      return;
    }
    let seed = 6151;
    const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, R2 = (a, b) => a + (b - a) * R(), p = [], n = [], c = [], uv = [], I = [];
    const obh = (P, N, a, b, d) => {
      const u = [0, 1, 2].map((k) => P[b * 3 + k] - P[a * 3 + k]), v2 = [0, 1, 2].map((k) => P[d * 3 + k] - P[a * 3 + k]);
      return (u[1] * v2[2] - u[2] * v2[1]) * N[a * 3] + (u[2] * v2[0] - u[0] * v2[2]) * N[a * 3 + 1] + (u[0] * v2[1] - u[1] * v2[0]) * N[a * 3 + 2];
    };
    let zn = 0;
    for (let t = 0; t < 300; t += 3) zn += Math.sign(obh(p0, n0, I0[t], I0[t + 1], I0[t + 2]));
    const SEC = [[-1, -0.045], [-1, -4e-3], [-0.95, 8e-3], [-0.8, 0.014], [-0.4, 0.017], [0, 0.018], [0.4, 0.017], [0.8, 0.014], [0.95, 8e-3], [1, -4e-3], [1, -0.045]], K = SEC.length, M = 22, PODN = 0.027;
    const tri = (N3, a, b, d) => {
      obh(p, N3, a, b, d) * zn >= 0 ? I.push(a, b, d) : I.push(a, d, b);
    };
    const TON = [[1, 0.9, 0.76], [0.84, 0.78, 0.7], [1.14, 0.98, 0.76], [0.92, 0.8, 0.64], [1.04, 0.98, 0.9]];
    for (let r = 0; r < p0.length / 3 / NV; r++) {
      let cx = 0;
      for (let i = 0; i < NV; i++) cx += p0[(r * NV + i) * 3] / NV;
      const w = R2(0.033, 0.05), z0 = -R2(0.5, 0.63), z1 = R2(0.5, 0.63), pov = R2(-0.045, 0.045), izg = R2(-0.012, 0.012), ph = R() * 9, ton = TON[Math.floor(R() * 5)].map((v2) => v2 * R2(0.92, 1.08)), h = R2(-3e-3, 4e-3), u0 = R() * 3, v0 = R() * 3, o = p.length / 3;
      const skol = [0, 1, 2].map(() => [R2(z0, z1), R() < 0.5 ? -1 : 1, R2(0.08, 0.2), R2(0.02, 0.05)]);
      const tochka = (j, k) => {
        const t = j / M, z = z0 + (z1 - z0) * t, s2 = SEC[k];
        let W = w * (1 + 0.035 * Math.sin(z * 7 + ph) + 0.022 * Math.sin(z * 19 + ph * 2));
        for (const q of skol) if (q[1] * s2[0] > 0.5) W *= 1 - q[2] * Math.exp(-(((z - q[0]) / q[3]) ** 2));
        const x = cx + s2[0] * W + z * pov + izg * Math.sin(z * 3 + ph), kr = Math.min(1, Math.min(t, 1 - t) * 14);
        return [x, gh(x) + (s2[1] > -0.02 ? PODN : 0) + (s2[1] > 0 ? s2[1] * (0.72 + 0.28 * kr) + h - 4e-3 * Math.exp(-z * z * 14) + 15e-4 * Math.sin(z * 23 + s2[0] * 4 + ph) : s2[1]), z];
      };
      for (let j = 0; j <= M; j++) for (let k = 0; k < K; k++) {
        const q = tochka(j, k), z = q[2], a = Math.abs(SEC[k][0]);
        p.push(...q);
        uv.push(z * 0.85 + u0, SEC[k][0] * w * 3.2 + v0);
        const t = (k === 0 || k === K - 1 ? 0.45 : a > 0.99 ? 0.62 : a > 0.9 ? 1.32 : 1) * (1 + 0.16 * Math.exp(-z * z * 12)) * (0.94 + 0.12 * Math.sin(z * 11 + ph) * Math.sin(k * 1.7 + ph));
        c.push(ton[0] * t, ton[1] * t, ton[2] * t, 1);
      }
      const T = [];
      for (let j = 0; j < M; j++) for (let k = 0; k < K - 1; k++) {
        const g = o + j * K + k;
        T.push(g, g + 1, g + K, g + 1, g + K + 1, g + K);
      }
      const N = [];
      B.VertexData.ComputeNormals(p, T, N);
      let nv = 0;
      for (let j = 0; j <= M; j++) nv += N[(o + j * K + 5) * 3 + 1];
      const s = nv < 0 ? -1 : 1;
      for (let i = o * 3; i < p.length; i++) n.push(N[i] * s);
      for (let t = 0; t < T.length; t += 3) tri(n, T[t], T[t + 1], T[t + 2]);
      for (const [j, zz] of [[0, -1], [M, 1]]) {
        const e = p.length / 3;
        for (let k = 0; k < K; k++) {
          p.push(...tochka(j, k));
          n.push(0, 0, zz);
          uv.push(k * 0.012 + u0, v0 + SEC[k][1] * 2);
          const t = SEC[k][1] < -0.03 ? 0.6 : 1.55;
          c.push(ton[0] * t, ton[1] * t * 0.97, ton[2] * t * 0.86, 1);
        }
        for (let k = 1; k < K - 1; k++) tri(n, e, e + k, e + k + 1);
      }
      for (const zg of [z0 + R2(0.07, 0.12), z1 - R2(0.07, 0.12)]) {
        const xg = cx + zg * pov + R2(-0.35, 0.35) * w, e = p.length / 3, y = gh(xg) + PODN + 0.0178 + h, rg = 85e-4;
        p.push(xg, y + 45e-4, zg);
        n.push(0, 1, 0);
        uv.push(u0, v0);
        c.push(0.62, 0.62, 0.66, 1);
        for (let k = 0; k <= 8; k++) {
          const a = k / 8 * 6.283185;
          p.push(xg + Math.cos(a) * rg, y, zg + Math.sin(a) * rg);
          n.push(Math.cos(a) * 0.7, 0.71, Math.sin(a) * 0.7);
          uv.push(u0, v0);
          c.push(0.3, 0.27, 0.25, 1);
        }
        for (let k = 1; k <= 8; k++) tri(n, e, e + k, e + k + 1);
      }
    }
    const v = new B.VertexData();
    v.positions = p;
    v.normals = n;
    v.colors = c;
    v.uvs = uv;
    v.indices = I;
    v.applyToMesh(m);
    MP.stat.doski = { reek: p0.length / 3 / NV, treug: I.length / 3 };
    snyat.push(() => V0.applyToMesh(m));
  });
})();
