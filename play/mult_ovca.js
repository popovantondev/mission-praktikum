"use strict";
(function() {
  const MP = window.MPMult;
  if (!MP) return;
  MP.ustanovki.push(({ B, scene, gfx, api, est, ctx, snyat }) => {
    const SH = window.SheepV4;
    if (!est("ovca") || !SH || !SH.all.length) return;
    let seed = 4211;
    const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, V3 = B.Vector3, sm = (v) => {
      v = Math.max(0, Math.min(1, v));
      return v * v * (3 - 2 * v);
    };
    const SHERST = [0.97, 0.9, 0.78], TEN = [0.7, 0.56, 0.43], KOZHA = [0.5, 0.42, 0.405], ROZ = [0.86, 0.5, 0.47], mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    const buf = () => ({ p: [], n: [], c: [], i: [] });
    const shar = (b, c, f, seg, ring, col) => {
      const P = [], I = [], N = [], v0 = b.p.length / 3, D = [];
      for (let j = 0; j <= ring; j++) {
        const a = Math.PI * j / ring, y = Math.cos(a), r = Math.sin(a), k = j === 0 || j === ring ? 1 : seg;
        for (let i = 0; i < k; i++) {
          const q = i / seg * 6.28319, d = [r * Math.cos(q), y, r * Math.sin(q)];
          D.push(d);
          P.push(...f(...d));
        }
      }
      const id = (j, i) => j === 0 ? 0 : j === ring ? 1 + (ring - 1) * seg : 1 + (j - 1) * seg + i % seg;
      for (let j = 0; j < ring; j++) for (let i = 0; i < seg; i++) {
        const a = id(j, i), e = id(j, i + 1), g = id(j + 1, i), h2 = id(j + 1, i + 1);
        if (j) I.push(a, e, g);
        if (j < ring - 1) I.push(e, h2, g);
      }
      B.VertexData.ComputeNormals(P, I, N);
      const S0 = [0, 1, 2].map((q) => {
        let v = 0;
        for (let k = q; k < P.length; k += 3) v += P[k];
        return v / D.length;
      });
      let z = 0;
      for (let k = 0; k < P.length; k++) z += N[k] * (P[k] - S0[k % 3]);
      z = z < 0 ? -1 : 1;
      D.forEach((d, k) => {
        b.p.push(P[k * 3] + c[0], P[k * 3 + 1] + c[1], P[k * 3 + 2] + c[2]);
        b.n.push(N[k * 3] * z, N[k * 3 + 1] * z, N[k * 3 + 2] * z);
        b.c.push(...col(d, [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]]), 1);
      });
      for (const k of I) b.i.push(v0 + k);
    };
    const el = (b, c, r, seg, ring, col) => shar(b, c, (x, y, z) => [x * r[0], y * r[1], z * r[2]], seg, ring, typeof col === "function" ? col : () => col);
    const klok = (b, c, n, r, vis) => {
      const N = new V3(...n).normalize(), up = Math.abs(N.y) > 0.92 ? new V3(1, 0, 0) : new V3(0, 1, 0), T = V3.Cross(up, N).normalize(), W = V3.Cross(N, T), tw = (R() - 0.5) * 0.9, cs = Math.cos(tw), sn = Math.sin(tw), fz = R() * 6, ton = 0.94 + 0.1 * R();
      shar(b, c, (x, y, z) => {
        const a = x * cs - y * sn, h2 = x * sn + y * cs, rb = 1 + 0.13 * (1 - z * z * 0.6) * Math.sin(Math.atan2(h2, a) * 5 + fz + z * 4.5), k = rb * r, hv = h2 < 0 ? 1 + vis * -h2 : 1, s = a * k * (h2 < 0 ? 1 + 0.3 * h2 : 1), t = h2 * k * hv, u = z * r * 1.02 * (0.9 + 0.1 * rb) - (h2 < 0 ? h2 * h2 * vis * r * 0.35 : 0);
        return [T.x * s + W.x * t + N.x * u, T.y * s + W.y * t + N.y * u, T.z * s + W.z * t + N.z * u];
      }, 15, 8, (d) => {
        const k = sm((d[2] + 0.1) / 0.95), rb = Math.sin(Math.atan2(d[1], d[0]) * 5 + fz + d[2] * 4.5) * 0.09;
        return mix(TEN, SHERST, k).map((v) => Math.min(1, v * (ton + rb)));
      });
    };
    const oblako = (b, c, r, n, rk, vis, est1) => {
      for (let i = 0; i < n; i++) {
        const y = 1 - 2 * (i + 0.5) / n, q = i * 2.399963, k = Math.sqrt(1 - y * y), d = [k * Math.cos(q), y, k * Math.sin(q)].map((v) => v + (R() - 0.5) * 0.16);
        if (est1 && !est1(d)) continue;
        klok(b, [c[0] + d[0] * r[0], c[1] + d[1] * r[1], c[2] + d[2] * r[2]], [d[0] / r[0], d[1] / r[1], d[2] / r[2]], rk * (0.85 + 0.3 * R()), vis);
      }
    };
    const mt = new B.StandardMaterial("mult-ovca", scene);
    mt.specularColor = new B.Color3(0, 0, 0);
    mt.backFaceCulling = false;
    const set = [];
    const mesh = (b, im, rod) => {
      const m = new B.Mesh("mult-ovca-" + im, scene), v = new B.VertexData();
      v.positions = b.p;
      v.normals = b.n;
      v.colors = b.c;
      v.indices = b.i;
      v.applyToMesh(m);
      m.material = mt;
      m.isPickable = false;
      m.parent = rod;
      set.push(m);
      return m;
    };
    const kor = new B.TransformNode("mult-ovca", scene), telo = new B.TransformNode("mult-ovca-t", scene), gol = new B.TransformNode("mult-ovca-g", scene);
    telo.parent = kor;
    gol.parent = kor;
    gol.position.set(0.3, 0.86, 0);
    {
      const b = buf();
      el(b, [-0.05, 0.52, 0], [0.4, 0.27, 0.27], 20, 12, TEN);
      oblako(b, [-0.05, 0.53, 0], [0.42, 0.29, 0.29], 150, 0.088, 0.75);
      oblako(b, [0.22, 0.72, 0], [0.17, 0.2, 0.18], 46, 0.08, 0.75);
      klok(b, [-0.5, 0.6, 0], [-1, 0.2, 0], 0.09, 1);
      mesh(b, "telo", telo);
    }
    {
      const b = buf();
      for (const [x, z] of [[0.2, 0.13], [0.2, -0.13], [-0.28, 0.13], [-0.28, -0.13]]) {
        shar(b, [x, 0.19, z], (a, h2, g) => {
          const k = 0.048 + 0.012 * sm((h2 + 0.2) * 1.2) - 6e-3 * Math.cos(h2 * 6);
          return [a * k, h2 * 0.17, g * k];
        }, 10, 9, (d) => KOZHA.map((v) => v * (0.8 + 0.25 * sm((0.8 - d[1]) / 1.4))));
        for (const s of [-1, 1]) el(b, [x + 0.012, 0.03, z + s * 0.026], [0.06, 0.036, 0.029], 9, 6, (d) => [0.36, 0.23, 0.17].map((v) => v * (0.8 + 0.4 * sm(d[1]))));
      }
      mesh(b, "nogi", kor);
    }
    const luch = (d, c, r) => {
      let A = 0, Q = 0, C = -1;
      for (let k = 0; k < 3; k++) {
        A += (d[k] / r[k]) ** 2;
        Q += d[k] * c[k] / r[k] ** 2;
        C += (c[k] / r[k]) ** 2;
      }
      const D = Q * Q - A * C;
      return D < 0 ? 0 : Math.max(0, (Q + Math.sqrt(D)) / A);
    };
    const OBL = [[0.02, 0.03, 0], [0.135, 0.15, 0.125]], MOR = [[0.115, -0.045, 0], [0.15, 0.088, 0.088]];
    {
      const b = buf();
      shar(b, [0, 0, 0], (x, y, z) => {
        const a = luch([x, y, z], ...OBL), m = luch([x, y, z], ...MOR), r = Math.pow(a ** 7 + m ** 7, 1 / 7);
        return [x * r, y * r, z * r];
      }, 30, 22, (d, p) => {
        const n = sm((p[0] - 0.19) / 0.06) * sm((p[1] + 0.075) / 0.05);
        let c = mix(KOZHA, [0.6, 0.4, 0.385], n);
        const sh = Math.hypot((p[0] - 0.1) / 0.05, (p[1] + 0.05) / 0.04);
        c = mix(c, [0.68, 0.43, 0.41], 0.45 * sm(1.3 - sh));
        return c.map((v) => v * (0.9 + 0.12 * sm(d[1] + 0.6)));
      });
      for (const s of [-1, 1]) {
        el(b, [0.252, -0.022, s * 0.03], [0.013, 0.011, 0.015], 8, 6, [0.17, 0.09, 0.09]);
        el(b, [0.098, 0.062, s * 0.082], [0.05, 0.056, 0.05], 16, 12, [0.98, 0.97, 0.95]);
        el(b, [0.124, 0.058, s * 0.098], [0.026, 0.034, 0.028], 12, 9, [0.36, 0.17, 0.1]);
        el(b, [0.133, 0.058, s * 0.103], [0.019, 0.025, 0.019], 10, 8, [0.05, 0.03, 0.03]);
        el(b, [0.143, 0.073, s * 0.104], [9e-3, 0.01, 9e-3], 7, 6, [1, 1, 1]);
      }
      oblako(b, [-0.035, 0.115, 0], [0.105, 0.085, 0.12], 44, 0.052, 0.45, (d) => d[1] > -0.35 && !(d[0] > 0.55 && d[1] < 0.2));
      mesh(b, "golova", gol);
    }
    const chel = new B.TransformNode("mult-ovca-c", scene);
    chel.parent = gol;
    chel.position.set(0.045, -0.07, 0);
    {
      const b = buf();
      el(b, [0.085, -0.022, 0], [0.108, 0.036, 0.066], 16, 9, (d) => d[1] > 0.45 ? [0.36, 0.11, 0.12] : KOZHA.map((v) => v * 0.96));
      el(b, [0.085, 6e-3, 0], [0.075, 0.01, 0.036], 10, 6, [0.66, 0.34, 0.34]);
      mesh(b, "chelyust", chel);
    }
    const vek = [], ush = [];
    for (const s of [-1, 1]) {
      const v = new B.TransformNode("mult-ovca-v", scene);
      v.parent = gol;
      v.position.set(0.098, 0.062, s * 0.082);
      {
        const b2 = buf();
        shar(b2, [0, 0, 0], (x, y, z) => [x * 0.065, Math.max(y, -0.12) * 0.066, z * 0.063], 14, 10, () => KOZHA.map((q) => q * 0.93));
        mesh(b2, "veko" + s, v);
      }
      vek.push(v);
      const u = new B.TransformNode("mult-ovca-u", scene);
      u.parent = gol;
      u.position.set(-0.015, 0.085, s * 0.105);
      const b = buf();
      for (const [k, cc] of [[1, KOZHA], [0.8, ROZ]]) shar(b, [0, 0, 0], (x, y, z) => {
        const t = (z + 1) / 2, w = 0.066 * k * Math.pow(Math.sin(Math.PI * Math.min(0.97, 0.1 + 0.86 * t)), 0.75), l = 0.215 * (k === 1 ? t : 0.1 + 0.8 * t), r = Math.hypot(x, y) || 1;
        return [x * 0.014 * (k === 1 ? 1 : 0.6) + (k === 1 ? 0 : 0.01) - (y * w) ** 2 * -3.2, y * w * (Math.abs(z) < 0.999 ? 1 / Math.max(r, 0.35) : 1), s * l];
      }, 12, 12, () => cc);
      mesh(b, "uho" + s, u);
      ush.push([u, s]);
    }
    const S = SH.all[0], h = S.m.getBoundingInfo().boundingBox.extendSize.y * 2, k0 = h / 1.25;
    let vkl = false, zhivo = true;
    const HM = window.alpsPines && window.alpsPines.hillAt, OX = 167.55, OZ = 3, zem = (x, z) => {
      const g = ctx.groundHeight(x);
      if (z <= 2 || !HM) return g - 0.02;
      if (z >= 3.7) return HM(x);
      const t = (z - 2) / 1.7;
      return (g - 0.02) * (1 - t) + HM(x) * t;
    }, bylo = [S.m.position.clone(), S.sh.position.clone(), S.x], blizhe = !/[?&]bez=[^&]*ovca_blizhe/.test(location.search);
    const vstat = (a, d, x) => {
      S.m.position.copyFrom(a);
      S.sh.position.copyFrom(d);
      S.x = x;
      for (const m of [S.m, S.sh]) {
        m.unfreezeWorldMatrix();
        m.computeWorldMatrix(true);
        m.refreshBoundingInfo();
        m.freezeWorldMatrix();
      }
    };
    if (blizhe) {
      const d = new V3(OX - S.x, zem(OX, OZ) - (bylo[1].y - 0.03), OZ - bylo[0].z);
      vstat(bylo[0].add(d), bylo[1].add(d), OX);
      snyat.push(() => vstat(...bylo));
    }
    kor.position.set(S.m.position.x, S.sh.position.y - 0.05, S.m.position.z);
    kor.rotation.y = 2.42;
    kor.scaling.setAll(k0);
    kor.setEnabled(false);
    const nizko = () => false;
    const poza = () => {
      const P = S.P, u = P.surprise || 0, m = P.mouth || 0, zh = (P.chew || 0) * (1 - m) * (1 - u), f = (P.chewPhase || 0) * 6.28319, g = Math.PI / 180;
      telo.scaling.set(1, 1 + 0.012 * P.breath, 1 + 0.022 * P.breath);
      const v = Math.max(u, m);
      gol.rotation.set(P.head * g * 2, -0.42 + P.head * g * 3, -0.24 * (1 - v) + 0.12 * m + 0.02 * Math.sin(f) * zh);
      gol.position.set(0.41 - 0.08 * v, 0.83 + 0.04 * v, 0);
      chel.rotation.z = -0.4 * m - 0.1 * zh * (0.5 + 0.5 * Math.sin(f));
      chel.position.z = 0.012 * zh * Math.cos(f);
      for (const v2 of vek) v2.rotation.z = 1.15 + 0.35 * u - 2.2 * P.blink * (1 - u);
      ush.forEach(([n, s], i) => {
        const a = (i ? P.right : P.left) * g * 3;
        n.rotation.set(s * (0.22 - 0.42 * u) + a, s * 0.3, 0);
      });
    };
    const pokaz = (on) => {
      vkl = on;
      kor.setEnabled(on);
      S.m.isVisible = !on;
      gfx.mapX = NaN;
    };
    const o = scene.onBeforeRenderObservable.add(() => {
      if (!S.rendered) return;
      const on = !nizko();
      if (on !== vkl) {
        if (on) poza();
        pokaz(on);
      }
      if (!on) return;
      S.acc = -1;
      if (api.paused || !api.running || Math.abs(S.x - (api.actor ? api.actor.position.x : 0)) > 40) return;
      poza();
    });
    const upd0 = gfx.updateSun;
    gfx.updateSun = (hx) => {
      const x0 = gfx.mapX;
      upd0(hx);
      if (!zhivo || !vkl || gfx.mapX === x0 || Math.abs(S.x - gfx.mapX) > 28) return;
      const l = gfx.shadows.getShadowMap().renderList;
      for (const m of set) l.push(m);
    };
    MP.ovca = { S, set, kor, poza, get vkl() {
      return vkl;
    } };
    snyat.push(() => {
      zhivo = false;
      scene.onBeforeRenderObservable.remove(o);
      if (gfx.updateSun !== upd0) gfx.updateSun = upd0;
      S.acc = 0;
      if (vkl) pokaz(false);
      kor.dispose(false, false);
      mt.dispose();
    });
  });
})();
