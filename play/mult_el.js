"use strict";
(function() {
  const MP = window.MPMult;
  if (!MP) return;
  MP.ustanovki.push(({ scene, est, snyat }) => {
    if (!est("el")) return;
    const gotovo = [];
    let lap = 0;
    const setka = (I, t, M, NA) => {
      const n = M * (NA - 1) * 6;
      if (t + n > I.length) return null;
      const G = new Int32Array((M + 1) * NA).fill(-1), W = NA - 1;
      const st = (j, k, v) => {
        const i = j * NA + k;
        if (G[i] < 0) {
          G[i] = v;
          return true;
        }
        return G[i] === v;
      };
      for (let j = 0; j < M; j++) for (let k = 0; k < W; k++) {
        const o = t + (j * W + k) * 6, a = I[o], b = I[o + 3];
        if (!st(j, k, a) || !st(j, k + 1, b)) return null;
        const c = I[o + 1] === b ? I[o + 2] : I[o + 2] === b ? I[o + 1] : -1;
        if (c < 0 || !st(j + 1, k, c)) return null;
        const d = I[o + 4] === c ? I[o + 5] : I[o + 5] === c ? I[o + 4] : -1;
        if (d < 0 || !st(j + 1, k + 1, d)) return null;
      }
      return new Set(G).size === G.length ? G : null;
    };
    for (const m of scene.meshes) {
      if (!m.material || m.material.name !== "alps-vc-veg" || !m.geometry) continue;
      const I = m.getIndices(), c = m.getVerticesData("color"), V = m.getTotalVertices();
      if (!I || !c) continue;
      const U = new Float32Array(V * 2);
      let est1 = 0;
      for (let t = 0; t < I.length; ) {
        let G = null, M = 0, NA = 0;
        const a = I[t] * 4;
        if (c[a + 3] > 0.95 && c[a + 1] >= c[a]) for (const [q, w] of [[6, 5], [4, 2], [3, 3], [2, 3]]) {
          G = setka(I, t, q, w);
          if (G) {
            M = q;
            NA = w;
            break;
          }
        }
        if (!G) {
          t += 3;
          continue;
        }
        for (let j = 0; j <= M; j++) for (let k = 0; k < NA; k++) {
          const i = G[j * NA + k] * 2;
          if (NA === 2) {
            U[i] = k;
            U[i + 1] = 3 + j / M;
          } else {
            U[i] = k / (NA - 1) * 2 - 1;
            U[i + 1] = 2 - Math.pow(1 - j / M, 1.25);
          }
        }
        est1++;
        t += M * (NA - 1) * 6;
      }
      if (!est1) continue;
      lap += est1;
      m.setVerticesData("mlUv", U, false, 2);
      gotovo.push(m);
    }
    MP.stat.el = { lap, setok: gotovo.length };
    snyat.push(() => {
      for (const m of gotovo) m.geometry && m.geometry.removeVerticesData("mlUv");
    });
  });
})();
