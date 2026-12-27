"use strict";
(function() {
  const MP = window.MPMult;
  if (!MP) return;
  MP.ustanovki.push(({ B, scene, est, ctx, snyat }) => {
    if (!est("yashchiki")) return;
    const gh = ctx.groundHeight, cl = (v) => v < 0 ? 0 : v > 1 ? 1 : v, bylo = [];
    const vse = scene.meshes.filter((m) => /^crate-\d+$/.test(m.name) && !m.isGate && m.getTotalVertices() > 5e3).sort((a, b) => +a.name.slice(6) - +b.name.slice(6));
    vse.forEach((m, bk) => {
      let seed = 9001 + bk * 733;
      const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, R2 = (a, b) => a + (b - a) * R();
      const p0 = m.getVerticesData("position"), n0 = m.getVerticesData("normal"), c0 = m.getVerticesData("color"), I0 = m.getIndices(), bi = m.getBoundingInfo(), H = bi.boundingBox.extendSize.clone();
      const obh = (P, N, a, b, c2) => {
        const u = [0, 1, 2].map((k) => P[b * 3 + k] - P[a * 3 + k]), v = [0, 1, 2].map((k) => P[c2 * 3 + k] - P[a * 3 + k]);
        return (u[1] * v[2] - u[2] * v[1]) * N[a * 3] + (u[2] * v[0] - u[0] * v[2]) * N[a * 3 + 1] + (u[0] * v[1] - u[1] * v[0]) * N[a * 3 + 2];
      };
      let zn = 0;
      for (let t = 0; t < 300; t += 3) zn += Math.sign(obh(p0, n0, I0[t], I0[t + 1], I0[t + 2]));
      const p = [], n = [], c = [], I = [], x0 = m.position.x, uk = Math.atan((gh(x0 + 0.15) - gh(x0 - 0.15)) / 0.3), ca = Math.cos(uk), sa = Math.sin(uk), pov0 = [0.2, -0.24, 0.13][bk % 3] * (R() < 0.5 ? 1 : -1) + R2(-0.05, 0.05);
      const plita = (cx, cy, cz, hx, hy, hz, r, yaw, col, o = {}) => {
        const h = [hx, hy, hz], cs = Math.cos(yaw), sn = Math.sin(yaw), ck = Math.cos(pov0), sk = Math.sin(pov0);
        r = Math.min(r, hx * 0.98, hy * 0.98, hz * 0.98);
        for (let f = 0; f < 3; f++) for (const s of [-1, 1]) {
          const a1 = (f + 1) % 3, a2 = (f + 2) % 3, g = (a) => {
            const q = 1 - r / h[a], M = o.det && h[a] > 0.05 ? o.det : 1, L2 = [-1];
            for (let i = 0; i <= M; i++) L2.push(-q + 2 * q * i / M);
            L2.push(1);
            return L2;
          }, G1 = g(a1), G2 = g(a2), base = p.length / 3;
          for (const u of G1) for (const v of G2) {
            const P = [];
            P[f] = s * h[f];
            P[a1] = u * h[a1];
            P[a2] = v * h[a2];
            const K = P.map((w, k) => Math.max(-(h[k] - r), Math.min(h[k] - r, w))), d = P.map((w, k) => w - K[k]), l = Math.hypot(...d) || 1, N = d.map((w) => w / l), Q = K.map((w, k) => w + N[k] * r);
            if (o.izg) Q[1] += o.izg(Q[0] / hx, Q[2] / hz);
            const C = col(Q[0] / hx, Q[1] / hy, Q[2] / hz, f, s), X1 = cx + Q[0] * cs - Q[2] * sn, Z1 = cz + Q[0] * sn + Q[2] * cs, Y1 = cy + Q[1], X2 = X1 * ck - Z1 * sk, Z2 = X1 * sk + Z1 * ck, nx1 = N[0] * cs - N[2] * sn, nz1 = N[0] * sn + N[2] * cs, nx = nx1 * ck - nz1 * sk, nz = nx1 * sk + nz1 * ck;
            p.push(X2 * ca - Y1 * sa, X2 * sa + Y1 * ca - H.y, Z2);
            n.push(nx * ca - N[1] * sa, nx * sa + N[1] * ca, nz);
            const ao = 0.7 + 0.3 * cl(Y1 / (H.y * 0.7));
            c.push(cl(C[0] * ao), cl(C[1] * ao), cl(C[2] * ao), 1);
          }
          const L = G2.length;
          for (let i = 0; i < G1.length - 1; i++) for (let j = 0; j < L - 1; j++) {
            const A = base + i * L + j;
            for (const t of [[A, A + 1, A + L], [A + 1, A + L + 1, A + L]]) {
              if (obh(p, n, ...t) * zn < 0) t.reverse();
              I.push(...t);
            }
          }
        }
      };
      const rovno = (q, k = 0.8) => (x, y) => {
        const t = k + (1 - k) * cl(y * 0.6 + 0.6);
        return [q[0] * t, q[1] * t, q[2] * t];
      }, KR = [0.74, 0.15, 0.13], WX = H.x * 0.9, WZ = H.z * 0.8, VID = bk % 3;
      const lenta = (T, nn, col) => {
        const ck = Math.cos(pov0), sk = Math.sin(pov0), b = p.length / 3, na = (v, d) => {
          const X2 = v[0] * ck - v[2] * sk, Z2 = v[0] * sk + v[2] * ck;
          return [X2 * ca - v[1] * sa, X2 * sa + v[1] * ca - d, Z2];
        };
        T.forEach((t, i) => {
          const N = na(nn[i], 0), ao = 0.7 + 0.3 * cl(t[0][1] / (H.y * 0.7));
          for (const q of t) {
            p.push(...na(q, H.y));
            n.push(...N);
            c.push(col[0] * ao, col[1] * ao, col[2] * ao, 1);
          }
        });
        for (let i = 0; i < T.length - 1; i++) {
          const A = b + i * 2;
          for (const t of [[A, A + 1, A + 2], [A + 1, A + 3, A + 2]]) {
            if (obh(p, n, ...t) * zn < 0) t.reverse();
            I.push(...t);
          }
        }
      };
      const pechat = (x, y, z, r, yaw) => {
        const cs = Math.cos(yaw), sn = Math.sin(yaw), T = [], N = [];
        for (let i = 0; i <= 48; i++) {
          const a = i / 48 * 6.283185, t = (q) => [x + Math.cos(a) * r * q * cs, y + Math.sin(a) * r * q, z + Math.cos(a) * r * q * sn - 2e-3];
          T.push([t(0.78), t(0.95)]);
          N.push([sn, 0, -cs]);
        }
        lenta(T, N, KR);
        for (const [dy, w] of [[0.26, 0.42], [0, 0.56], [-0.26, 0.42]]) plita(x, y + dy * r, z, r * w, r * 0.075, 22e-4, 2e-3, yaw, () => KR);
      };
      if (VID === 0) {
        const vys = H.y * 1.93, krai = [[0, -WZ * 0.9]];
        let y = 0, k = 0;
        const pach = Array.from({ length: 7 }, () => R2(0.8, 1.25)), sum = pach.reduce((a, b) => a + b);
        pach.forEach((v, q) => {
          const dx = R2(-0.02, 0.02), dz = R2(-0.02, 0.015), yaw = R2(-0.1, 0.1), hp = vys * v / sum, ton = [[0.98, 0.96, 0.89], [0.95, 0.91, 0.79], [0.92, 0.94, 0.95], [0.98, 0.95, 0.86], [0.9, 0.85, 0.72]][Math.floor(R() * 5)], M = 5 + (R() < 0.5 ? 1 : 0), kx = R2(0.92, 1), kz = R2(0.9, 1);
          for (let i = 0; i < M; i++, k++) {
            const h = hp / M, verh = q === 6 && i === M - 1, t = R2(0.93, 1.03), X = dx + R2(-5e-3, 5e-3), Z = dz + R2(-5e-3, 5e-3), Y = yaw + R2(-0.02, 0.02);
            plita(X, y + h / 2, Z, WX * kx, h * 0.49, WZ * kz, Math.min(6e-3, h * 0.3), Y, rovno(ton.map((w) => w * t), 0.66), verh ? { det: 6, izg: (x, z) => 0.03 * cl(x * 0.9 + 0.1 - z * 0.5 - 0.55) ** 1.5 + 6e-3 * Math.sin(x * 3 + 1) } : i === M - 1 ? { det: 4, izg: (x, z) => 4e-3 * Math.sin(x * 2.4 + q * 2) } : {});
            {
              const z = Z - WZ * kz * Math.cos(Y) - WX * 0.52 * Math.sin(Y) - 4e-3;
              krai.push([y + h * 0.15, z], [y + h * 0.9, z]);
            }
            y += h;
          }
          if (q < 6 && R() < 0.45) plita(dx + R2(0.8, 0.86) * WX * kx, y, dz - WZ * kz - 0.012, 0.024, 3e-3, 0.022, 2e-3, yaw, () => [[0.95, 0.72, 0.2], [0.36, 0.6, 0.84], [0.5, 0.74, 0.42]][k % 3]);
        });
        {
          const V = [];
          krai.push([y + 0.01, -WZ * 0.99]);
          for (const t of krai) {
            while (V.length > 1) {
              const a = V[V.length - 2], b = V[V.length - 1];
              if ((b[1] - a[1]) * (t[0] - a[0]) >= (t[1] - a[1]) * (b[0] - a[0])) V.pop();
              else break;
            }
            V.push(t);
          }
          for (const [x02, x1, dz] of [[-0.012, 0.012, 0], [-0.012, -0.012, 1], [0.012, 0.012, 1]]) lenta(V.map((v) => [[-WX * 0.52 + x02, v[0], v[1] - 6e-3], [-WX * 0.52 + x1, v[0], v[1] - 6e-3 + dz * 0.012]]), V.map(() => dz ? [Math.sign(x02), 0, 0] : [0, 0, -1]), KR);
        }
        plita(-WX * 0.52, y + 6e-3, -0.01, 0.011, 4e-3, WZ * 0.97, 3e-3, 0, () => KR);
        for (let i = 0; i < 6; i++) plita(WX * 0.16 + (i === 0 ? -0.06 : i === 5 ? -0.04 : 0), y + 45e-4, -WZ * (0.62 - i * 0.22), WX * (i === 0 ? 0.3 : i === 5 ? 0.24 : 0.46), 22e-4, 55e-4, 2e-3, 0, () => [0.34, 0.34, 0.4]);
        const ry = H.y * 0.98, rz = -WZ - 0.03;
        plita(WX * 0.22, ry, rz, WX * 0.5, H.y * 0.42, 4e-3, 3e-3, 0.04, rovno([0.97, 0.94, 0.84], 0.9));
        pechat(WX * 0.22, ry, rz - 6e-3, H.y * 0.33, 0.04);
      } else if (VID === 1) {
        const PAL = [[0.93, 0.76, 0.4], [0.3, 0.52, 0.8], [0.42, 0.66, 0.42], [0.82, 0.34, 0.28], [0.95, 0.84, 0.58], [0.58, 0.44, 0.72]], T = [1.15, 0.8, 1.3, 0.95, 0.75, 1.05], sum = T.reduce((a, b) => a + b);
        let y = 0;
        T.forEach((v, q) => {
          const h = H.y * 1.9 * v / sum, C = PAL[(q + bk) % 6], dx = R2(-0.022, 0.022), dz = R2(-0.022, 0.022), yaw = R2(-0.13, 0.13), kx = R2(0.92, 1), cs = Math.cos(yaw), sn = Math.sin(yaw), T1 = Math.min(0.01, h * 0.16), kor = q % 2 ? 1 : -1, na = (x, z) => [dx + x * cs - z * sn, dz + x * sn + z * cs];
          plita(dx, y + T1, dz, WX * kx, T1, WZ, T1 * 0.7, yaw, rovno(C));
          plita(dx, y + h - T1, dz, WX * kx, T1, WZ, T1 * 0.7, yaw, rovno(C), { det: 4, izg: (x, z) => 5e-3 * Math.cos(x * 1.5) - 2e-3 });
          for (let i = 0; i < 3; i++) {
            const g = (h - 4 * T1) / 3, a = na(R2(-0.01, 6e-3) * -kor - kor * 8e-3, -4e-3 + R2(-6e-3, 8e-3));
            plita(a[0], y + 2 * T1 + g * (i + 0.5), a[1], WX * kx * 0.95, g * 0.47, WZ * 0.955, g * 0.2, yaw + R2(-0.015, 0.015), rovno([0.96, 0.94, 0.86].map((w) => w * R2(0.92, 1.02)), 0.62));
          }
          {
            const a = na(kor * WX * kx * 0.985, 0);
            plita(a[0], y + h / 2, a[1], 0.01, h * 0.47, WZ * 0.99, 9e-3, yaw, rovno(C.map((w) => w * 0.9)));
          }
          {
            const a = na(WX * [-0.45, 0.3, 0.02, 0.52, -0.2, 0.38][q], -WZ - 0.012);
            plita(a[0], y + h - T1 * 1.6, a[1], 0.046, 45e-4, 0.02, 4e-3, yaw, () => PAL[(q + bk + 3) % 6].map((w) => 0.35 + w * 0.65));
          }
          {
            const a = na(WX * 0.7 * kx, -WZ - 2e-3);
            plita(a[0], y + h / 2, a[1], 0.01, h * 0.5, 35e-4, 3e-3, yaw, () => KR);
            if (q === 5) {
              const e = na(WX * 0.7 * kx, 0);
              plita(e[0], y + h + 4e-3, e[1], 0.01, 35e-4, WZ * 1, 3e-3, yaw, () => KR);
              const t = na(-WX * 0.18, -WZ * 0.15);
              plita(t[0], y + h + 4e-3, t[1], WX * 0.42, 3e-3, WZ * 0.34, 2e-3, yaw, () => [0.97, 0.95, 0.87]);
              for (let i = 0; i < 3; i++) {
                const l = na(-WX * 0.18, -WZ * (0.32 - i * 0.17));
                plita(l[0], y + h + 75e-4, l[1], WX * (i ? 0.3 : 0.22), 2e-3, 6e-3, 15e-4, yaw, () => [0.34, 0.32, 0.36]);
              }
            }
          }
          y += h;
        });
      } else {
        const Y = [1, 0.79, 0.03], T2 = (q) => (x, y, z, f, s) => {
          const pyl = 0.94 + 0.06 * Math.sin(x * 5 + z * 3) * Math.cos(y * 4), niz = 0.8 + 0.2 * cl(y * 0.7 + 0.75);
          return Y.map((v) => v * q * pyl * niz * (f === 0 ? 0.95 : 1));
        }, V = H.y * 2, bh = V * 0.4, zf = -WZ * 0.92, OT = [0.13, 0.1, 0.06];
        plita(0, V * 0.035, 0, WX * 0.9, V * 0.035, WZ * 0.86, 8e-3, 0, rovno([0.32, 0.31, 0.3]));
        plita(0, V * 0.07 + bh * 0.97, 0, WX * 0.96, bh * 0.97, WZ * 0.92, 0.022, 0, T2(1), { det: 4 });
        plita(0, V * 0.905, -8e-3, WX * 1.04, V * 0.068, WZ * 1.02, 0.026, 0, T2(1.05), { det: 6, izg: (x, z) => 0.03 * (1 - x * x) - 4e-3 });
        plita(0, V * 0.838, -4e-3, WX * 0.985, V * 0.01, WZ * 0.96, 4e-3, 0, () => [0.46, 0.33, 0.04]);
        const ys = V * 0.725;
        plita(0, ys, zf - 1e-3, WX * 0.66, V * 0.034, 5e-3, 4e-3, 0, () => OT);
        plita(0, ys + V * 0.045, zf - 0.013, WX * 0.72, V * 0.017, 0.013, 7e-3, 0, T2(1.05));
        plita(-WX * 0.12, ys + V * 0.012, zf - 0.02, WX * 0.36, V * 0.016, 0.03, 2e-3, 0.05, () => [0.98, 0.97, 0.92]);
        const yd = V * 0.36, hd = V * 0.255, wd = WX * 0.78;
        for (const [x, y, a, b] of [[0, yd + hd, wd, 35e-4], [0, yd - hd, wd, 35e-4], [-wd, yd, 35e-4, hd], [wd, yd, 35e-4, hd]]) plita(x, y, zf - 5e-4, a, b, 3e-3, 2e-3, 0, () => [0.52, 0.37, 0.03]);
        plita(-WX * 0.08, yd + V * 0.06, zf - 3e-3, WX * 0.52, V * 0.115, 4e-3, 3e-3, 0, () => [0.97, 0.95, 0.88]);
        for (let i = 0; i < 4; i++) plita(-WX * (0.08 + [0.12, 0, 0.05, 0.16][i]), yd + V * (0.128 - i * 0.045), zf - 85e-4, WX * [0.32, 0.42, 0.37, 0.26][i], V * (i ? 7e-3 : 0.013), 2e-3, 15e-4, 0, () => i ? [0.38, 0.36, 0.36] : KR);
        plita(WX * 0.62, yd - V * 0.02, zf - 4e-3, 0.012, 0.017, 6e-3, 5e-3, 0, () => [0.62, 0.6, 0.56]);
        plita(WX * 0.62, yd - V * 0.02, zf - 0.01, 3e-3, 8e-3, 2e-3, 1e-3, 0, () => OT);
        for (const y of [0.5, 0.22]) plita(-WX * 0.93, V * y, zf + 2e-3, 0.01, V * 0.04, 0.01, 6e-3, 0, T2(0.86));
      }
      const vd = new B.VertexData();
      vd.positions = p;
      vd.normals = n;
      vd.colors = c;
      vd.indices = I;
      bylo.push([m, { positions: p0, normals: n0, colors: c0, indices: I0 }, H]);
      zam(m, vd, H);
    });
    function zam(m, vd, H) {
      const g = m.geometry, fr = m.isWorldMatrixFrozen;
      new B.Geometry("mult-yashchik-" + m.name, scene, vd).applyToMesh(m);
      m.releaseSubMeshes();
      new B.SubMesh(0, 0, m.getTotalVertices(), 0, m.getTotalIndices(), m);
      if (g && g !== m.geometry) g.dispose();
      m.setBoundingInfo(new B.BoundingInfo(H.scale(-1), H));
      m.computeWorldMatrix(true);
      if (fr) m.freezeWorldMatrix();
    }
    MP.stat.yashchiki = { sht: vse.length, x: vse.map((m) => +m.position.x.toFixed(1)), H: vse.map((m) => m.getBoundingInfo().boundingBox.extendSize.asArray().map((v) => +v.toFixed(2))).slice(0, 3), vershin: vse.reduce((s, m) => s + m.getTotalVertices(), 0) };
    snyat.push(() => {
      for (const [m, s, H] of bylo) zam(m, Object.assign(new B.VertexData(), s), H);
    });
  });
})();
