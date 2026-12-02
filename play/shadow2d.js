"use strict";
(() => {
  const SUN = [0.65, -1, -0.3];
  function create(scene, o = {}) {
    const B = window.BABYLON;
    const sun = o.sun || SUN, col = o.color || [0.08, 0.14, 0.05], A = o.alpha ?? 0.44, soft0 = o.soft ?? 0.07, lift = o.lift ?? 0.014, clampI = (v, a, b) => Math.max(a, Math.min(b, v));
    const gnd = o.groundAt || (() => 0);
    const parts = [];
    let mesh = null, pos = null, frozen = false, built = false, nv = 0, idx = [], colr = [];
    const api = { parts, get mesh() {
      return mesh;
    }, sun, enabled: true };
    api.addPart = (node, poly, opt = {}) => {
      if (typeof opt === "number") opt = { maxPts: opt };
      const q0 = (v) => v, maxPts = opt.maxPts || o.maxPts || 14, thick = opt.thick ?? o.thick ?? 0, zc = opt.zc || 0;
      const m0 = poly.length, cum = [0];
      for (let i = 0; i < m0; i++) {
        const a = poly[i], b = poly[(i + 1) % m0];
        cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1], (b[2] || 0) - (a[2] || 0)));
      }
      const tot = cum[m0] || 1, n = Math.min(maxPts, Math.max(3, m0)), p = [];
      for (let i = 0, k = 0; i < n; i++) {
        const d = tot * i / n;
        while (k < m0 - 1 && cum[k + 1] < d) k++;
        const a = poly[k], b = poly[(k + 1) % m0], f = (d - cum[k]) / (cum[k + 1] - cum[k] || 1);
        p.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a.length > 2 ? a[2] + ((b[2] ?? a[2]) - a[2]) * f : void 0]);
      }
      let mx = 0, my = 0;
      for (const q of p) {
        mx += q[0];
        my += q[1];
      }
      mx /= n;
      my /= n;
      const soft = opt.soft ?? soft0, loc = [];
      for (const q of p) loc.push([q[0], q[1], q[2] !== void 0 ? q[2] : zc]);
      let cen = null;
      if (opt.upright) {
        cen = [0, 0, 0];
        for (const q of loc) {
          cen[0] += q[0] / n;
          cen[1] += q[1] / n;
          cen[2] += q[2] / n;
        }
        for (const q of loc) {
          q[0] -= cen[0];
          q[2] -= cen[2];
          q[1] = 0;
        }
      }
      parts.push({ node, loc, cen, N: n, soft, alpha: opt.alpha ?? A, flat: !!opt.flat, thick: q0(thick), zc, base: 0, sh: new Float64Array(n) });
      built = false;
      return api;
    };
    const build = () => {
      nv = 0;
      idx = [];
      colr = [];
      const ri = [];
      for (const pt of parts) {
        pt.base = nv;
        const n = pt.N;
        colr.push(col[0], col[1], col[2], pt.alpha);
        for (let i = 0; i < n; i++) colr.push(col[0], col[1], col[2], pt.alpha);
        for (let i = 0; i < n; i++) colr.push(col[0], col[1], col[2], 0);
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          idx.push(pt.base, pt.base + 1 + i, pt.base + 1 + j);
        }
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n, c0 = pt.base + 1, r0 = pt.base + 1 + n;
          ri.push(c0 + i, r0 + i, r0 + j, c0 + i, r0 + j, c0 + j);
        }
        nv += 2 * n + 1;
        pt.qx = new Float64Array(n);
        pt.qz = new Float64Array(n);
        pt.qy = new Float64Array(n);
      }
      idx = idx.concat(ri);
      pos = new Float32Array(nv * 3);
      if (mesh) mesh.dispose();
      mesh = new B.Mesh(o.name || "shadow2d", scene);
      const vd = new B.VertexData();
      vd.positions = pos;
      vd.indices = idx;
      vd.colors = colr;
      vd.applyToMesh(mesh, true);
      const mat = o.material || scene._shadow2dMat || (scene._shadow2dMat = (() => {
        const m = new B.StandardMaterial("shadow2d-mat", scene);
        m.disableLighting = true;
        m.emissiveColor = B.Color3.White();
        m.diffuseColor = B.Color3.Black();
        m.specularColor = B.Color3.Black();
        m.backFaceCulling = false;
        m.useVertexAlpha = true;
        m.disableDepthWrite = true;
        m.zOffset = -2;
        if (o.stencil !== false && B.MaterialStencilState && scene.getEngine().isStencilEnable) {
          const s = m.stencil;
          s.enabled = true;
          s.func = B.Constants.NOTEQUAL;
          s.funcRef = 1;
          s.funcMask = 255;
          s.mask = 255;
          s.opStencilFail = B.Constants.KEEP;
          s.opDepthFail = B.Constants.KEEP;
          s.opStencilDepthPass = B.Constants.REPLACE;
        }
        return m;
      })());
      mesh.material = mat;
      mesh.hasVertexAlpha = true;
      mesh.isPickable = false;
      mesh.alphaIndex = 0;
      mesh.alwaysSelectAsActiveMesh = true;
      mesh.doNotSyncBoundingInfo = true;
      mesh.metadata = { decoration: true, noshadow: true };
      built = true;
    };
    api.update = () => {
      if (frozen || !api.enabled) return api;
      if (!built) build();
      for (const pt of parts) {
        const o3 = pt.base * 3, N = pt.N, nodeOn = pt.node.isEnabled();
        if (!nodeOn) {
          for (let i = 0; i < (2 * N + 1) * 3; i++) pos[o3 + i] = i % 3 === 1 ? -1e3 : 0;
          continue;
        }
        const dx = pt.flat ? 0 : sun[0], dy = pt.flat ? -1 : sun[1], dz = pt.flat ? 0 : sun[2];
        const m = pt.node.computeWorldMatrix(true).m, qx = pt.qx, qz = pt.qz, qy = pt.qy, sh = pt.sh;
        const proj = (pass) => {
          for (let i = 0; i < N; i++) {
            const x = pt.loc[i][0], y = pt.loc[i][1], z = pt.loc[i][2] + (pass ? sh[i] : 0);
            let wx, wy, wz;
            if (pt.cen) {
              const c = pt.cen, ex = Math.hypot(m[0], m[2]) || 1, ez = Math.hypot(m[8], m[10]) || 1, sx = Math.hypot(m[0], m[1], m[2]), sz = Math.hypot(m[8], m[9], m[10]);
              wx = c[0] * m[0] + c[1] * m[4] + c[2] * m[8] + m[12];
              wy = c[0] * m[1] + c[1] * m[5] + c[2] * m[9] + m[13];
              wz = c[0] * m[2] + c[1] * m[6] + c[2] * m[10] + m[14];
              wx += x * m[0] / ex * sx + z * m[8] / ez * sz;
              wz += x * m[2] / ex * sx + z * m[10] / ez * sz;
            } else {
              wx = x * m[0] + y * m[4] + z * m[8] + m[12];
              wy = x * m[1] + y * m[5] + z * m[9] + m[13];
              wz = x * m[2] + y * m[6] + z * m[10] + m[14];
            }
            let g = gnd(wx, wz), px = wx, pz = wz;
            for (let it = 0; it < 3; it++) {
              const t = Math.max(0, (wy - g) / -dy);
              px = wx + dx * t;
              pz = wz + dz * t;
              g = gnd(px, pz);
            }
            qx[i] = px;
            qz[i] = pz;
            qy[i] = g + lift;
          }
        };
        proj(0);
        if (pt.thick > 0 && !pt.flat) {
          let ar0 = 0;
          for (let i = 0; i < N; i++) {
            const j = (i + 1) % N;
            ar0 += qx[i] * qz[j] - qx[j] * qz[i];
          }
          const sg0 = ar0 < 0 ? -1 : 1, t0 = -m[9] / dy;
          let Dx = m[8] + dx * t0, Dz = m[10] + dz * t0;
          const Dl = Math.hypot(Dx, Dz) || 1;
          Dx /= Dl;
          Dz /= Dl;
          const w = 2;
          for (let i = 0; i < N; i++) {
            const a = (i + N - w) % N, b = (i + w) % N;
            let tx = qx[b] - qx[a], tz = qz[b] - qz[a];
            const l = Math.hypot(tx, tz) || 1;
            tx /= l;
            tz /= l;
            const c = tz * sg0 * Dx + -tx * sg0 * Dz;
            sh[i] = pt.thick * c / Math.sqrt(c * c + 0.45);
          }
          proj(1);
        }
        let cx = 0, cz = 0, cyy = 0;
        for (let i = 0; i < N; i++) {
          cx += qx[i];
          cz += qz[i];
          cyy += qy[i];
        }
        cx /= N;
        cz /= N;
        cyy /= N;
        let ar = 0;
        for (let i = 0; i < N; i++) {
          const j = (i + 1) % N;
          ar += qx[i] * qz[j] - qx[j] * qz[i];
        }
        const sg = ar < 0 ? -1 : 1, s = pt.soft;
        pos[o3] = cx;
        pos[o3 + 1] = cyy;
        pos[o3 + 2] = cz;
        for (let k = 0; k < N; k++) {
          const a = (k + N - 1) % N, b = (k + 1) % N;
          let tx = qx[b] - qx[a], tz = qz[b] - qz[a];
          const l = Math.hypot(tx, tz) || 1;
          tx /= l;
          tz /= l;
          const nx = tz * sg, nz = -tx * sg, rx = qx[k] - cx, rz = qz[k] - cz, rl = Math.hypot(rx, rz) || 1, cs = Math.max(0.35, 1 - 0.35 * s / rl);
          const c3 = o3 + (1 + k) * 3, r3 = o3 + (1 + N + k) * 3;
          pos[c3] = cx + rx * cs;
          pos[c3 + 1] = qy[k];
          pos[c3 + 2] = cz + rz * cs;
          pos[r3] = qx[k] + nx * s * 0.65;
          pos[r3 + 1] = qy[k];
          pos[r3 + 2] = qz[k] + nz * s * 0.65;
        }
      }
      mesh.updateVerticesData(B.VertexBuffer.PositionKind, pos);
      return api;
    };
    api.freeze = () => {
      api.update();
      frozen = true;
      if (mesh) mesh.freezeWorldMatrix();
      return api;
    };
    api.setEnabled = (on) => {
      api.enabled = on;
      if (mesh) mesh.setEnabled(on);
      return api;
    };
    api.dispose = () => {
      if (mesh) mesh.dispose();
      mesh = null;
      parts.length = 0;
    };
    return api;
  }
  window.Shadow2d = { create, SUN };
})();
