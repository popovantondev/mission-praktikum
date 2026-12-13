"use strict";
(() => {
  function createAlps(scene, groundHeight) {
    const B = window.BABYLON;
    const V = B.Vector3;
    const C = B.Color3;
    const mats = {};
    const mat = (key, color, emissive = 0) => {
      if (!mats[key]) {
        const m = new B.StandardMaterial("alps-" + key, scene);
        m.diffuseColor = new C(color[0], color[1], color[2]);
        m.specularColor = C.Black();
        m.backFaceCulling = false;
        if (emissive) m.emissiveColor = new C(color[0] * emissive, color[1] * emissive, color[2] * emissive);
        mats[key] = m;
      }
      return mats[key];
    };
    const colors = {
      far: mat("far", [0.33, 0.52, 0.67]),
      farLight: mat("far-light", [0.48, 0.66, 0.76]),
      mid: mat("mid", [0.28, 0.46, 0.58]),
      midLight: mat("mid-light", [0.56, 0.7, 0.75]),
      snow: mat("snow", [0.91, 0.96, 0.98]),
      snowShade: mat("snow-shade", [0.72, 0.85, 0.9]),
      pine: mat("pine", [0.08, 0.3, 0.24]),
      pineLight: mat("pine-light", [0.15, 0.42, 0.32]),
      trunk: mat("trunk", [0.31, 0.2, 0.13]),
      grass: mat("grass", [0.52, 0.62, 0.27]),
      grassLight: mat("grass-light", [0.65, 0.73, 0.34]),
      cow: mat("cow", [0.43, 0.19, 0.57]),
      cowLight: mat("cow-light", [0.63, 0.36, 0.7]),
      cream: mat("cream", [0.97, 0.91, 0.78]),
      roof: mat("roof", [0.57, 0.2, 0.17]),
      wood: mat("wood", [0.62, 0.39, 0.24]),
      window: mat("window", [0.89, 0.72, 0.38], 0.28)
    };
    const groundAt = (x) => typeof groundHeight === "function" ? groundHeight(x) : -4 * x / 52;
    const hillAt = (x) => groundAt(x) + 0.12 + 0.12 * Math.sin(x * 0.31);
    const vcMat = new B.StandardMaterial("alps-vc", scene);
    vcMat.diffuseColor = C.White();
    vcMat.specularColor = C.Black();
    vcMat.backFaceCulling = false;
    if (window.MPSurface) window.MPSurface.attach(B, vcMat, { far: 26, scale: [1.5, 1, 3, 2.4], bump: [1.1, 0.6, 1, 1.1], color: [0.55, 0.42, 0.5, 0.55] });
    let SA = 1;
    let seed = 7;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const newBuf = () => ({ pos: [], nor: [], col: [], idx: [] });
    const FACE_CONV = (() => {
      const pr = [];
      B.VertexData.ComputeNormals([0, 0, 0, 1, 0, 0, 0, 1, 0], [0, 1, 2], pr);
      return pr[2] > 0 ? 1 : -1;
    })();
    function face(b, pts, col, ref) {
      const [p0, p1, p2] = pts;
      let nx = (p1[1] - p0[1]) * (p2[2] - p0[2]) - (p1[2] - p0[2]) * (p2[1] - p0[1]);
      let ny = (p1[2] - p0[2]) * (p2[0] - p0[0]) - (p1[0] - p0[0]) * (p2[2] - p0[2]);
      let nz = (p1[0] - p0[0]) * (p2[1] - p0[1]) - (p1[1] - p0[1]) * (p2[0] - p0[0]);
      const l = Math.hypot(nx, ny, nz) || 1;
      nx /= l;
      ny /= l;
      nz /= l;
      const cx = (p0[0] + p1[0] + p2[0]) / 3 - ref[0], cy = (p0[1] + p1[1] + p2[1]) / 3 - ref[1], cz = (p0[2] + p1[2] + p2[2]) / 3 - ref[2];
      const flip = nx * cx + ny * cy + nz * cz < 0;
      if (flip) {
        nx = -nx;
        ny = -ny;
        nz = -nz;
      }
      const i0 = b.pos.length / 3;
      for (const p of pts) {
        b.pos.push(p[0], p[1], p[2]);
        b.nor.push(nx, ny, nz);
        b.col.push(col[0], col[1], col[2], SA);
      }
      const rev = flip !== FACE_CONV < 0;
      for (let k = 1; k < pts.length - 1; k++) if (rev) b.idx.push(i0, i0 + k + 1, i0 + k);
      else b.idx.push(i0, i0 + k, i0 + k + 1);
    }
    const shade = (c, k) => [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)];
    function cone(b, cx, by, cz, r, h, seg, col, yaw = 0) {
      const ref = [cx, by + h * 0.35, cz], top = [cx, by + h, cz];
      for (let i = 0; i < seg; i++) {
        const a0 = yaw + i / seg * Math.PI * 2, a1 = yaw + (i + 1) / seg * Math.PI * 2;
        face(b, [top, [cx + Math.cos(a0) * r, by, cz + Math.sin(a0) * r], [cx + Math.cos(a1) * r, by, cz + Math.sin(a1) * r]], shade(col, 0.88 + 0.24 * (i % 3 / 2)), ref);
      }
    }
    function prism(b, cx, by, cz, r0, r1, h, seg, col) {
      const ref = [cx, by + h / 2, cz];
      for (let i = 0; i < seg; i++) {
        const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
        face(b, [
          [cx + Math.cos(a0) * r0, by, cz + Math.sin(a0) * r0],
          [cx + Math.cos(a1) * r0, by, cz + Math.sin(a1) * r0],
          [cx + Math.cos(a1) * r1, by + h, cz + Math.sin(a1) * r1],
          [cx + Math.cos(a0) * r1, by + h, cz + Math.sin(a0) * r1]
        ], shade(col, 0.9 + 0.2 * (i % 2)), ref);
      }
    }
    function pushQ(b, pts, nrs, col) {
      const g = [0, 1, 2].map((j) => 0);
      const [p0, p1, p2] = pts;
      g[0] = (p1[1] - p0[1]) * (p2[2] - p0[2]) - (p1[2] - p0[2]) * (p2[1] - p0[1]);
      g[1] = (p1[2] - p0[2]) * (p2[0] - p0[0]) - (p1[0] - p0[0]) * (p2[2] - p0[2]);
      g[2] = (p1[0] - p0[0]) * (p2[1] - p0[1]) - (p1[1] - p0[1]) * (p2[0] - p0[0]);
      let dd = 0;
      for (const n of nrs) dd += g[0] * n[0] + g[1] * n[1] + g[2] * n[2];
      const i0 = b.pos.length / 3;
      pts.forEach((p, k) => {
        const n = nrs[k];
        b.pos.push(p[0], p[1], p[2]);
        b.nor.push(n[0], n[1], n[2]);
        const kk = 0.9 + 0.17 * n[1] - 0.06 * Math.abs(n[0]) + 0.03 * n[2];
        b.col.push(Math.min(1, col[0] * kk), Math.min(1, col[1] * kk), Math.min(1, col[2] * kk), SA);
      });
      const q = pts.length === 4, o = dd * FACE_CONV >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      for (let k = 0; k < (q ? 6 : 3); k++) b.idx.push(i0 + o[k]);
    }
    function bbox(b, cx, cy, cz, w, h, d, col, r, rotX = 0) {
      const H = [w / 2, h / 2, d / 2];
      r = Math.min(r, Math.min(...H) * 0.9);
      const cs = Math.cos(rotX), sn = Math.sin(rotX);
      const T = (p) => [cx + p[0], cy + p[1] * cs - p[2] * sn, cz + p[1] * sn + p[2] * cs], Nn = (n) => [n[0], n[1] * cs - n[2] * sn, n[1] * sn + n[2] * cs];
      const E = (ax, s) => {
        const v = [0, 0, 0];
        v[ax] = s;
        return v;
      };
      const mk = (c) => c;
      for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) {
        const a1 = (ax + 1) % 3, a2 = (ax + 2) % 3, pts = [];
        for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          const p = [0, 0, 0];
          p[ax] = s * H[ax];
          p[a1] = u * (H[a1] - r);
          p[a2] = v * (H[a2] - r);
          pts.push(T(p));
        }
        const n = Nn(E(ax, s));
        pushQ(b, pts, [n, n, n, n], col);
      }
      for (let a = 0; a < 3; a++) for (let c2 = a + 1; c2 < 3; c2++) {
        const c = 3 - a - c2;
        for (const sa of [-1, 1]) for (const sc of [-1, 1]) {
          const pts = [], nrs = [];
          for (const t of [-1, 1]) {
            const p1 = [0, 0, 0], p2 = [0, 0, 0];
            p1[a] = sa * H[a];
            p1[c2] = sc * (H[c2] - r);
            p1[c] = t * (H[c] - r);
            p2[a] = sa * (H[a] - r);
            p2[c2] = sc * H[c2];
            p2[c] = t * (H[c] - r);
            pts.push(T(p1), T(p2));
            nrs.push(Nn(E(a, sa)), Nn(E(c2, sc)));
          }
          pushQ(b, [pts[0], pts[1], pts[3], pts[2]], [nrs[0], nrs[1], nrs[3], nrs[2]], col);
        }
      }
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
        const S = [sx, sy, sz], P3 = [0, 1, 2].map((ax) => {
          const p = S.map((sg, j) => sg * (H[j] - r));
          p[ax] = S[ax] * H[ax];
          return T(p);
        });
        pushQ(b, P3, [0, 1, 2].map((ax) => Nn(E(ax, S[ax]))), col);
      }
    }
    const box = (b, cx, cy, cz, w, h, d, col) => bbox(b, cx, cy, cz, w, h, d, col, Math.min(0.04, Math.min(w, h, d) * 0.4));
    function lump(b, cx, by, cz, rx, ry, rz, col, seg = 8, jit = 0.22) {
      const big = rx > 0.15, S = big ? 18 : Math.max(8, Math.min(seg, 10)), Rg = big ? 8 : 4;
      const p1 = rnd() * 6.28, p2 = rnd() * 6.28, p3 = rnd() * 6.28, yaw = rnd() * 6.28, tx = (rnd() - 0.5) * 0.25, tz = (rnd() - 0.5) * 0.25;
      const nz = (a, e) => 1 + jit * 0.5 * (Math.sin(a * 2 + p1 + e * 1.3) + 0.6 * Math.sin(a * 3 + p2 - e) + 0.4 * Math.sin(a + p3));
      const rings = [];
      for (let r = 0; r < Rg; r++) {
        const ph = r / Rg * Math.PI / 2 * 0.96, kk = Math.cos(ph), hh = Math.sin(ph);
        rings.push(Array.from({ length: S }, (_, i) => {
          const a = i / S * Math.PI * 2, f = nz(a, hh);
          return [cx + Math.cos(a + yaw) * rx * kk * f, by + ry * (hh * 1.04 - 0.14 * (1 - r / Rg)) * (0.94 + 0.12 * nz(a + 1.7, 0)), cz + Math.sin(a + yaw) * rz * kk * f];
        }));
      }
      const top = [cx + tx * rx * 0.3, by + ry * (1 + 0.08 * (nz(p3, 1) - 1)), cz + tz * rz * 0.3], ref = [cx, by + ry * 0.1, cz];
      for (let i = 0; i < S; i++) {
        const n = (i + 1) % S, k = 0.96 + 0.08 * Math.sin(i / S * 6.28 + p1);
        for (let r = 0; r < Rg - 1; r++) face(b, [rings[r][i], rings[r][n], rings[r + 1][n], rings[r + 1][i]], shade(col, (0.7 + 0.4 * (r + 0.5) / Rg) * k), ref);
        face(b, [rings[Rg - 1][i], rings[Rg - 1][n], top], shade(col, 1.1 * k), ref);
      }
    }
    function smoothBuf(b) {
      const map = /* @__PURE__ */ new Map(), P = [], N = [], Cc = [], cnt = [], remap = [];
      for (let i = 0; i < b.pos.length; i += 3) {
        const key = Math.round(b.pos[i] * 1e3) + "," + Math.round(b.pos[i + 1] * 1e3) + "," + Math.round(b.pos[i + 2] * 1e3);
        let id = map.get(key);
        if (id === void 0) {
          id = P.length;
          map.set(key, id);
          P.push([b.pos[i], b.pos[i + 1], b.pos[i + 2]]);
          N.push([0, 0, 0]);
          Cc.push([0, 0, 0, b.col[i / 3 * 4 + 3]]);
          cnt.push(0);
        }
        remap.push(id);
        const j = i / 3 * 4;
        N[id][0] += b.nor[i];
        N[id][1] += b.nor[i + 1];
        N[id][2] += b.nor[i + 2];
        Cc[id][0] += b.col[j];
        Cc[id][1] += b.col[j + 1];
        Cc[id][2] += b.col[j + 2];
        cnt[id]++;
      }
      const o = newBuf();
      P.forEach((p, id) => {
        const n = N[id], l = Math.hypot(n[0], n[1], n[2]) || 1, c = cnt[id];
        o.pos.push(p[0], p[1], p[2]);
        o.nor.push(n[0] / l, n[1] / l, n[2] / l);
        o.col.push(Cc[id][0] / c, Cc[id][1] / c, Cc[id][2] / c, Cc[id][3] ?? 1);
      });
      for (let i = 0; i < b.idx.length; i += 3) {
        const a = remap[b.idx[i]], c = remap[b.idx[i + 1]], d = remap[b.idx[i + 2]];
        if (a !== c && c !== d && a !== d) o.idx.push(a, c, d);
      }
      return o;
    }
    function toMesh(name, b, smooth) {
      if (smooth) b = smoothBuf(b);
      const m = new B.Mesh(name, scene);
      const vd = new B.VertexData();
      vd.positions = b.pos;
      vd.normals = b.nor;
      vd.colors = b.col;
      vd.indices = b.idx;
      vd.applyToMesh(m);
      m.material = vcMat;
      m.isPickable = false;
      m.freezeWorldMatrix();
      m.doNotSyncBoundingInfo = true;
      return m;
    }
    const PINE = [0.08, 0.3, 0.24], PINE2 = [0.15, 0.42, 0.32], TRUNK = [0.31, 0.2, 0.13];
    const lerp3 = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t];
    function blob(b, cx, cy, cz, rx, ry, rz, col, seg = 8, rings = 3, jit = 0) {
      const pts = [[cx, cy - ry, cz]];
      for (let k = 1; k <= rings; k++) {
        const ph = -Math.PI / 2 + Math.PI * k / (rings + 1), c = Math.cos(ph), sn = Math.sin(ph);
        pts.push(Array.from({ length: seg }, (_, i) => {
          const a = i / seg * Math.PI * 2, j = jit ? 1 + (rnd() - 0.5) * jit : 1;
          return [cx + Math.cos(a) * rx * c * j, cy + sn * ry * j, cz + Math.sin(a) * rz * c * j];
        }));
      }
      pts.push([cx, cy + ry, cz]);
      const ref = [cx, cy, cz], lv = (k) => 0.78 + 0.34 * Math.min(1, k / (rings + 1));
      for (let i = 0; i < seg; i++) {
        const n = (i + 1) % seg, w = 1;
        face(b, [pts[0], pts[1][n], pts[1][i]], shade(col, lv(0.3) * w), ref);
        for (let k = 1; k < rings; k++) face(b, [pts[k][i], pts[k][n], pts[k + 1][n], pts[k + 1][i]], shade(col, lv(k + 0.5) * w), ref);
        face(b, [pts[rings][i], pts[rings][n], pts[rings + 1]], shade(col, lv(rings + 0.8) * w), ref);
      }
    }
    function petalFlower(b, cx, cy, cz, r, col, ph = 0) {
      const n = col[0] > 0.9 && col[1] > 0.9 ? 8 : 5, tilt = 0.75, N = [0, Math.cos(tilt), -Math.sin(tilt)], U = [1, 0, 0], Vv = [0, Math.sin(tilt), Math.cos(tilt)], ref = [cx - N[0], cy - N[1], cz - N[2]];
      for (let k = 0; k < n; k++) {
        const a = k / n * 6.283 + ph, ca = Math.cos(a), sa = Math.sin(a), dir = [U[0] * ca + Vv[0] * sa, U[1] * ca + Vv[1] * sa, U[2] * ca + Vv[2] * sa], pp = [U[0] * -sa + Vv[0] * ca, U[1] * -sa + Vv[1] * ca, U[2] * -sa + Vv[2] * ca];
        const L = r * (n > 5 ? 0.42 : 0.5), Wd = r * (n > 5 ? 0.16 : 0.3), pc = [cx + dir[0] * r * 0.52, cy + dir[1] * r * 0.52, cz + dir[2] * r * 0.52], pts = [];
        for (let g = 0; g < 7; g++) {
          const t = g / 7 * 6.283, cu = 0.18 * r * (0.5 + 0.5 * Math.cos(t));
          pts.push([pc[0] + dir[0] * Math.cos(t) * L + pp[0] * Math.sin(t) * Wd + N[0] * cu, pc[1] + dir[1] * Math.cos(t) * L + pp[1] * Math.sin(t) * Wd + N[1] * cu, pc[2] + dir[2] * Math.cos(t) * L + pp[2] * Math.sin(t) * Wd + N[2] * cu]);
        }
        face(b, pts, shade(col, 0.92 + 0.12 * (k * 3 % 4) / 3), ref);
      }
      blob(b, cx + N[0] * r * 0.06, cy + N[1] * r * 0.06, cz + N[2] * r * 0.06, r * 0.22, r * 0.16, r * 0.22, [0.95, 0.72, 0.18], 6, 2);
    }
    function tube(b, p0, p1, r0, r1, seg, col) {
      const s0 = SA;
      if (col === TRUNK) SA = 0.6;
      tube0(b, p0, p1, r0, r1, seg, col);
      SA = s0;
    }
    function tube0(b, p0, p1, r0, r1, seg, col) {
      const d = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], L = Math.hypot(d[0], d[1], d[2]) || 1;
      d[0] /= L;
      d[1] /= L;
      d[2] /= L;
      const up = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      let e1 = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]];
      const l1 = Math.hypot(...e1);
      e1 = e1.map((v) => v / l1);
      const e2 = [d[1] * e1[2] - d[2] * e1[1], d[2] * e1[0] - d[0] * e1[2], d[0] * e1[1] - d[1] * e1[0]];
      const ring = (p, r) => Array.from({ length: seg }, (_, i) => {
        const a = i / seg * Math.PI * 2, c = Math.cos(a) * r, s2 = Math.sin(a) * r;
        return [p[0] + e1[0] * c + e2[0] * s2, p[1] + e1[1] * c + e2[1] * s2, p[2] + e1[2] * c + e2[2] * s2];
      });
      const a0 = ring(p0, r0), a1 = ring(p1, r1), ref = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2];
      if (col === TRUNK && r0 >= 0.03 && seg >= 7) {
        const H = (u, v) => {
          const t = Math.sin(u * 127.1 + v * 311.7 + p0[0] * 91.3 + p0[1] * 17.9) * 43758.5453;
          return t - Math.floor(t);
        };
        const SG = seg + 3, NJ = Math.min(6, Math.max(2, Math.ceil(L / 0.11))), rings = [];
        for (let j = 0; j <= NJ; j++) {
          const f = j / NJ, r = r0 + (r1 - r0) * f, c = [p0[0] + d[0] * L * f, p0[1] + d[1] * L * f, p0[2] + d[2] * L * f], row2 = [];
          for (let i = 0; i < SG; i++) {
            const a = i / SG * Math.PI * 2, w = 1 + 0.07 * (H(i, 0) - 0.5) * 2 + 0.04 * Math.sin(f * 9 + i * 1.7), cc = Math.cos(a) * r * w, ss = Math.sin(a) * r * w;
            row2.push([c[0] + e1[0] * cc + e2[0] * ss, c[1] + e1[1] * cc + e2[1] * ss, c[2] + e1[2] * cc + e2[2] * ss]);
          }
          rings.push(row2);
        }
        for (let j = 0; j < NJ; j++) for (let i = 0; i < SG; i++) {
          const n = (i + 1) % SG;
          const furrow = H(i, 0) < 0.38 ? 0.62 : 1, plate = 0.86 + 0.28 * H(i, j >> 1), moss = 1 - 0.1 * Math.max(0, Math.sin(j * 1.3 + i * 0.9)), k = shade(col, Math.min(1.3, 1.23 * furrow * plate * (0.9 + 0.14 * (i % 2)) * moss));
          face(b, [rings[j][i], rings[j][n], rings[j + 1][n], rings[j + 1][i]], k, ref);
        }
        return;
      }
      for (let i = 0; i < seg; i++) {
        const n = (i + 1) % seg, k = shade(col, 0.88 + 0.22 * (i % 2));
        if (r1 > 0) face(b, [a0[i], a0[n], a1[n], a1[i]], k, ref);
        else face(b, [a0[i], a0[n], p1], k, ref);
      }
    }
    function conifer(b, x, y0, z, H, R, N, seg, c0, c1, droop, lean, rot, tone, o = {}) {
      const rs = o.rs, air = o.air || 0, lob = o.lob ?? 0.14, tj = o.tj ?? 0.12, step = H / (N + 0.7), lo = seg <= 9;
      const PR = [[-0.15, 0.52 - 0.34 * air, 0.74], [-0.04, 0.9 - 0.12 * air, 0.86], [0.06, 1, 0.98], [0.3, 0.72 - 0.06 * air, 1.08], [0.66, 0.46, 1.14]], DW = [0.15, 0.6, 1, 0.5, 0.1];
      const radT = (t) => R * (1 - 0.8 * Math.pow(t / (N - 1 || 1), 0.85)) + 0.04 * R;
      const rings = [];
      for (let t = 0; t < N; t++) {
        const rr = radT(t) * (1 + (rs() - 0.5) * tj), f = t / (N - 1 || 1), ph1 = rs() * 6.28, ph2 = rs() * 6.28, k1 = 3 + (rs() * 2 | 0), a2 = lo ? 0 : lob * 0.5;
        PR.forEach(([du, rk, dk], q) => {
          const pts = [], lbs = [];
          for (let i = 0; i < seg; i++) {
            const a = i / seg * Math.PI * 2, l1 = Math.cos(a * k1 + ph1), r2 = rr * rk * (1 + lob * l1 + a2 * Math.cos(a * 5 + ph2));
            pts.push([x + lean * (y0 + (t + du) * step - y0) + Math.cos(a + rot) * r2, y0 + (t + du) * step - droop * rr * DW[q] * (0.5 + 0.5 * l1), z + Math.sin(a + rot) * r2]);
            lbs.push(l1);
          }
          rings.push({ y: y0 + (t + du) * step, k: dk, f, pts, lbs });
        });
      }
      const rl = radT(N - 1);
      [[N + 0.22, 0.34, 1.16], [N + 0.45, 0.22, 1.18], [N + 0.62, 0.11, 1.2]].forEach(([u, k, kk]) => rings.push({
        y: y0 + u * step,
        k: kk,
        f: 1,
        lbs: new Array(seg).fill(0),
        pts: Array.from({ length: seg }, (_, i) => {
          const a = i / seg * Math.PI * 2;
          return [x + lean * (u * step) + Math.cos(a) * rl * k, y0 + u * step, z + Math.sin(a) * rl * k];
        })
      }));
      const apex = [x + lean * H, y0 + (N + 0.72) * step, z], last = rings[rings.length - 1];
      const colOf = (rg, kk, lb) => shade(lerp3(c0, c1, Math.min(1, rg.f * 0.7 + tone * 0.4)), kk * (0.92 + tone * 0.16) * (1 + 0.06 * lb));
      for (let q = 0; q < rings.length - 1; q++) {
        const A = rings[q], B2 = rings[q + 1], yc = (A.y + B2.y) / 2, ax = x + lean * (yc - y0), kk = (A.k + B2.k) / 2;
        for (let i = 0; i < seg; i++) {
          const n = (i + 1) % seg;
          face(b, [A.pts[i], A.pts[n], B2.pts[n], B2.pts[i]], colOf(B2, kk, (B2.lbs[i] + B2.lbs[n]) / 2), [ax, yc, z]);
        }
      }
      for (let i = 0; i < seg; i++) face(b, [last.pts[i], last.pts[(i + 1) % seg], apex], colOf(last, 1.2, 0), [x + lean * (last.y - y0), last.y, z]);
    }
    function crown(b, cx, cy, cz, Rx, Ry, Rz, col, rs, lo) {
      const S = lo ? 12 : 22, Rg = lo ? 7 : 12, lobes = [], n = 5 + (rs() * 3 | 0);
      for (let i = 0; i < n; i++) {
        const a = rs() * 6.283, el = -0.15 + rs() * 1, c = Math.sqrt(1 - Math.min(1, el * el));
        lobes.push({ d: [Math.cos(a) * c, el, Math.sin(a) * c], s: 0.22 + 0.22 * rs(), amp: 0.14 + 0.2 * rs() });
      }
      const dir = (r, i) => {
        const ph = -Math.PI / 2 + Math.PI * r / Rg, a = i / S * Math.PI * 2;
        return [Math.cos(a) * Math.cos(ph), Math.sin(ph), Math.sin(a) * Math.cos(ph)];
      };
      const fld = (d) => {
        let f = 1;
        for (const l of lobes) f += l.amp * Math.exp(-(1 - (d[0] * l.d[0] + d[1] * l.d[1] + d[2] * l.d[2])) / l.s);
        return f;
      };
      const grid = [];
      for (let r = 0; r <= Rg; r++) {
        const row2 = [];
        for (let i = 0; i < (r === 0 || r === Rg ? 1 : S); i++) {
          const d = dir(r, i), f = fld(d) * 0.82;
          row2.push({ p: [cx + d[0] * Rx * f, cy + d[1] * Ry * f * (d[1] < 0 ? 0.62 : 1), cz + d[2] * Rz * f], k: 0.66 + 0.46 * (0.5 + 0.5 * d[1]) + 0.22 * (f / 0.82 - 1.15) });
        }
        grid.push(row2);
      }
      const ref = [cx, cy, cz], at = (r, i) => grid[r].length === 1 ? grid[r][0] : grid[r][i % S];
      for (let r = 0; r < Rg; r++) for (let i = 0; i < S; i++) {
        const A = at(r, i), B2 = at(r, i + 1), C2 = at(r + 1, i + 1), D = at(r + 1, i), k = (A.k + B2.k + C2.k + D.k) / 4;
        const pts = r === 0 ? [A.p, C2.p, D.p] : r === Rg - 1 ? [A.p, B2.p, C2.p] : [A.p, B2.p, C2.p, D.p];
        face(b, pts, shade(col, Math.max(0.5, k)), ref);
      }
      return (d, k = 1) => {
        const f = fld(d) * 0.82 * k;
        return [cx + d[0] * Rx * f, cy + d[1] * Ry * f * (d[1] < 0 ? 0.62 : 1), cz + d[2] * Rz * f];
      };
    }
    function clusterCrown(b, cx, cy, cz, Rx, Ry, Rz, col, rs, lo, o = {}) {
      const nC = o.n ?? (lo ? 6 : 10 + (rs() * 4 | 0)), S = lo ? 8 : 11, Rg = lo ? 4 : 6, cl = [];
      cl.push({ d: [0, 0.15, 0], r: 0.62, t: 0.92 });
      for (let i = 0; i < nC; i++) {
        const a = i / nC * 6.283 + rs() * 0.9, el = o.flat ? -0.1 + rs() * 0.45 : -0.35 + rs() * 1.25, ce = Math.cos(el);
        cl.push({ d: [Math.cos(a) * ce * (0.62 + 0.2 * rs()), Math.sin(el) * (0.62 + 0.2 * rs()), Math.sin(a) * ce * (0.62 + 0.2 * rs())], r: 0.34 + 0.2 * rs(), t: 0.86 + 0.26 * rs() });
      }
      for (const c of cl) {
        const px = cx + c.d[0] * Rx, py = cy + c.d[1] * Ry, pz = cz + c.d[2] * Rz, rr = c.r * (Rx + Ry + Rz) / 3, ph = rs() * 6.28, ph2 = rs() * 6.28;
        const grid = [];
        for (let r = 0; r <= Rg; r++) {
          const row2 = [], phi = -Math.PI / 2 + Math.PI * r / Rg;
          for (let i = 0; i < (r === 0 || r === Rg ? 1 : S); i++) {
            const a = i / S * Math.PI * 2, dx = Math.cos(a) * Math.cos(phi), dy = Math.sin(phi), dz = Math.sin(a) * Math.cos(phi);
            const f = 1 + 0.13 * Math.sin(a * 3 + ph + dy * 2) + 0.08 * Math.sin(a * 5 + ph2 - dy * 3);
            const up = 0.5 + 0.5 * dy, gy = (py - cy) / Ry;
            row2.push({ p: [px + dx * rr * f, py + dy * rr * f * (dy < 0 ? 0.7 : 0.92), pz + dz * rr * f], k: c.t * (0.58 + 0.38 * up + 0.22 * Math.max(-0.5, gy)) });
          }
          grid.push(row2);
        }
        const at = (r, i) => grid[r].length === 1 ? grid[r][0] : grid[r][i % S], ref = [px, py, pz];
        for (let r = 0; r < Rg; r++) for (let i = 0; i < S; i++) {
          const A = at(r, i), B2 = at(r, i + 1), C2 = at(r + 1, i + 1), D = at(r + 1, i), k = (A.k + B2.k + C2.k + D.k) / 4;
          face(b, r === 0 ? [A.p, C2.p, D.p] : r === Rg - 1 ? [A.p, B2.p, C2.p] : [A.p, B2.p, C2.p, D.p], shade(col, Math.max(0.42, k)), ref);
        }
      }
      return (d, k = 1) => [cx + d[0] * Rx * 0.82 * k, cy + d[1] * Ry * 0.82 * k, cz + d[2] * Rz * 0.82 * k];
    }
    function leaves(b, surf, ctr, col, rs, n, sz) {
      for (let i = 0; i < n; i++) {
        const a = rs() * 6.283, el = -0.45 + rs() * 1.5, ce = Math.cos(el), d = [Math.cos(a) * ce, Math.sin(el), Math.sin(a) * ce];
        const p = surf(d, 0.99 + 0.14 * rs());
        let t1 = [-d[2], 0, d[0]];
        const l1 = Math.hypot(t1[0], t1[2]) || 1;
        t1 = [t1[0] / l1, 0, t1[2] / l1];
        const t2 = [d[1] * t1[2] - d[2] * t1[1], d[2] * t1[0] - d[0] * t1[2], d[0] * t1[1] - d[1] * t1[0]];
        const rot = rs() * 3.14, ca = Math.cos(rot), sa = Math.sin(rot), r = sz * (0.7 + 0.6 * rs()), el2 = 0.4 + 0.35 * rs();
        const u = [t1[0] * ca + t2[0] * sa, t1[1] * ca + t2[1] * sa, t1[2] * ca + t2[2] * sa], v = [t2[0] * ca - t1[0] * sa, t2[1] * ca - t1[1] * sa, t2[2] * ca - t1[2] * sa];
        const tilt = (rs() - 0.5) * 2.2, lift = r * 0.5;
        const ring = Array.from({ length: 8 }, (_, q) => {
          const g = q / 8 * 6.283, x1 = Math.cos(g) * r, y1 = Math.sin(g) * r * el2, w = (0.5 + 0.5 * Math.cos(g)) * tilt * r * 0.8;
          return [p[0] + u[0] * x1 + v[0] * y1 + d[0] * w, p[1] + u[1] * x1 + v[1] * y1 + d[1] * w + (d[1] < 0 ? 0 : 0), p[2] + u[2] * x1 + v[2] * y1 + d[2] * w];
        });
        const top = [p[0] + d[0] * lift, p[1] + d[1] * lift, p[2] + d[2] * lift];
        const kk = 0.78 + 0.5 * rs() + 0.18 * d[1], hue = rs();
        const c = shade([col[0] * (0.92 + 0.2 * hue), col[1] * (0.96 + 0.08 * hue), col[2] * (0.85 + 0.1 * (1 - hue))], kk);
        for (let q = 0; q < 8; q++) face(b, [top, ring[q], ring[(q + 1) % 8]], c, ctr);
      }
    }
    function branches(b, surf, from, ctr, s, rs, lo) {
      const nb = lo ? 3 : 5 + (rs() * 3 | 0);
      for (let i = 0; i < nb; i++) {
        const a = i / nb * 6.283 + rs() * 0.9, el = -0.35 + rs() * 0.7, ce = Math.cos(el), d = [Math.cos(a) * ce, Math.sin(el), Math.sin(a) * ce];
        const e = surf(d, 0.74 + 0.1 * rs()), st = [from[0], from[1] - (0.1 + 0.25 * rs()) * s, from[2]];
        const mid = [(st[0] + e[0]) / 2, (st[1] + e[1]) / 2 + 0.06 * s, (st[2] + e[2]) / 2];
        tube(b, st, mid, 0.034 * s, 0.026 * s, lo ? 4 : 5, TRUNK);
        tube(b, mid, e, 0.026 * s, 0.012 * s, lo ? 4 : 5, TRUNK);
        if (!lo) for (let j = 0; j < 2; j++) {
          const d2 = [d[0] + (rs() - 0.5) * 0.9, d[1] + (rs() - 0.5) * 0.5, d[2] + (rs() - 0.5) * 0.9], q = surf(d2, 0.72 + 0.08 * rs());
          tube(b, [mid[0] + (e[0] - mid[0]) * 0.4, mid[1] + (e[1] - mid[1]) * 0.4, mid[2] + (e[2] - mid[2]) * 0.4], q, 0.014 * s, 5e-3 * s, 4, TRUNK);
        }
      }
    }
    function treeInto(b, x, y, z, s, kind, tone, lo) {
      SA = 0.7;
      treeInto0(b, x, y, z, s, kind, tone, lo);
      SA = 1;
    }
    function treeInto0(b, x, y, z, s, kind, tone, lo) {
      const seg = lo ? 8 : 12, rot = x * 1.7 % 6.28, lean = (x * 0.37 % 1 - 0.5) * 0.1;
      if (kind === 0 || kind === 1 || kind === 4 || kind === 6) {
        let q = Math.floor(Math.abs(x) * 977 + 13) % 2147483647 || 1;
        const rs = () => (q = q * 16807 % 2147483647) / 2147483647;
        rs();
        rs();
        const fir = kind === 1, larch = kind === 6, bush = kind === 4, ss = bush ? s * 0.5 : s, v1 = rs(), v2 = rs(), v3 = rs();
        const N = lo ? 3 : bush ? 3 : larch ? 4 + (v1 * 2 | 0) : fir ? 6 + (v1 * 3 | 0) : 5 + (v1 * 3 | 0);
        const H = (larch ? 1.6 + 0.4 * v2 : fir ? 1.8 + 0.35 * v2 : 1.45 + 0.3 * v2) * ss, R = (larch ? 0.4 + 0.1 * v3 : fir ? 0.3 + 0.07 * v3 : 0.46 + 0.12 * v3) * ss, y1 = 0.3 * ss;
        const c0 = larch ? lerp3([0.34, 0.47, 0.2], [0.44, 0.51, 0.21], v2) : fir ? lerp3([0.09, 0.31, 0.29], [0.11, 0.34, 0.31], v2) : lerp3([0.07, 0.26, 0.19], [0.09, 0.3, 0.22], v2);
        const c1 = larch ? lerp3([0.55, 0.66, 0.32], [0.67, 0.69, 0.34], v3) : fir ? lerp3([0.17, 0.44, 0.38], [0.21, 0.48, 0.42], v3) : lerp3([0.15, 0.4, 0.26], [0.19, 0.46, 0.28], v3);
        const ln = lean + (v1 - 0.5) * 0.07;
        tube(b, [x, y - 0.02 * ss, z], [x + ln * (0.3 * ss), y + 0.32 * ss, z], 0.085 * ss, 0.062 * ss, lo ? 5 : 7, TRUNK);
        tube(b, [x + ln * (0.3 * ss), y + 0.32 * ss, z], [x + ln * (0.6 * ss), y + 0.62 * ss, z], 0.062 * ss, 0.05 * ss, lo ? 5 : 7, TRUNK);
        conifer(
          b,
          x,
          y + y1,
          z,
          H - y1,
          R,
          N,
          lo ? 9 : 16,
          c0,
          c1,
          larch ? 0.2 : fir ? 0.07 : 0.13,
          ln,
          rot + v3 * 6.28,
          tone,
          { rs, air: larch ? 0.7 : 0, lob: larch ? 0.2 : fir ? 0.05 : 0.09, tj: larch ? 0.2 : fir ? 0.07 : 0.14 }
        );
      } else if (kind === 3) {
        const tx = x + 0.1 * s, ty = y + 1.15 * s;
        tube(b, [x, y, z], [x + 0.03 * s, y + 0.6 * s, z], 0.075 * s, 0.06 * s, 5, TRUNK);
        tube(b, [x + 0.03 * s, y + 0.6 * s, z], [tx, ty, z], 0.06 * s, 0.045 * s, 5, TRUNK);
        const g = [0.22, 0.43, 0.22];
        let q = Math.floor(Math.abs(x) * 613 + 29) % 2147483647 || 1;
        const rs = () => (q = q * 16807 % 2147483647) / 2147483647;
        const surf = clusterCrown(b, tx, ty + 0.06 * s, z, 0.66 * s, 0.2 * s, 0.5 * s, shade(g, 0.95 + tone * 0.15), rs, lo, { n: lo ? 5 : 9, flat: true });
        if (!lo) for (let i = 0; i < 4; i++) {
          const a = i / 4 * 6.283 + rs();
          tube(b, [tx, ty - 0.02 * s, z], surf([Math.cos(a), 0.1, Math.sin(a)], 0.75), 0.03 * s, 0.012 * s, 4, TRUNK);
        }
      } else {
        const maple = kind === 5, h2 = Math.abs(Math.sin(x * 78.233) * 43758.5453) % 1, h3 = Math.abs(Math.sin(x * 37.719) * 24634.6345) % 1, h4 = Math.abs(Math.sin(x * 12.989) * 9631.17) % 1;
        const g = maple ? lerp3([0.78, 0.56, 0.24], [0.64, 0.6, 0.25], tone) : lerp3([0.28, 0.5, 0.18], [0.44, 0.62, 0.22], tone);
        const gt = shade([g[0] * (0.94 + 0.12 * h4), g[1] * (0.96 + 0.08 * h2), g[2]], 0.94 + 0.12 * h2), wid = 0.85 + 0.35 * h3, hgt = 0.85 + 0.3 * h2;
        const tl = lean * s * 1.4, th = y + 0.62 * s * hgt;
        tube(b, [x, y - 0.03 * s, z], [x + lean * s, y + 0.3 * s, z], 0.105 * s, 0.078 * s, lo ? 5 : 7, TRUNK);
        const tt = [x + tl, y + 0.98 * s * hgt, z];
        tube(b, [x + lean * s, y + 0.3 * s, z], tt, 0.078 * s, 0.036 * s, lo ? 5 : 7, TRUNK);
        let q = Math.floor(Math.abs(x) * 977 + 13) % 2147483647 || 1;
        const rs = () => (q = q * 16807 % 2147483647) / 2147483647;
        const cy = y + 1 * s * hgt, surf = clusterCrown(b, x + tl, cy, z, 0.6 * s * wid, 0.62 * s * hgt, 0.56 * s * wid * (0.9 + 0.2 * h4), gt, rs, lo);
        branches(b, surf, [x + tl, y + 0.64 * s * hgt, z], [x + tl, cy, z], s, rs, lo);
        leaves(b, surf, [x + tl, cy, z], gt, rs, lo ? 0 : 36, 0.05 * s);
      }
    }
    const trees = [], KINDS = [0, 1, 2, 0, 4, 3, 1, 0, 2, 4];
    for (let x = 1, i = 0; x < 206; x += 2.1 + i % 3 * 0.7, i++) {
      const kind = KINDS[i % 10] === 2 && i % 20 === 8 ? 5 : KINDS[i % 10] === 0 && i % 10 === 7 ? 6 : KINDS[i % 10];
      trees.push([x, 4 + 0.7 * (i * 3 % 4) / 3, 0.85 + 0.4 * (i * 5 % 6) / 5, i % 3 === 0, kind]);
    }
    const VEG = window.MPVeg, doors = [], farDoors = [];
    const buildNearTrees = () => {
      const mkPath = (d) => {
        const n = [-Math.sin(d.yaw), -Math.cos(d.yaw)], P0 = [d.x + n[0] * (0.12 + (d.st || 0)), d.z + n[1] * (0.12 + (d.st || 0))], P1 = [d.x + n[0] * (1.3 + (d.st || 0)), d.z + n[1] * (1.3 + (d.st || 0))];
        const trackW = (x) => 0.73 + 0.15 * Math.sin(x * 1.28) + 0.08 * Math.cos(x * 0.82);
        let ex = d.x + n[0] * (d.st || 0) + Math.max(-1.6, Math.min(1.6, n[0] * 2.2)) + (d.x % 2 > 1 ? 0.5 : -0.5);
        for (const [bA, bB] of [[60, 72], [140, 152]]) if (ex > bA - 1 && ex < bB + 1) ex = ex - bA < bB - ex ? bA - 1 : bB + 1;
        const E = [ex, trackW(ex) - 0.1], P2 = [E[0], E[1] + 2], pts = [];
        for (let i = 0; i <= 48; i++) {
          const t = i / 48, u = 1 - t;
          pts.push([u * u * u * P0[0] + 3 * u * u * t * P1[0] + 3 * u * t * t * P2[0] + t * t * t * E[0], u * u * u * P0[1] + 3 * u * u * t * P1[1] + 3 * u * t * t * P2[1] + t * t * t * E[1]]);
        }
        return pts;
      };
      const paths = doors.map(mkPath);
      [[154, 3.4], [158.5, 3.4], [163, 3.4]].forEach(([sx, sz], i) => {
        const v = i % 3, w = 2 * [1, 1.22, 0.86][v], d = 1.2 * [1, 1.1, 0.95][v], yaw = [0.12, -0.16, 0.22][v];
        const lx = [0, 0.27 * w, -0.22 * w][v], lz = -d / 2, c = Math.cos(yaw), sn = Math.sin(yaw);
        paths.push(mkPath({ x: sx + lx * c + lz * sn, z: sz - lx * sn + lz * c, yaw, st: 0.12 }));
      });
      window.alpsPaths = paths;
      const nearPath = (x, z, m) => paths.some((P) => P.some(([px, pz]) => (px - x) ** 2 + (pz - z) ** 2 < m * m));
      const inHouse = (x, z, m = 0.4) => doors.some((d) => Math.abs(x - d.cx) < d.w / 2 + m && z > d.cz - d.d / 2 - m);
      const all = [], hh = (a, b) => {
        const t = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
        return t - Math.floor(t);
      };
      trees.forEach(([x, z, s, pale, kind], i) => {
        if (nearPath(x, z, 0.9) || inHouse(x, z)) return;
        all.push([x, z, s, pale, kind, 1e3 + i * 7919]);
        if (kind === 0 || kind === 1 || kind === 6) {
          const nc = 1 + Math.floor(hh(x, 1) * 2.6);
          for (let c = 0; c < nc; c++) {
            const cx = x + (hh(x, 3 + c) - 0.5) * 2, cz = z + 0.2 + hh(x, 7 + c) * 1.1 - (c === 2 ? 0.7 : 0), cs = s * (0.5 + 0.45 * hh(x, 11 + c));
            if (nearPath(cx, cz, 0.85) || inHouse(cx, cz) || all.some((t) => (t[0] - cx) ** 2 + (t[1] - cz) ** 2 < 0.35)) continue;
            all.push([cx, cz, cs, pale, kind === 6 ? 6 : hh(x, 13 + c) < 0.4 ? 4 : kind, 2e4 + i * 977 + c * 131]);
          }
        }
      });
      {
        let lastDecid = -99;
        const okXZ = (x, z) => !(x > 59 && x < 72) && !(x > 18 && x < 30 && z < 7.5) && !(x > 100 && x < 111 && z < 7.5) && x < 150 && !nearPath(x, z, 1) && !inHouse(x, z, 0.8) && !all.some((t) => (t[0] - x) ** 2 + (t[1] - z) ** 2 < 1.1);
        for (let ax = 9, n = 0; ax < 148; ax += 7.5 + 4 * hh(ax, 91), n++) {
          const az = 6.5 + 1.7 * hh(ax, 93);
          if (hh(ax, 95) < 0.55) {
            const nk = 3 + (hh(ax, 97) < 0.4 ? 1 : 0);
            for (let c = 0; c < nk; c++) {
              const x = ax + (hh(ax, 100 + c) - 0.5) * 3.4, z = Math.min(8.3, Math.max(6.3, az + (hh(ax, 110 + c) - 0.5) * 1.6)), kk = c === 0 ? 0 : [1, 0, 4, 1][c], sc = (c === 0 ? 1 : 0.6 + 0.3 * hh(ax, 120 + c)) * (0.9 + 0.25 * hh(ax, 130));
              if (okXZ(x, z)) all.push([x, z, sc, false, kk, 6e4 + n * 311 + c * 37]);
            }
          } else if (ax - lastDecid > 22 && hh(ax, 99) < 0.6) {
            const x = ax, z = az + 0.4;
            if (okXZ(x, z)) {
              all.push([x, z, 1 + 0.3 * hh(ax, 140), false, hh(ax, 141) < 0.5 ? 5 : 7, 7e4 + n * 211]);
              lastDecid = ax;
            }
          }
        }
      }
      doors.forEach((d, j) => {
        const sd = d.x % 2 > 1 ? 1 : -1, ax = d.cx + sd * (d.w / 2 + 0.9 + 0.4 * hh(d.x, 21)), az = d.cz - d.d / 2 + 0.2 + 0.4 * hh(d.x, 23);
        if (!nearPath(ax, az, 0.8)) all.push([ax, az, 0.9 + 0.15 * hh(d.x, 25), false, 7, 4e4 + j * 523]);
      });
      const HOUSE158_TREE = { x: 158.8, z: 4.9, s: 1.25, kind: 5, sd: 158001 }, HX = 158.5;
      for (let k = all.length - 1; k >= 0; k--) if (Math.abs(all[k][0] - HX) < 1.7 && all[k][1] > 3.5) all.splice(k, 1);
      for (let k = all.length - 1; k >= 0; k--) if (all[k][0] > 175.3 && all[k][0] < 178.8 && all[k][1] < 7.5) all.splice(k, 1);
      all.push([HOUSE158_TREE.x, HOUSE158_TREE.z, HOUSE158_TREE.s, false, HOUSE158_TREE.kind, HOUSE158_TREE.sd]);
      trees.length = 0;
      for (const t of all) trees.push(t.slice(0, 5));
      const vb = VEG.newBuf();
      all.forEach(([x, z, s, pale, kind, sd]) => VEG.tree(vb, x, hillAt(x) - 0.04, z, s, kind, sd, 0, (hillAt(x + 0.3) - hillAt(x - 0.3)) / 0.6));
      VEG.build(B, scene, "pine-sec-", vb, 14);
      const LOW_OLD = /[?&]lowtrees=old/.test(location.search), keepLow = (kind, sd) => sd < 2e4 || kind === 5 || kind === 7 || (Math.imul(sd, 2654435761) >>> 0) % 100 < 45;
      const lb = VEG.newBuf();
      all.forEach(([x, z, s, pale, kind, sd]) => {
        if (LOW_OLD) VEG.tree(lb, x, hillAt(x) - 0.04, z, s, kind, sd, 1, (hillAt(x + 0.3) - hillAt(x - 0.3)) / 0.6);
        else if (keepLow(kind, sd)) VEG.tree(lb, x, hillAt(x) - 0.04, z, s, kind, sd, 0, (hillAt(x + 0.3) - hillAt(x - 0.3)) / 0.6);
      });
      for (const m of VEG.build(B, scene, "pine-low-", lb, 14)) m.setEnabled(false);
    };
    if (!VEG) {
      const sections = {};
      trees.forEach(([x, z, s, pale, kind], i) => {
        const k = Math.floor(x / 14);
        treeInto(sections[k] || (sections[k] = newBuf()), x, hillAt(x) - 0.04, z, s, kind, i * 7 % 10 / 10, false);
      });
      Object.entries(sections).forEach(([k, b]) => toMesh("pine-sec-" + k, b, true));
    }
    window.alpsPines = { trees, hillAt };
    const LX = window.MPLevelExtent, X0 = LX ? LX.farLeft : -48, X1 = LX ? LX.farRight : 206, STEP = 0.5;
    const xsAll = [];
    for (let x = X0; x <= X1; x += STEP) xsAll.push(x);
    function ribbon(name, rowsFn, material, vertexColors) {
      let rows = rowsFn(false);
      let mesh = B.MeshBuilder.CreateRibbon(name, { pathArray: rows, sideOrientation: B.Mesh.FRONTSIDE, updatable: false }, scene);
      if (mesh.getVerticesData(B.VertexBuffer.NormalKind)[1] < 0) {
        mesh.dispose();
        rows = rowsFn(true);
        mesh = B.MeshBuilder.CreateRibbon(name, { pathArray: rows, sideOrientation: B.Mesh.FRONTSIDE }, scene);
      }
      mesh.material = material;
      mesh.isPickable = false;
      if (vertexColors) mesh.setVerticesData(B.VertexBuffer.ColorKind, vertexColors(rows));
      return mesh;
    }
    const row = (z, off) => xsAll.map((x) => new V(x, hillAt(x) + off, z));
    ribbon("bank", (flip) => {
      const r = [xsAll.map((x) => new V(x, groundAt(x) - 0.02, 2)), row(3.7, 0)];
      return flip ? r.reverse() : r;
    }, colors.grassLight);
    ribbon("pasture", (flip) => {
      const r = [row(3.7, 0), row(8.5, 0)];
      return flip ? r.reverse() : r;
    }, colors.grassLight);
    const ridgeH = (x, z) => hillAt(x) + 0.15 + (z - 8.5) * 0.02 + 0.12 * Math.sin(x * 0.23 + z * 0.4);
    const ridgeZ = [8.5, 11, 14, 17, 21, 25];
    const ridge = ribbon(
      "far-ridge",
      (flip) => {
        const r = ridgeZ.map((z) => xsAll.map((x) => new V(x, z === 8.5 ? hillAt(x) : ridgeH(x, z), z)));
        return flip ? r.reverse() : r;
      },
      colors.grass,
      (rows) => {
        const c = [], tones = [[0.4, 0.54, 0.23], [0.37, 0.52, 0.23], [0.35, 0.5, 0.24], [0.33, 0.49, 0.25], [0.31, 0.47, 0.27], [0.3, 0.47, 0.31]];
        const fwd = rows[0][0].z < rows[rows.length - 1][0].z, T = fwd ? tones : tones.slice().reverse();
        rows.forEach((rw, ri) => rw.forEach((pt) => {
          const t = T[ri], nzv = 1 + 0.07 * Math.sin(pt.x * 0.21 + ri * 1.9) + 0.05 * Math.sin(pt.x * 0.53 + ri * 0.7);
          c.push(t[0] * nzv, t[1] * (nzv * 0.5 + 0.5), t[2] * nzv, 1);
        }));
        return c;
      }
    );
    ridge.useVertexColors = true;
    ridge.material = vcMat;
    const FAR_HOUSES = [
      [4, 12, 12.6, -0.35, 0, 11],
      [1, 51, 12.2, 0.6, 0, 12],
      [6, 66, 13, -0.2, 0, 13],
      [2, 98, 12.4, 0.35, 0, 14],
      [3, 118, 13.2, -0.6, 0, 15],
      [5, 138, 12.5, 0.2, 0, 16],
      [0, 158, 13, 0.7, 0, 17],
      [2, 176, 12.7, -0.4, 0, 21],
      [4, 197, 13.1, 0.3, 0, 22]
    ];
    const nearFarHouse = (x, z) => FAR_HOUSES.some(([, hx, hz]) => Math.abs(x - hx) < 2.9 && z < hz + 1.6);
    const groundXZ = (x, z) => {
      if (z <= 3.7) {
        const t = Math.max(0, (z - 2) / 1.7), g0 = groundAt(x) - 0.02;
        return g0 + (hillAt(x) - g0) * t;
      }
      if (z <= 8.5) return hillAt(x);
      for (let i = 1; i < ridgeZ.length; i++) if (z <= ridgeZ[i]) {
        const y0 = i === 1 ? hillAt(x) : ridgeH(x, ridgeZ[i - 1]), t = (z - ridgeZ[i - 1]) / (ridgeZ[i] - ridgeZ[i - 1]);
        return y0 + (ridgeH(x, ridgeZ[i]) - y0) * t;
      }
      return ridgeH(x, ridgeZ[ridgeZ.length - 1]);
    };
    const HERD_ZONE = [59.3, 71.8, 15], inHerdZone = (x, z) => x > HERD_ZONE[0] && x < HERD_ZONE[1] && z < HERD_ZONE[2];
    const farSec = {}, farVb = VEG ? VEG.newBuf() : null;
    const FAR_LOD = +((/[?&]farlod=(\d)/.exec(location.search) || [])[1] ?? 0);
    const farTree = (x, y, z, s, kind, tone, sd) => {
      if (nearFarHouse(x, z) || inHerdZone(x, z)) return;
      if (farVb) VEG.tree(farVb, x, y, z, s, kind, sd, FAR_LOD);
      else treeInto(farSec[Math.floor(x / 20)] || (farSec[Math.floor(x / 20)] = newBuf()), x, y, z, s, kind, tone, true);
    };
    for (let x = -18, i = 0; x < 175; x += 2.2 + rnd() * 1.8, i++) {
      const z = 11 + rnd() * 5, s = 0.8 + rnd() * 0.5;
      farTree(x, ridgeH(x, z) - 0.05, z, s, i % 4 === 1 ? 1 : i % 7 === 3 ? 2 : i % 9 === 5 ? 6 : 0, i % 5 / 5, 5e4 + i * 104729);
    }
    {
      let q = 99173;
      const r = () => (q = q * 16807 % 2147483647) / 2147483647;
      for (let x = 176, i = 0; x < X1; x += 2.2 + r() * 1.8, i++) {
        const z = 11 + r() * 5, s = 0.8 + r() * 0.5;
        farTree(x, ridgeH(x, z) - 0.05, z, s, i % 4 === 1 ? 1 : i % 7 === 3 ? 2 : 0, i % 5 / 5, 9e4 + i * 104729);
      }
    }
    {
      let q = 55411;
      const r = () => (q = q * 16807 % 2147483647) / 2147483647;
      for (let x = -18 - 2.2, i = 0; x > X0 - 5; x -= 2.2 + r() * 1.8, i++) {
        const z = 11 + r() * 5, s = 0.8 + r() * 0.5;
        farTree(x, ridgeH(x, z) - 0.05, z, s, i % 4 === 1 ? 1 : i % 7 === 3 ? 2 : 0, i % 5 / 5, 8e4 + i * 104729);
      }
    }
    if (farVb) {
      const fg = [0.76, 0.85, 0.91];
      const kf = FAR_LOD < 2 ? 0.12 : 0.22;
      for (let i = 0; i < farVb.col.length; i += 4) for (let c = 0; c < 3; c++) farVb.col[i + c] = farVb.col[i + c] * (1 - kf) + fg[c] * kf;
      VEG.build(B, scene, "far-pines-", farVb, 20);
    } else Object.entries(farSec).forEach(([k, b]) => toMesh("far-pines-" + k, b, true));
    const buildFarGrass = (farPaths) => {
      let q = 31337;
      const fr = () => (q = q * 16807 % 2147483647) / 2147483647;
      const rz = ridgeZ.slice(), ry = (x, z) => {
        if (z <= 8.5) return hillAt(x);
        for (let i = 1; i < rz.length; i++) if (z <= rz[i]) {
          const y0 = rz[i - 1] === 8.5 ? hillAt(x) : ridgeH(x, rz[i - 1]), t = (z - rz[i - 1]) / (rz[i] - rz[i - 1]);
          return y0 + (ridgeH(x, rz[i]) - y0) * t;
        }
        return ridgeH(x, rz[rz.length - 1]);
      };
      const sec = {}, fpDum = newBuf(), farCells = /* @__PURE__ */ new Set(), farLow = /* @__PURE__ */ new Set(), FPC = 0.25, fpKey = (x, z) => Math.round(x / FPC) + "," + Math.round(z / FPC);
      for (const P of farPaths) for (let i = 0; i + 1 < P.length; i++) {
        const [x0, z0] = P[i], [x1, z1] = P[i + 1], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.1));
        for (let k = 0; k <= n; k++) {
          const x = x0 + (x1 - x0) * k / n, z = z0 + (z1 - z0) * k / n;
          for (let a = -6; a <= 6; a++) for (let c = -6; c <= 6; c++) {
            const d2 = (a * FPC) ** 2 + (c * FPC) ** 2, kk = fpKey(x + a * FPC, z + c * FPC);
            if (d2 <= 0.42 ** 2) farCells.add(kk);
            else if (d2 <= 1.5 ** 2) farLow.add(kk);
          }
        }
      }
      if (farPaths.length) {
        const fp = newBuf(), US = [-1, -0.5, 0, 0.5, 1], dirt = [0.54, 0.44, 0.31], worn = [0.64, 0.55, 0.39], turf = [0.37, 0.48, 0.22], fg = [0.76, 0.85, 0.91];
        for (const P of farPaths) {
          const base = fp.pos.length / 3;
          for (let i = 0; i < P.length; i++) {
            const [x, z] = P[i], [xa, za] = P[Math.max(0, i - 1)], [xb, zb] = P[Math.min(P.length - 1, i + 1)], tl = Math.hypot(xb - xa, zb - za) || 1, nx = -(zb - za) / tl, nz = (xb - xa) / tl;
            const w = 0.2 + 0.05 * Math.sin(i * 1.7 + x), fade = Math.min(1, (P.length - 1 - i) / 3);
            US.forEach((u, k) => {
              const au = Math.abs(u), px = x + nx * u * w, pz = z + nz * u * w, c0 = au > 0.9 ? lerp3(dirt, turf, 0.75) : lerp3(worn, dirt, au), c = lerp3(lerp3(turf, c0, fade), fg, 0.22), kk = 0.92 + 0.08 * Math.sin(i * 1.3 + k);
              fp.pos.push(px, ry(px, pz) + 0.02 - 0.012 * au, pz);
              fp.nor.push(0, 1, 0);
              fp.col.push(c[0] * kk, c[1] * kk, c[2] * kk, 0.9);
            });
          }
          for (let i = 0; i + 1 < P.length; i++) for (let k = 0; k + 1 < US.length; k++) {
            const a = base + i * US.length + k, b2 = a + 1, c2 = a + US.length, d2 = c2 + 1;
            fp.idx.push(a, c2, b2, b2, c2, d2);
          }
        }
        toMesh("far-house-paths", fp, false);
      }
      const sp4 = [[0.84, 1, 0.86], [0.92, 0.96, 1.08], [1.12, 1.03, 0.84], [0.8, 0.94, 0.8]];
      const rowRun = (zr, xs, xe, fr2) => {
        for (let x = xs; x < xe; ) {
          const z = zr + (fr2() - 0.5) * (0.6 + (zr - 8.7) * 0.05), dep = (z - 8) / 18, Wd = (0.5 + 0.45 * fr2()) * (1 + dep * 0.8), xx = x + Wd / 2, n = 4 + (fr2() * 3 | 0), H = (0.2 + 0.12 * fr2()) * (1 + dep * 1.4) * (farLow.has(fpKey(x + Wd / 2, z)) ? 0.4 : 1);
          const onFP = farCells.has(fpKey(xx, z));
          if (onFP) {
            fpDum.pos.length = fpDum.nor.length = fpDum.col.length = fpDum.idx.length = 0;
          }
          const bb = onFP ? fpDum : sec[Math.floor(xx / 20)] || (sec[Math.floor(xx / 20)] = newBuf()), tw = Wd / n, gk = 0.82 + 0.3 * fr2(), tn = sp4[fr2() * 4 | 0], base = bb.pos.length / 3;
          const lo = [0.21 * gk * tn[0], 0.38 * gk * tn[1], 0.15 * gk * tn[2]], hi = [0.5 * gk * (1 - dep * 0.25) * tn[0], 0.64 * gk * (1 - dep * 0.2) * tn[1], 0.27 * gk * tn[2]];
          const pc = (k, c0) => {
            bb.nor.push(0, 1, 0);
            bb.col.push(lo[0] + (hi[0] - lo[0]) * k, lo[1] + (hi[1] - lo[1]) * k, lo[2] + (hi[2] - lo[2]) * k, 1);
          };
          for (let i = 0; i <= n; i++) {
            const px = x + i * tw;
            bb.pos.push(px, ry(px, z) - 0.03, z);
            pc(0);
          }
          for (let i = 0; i < n; i++) {
            const c = x + (i + 0.5) * tw, w = tw / 2, th = H * (0.55 + 0.65 * fr2()), lx = (fr2() - 0.5) * w * 1.4, gy = ry(c, z) - 0.03;
            for (const [f, ww, k] of [[0.55, 0.86, 0.5], [0.85, 0.5, 0.85]]) for (const sd of [-1, 1]) {
              bb.pos.push(c + lx * f * f + sd * w * ww, gy + th * f, z + 0.3 * th * f);
              pc(k);
            }
            bb.pos.push(c + lx, gy + th, z + 0.3 * th);
            pc(1);
            const b0 = base + i, b1 = base + i + 1, T = base + n + 1 + i * 5;
            bb.idx.push(b0, b1, T + 1, b0, T + 1, T, T, T + 1, T + 3, T, T + 3, T + 2, T + 2, T + 3, T + 4);
          }
          x += Wd * (0.75 + 0.3 * fr2());
        }
      };
      const mkq = (sd) => {
        let q2 = sd;
        return () => (q2 = q2 * 16807 % 2147483647) / 2147483647;
      };
      for (let zr = 8.7, ri = 0; zr < 25; zr += 0.32 + (zr - 8.7) * 0.025, ri++) {
        rowRun(zr, -18 + fr() * 0.4, 206, fr);
        rowRun(zr, 206, X1, mkq(70001 + ri * 977));
        rowRun(zr, X0, -18, mkq(40009 + ri * 631));
      }
      Object.entries(sec).forEach(([k, b]) => {
        toMesh("far-grass-" + k, b, false);
      });
    };
    const slopeRows = [[-1.6, 0], [-1.95, 0.22], [-2.7, 0.95], [-3.8, 2], [-5.4, 3.5], [-8, 6], [-16, 15]];
    const slopeY0 = (x, z) => {
      let d = 15;
      for (let i = 1; i < slopeRows.length; i++) if (z >= slopeRows[i][0]) {
        const [z0, d0] = slopeRows[i - 1], [z1, d1] = slopeRows[i];
        d = d0 + (d1 - d0) * (z - z0) / (z1 - z0);
        break;
      }
      return groundAt(x) - d - 0.03;
    };
    const eZ = window.courseEdgeZ, sk = [[-1.6, 0, 1], [-1.95, 0.22, 0.6], [-2.7, 0.95, 0.3], [-3.8, 2, 0.1], [-5.4, 3.5, 0], [-8, 6, 0], [-16, 15, 0], [-40, 40, 0]], sRows = [];
    for (let i = 0; i < sk.length - 1; i++) {
      const [z0, d0, k0] = sk[i], [z1, d1, k1] = sk[i + 1], n = Math.max(1, Math.round(Math.abs(z1 - z0) / (i < 4 ? 0.9 : 2.5)));
      for (let j = 0; j < n; j++) {
        const t = j / n;
        sRows.push([z0 + (z1 - z0) * t, d0 + (d1 - d0) * t, k0 + (k1 - k0) * t]);
      }
    }
    sRows.push(sk[sk.length - 1]);
    const sD = (x, z) => {
      const rz = (r) => r[0] + (eZ(x) + 1.6) * r[2];
      if (z >= rz(sRows[0])) return 0;
      let pv = sRows[0];
      for (let i = 1; i < sRows.length; i++) {
        const r = sRows[i], zp = rz(pv), zr = rz(r);
        if (z >= zr) return pv[1] + (r[1] - pv[1]) * (z - zp) / (zr - zp);
        pv = r;
      }
      return sRows[sRows.length - 1][1];
    };
    const slopeY = eZ ? (x, z) => groundAt(x) - sD(x, z) - 0.03 : slopeY0;
    const gnAt = (x, z) => {
      const e = 0.08, dx = (slopeY(x + e, z) - slopeY(x - e, z)) / (2 * e), dz = (slopeY(x, z + e) - slopeY(x, z - e)) / (2 * e), l = Math.hypot(dx, 1, dz);
      return [-dx / l, 1 / l, -dz / l];
    };
    function alignTo(b, i0, P, gn, sink) {
      const ax = [gn[2], 0, -gn[0]], sl = Math.hypot(ax[0], ax[2]), ang = Math.acos(Math.max(-1, Math.min(1, gn[1])));
      const k = sl > 1e-6 ? [ax[0] / sl, 0, ax[2] / sl] : [1, 0, 0], c = Math.cos(ang), sn = Math.sin(ang);
      const R = (v) => {
        const kv = [k[1] * v[2] - k[2] * v[1], k[2] * v[0] - k[0] * v[2], k[0] * v[1] - k[1] * v[0]], kd = (k[0] * v[0] + k[1] * v[1] + k[2] * v[2]) * (1 - c);
        return [v[0] * c + kv[0] * sn + k[0] * kd, v[1] * c + kv[1] * sn + k[1] * kd, v[2] * c + kv[2] * sn + k[2] * kd];
      };
      for (let i = i0; i < b.pos.length / 3; i++) {
        const q = R([b.pos[i * 3] - P[0], b.pos[i * 3 + 1] - P[1], b.pos[i * 3 + 2] - P[2]]), n = R([b.nor[i * 3], b.nor[i * 3 + 1], b.nor[i * 3 + 2]]);
        b.pos[i * 3] = P[0] + q[0] - gn[0] * sink;
        b.pos[i * 3 + 1] = P[1] + q[1] - gn[1] * sink;
        b.pos[i * 3 + 2] = P[2] + q[2] - gn[2] * sink;
        b.nor[i * 3] = n[0];
        b.nor[i * 3 + 1] = n[1];
        b.nor[i * 3 + 2] = n[2];
      }
    }
    const foreSec = {}, foreVeg = VEG ? VEG.newBuf() : null, foreVlo = VEG ? VEG.newBuf() : null, foreDum = newBuf(), foreRocks = [];
    const onRock = (x, z, w) => foreRocks.some(([rx0, rz0, ax, az]) => {
      const m = z > rz0 ? w * 1.05 : w * 0.6;
      return ((x - rx0) / (ax + m)) ** 2 + ((z - rz0) / (az + m)) ** 2 < 1;
    });
    const bushQ = [], foreBush = (...a) => bushQ.push(a);
    const foreBushes = [], placeBushes = () => {
      for (const [x, y, z, w, h, kind, sd] of bushQ) {
        if (onRock(x, z, w)) continue;
        foreBushes.push([x, z, w]);
        const gn = gnAt(x, z);
        VEG.bush(foreVeg, x, y, z, w, h, kind, sd, 0, gn);
        VEG.bush(foreVlo, x, y, z, w, h, kind, sd, 2, gn);
      }
    };
    for (let x = -16, i = 0; x < 175; x += 0.45 + rnd() * 0.5, i++) {
      const z = -2.3 - rnd() * 3.6, y = slopeY(x, z), b = foreSec[Math.floor(x / 25)] || (foreSec[Math.floor(x / 25)] = newBuf());
      const kind = i % 5;
      if (kind === 0) {
        const rx = 0.35 + rnd() * 0.4, ry = 0.25 + rnd() * 0.22, rz = 0.32 + rnd() * 0.25, t1 = rnd(), t2 = rnd(), g = 0.5 + t1 * 0.14, i0 = b.pos.length / 3;
        SA = 0.9;
        lump(b, x, y, z, rx * 0.85, ry * 0.75, rz * 0.8, [g + 0.03, g, g - 0.04 - t2 * 0.03], 9, 0.36);
        SA = 1;
        alignTo(b, i0, [x, y + 0.03, z], gnAt(x, z), ry * 0.75 * 0.32);
        foreRocks.push([x, z, rx * 0.85, rz * 0.8]);
      } else if (kind === 1) {
        const rx = 0.35 + rnd() * 0.4, ry = 0.25 + rnd() * 0.22, rz = 0.32 + rnd() * 0.25, col = [0.2 + rnd() * 0.08, 0.38 + rnd() * 0.1, 0.15];
        const bb = foreVeg ? foreDum : b;
        SA = 0.7;
        lump(bb, x, y, z, rx * 0.8, ry * 0.85, rz * 0.8, col, 9, 0.5);
        const sv = seed;
        lump(bb, x - rx * 0.45, y - 0.02, z + rz * 0.25, rx * 0.5, ry * 0.62, rz * 0.5, shade(col, 1.08), 9, 0.5);
        lump(bb, x + rx * 0.5, y - 0.03, z - rz * 0.15, rx * 0.45, ry * 0.5, rz * 0.45, shade(col, 0.92), 9, 0.5);
        seed = sv;
        SA = 1;
        if (foreVeg) {
          const sd = 3e3 + i * 131;
          foreBush(x, y + 0.03, z, rx * 0.78, ry * 1.25, VEG.bushKind(sd), sd);
        }
      } else if (kind === 2) {
        const gv = 0.55 + rnd() * 0.08, rx = 0.3 + rnd() * 0.4, ry = 0.22 + rnd() * 0.25, rz = 0.3 + rnd() * 0.3, i0 = b.pos.length / 3;
        SA = 0.9;
        lump(b, x, y, z, rx, ry, rz, [gv + 0.03, gv, gv - 0.05 + rnd() * 0.04], 8, 0.32);
        SA = 1;
        alignTo(b, i0, [x, y + 0.03, z], gnAt(x, z), ry * 0.32);
        foreRocks.push([x, z, rx, rz]);
      } else if (kind === 3) {
        const rx = 0.22 + rnd() * 0.2, ry = 0.11 + rnd() * 0.08, rz = 0.2 + rnd() * 0.15;
        SA = 0.7;
        lump(foreVeg ? foreDum : b, x, y - 0.03, z, rx, ry, rz, [0.3 + rnd() * 0.08, 0.5 + rnd() * 0.08, 0.2], 8, 0.35);
        SA = 1;
      } else if (kind === 99) for (let t = 0; t < 4; t++) {
        const a = rnd() * 6.28, fx = x + Math.cos(a) * 0.25, fz = z + Math.sin(a) * 0.25, hh = 0.38 + rnd() * 0.2, gg = 0.3 + rnd() * 0.1;
        const fy = slopeY(fx, fz) - 0.02, lx = Math.cos(a) * 0.06 * hh, lz = Math.sin(a) * 0.06 * hh;
        tube(b, [fx, fy, fz], [fx + lx * 0.5, fy + hh * 0.55, fz + lz * 0.5], 0.05, 0.036, 4, [gg, 0.52, 0.22]);
        tube(b, [fx + lx * 0.5, fy + hh * 0.55, fz + lz * 0.5], [fx + lx * 2, fy + hh, fz + lz * 2], 0.036, 8e-3, 4, [gg + 0.06, 0.58, 0.25]);
      }
      else {
        const pc = [[0.95, 0.85, 0.3], [0.85, 0.45, 0.75], [0.97, 0.97, 0.92]][i % 3];
        for (let t = 0; t < 3; t++) {
          const fx = x + (rnd() - 0.5) * 0.5, fz = z + (rnd() - 0.5) * 0.5, fy = slopeY(fx, fz) - 0.02, fh = 0.22 + rnd() * 0.16, fs = 0.8 + rnd() * 0.5, tn = 0.92 + rnd() * 0.16, bend = (rnd() - 0.5) * 0.08;
          tube(b, [fx, fy, fz], [fx + bend, fy + fh, fz], 0.018, 0.014, 4, [0.3, 0.5, 0.2]);
          for (let q = 0; q < 6; q++) rnd();
          petalFlower(b, fx + bend, fy + fh, fz, 0.085 * fs, shade(pc, tn), t * 0.7);
        }
      }
    }
    Object.entries(foreSec).forEach(([k, b]) => toMesh("alps-fore-" + k, b, true));
    if (foreVeg) placeBushes();
    if (foreVeg) {
      VEG.build(B, scene, "alps-fore-veg-", foreVeg, 25);
      for (const m of VEG.build(B, scene, "alps-fore-vlo-", foreVlo, 25)) m.setEnabled(false);
    }
    window.alpsForeRocks = { rocks: foreRocks, slopeY, bushes: foreBushes };
    {
      let mailAtlas = function() {
        if (mailMat) return mailMat;
        const tex = new B.DynamicTexture("alps-mail-atlas", { width: 1024, height: 512 }, scene, true);
        const g = tex.getContext(), F = "Helvetica, Arial, sans-serif";
        const rr = (x, y, w, h, r) => {
          g.beginPath();
          g.moveTo(x + r, y);
          g.arcTo(x + w, y, x + w, y + h, r);
          g.arcTo(x + w, y + h, x, y + h, r);
          g.arcTo(x, y + h, x, y, r);
          g.arcTo(x, y, x + w, y, r);
          g.closePath();
        };
        const DES = [
          { from: ["Beitragsservice von ARD, ZDF", "und Deutschlandradio, K\xF6ln"], to: ["Familie Bergmann", "Almweg 7", "83471 Berchtesgaden"], s1: "Rundfunkbeitrag", s2: "Zahlungserinnerung", col: "#8a1a1a", band: "#f1dcd6", mark: "frank" },
          { from: ["Deutschlandradio", "Beitragsservice, K\xF6ln"], to: ["Herrn Josef Huber", "Hinterseeweg 3", "83471 Berchtesgaden"], s1: "Deutschlandradio \u2013", s2: "Letzte Mahnung", col: "#b0100e", band: "#f6cfc8", mark: "frank" },
          { from: ["Gemeinde Almtal \xB7 Steueramt", "Rathausplatz 1, 83471"], to: ["Familie Bergmann", "Almweg 7", "83471 Berchtesgaden"], s1: "Hundesteuer", s2: "Bescheid 2026", col: "#1d3b63", band: "#dde6f0", mark: "stamp", st: "#3a6f55" },
          { from: ["Gemeinde Almtal \xB7 Steueramt", "Rathausplatz 1, 83471"], to: ["Frau Anna Gruber", "Bergblick 12", "83471 Berchtesgaden"], s1: "Zweitwohnungssteuer", s2: "Zahlungsaufforderung", col: "#1d3b63", band: "#dde6f0", mark: "stamp", st: "#8a4f2a" },
          { from: ["Finanzamt Almtal", "Postfach 1234, 83471"], to: ["Familie Steinbacher", "Wiesenstra\xDFe 5", "83471 Berchtesgaden"], s1: "Grundsteuer-Bescheid", s2: "Grundsteuer 2026", col: "#20262c", band: "#e6e4dc", mark: "frank" },
          { from: ["Kaminkehrer Sepp Ru\xDFmann", "Schornsteinfeger, Almtal"], to: ["Familie Bergmann", "Almweg 7", "83471 Berchtesgaden"], s1: "Kaminkehrer-Geb\xFChr", s2: "Rechnung Nr. 4711", col: "#20262c", band: "#e9e4d8", mark: "stamp", st: "#6a3a6a" },
          { from: ["Zweckverband Wasser", "Almtal, Wasserweg 2"], to: ["Herrn Josef Huber", "Hinterseeweg 3", "83471 Berchtesgaden"], s1: "Niederschlagswassergeb\xFChr", s2: "Geb\xFChrenbescheid", col: "#17508a", band: "#d9e8f2", mark: "frank" },
          { from: ["Gemeinde Almtal \xB7 Almamt", "Rathausplatz 1, 83471"], to: ["Familie Bergmann", "Almweg 7", "83471 Berchtesgaden"], s1: "Geb\xFChr f\xFCr Kuhglocke", s2: "(L\xE4utegeb\xFChr)", col: "#5a2d82", band: "#e7dff0", mark: "stamp", st: "#2f6b8a" },
          { from: ["Gemeinde Almtal \xB7 Almamt", "Rathausplatz 1, 83471"], to: ["Frau Anna Gruber", "Bergblick 12", "83471 Berchtesgaden"], s1: "Zweitkuhsteuer", s2: "Mahnung", col: "#b0100e", band: "#f6cfc8", mark: "stamp", st: "#7a5a2a" }
        ];
        const letter = (d, ox, oy) => {
          g.save();
          g.translate(ox, oy);
          rr(3, 3, 250, 122, 11);
          g.fillStyle = "#f8f5ee";
          g.fill();
          g.lineWidth = 1.6;
          g.strokeStyle = "#c9c3b4";
          g.stroke();
          g.fillStyle = d.band;
          g.fillRect(6, 94, 244, 29);
          g.fillStyle = "#f8f5ee";
          g.fillStyle = "#3a3a3a";
          g.font = "bold 9px " + F;
          d.from.forEach((t, i) => g.fillText(t, 12, 18 + i * 10));
          g.fillStyle = "#fdfdfb";
          g.fillRect(12, 36, 144, 52);
          g.strokeStyle = "#cfcabb";
          g.lineWidth = 1;
          g.strokeRect(12.5, 36.5, 143, 51);
          g.fillStyle = "#1c1c1c";
          g.font = "12px " + F;
          d.to.forEach((t, i) => g.fillText(t, 18, 53 + i * 14));
          if (d.mark === "stamp") {
            g.fillStyle = d.st;
            g.fillRect(194, 10, 46, 38);
            g.setLineDash([3, 3]);
            g.strokeStyle = "#fff";
            g.lineWidth = 3;
            g.strokeRect(192, 8, 50, 42);
            g.setLineDash([]);
            g.fillStyle = "#f4e6b0";
            g.beginPath();
            g.arc(228, 22, 5, 0, 6.3);
            g.fill();
            g.fillStyle = "#f8f5ee";
            g.beginPath();
            g.moveTo(198, 44);
            g.lineTo(214, 24);
            g.lineTo(222, 34);
            g.lineTo(228, 28);
            g.lineTo(238, 44);
            g.closePath();
            g.fill();
          } else {
            g.strokeStyle = "#444";
            g.lineWidth = 1.2;
            g.strokeRect(190, 12, 52, 30);
            g.fillStyle = "#444";
            g.font = "bold 9px " + F;
            g.fillText("Entgelt", 202, 25);
            g.fillText("bezahlt", 202, 36);
          }
          g.strokeStyle = "rgba(60,80,130,0.8)";
          g.lineWidth = 1.4;
          g.beginPath();
          g.arc(206, 68, 19, 0, 6.3);
          g.stroke();
          g.fillStyle = "rgba(60,80,130,0.85)";
          g.font = "bold 7px " + F;
          g.fillText("83471", 193, 66);
          g.fillText("24.11.", 194, 75);
          for (let i = 0; i < 3; i++) {
            g.beginPath();
            for (let x = 150; x <= 190; x += 2) g.lineTo(x, 22 + i * 7 + Math.sin(x * 0.5 + i) * 1.6);
            g.stroke();
          }
          g.fillStyle = d.col;
          g.font = "bold 14px " + F;
          g.fillText(d.s1, 12, 109);
          g.font = "bold 11px " + F;
          g.fillText(d.s2, 12, 122);
          g.restore();
        };
        DES.forEach((d, i) => letter(d, i % 4 * 256, Math.floor(i / 4) * 128));
        {
          g.save();
          g.translate(256, 256);
          rr(3, 3, 250, 122, 11);
          g.fillStyle = "#ffe7a0";
          g.fill();
          g.lineWidth = 1.6;
          g.strokeStyle = "#d9b860";
          g.stroke();
          g.fillStyle = "#e89a2a";
          g.beginPath();
          g.moveTo(150, 90);
          g.lineTo(236, 100);
          g.lineTo(236, 70);
          g.closePath();
          g.fill();
          g.fillStyle = "#7a3f1c";
          g.font = "bold 19px " + F;
          g.fillText("ALMK\xC4SE-WOCHE", 14, 38);
          g.font = "bold 12px " + F;
          g.fillText("Hofladen Almrausch", 14, 62);
          g.font = "11px " + F;
          g.fillText("Sonderangebot: 20 % auf alles", 14, 80);
          g.fillStyle = "#b0100e";
          g.font = "bold 16px " + F;
          g.fillText("nur diese Woche!", 14, 110);
          g.restore();
        }
        {
          g.save();
          g.translate(512, 256);
          rr(3, 3, 250, 122, 11);
          g.fillStyle = "#f4f0e6";
          g.fill();
          g.lineWidth = 1.6;
          g.strokeStyle = "#c9c3b4";
          g.stroke();
          g.strokeStyle = "#d6d0c2";
          g.beginPath();
          g.moveTo(6, 8);
          g.lineTo(128, 70);
          g.lineTo(250, 8);
          g.stroke();
          g.restore();
        }
        tex.update(true);
        tex.hasAlpha = true;
        tex.anisotropicFilteringLevel = 8;
        const m = new B.StandardMaterial("alps-mail", scene);
        m.diffuseTexture = tex;
        m.useAlphaFromDiffuseTexture = true;
        m.alphaCutOff = 0.45;
        m.transparencyMode = B.Material.MATERIAL_ALPHATEST;
        m.specularColor = C.Black();
        m.backFaceCulling = false;
        m.twoSidedLighting = true;
        m.emissiveColor = new C(0.22, 0.22, 0.2);
        mailMat = m;
        m.atlas = tex;
        return m;
      }, mailLetter = function(lb, c, fr, cell, tint, w, h, bow) {
        const [u, v, n] = fr, cuv = (k, s, t) => [k % 4 * 0.25 + (s + 0.5) * 0.25, 1 - Math.floor(k / 4) * 0.25 - 0.25 + (t + 0.5) * 0.25];
        const P = (s, t, off) => [c[0] + u[0] * s * w + v[0] * t * h + n[0] * off, c[1] + u[1] * s * w + v[1] * t * h + n[1] * off, c[2] + u[2] * s * w + v[2] * t * h + n[2] * off];
        const i0 = lb.pos.length / 3;
        for (const t of [-0.5, 0.5]) for (const s of [-0.5, 0, 0.5]) {
          lb.pos.push(...P(s, t, bow * (1 - 4 * s * s)));
          lb.nor.push(...n);
          lb.col.push(tint[0], tint[1], tint[2], 1);
          lb.uv.push(...cuv(cell, s, t));
        }
        for (const q of [[0, 1, 3], [1, 4, 3], [1, 2, 4], [2, 5, 4]]) lb.idx.push(i0 + q[0], i0 + q[1], i0 + q[2]);
        const j0 = lb.pos.length / 3;
        for (const [s, t] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) {
          lb.pos.push(...P(s, t, -4e-3));
          lb.nor.push(-n[0], -n[1], -n[2]);
          lb.col.push(tint[0] * 0.95, tint[1] * 0.95, tint[2] * 0.95, 1);
          lb.uv.push(...cuv(10, s, t));
        }
        lb.idx.push(j0, j0 + 1, j0 + 2, j0, j0 + 2, j0 + 3);
      }, toLetters = function(name, lb) {
        const m = new B.Mesh(name, scene), vd = new B.VertexData();
        vd.positions = lb.pos;
        vd.normals = lb.nor;
        vd.colors = lb.col;
        vd.uvs = lb.uv;
        vd.indices = lb.idx;
        vd.applyToMesh(m);
        m.material = mailAtlas();
        m.isPickable = false;
        m.freezeWorldMatrix();
        m.doNotSyncBoundingInfo = true;
        return m;
      }, mailbox = function(sd, P, k, W, D, H, zf) {
        let ms = 4242 + sd * 977;
        const mr = () => (ms = ms * 16807 % 2147483647) / 2147483647, rg = (a, c) => a + (c - a) * mr();
        const mb = newBuf(), lb = newLB(), TN = [[1, 1, 1], [0.84, 0.78, 0.68], [0.96, 0.92, 0.7]], tint = () => TN[Math.floor(mr() * 3)];
        const PW = 0.2, PH = 0.13, wall = sd !== 5, dx = P.door * k;
        const stuck = (cx, cy, cz, n, spread, lean, vert) => {
          for (let i = 0; i < n; i++) {
            const fr = mailFrame(rg(lean[0], lean[1]), rg(-0.22, 0.22), rg(-spread, spread)), q = (i / Math.max(1, n - 1) - 0.5) * (vert ? 0.14 : 0.2) + rg(-0.015, 0.015);
            const ins = rg(0.04, 0.06), c = [cx + (vert ? 0 : q), cy + (vert ? 0 : 0), cz + (vert ? q : 0)];
            mailLetter(lb, [c[0] + fr[1][0] * (PH / 2 - ins), c[1] + fr[1][1] * (PH / 2 - ins), c[2] + fr[1][2] * (PH / 2 - ins)], fr, Math.floor(mr() * 10), tint(), PW, PH, rg(3e-3, 9e-3));
          }
        };
        const lying = (cx, cy, cz, spread, tilt) => {
          const fr = mailFrame(-Math.PI / 2 + rg(-tilt, tilt), rg(-0.2, 0.2), rg(-Math.PI, Math.PI) * 0.6 + rg(-0.25, 0.25)), cell = mr() < 0.12 ? 9 : Math.floor(mr() * 9);
          mailLetter(lb, [cx + rg(-spread, spread), cy, cz + rg(-spread * 0.6, spread * 0.6)], fr, cell, tint(), PW, PH, rg(2e-3, 6e-3));
        };
        const paper = (cx, cy, cz, yaw) => {
          const L = 0.2, r = 0.024, c = Math.cos(yaw), s = Math.sin(yaw);
          tube(mb, [cx - c * L / 2, cy + r, cz - s * L / 2], [cx + c * L / 2, cy + r, cz + s * L / 2], r, r, 6, [0.84, 0.82, 0.76]);
        };
        const hx = wall ? sd === 1 ? dx - 0.4 : dx + 0.38 : 0, by = 0.3 + 0.78, bd = 0.1, fz = zf - bd;
        const stepZ = zf - 0.075 - 0.15, stepTop = 0.16;
        if (wall) {
          const col = sd === 1 ? [0.32, 0.42, 0.36] : [0.36, 0.23, 0.15];
          bbox(mb, hx, by, zf - bd / 2, 0.3, 0.22, bd, col, 0.02);
          plain(mb, hx, by + 0.03, fz - 3e-3, 0.26, 0.09, 6e-3, [0.07, 0.06, 0.06]);
          const ang = rg(0.85, 1.05), fh = 0.09;
          const tz = fz - 5e-3, ty = by + 0.09;
          face(mb, [[hx - 0.145, ty, tz], [hx + 0.145, ty, tz], [hx + 0.145, ty - fh * Math.cos(ang), tz - fh * Math.sin(ang)], [hx - 0.145, ty - fh * Math.cos(ang), tz - fh * Math.sin(ang)]], shade(col, 1.12), [hx, by, zf]);
          stuck(hx, by - 0.03, fz + 0.02, 6 + Math.floor(mr() * 3), 0.3, [0.35, 0.8], false);
        } else {
          const px = W / 2 - 0.1, pz = zf - 0.62;
          tube(mb, [px, -0.12, pz], [px, 0.72, pz], 0.05, 0.042, 6, [0.4, 0.27, 0.16]);
          bbox(mb, px, 0.72 + 0.13, pz, 0.34, 0.24, 0.22, [0.27, 0.3, 0.33], 0.025);
          plain(mb, px, 0.72 + 0.255, pz, 0.3, 0.012, 0.18, [0.06, 0.06, 0.06]);
          const ang = rg(0.8, 1), lz = pz + 0.1, ly = 0.72 + 0.25;
          face(mb, [[px - 0.17, ly, lz], [px + 0.17, ly, lz], [px + 0.17, ly + 0.2 * Math.sin(ang), lz + 0.2 * Math.cos(ang)], [px - 0.17, ly + 0.2 * Math.sin(ang), lz + 0.2 * Math.cos(ang)]], [0.33, 0.37, 0.4], [px, 0.8, pz - 1]);
          stuck(px, ly, pz, 6, 0.3, [0.55, 1], true);
          for (let i = 0; i < 3; i++) lying(px + rg(-0.12, 0.2), 0.06, pz - 0.08 + rg(-0.12, 0.08), 0.12, 0.08);
          lying(px - 0.3, 0.06, pz - 0.2, 0.12, 0.06);
        }
        if (wall || sd === 5) {
          const sx = wall ? dx : P.door * k;
          bbox(mb, sx, stepTop - 0.15, stepZ, 0.72, 0.3, 0.3, [0.58, 0.56, 0.51], 0.03);
          const nl = 3 + Math.floor(mr() * 3);
          for (let i = 0; i < nl; i++) lying(sx + rg(-0.25, 0.25), stepTop + 4e-3 + i * 5e-3, stepZ + rg(-0.05, 0.06), 0.06, 0.07);
          for (let i = 0; i < 2; i++) lying(sx + rg(-0.5, 0.5), 0.06 + i * 5e-3, zf - 0.075 - 0.4 + rg(-0.08, 0.1), 0.05, 0.07);
          if (mr() < 0.6) paper(sx + rg(-0.2, 0.2), stepTop, stepZ + 0.02, rg(-0.4, 0.4));
        }
        return [mb, lb];
      }, chalet = function(v, x, cz, yaw, roll, sd, sc = 1, gyv) {
        const P = VAR[v], fr = (a) => sd * a % 1, k = 0.94 + 0.12 * fr(0.37);
        let hs = 1013 + sd * 7919;
        const hr = () => (hs = hs * 16807 % 2147483647) / 2147483647, rg = (a, c) => a + (c - a) * hr();
        const W = P.W * k, D = P.D * (0.95 + 0.1 * fr(0.61)), H1 = P.H1, H2 = P.H2 * (0.95 + 0.1 * fr(0.83)), PL = P.plinth || 0.3, b = newBuf();
        const gableF = P.type === "bauern", far = sc < 1;
        const wood = shade(P.wood, 0.92 + 0.16 * fr(0.29)), trim = shade(P.wood, 0.72), plaster = shade(PLASTER, 0.97 + 0.04 * fr(0.5));
        const roofC = shade(P.roof, 0.9 + 0.2 * fr(0.47)), TOPW = PL + H1 + H2, pitch = P.pitch, eave = P.eave, gov = P.gov;
        const FS = { o: [0, 0, -D / 2], u: [1, 0, 0], n: [0, 0, -1], len: W }, FN = { o: [0, 0, D / 2], u: [-1, 0, 0], n: [0, 0, 1], len: W };
        const FW = { o: [-W / 2, 0, 0], u: [0, 0, -1], n: [-1, 0, 0], len: D }, FE = { o: [W / 2, 0, 0], u: [0, 0, 1], n: [1, 0, 0], len: D };
        const front = gableF ? FW : FS;
        const fpt = (F, s, y, out) => [F.o[0] + F.u[0] * s + F.n[0] * out, y, F.o[2] + F.u[2] * s + F.n[2] * out];
        const fbox = (F, s, y, out, w, h, d, col, r = 0) => {
          const p = fpt(F, s, y, out), ax = F.u[0] !== 0;
          if (r > 0 && Math.min(w, h, d) >= 0.055) bbox(b, p[0], p[1], p[2], ax ? w : d, h, ax ? d : w, col, r);
          else plain(b, p[0], p[1], p[2], ax ? w : d, h, ax ? d : w, col);
        };
        const rbox = (cx, cy2, cz2, w, h, d, col, rx) => {
          const c = Math.cos(rx), sn = Math.sin(rx), T = (px, py, pz) => [cx + px, cy2 + py * c - pz * sn, cz2 + py * sn + pz * c], ref = [cx, cy2, cz2];
          const X = [-w / 2, w / 2], Y = [-h / 2, h / 2], Z = [-d / 2, d / 2];
          for (const [a1, a2, a3] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) for (const sg of [0, 1]) {
            const q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v2]) => {
              const i = [0, 0, 0];
              i[a1] = sg;
              i[a2] = u;
              i[a3] = v2;
              return T(X[i[0]], Y[i[1]], Z[i[2]]);
            });
            face(b, q, shade(col, a1 === 1 ? sg ? 1.08 : 0.7 : 0.9 + 0.06 * sg), ref);
          }
        };
        SA = 0.9;
        bbox(b, 0, PL - 0.8, 0, W + 0.16, 1.6, D + 0.16, STONE, 0.05);
        if (!far && (P.type === "alm" || P.type === "lehen")) for (const F of [FS, FW, FE]) for (let i = 0; i < Math.round(F.len / 0.28); i++) {
          const s = -F.len / 2 + (i + 0.5) * F.len / Math.round(F.len / 0.28);
          fbox(F, s + rg(-0.04, 0.04), PL - 0.12 + rg(-0.03, 0.05), 0.085, rg(0.16, 0.24), rg(0.1, 0.16), 0.03, shade(STONE, rg(0.82, 1.1)), 0.012);
        }
        const logs = (y0, h, col) => {
          SA = 0.8;
          bbox(b, 0, y0 + h / 2, 0, W - 0.04, h, D - 0.04, shade(col, 0.6), 0.02);
          const n = Math.max(2, Math.round(h / 0.13)), lh = h / n;
          for (let i = 0; i < n; i++) {
            const yy = y0 + (i + 0.5) * lh, c = shade(col, 0.88 + 0.2 * ((i * 7 + sd) % 5) / 4), ex = 0.04 + 0.03 * ((i + sd) * 3 % 4) / 3;
            for (const sz of [-1, 1]) bbox(b, 0, yy, sz * (D / 2 - lh * 0.35), W + 2 * ex, lh * 0.98, lh * 0.75, c, lh * 0.37);
            for (const sx of [-1, 1]) bbox(b, sx * (W / 2 - lh * 0.35), yy + (i % 2 ? 0.01 : -0.01), 0, lh * 0.75, lh * 0.96, D + 2 * (0.07 - ex), shade(c, 0.95), lh * 0.37);
          }
        };
        const boards = (y0, h, col) => {
          SA = 0.6;
          bbox(b, 0, y0 + h / 2, 0, W, h, D, shade(col, 0.5), 0.02);
          for (const F of [FS, FN, FW, FE]) {
            const n = Math.round(F.len / (far ? 0.22 : 0.13));
            for (let i = 0; i < n; i++) fbox(F, -F.len / 2 + (i + 0.5) * F.len / n, y0 + h / 2, 8e-3, F.len / n - 0.012, h, 0.02, shade(col, 0.86 + 0.24 * hr()));
          }
        };
        if (P.type === "alm") logs(PL, H1, wood);
        else {
          SA = 0.7;
          bbox(b, 0, PL + H1 / 2, 0, W, H1, D, plaster, 0.04);
        }
        if (H2 > 0) {
          if (P.type === "lehen") logs(PL + H1, H2, wood);
          else if (P.type === "zwei") logs(PL + H1, H2, wood);
          else boards(PL + H1, H2, wood);
          SA = 0.8;
          for (const F of [FS, FN, FW, FE]) fbox(F, 0, PL + H1 + 0.02, 0.02, F.len + 0.04, 0.06, 0.05, trim, 0.015);
        }
        const RIDGE = TOPW + D / 2 * pitch;
        SA = 0.6;
        for (const sx of [-1, 1]) {
          face(b, [[sx * W / 2, TOPW - 0.01, -D / 2], [sx * W / 2, TOPW - 0.01, D / 2], [sx * W / 2, RIDGE, 0]], shade(wood, 0.8), [0, TOPW, 0]);
          const nb = Math.round(D / (far ? 0.2 : 0.12));
          for (let i = 0; i < nb; i++) {
            const z = -D / 2 + (i + 0.5) * D / nb, top = TOPW + (D / 2 - Math.abs(z) - D / nb / 2) * pitch;
            if (top > TOPW + 0.03) plain(b, sx * (W / 2 + 0.01), (TOPW + top) / 2, z, 0.02, top - TOPW, D / nb - 0.012, shade(wood, 0.86 + 0.24 * hr()));
          }
        }
        const rd = D / 2 + eave, rh = rd * pitch, ry = TOPW - eave * pitch, RL = W + 2 * gov, th = 0.05, ang = Math.atan2(rh, rd), L = Math.hypot(rd, rh);
        const nn = [Math.sin(ang), Math.cos(ang)];
        SA = 0.8;
        for (const s2 of [-1, 1]) bbox(b, 0, ry + rh / 2 + nn[1] * th * 0.5, s2 * (rd / 2 + nn[0] * th * 0.5), RL, th, L + 0.04, shade(roofC, 0.7), 0.02, s2 * ang);
        {
          const sp = far ? 0.13 : 0.095, ln = sp * 1.7, wMin = far ? 0.14 : 0.08, wMax = far ? 0.26 : 0.16;
          for (const s2 of [-1, 1]) {
            const dz = -s2 * Math.cos(ang), dy = Math.sin(ang), nz = s2 * nn[0], ny = nn[1];
            const at = (xx, t, h) => [xx, ry + dy * t + ny * (th + h), s2 * rd + dz * t + nz * (th + h)], ref = at(0, L / 2, -0.4);
            const nr = Math.ceil((L + 0.03) / sp);
            for (let r = 0; r < nr; r++) {
              let xx = -RL / 2 - rg(0, wMax);
              while (xx < RL / 2) {
                const w = rg(wMin, wMax), x0 = Math.max(-RL / 2, xx), x1 = Math.min(RL / 2, xx + w);
                xx += w + 4e-3;
                if (x1 - x0 < 0.03) continue;
                const t0 = -0.035 + r * sp + rg(-0.012, 0.012), t1 = Math.min(L - 0.01, t0 + ln), hb = 0.019, ht = 3e-3;
                const tone = hr(), c = tone < 0.12 ? shade(roofC, 1.22) : tone < 0.24 ? shade(roofC, 0.74) : shade(roofC, 0.86 + 0.26 * hr()), mossy = !far && r < 2 && hr() < 0.2;
                const cc = mossy ? [c[0] * 0.8, c[1] * 0.95, c[2] * 0.62] : c;
                face(b, [at(x0, t0, hb), at(x1, t0, hb), at(x1, t1, ht), at(x0, t1, ht)], cc, ref);
                if (!far) face(b, [at(x0, t0, 0), at(x1, t0, 0), at(x1, t0, hb), at(x0, t0, hb)], shade(cc, 0.62), at(0, t0 + 0.2, 0));
              }
            }
          }
        }
        bbox(b, 0, ry + rh + th + 0.012, 0, RL + 0.02, 0.05, 0.2, shade(roofC, 0.62), 0.02);
        for (const sx of [-1, 1]) for (const s2 of [-1, 1])
          rbox(sx * (RL / 2 + 0.012), ry + rh / 2 + nn[1] * th * 0.3, s2 * (rd / 2 + nn[0] * th * 0.3), 0.03, th + 0.09, L + 0.03, gableF ? shade(trim, 1.1) : trim, s2 * ang);
        for (const s2 of [-1, 1]) {
          const nrf = Math.round(RL / 0.34);
          for (let i = 0; i <= nrf; i++) {
            const xx = -RL / 2 + 0.06 + i * (RL - 0.12) / nrf, zc = s2 * (D / 2 + eave / 2 - 0.02), yc = TOPW - (eave / 2 - 0.02) * pitch - 0.05;
            rbox(xx, yc, zc, 0.06, 0.075, eave + 0.02, trim, s2 * ang);
          }
        }
        for (const sx of [-1, 1]) for (const z of [0, -D / 4, D / 4, -D / 2 + 0.05, D / 2 - 0.05]) {
          const yb = TOPW + (D / 2 - Math.abs(z)) * pitch - 0.055;
          rbox(sx * (W / 2 + gov / 2 - 0.01), yb, z, gov + 0.02, 0.09, 0.08, trim, 0);
          if (gableF && !far) rbox(sx * (W / 2 + gov - 0.1), yb - 0.07, z, 0.14, 0.07, 0.07, shade(trim, 0.9), 0);
        }
        if (P.stones) {
          SA = 0.9;
          for (const s2 of [-1, 1]) for (const tf of [0.3, 0.72]) {
            const t = L * tf, yy = ry + Math.sin(ang) * t + nn[1] * (th + 0.035), zz = s2 * (rd - Math.cos(ang) * t + nn[0] * (th + 0.035));
            for (let xx = -RL / 2 + rg(0.2, 0.5); xx < RL / 2 - 0.2; xx += rg(0.55, 0.9)) SA = 1, blob(b, xx, yy - 0.012, zz - s2 * 0.035, rg(0.06, 0.09), rg(0.035, 0.05), rg(0.05, 0.07), shade(STONE, rg(0.8, 1.05)), 7, 2);
          }
        }
        SA = 0.9;
        for (const [cxF, czF] of P.chim) {
          const cx = cxF * W / 2 * 0.95, czc = czF * D / 2, yRoof = TOPW + (D / 2 - Math.abs(czc)) * pitch, top = RIDGE + 0.32;
          SA = 0.7;
          bbox(b, cx, (yRoof - 0.1 + top) / 2, czc, 0.2, top - yRoof + 0.1, 0.2, plaster, 0.02);
          SA = 0.9;
          bbox(b, cx, top + 0.015, czc, 0.24, 0.03, 0.24, shade(STONE, 0.7), 0.01);
          bbox(b, cx, top + 0.1, czc, 0.32, 0.035, 0.32, shade(roofC, 0.6), 0.012);
          for (const ox of [-1, 1]) bbox(b, cx + ox * 0.085, top + 0.06, czc, 0.025, 0.08, 0.16, shade(STONE, 0.6), 8e-3);
        }
        const shutter = P.shut;
        const geran = (F, s, y, out, w) => {
          SA = 1;
          fbox(F, s, y, out, w, 0.07, 0.09, shade(trim, 1.15), 0.02);
          const gs = far ? 0.16 : 0.11, gn = Math.max(2, Math.round(w / gs));
          for (let i = 0; i < gn; i++) {
            const ss = s - w / 2 + 0.05 + i * (w - 0.1) / Math.max(1, gn - 1), p = fpt(F, ss + rg(-0.02, 0.02), y + 0.06, out + rg(-0.02, 0.02));
            blob(b, p[0], p[1] - 0.02, p[2], 0.055, 0.035, 0.055, LEAF, 5, 1);
            blob(b, p[0], p[1] + 0.025, p[2], rg(0.035, 0.05), 0.032, rg(0.035, 0.05), GERAN[(i + sd) % 3], 6, 1);
            if (!far && hr() < 0.45) {
              const q = fpt(F, ss + rg(-0.03, 0.03), y - 0.06, out + 0.03);
              blob(b, q[0], q[1], q[2], 0.035, 0.06, 0.035, shade(LEAF, 0.85), 5, 2);
            }
          }
          SA = 0.8;
        };
        const win = (F, s, y, w, h, box2) => {
          SA = 0.8;
          fbox(F, s, y, 0.012, w + 0.07, h + 0.07, 0.03, CREAM, 0.012);
          SA = 1;
          fbox(F, s, y, 0.022, w, h, 0.02, GLASS);
          SA = 0.8;
          fbox(F, s, y, 0.034, 0.022, h, 0.012, CREAM);
          fbox(F, s, y + h * 0.12, 0.034, w, 0.022, 0.012, CREAM);
          fbox(F, s, y - h / 2 - 0.04, 0.05, w + 0.12, 0.03, 0.07, shade(trim, 1.1), 0.01);
          if (shutter) for (const sx of [-1, 1]) {
            const ss = s + sx * (w / 2 + 0.075);
            SA = 0.6;
            fbox(F, ss, y, 0.026, 0.12, h + 0.04, 0.025, shutter, 0.01);
            if (!far) for (const yy of [-0.22, 0.22]) fbox(F, ss, y + yy * h, 0.04, 0.09, 0.022, 8e-3, shade(shutter, 1.45));
          }
          if (box2) geran(F, s, y - h / 2 - 0.1, 0.09, w + 0.1);
        };
        const yawW = yaw + (gableF ? -Math.PI / 2 : 0), cyW = Math.cos(yawW), syW = Math.sin(yawW), gy0 = gyv === void 0 ? hillAt(x) : gyv;
        const gLoc = (px, pz) => {
          const wx = x + (px * cyW + pz * syW) * sc, wz = cz + (-px * syW + pz * cyW) * sc;
          return ((gyv === void 0 ? hillAt(wx) : ridgeH(wx, wz) - 0.06) - gy0) / sc;
        };
        let stairOut = 0;
        const door = (F, s) => {
          SA = 0.6;
          fbox(F, s, PL + 0.38, 0.015, 0.44, 0.78, 0.03, CREAM, 0.012);
          fbox(F, s, PL + 0.36, 0.026, 0.36, 0.7, 0.03, shade(trim, 1.05), 0.01);
          for (const ox of [-0.09, 0, 0.09]) fbox(F, s + ox, PL + 0.36, 0.044, 0.012, 0.66, 8e-3, shade(trim, 0.75));
          fbox(F, s + 0.12, PL + 0.38, 0.05, 0.03, 0.03, 0.02, [0.2, 0.18, 0.16]);
          SA = 0.9;
          fbox(F, s, PL - 0.06, 0.2, 0.6, 0.12, 0.3, shade(STONE, 1.05), 0.03);
          {
            const groundAt2 = (out) => {
              const q = fpt(F, s, 0, out);
              return Math.min(gLoc(q[0], q[2]), gLoc(...fpt(F, s - 0.3, 0, out).filter((_, j) => j !== 1)), gLoc(...fpt(F, s + 0.3, 0, out).filter((_, j) => j !== 1)));
            };
            const p0 = fpt(F, s, 0, 0.6), g0 = gLoc(p0[0], p0[2]);
            if (PL - g0 > 0.22) {
              let n = Math.min(16, Math.ceil((PL - g0) / 0.13)), gE = groundAt2(0.35 + (n - 0.5) * 0.24);
              for (let it = 0; it < 6 && n < 16; it++) {
                if ((PL - gE) / n <= 0.13) break;
                n++;
                gE = groundAt2(0.35 + (n - 0.5) * 0.24);
              }
              const rise = (PL - Math.min(g0, gE)) / (n + 0.15);
              for (let i = 1; i <= n; i++) {
                const out = 0.35 + (i - 0.5) * 0.24, gq = groundAt2(out) - 0.3, top = PL - i * rise;
                if (top < gq + 0.32) break;
                fbox(F, s, (top + gq) / 2, out, 0.62 - 0.02 * (i % 2), top - gq, 0.25, shade(STONE, 0.95 + 0.1 * (i * 3 % 4) / 3), 0.03);
                stairOut = out + 0.15;
              }
            }
          }
          SA = 0.8;
        };
        door(front, P.door * k);
        const y1 = PL + H1 * 0.55, y2 = PL + H1 + H2 * 0.52, wh1 = Math.min(0.34, H1 * 0.42), ww = 0.3;
        for (const s0 of P.win) {
          const s = s0 * k;
          if (Math.abs(s - P.door * k) < 0.38) continue;
          win(front, s, y1, ww, wh1, true);
        }
        if (H2 > 0 && P.up) for (const s0 of P.up) win(front, s0 * k, y2, ww, Math.min(0.3, H2 * 0.45), false);
        if (H2 > 0 && !P.up && !gableF) for (const s0 of [-0.6, 0.6]) win(front, s0 * k, y2, ww, Math.min(0.28, H2 * 0.42), false);
        const sideF = gableF ? [FS, FN] : [FW, FE];
        for (const F of sideF) {
          const n = F.len > 1.6 ? [-0.4, 0.4] : [0];
          for (const s0 of n) {
            win(F, s0 * F.len, y1, ww * 0.9, wh1 * 0.9, !far);
            if (H2 > 0) win(F, s0 * F.len, y2, ww * 0.85, Math.min(0.26, H2 * 0.4), false);
          }
        }
        if (!gableF && H2 === 0 && P.type === "alm") for (const F of [FW, FE]) win(F, 0, RIDGE - D / 2 * pitch * 0.6 + 0, 0.16, 0.16, false);
        if (P.balc) {
          const bal = (F, yb, wdt, dep) => {
            SA = 0.8;
            fbox(F, 0, yb, dep / 2, wdt, 0.06, dep, shade(trim, 1.1), 0.02);
            for (let i = 0; i <= Math.round(wdt / 0.42); i++) {
              const s = -wdt / 2 + 0.06 + i * (wdt - 0.12) / Math.round(wdt / 0.42);
              fbox(F, s, yb - 0.07, dep * 0.45, 0.06, 0.08, dep * 0.9, trim, 0.02);
              fbox(F, s, yb - 0.15, dep * 0.22, 0.06, 0.08, dep * 0.44, trim, 0.02);
            }
            const nb = Math.round(wdt / (far ? 0.15 : 0.075)), hr0 = 0.4;
            if (far) fbox(F, 0, yb + 0.03 + hr0 / 2, dep - 0.035, wdt, hr0, 0.012, shade(wood, 0.7));
            for (let i = 0; i < nb; i++) {
              const s = -wdt / 2 + (i + 0.5) * wdt / nb;
              fbox(F, s, yb + 0.03 + hr0 / 2, dep - 0.03, 0.036, hr0, 0.022, wood);
              if (!far) fbox(F, s, yb + 0.03 + hr0 * 0.5, dep - 0.03, 0.062, hr0 * 0.34, 0.02, shade(wood, 0.95));
            }
            if (!far) for (const sx of [-1, 1]) for (let i = 0; i < Math.round(dep / 0.075); i++) {
              const p = fpt(F, sx * (wdt / 2 - 0.015), yb + 0.03 + hr0 / 2, (i + 0.5) * dep / Math.round(dep / 0.075));
              plain(b, p[0], p[1], p[2], 0.028, hr0, 0.028, wood);
            }
            fbox(F, 0, yb + 0.06, dep - 0.03, wdt, 0.04, 0.05, trim, 0.015);
            fbox(F, 0, yb + 0.05 + hr0, dep - 0.03, wdt + 0.04, 0.05, 0.08, shade(trim, 1.1), 0.02);
            for (const sx of [-1, 1]) {
              const p = fpt(F, sx * (wdt / 2), yb + 0.05 + hr0, dep / 2);
              bbox(b, p[0], p[1], p[2], F.u[0] ? 0.06 : dep, 0.05, F.u[0] ? dep : 0.06, shade(trim, 1.1), 0.02);
            }
            geran(F, 0, yb + 0.12 + hr0, dep + 0.02, wdt - 0.1);
          };
          bal(front, PL + H1 + 0.03, front.len + 0.2, 0.42);
          win(front, -0.45 * k, y2 + 0.02, ww, Math.min(0.3, H2 * 0.42), false);
          win(front, 0.45 * k, y2 + 0.02, ww, Math.min(0.3, H2 * 0.42), false);
          if (!far) for (const F of [FS, FN]) bal(F, PL + H1 + 0.03, W * 0.7, 0.34);
          win(front, 0, TOPW + D / 2 * pitch * 0.4, 0.2, 0.2, false);
        }
        if (P.porch) {
          const F = front, s = P.door * k;
          SA = 0.8;
          const p = fpt(F, s, PL + 0.98, 0.3);
          bbox(b, p[0], p[1], p[2], F.u[0] ? 0.8 : 0.6, 0.04, F.u[0] ? 0.6 : 0.8, roofC, 0.015, F.u[0] ? 0.25 * F.n[2] : 0);
          for (const sx of [-1, 1]) {
            const q = fpt(F, s + sx * 0.34, PL, 0.55);
            tube(b, q, [q[0], PL + 0.95, q[2]], 0.035, 0.03, 6, trim);
          }
        }
        if (!far) {
          const s = P.door * k + (P.door > 0 ? -0.6 : 0.6);
          if (Math.abs(s) < front.len / 2 - 0.3) {
            SA = 0.8;
            fbox(front, s, PL + 0.2, 0.14, 0.5, 0.035, 0.14, shade(trim, 1.2), 0.012);
            for (const ox of [-0.2, 0.2]) fbox(front, s + ox, PL + 0.1, 0.14, 0.035, 0.2, 0.1, trim, 0.01);
          }
        }
        if (P.wood2) {
          const F = P.wood2 < 0 ? FW : FE;
          SA = 0.8;
          const np = Math.round(Math.min(1, F.len * 0.7) / 0.085);
          for (let r = 0; r < 5; r++) for (let i = 0; i < np; i++) {
            const p = fpt(F, -Math.min(1, F.len * 0.7) / 2 + (i + 0.5 + r % 2 * 0.3) * 0.085, PL + 0.05 + r * 0.095, 0.36);
            if (Math.abs(p[0]) + Math.abs(p[2]) > 99) continue;
            const ax = F.n[0] !== 0;
            tube(b, [p[0] - F.n[0] * 0.3, p[1], p[2] - F.n[2] * 0.3], p, 0.042, 0.04, 6, shade([0.62, 0.47, 0.31], rg(0.85, 1.1)));
          }
        }
        const rot0 = gableF ? -Math.PI / 2 : 0, yaw2 = yaw + rot0;
        const cy = Math.cos(yaw2), sy = Math.sin(yaw2), cr = Math.cos(roll), sr = Math.sin(roll), gy = gyv === void 0 ? hillAt(x) : gyv;
        const tp = (px, py, pz, m = 1) => {
          const X = px * cy + pz * sy, Z = -px * sy + pz * cy;
          return [(X * cr - py * sr) * m, (X * sr + py * cr) * m, Z * m];
        };
        const place = (bb, yw = yaw2) => {
          const c1 = Math.cos(yw), s1 = Math.sin(yw);
          const tq = (px, py, pz, m = 1) => {
            const X = px * c1 + pz * s1, Z = -px * s1 + pz * c1;
            return [(X * cr - py * sr) * m, (X * sr + py * cr) * m, Z * m];
          };
          for (let i = 0; i < bb.pos.length; i += 3) {
            const q = tq(bb.pos[i], bb.pos[i + 1], bb.pos[i + 2], sc);
            bb.pos[i] = x + q[0];
            bb.pos[i + 1] = gy + q[1];
            bb.pos[i + 2] = cz + q[2];
            const n = tq(bb.nor[i], bb.nor[i + 1], bb.nor[i + 2]);
            bb.nor[i] = n[0];
            bb.nor[i + 1] = n[1];
            bb.nor[i + 2] = n[2];
          }
        };
        SA = 1;
        place(b);
        toMesh("chalet-body-" + sd, b).material = houseMat;
        const Wf = front.len, zf = -(gableF ? W : D) / 2, dx = P.door * k, cy0 = Math.cos(yaw), sy0 = Math.sin(yaw), Df = gableF ? W : D;
        if (sc === 1) doors.push({ x: x + dx * cy0 + zf * sy0, z: cz - dx * sy0 + zf * cy0, yaw, cx: x, cz, w: Wf + 0.6 + 2 * (gableF ? eave : gov), d: Df + 0.6 + 2 * (gableF ? gov : eave), st: stairOut });
        else farDoors.push({ x: x + (dx * cy0 + zf * sy0) * sc, z: cz + (-dx * sy0 + zf * cy0) * sc, yaw });
        if (MAIL_SEEDS.includes(sd)) {
          const [mb, lb] = mailbox(sd, { ...P, door: P.door }, k, Wf, Df, H1, zf);
          place(mb, yaw);
          place(lb, yaw);
          toMesh("chalet-mailbox-" + sd, mb);
          toLetters("alpine-letters-" + sd, lb);
        }
      };
      const STONE = [0.55, 0.53, 0.48], WINDOW = [0.95, 0.78, 0.4];
      const plain = (b, cx, cy, cz, w, h, d, col) => {
        const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2, z0 = cz - d / 2, z1 = cz + d / 2, ref = [cx, cy, cz];
        face(b, [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], col, ref);
        face(b, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], shade(col, 0.9), ref);
        face(b, [[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], shade(col, 0.85), ref);
        face(b, [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], shade(col, 0.95), ref);
        face(b, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], shade(col, 1.1), ref);
        face(b, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], shade(col, 0.7), ref);
      };
      const MAIL_SEEDS = [1, 2, 5];
      let mailMat = null;
      const mailFrame = (a, rl, ya) => {
        const u = [Math.cos(rl), Math.sin(rl), 0], v = [-Math.sin(rl), Math.cos(rl), 0], n = [0, 0, -1], ca = Math.cos(a), sa = Math.sin(a);
        const v2 = [v[0] * ca + n[0] * sa, v[1] * ca + n[1] * sa, v[2] * ca + n[2] * sa], n2 = [n[0] * ca - v[0] * sa, n[1] * ca - v[1] * sa, n[2] * ca - v[2] * sa];
        const cy2 = Math.cos(ya), sy2 = Math.sin(ya), ry = (q) => [q[0] * cy2 + q[2] * sy2, q[1], -q[0] * sy2 + q[2] * cy2];
        return [ry(u), ry(v2), ry(n2)];
      };
      const newLB = () => ({ pos: [], nor: [], col: [], idx: [], uv: [] });
      const VAR = [
        { type: "lehen", W: 2.9, D: 1.35, H1: 0.8, H2: 0.5, pitch: 0.34, eave: 0.42, gov: 0.36, wood: [0.36, 0.24, 0.16], roof: [0.42, 0.38, 0.34], shut: [0.3, 0.2, 0.13], door: 0.35, win: [-0.95, -0.3, 0.95], chim: [[-0.55, 0.15]], stones: true, wood2: -1 },
        { type: "bauern", W: 2.1, D: 1.9, H1: 0.78, H2: 0.62, pitch: 0.42, eave: 0.42, gov: 0.5, wood: [0.62, 0.4, 0.22], roof: [0.38, 0.33, 0.29], shut: [0.24, 0.4, 0.28], door: 0, win: [-0.55, 0.55], chim: [[0.35, 0.3]], balc: true },
        { type: "zwei", W: 3, D: 1.4, H1: 0.72, H2: 0.66, pitch: 0.4, eave: 0.4, gov: 0.36, wood: [0.54, 0.3, 0.18], roof: [0.44, 0.4, 0.36], shut: [0.42, 0.2, 0.15], door: -0.35, win: [-1.05, 0.35, 1.05], up: [-1.05, -0.35, 0.35, 1.05], chim: [[-0.75, 0.25], [0.6, -0.2]] },
        { type: "alm", W: 2, D: 1.3, H1: 0.88, H2: 0, plinth: 0.5, pitch: 0.36, eave: 0.45, gov: 0.42, wood: [0.34, 0.23, 0.15], roof: [0.4, 0.37, 0.34], shut: null, door: 0.35, win: [-0.45], chim: [[0.3, 0.2]], wood2: 1 },
        { type: "bauern", W: 2.3, D: 2.1, H1: 0.8, H2: 0.66, pitch: 0.4, eave: 0.45, gov: 0.55, wood: [0.55, 0.34, 0.19], roof: [0.46, 0.43, 0.4], shut: [0.44, 0.18, 0.15], door: -0.35, win: [-0.65, 0.35], chim: [[-0.3, -0.3]], balc: true },
        { type: "zwei", W: 2.4, D: 1.35, H1: 0.7, H2: 0.6, pitch: 0.44, eave: 0.4, gov: 0.36, wood: [0.42, 0.26, 0.16], roof: [0.35, 0.3, 0.26], shut: [0.25, 0.36, 0.3], door: 0.1, win: [-0.75, 0.75], up: [-0.75, 0, 0.75], chim: [[0.75, 0.2]], porch: true },
        { type: "alm", W: 2.6, D: 1.25, H1: 0.82, H2: 0, plinth: 0.42, pitch: 0.33, eave: 0.42, gov: 0.4, wood: [0.4, 0.27, 0.17], roof: [0.37, 0.34, 0.3], shut: [0.34, 0.22, 0.14], door: -0.5, win: [0.3, 0.9], chim: [[-0.85, 0.25]], wood2: -1, stones: true }
      ];
      const houseMat = (() => {
        const N = 256, hs = (x, y, s) => {
          let h = Math.imul(x * 374761393 + y * 668265263 + s * 2246822519, 1274126177);
          h = Math.imul(h ^ h >>> 13, 1274126177);
          return ((h ^ h >>> 16) >>> 0) / 4294967296;
        };
        const sm = (t) => t * t * (3 - 2 * t), wr = (a, p) => (a % p + p) % p;
        const vn = (u, v, px, py, s) => {
          const x = u * px, y = v * py, x0 = Math.floor(x), y0 = Math.floor(y), fx = sm(x - x0), fy = sm(y - y0);
          const a = hs(wr(x0, px), wr(y0, py), s), b2 = hs(wr(x0 + 1, px), wr(y0, py), s), c = hs(wr(x0, px), wr(y0 + 1, py), s), d = hs(wr(x0 + 1, px), wr(y0 + 1, py), s);
          return a + (b2 - a) * fx + (c - a) * fy + (a - b2 - c + d) * fx * fy;
        };
        const fbm = (u, v, px, py, oct, s) => {
          let f = 0, a = 0.5, t = 0;
          for (let o = 0; o < oct; o++) {
            f += a * vn(u, v, px << o, py << o, s + o * 17);
            t += a;
            a *= 0.5;
          }
          return f / t;
        };
        const wood = (u, v, s) => {
          const streak = fbm(u, v, 1, 24, 3, s), fib = fbm(u, v, 2, 64, 2, s + 7), band = fbm(u, v, 1, 6, 2, s + 13);
          const crk = Math.abs(fbm(u, v, 2, 5, 3, s + 21) - 0.5), crack = Math.max(0, 1 - crk / 0.018) * smoothCut(fbm(u, v, 3, 2, 2, s + 31));
          let w = 0.26 + 0.26 * streak + 0.14 * fib + 0.4 * band - 0.42 * crack;
          const kx = u * 3, ky = v * 5, ki = Math.floor(kx), kj = Math.floor(ky);
          if (hs(wr(ki, 3), wr(kj, 5), s + 41) > 0.72) {
            const cx = ki + 0.2 + 0.6 * hs(ki, kj, s + 43), cy = kj + 0.3 + 0.4 * hs(ki, kj, s + 47), dd = Math.hypot((kx - cx) * 2.2, (ky - cy) * 6);
            w -= 0.35 * Math.max(0, 1 - dd / 0.5) - 0.1 * Math.max(0, 1 - Math.abs(dd - 0.6) / 0.15);
          }
          return w;
        };
        function smoothCut(t) {
          return sm(Math.max(0, Math.min(1, (t - 0.45) * 4)));
        }
        const data = new Uint8Array(N * N * 4), cl = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
          const u = x / N, v = y / N, i = (y * N + x) * 4;
          const row2 = Math.floor(v * 5), rv = v * 5 - row2, off = hs(row2, 0, 5), su = wr(u + off, 1) * 4, si = Math.floor(su), sf = su - si;
          const mortar = sm(Math.min(1, Math.min(Math.min(rv, 1 - rv) / 5, Math.min(sf, 1 - sf) / 4) / 0.014));
          const st = (0.5 + 0.3 * hs(wr(si, 4), row2, 11) + 0.2 * fbm(u, v, 8, 8, 3, 13)) * (0.3 + 0.7 * mortar) + 0.1 * fbm(u, v, 32, 32, 1, 17);
          const pl = 0.6 + 0.3 * fbm(u, v, 2, 2, 3, 51) + 0.1 * fbm(u, v, 40, 40, 1, 53) - 0.22 * sm(Math.min(1, Math.max(0, fbm(u, v, 8, 1, 3, 57) - 0.5) * 3)) - (hs(x, y, 59) > 0.992 ? 0.12 : 0);
          data[i] = cl(st);
          data[i + 1] = cl(wood(u, v, 71));
          data[i + 2] = cl(pl);
          data[i + 3] = cl(wood(v, u, 97));
        }
        const tex = new B.RawTexture(data, N, N, B.Constants.TEXTUREFORMAT_RGBA, scene, true, false, B.Texture.TRILINEAR_SAMPLINGMODE);
        tex.name = "mp-house-surface";
        tex.wrapU = tex.wrapV = B.Texture.WRAP_ADDRESSMODE;
        tex.anisotropicFilteringLevel = 4;
        const m = new B.StandardMaterial("alps-house", scene);
        m.diffuseColor = C.White();
        m.specularColor = C.Black();
        m.backFaceCulling = false;
        if (window.MPSurface) window.MPSurface.attach(B, m, { tex, far: 34, scale: [0.9, 0.9, 0.6, 0.9], bump: [1.6, 1.1, 0.8, 1.1], color: [0.85, 0.85, 0.8, 0.85] });
        return m;
      })();
      const PLASTER = [0.93, 0.91, 0.86], GLASS = [0.26, 0.31, 0.35], CREAM = [0.92, 0.88, 0.78], GERAN = [[0.86, 0.13, 0.13], [0.92, 0.22, 0.3], [0.8, 0.1, 0.18]], LEAF = [0.22, 0.42, 0.17];
      [
        [0, 26, 7.35, 0.2, 0, 1],
        [3, 41, 6.9, 0.55, 0, 2],
        [5, 57, 8, -0.45, 0, 7],
        [1, 74, 7.8, -0.75, 0, 3],
        [6, 90, 7.4, 0.4, 0, 8],
        [4, 105, 7.2, 0.8, 0, 4],
        [2, 128, 7.6, -0.5, 0, 5],
        [5, 147, 7.9, 0.9, 0, 9],
        [0, 166, 7, -0.9, 0, 6],
        [3, 179, 7.4, -0.3, 0, 18],
        [6, 192, 7.7, 0.55, 0, 19],
        [1, 203, 7.2, -0.6, 0, 20]
      ].forEach((a) => chalet(...a));
      if (VEG) buildNearTrees();
      FAR_HOUSES.forEach(([v, x, z, yw, r, sd]) => chalet(v, x, z, yw, r, sd, 0.8, ridgeH(x, z) - 0.06));
      buildFarGrass(farDoors.map((d) => {
        const n = [-Math.sin(d.yaw), -Math.cos(d.yaw)], P0 = [d.x + n[0] * 0.1, d.z + n[1] * 0.1], P1 = [d.x + n[0] * 0.9, d.z + n[1] * 0.9];
        const E = [d.x + Math.max(-1.2, Math.min(1.2, n[0] * 1.6)) + (d.x % 2 > 1 ? 0.5 : -0.5), 8.9], P2 = [E[0], E[1] + 1.3], pts = [];
        for (let i = 0; i <= 14; i++) {
          const t = i / 14, u = 1 - t;
          pts.push([u * u * u * P0[0] + 3 * u * u * t * P1[0] + 3 * u * t * t * P2[0] + t * t * t * E[0], u * u * u * P0[1] + 3 * u * u * t * P1[1] + 3 * u * t * t * P2[1] + t * t * t * E[1]]);
        }
        return pts;
      }));
      const rb = newBuf();
      for (const [dx, dz, w, h] of [[0, 0, 1.4, 1], [1.3, 0.3, 0.9, 0.6], [-1.1, 0.5, 0.8, 0.5], [0.4, -0.5, 0.7, 0.45]]) {
        SA = 0.9;
        lump(rb, 46 + dx, hillAt(46 + dx) - 0.05, 8 + dz, w, h, w * 0.7, [0.6, 0.57, 0.52], 9, 0.3);
        SA = 1;
      }
      toMesh("alps-rock-outcrop", rb, true);
    }
    const COW = [0.52, 0.3, 0.64], COW_D = [0.4, 0.21, 0.52], WHITE = [1, 1, 1], PINK = [0.96, 0.74, 0.76], HORN = [0.97, 0.92, 0.78];
    const cowShadows = [];
    function cow(cx, s, facing, pose) {
      const b = newBuf(), by = hillAt(cx), cz = 7.25 + 0, f = facing;
      const P = (u, y, v) => [cx + f * u * s, by + y * s, cz + v * s];
      const bl = (u, y, v, ru, ry, rv, col, seg = 8, rings = 3) => {
        const p = P(u, y, v);
        blob(b, p[0], p[1], p[2], ru * s, ry * s, rv * s, col, seg, rings);
      };
      for (const u of [-0.29, 0.29]) for (const v of [-0.12, 0.12]) {
        const gy = (hillAt(cx + f * u * s) - by) / s - 0.02;
        const top = P(u, 0.38, v), bot = P(u, gy + 0.05, v);
        tube(b, top, bot, 0.062 * s, 0.048 * s, 5, COW_D);
        const h = P(u, gy + 0.025, v);
        blob(b, h[0], h[1], h[2], 0.058 * s, 0.035 * s, 0.058 * s, [0.22, 0.14, 0.2], 6, 1);
      }
      bl(0, 0.52, 0, 0.47, 0.27, 0.25, COW, 9, 4);
      bl(-0.3, 0.55, 0, 0.22, 0.24, 0.24, COW, 8, 3);
      for (const v of [-1, 1]) {
        bl(0.1, 0.6, v * 0.215, 0.17, 0.13, 0.04, WHITE, 7, 2);
        bl(-0.28, 0.46, v * 0.2, 0.12, 0.1, 0.04, WHITE, 7, 2);
        bl(0.3, 0.46, v * 0.18, 0.09, 0.08, 0.04, WHITE, 6, 2);
      }
      bl(0.02, 0.77, 0, 0.16, 0.05, 0.14, WHITE, 6, 1);
      bl(-0.22, 0.31, 0, 0.09, 0.07, 0.09, PINK, 7, 2);
      for (const v of [-0.03, 0.03]) bl(-0.22, 0.24, v * 1.3, 0.02, 0.03, 0.02, PINK, 4, 1);
      tube(b, P(-0.47, 0.62, 0), P(-0.55, 0.3, 0), 0.025 * s, 0.016 * s, 4, COW_D);
      bl(-0.56, 0.24, 0, 0.035, 0.07, 0.035, [0.25, 0.1, 0.34], 5, 2);
      const hd = pose === 1 ? { nx: 0.5, ny: 0.4, hx: 0.67, hy: 0.25, mx: 0.82, my: 0.16 } : { nx: 0.45, ny: 0.68, hx: 0.6, hy: 0.73, mx: 0.77, my: 0.67 };
      bl(pose === 1 ? 0.42 : 0.4, pose === 1 ? 0.55 : 0.62, 0, 0.17, 0.16, 0.17, COW, 8, 3);
      bl(hd.nx, hd.ny, 0, 0.14, 0.13, 0.14, COW, 8, 3);
      bl(hd.hx, hd.hy, 0, 0.17, 0.15, 0.15, COW, 9, 3);
      bl(hd.mx, hd.my, 0, 0.105, 0.085, 0.115, PINK, 8, 2);
      for (const v of [-1, 1]) {
        bl(hd.mx + 0.085, hd.my + 0.01, v * 0.04, 0.02, 0.02, 0.02, [0.3, 0.12, 0.22], 4, 1);
        bl(hd.hx + 0.08, hd.hy + 0.06, v * 0.115, 0.032, 0.036, 0.03, [0.1, 0.07, 0.12], 5, 1);
        bl(hd.hx + 0.083, hd.hy + 0.07, v * 0.125, 0.012, 0.014, 0.012, WHITE, 4, 1);
        bl(hd.hx - 0.07, hd.hy + 0.02, v * 0.185, 0.035, 0.03, 0.075, COW_D, 6, 2);
        bl(hd.hx - 0.07, hd.hy + 0.02, v * 0.19, 0.022, 0.018, 0.055, PINK, 5, 1);
        tube(b, P(hd.hx - 0.02, hd.hy + 0.13, v * 0.09), P(hd.hx + 0, hd.hy + 0.29, v * 0.17), 0.04 * s, 0, 5, HORN);
      }
      bl(hd.hx + 0.07, hd.hy + 0.13, 0, 0.07, 0.05, 0.09, WHITE, 6, 2);
      bl(pose === 1 ? 0.45 : 0.43, pose === 1 ? 0.5 : 0.62, 0, 0.04, 0.17, 0.18, [0.62, 0.2, 0.2], 7, 2);
      bl(pose === 1 ? 0.47 : 0.45, pose === 1 ? 0.36 : 0.47, 0, 0.045, 0.055, 0.045, [0.95, 0.76, 0.22], 6, 2);
      toMesh("purple-cow-" + cx, b);
      cowShadows.push([cx + f * 0, cz, s * 1.05]);
    }
    let cowMat = null;
    const cows = [];
    const FR = Array.from({ length: 36 }, (_, i) => [i % 6, Math.floor(i / 6)]);
    const GX = 8, GY = 4;
    function gridPlane(name, w, h) {
      const pos = [], uv = [], idx = [], nor = [];
      for (let j = 0; j <= GY; j++) for (let i = 0; i <= GX; i++) {
        const u = i / GX, v = j / GY;
        pos.push((u - 0.5) * w, (v - 0.5) * h, 0);
        uv.push(u, v);
        nor.push(0, 0, -1);
      }
      for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) {
        const a = j * (GX + 1) + i, b = a + 1, c2 = a + GX + 1, d = c2 + 1;
        idx.push(a, b, d, a, d, c2);
      }
      const m = new B.Mesh(name, scene), vd = new B.VertexData();
      vd.positions = pos;
      vd.indices = idx;
      vd.uvs = uv;
      vd.normals = nor;
      vd.applyToMesh(m, true);
      return m;
    }
    const sstep = (a, b, x) => {
      const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    function cowWarp(c, now) {
      const A = c.an, t = now / 1e3, P = c.P0, out = c.Pw, w = c.w, h = c.h;
      if (now > A.next) {
        const r = c.rnd(), fl = c.flies ? 1 : 0;
        if (r < 0.2 + 0.25 * fl) A.tail = [now, 1400 + c.rnd() * 1600];
        else if (r < 0.32 + 0.3 * fl) A.toss = [now, 700 + c.rnd() * 500];
        else if (!c.full && r < 0.8) A.chew = [now, 2200 + c.rnd() * 3800];
        else if (!c.full && r < 0.9) A.look = [now, 1800 + c.rnd() * 1600];
        A.next = now + 1800 + c.rnd() * 2800;
      }
      const env = (q) => {
        if (!q) return 0;
        const f = (now - q[0]) / q[1];
        return f >= 1 ? 0 : Math.sin(Math.PI * Math.min(1, f * 1)) ** 0.6;
      };
      const eC = env(A.chew), eT = env(A.toss), eL = env(A.tail), eK = env(A.look), br = Math.sin(t * 1.6 + c.seed);
      for (let k = 0; k < P.length; k += 3) {
        const u = P[k] / w + 0.5, v = P[k + 1] / h + 0.5, wh = sstep(0.6, 0.86, u) * sstep(0.2, 0.55, v), wt = (1 - sstep(0.06, 0.22, u)) * sstep(0.3, 0.75, v);
        let dx = 0, dy = v * h * 6e-3 * br;
        dy += wh * h * (0.014 * eC * Math.sin(t * 11.5) + 0.03 * eK);
        dx += wh * w * (0.022 * eT * Math.sin(t * 24) + 0.01 * eK);
        dx += wt * w * 0.035 * eL * Math.sin(t * 9 + v * 2);
        out[k] = P[k] + dx;
        out[k + 1] = P[k + 1] + dy;
        out[k + 2] = P[k + 2];
      }
      const fu = window.MPFastUpdate || ((m, k, d) => m.updateVerticesData(k, d));
      fu(c.m, B.VertexBuffer.PositionKind, out);
      if (c.lid.isEnabled()) fu(c.lid, B.VertexBuffer.PositionKind, out);
      if (A.turn) {
        const f = Math.min(1, (now - A.turn[0]) / A.turn[1]);
        c.m.unfreezeWorldMatrix();
        if (f >= 0.5 && !A.flipped) {
          c.dir = -c.dir;
          A.flipped = true;
        }
        c.m.scaling.x = c.dir * Math.max(0.06, Math.abs(Math.cos(f * Math.PI)));
        if (f >= 1) {
          A.turn = null;
          A.flipped = false;
          c.m.scaling.x = c.dir;
          c.m.computeWorldMatrix(true);
          c.m.freezeWorldMatrix();
        }
      }
    }
    function cowSprite(cx, s, seed2, rest, dir, z) {
      if (!cowMat) {
        const t = new B.Texture("assets/cow_atlas.png", scene, false, true, B.Texture.TRILINEAR_SAMPLINGMODE);
        t.hasAlpha = true;
        cowMat = new B.StandardMaterial("cow-sprite", scene);
        cowMat.diffuseTexture = t;
        cowMat.useAlphaFromDiffuseTexture = true;
        cowMat.transparencyMode = B.Material.MATERIAL_ALPHATESTANDBLEND;
        cowMat.alphaCutOff = 0.35;
        cowMat.disableLighting = true;
        cowMat.emissiveTexture = t;
        cowMat.specularColor = new B.Color3(0, 0, 0);
        cowMat.backFaceCulling = false;
        cowMat.emissiveColor = new B.Color3(1.7, 1.7, 1.7);
        cowMat.fogEnabled = true;
      }
      const w = 1.8 * s, h = w * 418 / 640;
      const m = gridPlane("purple-cow-" + cx, w, h);
      m.material = cowMat;
      m.isPickable = false;
      z = z || 7.25;
      dir = dir || 1;
      m.scaling.x = dir;
      m.position.set(cx, hillAt(cx) + h * 0.5 - 0.02 * s, z);
      m.freezeWorldMatrix();
      const base = m.getVerticesData(B.VertexBuffer.UVKind).slice();
      let rs = seed2 * 7919 % 2147483647;
      const rnd2 = () => (rs = rs * 48271 % 2147483647) / 2147483647;
      const c = {
        m,
        base,
        seed: seed2,
        rnd: rnd2,
        cx,
        s,
        h,
        w,
        x0: cx,
        dir,
        frame: -1,
        t: performance.now() + rnd2() * 4e3,
        rest: rest || 0,
        q: [],
        vx: 0,
        sh: null,
        full: !rest,
        P0: m.getVerticesData(B.VertexBuffer.PositionKind).slice(),
        Pw: null,
        an: { next: performance.now() + 500 + seed2 * 137 % 2500, lastTurn: performance.now() - 15e3 }
      };
      c.Pw = c.P0.slice();
      if (!cowSprite.blMat) {
        const bt = new B.Texture("assets/cow_blink.png", scene, false, true, B.Texture.TRILINEAR_SAMPLINGMODE);
        bt.hasAlpha = true;
        const bm = new B.StandardMaterial("cow-blink", scene);
        bm.diffuseTexture = bt;
        bm.useAlphaFromDiffuseTexture = true;
        bm.transparencyMode = B.Material.MATERIAL_ALPHABLEND;
        bm.disableLighting = true;
        bm.emissiveTexture = bt;
        bm.specularColor = new B.Color3(0, 0, 0);
        bm.backFaceCulling = false;
        bm.emissiveColor = new B.Color3(1.7, 1.7, 1.7);
        bm.fogEnabled = true;
        bm.zOffset = -2;
        cowSprite.blMat = bm;
      }
      const lid = gridPlane("cow-lid-" + cx, w, h);
      lid.material = cowSprite.blMat;
      lid.isPickable = false;
      lid.parent = m;
      lid.position.z = -0.01;
      lid.setEnabled(false);
      c.lid = lid;
      c.bstate = 0;
      c.bseq = null;
      c.bnext = 0;
      let bs = (seed2 * 104729 + 17) % 2147483647;
      c.brnd = () => (bs = bs * 48271 % 2147483647) / 2147483647;
      c.bper = 3600 + c.brnd() * 2600;
      c.bjit = 900 + c.brnd() * 900;
      c.bt = performance.now() + 800 + c.brnd() * 5e3;
      cows.push(c);
      setCowFrame(c, c.rest);
      if (!cowSprite.shMat) {
        const dt = new B.DynamicTexture("cow-shadow-tex", { width: 128, height: 64 }, scene, true), g = dt.getContext();
        const gr = g.createRadialGradient(64, 32, 2, 64, 32, 62);
        gr.addColorStop(0, "rgba(10,20,5,0.85)");
        gr.addColorStop(0.65, "rgba(10,20,5,0.6)");
        gr.addColorStop(1, "rgba(10,20,5,0)");
        g.save();
        g.scale(1, 0.5);
        g.translate(0, 32);
        g.fillStyle = gr;
        g.fillRect(0, -32, 128, 128);
        g.restore();
        dt.update();
        dt.hasAlpha = true;
        const sm = new B.StandardMaterial("cow-shadow", scene);
        sm.diffuseTexture = dt;
        sm.useAlphaFromDiffuseTexture = true;
        sm.disableLighting = true;
        sm.emissiveColor = new B.Color3(0, 0, 0);
        sm.specularColor = new B.Color3(0, 0, 0);
        sm.zOffset = -2;
        cowSprite.shMat = sm;
      }
      const sh = B.MeshBuilder.CreateGround("cow-shadow-" + cx, { width: w * 0.95, height: w * 0.32 }, scene);
      sh.material = cowSprite.shMat;
      sh.isPickable = false;
      sh.position.set(cx, hillAt(cx) + 0.03, z + 0.05);
      sh.freezeWorldMatrix();
      c.sh = sh;
    }
    function cowUV(c, mesh, f) {
      const [col, row2] = FR[f], u = c.base, o = new Array(u.length);
      for (let i = 0; i < u.length; i += 2) {
        o[i] = u[i] / 6 + col / 6;
        o[i + 1] = u[i + 1] / 6 + (1 - (row2 + 1) / 6);
      }
      mesh.updateVerticesData(B.VertexBuffer.UVKind, o);
    }
    function setCowFrame(c, f) {
      if (c.frame === f) return;
      c.frame = f;
      cowUV(c, c.m, f);
      if (c.bstate) blinkMesh(c);
    }
    const EYE_FRAMES = /* @__PURE__ */ new Set([0, 1, 5, 6, 11, 12, 13, 17, 18, 19, 20, 21, 22, 23, 24, 26, 27]);
    function blinkMesh(c) {
      if (!c.bstate || !EYE_FRAMES.has(c.frame)) {
        if (c.lid.isEnabled()) c.lid.setEnabled(false);
        return;
      }
      const [col, row2] = FR[c.frame], u = c.base, o = new Array(u.length), vo = c.bstate === 2 ? 0 : 0.5;
      for (let i = 0; i < u.length; i += 2) {
        o[i] = u[i] / 6 + col / 6;
        o[i + 1] = (u[i + 1] / 6 + (1 - (row2 + 1) / 6)) / 2 + vo;
      }
      c.lid.updateVerticesData(B.VertexBuffer.UVKind, o);
      if (!c.lid.isEnabled()) c.lid.setEnabled(true);
    }
    function setBlink(c, st) {
      if (c.bstate === st) return;
      c.bstate = st;
      blinkMesh(c);
    }
    function blinkStep(c, now) {
      if (c.bhold != null) return;
      if (c.bseq) {
        if (now < c.bnext) return;
        const st = c.bseq.shift();
        if (st) {
          setBlink(c, st[0]);
          c.bnext = now + st[1];
          return;
        }
        c.bseq = null;
        setBlink(c, 0);
        if (c.bdouble) {
          c.bt = now + 180 + c.brnd() * 80;
          c.bdouble = false;
          c.bsecond = true;
        } else c.bt = now + Math.max(3e3, Math.min(8e3, c.bper + (c.brnd() * 2 - 1) * c.bjit));
        return;
      }
      if (now < c.bt) return;
      if (!EYE_FRAMES.has(c.frame)) {
        c.bt = now + 100;
        return;
      }
      if (c.bsecond) c.bsecond = false;
      else if (c.brnd() < 0.15) c.bdouble = true;
      c.bseq = [[1, 30], [2, 50], [1, 40]];
      c.bnext = now;
    }
    function planCow(c) {
      const r = c.rnd(), q = c.q, R = (a, b) => a + c.rnd() * (b - a);
      if (!c.full) {
        q.push([c.rest, R(2e3, 5e3)]);
        return;
      }
      if (c.rest === 0) {
        if (r < 0.42) {
          q.push([21, 150], [22, 150], [23, 170], [1, R(500, 1200), "g"]);
        } else if (r < 0.52) q.push([5, 320], [6, 450], [3, 900, "m"], [7, 420], [0, 600]);
        else if (r < 0.56) q.push([10, 150], [0, R(900, 2200)]);
        else if (r < 0.6) q.push(c.rnd() < 0.5 ? [11, R(900, 1500)] : [13, R(900, 1500)], [0, R(800, 1800)]);
        else if (r < 0.64) {
          for (let i = 0, n = 2 + Math.floor(c.rnd() * 2); i < n; i++) q.push([12, 260], [0, 220]);
          q.push([14, R(700, 1200)], [0, R(800, 2e3)]);
        } else if (r < 0.72) q.push([0, R(1500, 3500)]);
        else q.push([0, R(1500, 3500)]);
      } else {
        if (r < 0.45) {
          for (let i = 0, n = 2 + Math.floor(c.rnd() * 3); i < n; i++) q.push([24, R(220, 380)], [25, R(300, 450)], [1, R(250, 500)], [25, R(300, 450)]);
          q.push([1, R(500, 1500)]);
        } else if (r < 0.75) q.push([1, R(2e3, 4e3)]);
        else q.push([23, 160], [26, R(350, 600)], [22, 150], [21, 150], [27, R(400, 800)], [0, R(1200, 2500), "s"]);
      }
    }
    function setCowX(c, x) {
      c.cx = x;
      c.m.position.x = x;
      c.m.position.y = hillAt(x) + c.h * 0.5 - 0.02 * c.s;
      if (c.sh) {
        c.sh.position.x = x;
        c.sh.position.y = hillAt(x) + 0.03;
      }
    }
    window.alpsCows = cows;
    window.alpsCowsDebugBlink = (i, st) => {
      const c = cows[i];
      c.bhold = st == null ? null : st;
      if (st != null) setBlink(c, st);
    };
    scene.onBeforeRenderObservable.add(() => {
      const now = performance.now(), dt = Math.min(0.1, scene.getEngine().getDeltaTime() / 1e3), G = window.ClassicGame, bx = G && G.actor ? G.actor.position.x : 0;
      for (const c of cows) {
        blinkStep(c, now);
        if (Math.abs(c.cx - bx) < 34) cowWarp(c, now);
        if (c.vx) {
          c.m.unfreezeWorldMatrix();
          if (c.sh) c.sh.unfreezeWorldMatrix();
          setCowX(c, c.cx + c.vx * dt);
        }
        if (now < c.t) continue;
        if (!c.q.length) planCow(c);
        const [f, ms, fl] = c.q.shift();
        if (c.vx && fl !== "w") {
          c.vx = 0;
          c.m.freezeWorldMatrix();
          if (c.sh) c.sh.freezeWorldMatrix();
        }
        if (fl === "w") c.vx = 0.3 * c.s * c.dir;
        if (fl === "g") c.rest = 1;
        else if (fl === "s") c.rest = 0;
        setCowFrame(c, f);
        c.t = now + ms;
        if (fl === "m" && window.GameAudio && window.GameAudio.moo) window.GameAudio.moo(c.seed, Math.max(0, 1 - Math.abs(c.cx - bx) / 28));
      }
    });
    let tuftBase = null, tuftN = 0;
    function tuft(x, z, hh, ww, seed2) {
      if (!tuftBase) {
        const dt = new B.DynamicTexture("tuft-tex", { width: 256, height: 128 }, scene, true), g = dt.getContext();
        let r = 12345;
        const R = () => (r = r * 48271 % 2147483647) / 2147483647;
        for (let i = 0; i < 90; i++) {
          const bx = 10 + R() * 236, h = 60 + R() * 64 * (1 - Math.abs(bx - 128) / 200), lean = (R() - 0.5) * 50, w = 7 + R() * 7;
          const gr = g.createLinearGradient(0, 128, 0, 128 - h);
          const k = R();
          gr.addColorStop(0, `rgb(${60 + k * 25 | 0},${100 + k * 25 | 0},${34})`);
          gr.addColorStop(1, `rgb(${150 + k * 35 | 0},${185 + k * 25 | 0},${70 + k * 20 | 0})`);
          g.fillStyle = gr;
          g.beginPath();
          g.moveTo(bx - w, 128);
          g.quadraticCurveTo(bx - w * 0.3 + lean * 0.3, 128 - h * 0.55, bx + lean, 128 - h);
          g.quadraticCurveTo(bx + w * 0.3 + lean * 0.3, 128 - h * 0.55, bx + w, 128);
          g.closePath();
          g.fill();
        }
        dt.update();
        dt.hasAlpha = true;
        const m = new B.StandardMaterial("tuft", scene);
        m.diffuseTexture = dt;
        m.useAlphaFromDiffuseTexture = true;
        m.transparencyMode = B.Material.MATERIAL_ALPHATEST;
        m.alphaCutOff = 0.4;
        m.disableLighting = true;
        m.emissiveTexture = dt;
        m.emissiveColor = new B.Color3(1.15, 1.15, 1.15);
        m.specularColor = new B.Color3(0, 0, 0);
        m.backFaceCulling = false;
        m.fogEnabled = true;
        tuftBase = B.MeshBuilder.CreatePlane("tuft-base", { width: 1, height: 0.5 }, scene);
        tuftBase.material = m;
        tuftBase.isVisible = false;
        tuftBase.isPickable = false;
      }
      const t = tuftBase.createInstance("tuft-" + tuftN++);
      t.isPickable = false;
      const f = seed2 % 2 ? 1 : -1;
      t.scaling.set(ww * f, hh * 2, 1);
      t.position.set(x, (z > 8.5 ? ridgeH(x, z) : hillAt(x)) - 0.03 + hh * 0.5 + 0, z);
      t.freezeWorldMatrix();
      t.alwaysSelectAsActiveMesh = true;
    }
    function cowGrass(cx, s, seed2, dir, z) {
      const w = 1.8 * s, h = w * 418 / 640, zt = z - 0.3, d = dir;
      tuft(cx + d * 0.4 * w, zt, h * 0.55, w * 0.55, seed2);
      tuft(cx + d * 0.22 * w, zt, h * 0.42, w * 0.5, seed2 + 1);
      tuft(cx + d * -0.12 * w, zt, h * 0.4, w * 0.55, seed2 + 2);
      tuft(cx + d * -0.36 * w, zt, h * 0.38, w * 0.5, seed2 + 3);
    }
    function herdGrass(x0, x1, seed2) {
      let rs = seed2 * 7919 % 2147483647;
      const rnd2 = () => (rs = rs * 48271 % 2147483647) / 2147483647;
      for (let i = 0; i < 26; i++) tuft(x0 + rnd2() * (x1 - x0), 6.2 + rnd2() * 1.7, 0.25 + rnd2() * 0.3, 0.45 + rnd2() * 0.4, i + seed2);
    }
    const HERD = [
      [24, 0.8, 3, 0, 1, 5],
      [105.6, 0.82, 22, 0, -1, 4.85]
    ];
    const FAR_HERD = [[60.3, 12.6, 0.74, 31, -1, 2], [61.9, 10.4, 0.62, 57, 1, 3], [63, 12.9, 0.8, 73, 1, 1], [65.6, 10.1, 0.5, 91, -1, 0], [68.6, 11.6, 0.7, 113, -1, 3], [69.8, 10, 0.58, 151, 1, 2], [70.5, 13.4, 0.56, 131, 1, 1]];
    const COW_TINT = [[1, 1, 1], [0.9, 0.92, 0.96], [1.06, 1.04, 0.98], [0.97, 0.91, 0.94], [1.02, 1, 1.08], [0.88, 0.87, 0.89]];
    const COW_MODE = new URLSearchParams(location.search).get("cow") || "r8";
    if (COW_MODE === "r8" && window.CowR8) {
      const r8 = [];
      HERD.forEach(([x, sc, sd, rest, dir, z], i) => {
        r8.push(window.CowR8.create(scene, B, hillAt, { x, z: z - 0.5, s: sc * 1.22, seed: sd, dir, variant: i, ground: groundXZ, lift: x < 50 ? 0.12 : 0, tint: COW_TINT[i % COW_TINT.length].map((v) => v * 1.16) }));
        cowGrass(x, sc, sd * 3, dir, z);
      });
      FAR_HERD.forEach(([x, z, sc, sd, dir, variant], i) => {
        r8.push(window.CowR8.create(scene, B, hillAt, { x, z, s: sc * 1.22, seed: sd, dir, variant, ground: groundXZ, far: true, mute: true, tint: COW_TINT[(i + 2) % COW_TINT.length].map((v) => v * 1.12) }));
      });
      window.alpsCows = r8;
    } else
      HERD.forEach(([x, sc, sd, rest, dir, z], i) => {
        cowSprite(x, sc, sd, rest, dir, z);
        const cw = cows[cows.length - 1], tn = COW_TINT[i % COW_TINT.length], mt = cowMat.clone("cow-sprite-" + i);
        mt.emissiveColor = new B.Color3(1.7 * tn[0], 1.7 * tn[1], 1.7 * tn[2]);
        cw.m.material = mt;
        cowGrass(x, sc, sd * 3, dir, z);
      });
    herdGrass(6, 16, 1);
    herdGrass(46, 58, 2);
    herdGrass(82, 95, 3);
    const hgBuf = newBuf();
    let hgq = 4711;
    const hgr = () => (hgq = hgq * 16807 % 2147483647) / 2147483647;
    const fringe = (x0, z, Wd, n, H, dep) => {
      const bb = hgBuf, tw = Wd / n, gk = 0.86 + 0.24 * hgr(), tn = [[0.84, 1, 0.86], [0.92, 0.96, 1.08], [1.12, 1.03, 0.84], [0.8, 0.94, 0.8]][hgr() * 4 | 0], base = bb.pos.length / 3;
      const lo = [0.21 * gk * tn[0], 0.38 * gk * tn[1], 0.15 * gk * tn[2]], hi = [0.5 * gk * (1 - dep * 0.25) * tn[0], 0.64 * gk * (1 - dep * 0.2) * tn[1], 0.27 * gk * tn[2]];
      const pc = (k) => {
        bb.nor.push(0, 1, 0);
        bb.col.push(lo[0] + (hi[0] - lo[0]) * k, lo[1] + (hi[1] - lo[1]) * k, lo[2] + (hi[2] - lo[2]) * k, 1);
      };
      for (let i = 0; i <= n; i++) {
        const px = x0 + i * tw;
        bb.pos.push(px, groundXZ(px, z) - 0.03, z);
        pc(0);
      }
      for (let i = 0; i < n; i++) {
        const c = x0 + (i + 0.5) * tw, w = tw / 2, th = H * (0.6 + 0.5 * hgr()), lx = (hgr() - 0.5) * w * 1.4, gy = groundXZ(c, z) - 0.03;
        for (const [f, ww, k] of [[0.55, 0.86, 0.5], [0.85, 0.5, 0.85]]) for (const sd of [-1, 1]) {
          bb.pos.push(c + lx * f * f + sd * w * ww, gy + th * f, z + 0.3 * th * f);
          pc(k);
        }
        bb.pos.push(c + lx, gy + th, z + 0.3 * th);
        pc(1);
        const b0 = base + i, b1 = base + i + 1, T = base + n + 1 + i * 5;
        bb.idx.push(b0, b1, T + 1, b0, T + 1, T, T, T + 1, T + 3, T, T + 3, T + 2, T + 2, T + 3, T + 4);
      }
    };
    if (COW_MODE === "r8") for (const [x, sc, , , dir, z0] of HERD) {
      const z = z0 - 0.5, w = 1.75 * sc * 1.22, hx = x + dir * 0.36 * w;
      const bh = x < 50 ? 0.62 : 1;
      fringe(x - w * 0.6, z - 0.1, w * 1.2, 8, 0.36 * bh, 0);
      fringe(x - w * 0.66, z - 0.3, w * 1.3, 8, 0.38 * bh, 0);
      fringe(x - w * 0.55, z - 0.52, w * 1.15, 7, 0.34 * bh, 0);
      if (x < 50) {
        fringe(hx - 0.42, z - 0.06, 0.84, 5, 0.36, 0);
        fringe(hx - 0.5, z - 0.2, 0.95, 5, 0.38, 0);
        fringe(hx - 0.36, z - 0.4, 0.8, 4, 0.34, 0);
        fringe(hx - 0.55, z - 0.5, 0.5, 3, 0.46, 0);
        fringe(hx - 0.34, z - 0.6, 0.34, 3, 0.52, 0);
        fringe(hx - 0.12, z - 0.62, 0.3, 2, 0.46, 0);
      }
    }
    if (COW_MODE === "r8") for (const [x, z, sc, , dir, variant] of FAR_HERD) {
      const w = 1.75 * sc * 1.22, dep = (z - 8) / 18;
      const h = w * 162 / 256, hx = x + dir * 0.36 * w;
      fringe(x - w * 0.62 + (hgr() - 0.5) * 0.1, z - 0.08, w * 1.24, 7, 0.44 * h, dep);
      fringe(x - w * 0.56 + (hgr() - 0.5) * 0.2, z - 0.28, w * 1.12, 6, 0.46 * h, dep);
      fringe(x - w * 0.6, z - 0.5, w * 1.2, 6, 0.4 * h, dep);
      if (variant !== 1) {
        fringe(hx - 0.3 * w, z - 0.05, 0.6 * w, 4, 0.56 * h, dep);
        fringe(hx - 0.26 * w, z - 0.2, 0.52 * w, 4, 0.56 * h, dep);
      }
    }
    const SHEEP_MODE = new URLSearchParams(location.search).get("sheep") || "finish";
    if (window.SheepV4 && SHEEP_MODE !== "none") {
      const FLOCK = SHEEP_MODE === "flock" ? [
        [24.5, 0.82, 101, 1, 10.6],
        [28.9, 0.95, 102, -1, 9.7],
        [33.4, 0.78, 103, 1, 11.4],
        [112, 0.9, 104, -1, 10.2],
        [116.8, 0.8, 105, 1, 11.6],
        [121.5, 0.98, 106, -1, 9.8]
      ] : [[169.6, 1.12, 107, -1, 7.9]];
      if (SHEEP_MODE === "finish") {
        const sx = 169.6, sz = 7.9;
        fringe(sx - 0.72, sz - 0.08, 1.4, 7, 0.13, 0);
        fringe(sx - 0.8, sz - 0.27, 1.55, 7, 0.16, 0);
        fringe(sx - 0.66, sz - 0.5, 1.4, 6, 0.2, 0);
        fringe(sx - 0.9, sz - 0.75, 1.7, 7, 0.24, 0);
      }
      for (const [x, sc, sd, dr, z] of FLOCK) window.SheepV4.create(scene, B, { x, y: groundXZ(x, z) - (SHEEP_MODE === "finish" ? 0.03 : 0), lift: SHEEP_MODE === "finish" ? 0.1 : 0, z, s: sc, seed: sd, dir: dr, graze: SHEEP_MODE === "finish", slope: Math.atan((hillAt(x + 0.5) - hillAt(x - 0.5)) / 1) });
    }
    if (hgBuf.idx.length) {
      const hm = toMesh("herd-grass", hgBuf, false);
      hm.doNotSyncBoundingInfo = false;
      hm.refreshBoundingInfo();
    }
    window.alpsPines.trees = trees.concat(cowShadows);
    return { materials: mats };
  }
  window.createAlps = createAlps;
})();
