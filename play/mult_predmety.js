"use strict";
(function() {
  const MP = window.MPMult;
  if (!MP) return;
  MP.ustanovki.push(({ B, scene, engine, gfx, camera, P, est, ctx, snyat }) => {
    const gh = ctx.groundHeight, TAU = 6.283185;
    let seed = 40127;
    const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, R2 = (a, b) => a + (b - a) * R(), cl = (v) => v < 0 ? 0 : v > 1 ? 1 : v, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    if (est("navershiya")) {
      const pravka = (m, f) => {
        if (!m) return;
        const p = m.getVerticesData("position").slice(), n = m.getVerticesData("normal").slice(), c = m.getVerticesData("color"), p0 = p.slice(), n0 = n.slice();
        let k = 0;
        for (let i = 0; i < p.length / 3; i++) if (f(p, n, i * 3, c, i * 4)) k++;
        m.setVerticesData("position", p, true);
        m.setVerticesData("normal", n, true);
        MP.stat[m.name] = k;
        snyat.push(() => {
          m.setVerticesData("position", p0, true);
          m.setVerticesData("normal", n0, true);
        });
      };
      const zol = (c, j) => c[j] > 0.45 && c[j] > c[j + 2] * 2.2 && c[j + 1] > c[j + 2] * 1.6;
      pravka(scene.getMeshByName("chalet-kit-gate"), (p, n, i, c, j) => {
        if (Math.abs(p[i]) < 1 || p[i + 1] < 2.6 || Math.abs(p[i + 2]) > 0.075 || !zol(c, j)) return false;
        p[i] -= Math.sign(p[i]) * 0.1;
        p[i + 1] -= 0.035;
        return true;
      });
      for (const q of [0, 1]) pravka(scene.getMeshByName("chalet-kit-checkpoint-" + q), (p, n, i, c, j) => {
        const x = p[i], y = p[i + 1], z = p[i + 2];
        if (y > 2.03 && Math.hypot(x, z) < 0.125 && zol(c, j)) {
          const d = [x, y - 2.12, z], l = Math.hypot(...d) || 1;
          p[i] = d[0] / l * 0.098;
          p[i + 1] = 2.095 + d[1] / l * 0.098;
          p[i + 2] = d[2] / l * 0.098;
          for (let k = 0; k < 3; k++) n[i + k] = d[k] / l;
          return true;
        }
        if (Math.abs(x + 0.26) < 0.03 && Math.abs(z) < 0.03 && y > 1.655 && y < 1.7) {
          p[i + 1] = y - 0.07;
          return true;
        }
        return false;
      });
    }
    const CHERT = est("chertopoloh") ? scene.meshes.filter((m) => /^(chalet-kit-thistle-\d+(-[dc])?|kit-thistle-[bf]\d?-\d+(-[dc])?|kit-deco-thistle-bg-\d+-\d+)$/.test(m.name) && m.isEnabled()).map((m) => ({ x: m.position.x, z: m.position.z, bg: m.name.startsWith("kit-deco"), vy: /-[dc]$/.test(m.name) ? Math.max(0.042, m.position.y - gh(m.position.x)) : 0 })) : [];
    if (CHERT.length) for (const m of scene.meshes) {
      if (!/^chalet-kit-thistle-src/.test(m.name)) continue;
      const p = m.getVerticesData("position"), c = m.getVerticesData("color");
      if (!p || !c) continue;
      const q = p.slice(), k = c.slice(), sh = c.length / (p.length / 3), gol = [];
      const lil = (i) => c[i * sh] > c[i * sh + 1] * 1.3 && c[i * sh + 2] > c[i * sh + 1] * 1.25;
      for (let i = 0; i < p.length / 3; i++) if (lil(i)) {
        let g = gol.find((g2) => Math.hypot(g2[0] / g2[3] - p[i * 3], g2[1] / g2[3] - p[i * 3 + 1], g2[2] / g2[3] - p[i * 3 + 2]) < 0.06);
        if (!g) gol.push(g = [0, 0, 0, 0]);
        for (let e = 0; e < 3; e++) g[e] += p[i * 3 + e];
        g[3]++;
      }
      for (const g of gol) for (let e = 0; e < 3; e++) g[e] /= g[3];
      for (let i = 0; i < p.length / 3; i++) {
        for (const g of gol) {
          const d = [0, 1, 2].map((e) => p[i * 3 + e] - g[e]), l = Math.hypot(...d);
          if (l > 0.15) continue;
          const t = cl((0.15 - l) / 0.08), f = 0.55 * t * t * (3 - 2 * t);
          for (let e = 0; e < 3; e++) q[i * 3 + e] += d[e] * f;
          break;
        }
        const v = lil(i) ? [1.25, 1.25, 1.12, 0.08, 0.05, 0.05] : [1.3, 1.22, 1.15, 0, 0, 0];
        for (let e = 0; e < 3; e++) k[i * sh + e] = cl(c[i * sh + e] * v[e] + v[e + 3]);
      }
      m.setVerticesData("position", q, true);
      m.setVerticesData("color", k, true, sh);
      MP.stat.chertopoloh = (MP.stat.chertopoloh || 0) + gol.length;
      snyat.push(() => {
        m.setVerticesData("position", p, true);
        m.setVerticesData("color", c, true, sh);
      });
    }
    const REI = [24.5, 25.5, 26.5, 86.5, 87.5, 88.5];
    let TR = null;
    const KOR = [6, 15, 33, 47, 79, 96, 120, 131, 160], nakl = scene.getMeshByName("lb-decals"), kuski = /* @__PURE__ */ new Map(), set = [];
    if (est("melochi") && nakl) {
      const buf = (x) => {
        const k = Math.floor(x / 24);
        let b = kuski.get(k);
        if (!b) kuski.set(k, b = { p: [], n: [], c: [], i: [] });
        return b;
      };
      const setka = (b, P1, I, C, naruzhu) => {
        const N = [], o = b.p.length / 3;
        B.VertexData.ComputeNormals(P1, I, N);
        let s = 1;
        if (naruzhu) {
          let z = 0;
          for (let k = 0; k < P1.length; k++) z += N[k] * (P1[k] - naruzhu[k % 3]);
          s = z < 0 ? -1 : 1;
        }
        for (const v of P1) b.p.push(v);
        for (const v of N) b.n.push(v * s);
        for (const v of C) b.c.push(v);
        for (const v of I) b.i.push(v + o);
      };
      const zy = (x, z) => gh(x) - 0.03 * Math.min(1, Math.abs(z) / 1) ** 4;
      const kamen = (b, x, z, r, h, col, mosh, vy = 0) => {
        const P1 = [], I = [], C = [], S = 14, K = 7, ph = R() * 9, ry = R() * TAU, cs = Math.cos(ry), sn = Math.sin(ry), k1 = R2(0.68, 0.95), y0 = zy(x, z) + vy;
        const sr = Array.from({ length: 4 }, () => {
          const a = R() * TAU, e = R2(0.1, 0.9);
          return [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e), R2(0.74, 0.9)];
        });
        for (let j = 0; j <= K; j++) for (let i = 0; i <= S; i++) {
          const a = i % S / S * TAU, e = 1.5708 - j / K * 2.05;
          let d = [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)], q = 1 + 0.08 * Math.sin(d[0] * 3 + ph) + 0.07 * Math.sin(d[2] * 3.7 + ph * 2) + 0.03 * Math.sin((d[0] + d[1] - d[2]) * 9 + ph);
          for (const s of sr) {
            const t2 = (d[0] * s[0] + d[1] * s[1] + d[2] * s[2]) * q;
            if (t2 > s[3]) q *= 1 - 0.8 * (1 - s[3] / t2);
          }
          const X = d[0] * r * q, Y = d[1] * h * q, Z = d[2] * r * k1 * q;
          P1.push(x + X * cs - Z * sn, y0 + Y + h * 0.1, z + X * sn + Z * cs);
          const t = 0.48 + 0.52 * cl((d[1] + 0.25) * 1.6), v = 0.92 + 0.16 * Math.sin(d[0] * 7 + d[2] * 5 + ph);
          let c = col.map((w) => w * t * v);
          if (mosh) c = mix(c, [0.36, 0.47, 0.17].map((w) => w * t), cl((mosh - Math.abs(d[1] - 0.3)) * 2.2 + 0.4 * Math.sin(a * 2 + ph)));
          C.push(c[0], c[1], c[2], 0.9);
        }
        for (let j = 0; j < K; j++) for (let i = 0; i < S; i++) {
          const g = j * (S + 1) + i;
          I.push(g, g + 1, g + S + 1, g + 1, g + S + 2, g + S + 1);
        }
        setka(b, P1, I, C, [x, y0, z]);
      };
      const truba = (b, pts, r0, r1, col) => {
        const S = 7, P1 = [], I = [], C = [];
        pts.forEach((p, j) => {
          const q = pts[Math.min(j + 1, pts.length - 1)], o = pts[Math.max(j - 1, 0)], d = new B.Vector3(q[0] - o[0], q[1] - o[1], q[2] - o[2]).normalize(), u = B.Vector3.Cross(d, new B.Vector3(0, 1, 0)).normalize(), w = B.Vector3.Cross(u, d), r = r0 + (r1 - r0) * j / (pts.length - 1);
          for (let i = 0; i <= S; i++) {
            const a = i % S / S * TAU, k = r * (1 + 0.14 * Math.sin(i * 2.4 + j * 1.7)), A = Math.cos(a) * k, D = Math.sin(a) * k;
            P1.push(p[0] + u.x * A + w.x * D, p[1] + u.y * A + w.y * D, p[2] + u.z * A + w.z * D);
            const t = (0.62 + 0.38 * (Math.sin(a) * 0.5 + 0.5)) * (0.9 + 0.2 * ((i * 7 + j * 3) % 5) / 5);
            C.push(col[0] * t, col[1] * t, col[2] * t, 1);
          }
        });
        for (let j = 0; j < pts.length - 1; j++) for (let i = 0; i < S; i++) {
          const g = j * (S + 1) + i;
          I.push(g, g + S + 1, g + 1, g + 1, g + S + 1, g + S + 2);
        }
        const e = pts.length - 1;
        for (const [j, f] of [[0, 1], [e, 0]]) {
          const o = P1.length / 3;
          P1.push(...pts[j]);
          C.push(0.78, 0.62, 0.42, 1);
          for (let i = 0; i < S; i++) f ? I.push(o, j * (S + 1) + i, j * (S + 1) + i + 1) : I.push(o, j * (S + 1) + i + 1, j * (S + 1) + i);
        }
        setka(b, P1, I, C, null);
      };
      TR = truba;
      const vetka = (b, x, z, L, a) => {
        const f = (t, o, h) => {
          const X = x + Math.cos(a) * t + Math.cos(a + 1.57) * o, Z = z + Math.sin(a) * t + Math.sin(a + 1.57) * o;
          return [X, zy(X, Z) + h, Z];
        }, w = R2(-0.03, 0.03), sd = R() < 0.5 ? -1 : 1;
        truba(b, [f(-L / 2, 0, 0.012), f(-L * 0.2, w, 0.016), f(L * 0.12, -w, 0.014), f(L / 2, w * 1.4, 0.02)], 0.015, 6e-3, [0.47, 0.34, 0.23]);
        truba(b, [f(-L * 0.12, w * 0.6, 0.016), f(L * 0.06, w + sd * L * 0.12, 0.03), f(L * 0.2, sd * L * 0.27, 0.022)], 9e-3, 4e-3, [0.45, 0.33, 0.22]);
      };
      const shishka = (b, x, z, L, a) => {
        const y = zy(x, z) + L * 0.27, u = [Math.cos(a), 0.08, Math.sin(a)], v = [-Math.sin(a), 0, Math.cos(a)], P1 = [], I = [], C = [], n = 62;
        const T = (s, c, w) => [x + u[0] * s + v[0] * c, y + u[1] * s + w, z + u[2] * s + v[2] * c];
        for (let k = 0; k < n; k++) {
          const t = (k + 0.5) / n, q = k * 2.399963, s = (t - 0.5) * L * 0.94, r = L * 0.29 * Math.pow(Math.sin(Math.PI * (0.1 + 0.84 * t)), 0.7), w = L * 0.105 * (0.6 + 0.55 * Math.sin(Math.PI * t)), o = P1.length / 3, ton = 0.88 + 0.24 * R();
          const tk = (s1, r1, da2) => T(s1, Math.cos(q + da2) * r1, Math.sin(q + da2) * r1);
          const da = w / Math.max(r, 4e-3) * 0.75;
          P1.push(...tk(s - w * 0.9, r * 0.45, 0), ...tk(s + w * 0.1, r * 0.92, da), ...tk(s + w * 0.1, r * 0.92, -da), ...tk(s + w * 0.35, r * 1.16, 0), ...tk(s + w * 1.05, r * 0.98, 0));
          for (const c of [[0.2, 0.12, 0.07], [0.5, 0.33, 0.2], [0.5, 0.33, 0.2], [0.72, 0.52, 0.34], [0.6, 0.42, 0.27]]) C.push(c[0] * ton, c[1] * ton, c[2] * ton, 1);
          I.push(o, o + 1, o + 3, o, o + 3, o + 2, o + 1, o + 4, o + 3, o + 3, o + 4, o + 2);
        }
        setka(b, P1, I, C, null);
        const e = b.n.length - P1.length;
        for (let i = 0; i < P1.length; i += 3) {
          const d = [P1[i] - x, P1[i + 1] - y, P1[i + 2] - z], s = d[0] * u[0] + d[1] * u[1] + d[2] * u[2], r = d.map((w, k) => w - u[k] * s);
          if (b.n[e + i] * r[0] + b.n[e + i + 1] * r[1] + b.n[e + i + 2] * r[2] < 0) for (let k = 0; k < 3; k++) b.n[e + i + k] *= -1;
        }
      };
      const list = (b, x, z, L, a, col) => {
        const P1 = [], I = [], C = [], y = zy(x, z) + 0.012, M = 7, W = [-1, -0.5, 0, 0.5, 1], sg = R2(0.6, 1.5), kr = R2(-0.5, 0.5);
        for (let j = 0; j <= M; j++) {
          const t = j / M, w = L * 0.3 * Math.pow(Math.sin(Math.PI * Math.min(0.985, 0.05 + 0.95 * t)), 0.8) * (1 + 0.07 * (j & 1));
          for (const s of W) {
            const X = (t - 0.5) * L, Z = s * w;
            P1.push(x + X * Math.cos(a) - Z * Math.sin(a), y + L * (0.16 * sg * s * s + 0.24 * (t - 0.45) ** 2 * sg + 0.05 * kr * s), z + X * Math.sin(a) + Z * Math.cos(a));
            const k = (s === 0 ? 1.18 : 0.94 + 0.1 * (j & 1)) * (0.85 + 0.25 * t);
            C.push(col[0] * k, col[1] * k, col[2] * k, 1);
          }
        }
        for (let j = 0; j < M; j++) for (let i = 0; i < 4; i++) {
          const g = j * 5 + i;
          I.push(g, g + 5, g + 1, g + 1, g + 5, g + 6);
        }
        setka(b, P1, I, C, null);
        const e = b.n.length - P1.length;
        for (let i = 0; i < P1.length; i += 3) if (b.n[e + i + 1] < 0) for (let k = 0; k < 3; k++) b.n[e + i + k] *= -1;
      };
      const KAM = [[0.6, 0.58, 0.55], [0.66, 0.58, 0.48], [0.52, 0.54, 0.57], [0.7, 0.65, 0.57]];
      let sht = 0;
      for (const s of window.MPBeautyState && MPBeautyState.stats.decals || []) {
        const m = /^(\w+)@([-\d.]+),([-\d.]+)$/.exec(s);
        if (!m) continue;
        const x = +m[2], sd = +m[3] < 0 ? -1 : 1, b = buf(x), zz = () => sd * R2(0.5, 0.86);
        sht++;
        if (m[1] === "pebbles" || m[1] === "stones") {
          const kr = m[1] === "stones";
          for (let k = 0, n = kr ? 3 : 4; k < n; k++) {
            const r = kr ? R2(0.085, 0.15) : R2(0.045, 0.085);
            kamen(b, x + (k - n / 2) * 0.3 + R2(-0.1, 0.1), sd * R2(0.52 + r, 0.86), r, r * (kr ? 0.42 : 0.62), KAM[Math.floor(R() * 4)], kr ? 0.3 : 0);
          }
          for (let k = 0; k < 9; k++) {
            const r = R2(0.012, 0.03);
            kamen(b, x + R2(-0.75, 0.75), sd * R2(0.42, 0.92), r, r * 0.6, KAM[Math.floor(R() * 4)], 0);
          }
        } else if (m[1] === "twigs") {
          vetka(b, x - 0.25, zz(), R2(0.42, 0.55), R2(-0.5, 0.5));
          vetka(b, x + 0.5, zz(), R2(0.25, 0.35), R2(0.6, 1.6));
          shishka(b, x + 0.12, sd * 0.62, 0.13, R2(-0.6, 0.6));
          shishka(b, x + 0.3, sd * 0.82, 0.11, R2(0.8, 2.2));
        } else for (let k = 0; k < 6; k++) list(b, x + R2(-0.6, 0.6), sd * R2(0.4, 0.9), R2(0.09, 0.14), R() * TAU, [[0.66, 0.36, 0.14], [0.72, 0.5, 0.18], [0.54, 0.3, 0.15]][k % 3]);
      }
      for (const t of CHERT) {
        if (t.bg) continue;
        const b = buf(t.x), z = Math.max(-0.5, Math.min(0.62, t.z));
        kamen(b, t.x + R2(-0.03, 0.03), z, t.vy ? R2(0.19, 0.25) : R2(0.17, 0.22), R2(0.04, 0.06), [0.46, 0.33, 0.21], 0.34, t.vy);
        for (let k = 0; k < 4; k++) {
          const a = R() * TAU, r = R2(0.014, 0.032);
          kamen(b, t.x + Math.cos(a) * R2(0.16, 0.25), z + Math.sin(a) * R2(0.13, 0.2), r, r * 0.7, KAM[k], 0, t.vy);
        }
      }
      if (est("doski")) for (const x of REI) for (const sd of [-1, 1]) for (let k = 0; k < 7; k++) {
        const r = R2(0.012, k < 2 ? 0.045 : 0.028);
        kamen(buf(x), x + R2(-0.35, 0.35), sd * R2(0.5, 0.7), r, r * 0.65, KAM[k & 3], 0);
      }
      for (const m of scene.meshes) {
        if (!/^alpine-(flowers|lite)(\.|$)/.test(m.name)) continue;
        const p = m.getVerticesData("position"), I = m.getIndices();
        if (!p || !I) continue;
        const V = p.length / 3, nz = new Uint8Array(V), pl = (i) => Math.abs(p[i * 3 + 2]) < 1 && Math.abs(p[i * 3 + 1] - gh(p[i * 3])) < 0.032;
        let est1 = 0;
        for (let t = 0; t < I.length; t += 3) {
          const f = pl(I[t]) && pl(I[t + 1]) && pl(I[t + 2]);
          for (let k = 0; k < 3; k++) f ? nz[I[t + k]] |= 1 : nz[I[t + k]] |= 2;
        }
        const q = p.slice();
        for (let i = 0; i < V; i++) if (nz[i] === 1) {
          q[i * 3 + 1] -= 0.6;
          est1++;
        }
        if (!est1) continue;
        m.setVerticesData("position", q, true);
        MP.stat.klyaksy = (MP.stat.klyaksy || 0) + est1;
        snyat.push(() => m.setVerticesData("position", p, true));
      }
      for (let k = 0; k < 16; k++) {
        const x = 153.5 + k * 0.66 + R2(-0.2, 0.2);
        list(buf(x), x, (R() < 0.5 ? -1 : 1) * R2(0.4, 0.85), R2(0.1, 0.15), R() * TAU, [[0.66, 0.36, 0.14], [0.72, 0.5, 0.18], [0.54, 0.3, 0.15], [0.5, 0.46, 0.16]][k % 4]);
      }
      const mt = new B.StandardMaterial("mult-melochi", scene);
      mt.specularColor = new B.Color3(0, 0, 0);
      mt.backFaceCulling = false;
      for (const [k, b] of kuski) {
        const m = new B.Mesh("mult-melochi." + k, scene), v = new B.VertexData();
        v.positions = b.p;
        v.normals = b.n;
        v.colors = b.c;
        v.indices = b.i;
        v.applyToMesh(m);
        m.hasVertexAlpha = false;
        m.material = mt;
        m.isPickable = false;
        m.receiveShadows = true;
        m.freezeWorldMatrix();
        m.doNotSyncBoundingInfo = true;
        m.metadata = { x: k * 24 + 12 };
        set.push(m);
      }
      nakl.setEnabled(false);
      MP.stat.melochi = { mest: sht, treug: set.reduce((s, m) => s + m.getTotalIndices() / 3, 0) };
      let zhivo = true;
      const upd0 = gfx.updateSun;
      gfx.updateSun = (hx) => {
        const x0 = gfx.mapX;
        upd0(hx);
        if (!zhivo || gfx.mapX === x0) return;
        const l = gfx.shadows.getShadowMap().renderList;
        for (const m of set) if (m.metadata.x > 1e5 || Math.abs(m.metadata.x - gfx.mapX) < 34) l.push(m);
      };
      snyat.push(() => {
        zhivo = false;
        if (gfx.updateSun !== upd0) gfx.updateSun = upd0;
        for (const m of set) m.dispose();
        mt.dispose();
        nakl.setEnabled(true);
      });
    }
    if (est("kamen")) for (const [im, bp, ca] of [["alps-vc", [0.1, 0.6, 1, 1.1], [0.1, 0.42, 0.5, 0.55]], ["path-decor-lit", [0.1, 1, 0.85, 1], [0.1, 0.78, 0.5, 0.5]], ["kit-stone-m", [0.1, 0.8, 1, 1], [0.1, 0.3, 0.3, 0.3]]]) {
      const mm = scene.getMaterialByName(im), pl = mm && mm.pluginManager && mm.pluginManager.getPlugin("MPSurface");
      if (!pl) {
        console.warn("mult predmety: \u043D\u0435\u0442 \u0444\u0430\u043A\u0442\u0443\u0440\u044B \u0443", im);
        continue;
      }
      const b0 = pl.bindForSubMesh;
      pl.bindForSubMesh = function(ub, ...a) {
        b0.call(this, ub, ...a);
        ub.updateFloat4("mpsBump", ...bp);
        ub.updateFloat4("mpsCol", ...ca);
      };
      snyat.push(() => {
        pl.bindForSubMesh = b0;
      });
    }
    if (est("melochi") && set.length) {
      const b = { p: [], n: [], c: [], i: [] }, sn = [];
      let nk = 0;
      for (const m of scene.meshes) {
        if (!/^path-decor(\.|$)/.test(m.name)) continue;
        const p = m.getVerticesData("position"), c = m.getVerticesData("color");
        if (!p || !c) continue;
        let q = null;
        const mesta = /* @__PURE__ */ new Map();
        for (let i = 0, j = 0; i < p.length; i += 3, j += 4) {
          const x = p[i], az = Math.abs(p[i + 2]);
          if (az < 0.25 || az > 1.75 || c[j] < c[j + 1] * 1.3 || c[j] < c[j + 2] * 1.9 || Math.abs(c[j + 3] - 0.8) < 0.04 || Math.abs(c[j + 3] - 0.75) < 0.02) continue;
          const rx = KOR.find((k) => Math.abs(k + 0.025 - x) < 0.24);
          if (rx === void 0) continue;
          if (!q) q = p.slice();
          q[i + 1] -= 1.2;
          mesta.set(rx, Math.sign(p[i + 2]));
        }
        if (!q) continue;
        m.setVerticesData("position", q, true);
        sn.push([m, p]);
        for (const [rx, sd] of mesta) {
          nk++;
          const w = 0.73 + 0.15 * Math.sin(rx * 1.28) + 0.08 * Math.cos(rx * 0.82), z0 = w + 0.3;
          for (let k = 0; k < 4; k++) {
            const x0 = rx + (k - 1.5) * 0.13, L = R2(0.3, 0.52), dx = (k - 1.5) * 0.16 + R2(-0.08, 0.08), pts = [];
            for (let e = 0; e <= 8; e++) {
              const t = e / 8, X = x0 + dx * t + 0.035 * Math.sin(t * 7 + k * 2), Z = sd * (z0 - L * t);
              pts.push([X, gh(X) + 0.03 * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.12)) + 0.012 * Math.sin(t * 9 + k) - 0.055 * t * t * t + 8e-3, Z]);
            }
            TR(b, pts, R2(0.03, 0.042), 8e-3, [0.55, 0.42, 0.3]);
          }
        }
      }
      if (nk) {
        const m = new B.Mesh("mult-korni", scene), v = new B.VertexData();
        v.positions = b.p;
        v.normals = b.n;
        v.colors = b.c;
        v.indices = b.i;
        v.applyToMesh(m);
        m.material = set[0].material;
        m.isPickable = false;
        m.receiveShadows = true;
        m.freezeWorldMatrix();
        set.push(m);
        m.metadata = { x: 1e6 };
      }
      MP.stat.korni = nk;
      snyat.push(() => {
        for (const [m, p] of sn) m.setVerticesData("position", p, true);
      });
    }
    if (est("kromka") && MP.trava && MP.travaZad) {
      const fr0 = window.alpsForeRocks, SH = 0.115, NX = 8192, kl = /* @__PURE__ */ new Map(), grup = /* @__PURE__ */ new Map();
      let vs = 0;
      const sad = (x, y, z, h, s) => {
        const a = R() * TAU, c = Math.cos(a) * s, sn = Math.sin(a) * s, k = Math.floor((x - P.tx0) / 24);
        let g = grup.get(k);
        if (!g) grup.set(k, g = []);
        g.push(c, 0, -sn, 0, h * R2(-0.25, 0.35), h, 0, 0, sn, 0, c, 0, x, y, z, 1);
        vs++;
      };
      for (const m of scene.meshes) {
        if (!/^alpine-(flowers|lite)(\.|$)/.test(m.name)) continue;
        const p = m.getVerticesData("position"), c = m.getVerticesData("color");
        if (!p || !c) continue;
        for (let i = 0, j = 3; i < p.length; i += 3, j += 4) {
          const az = Math.abs(p[i + 2]);
          if (az < 0.6 || az > (p[i + 2] < 0 ? 1.5 : 1.2) || c[j] >= 0.995 || p[i] < P.tx0 || p[i] > P.tx1) continue;
          const k = Math.floor((p[i] + 100) / SH) + NX * Math.floor((p[i + 2] + 2) / SH), v = kl.get(k);
          if (v === void 0 || p[i + 1] < v) kl.set(k, p[i + 1]);
        }
      }
      for (const [k, y] of kl) {
        const x = (k % NX + R()) * SH - 100, z = (Math.floor(k / NX) + R()) * SH - 2, az = Math.abs(z), t = cl((az - 0.65) / 0.5);
        if (Math.abs(y - gh(x)) > 0.25) continue;
        for (let e = 0; e < (az > 1.15 ? 1 : 2); e++) sad(x + R2(-0.05, 0.05), (z < -1.2 && fr0 ? fr0.slopeY(x, z) : Math.min(y, gh(x) + 0.02)) - 0.012, z + R2(-0.03, 0.03), R2(0.09, 0.17) + 0.13 * t * R(), R2(0.42, 0.62));
      }
      const fr = window.alpsForeRocks;
      if (fr && fr.slopeY) for (const q of window.artDecoVeg?.rocks || fr.rocks || []) {
        if (q[1] > -1.2 || q[1] < -4.2) continue;
        const n = Math.round(95 * (q[2] + q[3]));
        for (let e = 0; e < n; e++) {
          const a = R() * TAU, d = Math.sin(a) > 0.15 ? R2(0.3, 1.12) : R2(0.86, 1.12), x = q[0] + Math.cos(a) * d * q[2], z = q[1] + Math.sin(a) * d * q[3];
          if (z > -1.1 || x < P.tx0 || x > P.tx1) continue;
          sad(x, fr.slopeY(x, z) - 0.015, z, Math.sin(a) > 0.2 ? R2(0.26, 0.42) : R2(0.14, 0.24), R2(0.45, 0.65));
        }
      }
      for (const t of CHERT) for (let e = 0, n = t.bg ? 9 : 26; e < n; e++) {
        const a = R() * TAU, d = Math.sqrt(R()) * (t.bg ? 0.2 : 0.25), x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d * 0.85;
        sad(x, z > 1 || z < -1.2 ? gh(t.x) - 0.03 : gh(x) + t.vy - 0.022 + 0.04 * cl(1 - d / 0.2), z, t.bg ? R2(0.2, 0.34) : R2(0.1, 0.17) + 0.09 * (1 - d / 0.25), R2(0.42, 0.62));
      }
      if (est("doski")) for (const x0 of REI) for (const sd of [-1, 1]) for (let e = 0; e < 14; e++) {
        const x = x0 + R2(-0.34, 0.34);
        sad(x, gh(x) - 5e-3, sd * R2(0.56, 0.72), R2(0.07, 0.15), R2(0.36, 0.52));
      }
      const vd0 = B.VertexData.ExtractFromMesh(MP.trava[0]), kr = [];
      for (const [k, mas] of grup) {
        const m = new B.Mesh("mult-trava-kr." + k, scene);
        vd0.applyToMesh(m);
        m.material = MP.trava[0].material;
        m.isPickable = false;
        m.thinInstanceSetBuffer("matrix", new Float32Array(mas), 16, true);
        m.thinInstanceRefreshBoundingInfo(true);
        m.freezeWorldMatrix();
        m.doNotSyncBoundingInfo = true;
        kr.push(m);
      }
      MP.svet.kromka = true;
      MP.travaKr = kr;
      MP.stat.kromka = vs;
      snyat.push(() => {
        MP.svet.kromka = false;
        for (const m of kr) m.dispose();
      });
    }
    const fore = window.alpsForeRocks, ob = MP.trava && MP.trava[0];
    if (est("fronton")) {
      const d = scene.getMeshByName("chalet-kit-shed-plaster-1"), p = d && d.getVerticesData("position"), n = d && d.getVerticesData("normal"), uv = d && d.getVerticesData("uv");
      if (p && n && uv) {
        let k = -1;
        for (let i = 0; i < p.length; i += 3) if (n[i] < -0.95 && Math.abs(p[i + 1] - 1.5) < 0.01) {
          k = i / 3;
          break;
        }
        if (k >= 0) {
          const v = new B.VertexData(), q = [[1.47, -0.622], [1.69, -0.622], [2.135, 0], [1.69, 0.622], [1.47, 0.622]];
          v.positions = [];
          v.normals = [];
          v.uvs = [];
          v.colors = [];
          v.indices = [];
          for (const s of [-1, 1]) {
            const o = v.positions.length / 3;
            for (const [y, z] of q) {
              v.positions.push(s * 1.238, y, z);
              v.normals.push(s, 0, 0);
              v.uvs.push(uv[k * 2], uv[k * 2 + 1]);
              const t = 0.93 - 0.1 * cl((y - 1.55) / 0.5);
              v.colors.push(t, t * 0.96, t * 0.84, 1);
            }
            for (let j = 1; j < 4; j++) s < 0 ? v.indices.push(o, o + j, o + j + 1) : v.indices.push(o, o + j + 1, o + j);
            for (let j = 1; j < 4; j++) s < 0 ? v.indices.push(o, o + j + 1, o + j) : v.indices.push(o, o + j, o + j + 1);
          }
          const m = new B.Mesh("mult-fronton", scene);
          v.applyToMesh(m);
          m.material = d.material;
          m.parent = d;
          m.isPickable = false;
          m.receiveShadows = d.receiveShadows;
          m.computeWorldMatrix(true);
          m.freezeWorldMatrix();
          snyat.push(() => m.dispose(false, false));
        }
      }
    }
    if (est("nadpisi")) for (const mt of scene.materials) {
      if (!/^kit-sign-m-/.test(mt.name) || !mt.diffuseTexture || !mt.diffuseTexture.getContext) continue;
      const t = mt.diffuseTexture, c = t.getContext(), z = t.getSize().width / 512, X = Math.round(158 * z), Y = Math.round(38 * z), W = Math.round(322 * z), H = Math.round(196 * z), KM = 0.89;
      const A = c.getImageData(X, Y, W, H), orig = new ImageData(A.data.slice(), W, H), a = A.data, kr = new ImageData(W, H), k = kr.data, m = new Uint8Array(W * H);
      let est1 = 0;
      for (let q = 0; q < W * H; q++) {
        const L = (a[q * 4] + a[q * 4 + 1] + a[q * 4 + 2]) / 3, v = Math.max(0, Math.min(1, (150 - L) / 110));
        if (v > 0.03) {
          est1++;
          const x = q % W, y = q / W | 0;
          for (let j = -2; j <= 5; j++) for (let e = -2; e <= 5; e++) {
            const x1 = x + e, y1 = y + j;
            if (x1 >= 0 && x1 < W && y1 >= 0 && y1 < H) m[y1 * W + x1] = 1;
          }
        }
        k[q * 4] = 31;
        k[q * 4 + 1] = 15;
        k[q * 4 + 2] = 4;
        k[q * 4 + 3] = v * 255;
      }
      if (!est1 || est1 > W * H * 0.5) continue;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (!m[y * W + x]) continue;
        let e = x;
        while (e < W && m[y * W + e]) e++;
        const l = x - 1, i0 = l >= 0 ? l : Math.min(e, W - 1), i1 = e < W ? e : i0;
        for (let q = x; q < e; q++) {
          const f = (q - l) / (e - l);
          for (let j = 0; j < 3; j++) a[(y * W + q) * 4 + j] = a[(y * W + i0) * 4 + j] * (1 - f) + a[(y * W + i1) * 4 + j] * f;
        }
        x = e;
      }
      const ves = c.getImageData(0, 0, t.getSize().width, t.getSize().height), h = document.createElement("canvas");
      h.width = W;
      h.height = H;
      h.getContext("2d").putImageData(kr, 0, 0);
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.putImageData(A, X, Y);
      c.imageSmoothingQuality = "high";
      c.drawImage(h, X + W * (1 - KM) * 0.42, Y + H * (1 - KM) / 2, W * KM, H * KM);
      c.setTransform(z, 0, 0, z, 0, 0);
      c.fillStyle = "rgb(66,40,20)";
      c.beginPath();
      c.rect(-2, -2, 516, 280);
      c.roundRect(9, 9, 494, 254, 22);
      c.fill("evenodd");
      c.restore();
      t.update();
      MP.stat.nadpisi = (MP.stat.nadpisi || 0) + 1;
      const nazad = () => {
        c.putImageData(ves, 0, 0);
        c.putImageData(orig, X, Y);
        t.update();
      };
      snyat.push(nazad);
    }
    if (est("niz") && ob && fore && fore.slopeY) {
      const KUS = 12, grup = /* @__PURE__ */ new Map(), st = 1 / Math.sqrt(62), rocks = window.artDecoVeg?.rocks || fore.rocks || [], hs = (i, j) => {
        const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
        return v - Math.floor(v);
      }, sg = (v) => v * v * (3 - 2 * v), shum = (x, z) => {
        const i = Math.floor(x), j = Math.floor(z), u = sg(x - i), v = sg(z - j);
        return (hs(i, j) * (1 - u) + hs(i + 1, j) * u) * (1 - v) + (hs(i, j + 1) * (1 - u) + hs(i + 1, j + 1) * u) * v;
      };
      const po = /* @__PURE__ */ new Map();
      for (const q of rocks) for (let i = Math.floor(q[0] - q[2]); i <= Math.floor(q[0] + q[2]); i++) {
        if (!po.has(i)) po.set(i, []);
        po.get(i).push(q);
      }
      let vs = 0;
      for (let x = P.tx0; x < P.tx1; x += st) for (let z = -6.3; z < -3.42; z += st) {
        const X = x + (R() - 0.5) * st * 1.5, Z = z + (R() - 0.5) * st * 1.5, r = R(), a = R() * TAU;
        if ((po.get(Math.floor(X)) || []).some((q) => Math.hypot((X - q[0]) / q[2], (Z - q[1]) / q[3]) < 0.92)) continue;
        const pol = sg(shum(X * 0.52, Z * 0.75 + 7)), pu = shum(X * 2.2 + 40, Z * 2.7), h = 0.19 + 0.18 * pol + 0.27 * pu * pu + 0.08 * r, s = (0.72 + 0.7 * R()) * (1.25 - 0.8 * h) * 0.5, c = Math.cos(a) * s, sn = Math.sin(a) * s, k = Math.floor((X - P.tx0) / KUS);
        let g = grup.get(k);
        if (!g) grup.set(k, g = []);
        g.push(c, 0, -sn, 0, h * ((shum(X * 0.75 + 90, Z * 0.9) - 0.42) * 0.75), h, 0, 0, sn, 0, c, 0, X, fore.slopeY(X, Z) - 0.015, Z, 1);
        vs++;
      }
      const vd0 = B.VertexData.ExtractFromMesh(ob), niz = [];
      for (const [k, mas] of grup) {
        const m = new B.Mesh("mult-trava-niz." + k, scene);
        vd0.applyToMesh(m);
        m.material = ob.material;
        m.isPickable = false;
        m.thinInstanceSetBuffer("matrix", new Float32Array(mas), 16, true);
        m.thinInstanceRefreshBoundingInfo(true);
        m.freezeWorldMatrix();
        m.doNotSyncBoundingInfo = true;
        m.setEnabled(false);
        niz.push(m);
      }
      let vid = false;
      const pr = () => {
        const v = engine.getAspectRatio(camera) < 1.25;
        if (v !== vid) {
          vid = v;
          for (const m of niz) m.setEnabled(v);
        }
      };
      pr();
      const o = engine.onResizeObservable.add(pr);
      MP.stat.niz = vs;
      snyat.push(() => {
        engine.onResizeObservable.remove(o);
        for (const m of niz) m.dispose();
      });
    }
  });
})();
