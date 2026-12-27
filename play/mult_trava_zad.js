"use strict";
(function() {
  const MP = window.MPMult;
  if (!MP) return;
  MP.ustanovki.push(({ B, scene, P, est, ctx, snyat }) => {
    if (!est("zad") || !MP.trava || !MP.trava.length || !window.alpsPines) return;
    const gh = ctx.groundHeight, hill = window.alpsPines.hillAt, Z0 = 1.15, Z1 = P.tzB + 0.9, SH = 0.16, KUS = 12, NX = 4096;
    const zem = (x, z) => {
      if (z <= 1.4) return gh(x);
      if (z <= 2) return gh(x) - 0.02 * (z - 1.4) / 0.6;
      if (z >= 3.7) return hill(x);
      const t = (z - 2) / 1.7;
      return (gh(x) - 0.02) * (1 - t) + hill(x) * t;
    };
    let seed = 77123;
    const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const kl = /* @__PURE__ */ new Map();
    for (const m of scene.meshes) {
      if (!/^alpine-(flowers|lite)\./.test(m.name)) continue;
      const p = m.getVerticesData("position"), c = m.getVerticesData("color");
      if (!p || !c) continue;
      for (let i = 0, j = 3; i < p.length; i += 3, j += 4) {
        const z = p[i + 2];
        if (z < Z0 || z > Z1 || c[j] >= 0.995) continue;
        const x = p[i], k = Math.floor((x + 100) / SH) + NX * Math.floor(z / SH);
        if (!kl.has(k)) kl.set(k, 1);
      }
    }
    const hs = (i, j) => {
      const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
      return v - Math.floor(v);
    }, sg3 = (v) => v * v * (3 - 2 * v);
    const shum = (x, z) => {
      const i = Math.floor(x), j = Math.floor(z), u = sg3(x - i), v = sg3(z - j);
      return (hs(i, j) * (1 - u) + hs(i + 1, j) * u) * (1 - v) + (hs(i, j + 1) * (1 - u) + hs(i + 1, j + 1) * u) * v;
    };
    const grup = /* @__PURE__ */ new Map();
    let vsego = 0;
    for (const k of kl.keys()) {
      const x = (k % NX + R()) * SH - 100, z = (Math.floor(k / NX) + R()) * SH, r2 = R(), r3 = R(), a = R() * 6.2832;
      if (x < P.tx0 || x > P.tx1) continue;
      const pol = sg3(shum(x * 0.45 + 13, z * 0.8)), puch = shum(x * 1.9 + 60, z * 2.4), kr = Math.min(1, (z - 1) / 0.7);
      const h = (0.2 + 0.2 * pol + 0.24 * puch * puch + 0.1 * r2 + (r2 > 0.94 ? 0.14 : 0)) * (0.45 + 0.55 * kr), s = (0.95 + 0.6 * r3) * 0.5, nk = h * ((shum(x * 0.6 + 30, z) - 0.42) * 0.7 + (r2 - 0.5) * 0.25), c = Math.cos(a) * s, sn = Math.sin(a) * s;
      const kk = Math.floor((x - P.tx0) / KUS);
      let g = grup.get(kk);
      if (!g) grup.set(kk, g = []);
      g.push(c, 0, -sn, 0, nk, h, 0, 0, sn, 0, c, 0, x, zem(x, z) - 0.02, z, 1);
      vsego++;
    }
    const ob = MP.trava[0], vd0 = B.VertexData.ExtractFromMesh(ob), kuski = [];
    for (const [k, mas] of [...grup].sort((a, b) => a[0] - b[0])) {
      const m = new B.Mesh("mult-trava-zad." + k, scene);
      vd0.applyToMesh(m);
      m.material = ob.material;
      m.isPickable = false;
      m.thinInstanceSetBuffer("matrix", new Float32Array(mas), 16, true);
      m.thinInstanceRefreshBoundingInfo(true);
      m.freezeWorldMatrix();
      m.doNotSyncBoundingInfo = true;
      kuski.push(m);
    }
    MP.svet.zad = true;
    MP.travaZad = kuski;
    MP.stat.travaZad = { kustikov: vsego, kuskov: kuski.length };
    snyat.push(() => {
      MP.svet.zad = false;
      for (const m of kuski) m.dispose();
    });
  });
})();
