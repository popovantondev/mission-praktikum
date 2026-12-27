"use strict";
(function() {
  const MP = window.MPMult;
  if (!MP) return;
  const G = { x: -4.7, z: 1.72, f: 0.3, W: 1.5, H: 1.55, T: 2.45, D: 2, RA: 0.58, YA: 0.6 };
  const cf = Math.cos(G.f), sf = Math.sin(G.f), mir = (x, z) => [G.x + x * cf - z * sf, G.z + x * sf + z * cf], nazad = (X, Z) => {
    const a = X - G.x, b = Z - G.z;
    return [a * cf + b * sf, -a * sf + b * cf];
  };
  const p0 = mir(0.1, 0.8), PUT = [p0, [p0[0] + sf * 2.3, p0[1] - cf * 2.3], [-3.85, 0], [-2.5, 0]];
  MP.dom = { G, PUT, mir };
  MP.ustanovki.push(({ B, scene, gfx, est, ctx, snyat }) => {
    if (!est("dom")) return;
    const gh = ctx.groundHeight, TAU = 6.283185, PI = Math.PI, cl = (v) => v < 0 ? 0 : v > 1 ? 1 : v, mix = (a, b2, t) => a + (b2 - a) * t;
    let seed = 90211;
    const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, R2 = (a, b2) => a + (b2 - a) * R();
    const N = 1024, cv = () => {
      const c2 = document.createElement("canvas");
      c2.width = c2.height = N;
      return c2.getContext("2d", { willReadFrequently: true });
    }, c = cv(), h = cv(), ser = (v) => {
      v = Math.round(cl(v) * 255);
      return `rgb(${v},${v},${v})`;
    };
    const rgb = (a, k = 1) => `rgb(${a.map((v) => Math.round(cl(v * k) * 255)).join()})`;
    const pyatna = (x, y, w, H2, n, r0, r1, al, cveta) => {
      for (const q of [c]) {
        q.save();
        q.beginPath();
        q.rect(x, y, w, H2);
        q.clip();
        for (let i = 0; i < n; i++) {
          const X = x + R() * w, Y = y + R() * H2, r = R2(r0, r1), g = q.createRadialGradient(X, Y, 0, X, Y, r), t = cveta[Math.floor(R() * cveta.length)];
          g.addColorStop(0, `rgba(${t},${al * R2(0.5, 1)})`);
          g.addColorStop(1, `rgba(${t},0)`);
          q.fillStyle = g;
          q.fillRect(X - r, Y - r, 2 * r, 2 * r);
        }
        q.restore();
      }
    };
    const zerno = (x, y, w, H2, n, al, dh) => {
      for (let i = 0; i < n; i++) {
        const X = x + R() * w, Y = y + R() * H2, r = R2(0.6, 2.2), t = R() < 0.55;
        c.fillStyle = t ? `rgba(20,8,4,${al})` : `rgba(255,225,190,${al * 0.8})`;
        c.fillRect(X, Y, r, r);
        h.fillStyle = t ? `rgba(0,0,0,${dh})` : `rgba(255,255,255,${dh * 0.6})`;
        h.fillRect(X, Y, r, r);
      }
    };
    c.fillStyle = "rgb(150,128,104)";
    c.fillRect(0, 0, 640, 640);
    h.fillStyle = ser(0.22);
    h.fillRect(0, 0, 640, 640);
    for (const q of [c, h]) {
      q.save();
      q.beginPath();
      q.rect(0, 0, 640, 640);
      q.clip();
      q.scale(0.8, 0.8);
    }
    for (let j = 0; j < 25; j++) for (let i = -1; i < 11; i++) {
      const x = i * 80 + j % 2 * 40, y = j * 32, d = () => R2(-1.6, 1.6), t = R(), k = R2(0.74, 1.16), col = t < 0.12 ? [0.33, 0.165, 0.135] : t < 0.28 ? [0.6, 0.36, 0.26] : [0.5, 0.245, 0.18], P = [[x + 3 + d(), y + 3 + d()], [x + 77 + d(), y + 3 + d()], [x + 77 + d(), y + 29 + d()], [x + 3 + d(), y + 29 + d()]];
      for (const [q, s] of [[c, rgb(col, k)], [h, ser(R2(0.62, 0.86))]]) {
        q.fillStyle = s;
        q.strokeStyle = s;
        q.lineJoin = "round";
        q.lineWidth = 2;
        q.beginPath();
        P.forEach((p, e) => e ? q.lineTo(...p) : q.moveTo(...p));
        q.closePath();
        q.fill();
        q.stroke();
      }
      c.fillStyle = "rgba(255,205,165,0.20)";
      c.fillRect(x + 5, y + 3, 70, 2);
      c.fillStyle = "rgba(30,8,4,0.28)";
      c.fillRect(x + 5, y + 27, 70, 3);
      if (R() < 0.16) {
        const X = x + R2(8, 66), r = R2(4, 9);
        c.fillStyle = "rgba(60,24,16,0.55)";
        h.fillStyle = ser(0.35);
        for (const q of [c, h]) {
          q.beginPath();
          q.ellipse(X, y + (R() < 0.5 ? 4 : 28), r, r * 0.55, 0, 0, TAU);
          q.fill();
        }
      }
    }
    c.restore();
    h.restore();
    pyatna(0, 0, 640, 640, 60, 30, 110, 0.22, ["40,16,10", "225,150,110", "70,60,40"]);
    zerno(0, 0, 640, 640, 9e3, 0.16, 0.1);
    for (let i = 0; i < 46; i++) {
      const x = R() * 640, y = R() * 260, L = R2(60, 240), g = c.createLinearGradient(0, y, 0, y + L);
      g.addColorStop(0, "rgba(34,18,12,0.24)");
      g.addColorStop(1, "rgba(34,18,12,0)");
      c.fillStyle = g;
      c.fillRect(x, y, R2(3, 14), L);
    }
    c.fillStyle = "rgb(176,164,144)";
    c.fillRect(0, 640, 512, 384);
    h.fillStyle = ser(0.6);
    h.fillRect(0, 640, 512, 384);
    pyatna(0, 640, 512, 384, 120, 14, 70, 0.3, ["96,86,72", "226,214,190", "120,112,84", "150,128,100"]);
    for (let i = 0; i < 260; i++) {
      const x = R() * 512, y = 640 + R() * 384, r = R2(2, 9);
      h.fillStyle = `rgba(${R() < 0.6 ? "0,0,0" : "255,255,255"},0.16)`;
      h.beginPath();
      h.ellipse(x, y, r, r * R2(0.4, 1), R() * 3, 0, TAU);
      h.fill();
      c.fillStyle = "rgba(70,60,48,0.16)";
      c.beginPath();
      c.ellipse(x, y, r, r * 0.6, R() * 3, 0, TAU);
      c.fill();
    }
    zerno(0, 640, 512, 384, 5e3, 0.16, 0.14);
    c.fillStyle = "rgb(158,66,44)";
    c.fillRect(640, 0, 384, 256);
    h.fillStyle = ser(0.6);
    h.fillRect(640, 0, 384, 256);
    pyatna(640, 0, 384, 256, 80, 12, 60, 0.32, ["90,26,18", "226,120,74", "120,90,56"]);
    zerno(640, 0, 384, 256, 4500, 0.18, 0.14);
    c.fillStyle = "rgb(132,96,62)";
    c.fillRect(640, 256, 384, 256);
    h.fillStyle = ser(0.6);
    h.fillRect(640, 256, 384, 256);
    for (let i = 0; i < 420; i++) {
      const y = 256 + R() * 256, x = 640 + R() * 300, L = R2(40, 300), t = R() < 0.6;
      for (const [q, s] of [[c, t ? `rgba(52,32,18,${R2(0.12, 0.42)})` : `rgba(214,170,118,${R2(0.08, 0.25)})`], [h, t ? "rgba(0,0,0,0.22)" : "rgba(255,255,255,0.12)"]]) {
        q.strokeStyle = s;
        q.lineWidth = R2(0.6, 2.2);
        q.beginPath();
        q.moveTo(x, y);
        q.quadraticCurveTo(x + L / 2, y + R2(-4, 4), Math.min(1024, x + L), y + R2(-2, 2));
        q.stroke();
      }
    }
    c.fillStyle = "rgb(150,146,144)";
    c.fillRect(512, 640, 512, 384);
    h.fillStyle = ser(0.6);
    h.fillRect(512, 640, 512, 384);
    pyatna(512, 640, 512, 384, 90, 10, 60, 0.3, ["70,66,68", "220,214,206", "150,96,60"]);
    zerno(512, 640, 512, 384, 4e3, 0.16, 0.1);
    c.fillStyle = "rgb(150,146,144)";
    c.fillRect(640, 512, 384, 128);
    h.fillStyle = ser(0.6);
    h.fillRect(640, 512, 384, 128);
    const A = c.getImageData(0, 0, N, N).data, Hd = h.getImageData(0, 0, N, N).data, Nn = new Uint8Array(N * N * 4), at = (x, y) => Hd[(Math.min(N - 1, Math.max(0, y)) * N + Math.min(N - 1, Math.max(0, x))) * 4] / 255;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const a = (at(x - 1, y) - at(x + 1, y)) * 1.7, b2 = (at(x, y - 1) - at(x, y + 1)) * 1.7, l = Math.hypot(a, b2, 1), k = (y * N + x) * 4;
      Nn[k] = (a / l * 0.5 + 0.5) * 255;
      Nn[k + 1] = (b2 / l * 0.5 + 0.5) * 255;
      Nn[k + 2] = (1 / l * 0.5 + 0.5) * 255;
      Nn[k + 3] = 255;
    }
    const tex = (d, im) => {
      const t = B.RawTexture.CreateRGBATexture(new Uint8Array(d.buffer.slice(0)), N, N, scene, true, false, B.Texture.TRILINEAR_SAMPLINGMODE);
      t.name = im;
      t.wrapU = t.wrapV = B.Texture.CLAMP_ADDRESSMODE;
      t.anisotropicFilteringLevel = 8;
      return t;
    };
    const mt = new B.StandardMaterial("mult-dom", scene);
    mt.specularColor = new B.Color3(0, 0, 0);
    mt.diffuseTexture = tex(A, "mult-dom-c");
    mt.bumpTexture = tex(Nn, "mult-dom-n");
    mt.backFaceCulling = false;
    const nov = () => ({ p: [], n: [], c: [], u: [], i: [] });
    let b = nov();
    const OB = { kir: [0, 0, 640, 640, 200], kam: [4, 644, 504, 376, 420], cher: [644, 4, 376, 248, 420], der: [644, 260, 376, 248, 260], zhel: [516, 644, 504, 376, 300] };
    const FAK = [[-1.16, 1.02], [1.16, 1.02]], teplo = (x, y, z) => {
      let t = 0;
      if (z < 0.12) for (const [a, e] of FAK) {
        const d = Math.hypot(x - a, y - e - 0.12, (z + 0.12) * 0.6);
        t += 0.95 * Math.exp(-d * d / 0.16);
      }
      if (z < 0.12) {
        const d = Math.abs(Math.hypot(x, Math.max(0, y - YA)) - RA);
        t += 0.4 * Math.exp(-d * d / 0.018);
      }
      if (z > 0.2) {
        const d = Math.hypot(x + 0.16, y - 0.6, (z - 1.45) * 0.8);
        t += 2.4 * Math.exp(-d * d / 0.42);
      }
      return t;
    };
    const vert = (x, y, z, nx, ny, nz, u, v, col) => {
      const w = mir(x, z), t = teplo(x, y, z), niz = 0.62 + 0.38 * cl((y + 0.02) / 0.45);
      b.p.push(w[0], y, w[1]);
      b.n.push(nx * cf - nz * sf, ny, nx * sf + nz * cf);
      b.u.push(u / N, v / N);
      b.c.push(col[0] * niz * (1 + 1.25 * t), col[1] * niz * (1 + 0.55 * t), col[2] * niz * (1 + 0.1 * t), 1);
      return b.p.length / 3 - 1;
    };
    const quad = (P, n, ob2, col, uv) => {
      const o = OB[ob2], id = P.map((q, e) => vert(...q, ...n, Math.min(o[0] + o[2] - 1, Math.max(o[0] + 1, o[0] + uv[e][0])), Math.min(o[1] + o[3] - 1, Math.max(o[1] + 1, o[1] + uv[e][1])), col));
      b.i.push(id[0], id[1], id[2], id[0], id[2], id[3]);
    };
    const brus = (C, X, Y, Z, ob2, col, fas = 0.018, vol = 0) => {
      const L = [X, Y, Z].map((a) => Math.hypot(...a)), E = [X, Y, Z].map((a, i) => a.map((v) => v / L[i])), o = OB[ob2], u0 = R(), v0 = R(), f = Math.min(fas, ...L.map((l) => l * 0.6)), T2 = (s, k) => [0, 1, 2].map((e) => C[e] + E[0][e] * s[0] * (L[0] - k[0]) + E[1][e] * s[1] * (L[1] - k[1]) + E[2][e] * s[2] * (L[2] - k[2]));
      const uvOf = (a, q, s) => {
        const [e, g] = a === 0 ? [2, 1] : a === 1 ? [0, 2] : [0, 1], M = o[4], w = L[e] * 2 * M, hh = L[g] * 2 * M, kx = Math.min(1, (o[2] - 4) / w), ky = Math.min(1, (o[3] - 4) / hh);
        return [u0 * (o[2] - w * kx) + (s[e] * 0.5 + 0.5) * w * kx, v0 * (o[3] - hh * ky) + (0.5 - s[g] * 0.5) * hh * ky];
      };
      const N3 = (v) => {
        const w = [0, 1, 2].map((e) => E[0][e] * v[0] + E[1][e] * v[1] + E[2][e] * v[2]), l = Math.hypot(...w) || 1;
        return w.map((q) => q / l);
      };
      for (let a = 0; a < 3; a++) for (const z of [-1, 1]) {
        const g = (a + 1) % 3, e = (a + 2) % 3, S = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([m, q]) => {
          const s = [0, 0, 0];
          s[a] = z;
          s[g] = m;
          s[e] = q;
          return s;
        }), nn = [0, 0, 0];
        nn[a] = z;
        const k = [f, f, f];
        k[a] = 0;
        quad(S.map((s) => T2(s, k)), N3(nn), ob2, col, S.map((s) => uvOf(a, 0, s)));
        for (const m of [-1, 1]) {
          const nf = [0, 0, 0];
          nf[a] = z;
          nf[g] = m;
          if (nf[a] === 0) continue;
          const ks = [f, f, f], s1 = [0, 0, 0], s2 = [0, 0, 0];
          s1[a] = s2[a] = z;
          s1[g] = s2[g] = m;
          s1[e] = -1;
          s2[e] = 1;
          const k1 = ks.slice(), k2 = ks.slice();
          k1[a] = 0;
          k2[g] = 0;
          quad([T2(s1, k1), T2(s2, k1), T2(s2, k2), T2(s1, k2)], N3(nf), ob2, col.map((v) => v * 1.1), [s1, s2, s2, s1].map((s) => uvOf(a, 0, s)));
        }
      }
    };
    const kor = (x, y, z, sx, sy, sz, ob2, col, f, r = 0) => {
      const q = Math.cos(r), s = Math.sin(r);
      brus([x, y, z], [sx / 2 * q, sx / 2 * s, 0], [-sy / 2 * s, sy / 2 * q, 0], [0, 0, sz / 2], ob2, col, f);
    };
    const obruch = (x, y, z, r, w, ob2, col, S = 28) => {
      const o = OB[ob2], K = 8, b0 = b.p.length / 3;
      for (let i = 0; i <= S; i++) for (let k = 0; k <= K; k++) {
        const a = i / S * TAU, e = k / K * TAU, q = r + w * Math.cos(e);
        vert(x + Math.cos(a) * q, y + Math.sin(a) * q, z + w * Math.sin(e), Math.cos(a) * Math.cos(e), Math.sin(a) * Math.cos(e), Math.sin(e), o[0] + 10 + i / S * 300, o[1] + 10 + k / K * 40, col.map((v) => v * (0.75 + 0.35 * Math.max(0, Math.sin(a) * Math.cos(e)))));
      }
      for (let i = 0; i < S; i++) for (let k = 0; k < K; k++) {
        const g = b0 + i * (K + 1) + k;
        b.i.push(g, g + 1, g + K + 1, g + 1, g + K + 2, g + K + 1);
      }
    };
    const disk = (x, y, z, r, ob2, col, kr2 = 0.7, S = 28) => {
      const o = OB[ob2], b0 = b.p.length / 3;
      vert(x, y, z, 0, 0, -1, o[0] + 180, o[1] + 180, col);
      for (let i = 0; i <= S; i++) {
        const a = i / S * TAU;
        vert(x + Math.cos(a) * r, y + Math.sin(a) * r, z, 0, 0, -1, o[0] + 180 + Math.cos(a) * r * 150, o[1] + 180 + Math.sin(a) * r * 150, col.map((v) => v * kr2));
      }
      for (let i = 1; i <= S; i++) b.i.push(b0, b0 + i, b0 + i + 1);
    };
    const valik = (x0, y0, z0, x1, y1, z1, r0, r1, ob2, col, S = 12) => {
      const o = OB[ob2], d = [x1 - x0, y1 - y0, z1 - z0], l = Math.hypot(...d), D2 = d.map((v) => v / l), up = Math.abs(D2[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], U = [D2[1] * up[2] - D2[2] * up[1], D2[2] * up[0] - D2[0] * up[2], D2[0] * up[1] - D2[1] * up[0]], ul = Math.hypot(...U), u = U.map((v) => v / ul), w = [u[1] * D2[2] - u[2] * D2[1], u[2] * D2[0] - u[0] * D2[2], u[0] * D2[1] - u[1] * D2[0]], b0 = b.p.length / 3;
      for (let j = 0; j < 2; j++) for (let i = 0; i <= S; i++) {
        const a = i / S * TAU, n = [0, 1, 2].map((e) => u[e] * Math.cos(a) + w[e] * Math.sin(a)), r = j ? r1 : r0;
        vert((j ? x1 : x0) + n[0] * r, (j ? y1 : y0) + n[1] * r, (j ? z1 : z0) + n[2] * r, ...n, o[0] + 10 + i / S * 60, o[1] + 10 + j * Math.min(300, l * 250), col);
      }
      for (let i = 0; i < S; i++) {
        const g = b0 + i;
        b.i.push(g, g + 1, g + S + 1, g + 1, g + S + 2, g + S + 1);
      }
    };
    const shest = (r, zub, w, col) => {
      const S = zub * 4;
      for (let i = 0; i < zub; i++) {
        const a = i / zub * TAU;
        brus([Math.cos(a) * r * 1.06, Math.sin(a) * r * 1.06, 0], [Math.cos(a) * r * 0.12, Math.sin(a) * r * 0.12, 0], [-Math.sin(a) * r * 0.1, Math.cos(a) * r * 0.1, 0], [0, 0, w / 2], "zhel", col, 6e-3);
      }
      obruch(0, 0, 0, r * 0.86, r * 0.13, "zhel", col, S > 40 ? 40 : S);
      for (let i = 0; i < 5; i++) {
        const a = i / 5 * TAU;
        brus([Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, 0], [Math.cos(a) * r * 0.38, Math.sin(a) * r * 0.38, 0], [-Math.sin(a) * r * 0.065, Math.cos(a) * r * 0.065, 0], [0, 0, w * 0.32], "zhel", col, 5e-3);
      }
      obruch(0, 0, 0, r * 0.15, r * 0.09, "zhel", col.map((v) => v * 1.2), 16);
    };
    const { W, H, T, D, RA, YA } = G, kon = (x) => T - (T - H) * Math.abs(x) / W, arka = (x) => Math.abs(x) >= RA ? -0.25 : YA + Math.sqrt(Math.max(0, RA * RA - x * x)), KIR = [1, 1, 1];
    {
      const X = [-W, -1.2, -0.9, -RA];
      for (let i = 1; i < 24; i++) X.push(-RA * Math.cos(i / 24 * PI));
      X.push(RA, 0.9, 1.2, W);
      const uv = (x, y) => [(x + W) * 200, (T - y) * 200];
      for (let i = 0; i + 1 < X.length; i++) {
        const x0 = X[i], x1 = X[i + 1], v = Math.abs(x0 + x1) / 2 < RA, y0 = v ? arka(x0) : -0.25, y1 = v ? arka(x1) : -0.25, K = 7;
        const m0 = v && Math.abs(x0) >= RA - 1e-6 ? YA : y0, m1 = v && Math.abs(x1) >= RA - 1e-6 ? YA : y1;
        for (let k = 0; k < K; k++) {
          const P = [[x0, mix(m0, kon(x0), k / K), 0], [x1, mix(m1, kon(x1), k / K), 0], [x1, mix(m1, kon(x1), (k + 1) / K), 0], [x0, mix(m0, kon(x0), (k + 1) / K), 0]];
          quad(P, [0, 0, -1], "kir", KIR, P.map((p) => uv(p[0], p[1])));
        }
      }
    }
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
      const y0 = mix(-0.25, H, k / 4), y1 = mix(-0.25, H, (k + 1) / 4), q = [[s * W, y0, 0], [s * W, y0, D], [s * W, y1, D], [s * W, y1, 0]];
      quad(q, [s, 0, 0], "kir", [0.96, 0.96, 0.96], q.map((p) => [p[2] * 200 + 60, (T - p[1]) * 200]));
    }
    const TEM = [0.2, 0.15, 0.13];
    {
      const q = [[-W, -0.2, D], [W, -0.2, D], [W, H - 0.05, D], [-W, H - 0.05, D]];
      quad(q, [0, 0, -1], "kir", TEM, q.map((p) => [(p[0] + W) * 200, (T - p[1]) * 200]));
      for (const s of [-1, 1]) {
        const e = [[s * (W - 0.05), -0.1, 0.24], [s * (W - 0.05), -0.1, D], [s * (W - 0.05), H, D], [s * (W - 0.05), H, 0.24]];
        quad(e, [-s, 0, 0], "kir", TEM, e.map((p) => [p[2] * 200, (T - p[1]) * 200]));
      }
      quad([[-W, 6e-3, 0], [W, 6e-3, 0], [W, 6e-3, D], [-W, 6e-3, D]], [0, 1, 0], "der", [0.1, 0.07, 0.05], [[0, 0], [40, 0], [40, 10], [0, 10]]);
      for (let i = 0; i < 16; i++) {
        const a = -W + i * 2 * W / 16, e = a + 2 * W / 16 - 0.012, k = R2(0.8, 1.15);
        for (let j = 0; j < 4; j++) {
          const z0 = j * D / 4, z1 = (j + 1) * D / 4;
          quad([[a, 0.012, z0], [e, 0.012, z0], [e, 0.012, z1], [a, 0.012, z1]], [0, 1, 0], "der", [0.36 * k, 0.27 * k, 0.19 * k], [[z0 * 170, i * 15], [z0 * 170, i * 15 + 14], [z1 * 170, i * 15 + 14], [z1 * 170, i * 15]]);
        }
      }
      const y = 1.52, t = [[-W, y, 0.1], [W, y, 0.1], [W, y, D], [-W, y, D]];
      quad(t, [0, -1, 0], "der", [0.18, 0.14, 0.11], t.map((p) => [(p[0] + W) * 120, p[2] * 120]));
    }
    {
      const S = 26, q = (i) => {
        const a = PI * i / S;
        return [-RA * Math.cos(a), YA + RA * Math.sin(a), Math.cos(a), -Math.sin(a)];
      };
      for (let i = 0; i < S; i++) {
        const a = q(i), e = q(i + 1);
        quad([[a[0], a[1], -0.05], [e[0], e[1], -0.05], [e[0], e[1], 0.26], [a[0], a[1], 0.26]], [(a[2] + e[2]) / 2, (a[3] + e[3]) / 2, 0], "kam", [0.62, 0.56, 0.5], [[i * 14, 4], [i * 14 + 14, 4], [i * 14 + 14, 120], [i * 14, 120]]);
      }
      for (const s of [-1, 1]) quad([[s * RA, -0.1, -0.05], [s * RA, YA, -0.05], [s * RA, YA, 0.26], [s * RA, -0.1, 0.26]], [-s, 0, 0], "kam", [0.6, 0.54, 0.48], [[0, 4], [280, 4], [280, 120], [0, 120]]);
    }
    const kamC = () => {
      const k = R2(0.86, 1.14);
      return [k * R2(1, 1.05), k, k * R2(0.9, 0.98)];
    };
    for (let i = 0; i < 13; i++) {
      const a = PI * (i + 0.5) / 13, r = RA + 0.115, q = i === 6 ? 1.18 : 1;
      brus([Math.cos(a) * r, YA + Math.sin(a) * r, -0.02], [Math.cos(a) * 0.118 * q, Math.sin(a) * 0.118 * q, 0], [-Math.sin(a) * 0.078, Math.cos(a) * 0.078, 0], [0, 0, 0.075 + R2(0, 0.012)], "kam", kamC(), 0.02);
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) kor(s * (RA + 0.115 + (i % 2 ? 0.02 : 0)), 0.02 + i * 0.158 + 0.02, -0.02, i % 2 ? 0.28 : 0.235, 0.15, 0.155 + R2(0, 0.02), "kam", kamC(), 0.02);
      for (let i = 0; i < 9; i++) {
        const d = i % 2;
        brus([s * (W - (d ? 0.1 : 0.15)), 0.05 + i * 0.172, d ? 0.13 : 0.09], [d ? 0.13 : 0.185, 0, 0], [0, 0.081, 0], [0, 0, d ? 0.185 : 0.125], "kam", kamC(), 0.018);
      }
      for (let i = 0; i < 3; i++) kor(s * (0.9 + i * 0.1 + 0), -0.02, -0.015, 0.3, 0.16, 0.1, "kam", kamC(), 0.02);
      for (let i = 0; i < 6; i++) brus([s * W, -0.01, 0.42 + i * 0.29], [0.05, 0, 0], [0, 0.1, 0], [0, 0, 0.14], "kam", kamC(), 0.02);
    }
    for (const s of [-1, 1]) {
      const a = 0.22, dx = -s * Math.sin(a) * 0, zz = (z) => [s * (RA + 0.03) - s * (z - 0.26) * 0.1, z];
      for (let i = 0; i < 4; i++) {
        const [x, z] = zz(0.33 + i * 0.135);
        brus([x, 0.52, z], [0.018, 0, 0], [0, 0.5 + 0.03 * (i % 2), 0], [0, 0, 0.062], "der", [0.55, 0.5, 0.46].map((v) => v * R2(0.8, 1.15)), 8e-3);
      }
      for (const y of [0.24, 0.8]) {
        const [x, z] = zz(0.53);
        brus([x - s * 0.024, y, z], [8e-3, 0, 0], [0, 0.028, 0], [0, 0, 0.26], "zhel", [0.22, 0.2, 0.2], 4e-3);
      }
    }
    const sv = 0.2, dl = Math.hypot(W + sv, (T - H) * (W + sv) / W), ug = Math.atan2(T - H, W), RY = 8, zK = 12;
    for (const s of [-1, 1]) {
      const E = [s * Math.cos(ug), -Math.sin(ug), 0], n = [s * Math.sin(ug), Math.cos(ug), 0];
      {
        const q = [[0, T + 0.02, -0.16], [E[0] * dl, T + 0.02 + E[1] * dl, -0.16], [E[0] * dl, T + 0.02 + E[1] * dl, D + 0.1], [0, T + 0.02, D + 0.1]];
        quad(q, n, "der", [0.35, 0.28, 0.22], [[0, 0], [370, 0], [370, 240], [0, 240]]);
      }
      for (let j = 0; j < RY; j++) for (let i = 0; i < zK; i++) {
        const u = (j + 0.5) / RY * dl, z = -0.13 + (i + 0.5 + (j % 2 ? 0.25 : -0.25)) * (D + 0.26) / zK, k = R2(0.7, 1.22), pod = 0.055 + R2(0, 0.01), na = 0.1;
        brus([E[0] * u + n[0] * pod, T + E[1] * u + n[1] * pod, z], [(E[0] + n[0] * na) * dl / RY * 0.6, (E[1] + n[1] * na) * dl / RY * 0.6, 0], [n[0] * 0.016, n[1] * 0.016, 0], [0, 0, (D + 0.26) / zK * 0.485], "cher", [k, k * R2(0.9, 1.08), k * R2(0.86, 1.05)], 0.01);
      }
      brus([E[0] * dl / 2, T - 0.035 + E[1] * dl / 2, -0.15], [E[0] * dl / 2, E[1] * dl / 2, 0], [n[0] * 0.062, n[1] * 0.062, 0], [0, 0, 0.022], "der", [0.78, 0.66, 0.55], 8e-3);
    }
    for (let i = 0; i < 8; i++) valik(0, T + 0.055, -0.17 + i * 0.285, 0, T + 0.065, 0.14 + i * 0.285, 0.075, 0.068, "cher", [0.95, 0.9, 0.9].map((v) => v * R2(0.82, 1.15)));
    kor(0.78, T - 0.02, 1.3, 0.3, 1, 0.3, "kir", [0.9, 0.9, 0.9], 0.01);
    kor(0.78, T + 0.5, 1.3, 0.4, 0.09, 0.4, "kam", kamC(), 0.02);
    kor(0.78, T + 0.58, 1.3, 0.24, 0.1, 0.24, "zhel", [0.25, 0.23, 0.23], 0.01);
    for (const [x, y] of FAK) {
      kor(x, y - 0.1, -0.03, 0.05, 0.22, 0.03, "zhel", [0.24, 0.21, 0.2], 8e-3);
      valik(x, y - 0.13, -0.04, x, y - 0.02, -0.12, 0.016, 0.016, "zhel", [0.26, 0.23, 0.22], 8);
      valik(x, y - 0.05, -0.12, x, y + 0.03, -0.12, 0.026, 0.05, "zhel", [0.34, 0.29, 0.26], 12);
    }
    const kusok = (q, im, m) => {
      const g = new B.Mesh(im, scene), v = new B.VertexData();
      v.positions = q.p;
      v.normals = q.n;
      v.colors = q.c;
      if (q.u.length) v.uvs = q.u;
      v.indices = q.i;
      v.applyToMesh(g);
      g.hasVertexAlpha = false;
      g.material = m;
      g.isPickable = false;
      g.metadata = { decoration: true };
      return g;
    };
    const dom = kusok(b, "mult-dom", mt);
    dom.receiveShadows = true;
    dom.freezeWorldMatrix();
    dom.doNotSyncBoundingInfo = true;
    const koleso = (r, zub, w, col, x, y, z, vv) => {
      b = nov();
      shest(r, zub, w, col);
      for (let i = 0; i < b.p.length; i += 3) {
        const q2 = nazad(b.p[i], b.p[i + 2]);
        b.p[i] = q2[0];
        b.p[i + 2] = q2[1];
        const nx = b.n[i], nz = b.n[i + 2];
        b.n[i] = nx * cf + nz * sf;
        b.n[i + 2] = -nx * sf + nz * cf;
        b.c[i / 3 * 4] = col[0];
        b.c[i / 3 * 4 + 1] = col[1];
        b.c[i / 3 * 4 + 2] = col[2];
      }
      const m = kusok(b, "mult-dom-shest", mt), q = mir(x, z);
      m.receiveShadows = true;
      m.position.set(q[0], y, q[1]);
      m.rotation.y = -G.f;
      m.metadata.vv = vv;
      return m;
    };
    const kol = [koleso(0.24, 12, 0.06, [0.5, 0.46, 0.44], 0, 1.72, -0.05, 0.45)];
    const kv = (im, m, P, z, uv = [[0, 0], [1, 0], [1, 1], [0, 1]]) => {
      const g = new B.Mesh(im, scene), v = new B.VertexData(), q = P.map((p) => mir(p[0], p[2] ?? z));
      v.positions = P.flatMap((p, i) => [q[i][0], p[1], q[i][1]]);
      v.normals = P.flatMap(() => [sf, 0, -cf]);
      v.uvs = uv.flat();
      v.indices = [0, 1, 2, 0, 2, 3];
      v.applyToMesh(g);
      g.material = m;
      g.isPickable = false;
      g.metadata = { decoration: true };
      return g;
    };
    const svet = (im, t, add) => {
      const m = new B.StandardMaterial("kit-glow-" + im, scene);
      m.disableLighting = true;
      m.emissiveColor = new B.Color3(0, 0, 0);
      m.backFaceCulling = false;
      if (!add) m.emissiveTexture = t;
      else {
        m.opacityTexture = t;
        m.alphaMode = B.Constants.ALPHA_ADD;
        m.disableDepthWrite = true;
      }
      return m;
    };
    const PW = W - 0.06, tz = new B.Texture("assets/intro/ceh.jpg?v=1", scene), mz = svet("ceh", tz), zad = kv("mult-dom-ceh", mz, [[-PW, 0], [PW, 0], [PW, 1.52], [-PW, 1.52]], D - 0.05);
    tz.wrapU = tz.wrapV = B.Texture.CLAMP_ADDRESSMODE;
    tz.anisotropicFilteringLevel = 8;
    const tk = new B.Texture("assets/intro/krasnyy.png?v=1", scene), mk = svet("krasnyy", tk);
    tk.level = 0.82;
    tk.hasAlpha = true;
    tk.wrapU = tk.wrapV = B.Texture.CLAMP_ADDRESSMODE;
    mk.diffuseTexture = tk;
    mk.diffuseColor = new B.Color3(0, 0, 0);
    mk.useAlphaFromDiffuseTexture = true;
    mk.disableDepthWrite = true;
    const KR = { x: -0.26, z: 1.3, w: 0.64, h: 0.88 }, kr = kv("mult-dom-krasnyy", mk, [[-KR.w / 2, 0], [KR.w / 2, 0], [KR.w / 2, KR.h], [-KR.w / 2, KR.h]].map((p) => [p[0], p[1], 0]), 0, [[0, 0], [0.5, 0], [0.5, 1], [0, 1]]);
    {
      const q = mir(0, 0), w = mir(KR.x, KR.z), P0 = kr.getVerticesData("position");
      for (let i = 0; i < P0.length; i += 3) {
        P0[i] -= q[0];
        P0[i + 2] -= q[1];
      }
      kr.setVerticesData("position", P0);
      kr.position.set(w[0], 0.02, w[1]);
      kr.alphaIndex = 2;
    }
    zad.applyFog = kr.applyFog = false;
    const SA = (a) => Math.pow(cl(a), 1 / 2.2);
    const syr = (n, f) => {
      const d = new Uint8Array(n * n * 4);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const c2 = f((x + 0.5) / n * 2 - 1, (y + 0.5) / n * 2 - 1), k = (y * n + x) * 4;
        for (let e = 0; e < 4; e++) d[k + e] = Math.round(cl(c2[e]) * 255);
      }
      const t = B.RawTexture.CreateRGBATexture(d, n, n, scene, false, false, B.Texture.BILINEAR_SAMPLINGMODE);
      t.hasAlpha = true;
      t.wrapU = t.wrapV = B.Texture.CLAMP_ADDRESSMODE;
      return t;
    };
    const tOr = syr(64, (x, y) => {
      const r = Math.hypot(x, y), a = Math.pow(cl(1 - r), 2.2);
      return [a, a, a, a];
    });
    const kl = [...Array(9)].map((_, i) => {
      const a = i / 9 * TAU + R(), r = i ? R2(0.22, 0.42) : 0;
      return [Math.cos(a) * r, Math.sin(a) * r, R2(0.3, 0.46)];
    }), tDym = syr(96, (x, y) => {
      let k = 1, sv2 = 0;
      for (const [a, e, r] of kl) {
        const d = Math.hypot(x - a, y - e) / r;
        if (d < 1) {
          const q = (1 - d * d) ** 2;
          k *= 1 - 0.55 * q;
          sv2 += q * (0.5 - 0.5 * (y - e) / r);
        }
      }
      const v = 0.8 + 0.2 * cl(sv2);
      return [v, v, v, SA(1 - k)];
    });
    const tOg = syr(64, (x, y) => {
      const v = (y + 1) / 2, w = 0.62 * Math.sin(PI * Math.pow(cl(1 - v), 0.62)) + 0.02, a = Math.pow(cl(1 - Math.abs(x) / w), 1.3) * cl(v * 6) * cl((1 - v) * 5);
      return [1, 1, 1, SA(a)];
    });
    const mo = svet("dom-oreol", tOr, true), oreoly = [...FAK.map(([x, y]) => {
      const r = 0.42;
      return kv("mult-dom-oreol", mo, [[x - r, y + 0.1 - r], [x + r, y + 0.1 - r], [x + r, y + 0.1 + r], [x - r, y + 0.1 + r]], -0.16);
    }), kv("mult-dom-oreol", mo, [[-0.95, 0.02, -0.75], [0.95, 0.02, -0.75], [0.95, 0.02, 0.45], [-0.95, 0.02, 0.45]], 0)];
    mo.emissiveColor.set(0.9, 0.42, 0.12);
    for (const m of oreoly) {
      m.alphaIndex = 3;
      m.freezeWorldMatrix();
    }
    const LG = !!MP.legko, chast = (im, t, n, o) => {
      const p = new B.ParticleSystem("mult-dom-" + im, n, scene), w = mir(o.p[0], o.p[2]);
      p.particleTexture = t;
      p.emitter = new B.Vector3(w[0], o.p[1], w[1]);
      p.emitRate = o.rate;
      p.blendMode = o.add ? B.ParticleSystem.BLENDMODE_ADD : B.ParticleSystem.BLENDMODE_STANDARD;
      [p.minLifeTime, p.maxLifeTime] = o.life;
      const e = o.box;
      p.minEmitBox = new B.Vector3(-e, 0, -e);
      p.maxEmitBox = new B.Vector3(e, 0.01, e);
      p.direction1 = new B.Vector3(...o.d1);
      p.direction2 = new B.Vector3(...o.d2);
      p.minEmitPower = p.maxEmitPower = 1;
      p.gravity = new B.Vector3(...o.g || [0, 0, 0]);
      [p.minInitialRotation, p.maxInitialRotation] = o.rot || [0, 0];
      [p.minAngularSpeed, p.maxAngularSpeed] = o.vr || [0, 0];
      for (const [k, a, b2] of o.size) p.addSizeGradient(k, a, b2);
      for (const [k, ...c2] of o.col) p.addColorGradient(k, new B.Color4(c2[0], c2[1], c2[2], SA(c2[3])));
      p.updateSpeed = 1 / 60;
      p.disposeOnStop = false;
      return p;
    };
    const chas = [
      ...FAK.map(([x, y]) => chast("ogon", tOg, 24, { p: [x, y + 0.05, -0.13], rate: LG ? 16 : 28, add: true, life: [0.28, 0.55], box: 0.016, d1: [-0.05, 0.22, 0], d2: [0.07, 0.42, 0], size: [[0, 0.15, 0.19], [0.35, 0.13, 0.17], [1, 0.03, 0.05]], col: [[0, 1, 0.86, 0.42, 0.9], [0.4, 1, 0.52, 0.1, 0.75], [1, 0.8, 0.12, 0.02, 0]], rot: [-0.12, 0.12] })),
      chast("iskry", tOr, 14, { p: [0, 0.5, 0.35], rate: LG ? 2 : 5, add: true, life: [0.9, 1.7], box: 0.42, d1: [-0.12, 0.15, -0.35], d2: [0.18, 0.45, -0.05], size: [[0, 0.028, 0.04], [1, 8e-3, 0.014]], col: [[0, 1, 0.75, 0.3, 0], [0.15, 1, 0.7, 0.25, 1], [1, 0.9, 0.2, 0.05, 0]] }),
      chast("dym", tDym, 80, { p: [0.78, T + 0.66, 1.3], rate: LG ? 7 : 14, life: [3.6, 5.4], box: 0.05, d1: [0.1, 0.42, -0.04], d2: [0.3, 0.62, 0.06], g: [0.05, 0.02, 0], size: [[0, 0.2, 0.26], [0.3, 0.42, 0.56], [1, 0.95, 1.35]], col: [[0, 0.46, 0.43, 0.44, 0], [0.06, 0.5, 0.47, 0.5, 0.95], [0.45, 0.72, 0.7, 0.73, 0.62], [1, 0.92, 0.9, 0.9, 0]], rot: [0, 6.28], vr: [-0.35, 0.35] })
    ];
    for (const p of chas) {
      p.preWarmCycles = p.name === "mult-dom-dym" ? 260 : 40;
      p.preWarmStepOffset = 1;
      p.start();
    }
    const korob = B.MeshBuilder.CreateBox("mult-dom-ten", { width: 2 * W - 0.5, height: 1, depth: 0.2 }, scene);
    {
      const q = mir(0, D + 0.14);
      korob.position.set(q[0], 0.5, q[1]);
      korob.rotation.y = -G.f;
      korob.material = mt;
      korob.isPickable = false;
      korob.freezeWorldMatrix();
    }
    korob.setVerticesData("color", new Float32Array(korob.getTotalVertices() * 4).map((_, i) => i % 4 === 3 ? 1 : 0.08));
    let trop = null;
    const pm = scene.getMaterialByName("house-path-mat");
    if (pm) {
      const q = nov(), M = 26, K = 8, bz = (t) => {
        const u = 1 - t;
        return [0, 1].map((e) => u * u * u * PUT[0][e] + 3 * u * u * t * PUT[1][e] + 3 * u * t * t * PUT[2][e] + t * t * t * PUT[3][e]);
      };
      let L = 0, pr = bz(0.16);
      for (let j = 0; j <= M; j++) {
        const t = 0.16 + 0.8 * j / M, a = bz(t), e = bz(t + 0.01), dx = e[0] - a[0], dz = e[1] - a[1], l = Math.hypot(dx, dz) || 1, w = 0.5 + 0.12 * Math.sin(j * 0.9) * 0.4 + 0.35 * cl((t - 0.55) / 0.4);
        L += Math.hypot(a[0] - pr[0], a[1] - pr[1]);
        pr = a;
        for (let k = 0; k <= K; k++) {
          const s = k / K * 2 - 1, x = a[0] - dz / l * s * w, z = a[1] + dx / l * s * w;
          q.p.push(x, gh(x) + (z > 0.95 ? 0.022 : 0.01), z);
          q.n.push(0, 1, 0);
          q.u.push(L * 1.25, (s + 1) / 2);
          q.c.push(0.95, 0.83, 0.62, 0.95 * cl((0.95 - t) / 0.22) * cl((1 - Math.abs(s)) / 0.3 + (z > 0.8 ? 0.35 : 0)));
        }
      }
      for (let j = 0; j < M; j++) for (let k = 0; k < K; k++) {
        const g = j * (K + 1) + k;
        q.i.push(g, g + 1, g + K + 1, g + 1, g + K + 2, g + K + 1);
      }
      trop = kusok(q, "mult-dom-tropa", pm);
      trop.hasVertexAlpha = true;
      trop.receiveShadows = true;
      trop.freezeWorldMatrix();
    }
    const uKraya = (x, z) => {
      const q = nazad(x, z);
      if (Math.abs(q[0]) < W + 0.05 && q[1] > -0.06 && q[1] < D + 0.1) return true;
      for (let i = 0; i <= 14; i++) {
        const t = 0.12 + i / 14 * 0.88, u = 1 - t, X = u * u * u * PUT[0][0] + 3 * u * u * t * PUT[1][0] + 3 * u * t * t * PUT[2][0] + t * t * t * PUT[3][0], Z = u * u * u * PUT[0][1] + 3 * u * u * t * PUT[1][1] + 3 * u * t * t * PUT[2][1] + t * t * t * PUT[3][1];
        if (z > 0.55 && Math.hypot(x - X, z - Z) < 0.46) return true;
      }
      return false;
    };
    let ubr = 0;
    const vern = [];
    for (const m of scene.meshes.slice()) {
      if (!/^mult-(trava|list)/.test(m.name) || !m.thinInstanceCount) continue;
      const s = m._thinInstanceDataStorage && m._thinInstanceDataStorage.matrixData;
      if (!s) continue;
      const n = m.thinInstanceCount, o = new Float32Array(s.length);
      let k = 0;
      for (let i = 0; i < n; i++) {
        if (uKraya(s[i * 16 + 12], s[i * 16 + 14])) continue;
        o.set(s.subarray(i * 16, i * 16 + 16), k * 16);
        k++;
      }
      if (k === n || !k) continue;
      ubr += n - k;
      const bylo = s.slice(0, n * 16);
      m.thinInstanceSetBuffer("matrix", o.slice(0, k * 16), 16, true);
      vern.push([m, bylo]);
    }
    let tr = 0;
    for (const m of scene.meshes.slice()) {
      if (!/^(alpine-|path-decor|far-grass-|lb-)/.test(m.name) || m.thinInstanceCount || !m.getIndices) continue;
      const bb = m.getBoundingInfo().boundingBox;
      if (bb.maximumWorld.x < -7 || bb.minimumWorld.x > -1.5 || m.isWorldMatrixFrozen && false) continue;
      const p = m.getVerticesData("position"), I = m.getIndices();
      if (!p || !I || m.position.lengthSquared() > 1e-6) continue;
      const o = [];
      for (let i = 0; i < I.length; i += 3) {
        let v = false;
        for (let e = 0; e < 3 && !v; e++) {
          const j = I[i + e] * 3;
          v = p[j + 1] > -0.1 && uKraya(p[j], p[j + 2]);
        }
        if (!v) o.push(I[i], I[i + 1], I[i + 2]);
      }
      if (o.length === I.length || !o.length) continue;
      tr += (I.length - o.length) / 3;
      const I0 = I.slice();
      m.setIndices(o, p.length / 3, true);
      vern.push([m, null, I0, p.length / 3]);
    }
    let vid = true, morg = false;
    const vse = [dom, zad, kr, ...oreoly, ...kol, korob, ...trop ? [trop] : []];
    const tik = () => {
      const x = ctx.camera ? ctx.camera.position.x : scene.activeCamera.position.x, on = x < 26;
      if (on !== vid) {
        vid = on;
        for (const m of vse) m.setEnabled(on);
        for (const p of chas) on ? p.start() : p.stop();
      }
      if (!on) return;
      const t = window.__windT ?? performance.now() / 1e3;
      for (const m of kol) m.rotation.z = t * m.metadata.vv;
      const k = 0.9 + 0.09 * Math.sin(t * 7.3) + 0.07 * Math.sin(t * 12.7 + 1) + 0.04 * Math.sin(t * 23.1);
      mo.emissiveColor.set(0.78 * k, 0.34 * k, 0.09 * k);
      const u = 0.97 + 0.03 * Math.sin(t * 5.1);
      tz.level = 0.8 * u;
      const mr = t % 3.7 < 0.13 || (t + 1.9) % 7.3 < 0.11, pr = Math.max(0, Math.sin(t % 5.2 * 6.5)) * (t % 5.2 < 0.48 ? 1 : 0), dy = 1 + 0.012 * Math.sin(t * 2.6) + 0.05 * pr;
      if (mr !== morg) {
        morg = mr;
        tk.uOffset = mr ? 0.5 : 0;
      }
      kr.scaling.set(2 - dy, dy, 1);
      kr.position.y = 0.02 + 0.07 * pr;
    };
    const ob = scene.onBeforeRenderObservable.add(tik), upd0 = gfx.updateSun;
    let zhivo = true;
    gfx.updateSun = (hx) => {
      const x0 = gfx.mapX;
      upd0(hx);
      if (!zhivo || gfx.mapX === x0 || gfx.mapX > 24) return;
      const l = gfx.shadows.getShadowMap().renderList;
      if (l) l.push(korob);
    };
    MP.stat.dom = { treug: dom.getTotalIndices() / 3, travinok: ubr, dekor: tr };
    snyat.push(() => {
      zhivo = false;
      if (gfx.updateSun !== upd0) gfx.updateSun = upd0;
      scene.onBeforeRenderObservable.remove(ob);
      for (const [m, s, I0, nv] of vern) {
        if (m.isDisposed()) continue;
        if (s) m.thinInstanceSetBuffer("matrix", s, 16, true);
        else m.setIndices(I0, nv, true);
      }
      for (const m of vse) m.dispose();
      mt.diffuseTexture.dispose();
      mt.bumpTexture.dispose();
      mt.dispose();
      for (const m of [mz, mk, mo]) m.dispose(true, true);
      for (const p of chas) p.dispose(false);
      tDym.dispose();
      tOg.dispose();
    });
  });
})();
