"use strict";
(function() {
  const MP = window.MPMult;
  if (!MP) return;
  MP.ustanovki.push(({ B, scene, est, snyat }) => {
    const mW = scene.getMeshByName("chalet-kit-gate-planters"), mF = scene.getMeshByName("chalet-kit-gate-flowers");
    if (!est("cvety") || !mW || !mF) return;
    let seed = 4211;
    const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, R2 = (a, b) => a + (b - a) * R(), TAU = 6.283185, cl = (v) => v < 0 ? 0 : v > 1 ? 1 : v, mx = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), sc = (a, k) => a.map((v) => v * k);
    const nor = (v) => {
      const l = Math.hypot(...v) || 1;
      return v.map((w) => w / l);
    }, kr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sl = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const obh = (P, N, a, b, d) => sl(kr([0, 1, 2].map((k) => P[b * 3 + k] - P[a * 3 + k]), [0, 1, 2].map((k) => P[d * 3 + k] - P[a * 3 + k])), [N[a * 3], N[a * 3 + 1], N[a * 3 + 2]]);
    const buf = (m) => {
      const V0 = B.VertexData.ExtractFromMesh(m), I0 = V0.indices;
      let zn = 0;
      for (let t = 0; t < Math.min(900, I0.length); t += 3) zn += Math.sign(obh(V0.positions, V0.normals, I0[t], I0[t + 1], I0[t + 2]));
      return { V0, zn, p: [], n: [], c: [], uv: [], I: [] };
    };
    const W = buf(mW), F = buf(mF), tri = (b, i, j, k) => {
      obh(b.p, b.n, i, j, k) * b.zn >= 0 ? b.I.push(i, j, k) : b.I.push(i, k, j);
    };
    const doska = (C, h, dl, col, o = {}) => {
      const r = Math.min(o.r || 7e-3, ...h.map((v) => v * 0.9)), f1 = R() * 9, f2 = R() * 9, nk = o.nk || 0, u0 = R() * 3, v0 = R() * 3, ton = R2(0.86, 1.12), a1 = (dl + 1) % 3, a2 = (dl + 2) % 3;
      for (let f = 0; f < 3; f++) for (const s of [-1, 1]) {
        const A = (f + 1) % 3, D = (f + 2) % 3, set = (a) => {
          const q = 1 - r / h[a], M = a === dl ? h[a] > 0.2 ? 7 : 4 : h[a] > 0.03 ? 2 : 1, L2 = [-1];
          for (let i = 0; i <= M; i++) L2.push(-q + 2 * q * i / M);
          L2.push(1);
          return L2;
        }, G1 = set(A), G2 = set(D), base = W.p.length / 3, L = G2.length;
        for (const u of G1) for (const v of G2) {
          const P = [];
          P[f] = s * h[f];
          P[A] = u * h[A];
          P[D] = v * h[D];
          const K = P.map((w, k) => Math.max(r - h[k], Math.min(h[k] - r, w))), N = nor(P.map((w, k) => w - K[k])), Q = K.map((w, k) => w + N[k] * r), t = Q[dl] / h[dl], sh = 15e-4 * Math.sin(t * 5 + f1 + Q[a1] * 40) + 8e-4 * Math.sin(t * 11 + f2);
          Q[a1] += sh + 28e-4 * (o.kriv ?? 1) * Math.sin(t * 2.1 + f1) * (h[a1] < 0.03 ? 1 : 0.4);
          Q[a2] += sh * 0.8 + (dl === 0 ? 0 : 0);
          if (nk) Q[dl === 1 ? a1 : 1] += nk * Q[dl];
          const X = [C[0] + Q[0], C[1] + Q[1], C[2] + Q[2]], kraj = Math.min(...[0, 1, 2].filter((k) => k !== f).map((k) => h[k] - Math.abs(P[k]))), vol = 0.93 + 0.1 * Math.sin(Q[a1] * 190 + f2 + Math.sin(t * 3 + f1)) * Math.cos(t * 4 + f2), ao = (0.5 + 0.5 * cl((X[1] + 0.01) / 0.17)) * (0.7 + 0.3 * cl(kraj / 0.01)), torec = f === dl ? 1.22 : 1, q = ton * vol * ao * torec, moh = cl(1 - X[1] / 0.1) * cl(0.5 + 0.7 * Math.sin(X[0] * 23 + f1) * Math.cos(X[2] * 19)) * 0.55;
          W.p.push(...X);
          W.n.push(...N);
          W.uv.push(P[dl] * 0.85 + u0, (P[a1] + P[a2]) * 1.5 + v0);
          W.c.push(...mx(sc(col, q), sc([0.36, 0.44, 0.2], q), moh), 1);
        }
        for (let i = 0; i < G1.length - 1; i++) for (let j = 0; j < L - 1; j++) {
          const a = base + i * L + j;
          tri(W, a, a + 1, a + L);
          tri(W, a + 1, a + L + 1, a + L);
        }
      }
    };
    const gvozd = (x, y, z, s) => {
      const e = W.p.length / 3, r = 75e-4;
      W.p.push(x, y, z + s * 5e-3);
      W.n.push(0, 0, s);
      W.uv.push(0, 0);
      W.c.push(0.5, 0.48, 0.48, 1);
      for (let k = 0; k < 8; k++) {
        const a = k / 8 * TAU;
        W.p.push(x + Math.cos(a) * r, y + Math.sin(a) * r, z - s * 2e-3);
        W.n.push(...nor([Math.cos(a), Math.sin(a), s * 0.8]));
        W.uv.push(0, 0);
        W.c.push(0.16, 0.14, 0.13, 1);
      }
      for (let k = 0; k < 8; k++) tri(W, e, e + 1 + k, e + 1 + (k + 1) % 8);
    };
    const loskut = (M, K, fn, col, nar, kup, my = 0.35, al = 1) => {
      const base = F.p.length / 3, P = [], T = [], N = [];
      for (let i = 0; i <= M; i++) for (let j = 0; j <= K; j++) P.push(...fn(i / M, j / K));
      for (let i = 0; i < M; i++) for (let j = 0; j < K; j++) {
        const a = i * (K + 1) + j;
        T.push(a, a + 1, a + K + 1, a + 1, a + K + 2, a + K + 1);
      }
      B.VertexData.ComputeNormals(P, T, N);
      let s = 0;
      for (let i = 0; i < N.length; i += 3) s += sl([N[i], N[i + 1], N[i + 2]], nar);
      s = s < 0 ? -1 : 1;
      for (let i = 0; i <= M; i++) for (let j = 0; j <= K; j++) {
        const a = (i * (K + 1) + j) * 3, X = [P[a], P[a + 1], P[a + 2]], n = nor([0, 1, 2].map((k) => N[a + k] * s * (1 - my) + kup[k] * my));
        F.p.push(...X);
        F.n.push(...n);
        F.c.push(...col(i / M, j / K, X), al);
        F.uv.push(i / M, j / K);
      }
      for (let t = 0; t < T.length; t += 3) tri(F, base + T[t], base + T[t + 1], base + T[t + 2]);
    };
    const bazis = (d) => {
      const u = nor(kr([0.02, 1, 0.01], d));
      return [u, kr(d, u), d];
    }, tochka = (C, E, a, b, h) => [0, 1, 2].map((k) => C[k] + E[0][k] * a + E[1][k] * b + E[2][k] * h);
    const list = (C, yaw, len, wid, vv, svis, c0, c1, kup, prav = (X) => X) => {
      const co = Math.cos(yaw), si = Math.sin(yaw), vl = R() * 6, os = (t) => {
        const a = vv - svis * t * t, l = len * t;
        return [l * Math.cos(a), l * Math.sin(a)];
      };
      loskut(
        5,
        4,
        (t, v) => {
          const q = v * 2 - 1, w = wid * Math.pow(Math.sin(Math.PI * Math.pow(t * 0.94 + 0.05, 0.72)), 0.8), [d, h] = os(t), sk = 0.38 * w * Math.abs(q) + 0.1 * w * Math.sin(t * 9 + vl) * Math.abs(q);
          return prav([C[0] + co * d - si * q * w, C[1] + h + sk, C[2] + si * d + co * q * w]);
        },
        (t, v) => {
          const q = Math.abs(v * 2 - 1);
          return sc(mx(c0, c1, 0.15 + 0.85 * t), (q < 0.1 ? 1.22 : 0.88 + 0.16 * q) * (0.42 + 0.58 * cl(t * 1.7)));
        },
        [0, 1, 0],
        kup,
        0.35,
        0.7
      );
    };
    const stebel = (a, b, r, col) => {
      const d = nor([0, 1, 2].map((k) => b[k] - a[k])), E = bazis(d), g = R2(-0.012, 0.012);
      loskut(4, 5, (t, v) => {
        const w = v * TAU, i = g * Math.sin(t * Math.PI);
        return [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t + (E[0][k] * Math.cos(w) + E[1][k] * Math.sin(w)) * r + E[0][k] * i);
      }, (t) => sc(col, 0.55 + 0.5 * t), [0, 0, -1], [0, 0.4, -0.9], 0.6);
    };
    const petuniya = (C, d, r, col, gor) => {
      const E = bazis(d), f = R() * 6, vz = R2(0.85, 1.1);
      loskut(
        6,
        25,
        (t, v) => {
          const a = v * TAU, lop = 0.88 + 0.12 * Math.pow(Math.abs(Math.cos((a + f) * 2.5)), 0.7), q = r * Math.pow(t, 1.05) * (1 + (lop - 1) * t), h = r * (-0.62 * Math.pow(1 - t, 1.7) * vz - 0.1 * Math.pow(t, 6) + 0.09 * t * t * Math.sin(a * 5 + f * 2));
          return tochka(C, E, Math.cos(a) * q, Math.sin(a) * q, h + r * 0.25);
        },
        (t, v) => {
          const zh = Math.pow(Math.abs(Math.cos((v * TAU + f) * 2.5)), 14), k = t < 0.18 ? 0 : cl((t - 0.18) / 0.42);
          return sc(mx(gor, col, k), (0.45 + 0.6 * cl(t * 1.25)) * (1 - 0.22 * zh * (1 - t * 0.5)) * (t > 0.9 ? 1.12 : 1));
        },
        d,
        d,
        0.15
      );
    };
    const romashka = (C, d, r, col, ser) => {
      const E = bazis(d), n = 11, kv = nor([d[0], d[1] + 0.9, d[2]]);
      for (let ryad = 0; ryad < 2; ryad++) for (let k = 0; k < n; k++) {
        const a = (k + ryad * 0.5) / n * TAU + R2(-0.07, 0.07), ca = Math.cos(a), sa = Math.sin(a), L = r * R2(0.88, 1.06) * (ryad ? 0.9 : 1), w = r * 0.17, pod = R2(0.05, 0.22) + ryad * 0.16;
        loskut(4, 2, (t, v) => {
          const q = (v * 2 - 1) * w * Math.pow(Math.sin(Math.PI * (0.13 + 0.8 * t)), 0.55), l = r * 0.16 + (L - r * 0.16) * t;
          return tochka(C, E, ca * l - sa * q, sa * l + ca * q, r * (pod * Math.sin(t * 2.2) - 0.16 * t * t) + Math.abs(v * 2 - 1) * w * 0.35);
        }, (t, v) => sc(col, (0.52 + 0.5 * cl(t * 1.8)) * (Math.abs(v - 0.5) < 0.1 ? 0.88 : 1.03) * (ryad ? 1 : 0.86)), d, kv, 0.6);
      }
      loskut(4, 12, (t, v) => {
        const a = v * TAU, q = Math.sin(t * 1.57) * r * 0.27;
        return tochka(C, E, Math.cos(a) * q, Math.sin(a) * q, r * (0.12 + 0.2 * Math.cos(t * 1.57)) + r * 0.012 * Math.sin(v * 75 + t * 20));
      }, (t, v) => sc(ser, (1.08 - 0.45 * t * t) * (0.9 + 0.14 * Math.sin(v * 75 + t * 20))), d, d, 0.1);
    };
    const geran = (C, d, r, col) => {
      const E = bazis(nor([d[0] * 0.7, d[1] + 0.45, d[2] * 0.8])), n = 15, U = E[2], sv = mx(col, [1, 0.8, 0.72], 0.3), t0 = (a, b, h) => tochka(C, E, a, b, h);
      loskut(4, 9, (t, v) => {
        const q = Math.sin(t * 2.2) * r * 0.62;
        return t0(Math.cos(v * TAU) * q, Math.sin(v * TAU) * q, Math.cos(t * 2.2) * r * 0.34 - r * 0.08);
      }, () => [0.1, 0.17, 0.05], U, U, 0.3);
      for (let k = 0; k < n; k++) {
        const f0 = (k + 0.3) / n, h = 1 - f0 * 1.12, q = Math.sqrt(Math.max(0, 1 - h * h)), a = k * 2.39996 + R2(-0.25, 0.25), rs = r * R2(0.84, 1.16), S = t0(q * Math.cos(a) * rs * 1.1, q * Math.sin(a) * rs * 1.1, h * rs * 0.66), nn = nor([0, 1, 2].map((e) => (E[0][e] * Math.cos(a) + E[1][e] * Math.sin(a)) * (q * 0.95 + R2(-0.22, 0.22)) + U[e] * (h * 0.8 + 0.35) + d[e] * 0.35)), G = bazis(nn), rr = r * R2(0.46, 0.58), f = R() * 6, ton = R2(0.84, 1.1) * (0.74 + 0.26 * cl(h + 0.4));
        if (k % 3 === 1) stebel(t0(0, 0, -r * 0.45), S, 22e-4, [0.28, 0.42, 0.15]);
        for (let j = 0; j < 5; j++) {
          const b = j / 5 * TAU + f, cb = Math.cos(b), sb = Math.sin(b), L = rr * R2(0.9, 1.08);
          loskut(4, 2, (t, v) => {
            const u = v * 2 - 1, w = u * rr * 0.4 * Math.pow(Math.sin(Math.PI * (0.06 + 0.76 * t)), 0.75), l = L * (0.04 + 0.96 * t) * (1 - 0.1 * u * u * t);
            return tochka(S, G, cb * l - sb * w, sb * l + cb * w, rr * (0.42 * t - 0.4 * t * t) + Math.abs(u) * rr * 0.07);
          }, (t, v) => sc(mx(col, sv, cl(t * 1.5 - 0.35)), ton * (0.4 + 0.72 * cl(t * 1.7)) * (Math.abs(v - 0.5) < 0.1 ? 0.9 : 1.04)), nn, nor([nn[0], nn[1] + 0.5, nn[2]]), 0.3);
        }
        loskut(2, 5, (t, v) => {
          const m = Math.sin(t * 1.57) * rr * 0.13;
          return tochka(S, G, Math.cos(v * TAU) * m, Math.sin(v * TAU) * m, rr * (0.1 + 0.1 * Math.cos(t * 1.57)));
        }, () => [0.96, 0.86, 0.55], nn, nn, 0.2);
      }
      for (let k = 0; k < 4; k++) {
        const a = k * 1.6 + R2(0, 0.8), P = t0(Math.cos(a) * r * 1.02, Math.sin(a) * r * 1.02, -r * R2(0.28, 0.5));
        stebel(t0(0, 0, -r * 0.35), P, 2e-3, [0.3, 0.45, 0.17]);
        buton(P, nor([Math.cos(a) * 0.5 * E[0][0] + d[0], -0.35, d[2]]), r * 0.13, col);
      }
    };
    const buton = (C, d, r, col) => {
      const E = bazis(d);
      loskut(5, 8, (t, v) => {
        const a = v * TAU + t * 1.2, q = r * Math.pow(Math.sin(Math.PI * (0.06 + 0.92 * t)), 0.8) * (1 - 0.35 * t);
        return tochka(C, E, Math.cos(a) * q, Math.sin(a) * q, r * (t * 2.6 - 0.6));
      }, (t, v) => sc(mx([0.3, 0.46, 0.18], col, cl(t * 3 - 1)), 0.7 + 0.35 * t + 0.1 * Math.sin(v * 25)), E[0], d, 0);
    };
    const KRAS = [0.86, 0.13, 0.1], ROZ = [0.94, 0.38, 0.55], FIOL = [0.5, 0.22, 0.74], BEL = [0.98, 0.95, 0.88], ZHEL = [1, 0.84, 0.22], Z0 = [0.1, 0.2, 0.06], Z1 = [0.34, 0.55, 0.17], Z2 = [0.45, 0.6, 0.22], DER = [0.92, 0.66, 0.42], TEM = [0.66, 0.44, 0.28];
    const yashchik = (cx, cz, w, nab, zad) => {
      const D = 0.29, hx = w / 2, hz = D / 2, y0 = 0.035;
      for (let q = 0; q < 2; q++) {
        const y = y0 + 0.052 + q * 0.099;
        for (const s of [-1, 1]) {
          doska([cx + R2(-5e-3, 5e-3), y + R2(-2e-3, 2e-3), cz + s * (hz - 0.012 + (q ? 2e-3 : -2e-3))], [hx - 0.012 + R2(-4e-3, 6e-3), 0.0465, 0.012], 0, DER, { nk: R2(-0.01, 0.01) });
          doska([cx + s * (hx - 0.012), y, cz], [0.012, 0.0465, hz - 0.018], 2, DER, { nk: 0 });
        }
      }
      doska([cx, y0 + 0.09, cz], [hx - 0.03, 0.085, hz - 0.03], 0, [0.1, 0.065, 0.04], { kriv: 0 });
      for (const a of [-1, 1]) for (const b of [-1, 1]) doska([cx + a * (hx - 0.01), 0.115 + R2(-4e-3, 6e-3), cz + b * (hz - 6e-3)], [0.025, 0.133, 0.021], 1, TEM, { r: 9e-3, nk: R2(-0.02, 0.02) });
      for (const s of [-1, 1]) {
        doska([cx, 0.246 + R2(-2e-3, 2e-3), cz + s * (hz + 1e-3)], [hx + 0.03, 0.0125, 0.026], 0, sc(DER, 1.12), { nk: R2(-8e-3, 8e-3) });
        doska([cx + s * (hx + 2e-3), 0.243, cz], [0.026, 0.0115, hz - 0.018], 2, sc(DER, 1.05));
      }
      doska([cx, y0 + 0.1, cz - hz - 8e-3], [0.028, 0.094, 9e-3], 1, TEM, { nk: R2(-0.02, 0.02) });
      for (const [dx, z] of [[-hx + 0.012, -hz - 0.028], [0, -hz - 0.018], [hx - 0.012, -hz - 0.028]]) for (const y of [0.085, 0.185]) gvozd(cx + dx + R2(-4e-3, 4e-3), y, cz + z, -1);
      const G = Array.from({ length: 12 }, () => [R2(-1, 1), R2(-1, 1), R2(4e-3, 0.014)]);
      loskut(34, 12, (u, v) => {
        const x = u * 2 - 1, z = v * 2 - 1;
        let h = 0.23 + 0.012 * (1 - x * x) * (1 - z * z) + 35e-4 * Math.sin(x * 61 + z * 13) * Math.cos(z * 23 - x * 17);
        for (const g of G) h += g[2] * Math.exp(-((x - g[0]) ** 2 * 30 + (z - g[1]) ** 2 * 6));
        return [cx + x * (hx - 0.02), h, cz + z * (hz - 0.02)];
      }, (u, v) => sc([0.17, 0.115, 0.075], 0.55 + 0.75 * Math.abs(Math.sin(u * 97 + v * 31) * Math.cos(v * 41 - u * 23))), [0, 1, 0], [0, 1, 0], 0.2);
      const verh = 0.235, NL = zad ? 84 : 104, VOR = nab.filter((q) => q[0] === "p").map(([, x, z, h, r, , nx, nz]) => [[cx + x * hx, verh + h + 0.028, cz + z * hz - 0.022], nor([nx, 0.62, nz]), r]);
      for (let k = 0; k < NL; k++) {
        const x = R2(-0.94, 0.94), z = R2(-0.85, 0.7);
        const kr1 = Math.max(Math.abs(x) ** 3, z < 0 ? Math.abs(z) ** 2 : 0), yaw = Math.atan2(z * 0.8 + R2(-0.5, 0.5) - 0.25, x * 1.1 + R2(-0.7, 0.7)), kup = nor([x * 0.7, 1, z * 0.7 - 0.25]), C = [cx + x * (hx - 0.05), verh + 0.012 + (1 - kr1) * R2(0, 0.085), cz + z * (hz - 0.035)], len = R2(0.07, 0.115), wid = R2(0.022, 0.036), vv = R2(0.15, 1) * (1 - kr1 * 0.6), svis = R2(0.7, 1.5) + kr1 * 0.7, c1 = R() < 0.5 ? Z1 : Z2;
        const vCvetke = [0.25, 0.45, 0.65, 0.85, 1].some((t) => {
          const a = vv - svis * t * t, l = len * t, X = [C[0] + Math.cos(yaw) * l * Math.cos(a), C[1] + l * Math.sin(a) + wid * 0.2, C[2] + Math.sin(yaw) * l * Math.cos(a)];
          return VOR.some(([V, d, r]) => {
            const e = [0, 1, 2].map((k2) => X[k2] - V[k2]), h = sl(e, d);
            return h > -0.65 * r && h < 1.3 * r && Math.hypot(...e.map((v, k2) => v - d[k2] * h)) < r * (h > -0.15 * r ? 1 : 0.6) + wid * 0.6;
          });
        });
        if (vCvetke) continue;
        list(C, yaw, len, wid, vv, svis, Z0, c1, kup, (X) => X[1] > 0.262 ? X : [Math.max(cx - hx + 0.03, Math.min(cx + hx - 0.03, X[0])), X[1], Math.max(cz - hz + 0.03, Math.min(cz + hz - 0.03, X[2]))]);
      }
      if (!zad) for (const x0 of [R2(-0.8, -0.6), R2(-0.25, 0), R2(0.45, 0.75)]) {
        const len = R2(0.055, 0.165), nl = Math.round(3 + len * 28), f = R() * 6, os = (t) => [cx + x0 * hx + 0.02 * Math.sin(t * 4 + f), verh + 0.045 * Math.sin(Math.min(1, t * 2.2) * 2.4) - Math.max(0, t - 0.38) * len * 1.62, cz - hz + 0.02 - 0.075 * cl(t * 2.4)];
        for (let i = 0; i < 4; i++) stebel(os(i / 4), os((i + 1) / 4), 32e-4, [0.26, 0.4, 0.14]);
        for (let i = 1; i <= nl; i++) {
          const q = os(i / nl), s = i % 2 ? 1 : -1;
          list(q, -Math.PI / 2 + s * R2(0.55, 1.05), R2(0.036, 0.052), R2(0.013, 0.018), 0.25, 1.4, sc(Z0, 1.4), Z2, [s * 0.3, 0.5, -0.8]);
        }
      }
      nab.forEach(([vid, x, z, h, r, col, nx, nz], k) => {
        const V = [cx + x * hx, verh + h + (vid === "p" ? 0.028 : 0.02), cz + z * hz - (vid === "p" ? 0.022 : 0)], d = nor([nx + R2(-0.08, 0.08), 0.62, nz + R2(-0.08, 0.08)]), niz = [cx + x * hx * 0.8, verh - 0.01, cz + z * hz * 0.55], S = [0, 1, 2].map((e) => V[e] - d[e] * r * 0.35);
        stebel(niz, S, 42e-4, [0.3, 0.46, 0.17]);
        if (vid === "g") geran(V, d, r, col);
        else if (vid === "p") petuniya(V, d, r, col, col === BEL ? [0.62, 0.66, 0.22] : sc(col, 0.28));
        else if (vid === "r") romashka(V, d, r, col, ZHEL);
        else buton(V, d, r, col);
      });
    };
    const NAB = [
      [["g", -0.7, 0.05, 0.125, 0.056, KRAS, -0.15, -0.55], ["p", -0.36, -0.62, 0.07, 0.058, FIOL, -0.1, -1.05], ["r", -0.1, 0.15, 0.15, 0.056, BEL, 0.05, -0.7], ["p", 0.16, -0.7, 0.05, 0.054, ROZ, 0.25, -1.15], ["g", 0.44, 0, 0.115, 0.053, KRAS, 0.2, -0.6], ["r", 0.8, -0.35, 0.09, 0.052, ZHEL, 0.55, -0.8], ["p", -0.92, -0.45, 0.045, 0.046, ROZ, -0.65, -0.8], ["b", 0.24, 0.3, 0.165, 0.014, KRAS, 0.1, -0.2], ["b", 0.63, -0.55, 0.075, 0.013, FIOL, 0.3, -0.7]],
      [["r", -0.78, -0.25, 0.105, 0.056, BEL, -0.35, -0.75], ["g", -0.42, 0.1, 0.13, 0.056, ROZ, -0.05, -0.55], ["p", -0.16, -0.7, 0.055, 0.057, KRAS, -0.15, -1.1], ["r", 0.18, 0.05, 0.145, 0.052, ZHEL, 0.05, -0.75], ["p", 0.42, -0.62, 0.062, 0.058, FIOL, 0.15, -1.05], ["g", 0.72, 0, 0.112, 0.055, KRAS, 0.3, -0.55], ["p", 0.95, -0.4, 0.04, 0.044, BEL, 0.75, -0.75], ["b", -0.62, 0.3, 0.16, 0.014, ROZ, -0.15, -0.2], ["b", 0.02, -0.4, 0.095, 0.013, BEL, 0.1, -0.6]]
    ];
    const HX = 0.8, HZ = 1.28;
    yashchik(-HX, -HZ, 0.72, NAB[0], 0);
    yashchik(HX, -HZ, 0.72, NAB[1], 0);
    yashchik(-HX, HZ, 0.6, NAB[1].slice(0, 7).map((q) => [q[0], -q[1], ...q.slice(2, 6), -q[6], q[7]]), 1);
    yashchik(HX, HZ, 0.6, NAB[0].slice(0, 7).map((q) => [q[0], -q[1], ...q.slice(2, 6), -q[6], q[7]]), 1);
    const zam = (m, v) => {
      const g = m.geometry;
      new B.Geometry("mult-cvety-" + m.name, scene, v).applyToMesh(m);
      m.releaseSubMeshes();
      new B.SubMesh(0, 0, m.getTotalVertices(), 0, m.getTotalIndices(), m);
      if (g && g !== m.geometry) g.dispose();
      m.refreshBoundingInfo();
    };
    for (const [m, b] of [[mW, W], [mF, F]]) {
      const v = new B.VertexData();
      v.positions = b.p;
      v.normals = b.n;
      v.colors = b.c;
      v.uvs = b.uv;
      v.indices = b.I;
      zam(m, v);
      snyat.push(() => zam(m, b.V0));
    }
    MP.stat.cvety = [W.I.length / 3, F.I.length / 3];
    const gx = mW.position.x, gy = mW.position.y;
    let ubrano = 0;
    for (const m of scene.meshes) {
      if (!/^path-decor-veg/.test(m.name) || !m.geometry) continue;
      const bb = (m.computeWorldMatrix(true), m.getBoundingInfo().boundingBox);
      if (bb.maximumWorld.x < gx - 1.2 || bb.minimumWorld.x > gx + 1.2 || bb.maximumWorld.z < HZ - 0.2) continue;
      const P = m.getVerticesData("position"), I0 = m.getIndices(), w = m.getWorldMatrix(), n = P.length / 3, r = new Int32Array(n), v = new B.Vector3(), kor = (i) => {
        while (r[i] !== i) i = r[i] = r[r[i]];
        return i;
      };
      for (let i = 0; i < n; i++) r[i] = i;
      for (let t = 0; t < I0.length; t += 3) {
        const q = kor(I0[t]);
        r[kor(I0[t + 1])] = q;
        r[kor(I0[t + 2])] = q;
      }
      const von = /* @__PURE__ */ new Set();
      for (let i = 0; i < n; i++) {
        B.Vector3.TransformCoordinatesFromFloatsToRef(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], w, v);
        if (Math.abs(Math.abs(v.x - gx) - HX) < 0.36 && Math.abs(v.z - HZ) < 0.2 && v.y > gy + 0.03 && v.y < gy + 0.55) von.add(kor(i));
      }
      if (!von.size) continue;
      const I1 = I0.slice();
      for (let t = 0; t < I1.length; t += 3) if (von.has(kor(I1[t]))) {
        I1[t + 1] = I1[t + 2] = I1[t];
        ubrano++;
      }
      m.updateIndices(I1);
      snyat.push(() => m.updateIndices(I0));
    }
    MP.stat.cvetyKust = ubrano;
  });
})();
