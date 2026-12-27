"use strict";
(function() {
  const MP = window.MPMult;
  if (!MP) return;
  MP.ustanovki.push(({ B, scene, P, est, snyat }) => {
    if (!est("listva")) return;
    const KD = ["position", "normal", "color"], SUB = [[0.34, 0, 0.68, 0.62], [0.06, 0.72, 0.6, 0.56], [0.16, -0.76, 0.58, 0.55]], GUST = [...SUB, [-0.3, 1.75, 0.66, 0.6], [-0.24, -1.85, 0.64, 0.58], [0.75, 0.25, 0.6, 0.56]];
    const h1 = (i) => {
      const v = Math.sin(i * 127.1 + 11.7) * 43758.5453;
      return v - Math.floor(v);
    };
    const chast = (m) => {
      m.releaseSubMeshes();
      new B.SubMesh(0, 0, m.getTotalVertices(), 0, m.getTotalIndices(), m);
    };
    let listev = 0, tri = 0;
    const bylo = [];
    for (const m of scene.meshes.slice()) {
      if (!m.material || m.material.name !== "alps-vc-veg" || !m.geometry || m.name.startsWith("far-")) continue;
      const p = m.getVerticesData("position"), n = m.getVerticesData("normal"), c = m.getVerticesData("color"), I = m.getIndices();
      if (!p || !n || !c || !I) continue;
      const L2 = P.listL * P.listL, list = [], ost = [];
      for (let t = 0; t < I.length; t += 3) {
        const a = I[t];
        if (t + 12 <= I.length && I[t + 1] === a + 1 && I[t + 2] === a + 2 && I[t + 3] === a && I[t + 4] === a + 2 && I[t + 5] === a + 3 && I[t + 6] === a && I[t + 7] === a + 3 && I[t + 8] === a + 4 && I[t + 9] === a && I[t + 10] === a + 4 && I[t + 11] === a + 5) {
          const i = a * 3, d2 = (p[i + 9] - p[i]) ** 2 + (p[i + 10] - p[i + 1]) ** 2 + (p[i + 11] - p[i + 2]) ** 2;
          if (d2 > L2 && Math.abs(n[i] - n[i + 9]) + Math.abs(n[i + 1] - n[i + 10]) < 1e-4) {
            list.push(a);
            t += 9;
            continue;
          }
        }
        ost.push(a, I[t + 1], I[t + 2]);
      }
      if (list.length < 20) continue;
      const VT = m.getBoundingInfo().boundingBox.centerWorld.z > 4.4 && list.length < 700 ? GUST : SUB, vt = VT.length;
      const kar = new Int32Array(p.length / 3).fill(-1);
      let nv = 0;
      for (const i of ost) if (kar[i] < 0) kar[i] = nv++;
      const V = nv + list.length * 6 * vt, Np = new Float32Array(V * 3), Nn = new Float32Array(V * 3), Nc = new Float32Array(V * 4), Ni = new Uint32Array(ost.length + list.length * 12 * vt);
      for (let i = 0; i < kar.length; i++) {
        const j = kar[i];
        if (j < 0) continue;
        for (let k = 0; k < 3; k++) {
          Np[j * 3 + k] = p[i * 3 + k];
          Nn[j * 3 + k] = n[i * 3 + k];
        }
        for (let k = 0; k < 4; k++) Nc[j * 4 + k] = c[i * 4 + k];
      }
      let q = 0, v = nv;
      for (const i of ost) Ni[q++] = kar[i];
      const D = [0, 0, 0], S = [0, 0, 0], U = [0, 0, 0], N = [0, 0, 0], d = [0, 0, 0], s = [0, 0, 0], o = [0, 0, 0];
      for (const a of list) {
        const i = a * 3, e = a * 4;
        listev++;
        for (let k = 0; k < 3; k++) {
          D[k] = p[i + 9 + k] - p[i + k];
          S[k] = (p[i + 12 + k] - p[i + 6 + k]) / 0.8;
          N[k] = n[i + k];
        }
        const L = Math.hypot(...D), W = Math.hypot(...S) || 1e-4;
        for (let k = 0; k < 3; k++) {
          D[k] /= L;
          S[k] /= W;
        }
        U[0] = S[1] * D[2] - S[2] * D[1];
        U[1] = S[2] * D[0] - S[0] * D[2];
        U[2] = S[0] * D[1] - S[1] * D[0];
        if (U[0] * N[0] + U[1] * N[1] + U[2] * N[2] < 0) {
          U[0] = -U[0];
          U[1] = -U[1];
          U[2] = -U[2];
        }
        VT.forEach(([u0, an, kl, kw], z) => {
          const r = h1(a * 3 + z), ang = an + (r - 0.5) * 0.5, cs = Math.cos(ang), sn = Math.sin(ang), l = L * kl * (0.9 + 0.2 * h1(a + z * 7.3)), w = W * kw, pod = (z ? 0.05 : 0.13) * L, svis = (r - 0.35) * 0.3, k0 = 0.93 + 0.14 * h1(a * 1.7 + z * 3.1), b = v;
          for (let k = 0; k < 3; k++) {
            d[k] = D[k] * cs + S[k] * sn;
            s[k] = S[k] * cs - D[k] * sn;
            o[k] = p[i + k] + D[k] * u0 * L + U[k] * pod;
          }
          const put = (uu, vv, tn) => {
            const gn = Math.abs(vv) * w * 0.35 - uu * uu * l * svis, x = vv * 1.1, y = (uu - 0.4) * 0.45;
            let nx = N[0] + s[0] * x + d[0] * y, ny = N[1] + s[1] * x + d[1] * y, nz = N[2] + s[2] * x + d[2] * y;
            const nl = Math.hypot(nx, ny, nz) || 1;
            for (let k = 0; k < 3; k++) {
              Np[v * 3 + k] = o[k] + d[k] * uu * l + s[k] * vv * w + U[k] * gn;
              Nc[v * 4 + k] = (c[e + k] * (1 - uu) + c[e + 12 + k] * uu) * k0 * tn;
            }
            Nn[v * 3] = nx / nl;
            Nn[v * 3 + 1] = ny / nl;
            Nn[v * 3 + 2] = nz / nl;
            Nc[v * 4 + 3] = c[e + 3];
            v++;
          };
          put(0, 0, 0.82);
          put(0.3, -0.46, 0.95);
          put(0.68, -0.38, 1.04);
          put(1, 0, 1.08);
          put(0.68, 0.38, 1.04);
          put(0.3, 0.46, 0.95);
          for (let f = 1; f < 5; f++) {
            Ni[q++] = b;
            Ni[q++] = b + f;
            Ni[q++] = b + f + 1;
          }
        });
      }
      tri += list.length * 4 * (vt - 1);
      const vd = new B.VertexData();
      vd.positions = Np;
      vd.normals = Nn;
      vd.colors = Nc;
      vd.indices = V < 65536 ? new Uint16Array(Ni) : Ni;
      const star = { positions: p, normals: n, colors: c, indices: I }, sg = m.geometry, fr = m.isWorldMatrixFrozen, g = new B.Geometry("mult-listva-" + m.name, scene, vd);
      g.applyToMesh(m);
      chast(m);
      sg.dispose();
      if (fr) m.freezeWorldMatrix();
      bylo.push([m, star]);
    }
    MP.stat.listva = { listev, tri, setok: bylo.length };
    snyat.push(() => {
      for (const [m, star] of bylo) {
        const vd = Object.assign(new B.VertexData(), star), g = m.geometry;
        new B.Geometry("listva-" + m.name, scene, vd).applyToMesh(m);
        chast(m);
        g.dispose();
      }
    });
  });
})();
