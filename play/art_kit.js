"use strict";
window.buildArtKit = function({ B, scene, groundHeight, breakables, checkpoints, finish }) {
  const V = B.Vector3, M = B.Matrix;
  let seed = 90417;
  const rnd = () => {
    seed = Math.imul(seed, 1664525) + 1013904223 >>> 0;
    return seed / 4294967296;
  };
  const lerp = (a, b, t) => a + (b - a) * t;
  const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const scl = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  const PAL = {
    wood: [0.62, 0.44, 0.27],
    woodDark: [0.4, 0.26, 0.16],
    woodLight: [0.8, 0.62, 0.4],
    bark: [0.33, 0.23, 0.15],
    stone: [0.6, 0.57, 0.52],
    stoneLight: [0.76, 0.72, 0.64],
    moss: [0.56, 0.55, 0.4],
    teal: [0.16, 0.58, 0.58],
    cream: [0.98, 0.94, 0.8]
  };
  function tex(name, w, h, draw, clamp) {
    const t = new B.DynamicTexture(name, { width: w, height: h }, scene, true);
    draw(t.getContext(), w, h);
    t.update();
    t.wrapU = t.wrapV = clamp ? B.Texture.CLAMP_ADDRESSMODE : B.Texture.WRAP_ADDRESSMODE;
    t.anisotropicFilteringLevel = 4;
    return t;
  }
  function drawWood(c, w, h, base = "#ead7b4") {
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) {
      c.fillStyle = `rgba(${rnd() < 0.5 ? "255,240,210" : "120,84,48"},0.09)`;
      c.fillRect(0, rnd() * h, w, 8 + rnd() * 26);
    }
    for (let i = 0; i < Math.round(h * 0.55); i++) {
      const y0 = rnd() * h, A = 1 + rnd() * 3, k = 1 + (rnd() * 3 | 0), ph = rnd() * 6.28;
      c.strokeStyle = `rgba(${90 + rnd() * 40 | 0},${60 + rnd() * 30 | 0},${30 + rnd() * 20 | 0},${0.12 + rnd() * 0.3})`;
      c.lineWidth = 0.5 + rnd() * 1.8;
      for (const dy of [-h, 0, h]) {
        c.beginPath();
        for (let x = 0; x <= w; x += 8) {
          const y = y0 + dy + A * Math.sin(6.283 * k * x / w + ph);
          x ? c.lineTo(x, y) : c.moveTo(x, y);
        }
        c.stroke();
      }
    }
    for (let i = 0; i < Math.max(1, h / 90 | 0); i++) {
      const x = rnd() * w, y = rnd() * h;
      for (let r = 3; r > 0; r--) {
        c.strokeStyle = `rgba(80,52,26,${0.16 + 0.06 * r})`;
        c.lineWidth = 1.4;
        c.beginPath();
        c.ellipse(x, y, 5 + r * 4, 2.4 + r * 1.7, 0, 0, 6.283);
        c.stroke();
      }
    }
  }
  function drawStone(c, w, h) {
    c.fillStyle = "#dedbcf";
    c.fillRect(0, 0, w, h);
    const blot = (x, y, r, col) => {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, col);
      g.addColorStop(1, col.replace(/[\d.]+\)$/, "0)"));
      c.fillStyle = g;
      c.fillRect(x - r, y - r, 2 * r, 2 * r);
    };
    for (let i = 0; i < 110; i++) {
      const x = rnd() * w, y = rnd() * h, r = 14 + rnd() * 46, col = rnd() < 0.5 ? "rgba(90,92,84,0.16)" : "rgba(255,252,236,0.20)";
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) blot(x + dx, y + dy, r, col);
    }
    for (let i = 0; i < 26; i++) {
      const x = rnd() * w, y = rnd() * h;
      blot(x, y, 4 + rnd() * 7, rnd() < 0.5 ? "rgba(196,170,80,0.30)" : "rgba(150,140,110,0.30)");
    }
  }
  function drawCloth(c, w, h) {
    c.fillStyle = "#f4f1e6";
    c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) {
      c.fillStyle = "rgba(60,50,30,0.06)";
      c.fillRect(0, y, w, 1);
    }
    for (let x = 0; x < w; x += 3) {
      c.fillStyle = "rgba(60,50,30,0.05)";
      c.fillRect(x, 0, 1, h);
    }
    for (let i = 0; i < 6; i++) {
      c.fillStyle = `rgba(${rnd() < 0.5 ? "0,0,0,0.05" : "255,255,255,0.12"})`;
      c.fillRect(rnd() * w, 0, 6 + rnd() * 16, h);
    }
  }
  const woodT = tex("kit-wood", 256, 256, (c, w, h) => drawWood(c, w, h));
  const stoneT = tex("kit-stone", 256, 256, drawStone);
  const clothT = tex("kit-cloth", 128, 128, drawCloth);
  const mat = (name, t, spec = 0.04) => {
    const m = new B.StandardMaterial(name, scene);
    m.diffuseTexture = t;
    m.specularColor = new B.Color3(spec, spec, spec);
    m.diffuseColor = new B.Color3(1, 1, 1);
    return m;
  };
  const woodM = mat("kit-wood-m", woodT), stoneM = mat("kit-stone-m", stoneT, 0.06), clothM = mat("kit-cloth-m", clothT, 0.02);
  if (window.MPSurface) {
    window.MPSurface.attach(B, woodM, { id: 0.8, scale: [1.6, 1.2, 3, 2], bump: [1, 0.8, 1, 1], color: [0.3, 0.22, 0.3, 0.3] });
    window.MPSurface.attach(B, stoneM, { id: 0.9, scale: [2, 1.2, 3, 2], bump: [1.2, 0.8, 1, 1], color: [0.35, 0.3, 0.3, 0.3] });
  }
  const shedT = tex("kit-wood-old", 512, 512, (c, w, h) => {
    let q = 424243;
    const R2 = () => (q = q * 16807 % 2147483647) / 2147483647;
    const wrap = (f) => {
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) f(dx, dy);
    };
    c.fillStyle = "#e2d8c6";
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) {
      const y = R2() * h, hh = 10 + R2() * 44, a = 0.05 + R2() * 0.08, dark = R2() < 0.55;
      wrap((dx, dy) => {
        c.fillStyle = `rgba(${dark ? "92,72,50" : "255,250,236"},${a})`;
        c.fillRect(0, y + dy, w, hh);
      });
    }
    for (let i = 0; i < 34; i++) {
      const x = R2() * w, y = R2() * h, rx = 30 + R2() * 110, ry = 6 + R2() * 22, dark = R2() < 0.6;
      wrap((dx, dy) => {
        const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rx);
        g.addColorStop(0, `rgba(${dark ? "70,58,44,0.14" : "250,246,232,0.16"})`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        c.save();
        c.translate(x + dx, y + dy);
        c.scale(1, ry / rx);
        c.translate(-(x + dx), -(y + dy));
        c.fillStyle = g;
        c.fillRect(x + dx - rx, y + dy - rx, 2 * rx, 2 * rx);
        c.restore();
      });
    }
    const knots = [];
    for (let i = 0; i < 5; i++) knots.push([R2() * w, R2() * h, 7 + R2() * 9]);
    const bendAt = (x, y) => {
      let d = 0;
      for (const [kx, ky, kr] of knots) for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
        const ex = (x - kx - dx) / (kr * 5), ey = (y - ky - dy) / (kr * 2.2), e2 = ex * ex + ey * ey;
        if (e2 < 1) d += (y - ky - dy >= 0 ? 1 : -1) * kr * 0.9 * (1 - e2) * (1 - e2);
      }
      return d;
    };
    for (let i = 0; i < Math.round(h * 1.15); i++) {
      const y0 = R2() * h, A = 0.6 + R2() * 2.4, k = 1 + (R2() * 3 | 0), ph = R2() * 6.28, dk = R2() < 0.8;
      c.strokeStyle = dk ? `rgba(${70 + R2() * 40 | 0},${54 + R2() * 28 | 0},${38 + R2() * 20 | 0},${0.1 + R2() * 0.26})` : `rgba(255,248,230,${0.1 + R2() * 0.14})`;
      c.lineWidth = 0.4 + R2() * 1.4;
      for (const dy of [-h, 0, h]) {
        c.beginPath();
        for (let x = 0; x <= w; x += 6) {
          const y = y0 + dy + A * Math.sin(6.283 * k * x / w + ph) + bendAt(x, y0 + dy);
          x ? c.lineTo(x, y) : c.moveTo(x, y);
        }
        c.stroke();
      }
    }
    for (const [kx, ky, kr] of knots) wrap((dx, dy) => {
      const x = kx + dx, y = ky + dy;
      c.fillStyle = "rgba(58,38,22,0.75)";
      c.beginPath();
      c.ellipse(x, y, kr * 0.55, kr * 0.38, 0, 0, 6.283);
      c.fill();
      for (let r = 1; r <= 3; r++) {
        c.strokeStyle = `rgba(78,52,30,${0.32 - r * 0.07})`;
        c.lineWidth = 1.3;
        c.beginPath();
        c.ellipse(x, y, kr * (0.55 + r * 0.42), kr * (0.38 + r * 0.24), 0, 0, 6.283);
        c.stroke();
      }
      c.strokeStyle = "rgba(40,28,18,0.55)";
      c.lineWidth = 1.1;
      c.beginPath();
      c.moveTo(x + kr * 0.5, y);
      c.quadraticCurveTo(x + kr * 3, y + 1.5, x + kr * 5.5, y + 0.5);
      c.stroke();
    });
    for (let i = 0; i < 26; i++) {
      const x = R2() * w, y = R2() * h, L = 30 + R2() * 120, cw2 = 0.6 + R2() * 1.1;
      wrap((dx, dy) => {
        c.strokeStyle = `rgba(36,26,16,${0.35 + R2() * 0.3})`;
        c.lineWidth = cw2;
        c.beginPath();
        c.moveTo(x + dx, y + dy);
        c.bezierCurveTo(x + dx + L * 0.33, y + dy + (R2() - 0.5) * 3, x + dx + L * 0.66, y + dy + (R2() - 0.5) * 3, x + dx + L, y + dy + (R2() - 0.5) * 2);
        c.stroke();
        c.strokeStyle = "rgba(255,248,232,0.18)";
        c.lineWidth = 0.6;
        c.beginPath();
        c.moveTo(x + dx + 4, y + dy + cw2 + 0.6);
        c.lineTo(x + dx + L * 0.8, y + dy + cw2 + 0.8);
        c.stroke();
      });
    }
    for (let i = 0; i < 7; i++) {
      const x = 20 + R2() * (w - 40), y = 20 + R2() * (h - 40);
      const g = c.createRadialGradient(x, y + 2, 0, x, y + 2, 9);
      g.addColorStop(0, "rgba(120,62,28,0.35)");
      g.addColorStop(1, "rgba(120,62,28,0)");
      c.fillStyle = g;
      c.fillRect(x - 9, y - 7, 18, 20);
      c.fillStyle = "rgba(48,40,36,0.85)";
      c.beginPath();
      c.arc(x, y, 2.4, 0, 6.283);
      c.fill();
      c.fillStyle = "rgba(200,190,170,0.4)";
      c.beginPath();
      c.arc(x - 0.7, y - 0.7, 0.9, 0, 6.283);
      c.fill();
    }
  });
  const shedM = mat("kit-shed-wood-m", shedT);
  if (window.MPSurface) window.MPSurface.attach(B, shedM, { id: 0.8, scale: [1.6, 1.2, 3, 2], bump: [1.15, 0.8, 1, 1], color: [0.34, 0.22, 0.3, 0.3] });
  const plasterM = new B.StandardMaterial("kit-plaster-m", scene);
  plasterM.diffuseColor = new B.Color3(1, 1, 1);
  plasterM.specularColor = new B.Color3(0.03, 0.03, 0.03);
  clothM.backFaceCulling = false;
  clothM.twoSidedLighting = true;
  const flameM = new B.StandardMaterial("kit-lantern-glow", scene);
  flameM.disableLighting = true;
  flameM.diffuseColor = B.Color3.Black();
  flameM.specularColor = B.Color3.Black();
  const mb = () => ({ p: [], n: [], c: [], u: [], i: [] });
  const probe = [];
  B.VertexData.ComputeNormals([0, 0, 0, 1, 0, 0, 0, 1, 0], [0, 1, 2], probe);
  const CONV = probe[2] > 0 ? 1 : -1;
  function tri(b, a, c, d) {
    const P = (k) => [b.p[k * 3], b.p[k * 3 + 1], b.p[k * 3 + 2]];
    const A = P(a), Bp = P(c), C = P(d);
    const u = [Bp[0] - A[0], Bp[1] - A[1], Bp[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    const g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const nn = [0, 1, 2].map((j) => b.n[a * 3 + j] + b.n[c * 3 + j] + b.n[d * 3 + j]);
    const dot = (g[0] * nn[0] + g[1] * nn[1] + g[2] * nn[2]) * CONV;
    if (dot >= 0) b.i.push(a, c, d);
    else b.i.push(a, d, c);
  }
  const tfm = (pos, rx = 0, ry = 0, rz = 0) => M.RotationYawPitchRoll(ry, rx, rz).multiply(M.Translation(pos[0], pos[1], pos[2]));
  function push(b, tf, p, n, col, uv) {
    const q = V.TransformCoordinates(new V(p[0], p[1], p[2]), tf), m = V.TransformNormal(new V(n[0], n[1], n[2]), tf).normalize();
    b.p.push(q.x, q.y, q.z);
    b.n.push(m.x, m.y, m.z);
    b.c.push(col[0], col[1], col[2], 1);
    b.u.push(uv[0], uv[1]);
    return b.p.length / 3 - 1;
  }
  const jig = (col, a = 0.1) => scl(col, 1 - a / 2 + rnd() * a);
  const jigR = (col, R2, a = 0.3) => scl(col, 1 - a / 2 + R2() * a);
  function roundedBox(b, tf, size, r, o = {}) {
    const half = size.map((s) => s / 2);
    r = Math.min(r, Math.min(...half) * 0.9);
    const lines = half.map((h) => {
      const c = h - r;
      return o.lite ? [-h, -c, c, h] : [-h, -(c + r * 0.5), -c, c, c + r * 0.5, h];
    });
    const g = o.grain ?? 0, k = o.uvK ?? 1.6, off = [rnd(), rnd()], base = o.color || PAL.wood;
    for (let f = 0; f < 3; f++) for (const s of [-1, 1]) {
      const a = (f + 1) % 3, bb = (f + 2) % 3, ids = [];
      for (const pa of lines[a]) for (const pb of lines[bb]) {
        const P = [];
        P[f] = s * half[f];
        P[a] = pa;
        P[bb] = pb;
        const K = P.map((v, j) => Math.max(-(half[j] - r), Math.min(half[j] - r, v)));
        let d = P.map((v, j) => v - K[j]);
        const len = Math.hypot(...d);
        let n = len > 1e-9 ? d.map((v) => v / len) : [0, 0, 0].map((_, j) => j === f ? s : 0);
        const pos = K.map((v, j) => v + n[j] * r);
        let uv;
        if (f === g) uv = [0.5 + pos[a] * k * 0.5, 0.5 + pos[bb] * k * 0.5];
        else {
          const t3 = 3 - f - g;
          uv = [pos[g] * k + off[0], pos[t3] * k + off[1]];
        }
        const shade = 0.88 + 0.12 * (pos[1] / (half[1] + 1e-6) * 0.5 + 0.5) * (f === 1 || o.vgrad ? 1 : 0.6);
        const col = o.colorFn ? o.colorFn(pos, n) : scl(base, shade * (0.94 + rnd() * 0.12));
        ids.push(push(b, tf, pos, n, col, uv));
      }
      const L = lines[bb].length;
      for (let i = 0; i < lines[a].length - 1; i++) for (let j = 0; j < L - 1; j++) {
        const q0 = ids[i * L + j], q1 = ids[i * L + j + 1], q2 = ids[(i + 1) * L + j], q3 = ids[(i + 1) * L + j + 1];
        tri(b, q0, q1, q2);
        tri(b, q1, q3, q2);
      }
    }
  }
  function lathe(b, tf, prof, seg, o = {}) {
    const rows = [], rmax = Math.max(...prof.map((p) => p.r)), k = o.uvK ?? 1.6, off = rnd(), ph = rnd() * 6.28;
    prof.forEach((pf, i) => {
      const p0 = prof[Math.max(0, i - 1)], p1 = prof[Math.min(prof.length - 1, i + 1)];
      const dz = p1.z - p0.z, dr = p1.r - p0.r, row = [];
      for (let s = 0; s <= seg; s++) {
        const t = s / seg * 6.2832, cs = Math.cos(t), sn = Math.sin(t);
        const wob = 1 + (o.wob ?? 0.03) * Math.sin(3 * t + pf.z * 5 + ph);
        let nx = cs * dz, ny = sn * dz, nz = -dr;
        const nl = Math.hypot(nx, ny, nz) || 1;
        const uv = pf.cap ? [0.5 + cs * pf.r * k * 0.5, 0.5 + sn * pf.r * k * 0.5] : [pf.z * k + off, s / seg * 6.2832 * rmax * k];
        row.push(push(b, tf, [cs * pf.r * wob, sn * pf.r * wob, pf.z], [nx / nl, ny / nl, nz / nl], pf.c, uv));
      }
      rows.push(row);
    });
    for (let i = 0; i < rows.length - 1; i++) for (let s = 0; s < seg; s++) {
      const q0 = rows[i][s], q1 = rows[i][s + 1], q2 = rows[i + 1][s], q3 = rows[i + 1][s + 1];
      tri(b, q0, q1, q2);
      tri(b, q1, q3, q2);
    }
  }
  function smoothNormals(P, idx) {
    const key = (i) => `${Math.round(P[i * 3] * 1e4)},${Math.round(P[i * 3 + 1] * 1e4)},${Math.round(P[i * 3 + 2] * 1e4)}`, acc = /* @__PURE__ */ new Map();
    for (let t = 0; t < idx.length; t += 3) {
      const [a, c, d] = [idx[t], idx[t + 1], idx[t + 2]];
      const u = [0, 1, 2].map((j) => P[c * 3 + j] - P[a * 3 + j]), v = [0, 1, 2].map((j) => P[d * 3 + j] - P[a * 3 + j]);
      const g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      for (const i of [a, c, d]) {
        const kk = key(i), e = acc.get(kk) || [0, 0, 0];
        acc.set(kk, [e[0] + g[0], e[1] + g[1], e[2] + g[2]]);
      }
    }
    const N = [];
    for (let i = 0; i < P.length / 3; i++) {
      const e = acc.get(key(i)), l = Math.hypot(...e) || 1;
      N.push(e[0] / l, e[1] / l, e[2] / l);
    }
    return N;
  }
  const icoC = {};
  function icoData(sub) {
    if (icoC[sub]) return icoC[sub];
    const m = B.MeshBuilder.CreateIcoSphere("kit-ico", { radius: 1, subdivisions: sub, flat: false }, scene);
    const d = { p: Array.from(m.getVerticesData(B.VertexBuffer.PositionKind)), i: Array.from(m.getIndices()) };
    m.dispose();
    return icoC[sub] = d;
  }
  function stone(b, tf, rx, ry, rz, o = {}) {
    const ico = icoData(o.sub ?? 3);
    const ph = rnd() * 20, P = [], mossy = o.moss ?? 0.5;
    for (let i = 0; i < ico.p.length; i += 3) {
      let [x, y, z] = [ico.p[i], ico.p[i + 1], ico.p[i + 2]];
      const nz = Math.sin(x * 1.9 + ph) * Math.cos(y * 2.3 + ph * 1.3) + Math.sin(z * 2.1 + ph * 0.7) * Math.cos(x * 1.4 - ph) + 0.4 * Math.sin((x + y + z) * 4.1 + ph);
      const f = 1 + 0.085 * nz;
      x *= f;
      y *= f;
      z *= f;
      if (y < -0.5) y = -0.5 + (y + 0.5) * 0.25;
      P.push(x * rx, y * ry, z * rz);
    }
    const N = smoothNormals(P, ico.i), ids = [];
    for (let i = 0; i < P.length / 3; i++) {
      const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
      let n = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]];
      if (n[0] * p[0] + n[1] * p[1] + n[2] * p[2] < 0) n = n.map((v) => -v);
      const t = 0.5 + 0.5 * Math.sin(p[0] * 7 + p[2] * 5 + ph);
      let col = mixc(o.base || PAL.stone, o.light || PAL.stoneLight, t * 0.7);
      col = mixc(col, PAL.moss, Math.max(0, Math.min(0.65, (n[1] - 0.45) * 1.6)) * mossy);
      if (p[1] < -0.2 * ry) col = scl(col, 0.82);
      const ax = Math.abs(n[0]) > Math.abs(n[2]) ? 0 : 2, uv = [p[ax === 0 ? 2 : 0] * 1.4 + ph, p[1] * 1.4];
      ids.push(push(b, tf, p, n, col, uv));
    }
    for (let t = 0; t < ico.i.length; t += 3) tri(b, ids[ico.i[t]], ids[ico.i[t + 1]], ids[ico.i[t + 2]]);
  }
  function toMesh(name, b, material, pos, parent) {
    const m = new B.Mesh(name, scene), vd = new B.VertexData();
    vd.positions = b.p;
    vd.indices = b.i;
    vd.normals = b.n;
    vd.colors = b.c;
    vd.uvs = b.u;
    vd.applyToMesh(m);
    m.material = material;
    m.isPickable = false;
    m.checkCollisions = false;
    m.metadata = { decoration: true, kit: true };
    if (pos) m.position.set(pos[0], pos[1], pos[2]);
    if (parent) m.parent = parent;
    m.computeWorldMatrix(true);
    m.refreshBoundingInfo();
    return m;
  }
  const hide = (m) => {
    m.isVisible = false;
  };
  const kitMeshes = [];
  const reg = (m) => {
    kitMeshes.push(m);
    return m;
  };
  function pole(b, pos, h, r, o = {}) {
    const c = o.color || PAL.woodDark, p = [];
    const steps = 6;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      p.push({ z: t * h, r: r * (1 - 0.18 * t), c: scl(c, 0.9 + 0.12 * t) });
    }
    p.unshift({ z: 0, r: r * 0.7, c });
    p.push({ z: h + 0, r: r * 0.7, c });
    lathe(b, tfm(pos, -Math.PI / 2, 0, 0).multiply(M.Identity()), p, 12, { wob: 0.02, uvK: 1.4 });
  }
  const plantM = new B.StandardMaterial("kit-plant-m", scene);
  plantM.diffuseColor = new B.Color3(1, 1, 1);
  plantM.specularColor = B.Color3.Black();
  plantM.backFaceCulling = false;
  plantM.twoSidedLighting = true;
  if (window.MPSurface) window.MPSurface.attach(B, plantM, { id: 0.7, far: 12, scale: [2, 1, 9, 2], bump: [1, 1, 0.5, 1], color: [0.3, 0.3, 0.28, 0.3] });
  function blade(b, tf, len, wid, tilt, curl, c0, c1, o = {}) {
    const n = o.n ?? 7, jag = o.jag ?? 0, ph = o.ph ?? 0, rows = [];
    let x = 0, y = 0, a = tilt;
    for (let i = 0; i <= n; i++) {
      const t = i / n, w = wid * Math.pow(Math.max(0, 1 - Math.pow(t, 2.2)), 0.55) * (1 + jag * Math.sin(t * 22 + ph));
      const nx = -Math.cos(a), ny = Math.sin(a), col = mixc(c0, c1, t), row = [];
      for (const [zz, lift, k] of [[-1, 0, 1.08], [0, -0.28, 0.86], [1, 0, 1.08]])
        row.push(push(b, tf, [x + nx * lift * w, y + ny * lift * w, zz * w], [nx, ny, zz * 0.35], scl(col, k), [t, zz * 0.5 + 0.5]));
      rows.push(row);
      a += curl / n;
      x += Math.sin(a) * len / n;
      y += Math.cos(a) * len / n;
    }
    for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) {
      const q0 = rows[i][k], q1 = rows[i][k + 1], q2 = rows[i + 1][k], q3 = rows[i + 1][k + 1];
      tri(b, q0, q1, q2);
      tri(b, q1, q3, q2);
    }
  }
  function carvedPole(b, pos, h, r, bandA, bandB, nb = 5, ringC = PAL.woodLight) {
    const p = [{ z: 0, r: r * 0.7, c: bandA }, { z: 5e-3, r: r * 1.35, c: bandA }, { z: 0.07 * h, r: r * 1.3, c: ringC }, { z: 0.085 * h, r: r * 1, c: bandA }];
    for (let k = 0; k < nb; k++) {
      const t0 = 0.1 + k * 0.78 / nb, t1 = t0 + 0.78 / nb * 0.94, c = k % 2 ? bandB : bandA, rt = (t) => r * (1 - 0.14 * t);
      p.push({ z: t0 * h, r: rt(t0), c }, { z: t1 * h, r: rt(t1), c });
      if (k < nb - 1) p.push({ z: (t1 + 4e-3) * h, r: rt(t1) * 1.18, c: ringC }, { z: (t1 + 0.02) * h, r: rt(t1) * 1.14, c: ringC });
    }
    p.push({ z: 0.9 * h, r: r * 0.86, c: bandA }, { z: 0.93 * h, r: r * 1.22, c: ringC }, { z: 0.975 * h, r: r * 1.15, c: ringC }, { z: h, r: r * 0.7, c: ringC });
    lathe(b, tfm(pos, -Math.PI / 2, 0, 0), p, 12, { wob: 0.015, uvK: 1.4 });
  }
  const haloSrc = (() => {
    const t = tex("kit-halo-t", 128, 128, (c, w, h) => {
      const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, "rgba(255,226,150,1)");
      g.addColorStop(0.28, "rgba(255,190,90,0.55)");
      g.addColorStop(1, "rgba(255,150,40,0)");
      c.fillStyle = "#000";
      c.fillRect(0, 0, w, h);
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    }, true);
    const m = new B.StandardMaterial("kit-halo-m", scene);
    m.diffuseColor = B.Color3.Black();
    m.specularColor = B.Color3.Black();
    m.emissiveTexture = t;
    m.disableLighting = true;
    m.backFaceCulling = false;
    m.alphaMode = B.Engine.ALPHA_ADD;
    m.needAlphaBlending = () => true;
    m.disableDepthWrite = true;
    m.fogEnabled = false;
    const s = B.MeshBuilder.CreatePlane("kit-halo-src", { size: 1 }, scene);
    s.material = m;
    s.isVisible = false;
    s.alwaysSelectAsActiveMesh = true;
    s.isPickable = false;
    s.metadata = { decoration: true, kit: true, noshadow: true };
    return s;
  })();
  const halos = [];
  function addHalo(name, wx, wy, wz, size, cp) {
    const h = haloSrc.createInstance(name);
    h.position.set(wx, wy, wz);
    h.billboardMode = B.Mesh.BILLBOARDMODE_ALL;
    h.scaling.setAll(size);
    h.isPickable = false;
    h.alwaysSelectAsActiveMesh = true;
    h.metadata = { decoration: true, kit: true, noshadow: true };
    halos.push({ mesh: h, size, cp, x: wx });
    return h;
  }
  const flags = [];
  function makeFlag(name, org, W, L, mat2, o = {}) {
    const nx = o.nx ?? 6, ny = o.ny ?? 12, pos = [], uv = [], idx = [], base = [], tail = o.tail ?? 0;
    for (let j = 0; j <= ny; j++) for (let k = 0; k <= nx; k++) {
      const u = k / nx, v = j / ny, e = (1 - Math.abs(u - 0.5) * 2) * tail;
      const px = (o.off?.[0] ?? 0) + u * W, py = (o.off?.[1] ?? 0) - (L - e) * v;
      base.push(px, py, 0);
      pos.push(px, py, 0);
      uv.push(u, 1 - v);
    }
    for (let j = 0; j < ny; j++) for (let k = 0; k < nx; k++) {
      const a = j * (nx + 1) + k, c = a + nx + 1;
      idx.push(a, a + 1, c, a + 1, c + 1, c);
    }
    const m = new B.Mesh(name, scene), vd = new B.VertexData();
    vd.positions = pos;
    vd.indices = idx;
    vd.uvs = uv;
    vd.normals = pos.map((_, i) => i % 3 === 2 ? -1 : 0);
    vd.applyToMesh(m, true);
    m.material = mat2;
    m.position.set(org[0], org[1], org[2]);
    m.isPickable = false;
    m.alwaysSelectAsActiveMesh = true;
    m.metadata = { decoration: true, kit: true };
    const f = { mesh: m, base, pos, nx, ny, W, L, ph: o.ph ?? 0, amp: o.amp ?? 0.07, x: org[0], hoist: o.hoist ? 1 : 0 };
    flags.push(f);
    return f;
  }
  function waveFlag(f, t) {
    const { base, pos, nx, ny } = f;
    const wv = window.Wind ? window.Wind.at(f.x, t) : 0.3, wk = 0.65 + 1.5 * wv, lean = wv * wv * 0.5 * f.L, W = f.W, hi = f.hoist;
    for (let j = 0; j <= ny; j++) {
      const v = j / ny, gv = v * v * 0.6 + v * 0.4;
      for (let k = 0; k <= nx; k++) {
        const i = (j * (nx + 1) + k) * 3, u = k / nx, a = hi ? 1 - u : u, aw = a * a * (3 - 2 * a) * 0.35 + a * 0.65;
        const ph = t * 3.1 + f.ph + v * 4.2 + u * 2.3;
        let dx = Math.sin(ph * 0.8 + 1) * 0.03 * gv * W * wk * aw + lean * gv * aw;
        if (hi && dx > 0) dx = Math.min(dx, a * W * 0.55);
        else if (!hi && dx < 0) dx = Math.max(dx, -a * W * 0.55);
        pos[i] = base[i] + dx;
        pos[i + 2] = Math.sin(ph) * f.amp * gv * aw * 1.25 * wk + Math.sin(ph * 2.1) * f.amp * 0.25 * gv * aw * wk;
      }
    }
    (window.MPFastUpdate || ((m, k, d) => m.updateVerticesData(k, d)))(f.mesh, B.VertexBuffer.PositionKind, pos);
  }
  function garland(b, A, Bp, sag, n, cols, fh = 0.15) {
    const at = (t) => [A[0] + (Bp[0] - A[0]) * t, A[1] + (Bp[1] - A[1]) * t - sag * 4 * t * (1 - t), A[2] + (Bp[2] - A[2]) * t];
    const rope = [0.3, 0.22, 0.14], N = n * 3, id = [];
    for (let i = 0; i <= N; i++) {
      const p = at(i / N);
      id.push([push(b, M.Identity(), [p[0], p[1] + 7e-3, p[2]], [0, 0, -1], rope, [0, 0]), push(b, M.Identity(), [p[0], p[1] - 7e-3, p[2]], [0, 0, -1], rope, [0, 0])]);
    }
    for (let i = 0; i < N; i++) {
      tri(b, id[i][0], id[i + 1][0], id[i][1]);
      tri(b, id[i + 1][0], id[i + 1][1], id[i][1]);
    }
    for (let k = 0; k < n; k++) {
      const t0 = (k + 0.1) / n, t1 = (k + 0.9) / n, tm = (t0 + t1) / 2, p0 = at(t0), p1 = at(t1), pm = at(tm), c = cols[k % cols.length];
      const a = push(b, M.Identity(), [p0[0], p0[1] - 7e-3, p0[2]], [0, 0, -1], c, [0, 1]), d = push(b, M.Identity(), [p1[0], p1[1] - 7e-3, p1[2]], [0, 0, -1], c, [1, 1]), e = push(b, M.Identity(), [pm[0], pm[1] - fh, pm[2]], [0, 0, -1], scl(c, 0.9), [0.5, 0]);
      tri(b, a, d, e);
    }
  }
  function flowerTuft(b, x, z, s = 1) {
    const cols = [[0.92, 0.26, 0.2], [0.98, 0.8, 0.26], [0.97, 0.96, 0.9], [0.72, 0.38, 0.82]];
    for (let i = 0; i < 6; i++) blade(b, tfm([x + (rnd() - 0.5) * 0.14, 0, z + (rnd() - 0.5) * 0.1], 0, rnd() * 6.28, 0), (0.1 + rnd() * 0.08) * s, 0.012, 0.12 + rnd() * 0.5, 0.25, [0.3, 0.46, 0.22], [0.5, 0.66, 0.34], { n: 3 });
    for (let i = 0; i < 4; i++) {
      const fx = x + (rnd() - 0.5) * 0.18, fz = z + (rnd() - 0.5) * 0.12, fh = (0.13 + rnd() * 0.1) * s;
      blade(b, tfm([fx, 0, fz]), fh, 6e-3, 0, 0, [0.3, 0.46, 0.22], [0.38, 0.54, 0.26], { n: 2 });
      petals(b, fx, fh + 0.012, fz, 0.05 * s, cols[i % 4], i);
    }
  }
  const ROPE = [0.8, 0.68, 0.44], ROPE_D = [0.56, 0.44, 0.26];
  const wallLogs = {};
  function mulberry(a) {
    return () => {
      a = a + 1831565813 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  ;
  const sstep = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const dAng = (a, c) => {
    let d = Math.abs(a - c) % 6.2832;
    return d > 3.1416 ? 6.2832 - d : d;
  };
  const LOG_VARS = {
    A: {
      bark: [0.9, 0.88, 0.82],
      rim: [1.15, 1.12, 1.02],
      cap0: [1.2, 1, 0.68],
      cap1: [1.65, 1.5, 1.18],
      heart: [0.8, 0.55, 0.3],
      rf: 30,
      fur: 0.9,
      groove: 0.4,
      rope: [0.6, 0.3, 0.17],
      ropeD: [0.4, 0.19, 0.11],
      moss: (m) => m * 0.35,
      splint: [1.1, 1.16, 1.25],
      chip: [1.9, 2.3, 2.9],
      body: (c, q) => {
        let o = scl(c, 0.9 + 0.14 * q.n2);
        if (q.n < 0.2 && q.si % 3 !== 1) o = mixc(o, [0.16, 0.14, 0.12], 0.8);
        for (const k of q.kn) {
          const d = Math.hypot((q.z - k[0]) / 0.13, dAng(q.t, k[1]) / 0.5);
          if (d < 1) o = mixc(o, [0.13, 0.11, 0.1], 0.9 * (1 - d * d));
        }
        return o;
      }
    },
    B: {
      bark: [0.66, 0.36, 0.17],
      rim: [0.7, 0.34, 0.15],
      cap0: [1.15, 0.62, 0.24],
      cap1: [1.6, 1.12, 0.52],
      heart: [0.6, 0.24, 0.1],
      rf: 26,
      fur: 0.42,
      groove: 1.5,
      crack: 0.8,
      rope: [0.9, 0.8, 0.54],
      ropeD: [0.62, 0.52, 0.3],
      moss: (m) => m * 0.3,
      splint: [1.08, 0.98, 0.82],
      chip: [1.75, 1.3, 0.95],
      body: (c, q) => {
        let o = scl(c, 0.82 + 0.36 * q.n2);
        for (const k of q.kn) {
          const d = Math.hypot((q.z - k[0]) / 0.15, dAng(q.t, k[1]) / 0.62);
          if (d < 1) o = mixc(o, [0.17, 0.08, 0.04], 0.92 * (1 - d * d * d));
          else if (d < 1.7) o = mixc(o, [0.86, 0.56, 0.28], 0.5 * (1.7 - d) / 0.7);
        }
        return o;
      }
    },
    C: {
      bark: [0.25, 0.19, 0.15],
      rim: [0.36, 0.5, 0.2],
      cap0: [0.78, 0.54, 0.3],
      cap1: [1.6, 1.46, 1.1],
      heart: [0.5, 0.3, 0.16],
      rf: 40,
      fur: 0.6,
      groove: 1,
      capMoss: 1,
      rope: [0.7, 0.64, 0.4],
      ropeD: [0.46, 0.4, 0.22],
      moss: (m) => 0.86 + 0.14 * m,
      mossTop: [-0.35, 0.45],
      splint: [1, 1, 0.92],
      chip: [0.8, 1.3, 0.75],
      body: (c, q) => {
        const li = 0.5 + 0.3 * Math.sin(q.z * 9.1 + q.si * 0.7) + 0.2 * Math.sin(q.z * 17.3 - q.si * 1.3 + 2);
        return li > 0.74 && q.sn < 0.5 ? mixc(c, [0.66, 0.74, 0.62], Math.min(0.85, (li - 0.74) * 6)) : c;
      }
    }
  };
  LOG_VARS.D = { ...LOG_VARS.A, bark: [0.74, 0.71, 0.65], rim: [0.94, 0.91, 0.82], cap0: [0.98, 0.84, 0.58], cap1: [1.36, 1.26, 1], chip: [1.55, 1.9, 2.4], splint: [0.95, 1, 1.08] };
  {
    const B0 = LOG_VARS.B, dk = (c, k) => c.map((x) => x * k);
    LOG_VARS.BD = {
      ...B0,
      bark: dk(B0.bark, 0.83),
      rim: dk(B0.rim, 0.83),
      cap0: dk(B0.cap0, 0.83),
      cap1: dk(B0.cap1, 0.83),
      heart: dk(B0.heart, 0.9),
      rope: dk(B0.rope, 0.88),
      ropeD: dk(B0.ropeD, 0.88),
      splint: dk(B0.splint, 0.86),
      chip: dk(B0.chip, 0.83),
      body: (c, q) => {
        let o = scl(c, 0.82 + 0.36 * q.n2);
        for (const k of q.kn) {
          const d = Math.hypot((q.z - k[0]) / 0.15, dAng(q.t, k[1]) / 0.62);
          if (d < 1) o = mixc(o, [0.15, 0.07, 0.035], 0.92 * (1 - d * d * d));
          else if (d < 1.7) o = mixc(o, [0.71, 0.46, 0.23], 0.5 * (1.7 - d) / 0.7);
        }
        return o;
      }
    };
  }
  const LOG_Q = String(new URLSearchParams(location.search).get("log") || "").toUpperCase();
  const LOG_MIX = LOG_Q !== "OLD" && !LOG_VARS[LOG_Q];
  const LOGV = LOG_Q === "OLD" ? null : LOG_VARS[LOG_Q] || LOG_VARS.D;
  const logVarOf = (k) => LOG_MIX ? k === "B" ? LOG_VARS.BD : LOG_VARS.D : LOGV;
  function balancedVars(seed2) {
    const R2 = mulberry(seed2), a = ["D", "D", "D", "D", "B", "B", "B", "B"];
    for (let i = 7; i > 0; i--) {
      const j = R2() * (i + 1) | 0, t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }
  const FLY_VARS = balancedVars(4100);
  function makeLog(b, tf, h, rr, o = {}) {
    const V2 = o.v ? logVarOf(o.v) : LOGV, R2 = mulberry(o.seed ?? 1), bk = V2 ? scl(V2.bark, o.bark[0] / PAL.bark[0]) : o.bark, SEG = 28, K = 12, TAU2 = 6.2832;
    const rim = V2 ? V2.rim : mixc(bk, [0.66, 0.46, 0.28], 0.5), mossAmt = V2 ? V2.moss(o.moss ?? 0.6) : o.moss ?? 0.6;
    const RK = mulberry((o.seed ?? 1) * 31 + 7), kn = V2 ? Array.from({ length: 2 + (RK() * 3 | 0) }, () => [(RK() * 2 - 1) * h * 0.8, RK() * TAU2]) : [];
    const CAP0 = V2 ? V2.cap0 : [0.66, 0.46, 0.29], CAP1 = V2 ? V2.cap1 : [0.9, 0.72, 0.49], HEART = V2 ? V2.heart : [0.45, 0.28, 0.16], RF = V2 ? V2.rf : 34, mT = V2 && V2.mossTop || [0.28, 0.85];
    const ph = [R2() * TAU2, R2() * TAU2, R2() * TAU2], swA = 0.03 + R2() * 0.035, taper = (R2() - 0.5) * 0.09, bx = (R2() - 0.5) * 0.036 * (h / 0.7), by = (R2() - 0.5) * 0.03 * (h / 0.7);
    const rad = (z) => rr * (1 + swA * Math.sin(z * 3.1 + ph[0]) + 0.45 * swA * Math.sin(z * 7.3 + ph[1]) + taper * z / h);
    const cx = (z) => bx * (1 - z / h * (z / h)), cy = (z) => by * (1 - z / h * (z / h));
    const colN = Array.from({ length: SEG }, () => R2()), NJ = 40, vert = Array.from({ length: SEG }, () => Array.from({ length: NJ }, () => R2()));
    const mph = [R2() * TAU2, R2() * TAU2];
    const rows = [];
    for (const sg of [-1, 1]) {
      const cap = [];
      for (let k = 0; k <= K; k++) {
        const f = k / K * 0.93;
        cap.push({ cap: true, sg, f, z: sg * (h + 7e-3 * (1 - f * f)) });
      }
      cap.push({ cap: true, sg, f: 0.985, z: sg * (h - 2e-3), rim: true });
      cap.push({ cap: false, sg, f: 1, z: sg * (h - 0.026), kr: 0.995, bev: true });
      if (sg < 0) rows.push(...cap);
      else {
        rows.push(...[...cap].reverse());
      }
    }
    const nb = Math.max(8, Math.round(h * 2 * 8)), body = [], zr = 0.46 * h, ropeZ = [[-0.05, 1, 0], [-0.032, 1.075, 1], [-0.01, 1.085, 2], [0.012, 1.075, 1], [0.03, 1, 0], [0.05, 1, 0]];
    for (let i = 1; i < nb; i++) {
      const z = -h + 0.026 + (2 * h - 0.052) * i / nb;
      if (Math.abs(Math.abs(z) - zr) > 0.085) body.push({ z, kr: 1 });
    }
    for (const sg of [-1, 1]) for (const [dz, kr, rc] of ropeZ) body.push({ z: sg * zr + dz, kr, rope: rc });
    body.sort((p, q) => p.z - q.z);
    const li = rows.findIndex((r) => r.bev);
    rows.splice(li + 1, 0, ...body.map((r) => ({ cap: false, ...r })));
    const G = rows.map((r, j) => {
      const ring = [], z = r.z, zc = Math.max(-h, Math.min(h, z)), c0 = [cx(zc), cy(zc)], eccx = o.ex ?? 0, eccy = o.ey ?? 0;
      const rb = rad(zc);
      for (let s = 0; s <= SEG; s++) {
        const si = s % SEG, t = si / SEG * TAU2, cs = Math.cos(t), sn = Math.sin(t);
        let col, rk = 1;
        if (r.cap) {
          const f = r.f, rr0 = rb * f, px = cs * rr0, py = sn * rr0;
          const d = Math.hypot(px - eccx, py - eccy) / rb, rg = 0.5 + 0.5 * Math.sin(d * RF + Math.sin(t * 3 + ph[2]) * 0.9);
          col = r.rim ? rim : mixc(CAP0, CAP1, rg);
          if (d < 0.09) col = mixc(col, HEART, 0.7 * (1 - d / 0.09));
          for (const ca of o.cracks || []) {
            let da = Math.abs(t - ca);
            da = Math.min(da, TAU2 - da);
            const w = Math.exp(-da * da / (2 * 0.17 * 0.17)) * sstep(0.3, 0.9, f);
            col = scl(col, 1 - (V2 && V2.crack || 0.62) * w);
          }
          if (V2 && V2.capMoss && !r.rim) {
            const w = sstep(0.6, 1, f) * sstep(0.1, 0.9, sn + 0.25 * Math.sin(t * 5 + ph[1]));
            if (w > 0) col = mixc(col, [0.4, 0.66, 0.22], 0.9 * w);
          }
          ring.push({ p: [c0[0] + px, c0[1] + py, z], col, uvC: [0.5 + cs * rr0 * 0.8, 0.5 + sn * rr0 * 0.8] });
        } else {
          const jv = Math.min(NJ - 1, Math.max(0, Math.floor((z + h) / (2 * h) * (NJ - 1)))), fur = colN[si] * 0.7 + vert[si][jv] * 0.3;
          const furrow = fur < 0.36 ? V2 ? V2.fur : 0.64 : 1, plate = 0.84 + 0.3 * vert[(si + 3) % SEG][jv];
          rk = r.kr * (1 + 0.03 * (fur - 0.5) * 2) * (fur < 0.36 ? 1 - 0.035 * (V2 ? V2.groove : 1) : 1);
          let base = r.rope === 1 ? V2 ? V2.rope : ROPE : r.rope === 2 ? V2 ? V2.ropeD : ROPE_D : bk;
          if (r.rope) col = base;
          else col = scl(base, 1.18 * furrow * plate * (0.93 + 0.12 * (si % 2)));
          if (V2 && !r.rope && !r.bev) col = V2.body(col, { z, t, si, sn, n: vert[si][jv], n2: vert[(si + 5) % SEG][jv], kn });
          if (!r.rope && !r.bev) {
            const top = sstep(mT[0], mT[1], sn), mn = 0.5 + 0.28 * Math.sin(z * 5.3 + mph[0] + si * 0.45) + 0.22 * Math.sin(z * 11.1 + mph[1] - si * 0.8), w = top * sstep(0.7 - 0.22 * mossAmt, 0.9 - 0.22 * mossAmt, mn) * (mossAmt > 0.3 ? 1 : 0);
            if (w > 0) {
              col = mixc(col, mixc([0.3, 0.48, 0.19], [0.5, 0.64, 0.27], vert[si][jv]), Math.min(0.92, w * 1.15));
              rk *= 1 + 0.045 * w;
            }
          }
          if (r.bev) col = V2 ? V2.rim : scl(bk, 0.95);
          const rr1 = rb * rk;
          ring.push({ p: [c0[0] + cs * rr1, c0[1] + sn * rr1, z], col, uv: [z * 1.6 + 0.3, t * rr * 1.6] });
          continue;
        }
      }
      return ring;
    });
    const nrm = G.map((ring, j) => ring.map((v, s) => {
      const sp = ring[(s + 1) % SEG].p, sm = ring[(s + SEG - 1) % SEG].p, jp = G[Math.min(G.length - 1, j + 1)][s].p, jm = G[Math.max(0, j - 1)][s].p, r = rows[j];
      const A = [sp[0] - sm[0], sp[1] - sm[1], sp[2] - sm[2]], P = [jp[0] - jm[0], jp[1] - jm[1], jp[2] - jm[2]];
      let n = [P[1] * A[2] - P[2] * A[1], P[2] * A[0] - P[0] * A[2], P[0] * A[1] - P[1] * A[0]], l = Math.hypot(...n);
      const ref = r.cap && !r.bev ? [0, 0, r.sg] : [v.p[0] - cx(Math.max(-h, Math.min(h, v.p[2]))), v.p[1] - cy(Math.max(-h, Math.min(h, v.p[2]))), 0];
      if (l < 1e-9) return r.cap ? [0, 0, r.sg] : ref.map((q) => q / (Math.hypot(...ref) || 1));
      n = n.map((q) => q / l);
      if (n[0] * ref[0] + n[1] * ref[1] + n[2] * ref[2] < 0) n = n.map((q) => -q);
      return n;
    }));
    const ids = G.map((ring, j) => ring.map((v, s) => push(b, tf, v.p, nrm[j][s], v.col, v.uvC || v.uv)));
    for (let j = 0; j < G.length - 1; j++) for (let s = 0; s < SEG; s++) {
      const q0 = ids[j][s], q1 = ids[j][s + 1], q2 = ids[j + 1][s], q3 = ids[j + 1][s + 1];
      tri(b, q0, q1, q2);
      tri(b, q1, q3, q2);
    }
  }
  const logExtras = (R2) => ({ ex: (R2() - 0.5) * 0.05, ey: (R2() - 0.5) * 0.05, cracks: Array.from({ length: 2 + (R2() * 2 | 0) }, () => R2() * 6.2832), moss: R2() });
  function buildWall(box, idx) {
    const b = mb(), sbd = mb(), r = 0.137, L = 1.46, specs = wallLogs[idx] = [];
    const wv = Array.from({ length: 8 }, (_, vi) => (vi >> 1) + (vi & 1) + idx & 1 ? "B" : "D");
    for (let row = 0; row < 4; row++) for (const col of [-1, 1]) {
      const rr = r * (0.9 + rnd() * 0.17), h = (L + (rnd() - 0.5) * 0.2) / 2;
      const x = col * 0.137 + (row % 2 ? 0.045 : -0.045) + (rnd() - 0.5) * 0.03, y = -0.525 + rr + row * 0.253 - (r - rr) * 0.2, zs = (rnd() - 0.5) * 0.08;
      const bk = jig(PAL.bark, 0.3), yaw = (rnd() - 0.5) * 0.07, roll = (rnd() - 0.5) * 0.035;
      rnd();
      rnd();
      rnd();
      const sd = 977 + idx * 131 + row * 17 + (col > 0 ? 5 : 0), lr = mulberry(sd * 7 + 3);
      const vi = row * 2 + (col > 0 ? 1 : 0);
      makeLog(b, tfm([x, y, zs], roll, yaw, 0), h, rr, { bark: bk, seed: sd, v: wv[vi], ...logExtras(lr) });
      specs.push({ x, y, z: zs, rr, h, row, v: wv[vi] });
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      roundedBox(b, tfm([sx * 0.3, 0.03, sz * 0.7], 0, 0, sx * 0.025 * sz), [0.1, 1.14, 0.1], 0.04, { grain: 1, color: PAL.woodDark, vgrad: true });
      stone(sbd, tfm([sx * 0.27, -0.525 + 0.01, sz * 0.86], 0, rnd() * 3, 0), 0.19, 0.11, 0.13, { moss: 0.2, sub: 3 });
    }
    reg(toMesh("chalet-kit-wall-stones-" + idx, sbd, stoneM, [0, 0, 0], box));
    return reg(toMesh("chalet-kit-wall-" + idx, b, woodM, [0, 0, 0], box));
  }
  const FX = { on: false, t: 0, wall: -1, logs: [], leaves: [], hold: null, bt: -1 }, LIFE = 2.4, GRAV = -13;
  const shake = { t: 9, applied: false, ox: 0, oy: 0 };
  function mkInst(src, name) {
    const m = src.createInstance(name);
    m.isPickable = false;
    m.alwaysSelectAsActiveMesh = true;
    m.metadata = { decoration: true, kit: true, noshadow: true };
    m.setEnabled(false);
    return m;
  }
  {
    rnd();
    rnd();
    const logSrcs = [];
    for (let i = 0; i < 8; i++) {
      const lb = mb(), lr = mulberry(4100 + i * 53);
      makeLog(lb, M.Identity(), 0.5, 0.137, { bark: jigR(PAL.bark, lr), seed: 4100 + i * 53, v: FLY_VARS[i], ...logExtras(lr) });
      const src = toMesh("kit-debris-log-src-" + i, lb, woodM);
      src.isVisible = false;
      src.alwaysSelectAsActiveMesh = true;
      logSrcs.push(src);
    }
    const cb = mb();
    roundedBox(cb, M.Identity(), [0.05, 0.014, 0.18], 5e-3, { grain: 2, color: PAL.woodLight, lite: true });
    const eb = mb();
    blade(eb, M.Identity(), 0.09, 0.03, 0, 0, [0.36, 0.55, 0.22], [0.62, 0.74, 0.3], { n: 3 });
    const leafSrc = toMesh("kit-debris-leaf-src", eb, plantM);
    leafSrc.isVisible = false;
    leafSrc.alwaysSelectAsActiveMesh = true;
    const shTex = (() => {
      const W = 128, H = 64, d = new Uint8Array(W * H * 4), A = 0.62;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const px = Math.abs((x + 0.5) / W * 2 - 1), py = Math.abs((y + 0.5) / H * 2 - 1), dx = Math.max(0, px - 0.62) / 0.38, q = Math.min(1, Math.hypot(dx, py)), e = Math.max(0, Math.min(1, (q - 0.3) / 0.7)), i = (y * W + x) * 4;
        d[i] = 20;
        d[i + 1] = 36;
        d[i + 2] = 13;
        d[i + 3] = Math.round(255 * A * (1 - e * e * (3 - 2 * e)));
      }
      const t = new B.RawTexture(d, W, H, B.Constants.TEXTUREFORMAT_RGBA, scene, false, false, B.Texture.BILINEAR_SAMPLINGMODE);
      t.hasAlpha = true;
      t.wrapU = t.wrapV = B.Texture.CLAMP_ADDRESSMODE;
      return t;
    })();
    const shM = new B.StandardMaterial("kit-debris-shadow-m", scene);
    shM.disableLighting = true;
    shM.diffuseColor = B.Color3.Black();
    shM.specularColor = B.Color3.Black();
    shM.emissiveColor = new B.Color3(0.08, 0.14, 0.05);
    shM.opacityTexture = shTex;
    shM.backFaceCulling = false;
    shM.disableDepthWrite = true;
    const shSrc = B.MeshBuilder.CreateGround("kit-debris-shadow-src", { width: 1, height: 1 }, scene);
    shSrc.material = shM;
    shSrc.isVisible = false;
    shSrc.isPickable = false;
    shSrc.alphaIndex = 1;
    shSrc.alwaysSelectAsActiveMesh = true;
    shSrc.metadata = { decoration: true, kit: true, noshadow: true };
    for (let i = 0; i < 8; i++) FX.logs.push({
      m: mkInst(logSrcs[i], "kit-debris-log-" + i),
      sh: mkInst(shSrc, "kit-debris-shadow-" + i),
      p: [0, 0, 0],
      v: [0, 0, 0],
      w: [0, 0, 0],
      s: [1, 1, 1],
      r: 0.13,
      b: [0, 0, 0],
      a: [0, 0, 0],
      ra: [0, 0, 0],
      rb: [0, 0, 0],
      dl: 0,
      vL: [0, 0, 0],
      d: 0,
      d0: 0,
      bend: 0,
      zs: 1,
      live: false,
      rest: false,
      shOn: false
    });
    for (let i = 0; i < 7; i++) FX.leaves.push({ m: mkInst(leafSrc, "kit-debris-leaf-" + i), p: [0, 0, 0], v: [0, 0, 0], w: [0, 0, 0], s: 1, ph: 0 });
    scene.onBeforeCameraRenderObservable.add((cam) => {
      if (shake.t >= 0.26) return;
      const k = 1 - shake.t / 0.26;
      shake.ox = Math.sin(shake.t * 46) * 0.045 * k * k;
      shake.oy = Math.cos(shake.t * 38) * 0.03 * k * k;
      cam.position.x += shake.ox;
      cam.position.y += shake.oy;
      shake.applied = true;
    });
    scene.onAfterCameraRenderObservable.add((cam) => {
      if (shake.applied) {
        cam.position.x -= shake.ox;
        cam.position.y -= shake.oy;
        shake.applied = false;
      }
    });
  }
  const R = (a, b) => a + rnd2() * (b - a);
  const rnd2 = Math.random;
  const POP = { srcs: {}, list: [], quads: [], qnext: 0, qalive: 0, dust: null, on: false, shN: 0, sh: null };
  {
    const Qn = B.Quaternion;
    const bitM = new B.StandardMaterial("kit-pop-bit-m", scene);
    bitM.diffuseColor = new B.Color3(0.82, 0.82, 0.82);
    bitM.emissiveColor = new B.Color3(0.3, 0.3, 0.29);
    bitM.specularColor = new B.Color3(0.03, 0.03, 0.03);
    bitM.backFaceCulling = false;
    bitM.twoSidedLighting = true;
    const hsh = (a, b = 0, c = 0) => {
      const q = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
      return q - Math.floor(q);
    };
    const blob = (nu, nv, f, colf) => {
      const P = [], C = [], I = [], add = (th, ph) => {
        const q = f(th, ph);
        P.push(q[0], q[1], q[2]);
        const c = colf(q, th, ph);
        C.push(c[0], c[1], c[2], 1);
      };
      add(0, 0);
      for (let i = 1; i < nu; i++) for (let j = 0; j < nv; j++) add(Math.PI * i / nu, 2 * Math.PI * j / nv);
      add(Math.PI, 0);
      const last = P.length / 3 - 1;
      for (let j = 0; j < nv; j++) {
        const a = 1 + j, b2 = 1 + (j + 1) % nv, c = 1 + (nu - 2) * nv + j, d = 1 + (nu - 2) * nv + (j + 1) % nv;
        I.push(0, a, b2, last, d, c);
      }
      for (let i = 0; i < nu - 2; i++) for (let j = 0; j < nv; j++) {
        const a = 1 + i * nv + j, b2 = 1 + i * nv + (j + 1) % nv, c = a + nv, d = b2 + nv;
        I.push(a, c, b2, b2, c, d);
      }
      return { P, C, I };
    };
    const sheet = (nu, nv, hx, hz, round, bend, colf) => {
      const P = [], C = [], I = [];
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const u = i / nu * 2 - 1, v = j / nv * 2 - 1;
        P.push(u * Math.sqrt(1 - round * v * v * 0.5) * hx, bend(u, v), v * Math.sqrt(1 - round * u * u * 0.5) * hz);
        const c = colf(u, v);
        C.push(c[0], c[1], c[2], 1);
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const a = j * (nu + 1) + i, b2 = a + 1, c = a + nu + 1, d = c + 1;
        I.push(a, c, b2, b2, c, d);
      }
      return { P, C, I };
    };
    const mkSrc = (key, g, count, ext, r) => {
      const m = new B.Mesh("kit-debris-pop-" + key, scene), vd = new B.VertexData(), N = [];
      B.VertexData.ComputeNormals(g.P, g.I, N);
      vd.positions = g.P;
      vd.indices = g.I;
      vd.colors = g.C;
      vd.normals = N;
      vd.applyToMesh(m);
      m.material = bitM;
      m.isPickable = false;
      m.alwaysSelectAsActiveMesh = true;
      m.metadata = { decoration: true, kit: true, noshadow: true };
      const mats = new Float32Array(count * 16), cols = new Float32Array(count * 4).fill(1), items = [];
      m.thinInstanceSetBuffer("matrix", mats, 16, false);
      m.thinInstanceSetBuffer("color", cols, 4, false);
      m.thinInstanceCount = count;
      m.setEnabled(false);
      for (let i = 0; i < count; i++) items.push({ on: false, t: 0, life: 1, p: new V(), v: new V(), w: new V(), q: new Qn(), s: new V(1, 1, 1), air: 0, flut: 0, ff: 0, ph: 0, rest: 0.3, fric: 5, sink: 1.7, lift: 0, gr: false });
      let hx = 0, hz = 0;
      for (let i = 0; i < g.P.length; i += 3) {
        hx = Math.max(hx, Math.abs(g.P[i]));
        hz = Math.max(hz, Math.abs(g.P[i + 2]));
      }
      const S = { m, mats, cols, items, next: 0, alive: 0, shown: false, ext, r, hx, hz, sh0: POP.shN };
      POP.shN += count;
      POP.list.push(S);
      return POP.srcs[key] = S;
    };
    const mixc3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    mkSrc("splint", blob(
      10,
      8,
      (th, ph) => {
        const r = Math.pow(Math.sin(th), 1.35) * (1 + 0.18 * Math.sin(th * 5 + 1) * Math.cos(ph * 2)), z = Math.cos(th);
        return [0.021 * r * Math.cos(ph) + 6e-3 * z * z, 9e-3 * r * Math.sin(ph), 0.1 * z];
      },
      (q, th, ph) => {
        const g = 0.86 + 0.14 * Math.sin(ph * 3 + q[2] * 40) - 0.1 * hsh(Math.round(ph * 3), 4);
        return [0.87 * g, 0.7 * g, 0.45 * g];
      }
    ), 14, 0.1, 9e-3);
    mkSrc("bark", blob(
      9,
      10,
      (th, ph) => {
        const r = Math.pow(Math.sin(th), 0.9) * (1 + 0.14 * Math.sin(ph * 3 + th * 4)), x = 0.032 * r * Math.cos(ph), z = Math.cos(th);
        return [x, 75e-4 * r * Math.sin(ph) + 6 * x * x - 4e-3, 0.062 * z + 0.2 * x * z];
      },
      (q, th, ph) => {
        const up = Math.sin(ph) > 0.1, g = 0.85 + 0.3 * hsh(Math.round(q[2] * 90), Math.round(q[0] * 150));
        return up ? [0.34 * g, 0.24 * g, 0.16 * g] : [0.8 * g, 0.62 * g, 0.4 * g];
      }
    ), 8, 0.065, 9e-3);
    const paperCol = (stamp) => (u, v) => {
      let c = [0.975, 0.965, 0.925];
      const row = Math.round((v + 1) * 6);
      if (row % 2 === 1 && Math.abs(u) < 0.72 && Math.abs(v) < 0.8 && !(row === 11 && u > 0.1)) c = [0.6, 0.61, 0.64];
      if (stamp) {
        const d = Math.hypot(u - 0.42, (v + 0.5) * 1.3);
        if (d < 0.42) c = mixc3(c, [0.8, 0.16, 0.13], d > 0.24 ? 0.9 : 0.35);
      }
      return c;
    };
    const curl = (a, b2) => (u, v) => a * u * u + b2 * v * u + 4e-3 * v * v;
    mkSrc("paper", sheet(8, 12, 0.07, 0.1, 0.22, curl(0.012, 6e-3), paperCol(false)), 16, 0.1, 4e-3);
    mkSrc("stamp", sheet(8, 12, 0.07, 0.1, 0.22, curl(-0.01, 8e-3), paperCol(true)), 8, 0.1, 4e-3);
    mkSrc("env", sheet(12, 8, 0.1, 0.066, 0.2, curl(6e-3, -4e-3), (u, v) => {
      let c = [0.96, 0.91, 0.76];
      const fl = Math.abs(v - (0.15 - 0.95 * (1 - Math.abs(u))));
      if (fl < 0.14 && v < 0.2) c = [0.8, 0.74, 0.58];
      if (u > 0.55 && v > 0.35 && u < 0.9 && v < 0.9) c = [0.3, 0.46, 0.7];
      if (u > -0.75 && u < 0.05 && v > 0.3 && v < 0.75) c = [0.99, 0.985, 0.95];
      return c;
    }), 8, 0.1, 4e-3);
    mkSrc("folder", sheet(8, 10, 0.095, 0.125, 0.16, curl(0.02, 0), (u, v) => u < -0.72 ? [0.72, 0.72, 0.72] : Math.abs(u - 0.1) < 0.42 && Math.abs(v - 0.45) < 0.2 ? [1.25, 1.25, 1.2] : [1, 1, 1]), 6, 0.125, 6e-3);
    mkSrc("shell", blob(
      8,
      10,
      (th, ph) => {
        const r = Math.sin(th) * (1 + 0.2 * Math.sin(ph * 2 + 1) + 0.12 * Math.sin(ph * 5)), x = 0.075 * r * Math.cos(ph), z = 0.055 * Math.cos(th) * (1 + 0.15 * Math.cos(ph));
        return [x, 9e-3 * r * Math.sin(ph) + 3.2 * x * x + 2.2 * z * z - 0.012, z];
      },
      (q, th, ph) => {
        const k = Math.sin(ph) > 0 ? 1 : 0.62;
        return [k, k, k];
      }
    ), 6, 0.075, 0.012);
    {
      const W = 32, d = new Uint8Array(W * W * 4);
      for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
        const q = Math.min(1, Math.hypot((x + 0.5) / W * 2 - 1, (y + 0.5) / W * 2 - 1)), e = Math.max(0, Math.min(1, (q - 0.25) / 0.75)), i = (y * W + x) * 4;
        d[i] = 20;
        d[i + 1] = 36;
        d[i + 2] = 13;
        d[i + 3] = Math.round(255 * 0.5 * (1 - e * e * (3 - 2 * e)));
      }
      const t = new B.RawTexture(d, W, W, B.Constants.TEXTUREFORMAT_RGBA, scene, false, false, B.Texture.BILINEAR_SAMPLINGMODE);
      t.hasAlpha = true;
      t.wrapU = t.wrapV = B.Texture.CLAMP_ADDRESSMODE;
      const sm = new B.StandardMaterial("kit-pop-shadow-m", scene);
      sm.disableLighting = true;
      sm.diffuseColor = B.Color3.Black();
      sm.specularColor = B.Color3.Black();
      sm.emissiveColor = new B.Color3(0.08, 0.14, 0.05);
      sm.opacityTexture = t;
      sm.backFaceCulling = false;
      sm.disableDepthWrite = true;
      const m = B.MeshBuilder.CreateGround("kit-pop-shadow", { width: 1, height: 1 }, scene);
      m.material = sm;
      m.isPickable = false;
      m.alphaIndex = 1;
      m.alwaysSelectAsActiveMesh = true;
      m.metadata = { decoration: true, kit: true, noshadow: true };
      const mats = new Float32Array(POP.shN * 16);
      m.thinInstanceSetBuffer("matrix", mats, 16, false);
      m.thinInstanceCount = POP.shN;
      m.setEnabled(false);
      POP.sh = { m, mats, shown: false, dirty: false, live: 0 };
    }
    const CELL = 64, CELLS = 4, MAXQ = 28;
    const tex2 = (() => {
      const d = new Uint8Array(CELL * CELLS * CELL * 4), fall = (r) => r >= 1 ? 0 : r < 0.5 ? 0.95 - 0.9 * r : 0.5 * (1 - (r - 0.5) * 2) * (1.5 - (r - 0.5));
      for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL * CELLS; x++) {
        const i = Math.floor(x / CELL), u = (x % CELL + 0.5) / CELL, v = (y + 0.5) / CELL;
        let a;
        if (i === 3) {
          const r = Math.hypot(u - 0.5, v - 0.5) / 0.49;
          a = r >= 1 ? 0 : Math.pow(1 - r, 1.7);
        } else {
          let keep = 1;
          for (const [bx, by, br] of [[0.5, 0.5, 0.44], [0.34 + 0.07 * i, 0.58 - 0.05 * i, 0.3], [0.66 - 0.06 * i, 0.42 + 0.04 * i, 0.3], [0.52, 0.3 + 0.14 * i, 0.24]]) keep *= 1 - fall(Math.hypot(u - bx, v - by) / br);
          a = 1 - keep;
        }
        const k = (y * CELL * CELLS + x) * 4;
        d[k] = d[k + 1] = d[k + 2] = 255;
        d[k + 3] = Math.round(255 * Math.max(0, Math.min(1, a)));
      }
      const t = new B.RawTexture(d, CELL * CELLS, CELL, B.Constants.TEXTUREFORMAT_RGBA, scene, false, false, B.Texture.BILINEAR_SAMPLINGMODE);
      t.wrapU = t.wrapV = B.Texture.CLAMP_ADDRESSMODE;
      t.hasAlpha = true;
      return t;
    })();
    const dm = new B.StandardMaterial("kit-dust-m", scene);
    dm.diffuseTexture = tex2;
    dm.useAlphaFromDiffuseTexture = true;
    dm.disableLighting = true;
    dm.emissiveColor = new B.Color3(1, 1, 1);
    dm.diffuseColor = B.Color3.Black();
    dm.specularColor = B.Color3.Black();
    dm.backFaceCulling = false;
    dm.disableDepthWrite = true;
    dm.depthFunction = B.Constants.ALWAYS;
    dm.fogEnabled = false;
    const mesh = new B.Mesh("kit-dust-0", scene), pos = new Float32Array(MAXQ * 12), col = new Float32Array(MAXQ * 16), uv = new Float32Array(MAXQ * 8), idx = [];
    for (let i = 0; i < MAXQ; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    {
      const vd = new B.VertexData();
      vd.positions = pos;
      vd.colors = col;
      vd.uvs = uv;
      vd.indices = idx;
      vd.applyToMesh(mesh, true);
    }
    mesh.material = dm;
    mesh.hasVertexAlpha = true;
    mesh.alphaIndex = 1e5;
    mesh.isPickable = false;
    mesh.alwaysSelectAsActiveMesh = true;
    mesh.metadata = { decoration: true, kit: true, noshadow: true };
    mesh.setEnabled(false);
    for (let i = 0; i < MAXQ; i++) POP.quads.push({ on: false, t: 0, delay: 0, life: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r0: 0.1, r1: 0.5, a: 0.5, rot: 0, spin: 0, drag: 2, flash: false, c: [1, 1, 1] });
    POP.dust = { mesh, pos, col, uv, shown: false, CELLS };
  }
  function popBit(key, x, y, z, vx, vy, vz, o) {
    const S = POP.srcs[key], i = S.next, it = S.items[i];
    S.next = (i + 1) % S.items.length;
    it.on = true;
    it.t = 0;
    it.gr = false;
    it.keep = !!o.keep;
    it.life = o.life;
    it.p.set(x, y, z);
    it.v.set(vx, vy, vz);
    it.w.set(R(-1, 1) * o.spin, R(-1, 1) * o.spin, R(-1, 1) * o.spin);
    B.Quaternion.RotationYawPitchRollToRef(R(0, 6.283), R(-1.2, 1.2), R(-1.2, 1.2), it.q);
    it.s.set(o.s * R(0.82, 1.18), o.s * R(0.85, 1.15), o.s * R(0.8, 1.25));
    it.air = o.air || 0;
    it.flut = o.flut || 0;
    it.ff = R(4.5, 7.5);
    it.ph = R(0, 6.283);
    it.rest = o.rest ?? 0.3;
    it.fric = o.fric ?? 5;
    it.sink = o.sink ?? 1.7;
    it.lift = 12e-4 * i + (it.keep ? KEEP_LIFT : 0);
    it.tilt = it.keep ? R(0.05, 0.2) : 0;
    it.sleep = false;
    it.vis = true;
    const c = o.c, sh = R(0.9, 1.06), k = i * 4;
    S.cols[k] = c[0] * sh * R(0.97, 1.03);
    S.cols[k + 1] = c[1] * sh;
    S.cols[k + 2] = c[2] * sh * R(0.95, 1.05);
    S.cols[k + 3] = 1;
    S.alive++;
    S.colDirty = true;
    POP.on = true;
  }
  function popQuad(flash, x, y, z, vx, vy, vz, r0, r1, a, life, delay, c) {
    const i = POP.qnext, q = POP.quads[i];
    POP.qnext = (i + 1) % POP.quads.length;
    q.on = true;
    q.t = 0;
    q.flash = flash;
    q.x = x;
    q.y = y;
    q.z = z;
    q.vx = vx;
    q.vy = vy;
    q.vz = vz;
    q.r0 = r0;
    q.r1 = r1;
    q.a = a;
    q.life = life;
    q.delay = delay;
    q.rot = R(0, 6.283);
    q.spin = flash ? 0 : R(-0.7, 0.7);
    q.drag = R(1.8, 2.8);
    const sh = flash ? 1 : R(0.9, 1.08);
    q.c[0] = Math.min(1, c[0] * sh);
    q.c[1] = Math.min(1, c[1] * sh);
    q.c[2] = Math.min(1, c[2] * sh);
    const D = POP.dust, cell = flash ? 3 : rnd2() * 3 | 0, u0 = (cell + 0.02) / D.CELLS, u1 = (cell + 0.98) / D.CELLS, k = i * 8;
    D.uv[k] = u0;
    D.uv[k + 1] = 0.02;
    D.uv[k + 2] = u1;
    D.uv[k + 3] = 0.02;
    D.uv[k + 4] = u1;
    D.uv[k + 5] = 0.98;
    D.uv[k + 6] = u0;
    D.uv[k + 7] = 0.98;
    D.uvDirty = true;
    POP.qalive++;
    POP.on = true;
  }
  const ballDir = () => {
    const vx = window.ClassicGame?.state?.vx || 0;
    return { dir: vx < -0.5 ? -1 : 1, bv: Math.min(12, Math.abs(vx)) };
  };
  const WOOD_DUST = [0.86, 0.79, 0.66], PAPER_DUST = [0.95, 0.93, 0.86];
  function popWall(cx, cy, low) {
    const { dir, bv } = ballDir(), gy = groundHeight(cx);
    popQuad(true, cx, cy + 0.05, -0.2, 0, 0, 0, 0.3, 1.05, 0.5, 0.2, 0, [1, 0.95, 0.8]);
    for (let i = 0, n = low ? 4 : 11; i < n; i++)
      popQuad(false, cx + R(-0.3, 0.35), gy + R(0.12, 0.95), R(-0.6, 0.55), dir * (R(0.3, 1.9) + 0.12 * bv), R(0.25, 0.85), R(-0.3, 0.3), R(0.16, 0.27), R(0.48, 0.86), R(0.3, 0.5), R(0.75, 1.3), R(0, 0.13), WOOD_DUST);
    for (let i = 0, n = low ? 5 : 16; i < n; i++) {
      const bark = i % 3 === 2, CV = LOG_MIX ? R(0, 1) < 0.5 ? LOG_VARS.D : LOG_VARS.BD : LOGV;
      popBit(
        bark ? "bark" : "splint",
        cx + R(-0.3, 0.3),
        cy + R(-0.4, 0.5),
        R(-0.6, 0.6),
        dir * (R(1, 6) + 0.1 * bv),
        R(1.5, 5),
        R(-1.7, 1.7),
        { s: bark ? R(0.8, 1.5) : R(0.6, 1.5), c: bark ? CV ? CV.chip : [1, 1, 1] : CV ? [R(0.86, 1.06) * CV.splint[0], R(0.9, 1.02) * CV.splint[1], R(0.84, 1) * CV.splint[2]] : [R(0.86, 1.06), R(0.9, 1.02), R(0.84, 1)], spin: 13, air: bark ? 0.5 : 0.3, rest: 0.34, fric: 5.5, life: R(1.7, 2.35) }
      );
    }
  }
  const FOLDER_PAL = [[0.93, 0.78, 0.46], [0.36, 0.56, 0.82], [0.46, 0.7, 0.46], [0.84, 0.4, 0.34], [0.94, 0.8, 0.5], [0.62, 0.48, 0.74]];
  function popCrate(box, kind) {
    const low = window.ClassicGame?.getQuality?.().quality === "low", { dir, bv } = ballDir(), cx = box.position.x, cy = box.position.y, e = 0.15;
    popQuad(true, cx, cy + 0.04, -0.15, 0, 0, 0, 0.18, 0.66, 0.55, 0.17, 0, kind === 2 ? [1, 0.93, 0.62] : [1, 0.98, 0.9]);
    for (let i = 0, n = low ? 3 : 7; i < n; i++)
      popQuad(false, cx + R(-0.16, 0.2), cy + R(-0.12, 0.22), R(-0.2, 0.2), dir * (R(0.2, 1.3) + 0.1 * bv), R(0.2, 0.7), R(-0.25, 0.25), R(0.1, 0.16), R(0.28, 0.5), R(0.26, 0.42), R(0.5, 0.9), R(0, 0.08), kind === 2 ? [0.96, 0.92, 0.74] : PAPER_DUST);
    const fly = (key, n, o) => {
      for (let i = 0; i < n; i++) {
        const up = i / Math.max(1, n - 1);
        popBit(key, cx + R(-e, e), cy + (up - 0.5) * 0.3, R(-e, e), dir * (R(0.5, 2.6) + 0.3 * bv) * (o.kx || 1), R(1.5, 3.2) + 1.3 * up, R(-1.3, 1.3), o);
      }
    };
    const paper = { s: 1, c: [1, 1, 1], spin: 7, air: 3, sink: 3.4, flut: 2.6, rest: 0.05, fric: 9, life: 2.5, keep: true }, lp = () => ({ ...paper, c: rnd2() < 0.3 ? [1, 0.97, 0.88] : [1, 1, 1], life: R(2.2, 2.9) });
    if (window.ClassicGame?.prewarming) for (const key in POP.srcs) fly(key, 1, lp());
    if (kind === 0) {
      fly("paper", low ? 4 : 9, lp());
      fly("stamp", low ? 2 : 5, lp());
    } else if (kind === 1) {
      for (let i = 0, n = low ? 2 : 5; i < n; i++) fly("folder", 1, { s: R(0.85, 1.05), c: FOLDER_PAL[(i + (rnd2() * 6 | 0)) % 6], spin: 6, air: 1.5, sink: 2.4, flut: 1, rest: 0.12, fric: 8, life: R(2.1, 2.7), kx: 1.15, keep: true });
      fly("paper", low ? 2 : 5, lp());
      fly("stamp", low ? 1 : 2, lp());
    } else {
      fly("shell", low ? 2 : 5, { s: R(0.8, 1.25), c: [1, 0.8, 0.05], spin: 9, air: 0.35, rest: 0.32, fric: 6, life: R(1.8, 2.4), kx: 1.2, keep: true });
      fly("env", low ? 3 : 6, { ...lp(), air: 2.5 });
      fly("paper", low ? 0 : 2, lp());
    }
  }
  const KEEP_LIFT = 0.045;
  function clearKept(x0) {
    for (const S of POP.list) {
      for (let i = 0; i < S.items.length; i++) {
        const o = S.items[i];
        if (o.on && o.keep && o.p.x > x0) {
          o.on = false;
          S.mats.fill(0, i * 16, i * 16 + 16);
          S.dirty = true;
          POP.on = true;
          if (POP.sh) {
            const sk = (S.sh0 + i) * 16;
            POP.sh.mats.fill(0, sk, sk + 16);
            POP.sh.dirty = true;
          }
        }
      }
    }
  }
  function placePopShadow(S, i, o, f) {
    const SH = POP.sh;
    if (!SH) return;
    const k = (S.sh0 + i) * 16;
    const g = groundHeight(o.p.x), hh = Math.max(0, o.p.y - g - o.lift - S.r), kk = f * Math.max(0, 1 - hh / 0.6);
    if (kk <= 0.02) {
      if (SH.mats[k + 15] !== 0) {
        SH.mats.fill(0, k, k + 16);
        SH.dirty = true;
      }
      return;
    }
    const q = o.q, sx = o.p.x + 0.012 + 0.6 * hh, gx = groundHeight(sx), yaw = Math.atan2(2 * (q.x * q.z + q.w * q.y), 1 - 2 * (q.x * q.x + q.y * q.y));
    B.Quaternion.RotationAxisToRef(B.Axis.Y, yaw, _sq);
    B.Quaternion.RotationAxisToRef(B.Axis.Z, Math.atan(slopeX(sx)), _pdq);
    _pdq.multiplyToRef(_sq, _sq);
    _sp.set(sx, gx + KEEP_LIFT - 8e-3, o.p.z - 0.01 - 0.28 * hh);
    _ps.set((2.5 * S.hx * o.s.x + 0.03) * kk, 1, (2.5 * S.hz * o.s.z + 0.03) * kk);
    M.ComposeToRef(_ps, _sq, _sp, _pm);
    _pm.copyToArray(SH.mats, k);
    SH.dirty = true;
  }
  const _pax = new V(), _pdq = new B.Quaternion(), _ps = new V(), _pm = new M(), _sq = new B.Quaternion(), _sp = new V();
  function stepPop(dt) {
    let any = false, shLive = 0;
    const SH = POP.sh;
    for (const S of POP.list) {
      if (!S.alive) {
        if (S.shown) {
          S.m.setEnabled(false);
          S.shown = false;
        }
        continue;
      }
      if (S.shown && !S.hid && !S.m.isEnabled()) {
        for (const o of S.items) o.on = false;
        S.mats.fill(0);
        S.m.thinInstanceBufferUpdated("matrix");
        S.alive = 0;
        S.shown = false;
        if (SH) {
          SH.mats.fill(0, S.sh0 * 16, (S.sh0 + S.items.length) * 16);
          SH.dirty = true;
        }
        continue;
      }
      let alive = 0, moving = false, visN = 0;
      for (let i = 0; i < S.items.length; i++) {
        const o = S.items[i], k = i * 16;
        if (!o.on) continue;
        if (o.back) {
          alive++;
          moving = true;
          visN++;
          o.t += dt;
          const u = Math.max(0, Math.min(1, o.t / BIT_T));
          if (u >= 1) {
            o.on = false;
            o.back = false;
            alive--;
            S.mats.fill(0, k, k + 16);
            placePopShadow(S, i, o, 0);
            continue;
          }
          if (u > 0) {
            const e = u * u * (3 - 2 * u) * (0.6 + 0.4 * u), p2 = o.p;
            p2.x = o.a.x + (o.b.x - o.a.x) * e;
            p2.z = o.a.z + (o.b.z - o.a.z) * e;
            p2.y = o.a.y + (o.b.y - o.a.y) * e + Math.sin(Math.PI * u) * 0.22;
            const wl2 = o.w.length();
            _pax.copyFrom(o.w).scaleInPlace(1 / wl2);
            B.Quaternion.RotationAxisToRef(_pax, wl2 * dt, _pdq);
            _pdq.multiplyToRef(o.q, o.q);
            o.q.normalize();
          }
          const fs2 = u > 0.72 ? 1 - (u - 0.72) / 0.28 * 0.85 : 1;
          _ps.set(o.s.x * fs2, o.s.y * fs2, o.s.z * fs2);
          M.ComposeToRef(_ps, o.q, o.p, _pm);
          _pm.copyToArray(S.mats, k);
          shLive++;
          placePopShadow(S, i, o, fs2);
          continue;
        }
        if (o.sleep) {
          alive++;
          const vis = Math.abs(o.p.x - POP.heroX) <= 22;
          if (vis) {
            shLive++;
            visN++;
          }
          if (vis !== o.vis) {
            o.vis = vis;
            const f = vis ? 1 : 0;
            _ps.set(o.s.x * f, o.s.y * f, o.s.z * f);
            M.ComposeToRef(_ps, o.q, o.p, _pm);
            _pm.copyToArray(S.mats, k);
            S.dirty = true;
            placePopShadow(S, i, o, f);
          }
          continue;
        }
        moving = true;
        visN++;
        o.t += dt;
        if (o.t >= o.life) {
          if (o.keep && o.t < o.life + 4) {
            if (o.gr && o.v.lengthSquared() < 0.01) {
              o.t = o.life;
              if (o.flat && o.w.lengthSquared() < 0.02) o.sleep = true;
            }
          } else {
            o.on = false;
            S.mats.fill(0, k, k + 16);
            if (o.keep) placePopShadow(S, i, o, 0);
            continue;
          }
        }
        alive++;
        const p = o.p, v = o.v, q = o.q;
        v.y += GRAV * dt;
        if (o.air) {
          const ka = Math.exp(-o.air * dt);
          v.x *= ka;
          v.z *= ka;
          v.y *= v.y < 0 ? Math.exp(-o.air * o.sink * dt) : ka;
          if (o.flut && !o.gr) {
            v.x += Math.sin(o.t * o.ff + o.ph) * o.flut * dt;
            v.z += Math.cos(o.t * o.ff * 0.7 + o.ph) * o.flut * 0.5 * dt;
          }
        }
        if (Math.abs(p.z) > 0.85 && p.z * v.z > 0) v.z *= Math.exp(-9 * dt);
        p.x += v.x * dt;
        p.y += v.y * dt;
        p.z += v.z * dt;
        const g0 = groundHeight(p.x), ext = S.ext * o.s.z;
        o.gr = false;
        o.flat = false;
        if (p.y < g0 + ext + 0.08 + o.lift) {
          const sl = (groundHeight(p.x + 0.06) - groundHeight(p.x - 0.06)) / 0.12, il = 1 / Math.hypot(sl, 1);
          let nx = -sl * il, ny = il;
          const ux = 2 * (q.x * q.y - q.w * q.z), uy = 1 - 2 * (q.x * q.x + q.z * q.z), uz = 2 * (q.y * q.z + q.w * q.x);
          if (ux * nx + uy * ny < 0) {
            nx = -nx;
            ny = -ny;
          }
          const ax = -uz * ny, ay = uz * nx, az = ux * ny - uy * nx, sn = Math.hypot(ax, ay, az);
          const gy = g0 + S.r + o.lift + ext * Math.min(1, sn);
          if (p.y <= gy) {
            p.y = gy;
            o.gr = true;
            if (v.y < 0) v.y = -v.y < 0.8 ? 0 : -v.y * o.rest;
            const f = Math.exp(-o.fric * dt);
            v.x *= f;
            v.z *= f;
            o.w.scaleInPlace(Math.exp(-7 * dt));
            const ang = Math.asin(Math.min(1, sn)) - o.tilt;
            o.flat = ang < 0.03;
            if (sn > 1e-4 && ang > 0) {
              _pax.set(ax / sn, ay / sn, az / sn);
              B.Quaternion.RotationAxisToRef(_pax, ang * Math.min(1, 11 * dt), _pdq);
              _pdq.multiplyToRef(q, q);
            }
          }
        }
        const wl = o.w.length();
        if (wl > 0.05) {
          _pax.copyFrom(o.w).scaleInPlace(1 / wl);
          B.Quaternion.RotationAxisToRef(_pax, wl * dt, _pdq);
          _pdq.multiplyToRef(q, q);
        }
        q.normalize();
        const left = o.life - o.t, fd = left < 0.4 && !o.keep ? left / 0.4 : 1, fs = o.keep && Math.abs(p.x - POP.heroX) > 22 ? 0 : fd * fd * (3 - 2 * fd) * Math.min(1, 0.55 + o.t * 9);
        _ps.set(o.s.x * fs, o.s.y * fs, o.s.z * fs);
        M.ComposeToRef(_ps, q, p, _pm);
        _pm.copyToArray(S.mats, k);
        if (o.keep) {
          o.vis = fs > 0;
          if (fs > 0) shLive++;
          placePopShadow(S, i, o, fs);
        }
      }
      S.alive = alive;
      if (moving || S.dirty) {
        S.m.thinInstanceBufferUpdated("matrix");
        S.dirty = false;
      }
      if (S.colDirty) {
        S.m.thinInstanceBufferUpdated("color");
        S.colDirty = false;
      }
      if (!S.shown) {
        S.m.setEnabled(true);
        S.shown = true;
        S.hid = false;
      } else if (S.hid !== (visN === 0)) {
        S.hid = visN === 0;
        S.m.setEnabled(!S.hid);
      }
      any = true;
    }
    if (SH) {
      if (SH.dirty) {
        SH.m.thinInstanceBufferUpdated("matrix");
        SH.dirty = false;
      }
      const on = shLive > 0;
      if (on !== SH.shown) {
        SH.m.setEnabled(on);
        SH.shown = on;
      }
    }
    const D = POP.dust;
    if (D.shown && !D.mesh.isEnabled()) {
      for (const q of POP.quads) q.on = false;
      POP.qalive = 0;
      D.shown = false;
    }
    if (POP.qalive > 0) {
      const cm = scene.activeCamera.getWorldMatrix().m, pos = D.pos, col = D.col;
      let alive = 0;
      for (let i = 0; i < POP.quads.length; i++) {
        const q = POP.quads[i], k = i * 12, c = i * 16;
        if (!q.on) continue;
        if (q.delay > 0) {
          q.delay -= dt;
          alive++;
          continue;
        }
        q.t += dt;
        const u = q.t / q.life;
        if (u >= 1) {
          q.on = false;
          pos.fill(0, k, k + 12);
          col.fill(0, c, c + 16);
          continue;
        }
        alive++;
        const kd = Math.exp(-q.drag * dt);
        q.vx *= kd;
        q.vz *= kd;
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        q.z += q.vz * dt;
        q.rot += q.spin * dt;
        const e = 1 - (1 - u) * (1 - u), rad = q.r0 + (q.r1 - q.r0) * e, al = q.flash ? q.a * (1 - u) * (1 - u) : q.a * Math.min(1, q.t / 0.07) * Math.pow(1 - u, 1.6);
        const cs = Math.cos(q.rot) * rad, sn = Math.sin(q.rot) * rad;
        const rx = cm[0] * cs + cm[4] * sn, ry = cm[1] * cs + cm[5] * sn, rz = cm[2] * cs + cm[6] * sn, ux = cm[4] * cs - cm[0] * sn, uy = cm[5] * cs - cm[1] * sn, uz = cm[6] * cs - cm[2] * sn;
        pos[k] = q.x - rx - ux;
        pos[k + 1] = q.y - ry - uy;
        pos[k + 2] = q.z - rz - uz;
        pos[k + 3] = q.x + rx - ux;
        pos[k + 4] = q.y + ry - uy;
        pos[k + 5] = q.z + rz - uz;
        pos[k + 6] = q.x + rx + ux;
        pos[k + 7] = q.y + ry + uy;
        pos[k + 8] = q.z + rz + uz;
        pos[k + 9] = q.x - rx + ux;
        pos[k + 10] = q.y - ry + uy;
        pos[k + 11] = q.z - rz + uz;
        for (let j = 0; j < 4; j++) {
          col[c + j * 4] = q.c[0];
          col[c + j * 4 + 1] = q.c[1];
          col[c + j * 4 + 2] = q.c[2];
          col[c + j * 4 + 3] = al;
        }
      }
      POP.qalive = alive;
      D.mesh.updateVerticesData(B.VertexBuffer.PositionKind, pos);
      D.mesh.updateVerticesData(B.VertexBuffer.ColorKind, col);
      if (D.uvDirty) {
        D.mesh.updateVerticesData(B.VertexBuffer.UVKind, D.uv);
        D.uvDirty = false;
      }
      if (!D.shown) {
        D.mesh.setEnabled(true);
        D.shown = true;
      }
      any = true;
    } else if (D.shown) {
      D.mesh.setEnabled(false);
      D.shown = false;
    }
    POP.on = any;
  }
  const trackW = (x) => 0.73 + 0.15 * Math.sin(x * 1.28) + 0.08 * Math.cos(x * 0.82);
  const slopeX = (x) => (groundHeight(x + 0.3) - groundHeight(x - 0.3)) / 0.6;
  const edgeZ = window.courseEdgeZ || (() => -1.6);
  const zBand = (x, r, zs) => {
    const lo = trackW(x) + r + 0.08, hi = zs > 0 ? 2.1 : Math.min(1.45, -edgeZ(x) - r - 0.04);
    return [lo, Math.max(hi, 0.3)];
  };
  const BEND = 0.035, HPI = Math.PI / 2;
  const sm01 = (v) => {
    v = Math.max(0, Math.min(1, v));
    return v * v * (3 - 2 * v);
  };
  function clearLogs() {
    for (const o of FX.logs) {
      o.live = false;
      o.rest = false;
      o.m.setEnabled(false);
      o.sh.setEnabled(false);
    }
    FX.box = null;
  }
  function burst(box, idx) {
    const low = window.ClassicGame?.getQuality?.().quality === "low", cx = box.position.x, cy = box.position.y;
    if (FX.hold) {
      FX.hold.mesh.isVisible = true;
      FX.hold = null;
      FX.bt = -1;
    }
    FX.on = true;
    FX.t = 0;
    FX.wall = idx;
    FX.box = box;
    shake.t = 0;
    const G = window.ClassicGame, ap = G?.actor?.position, ax = ap ? ap.x : cx - 1, ay = ap ? ap.y : cy - 0.2;
    const dir = ax <= cx ? 1 : -1, bvx = Math.min(9, Math.abs(G?.state?.vx || 0)), hy = Math.max(-0.45, Math.min(0.45, ay - cy));
    const specs = wallLogs[idx] || [];
    const side = [1, 1, 1, 1, 1, 1, -1, -1];
    for (let i = side.length - 1; i > 0; i--) {
      const j = rnd2() * (i + 1) | 0, q = side[i];
      side[i] = side[j];
      side[j] = q;
    }
    const slotOf = FX.logs.map((o, i) => i);
    if (LOG_MIX && specs.length === 8) {
      const used = /* @__PURE__ */ new Set();
      FX.logs.forEach((o, i) => {
        for (let k = 0; k < 8; k++) if (!used.has(k) && specs[k].v === FLY_VARS[i]) {
          used.add(k);
          slotOf[i] = k;
          break;
        }
      });
    }
    FX.logs.forEach((o, i) => {
      const sp = specs[slotOf[i]];
      if (!sp) {
        o.live = false;
        o.m.setEnabled(false);
        o.sh.setEnabled(false);
        return;
      }
      const dy = sp.y - hy, near = Math.exp(-(dy * dy) / (2 * 0.16 * 0.16)), above = Math.max(0, dy) / 0.76, push2 = 0.35 + 0.65 * near;
      o.b[0] = cx + sp.x;
      o.b[1] = cy + sp.y;
      o.b[2] = sp.z;
      o.p[0] = o.b[0];
      o.p[1] = o.b[1];
      o.p[2] = o.b[2];
      o.dir = dir;
      o.bend = dir * (0.02 + 0.03 * near);
      o.d0 = o.d = BEND + (dy > 0.12 ? R(0.06, 0.12) : dy < -0.12 ? R(0.015, 0.04) : 0);
      o.vL[0] = dir * (bvx * (0.45 + 0.5 * near) + R(1.6, 2.6) * push2);
      o.vL[1] = dy > 0.12 ? R(1.4, 2.4) + 1.2 * above : R(0.9, 1.6) * push2 + 0.4;
      const land = o.b[0] + o.vL[0] * 0.45, [fLo, fHi] = zBand(land, sp.rr, -1), zs = side[i] < 0 && fHi - fLo > 0.12 ? -1 : 1;
      const zT = zs > 0 ? trackW(land) + sp.rr + R(0.2, 0.75) : -(fLo + R(0, fHi - fLo));
      const dh = Math.max(0, o.b[1] - groundHeight(o.b[0]) - sp.rr), tF = (o.vL[1] + Math.sqrt(o.vL[1] * o.vL[1] + 2 * -GRAV * dh)) / -GRAV;
      o.vL[2] = (zT - sp.z) / Math.max(0.25, tF) * R(0.8, 1);
      o.zs = zs;
      o.v[0] = 0;
      o.v[1] = 0;
      o.v[2] = 0;
      o.w[0] = R(-2.5, 2.5) * push2;
      o.w[1] = R(-2, 2);
      o.w[2] = -dir * R(3, 8) * push2;
      o.s = [sp.rr / 0.137, sp.rr / 0.137, sp.h / 0.5];
      o.r = sp.rr;
      o.h = sp.h;
      o.live = true;
      o.rest = false;
      o.shOn = false;
      o.m.rotation.set(0, 0, 0);
      o.m.position.set(o.p[0], o.p[1], o.p[2]);
      o.m.scaling.set(o.s[0], o.s[1], o.s[2]);
      o.m.setEnabled(true);
      o.sh.setEnabled(false);
    });
    FX.leaves.forEach((o, i) => {
      if (i >= (low ? 2 : 7)) {
        o.m.setEnabled(false);
        return;
      }
      o.p[0] = cx + R(-0.3, 0.3);
      o.p[1] = cy + R(0.2, 0.6);
      o.p[2] = R(-0.5, 0.5);
      o.v[0] = R(0.5, 2.5);
      o.v[1] = R(1.5, 3);
      o.v[2] = R(-0.8, 0.8);
      o.w[0] = R(-5, 5);
      o.w[1] = R(-5, 5);
      o.w[2] = R(-5, 5);
      o.s = R(0.8, 1.4);
      o.ph = R(0, 6);
      o.m.setEnabled(true);
    });
    popWall(cx, cy, low);
  }
  function placeLogShadow(o, rel) {
    const g = groundHeight(o.p[0]), hh = Math.max(0, o.p[1] - g - o.r), k = 1 - hh / 1.4;
    o.shOn = k > 0.02;
    if (!o.shOn) {
      if (o.sh.isEnabled()) o.sh.setEnabled(false);
      return;
    }
    const sx = o.p[0] + 0.04 + 0.55 * hh, gx = groundHeight(sx), yw = o.m.rotation.y - HPI, psi = yw - Math.PI * Math.round(yw / Math.PI), kk = 0.55 + 0.45 * k;
    o.sh.position.set(sx, gx + 0.022, o.p[2] - 0.03 - 0.25 * hh);
    o.sh.rotation.set(0, psi, Math.atan(slopeX(sx)));
    o.sh.scaling.set((2 * o.h * Math.abs(Math.cos(rel)) + 2 * o.r * Math.abs(Math.sin(rel)) + 0.22) * kk, 1, (2.5 * o.r + 0.1) * kk);
    if (!o.sh.isEnabled()) o.sh.setEnabled(true);
  }
  function stepFx(dt) {
    const t = FX.t += dt;
    let moving = false;
    for (const o of FX.logs) {
      if (!o.live || o.rest) continue;
      moving = true;
      if (o.d > 0) {
        o.d -= dt;
        const el = o.d0 - o.d;
        if (el > BEND) {
          o.v[1] += GRAV * 0.6 * dt;
          o.p[1] += o.v[1] * dt;
          o.m.rotation.z += -o.dir * 0.9 * dt;
        }
        o.p[0] = o.b[0] + o.bend * sm01(el / BEND);
        if (o.d <= 0) {
          o.v[0] = o.vL[0];
          o.v[1] += o.vL[1];
          o.v[2] = o.vL[2];
        }
        o.m.position.set(o.p[0], o.p[1], o.p[2]);
        continue;
      }
      o.v[1] += GRAV * dt;
      o.p[0] += o.v[0] * dt;
      o.p[1] += o.v[1] * dt;
      o.p[2] += o.v[2] * dt;
      const yw = o.m.rotation.y, yT = Math.round((yw - HPI) / Math.PI) * Math.PI + HPI, sg = Math.sin(yT) > 0 ? 1 : -1;
      const th = Math.atan(slopeX(o.p[0])), rx = o.m.rotation.x, rxT = Math.round(rx / Math.PI) * Math.PI - sg * th, rel = rx - rxT;
      const gy = groundHeight(o.p[0]) + o.h * Math.abs(Math.sin(rel)) + o.r * Math.abs(Math.cos(rel)) / Math.cos(th) + 4e-3;
      if (o.p[1] <= gy) {
        o.p[1] = gy;
        if (o.v[1] < 0) o.v[1] = -o.v[1] < 0.9 ? 0 : o.v[1] * -0.3;
        const fk = Math.exp(-1.9 * dt), fw = Math.exp(-4 * dt);
        o.v[0] *= fk;
        o.v[2] *= fk;
        o.w[0] *= fw;
        o.w[1] *= Math.exp(-8 * dt);
        const [zLo, zMax] = zBand(o.p[0], o.r, o.zs), zMin = Math.min(zLo, zMax - 0.01), az = o.p[2] * o.zs;
        if (az < zMin) o.v[2] += o.zs * 9 * dt;
        else if (az > zMax) {
          o.p[2] = o.zs * zMax;
          if (o.v[2] * o.zs > 0) o.v[2] = 0;
        }
        const vp = o.v[0] * Math.cos(yw) - o.v[2] * Math.sin(yw);
        o.w[2] += (-vp / Math.max(o.r, 0.05) - o.w[2]) * Math.min(1, 10 * dt);
        o.m.rotation.x += (rxT - rx) * Math.min(1, 9 * dt);
        o.m.rotation.y += (yT - yw) * Math.min(1, 5 * dt);
        if (Math.abs(o.v[0]) < 0.06 && Math.abs(o.v[2]) < 0.06 && o.v[1] === 0 && az >= zMin && Math.abs(yT - yw) < 0.03 && Math.abs(rel) < 0.02) {
          o.rest = true;
          o.v[0] = o.v[1] = o.v[2] = 0;
          o.w[0] = o.w[1] = o.w[2] = 0;
          o.m.rotation.x = rxT;
          o.m.rotation.y = yT;
          o.p[1] = groundHeight(o.p[0]) + o.r / Math.cos(th) + 4e-3;
        }
      } else o.w[1] += ((yT - yw) * 3 - o.w[1]) * Math.min(1, 1.5 * dt);
      o.m.position.set(o.p[0], o.p[1], o.p[2]);
      if (!o.rest) {
        o.m.rotation.x += o.w[0] * dt;
        o.m.rotation.y += o.w[1] * dt;
        o.m.rotation.z += o.w[2] * dt;
      }
      placeLogShadow(o, o.rest ? 0 : rel);
    }
    const fade = t > LIFE - 0.45 ? Math.max(0, 1 - (t - (LIFE - 0.45)) / 0.45) : 1, fs = fade * fade * (3 - 2 * fade);
    if (t < LIFE) for (const o of FX.leaves) {
      if (!o.m.isEnabled()) continue;
      o.v[1] += (-1.6 - o.v[1]) * Math.min(1, 2.2 * dt);
      o.v[0] += (0.8 - o.v[0]) * Math.min(1, 1.2 * dt);
      o.p[0] += o.v[0] * dt + Math.sin(t * 5 + o.ph) * 0.012;
      o.p[1] += o.v[1] * dt;
      o.p[2] += o.v[2] * dt;
      const gy = groundHeight(o.p[0]) + 0.05;
      if (o.p[1] < gy) {
        o.p[1] = gy;
        o.v[0] *= 0.9;
        o.v[1] = 0;
      }
      o.m.position.set(o.p[0], o.p[1], o.p[2]);
      o.m.rotation.x += o.w[0] * dt;
      o.m.rotation.z += o.w[2] * dt;
      o.m.scaling.setAll(o.s * fs);
    }
    else for (const o of FX.leaves) if (o.m.isEnabled()) o.m.setEnabled(false);
    FX.on = moving || t < LIFE;
  }
  function keepLogs(heroX) {
    if (!FX.box) return;
    if (FX.hold) {
      if (FX.bt >= 0) return;
    } else if (FX.box.isEnabled()) {
      clearLogs();
      return;
    }
    for (const o of FX.logs) {
      if (!o.live) continue;
      const vis = Math.abs(o.p[0] - heroX) < 16;
      if (o.m.isEnabled() !== vis) o.m.setEnabled(vis);
      const sv = vis && o.shOn;
      if (o.sh.isEnabled() !== sv) o.sh.setEnabled(sv);
    }
  }
  const BACK_R = 8.8, LOG_T = 0.46, BIT_T = 0.42, BIT_SPREAD = 0.2;
  const TAU = Math.PI * 2, shadowsAgain = () => {
    try {
      window.ClassicGame?.gfx?.refreshShadows?.();
    } catch {
    }
  };
  function wallBackWait(w) {
    if (w.noBack || window.ClassicGame?.prewarming || FX.box !== w.box || !FX.logs.some((o) => o.live)) {
      w.noBack = false;
      return;
    }
    FX.hold = w;
    FX.bt = -1;
    w.mesh.isVisible = false;
  }
  function wallBackStart(w) {
    const cy = w.box.position.y;
    FX.bt = 0;
    FX.on = false;
    for (const o of FX.leaves) if (o.m.isEnabled()) o.m.setEnabled(false);
    for (const o of FX.logs) {
      if (!o.live) continue;
      const r = o.m.rotation;
      o.a[0] = o.p[0];
      o.a[1] = o.p[1];
      o.a[2] = o.p[2];
      o.ra[0] = r.x;
      o.ra[1] = r.y;
      o.ra[2] = r.z;
      o.rb[0] = Math.round(r.x / TAU) * TAU;
      o.rb[1] = Math.round(r.y / TAU) * TAU;
      o.rb[2] = Math.round(r.z / TAU) * TAU;
      o.dl = Math.max(0, o.b[1] - cy + 0.45) * 0.42;
      o.rest = true;
      o.v[0] = o.v[1] = o.v[2] = 0;
      if (!o.m.isEnabled()) o.m.setEnabled(true);
    }
  }
  function stepBack(dt) {
    const w = FX.hold, t = FX.bt += dt;
    let done = true;
    for (const o of FX.logs) {
      if (!o.live) continue;
      const u = Math.max(0, Math.min(1, (t - o.dl) / LOG_T));
      if (u < 1) done = false;
      const e = u * u * (3 - 2 * u), hop = Math.sin(Math.PI * u) * (0.3 + 0.35 * Math.min(1, Math.abs(o.a[2] - o.b[2])));
      o.p[0] = o.a[0] + (o.b[0] - o.a[0]) * e;
      o.p[1] = o.a[1] + (o.b[1] - o.a[1]) * e + hop;
      o.p[2] = o.a[2] + (o.b[2] - o.a[2]) * e;
      o.m.position.set(o.p[0], o.p[1], o.p[2]);
      o.m.rotation.set(o.ra[0] + (o.rb[0] - o.ra[0]) * e, o.ra[1] + (o.rb[1] - o.ra[1]) * e, o.ra[2] + (o.rb[2] - o.ra[2]) * e);
      placeLogShadow(o, 0);
    }
    if (!done) return;
    const cx = w.box.position.x, cy = w.box.position.y, low = window.ClassicGame?.getQuality?.().quality === "low";
    w.mesh.isVisible = true;
    FX.hold = null;
    FX.bt = -1;
    clearLogs();
    shadowsAgain();
    popQuad(true, cx, cy + 0.05, -0.2, 0, 0, 0, 0.25, 0.8, 0.32, 0.22, 0, [1, 0.95, 0.8]);
    for (let i = 0, n = low ? 2 : 5; i < n; i++) popQuad(false, cx + R(-0.3, 0.3), groundHeight(cx) + R(0.05, 0.3), R(-0.6, 0.55), R(-0.5, 0.5), R(0.15, 0.5), R(-0.3, 0.3), R(0.12, 0.2), R(0.34, 0.6), R(0.22, 0.36), R(0.5, 0.9), 0, WOOD_DUST);
  }
  const showCrate = (c, on) => {
    c.box.isVisible = on;
    if (!c.kids) c.kids = c.box.getChildMeshes(false);
    for (const k of c.kids) k.isVisible = on;
  };
  function crateBackWait(c) {
    if (c.noBack || window.ClassicGame?.prewarming) {
      c.noBack = false;
      clearKept(c.box.position.x - 3);
      return;
    }
    c.bt = -1;
    c.pend = true;
    showCrate(c, false);
  }
  function crateBackStart(c) {
    const cx = c.box.position.x, cy = c.box.position.y, key = c.kind === 0 ? "paper" : c.kind === 1 ? "folder" : "env", low = window.ClassicGame?.getQuality?.().quality === "low";
    let n = 0;
    for (const S of POP.list) for (const o of S.items) if (o.on && o.keep && !o.back && Math.abs(o.p.x - cx) < 3.5) n++;
    for (let i = n, m = low ? 3 : 5; i < m; i++) {
      const h1 = Math.sin((cx + i) * 12.9898) * 43758.5453 % 1, h2 = Math.sin((cx + i) * 78.233) * 12543.21 % 1, x = cx + 0.35 + Math.abs(h1) * 1.2, z = h2 * 0.6;
      popBit(key, x, groundHeight(x) + 0.03, z, 0, 0, 0, { s: 1, c: c.kind === 1 ? FOLDER_PAL[i % 6] : [1, 1, 1], spin: 0, life: 9, keep: true });
    }
    let j = 0;
    for (const S of POP.list) for (const o of S.items) {
      if (!(o.on && o.keep && !o.back && Math.abs(o.p.x - cx) < 3.5)) continue;
      if (!o.a) {
        o.a = new V();
        o.b = new V();
      }
      o.back = true;
      o.sleep = false;
      o.vis = true;
      o.a.copyFrom(o.p);
      o.b.set(cx + (j * 7 % 5 - 2) * 0.03, cy + (j * 3 % 5 - 2) * 0.04, (j * 5 % 7 - 3) * 0.02);
      o.t = -(j * 0.381966 % 1) * BIT_SPREAD;
      o.w.set((j % 3 - 1) * 5, 6 + j % 4, (j % 5 - 2) * 3);
      j++;
    }
    c.pend = false;
    c.bt = 0;
    POP.on = true;
  }
  function crateBackEnd(c) {
    const cx = c.box.position.x, cy = c.box.position.y, low = window.ClassicGame?.getQuality?.().quality === "low";
    c.bt = -1;
    showCrate(c, true);
    shadowsAgain();
    popQuad(true, cx, cy + 0.04, -0.15, 0, 0, 0, 0.16, 0.56, 0.4, 0.2, 0, c.kind === 2 ? [1, 0.93, 0.62] : [1, 0.98, 0.9]);
    for (let i = 0, n = low ? 2 : 4; i < n; i++) popQuad(false, cx + R(-0.15, 0.15), cy + R(-0.15, 0.1), R(-0.2, 0.2), R(-0.4, 0.4), R(0.1, 0.4), R(-0.2, 0.2), R(0.08, 0.13), R(0.22, 0.38), R(0.2, 0.32), R(0.4, 0.7), 0, c.kind === 2 ? [0.96, 0.92, 0.74] : PAPER_DUST);
  }
  const crateBackCancel = (c) => {
    if (c.pend || c.bt >= 0) {
      c.pend = false;
      c.bt = -1;
      showCrate(c, true);
    }
  };
  const ICONS = {
    ball(c, x, y, r) {
      const g = c.createRadialGradient(x - r * 0.3, y - r * 0.3, 2, x, y, r);
      g.addColorStop(0, "#5fb4ff");
      g.addColorStop(1, "#0d4fb8");
      c.fillStyle = g;
      c.beginPath();
      c.arc(x, y, r, 0, 6.283);
      c.fill();
      c.strokeStyle = "#093a85";
      c.lineWidth = 4;
      c.stroke();
      c.strokeStyle = "#f6f1d8";
      c.lineWidth = 8;
      c.beginPath();
      c.moveTo(x - r * 0.9, y + r * 1);
      c.lineTo(x + r * 0.9, y + r * 1);
      c.stroke();
      c.fillStyle = "#f6f1d8";
      c.beginPath();
      c.moveTo(x + r * 1.15, y + r * 1);
      c.lineTo(x + r * 0.7, y + r * 0.7);
      c.lineTo(x + r * 0.7, y + r * 1.3);
      c.fill();
    },
    papers(c, x, y, r) {
      for (let i = 2; i >= 0; i--) {
        c.save();
        c.translate(x + (i - 1) * 8, y + (i - 1) * 4);
        c.rotate((i - 1) * 0.12);
        c.fillStyle = "#fbf6e4";
        c.strokeStyle = "#6a5a3c";
        c.lineWidth = 3;
        c.beginPath();
        c.roundRect(-r * 0.62, -r * 0.8, r * 1.24, r * 1.6, 5);
        c.fill();
        c.stroke();
        c.fillStyle = "#8d7c58";
        for (let k = 0; k < 4; k++) c.fillRect(-r * 0.4, -r * 0.5 + k * r * 0.28, r * 0.8, 4);
        c.restore();
      }
      c.fillStyle = "rgba(200,40,36,0.88)";
      c.beginPath();
      c.arc(x + r * 0.45, y + r * 0.45, r * 0.42, 0, 6.283);
      c.fill();
      c.strokeStyle = "#fbe7d0";
      c.lineWidth = 3;
      c.beginPath();
      c.arc(x + r * 0.45, y + r * 0.45, r * 0.3, 0, 6.283);
      c.stroke();
    },
    bolt(c, x, y, r) {
      c.fillStyle = "#ffcf33";
      c.strokeStyle = "#8a4a10";
      c.lineWidth = 5;
      c.lineJoin = "round";
      c.beginPath();
      c.moveTo(x + r * 0.2, y - r);
      c.lineTo(x - r * 0.7, y + r * 0.1);
      c.lineTo(x - r * 0.05, y + r * 0.1);
      c.lineTo(x - r * 0.3, y + r);
      c.lineTo(x + r * 0.75, y - r * 0.25);
      c.lineTo(x + r * 0.1, y - r * 0.25);
      c.closePath();
      c.fill();
      c.stroke();
    },
    stop(c, x, y, r) {
      c.fillStyle = "#cf2f2a";
      c.strokeStyle = "#fbefe0";
      c.lineWidth = 6;
      c.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i + 0.5) / 8 * 6.283;
        c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = "#fbefe0";
      c.fillRect(x - r * 0.55, y - r * 0.12, r * 1.1, r * 0.24);
    },
    retry(c, x, y, r) {
      const R2 = r * 0.68, a1 = 0.75, a2 = 5.35, G = "#2f9a46";
      c.strokeStyle = G;
      c.fillStyle = G;
      c.lineWidth = 13;
      c.lineCap = "round";
      c.lineJoin = "round";
      c.beginPath();
      c.arc(x, y, R2, a1, a2);
      c.stroke();
      const ex = x + Math.cos(a2) * R2, ey = y + Math.sin(a2) * R2, tx = -Math.sin(a2), ty = Math.cos(a2), nx = Math.cos(a2), ny = Math.sin(a2), hl = r * 0.62, hw = r * 0.5;
      c.beginPath();
      c.moveTo(ex + tx * hl, ey + ty * hl);
      c.lineTo(ex + nx * hw, ey + ny * hw);
      c.lineTo(ex - nx * hw, ey - ny * hw);
      c.closePath();
      c.fill();
      c.lineWidth = 5;
      c.stroke();
    },
    flag(c, x, y, r) {
      c.strokeStyle = "#5a3a1c";
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(x - r * 0.6, y + r);
      c.lineTo(x - r * 0.6, y - r);
      c.stroke();
      const w = r * 1.5, h = r * 1;
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
        c.fillStyle = (i + j) % 2 ? "#23201a" : "#fbf6e4";
        c.fillRect(x - r * 0.6 + i * w / 4, y - r + j * h / 3, w / 4, h / 3);
      }
      c.strokeStyle = "#23201a";
      c.lineWidth = 3;
      c.strokeRect(x - r * 0.6, y - r, w, h);
    },
    talk(c, x, y, r) {
      c.fillStyle = "#2a9d9d";
      c.strokeStyle = "#0e5656";
      c.lineWidth = 4;
      c.beginPath();
      c.roundRect(x - r, y - r * 0.9, r * 1.35, r * 0.95, 10);
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(x - r * 0.5, y + r * 0.05);
      c.lineTo(x - r * 0.7, y + r * 0.4);
      c.lineTo(x - r * 0.2, y + r * 0.05);
      c.fill();
      c.fillStyle = "#f2b83a";
      c.strokeStyle = "#8a5a10";
      c.beginPath();
      c.roundRect(x - r * 0.35, y - r * 0.15, r * 1.35, r * 0.95, 10);
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(x + r * 0.7, y + r * 0.75);
      c.lineTo(x + r * 0.9, y + r * 1.1);
      c.lineTo(x + r * 0.4, y + r * 0.75);
      c.fill();
      c.fillStyle = "#fbf6e4";
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.arc(x + r * 0.05 + i * r * 0.38, y + r * 0.33, 5, 0, 6.283);
        c.fill();
      }
    },
    letter(c, x, y, r) {
      const w = r * 1.9, h = r * 1.3, x0 = x - w / 2, y0 = y - h / 2 + r * 0.05;
      c.lineJoin = "round";
      c.lineCap = "round";
      c.fillStyle = "#fbf3dc";
      c.strokeStyle = "#6a4a22";
      c.lineWidth = 5;
      c.beginPath();
      c.roundRect(x0, y0, w, h, 9);
      c.fill();
      c.stroke();
      c.strokeStyle = "rgba(106,74,34,0.55)";
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(x0 + 6, y0 + h - 6);
      c.lineTo(x - r * 0.2, y + r * 0.05);
      c.moveTo(x0 + w - 6, y0 + h - 6);
      c.lineTo(x + r * 0.2, y + r * 0.05);
      c.stroke();
      c.fillStyle = "#f1e2bb";
      c.strokeStyle = "#6a4a22";
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(x0 + 5, y0 + 5);
      c.quadraticCurveTo(x, y0 + h * 0.78, x0 + w - 5, y0 + 5);
      c.closePath();
      c.fill();
      c.stroke();
      const sx = x, sy = y0 + h * 0.56, g = c.createRadialGradient(sx - 4, sy - 4, 2, sx, sy, r * 0.36);
      g.addColorStop(0, "#e8564a");
      g.addColorStop(1, "#a3221c");
      c.fillStyle = g;
      c.beginPath();
      for (let i = 0; i <= 24; i++) {
        const a = i / 24 * 6.283, rr = r * 0.34 * (1 + 0.07 * Math.sin(a * 5));
        c.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr);
      }
      c.fill();
      c.strokeStyle = "rgba(255,214,190,0.8)";
      c.lineWidth = 3;
      c.beginPath();
      c.arc(sx, sy, r * 0.2, 0, 6.283);
      c.stroke();
    }
  };
  function signTexture(name, def) {
    return tex(name, 640, 340, (c) => {
      c.scale(1.25, 1.25);
      const w = 512, h = 272;
      drawWood(c, w, h, "#f3dca6");
      c.fillStyle = "rgba(255,238,190,0.42)";
      c.fillRect(0, 0, w, h);
      const vg = c.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.62);
      vg.addColorStop(0, "rgba(255,244,210,0.10)");
      vg.addColorStop(1, "rgba(120,80,36,0.16)");
      c.fillStyle = vg;
      c.fillRect(0, 0, w, h);
      c.strokeStyle = "rgba(58,34,16,0.92)";
      c.lineWidth = 14;
      c.beginPath();
      c.roundRect(10, 10, w - 20, h - 20, 22);
      c.stroke();
      c.strokeStyle = "rgba(255,226,170,0.75)";
      c.lineWidth = 3;
      c.beginPath();
      c.roundRect(19, 19, w - 38, h - 38, 16);
      c.stroke();
      c.strokeStyle = "rgba(90,56,24,0.7)";
      c.lineWidth = 2.5;
      c.beginPath();
      c.roundRect(30, 30, w - 60, h - 60, 12);
      c.stroke();
      c.save();
      c.translate(w / 2, 17);
      c.rotate(Math.PI / 4);
      c.fillStyle = "#e9b43c";
      c.strokeStyle = "#5a3a16";
      c.lineWidth = 3;
      c.fillRect(-11, -11, 22, 22);
      c.strokeRect(-11, -11, 22, 22);
      c.restore();
      const hasIcon = !!def.ic, tx0 = hasIcon ? 172 : 36, tw = w - tx0 - 30, lines = def.t.split("\n");
      if (hasIcon) {
        c.fillStyle = "rgba(255,248,226,0.7)";
        c.beginPath();
        c.arc(90, h / 2 + 4, 58, 0, 6.283);
        c.fill();
        c.strokeStyle = "rgba(90,56,24,0.55)";
        c.lineWidth = 3;
        c.stroke();
        ICONS[def.ic](c, 90, h / 2 + 4, 39);
      }
      let fs = lines.length > 3 ? 46 : lines.length > 2 ? 54 : 66;
      c.font = `bold ${fs}px Georgia, 'Times New Roman', serif`;
      while (Math.max(...lines.map((l) => c.measureText(l).width)) > tw && fs > 22) {
        fs -= 2;
        c.font = `bold ${fs}px Georgia, 'Times New Roman', serif`;
      }
      c.textAlign = "center";
      c.textBaseline = "middle";
      lines.forEach((ln, i) => {
        const yy = h / 2 + 6 + (i - (lines.length - 1) / 2) * (fs + 4), xx = tx0 + tw / 2;
        c.fillStyle = "rgba(255,240,200,0.6)";
        c.fillText(ln, xx + 2, yy + 2);
        c.fillStyle = "#1f0f04";
        c.fillText(ln, xx, yy);
      });
    }, true);
  }
  const signsAnim = [];
  function buildSign(x, z, def, i) {
    const SR = mulberry(i * 7919 + 17), gy = groundHeight(x), W = 1.52 * (0.95 + 0.1 * SR()), Hh = 0.82 * (0.94 + 0.12 * SR()), yc = 1.2 + (SR() - 0.5) * 0.06, zb = -0.1, sb = mb();
    const wd = scl(PAL.woodDark, 0.9 + 0.2 * SR());
    roundedBox(sb, tfm([0, yc, zb]), [W, Hh, 0.07], 0.03, { grain: 0, color: [1, 0.96, 0.9] });
    for (const sx of [-1, 1]) roundedBox(sb, tfm([sx * 0.52, yc + Hh / 2 + 0.03, zb]), [0.03, 0.08, 0.03], 0.01, { color: [0.2, 0.18, 0.16], lite: true });
    const signMat = mat("kit-sign-m-" + i, signTexture("kit-sign-t-" + i, def), 0.03);
    signMat.emissiveColor = new B.Color3(0.22, 0.19, 0.14);
    const board = toMesh("chalet-kit-sign-board-" + i, sb, signMat, [x, gy, z]);
    const P = board.getVerticesData(B.VertexBuffer.PositionKind), U = [];
    for (let k = 0; k < P.length / 3; k++) U.push(0.5 + P[k * 3] / W, 0.5 + (P[k * 3 + 1] - yc) / Hh);
    board.setVerticesData(B.VertexBuffer.UVKind, U);
    board.setPivotPoint(new V(0, yc + Hh / 2 + 0.05, zb));
    reg(board);
    signsAnim.push({ mesh: board, ph: i * 1.3, x, rz0: (SR() - 0.5) * 0.04 });
    const pb = mb(), ps = mb(), TOP = 1.74;
    pole(pb, [0, 0, 0], TOP, 0.055 * (0.92 + 0.16 * SR()), { color: wd });
    roundedBox(pb, tfm([0, 0.5, 0]), [0.14, 0.1, 0.14], 0.03, { color: wd, lite: true });
    roundedBox(pb, tfm([0, TOP - 0.02, -0.04]), [Math.max(1.85, W + 0.3), 0.09, 0.13], 0.035, { grain: 0, color: wd });
    for (const sx of [-1, 1]) roundedBox(pb, tfm([sx * 0.26, TOP - 0.16, -0.04], 0, 0, sx * 0.7), [0.05, 0.38, 0.05], 0.02, { grain: 1, color: wd, lite: true });
    stone(pb, tfm([0, TOP + 0.06, -0.04]), 0.07, 0.06, 0.07, { base: [0.92, 0.72, 0.28], light: [0.98, 0.84, 0.44], moss: 0, sub: 2 });
    {
      const a0 = SR() * 6.28, ns = 3;
      for (let k = 0; k < ns; k++) {
        const a = a0 + k / ns * 6.28 + (SR() - 0.5) * 0.8, rr = 0.15 + 0.05 * SR(), s = 0.6 + 0.45 * SR();
        stone(ps, tfm([Math.cos(a) * rr, 0.02, Math.sin(a) * rr], 0, rnd() * 3, 0), 0.13 * s, 0.1 * s * (0.8 + 0.4 * SR()), 0.1 * s);
      }
    }
    reg(toMesh("chalet-kit-sign-stones-" + i, ps, stoneM, [x, gy, z]));
    const post = reg(toMesh("chalet-kit-sign-post-" + i, pb, woodM, [x, gy, z]));
    post.rotation.z = (SR() - 0.5) * 0.03;
    return [board, post];
  }
  const lanterns = [];
  const bannerMats = {};
  function bannerMat(key, base, base2, trim) {
    if (bannerMats[key]) return bannerMats[key];
    const t = tex("kit-banner-" + key, 256, 512, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, base);
      g.addColorStop(1, base2);
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 22) {
        const gr = c.createLinearGradient(x, 0, x + 22, 0);
        gr.addColorStop(0, "rgba(0,0,0,0.07)");
        gr.addColorStop(0.5, "rgba(255,240,220,0.06)");
        gr.addColorStop(1, "rgba(0,0,0,0.07)");
        c.fillStyle = gr;
        c.fillRect(x, 0, 22, h);
      }
      for (let y = 0; y < h; y += 3) {
        c.fillStyle = `rgba(40,16,8,${0.05 + 0.04 * (y * 7 % 5) / 5})`;
        c.fillRect(0, y, w, 1);
      }
      for (let x = 0; x < w; x += 3) {
        c.fillStyle = `rgba(255,240,220,${0.03 + 0.03 * (x * 3 % 4) / 4})`;
        c.fillRect(x, 0, 1, h);
      }
      for (let i = 0; i < 260; i++) {
        c.fillStyle = `rgba(${rnd() < 0.5 ? "0,0,0" : "255,245,225"},0.05)`;
        c.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 6 + rnd() * 18);
      }
      const edge = (inset, lw) => {
        c.lineWidth = lw;
        c.beginPath();
        c.moveTo(inset, inset);
        c.lineTo(w - inset, inset);
        c.lineTo(w - inset, h * 0.72 - inset * 0.3);
        c.lineTo(w / 2, h * 0.6 - inset * 0.3);
        c.lineTo(inset, h * 0.72 - inset * 0.3);
        c.closePath();
        c.stroke();
      };
      c.strokeStyle = trim;
      edge(14, 6);
      edge(30, 2.5);
      c.strokeStyle = "rgba(255,244,207,0.85)";
      c.lineWidth = 2;
      c.beginPath();
      for (let x = 22; x <= w - 22; x += 8) c.lineTo(x, 22 + (x / 8 % 2 ? 4 : -4));
      c.stroke();
      for (const sx of [22, w - 22]) {
        c.beginPath();
        for (let y = 26; y < h * 0.66; y += 8) c.lineTo(sx + (y / 8 % 2 ? 4 : -4), y);
        c.stroke();
      }
      const cx = w / 2, cy = h * 0.3;
      c.fillStyle = "#fff4cf";
      c.beginPath();
      c.arc(cx, cy, 52, 0, 6.283);
      c.fill();
      c.strokeStyle = trim;
      c.lineWidth = 5;
      c.stroke();
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(cx, cy, 44, 0, 6.283);
      c.stroke();
      for (let k = 0; k < 8; k++) {
        const a = k / 8 * 6.283 + 0.2;
        c.save();
        c.translate(cx, cy);
        c.rotate(a);
        const pg = c.createLinearGradient(0, 0, 34, 0);
        pg.addColorStop(0, "#d8d4c4");
        pg.addColorStop(1, "#ffffff");
        c.fillStyle = pg;
        c.strokeStyle = "rgba(90,90,80,0.6)";
        c.lineWidth = 1.2;
        c.beginPath();
        c.ellipse(19, 0, 17, 7 - k % 2, 0, 0, 6.283);
        c.fill();
        c.stroke();
        c.restore();
      }
      for (let k = 0; k < 9; k++) {
        const a = k / 9 * 6.283;
        c.fillStyle = k % 2 ? "#e2b23a" : "#c99a2a";
        c.beginPath();
        c.arc(cx + Math.cos(a) * 6, cy + Math.sin(a) * 6, 4, 0, 6.283);
        c.fill();
      }
      c.fillStyle = trim;
      c.fillRect(0, 0, w, 10);
      c.strokeStyle = trim;
      c.lineWidth = 3;
      for (let x = 4; x < w; x += 7) {
        const yb = h * 0.72 - Math.abs(x - w / 2) / (w / 2) * 0 - (1 - Math.abs(x - w / 2) / (w / 2)) * h * 0.12;
        c.beginPath();
        c.moveTo(x, yb - 6);
        c.lineTo(x + 1, yb + 18);
        c.stroke();
      }
    }, true);
    const m = new B.StandardMaterial("kit-banner-m-" + key, scene);
    m.diffuseTexture = t;
    m.specularColor = B.Color3.Black();
    m.backFaceCulling = false;
    m.twoSidedLighting = true;
    m.emissiveColor = new B.Color3(0.28, 0.2, 0.16);
    if (window.MPSurface) window.MPSurface.attach(B, m, { id: 0.8, far: 14, scale: [2, 9, 3, 2], bump: [1, 0.35, 1, 1], color: [0.2, 0.08, 0.2, 0.2] });
    return bannerMats[key] = m;
  }
  function mushrooms(b, tfBase, spots) {
    for (const [dx, dz, s] of spots) {
      const tf = tfBase.multiply(M.Translation(dx, 0, dz));
      const stem = [{ z: 0, r: 0.012 * s, c: [0.95, 0.9, 0.78] }, { z: 0.03 * s, r: 0.02 * s, c: [0.97, 0.93, 0.82] }, { z: 0.07 * s, r: 0.016 * s, c: [0.95, 0.9, 0.78] }];
      lathe(b, M.RotationX(-Math.PI / 2).multiply(tf), stem, 8, { wob: 0 });
      const cap = [];
      for (let i = 0; i <= 6; i++) {
        const a = i / 6 * Math.PI / 2;
        cap.push({ z: 0.065 * s + Math.sin(a) * 0.032 * s, r: Math.cos(a) * 0.052 * s, c: i < 5 ? [0.78, 0.3, 0.2] : [0.96, 0.84, 0.66] });
      }
      lathe(b, M.RotationX(-Math.PI / 2).multiply(tf), cap, 10, { wob: 0 });
    }
  }
  const RED = [0.8, 0.26, 0.18], GOLD = [0.96, 0.74, 0.26];
  function buildCheckpoint(cp, i) {
    const x = cp.position.x, gy = groundHeight(x), z = 0.95;
    const b = mb(), sb = mb(), H = 1.9;
    for (const [dx, dz, s, ry] of [[0, 0, 1.15, 0.3], [-0.2, 0.08, 0.75, 1.2], [0.2, -0.05, 0.8, 2.1], [0.05, 0.2, 0.6, 0.5], [-0.05, -0.18, 0.55, 2.6]])
      stone(sb, tfm([dx, 0.02, dz], 0, ry, 0), 0.2 * s, 0.14 * s, 0.17 * s);
    carvedPole(b, [0, 0.12, 0], H, 0.062, RED, GOLD, 6, PAL.woodLight);
    stone(b, tfm([0, H + 0.22, 0]), 0.1, 0.1, 0.1, { base: GOLD, light: [1, 0.88, 0.5], moss: 0, sub: 2 });
    roundedBox(b, tfm([0.3, H - 0.18, 0]), [0.72, 0.055, 0.055], 0.02, { grain: 0, color: PAL.woodDark });
    roundedBox(b, tfm([-0.26, 1.45, 0]), [0.04, 0.34, 0.04], 0.018, { grain: 1, color: PAL.woodDark });
    roundedBox(b, tfm([-0.26, 1.77, 0]), [0.04, 0.2, 0.04], 0.018, { grain: 1, color: PAL.woodDark });
    roundedBox(b, tfm([-0.13, 1.8, 0]), [0.3, 0.04, 0.04], 0.018, { grain: 0, color: PAL.woodDark });
    mushrooms(b, M.Identity(), [[-0.34, -0.06, 1.2], [-0.42, 0.04, 0.8], [0.36, -0.14, 1], [0.3, 0.12, 0.7]]);
    const body = reg(toMesh("chalet-kit-checkpoint-" + i, b, woodM, [x, gy, z]));
    const built_stones = reg(toMesh("chalet-kit-checkpoint-stones-" + i, sb, stoneM, [x, gy, z]));
    const lf = mb();
    roundedBox(lf, tfm([-0.26, 1.26, 0]), [0.16, 0.034, 0.16], 0.014, { color: PAL.woodDark });
    roundedBox(lf, tfm([-0.26, 1.58, 0]), [0.18, 0.04, 0.18], 0.016, { color: PAL.woodDark });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) roundedBox(lf, tfm([-0.26 + sx * 0.07, 1.42, sz * 0.07]), [0.022, 0.32, 0.022], 9e-3, { grain: 1, color: PAL.woodDark });
    const frame = reg(toMesh("chalet-kit-checkpoint-lantern-frame-" + i, lf, woodM, [x, gy, z]));
    const gl = mb();
    stone(gl, tfm([-0.26, 1.42, 0]), 0.065, 0.11, 0.065, { base: [1, 1, 1], light: [1, 1, 1], moss: 0, sub: 2 });
    const glow = toMesh("kit-checkpoint-glow-" + i, gl, flameM.clone("kit-glow-m-" + i), [x, gy, z]);
    glow.material.disableLighting = true;
    glow.material.emissiveColor = new B.Color3(0.5, 0.42, 0.28);
    const halo = addHalo("kit-cp-halo-" + i, x - 0.26 * 1.25, gy + 1.42 * 1.25, z - 0.15, 1.1, cp);
    lanterns.push({ mesh: glow, cp, halo });
    const fl = makeFlag("kit-checkpoint-banner-" + i, [x, gy, z], 0.5, 1, bannerMat("cp", "#e0502e", "#a42a1a", "#f6c444"), { off: [0.09, H - 0.19], nx: 6, ny: 12, tail: 0.22, ph: i * 1.7, amp: 0.085 });
    for (const m of [body, frame, glow, fl.mesh, built_stones]) {
      m.scaling.setAll(1.25);
      m.computeWorldMatrix(true);
      m.refreshBoundingInfo();
    }
    cp.isVisible = false;
    return [body, frame, glow, fl.mesh];
  }
  function diamondFinial(b, pos, r, h, col) {
    const prof = [], n = 9;
    for (let i = 0; i <= n; i++) {
      const t = i / n, sh = Math.pow(Math.sin(Math.PI * t), 0.75);
      prof.push({ z: t * h, r: Math.max(4e-3, r * sh), c: scl(col, 0.82 + 0.3 * t) });
    }
    lathe(b, tfm(pos, -Math.PI / 2, 0, 0), prof, 10, { wob: 0, uvK: 1 });
  }
  function petals(b, x, y, z, r, col, ph = 0) {
    const n = col[0] > 0.9 && col[1] > 0.9 ? 8 : 5, tl = 0.7, Nn = [0, Math.cos(tl), -Math.sin(tl)], Vv = [0, Math.sin(tl), Math.cos(tl)];
    for (let k = 0; k < n; k++) {
      const a = k / n * 6.283 + ph, ca = Math.cos(a), sa = Math.sin(a), d = [ca, Vv[1] * sa, Vv[2] * sa], p = [-sa, Vv[1] * ca, Vv[2] * ca];
      const L = r * (n > 5 ? 0.46 : 0.55), Wd = r * (n > 5 ? 0.17 : 0.32), c = [x + d[0] * r * 0.55, y + d[1] * r * 0.55, z + d[2] * r * 0.55];
      const kol = 0.9 + 0.12 * Math.sin(k * 2.4 + ph * 3), nrm = (u, q) => [0, 1, 2].map((e) => Nn[e] + d[e] * (1.15 * u - 0.75) - p[e] * 0.55 * q), hc = r * 0.17 * kol;
      const ctr = push(b, M.Identity(), [c[0] + Nn[0] * hc, c[1] + Nn[1] * hc, c[2] + Nn[2] * hc], nrm(0.5, 0), scl(col, 0.86 * kol), [0.5, 0.5]), ring = [];
      for (let g = 0; g < 8; g++) {
        const t = g / 8 * 6.283, u = 0.5 + 0.5 * Math.cos(t), cu = r * (0.27 * Math.sin(u * 2.3) * kol + 0.05 * Math.abs(Math.sin(t))), k2 = (0.5 + 0.62 * Math.sqrt(u)) * kol;
        ring.push(push(b, M.Identity(), [c[0] + d[0] * Math.cos(t) * L + p[0] * Math.sin(t) * Wd + Nn[0] * cu, c[1] + d[1] * Math.cos(t) * L + p[1] * Math.sin(t) * Wd + Nn[1] * cu, c[2] + d[2] * Math.cos(t) * L + p[2] * Math.sin(t) * Wd + Nn[2] * cu], nrm(u, Math.sin(t)), scl(col, Math.min(1.15, k2)), [0.5, 0.5]));
      }
      for (let g = 0; g < 8; g++) tri(b, ctr, ring[g], ring[(g + 1) % 8]);
    }
    stone(b, tfm([x + Nn[0] * r * 0.08, y + Nn[1] * r * 0.08, z + Nn[2] * r * 0.08]), r * 0.24, r * 0.16, r * 0.24, { base: [0.95, 0.72, 0.2], light: [1, 0.88, 0.45], moss: 0, sub: 1 });
  }
  function softBloom(b, x, y, z, r, col) {
    rnd();
    petals(b, x, y, z, r * 1.5, col, x * 7);
  }
  function planter(b, wb, cx, cz, w, ph) {
    const D = 0.26, Hh = 0.2, y = 0.15;
    roundedBox(wb, tfm([cx, y, cz]), [w, Hh, D], 0.025, { grain: 0, color: jig(PAL.wood, 0.2) });
    roundedBox(wb, tfm([cx, y + Hh / 2, cz]), [w + 0.03, 0.03, D + 0.03], 0.012, { grain: 0, color: PAL.woodDark, lite: true });
    for (const sx of [-1, 1]) roundedBox(wb, tfm([cx + sx * (w / 2 - 0.05), 0.04, cz]), [0.06, 0.08, D - 0.04], 0.02, { grain: 1, color: PAL.woodDark, lite: true });
    const cols = [[0.92, 0.26, 0.2], [0.98, 0.8, 0.26], [0.97, 0.96, 0.9], [0.72, 0.38, 0.82], [0.95, 0.52, 0.66]];
    for (let k = 0; k < 4; k++) {
      const ry0 = rnd() * 3;
      rnd();
      for (let j = 0; j < 6; j++) blade(b, tfm([cx + (k - 1.5) * w * 0.26, y + Hh / 2, cz], 0, ry0 + j * 1.047, 0), 0.11 + 0.03 * (j % 2), 0.03, 0.9 + 0.2 * (j % 3), -0.5, [0.24, 0.42, 0.18], [0.44, 0.62, 0.28], { n: 4 });
    }
    for (let k = 0; k < 7; k++) blade(b, tfm([cx + (rnd() - 0.5) * w * 0.9, y + Hh / 2, cz + (rnd() - 0.5) * 0.14], 0, rnd() * 6.28, 0), 0.16 + rnd() * 0.12, 0.016, 0.2 + rnd() * 0.5, 0.3, [0.28, 0.46, 0.2], [0.46, 0.64, 0.3], { n: 4 });
    for (let k = 0; k < 6; k++) {
      const fx = cx + (k - 2.5) * w * 0.17 + (rnd() - 0.5) * 0.05, fz = cz + (rnd() - 0.5) * 0.1, fh = 0.1 + rnd() * 0.12;
      blade(b, tfm([fx, y + Hh / 2, fz]), fh, 6e-3, 0, 0, [0.28, 0.46, 0.2], [0.38, 0.54, 0.26], { n: 2 });
      softBloom(b, fx, y + Hh / 2 + fh + 0.01, fz, 0.036 + rnd() * 0.016, cols[(k + ph) % 5]);
    }
  }
  let gateLamp = null;
  function buildGate(fin) {
    const x = fin.position.x, gy = groundHeight(x);
    const b = mb(), sb = mb(), HX = 0.78, HZ = 0.98, H = 2.15;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      carvedPole(b, [sx * HX, 0, sz * HZ], H, 0.078, PAL.woodDark, [0.64, 0.26, 0.18], 5, GOLD);
      diamondFinial(b, [sx * HX, H + 0, sz * HZ], 0.075, 0.26, GOLD);
      stone(sb, tfm([sx * HX, 0, sz * HZ], 0, rnd() * 3, 0), 0.2, 0.12, 0.18, {});
      stone(sb, tfm([sx * (HX + 0.16), 0, sz * (HZ - 0.08)], 0, rnd() * 3, 0), 0.11, 0.08, 0.1, {});
    }
    for (const sz of [-1, 1]) roundedBox(b, tfm([0, H - 0.1, sz * HZ]), [2 * HX + 0.4, 0.17, 0.15], 0.05, { grain: 0, color: PAL.wood });
    for (const sx of [-1, 1]) roundedBox(b, tfm([sx * HX, H - 0.1, 0]), [0.15, 0.17, 2 * HZ + 0.1], 0.05, { grain: 2, color: PAL.wood });
    roundedBox(b, tfm([0, H + 0.43, 0]), [2 * HX + 0.55, 0.1, 0.13], 0.04, { grain: 0, color: PAL.woodDark });
    for (const sx of [-1, 1]) diamondFinial(b, [sx * (HX + 0.3), H + 0.46, 0], 0.06, 0.22, GOLD);
    {
      const rise = 0.48, rh = HZ + 0.32, ang = Math.atan(rise / rh), ln = Math.hypot(rh, rise);
      for (const sd of [-1, 1]) for (let r = 0; r < 4; r++) {
        const t = (r + 0.5) / 4;
        roundedBox(b, tfm([0, H - 0.05 + rise * t + 0.012 * (r % 2), sd * rh * (1 - t)], sd * ang, 0, 0), [2 * HX + 0.5, 0.05, ln / 4 + 0.07], 0.02, { grain: 0, color: PAL.woodDark });
      }
      const SR = 6, SN = 8, SW = (2 * HX + 0.5) / SN;
      for (const sd of [-1, 1]) for (let r = 0; r < SR; r++) {
        const t = (r + 0.5) / SR, cnt = r % 2 ? SN - 1 : SN, x0 = -(2 * HX + 0.5) / 2 + SW / 2 + (r % 2 ? SW / 2 : 0);
        for (let k = 0; k < cnt; k++) {
          const tone = 0.78 + 0.36 * rnd(), warm = rnd() < 0.3 ? [0.66, 0.4, 0.24] : PAL.wood;
          roundedBox(
            b,
            tfm([x0 + k * SW + (rnd() - 0.5) * 0.02, H - 0.05 + rise * t + 0.05 + 6e-3 * (rnd() - 0.5), sd * rh * (1 - t)], sd * (ang + (rnd() - 0.5) * 0.05), 0, (rnd() - 0.5) * 0.04),
            [SW * 0.94, 0.022, ln / SR * 1.75],
            0.01,
            { grain: 2, lite: true, color: scl(warm, tone) }
          );
        }
      }
    }
    for (const sx of [-1, 1]) {
      pole(b, [sx * HX, H + 0.1, -HZ], 1, 0.02, { color: PAL.woodDark });
      roundedBox(b, tfm([sx * HX + sx * 0.17, H + 1.02, -HZ]), [0.36, 0.028, 0.028], 0.01, { grain: 0, color: PAL.woodDark, lite: true });
    }
    const body = reg(toMesh("chalet-kit-gate", b, woodM, [x, gy, 0]));
    reg(toMesh("chalet-kit-gate-stones", sb, stoneM, [x, gy, 0]));
    const BW = 1.36, BH = 0.58, byc = H - 0.64, bz = -HZ - 0.06, gb = mb();
    roundedBox(gb, tfm([0, byc, bz]), [BW, BH, 0.09], 0.04, { grain: 0, color: [1, 0.96, 0.9] });
    for (const sx of [-1, 1]) roundedBox(gb, tfm([sx * 0.5, byc + BH / 2 + 0.08, bz]), [0.022, 0.17, 0.022], 8e-3, { color: [0.2, 0.18, 0.16], lite: true });
    const tz = tex("kit-banner-fin", 512, 226, (c, w, h) => {
      drawWood(c, w, h, "#e6c78e");
      const vg = c.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.62);
      vg.addColorStop(0, "rgba(255,240,200,0.14)");
      vg.addColorStop(1, "rgba(70,40,16,0.4)");
      c.fillStyle = vg;
      c.fillRect(0, 0, w, h);
      c.strokeStyle = "rgba(58,34,16,0.95)";
      c.lineWidth = 14;
      c.beginPath();
      c.roundRect(10, 10, w - 20, h - 20, 24);
      c.stroke();
      c.strokeStyle = "rgba(255,226,170,0.8)";
      c.lineWidth = 3;
      c.beginPath();
      c.roundRect(20, 20, w - 40, h - 40, 16);
      c.stroke();
      c.save();
      c.translate(w / 2, 17);
      c.rotate(Math.PI / 4);
      c.fillStyle = "#e9b43c";
      c.strokeStyle = "#5a3a16";
      c.lineWidth = 3;
      c.fillRect(-11, -11, 22, 22);
      c.strokeRect(-11, -11, 22, 22);
      c.restore();
      for (const dx of [46, w - 46]) {
        c.save();
        c.translate(dx, h / 2 + 4);
        c.rotate(Math.PI / 4);
        c.fillStyle = "#e9b43c";
        c.strokeStyle = "#5a3a16";
        c.lineWidth = 3;
        c.fillRect(-9, -9, 18, 18);
        c.strokeRect(-9, -9, 18, 18);
        c.restore();
      }
      c.font = "bold 150px Georgia, 'Times New Roman', serif";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.lineJoin = "round";
      c.fillStyle = "rgba(40,20,6,0.55)";
      c.fillText("ZIEL", w / 2 + 5, h / 2 + 12);
      c.strokeStyle = "#4a280c";
      c.lineWidth = 12;
      c.strokeText("ZIEL", w / 2, h / 2 + 6);
      const g = c.createLinearGradient(0, 40, 0, h - 40);
      g.addColorStop(0, "#ffe27a");
      g.addColorStop(1, "#e0a020");
      c.fillStyle = g;
      c.fillText("ZIEL", w / 2, h / 2 + 6);
    }, true);
    const sign = toMesh("chalet-kit-gate-sign", gb, mat("kit-gate-sign-m", tz, 0.05), [x, gy, 0]);
    {
      const P = sign.getVerticesData(B.VertexBuffer.PositionKind), U = [];
      for (let k = 0; k < P.length / 3; k++) U.push(0.5 + P[k * 3] / BW, 0.5 + (P[k * 3 + 1] - byc) / BH);
      sign.setVerticesData(B.VertexBuffer.UVKind, U);
    }
    sign.setPivotPoint(new V(0, byc + BH / 2 + 0.16, bz));
    reg(sign);
    signsAnim.push({ mesh: sign, ph: 0.6, x, small: true });
    const gg = mb();
    garland(gg, [-HX, H + 0.04, -HZ - 0.1], [HX, H + 0.04, -HZ - 0.1], 0.3, 9, [[0.84, 0.28, 0.2], [0.97, 0.78, 0.28], [0.2, 0.62, 0.62], [0.97, 0.94, 0.82], [0.58, 0.4, 0.72]], 0.17);
    reg(toMesh("chalet-kit-gate-garland", gg, plantM, [x, gy, 0]));
    const pm = [bannerMat("gl", "#1f9a9c", "#10686c", "#f6c444"), bannerMat("gr", "#e0502e", "#a42a1a", "#f6c444")];
    for (const [k, sx] of [-1, 1].entries()) makeFlag("kit-gate-pennant-" + k, [x, gy, -HZ], 0.34, 0.6, pm[k], { off: [sx > 0 ? sx * HX + 0.035 : sx * HX - 0.375, H + 1], hoist: sx < 0, nx: 6, ny: 14, tail: 0.18, ph: k * 2.1 + 0.4, amp: 0.07 });
    const lf = mb();
    for (const sx of [-1, 1]) {
      roundedBox(lf, tfm([sx * HX, 1.62, -HZ - 0.22]), [0.04, 0.04, 0.4], 0.016, { grain: 2, color: PAL.woodDark });
      roundedBox(lf, tfm([sx * HX, 1.3, -HZ - 0.4]), [0.17, 0.034, 0.17], 0.014, { color: PAL.woodDark });
      roundedBox(lf, tfm([sx * HX, 1.62, -HZ - 0.4]), [0.19, 0.04, 0.19], 0.016, { color: PAL.woodDark });
      for (const a of [-1, 1]) for (const c of [-1, 1]) roundedBox(lf, tfm([sx * HX + a * 0.07, 1.46, -HZ - 0.4 + c * 0.07]), [0.022, 0.34, 0.022], 9e-3, { grain: 1, color: PAL.woodDark });
    }
    const frame = reg(toMesh("chalet-kit-gate-lanterns", lf, woodM, [x, gy, 0]));
    const gl = mb();
    for (const sx of [-1, 1]) stone(gl, tfm([sx * HX, 1.46, -HZ - 0.4]), 0.065, 0.11, 0.065, { base: [1, 1, 1], light: [1, 1, 1], moss: 0, sub: 2 });
    const glow = toMesh("kit-gate-glow", gl, flameM.clone("kit-gate-glow-m"), [x, gy, 0]);
    glow.material.disableLighting = true;
    glow.material.emissiveColor = new B.Color3(1, 0.84, 0.5);
    for (const sx of [-1, 1]) {
      addHalo("kit-gate-halo-" + sx, x + sx * HX, gy + 1.46, -HZ - 0.5, 1.2, null);
      halos[halos.length - 1].gate = true;
    }
    gateLamp = { mesh: glow, x, y: gy, z: -HZ - 0.4 };
    const fb = mb(), wb = mb();
    for (const sx of [-1, 1]) {
      planter(fb, wb, sx * HX + sx * 0.02, -HZ - 0.3, 0.72, sx > 0 ? 0 : 2);
      planter(fb, wb, sx * HX + sx * 0.02, HZ + 0.3, 0.6, sx > 0 ? 1 : 3);
    }
    reg(toMesh("chalet-kit-gate-flowers", fb, plantM, [x, gy, 0]));
    reg(toMesh("chalet-kit-gate-planters", wb, woodM, [x, gy, 0]));
    fin.isVisible = false;
    return [body, frame, glow, sign];
  }
  const SHED_RND = [10947, 10483, 9408];
  function buildShed(x, z, w0, h0, d0, i) {
    const s0 = seed, m = buildShed0(x, z, w0, h0, d0, i);
    seed = s0;
    for (let k = 0; k < SHED_RND[i % 3]; k++) rnd();
    return m;
  }
  function buildShed0(x, z, w0, h0, d0, i) {
    const v = i % 3, R2 = (() => {
      let q = 7177 + i * 131;
      return () => (q = q * 16807 % 2147483647) / 2147483647;
    })();
    const w = w0 * [1, 1.22, 0.86][v], h = h0 * [1, 1.18, 0.92][v], d = d0 * [1, 1.1, 0.95][v], yaw = [0.12, -0.16, 0.22][v];
    const gy = groundHeight(x), b = mb(), sb = mb(), pb = mb(), rb = v === 1 ? pb : b, T = (p, rx = 0, ry = 0, rz = 0) => tfm(p, rx, ry, rz);
    const wallC = [[0.5, 0.36, 0.25], [0.96, 0.92, 0.8], [0.58, 0.42, 0.28]][v], roofC = [[0.44, 0.39, 0.34], [0.62, 0.3, 0.2], [0.48, 0.43, 0.37]][v], frame = PAL.woodDark;
    for (let k = 0; k < Math.round(w / 0.22); k++) stone(sb, T([-w / 2 + 0.11 + k * w / Math.round(w / 0.22), 0.04, -d / 2 - 0.02], 0, R2() * 3, 0), 0.12, 0.08, 0.08, { moss: 0.15, sub: 2 });
    for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) stone(sb, T([sx * (w / 2 + 0.02), 0.04, -d / 2 + 0.15 + k * (d - 0.3) / 3], 0, R2() * 3, 0), 0.08, 0.08, 0.12, { moss: 0.15, sub: 2 });
    if (v === 1) {
      const cream = wallC, OCH = [0.78, 0.56, 0.22], BLU = [0.36, 0.46, 0.58], GRN = [0.2, 0.36, 0.3], GREY = [0.66, 0.64, 0.6], zf = -d / 2;
      roundedBox(pb, T([0, h / 2 + 0.06, 0]), [w, h, d], 0.04, { grain: 0, color: cream, vgrad: true });
      roundedBox(pb, T([0, 0.15, 0]), [w + 0.04, 0.18, d + 0.04], 0.03, { grain: 0, color: GREY });
      const diamond = (x2, y, z2, sz, col) => roundedBox(pb, T([x2, y, z2], 0, 0, Math.PI / 4), [sz, sz, 0.02], 8e-3, { grain: 0, color: col });
      for (let k = 0; k < Math.round(w / 0.2); k++) {
        const x2 = -w / 2 + 0.1 + k * (w - 0.2) / (Math.round(w / 0.2) - 1);
        diamond(x2, 0.06 + h - 0.075, zf - 0.012, 0.075, k % 2 ? OCH : BLU);
      }
      roundedBox(pb, T([0, 0.06 + h - 0.165, zf - 8e-3]), [w, 0.022, 0.016], 6e-3, { grain: 0, color: OCH });
      roundedBox(pb, T([0, 0.06 + h * 0.5, zf - 6e-3]), [w, 0.02, 0.012], 6e-3, { grain: 0, color: scl(OCH, 0.85) });
      for (const sx of [-1, 1]) for (let k = 0, y = 0.28; y < h - 0.2; y += 0.14, k++) {
        const ww = k % 2 ? 0.1 : 0.07;
        roundedBox(pb, T([sx * (w / 2 - ww / 2), y, zf - 8e-3]), [ww, 0.1, 0.022], 0.01, { grain: 0, color: scl(GREY, 1.08 - 0.12 * R2()) });
      }
      const win = (wx, wy, ww, wh, flowers) => {
        roundedBox(pb, T([wx, wy, zf - 0.012]), [ww * 2 + 0.1, wh + 0.12, 0.02], 0.012, { grain: 0, color: OCH });
        roundedBox(pb, T([wx, wy, zf - 0.018]), [ww * 2 + 0.04, wh + 0.06, 0.02], 0.01, { grain: 0, color: scl(cream, 1.03) });
        for (const sx of [-1, 1]) {
          roundedBox(pb, T([wx + sx * (ww / 2 + ww * 0.25 + 0.015), wy, zf - 0.03]), [ww * 0.5, wh + 0.02, 0.025], 8e-3, { grain: 0, color: GRN });
          for (let q = 1; q < 6; q++) roundedBox(pb, T([wx + sx * (ww / 2 + ww * 0.25 + 0.015), wy - wh / 2 + wh * q / 6, zf - 0.045]), [ww * 0.42, 0.01, 0.01], 4e-3, { lite: true, color: scl(GRN, 0.6) });
        }
        roundedBox(pb, T([wx, wy, zf - 0.03]), [ww + 0.05, wh + 0.05, 0.026], 0.01, { grain: 0, color: [0.97, 0.95, 0.9] });
        roundedBox(pb, T([wx, wy, zf - 0.04]), [ww, wh, 0.02], 8e-3, { grain: 0, color: [0.2, 0.26, 0.31] });
        roundedBox(pb, T([wx, wy, zf - 0.052]), [0.02, wh, 0.012], 5e-3, { lite: true, color: [0.97, 0.95, 0.9] });
        roundedBox(pb, T([wx, wy + wh * 0.1, zf - 0.052]), [ww, 0.02, 0.012], 5e-3, { lite: true, color: [0.97, 0.95, 0.9] });
        diamond(wx, wy + wh / 2 + 0.115, zf - 0.03, 0.07, BLU);
        if (flowers) {
          roundedBox(pb, T([wx, wy - wh / 2 - 0.07, zf - 0.075]), [ww + 0.14, 0.07, 0.1], 0.02, { grain: 0, color: [0.62, 0.3, 0.24] });
          const cl = [[0.92, 0.26, 0.2], [0.98, 0.8, 0.26], [0.97, 0.96, 0.9], [0.86, 0.2, 0.3]];
          for (let f = 0; f < 5; f++) petals(pb, wx - ww / 2 - 0.02 + f * (ww + 0.04) / 4, wy - wh / 2 - 0.02, zf - 0.085, 0.055, cl[(f + i) % 4], f);
        }
      };
      win(-w * 0.34, 0.06 + h * 0.27, 0.32, 0.4, true);
      win(-w * 0.06, 0.06 + h * 0.27, 0.32, 0.4, true);
      for (const ux of [-0.29, 0, 0.29]) win(ux * w, 0.06 + h * 0.75, 0.26, 0.34, false);
      const dx = w * 0.27;
      roundedBox(pb, T([dx, 0.52, zf - 0.014]), [0.58, 0.92, 0.024], 0.012, { grain: 0, color: OCH });
      roundedBox(b, T([dx, 0.5, zf - 0.03]), [0.46, 0.84, 0.028], 0.01, { grain: 1, uvK: 1.1, color: scl(GRN, 0.9) });
      for (let k = 1; k < 4; k++) roundedBox(b, T([dx - 0.23 + k * 0.115, 0.5, zf - 0.048]), [8e-3, 0.82, 8e-3], 3e-3, { lite: true, color: scl(GRN, 0.45) });
      roundedBox(pb, T([dx, 0.72, zf - 0.048]), [0.2, 0.2, 0.012], 8e-3, { grain: 0, color: [0.2, 0.26, 0.31] });
      roundedBox(pb, T([dx + 0.16, 0.5, zf - 0.052]), [0.03, 0.03, 0.03], 0.012, { color: [0.75, 0.62, 0.3] });
      roundedBox(pb, T([dx, 0.07, zf - 0.12]), [0.7, 0.07, 0.24], 0.02, { grain: 0, color: GREY });
    } else {
      roundedBox(b, T([0, h / 2 + 0.06, 0]), [w, h, d], 0.07, { grain: 0, uvK: 1.1, color: wallC, vgrad: true });
      const nLog = v === 0 ? 6 : 4;
      for (let k = 0; k < nLog; k++) {
        const ly = 0.06 + (k + 0.5) * h / nLog, lh = h / nLog, c = scl(wallC, (0.88 + 0.2 * ((k * 7 + i) % 5) / 4) * (k === 0 ? 0.84 : k === 1 ? 0.93 : 1)), ex = 0.035 + 0.03 * ((k + i) * 3 % 4) / 3;
        roundedBox(b, T([0, ly, -d / 2 + lh * 0.3]), [w + 2 * ex, lh * 0.97, lh * 0.7], lh * 0.34, { grain: 1, uvK: 1.1, color: c });
        for (const sx of [-1, 1]) roundedBox(b, T([sx * (w / 2 - lh * 0.3), ly + 8e-3 * (k % 2 ? 1 : -1), 0]), [lh * 0.7, lh * 0.95, d + 2 * (0.065 - ex)], lh * 0.34, { grain: 1, uvK: 1.1, color: scl(c, 0.94) });
      }
      const dx = v === 0 ? 0 : -w * 0.22;
      roundedBox(b, T([dx, 0.55, -d / 2 - 0.012]), [0.56, 0.98, 0.03], 0.012, { grain: 1, color: scl(frame, 0.8) });
      roundedBox(b, T([dx, 0.55, -d / 2 - 0.03]), [0.47, 0.87, 0.012], 4e-3, { color: scl(PAL.woodDark, 0.45) });
      for (let k = 0; k < 4; k++) {
        const tn = 0.86 + 0.26 * R2();
        roundedBox(b, T([dx - 0.235 + (k + 0.5) * 0.47 / 4, 0.55 - R2() * 8e-3, -d / 2 - 0.045]), [0.47 / 4 - 0.01, 0.86 - R2() * 0.015, 0.028], 7e-3, { grain: 1, uvK: 1.1, color: scl(PAL.woodDark, 1.25 * tn) });
      }
      for (const ly of [0.28, 0.82]) roundedBox(b, T([dx, ly, -d / 2 - 0.066]), [0.42, 0.065, 0.02], 7e-3, { grain: 0, uvK: 1.1, color: scl(PAL.woodDark, 1.1) });
      roundedBox(b, T([dx, 0.55, -d / 2 - 0.066], 0, 0, Math.atan2(0.3, 0.5)), [0.06, 0.6, 0.018], 7e-3, { grain: 1, uvK: 1.1, color: scl(PAL.woodDark, 1.05) });
      for (const ly of [0.28, 0.82]) roundedBox(b, T([dx - 0.16, ly, -d / 2 - 0.079]), [0.2, 0.028, 0.01], 5e-3, { color: [0.2, 0.19, 0.18] });
      roundedBox(b, T([dx + 0.17, 0.52, -d / 2 - 0.072]), [0.03, 0.03, 0.03], 0.012, { color: [0.75, 0.62, 0.3] });
      const wins = v === 0 ? [-w * 0.3, w * 0.3] : [w * 0.22];
      for (const wx of wins) {
        roundedBox(b, T([wx, 0.95, -d / 2 - 0.02]), [0.36, 0.34, 0.045], 0.03, { grain: 0, color: [0.3, 0.38, 0.44] });
        roundedBox(b, T([wx, 0.95, -d / 2 - 0.04]), [0.44, 0.42, 0.02], 0.012, { grain: 0, color: frame });
        roundedBox(b, T([wx, 0.95, -d / 2 - 0.05]), [0.022, 0.34, 0.012], 6e-3, { color: frame });
        roundedBox(b, T([wx, 0.96, -d / 2 - 0.05]), [0.36, 0.022, 0.012], 6e-3, { color: frame });
        roundedBox(b, T([wx, 0.74, -d / 2 - 0.06]), [0.5, 0.035, 0.08], 0.012, { grain: 0, color: PAL.woodLight });
        if (v === 2) for (const sx of [-1, 1]) roundedBox(b, T([wx + sx * 0.27, 0.95, -d / 2 - 0.04]), [0.13, 0.4, 0.03], 0.012, { grain: 1, color: [0.3, 0.46, 0.36] });
        else {
          const pb2 = [0.62, 0.3, 0.24];
          roundedBox(b, T([wx, 0.71, -d / 2 - 0.11]), [0.42, 0.09, 0.11], 0.02, { grain: 0, color: pb2 });
          const cl = [[0.92, 0.26, 0.2], [0.98, 0.8, 0.26], [0.97, 0.96, 0.9], [0.72, 0.38, 0.82]];
          for (let f = 0; f < 5; f++) {
            if (f % 2) petals(b, wx - 0.16 + f * 0.08, 0.8, -d / 2 - 0.11, 0.06, cl[(f + i) % 4], f);
            else blade(b, T([wx - 0.16 + f * 0.08, 0.75, -d / 2 - 0.11]), 0.08, 0.025, 0.6, -0.4, [0.24, 0.42, 0.18], [0.44, 0.62, 0.28], { n: 3 });
          }
        }
      }
    }
    {
      const half = d / 2 + 0.2, rise = [0.5, 0.62, 0.42][v], ang = Math.atan(rise / half), ln = Math.hypot(half, rise), NR = 6;
      for (const sd of [-1, 1]) {
        roundedBox(rb, T([0, h + 0.06 + rise / 2, sd * half / 2], sd * ang, 0, 0), [w + 0.34, 0.04, ln + 0.06], 0.015, { grain: 0, color: scl(roofC, 0.75) });
        const R22 = (() => {
          let q = 9311 + i * 577 + (sd + 1) * 31;
          return () => (q = q * 16807 % 2147483647) / 2147483647;
        })(), NS = 9;
        for (let r = 0; r < NS; r++) {
          const t = (r + 0.55) / NS;
          let xx = -(w + 0.32) / 2 - R22() * 0.12;
          while (xx < (w + 0.32) / 2) {
            const sw = 0.11 + R22() * 0.1, x0 = Math.max(-(w + 0.32) / 2, xx), x1 = Math.min((w + 0.32) / 2, xx + sw);
            xx += sw + 6e-3;
            if (x1 - x0 < 0.04) continue;
            const tn = R22(), col = scl(roofC, (sd < 0 ? 1.04 : 0.86) * (tn < 0.12 ? 1.2 : tn < 0.24 ? 0.75 : 0.86 + 0.26 * R22()));
            roundedBox(rb, T([(x0 + x1) / 2, h + 0.06 + rise * t + 0.03 + 4e-3 * (r % 2), sd * half * (1 - t) + sd * 4e-3], sd * ang + sd * 0.025, 0, 0), [x1 - x0, 0.022, ln / NS * 1.7], 8e-3, { lite: true, grain: 0, color: col });
          }
        }
      }
      roundedBox(rb, T([0, h + 0.06 + rise + 0.03, 0]), [w + 0.38, 0.08, 0.12], 0.03, { grain: 0, color: scl(roofC, 0.7) });
      for (let k = 0; k <= 5; k++) roundedBox(b, T([-w / 2 - 0.12 + k * (w + 0.24) / 5, h + 0.03, -d / 2 - 0.1]), [0.05, 0.06, 0.24], 0.015, { grain: 2, color: frame });
      for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) {
        const t = (k + 0.5) / 4;
        roundedBox(rb, T([sx * (w / 2 - 0.01), h + 0.06 + rise * t * 0.95, 0]), [0.03, rise / 4 * 0.95, d * (1 - t) + 0.02], 0.01, { grain: 1, color: scl(wallC, 0.85) });
      }
    }
    if (v === 0) {
      lathe(b, T([w / 2 + 0.25, 0, -d / 2 + 0.1]).multiply(M.Identity()), [{ z: 0, r: 0.13, c: PAL.woodDark }, { z: 0.18, r: 0.16, c: PAL.wood }, { z: 0.36, r: 0.13, c: PAL.woodDark }, { z: 0.36, r: 0, c: PAL.woodDark }].map((p) => ({ ...p })), 12, { uvK: 1 });
    }
    if (v === 2) for (let k = 0; k < 9; k++) {
      const row = Math.floor(k / 3), col = k % 3;
      lathe(b, T([w / 2 + 0.18, 0.1 + row * 0.15, -d / 2 + 0.15 + col * 0.16 + row % 2 * 0.06], 0, 0, Math.PI / 2).multiply(M.Identity()), [{ z: -0.2, r: 0, c: PAL.woodLight }, { z: -0.2, r: 0.07, c: PAL.woodLight }, { z: 0.2, r: 0.07, c: PAL.bark }, { z: 0.2, r: 0, c: PAL.bark }], 8, { uvK: 1 });
    }
    const sm = reg(toMesh("chalet-kit-shed-stones-" + i, sb, stoneM, [x, gy, z])), m = reg(toMesh("chalet-kit-shed-" + i, b, shedM, [x, gy, z]));
    let pmRef = null;
    if (v === 1) {
      const pm = pmRef = reg(toMesh("chalet-kit-shed-plaster-" + i, pb, plasterM, [x, gy, z]));
      pm.rotation.y = yaw;
      pm.computeWorldMatrix(true);
      pm.refreshBoundingInfo();
    }
    sm.rotation.y = m.rotation.y = yaw;
    sm.computeWorldMatrix(true);
    m.computeWorldMatrix(true);
    m.refreshBoundingInfo();
    sm.refreshBoundingInfo();
    return pmRef || m;
  }
  function buildBoulder(x, z, s, i) {
    const b = mb();
    stone(b, tfm([0, 0, 0], 0, rnd() * 3, 0), 0.5 * s, 0.34 * s, 0.38 * s, { moss: 0.3 });
    stone(b, tfm([0.45 * s, 0, 0.1 * s], 0, rnd() * 3, 0), 0.26 * s, 0.17 * s, 0.22 * s, { moss: 0.3 });
    return reg(toMesh("chalet-kit-rock-" + i, b, stoneM, [x, groundHeight(x) + 0.02, z]));
  }
  function buildThistleSource(variant = 0, deck = false) {
    const low = window.ClassicGame?.getQuality?.().quality === "low", g = MPGeo.newBuf();
    MPGeo.thistleB(g, 0, 0, 0, 1, [101, 233, 377][variant % 3] + (deck ? 7 : 0), low, { deck });
    const m = toMesh("chalet-kit-thistle-src" + (deck ? "-d" : "") + (variant ? "-" + variant : ""), MPGeo.toKit(g), plantM, [0, -50, 0]);
    m.isVisible = false;
    m.alwaysSelectAsActiveMesh = true;
    return m;
  }
  const built = { walls: [], signs: [], checkpoints: [], gate: [], sheds: [], rocks: [], thistles: [] };
  breakables.forEach((cr, i) => {
    if (cr.isGate) built.walls.push({ box: cr, idx: i, mesh: buildWall(cr, i), was: true });
  });
  for (const cr of breakables) if (cr.isGate) hide(cr);
  const popCrates = [];
  {
    let bk = 0;
    for (const cr of breakables) if (!cr.isGate) popCrates.push({ box: cr, kind: bk++ % 3, was: true, pend: false, bt: -1, kids: null });
  }
  const SIGN_DEFS = { 3: { t: "\xDCbung macht\nden Meister", ic: "ball" }, 28: { t: "Achtung!\nB\xFCrokratie\nvoraus", ic: "papers" }, 59: { t: "Shift halten \u2013\nloslassen: Sprint", ic: "bolt" }, 90: { t: "Steiles Gef\xE4lle.\nBremsen (S)!", ic: "stop" }, 122: { t: "Zweiter\nAnlauf", ic: "retry" }, 150: { t: "Gleich\ngeschafft", ic: "flag" } };
  let signZ = 1;
  built.moved = [];
  const clearOfPaths = (x, z, m = 0.75, what = "sign") => {
    const P = window.alpsPaths || [], dist = (cx) => {
      let d = 1e9;
      for (const L of P) for (let i = 0; i + 1 < L.length; i++) {
        const [x0, z0] = L[i], [x1, z1] = L[i + 1], vx = x1 - x0, vz = z1 - z0, q = Math.max(0, Math.min(1, ((cx - x0) * vx + (z - z0) * vz) / (vx * vx + vz * vz || 1)));
        d = Math.min(d, Math.hypot(cx - x0 - q * vx, z - z0 - q * vz));
      }
      return d;
    };
    const bad = (cx) => cx > 59.5 && cx < 72.5 || cx > 139.5 && cx < 152.5;
    if (dist(x) >= m) return x;
    for (let k = 1; k <= 24; k++) for (const sg of [-1, 1]) {
      const cx = x + sg * k * 0.25;
      if (!(bad(cx) && !bad(x)) && dist(cx) >= m) {
        built.moved.push({ what, from: +x.toFixed(2), to: +cx.toFixed(2) });
        return cx;
      }
    }
    return x;
  };
  scene.meshes.slice().forEach((m) => {
    const lab = m.metadata?.placeholder;
    if (!lab) return;
    if (lab.startsWith("sign:")) {
      const x = Math.round(m.position.x);
      signZ = m.position.z;
      built.signs.push(buildSign(clearOfPaths(m.position.x, m.position.z), m.position.z, SIGN_DEFS[x] || { t: "Willkommen" }, x));
      m.setEnabled(false);
    } else if (lab.startsWith("village:")) {
      built.sheds.push(buildShed(m.position.x, m.position.z, 2, 1.25, 1.2, built.sheds.length));
      m.setEnabled(false);
    } else if (lab.startsWith("cow (")) {
      if (Math.round(m.position.x) === 18 || Math.round(m.position.x) === 124) {
        m.setEnabled(false);
        return;
      }
      built.rocks.push(buildBoulder(clearOfPaths(m.position.x, m.position.z, 1.1, "boulder"), m.position.z, 1, built.rocks.length));
      m.setEnabled(false);
    }
  });
  if (built.signs.length) built.signs.push(buildSign(clearOfPaths(152.2, signZ), signZ, { t: "Letzte Ausfahrt\nvor dem\nBewerbungs-\ngespr\xE4ch", ic: "talk" }, 152));
  if (built.signs.length) {
    const s0 = seed, fx = finish.position.x - 100;
    built.signs.push(buildSign(clearOfPaths(fx, signZ), signZ, { t: "Noch 100 m\nbis zur Zusage", ic: "letter" }, Math.round(fx)));
    seed = s0;
  }
  if (built.signs.length) {
    const s0 = seed, ex = clearOfPaths(169.6, signZ, 1.2), eg = groundHeight(ex), W = 1.7, wd = scl(PAL.woodDark, 0.95);
    const pb = mb(), eb = mb(), ps = mb();
    for (const sx of [-1, 0, 1]) {
      const px = sx * W / 2;
      pole(pb, [px, 0, 0], 0.95, 0.05, { color: wd });
      roundedBox(pb, tfm([px, 0.97, 0]), [0.13, 0.06, 0.13], 0.025, { lite: true, grain: 0, color: wd });
    }
    for (const yy of [0.5, 0.78]) roundedBox(pb, tfm([0, yy, 0.03]), [W + 0.1, 0.09, 0.05], 0.025, { grain: 0, color: scl(PAL.woodDark, 1.08) });
    roundedBox(eb, tfm([0.26, 0.74, -0.03], 0, 0, 0.32), [0.5, 0.33, 0.035], 0.03, { lite: true, grain: 0, color: [1.35, 1.2, 0.95] });
    roundedBox(eb, tfm([0.28, 0.82, -0.055], 0, 0, 0.32), [0.4, 0.14, 0.02], 0.02, { lite: true, grain: 0, color: [1.2, 1.02, 0.74] });
    stone(eb, tfm([0.29, 0.77, -0.07], 0, 0, 0.32), 0.055, 0.055, 0.02, { base: [0.72, 0.12, 0.1], light: [0.9, 0.3, 0.24], moss: 0, sub: 2 });
    for (const [kx, ky] of [[-0.82, 0.3], [0.05, 0.06], [0.84, 0.04]]) stone(ps, tfm([kx, 0.02, 0.06 + ky * 0.1], 0, kx * 3, 0), 0.12, 0.08, 0.09);
    reg(toMesh("chalet-kit-zusage-fence", pb, woodM, [ex, eg, signZ]));
    reg(toMesh("chalet-kit-zusage-letter", eb, clothM, [ex, eg, signZ]));
    reg(toMesh("chalet-kit-zusage-stones", ps, stoneM, [ex, eg, signZ]));
    seed = s0;
  }
  {
    const srcs = [0, 1, 2].map((v) => buildThistleSource(v)), srcsDeck = [0, 1, 2].map((v) => buildThistleSource(v, true)), trnd = /* @__PURE__ */ (() => {
      let q = 4242;
      return () => (q = q * 16807 % 2147483647) / 2147483647;
    })();
    const put = (nm, x, z, s, sy) => {
      const si = trnd() * 3 | 0, inst = srcs[si].createInstance(nm);
      inst.position.set(x, groundHeight(x) - 0.02, z);
      inst.rotation.y = trnd() * 6.283;
      inst.scaling.set(s * (0.95 + trnd() * 0.15), s * sy, s * (0.95 + trnd() * 0.15));
      inst.isPickable = false;
      inst.metadata = { decoration: true, kit: true, noshadow: true, si };
      built.thistles.push(inst);
    };
    const spikesAll = scene.meshes.filter((m) => /^spike-\d+$/.test(m.name));
    spikesAll.forEach((sp, k) => {
      sp.isVisible = false;
      const x = sp.position.x, z = sp.position.z, nb = spikesAll[k + 1], pv = spikesAll[k - 1];
      const wide = nb && Math.abs(nb.position.x - x) > 0.3 || pv && Math.abs(pv.position.x - x) > 0.3;
      if (wide || k % 2 === 0) {
        const si = trnd() * 3 | 0, inst = srcs[si].createInstance("chalet-kit-thistle-" + k);
        inst.position.set(x + 0.1, groundHeight(x + 0.1) - 0.02, z);
        const s = 0.95 + trnd() * 0.1;
        inst.rotation.y = trnd() * 6.283;
        inst.scaling.set(s, s * (0.9 + trnd() * 0.25), s);
        inst.isPickable = false;
        inst.metadata = { decoration: true, kit: true, si };
        built.thistles.push(inst);
      }
      if (k % 4 === 0) put("kit-thistle-b1-" + k, x + (trnd() - 0.5) * 0.3, z + 0.3, 0.95, 0.95 + trnd() * 0.15);
      if (k % 5 === 1) put("kit-thistle-b2-" + k, x + (trnd() - 0.5) * 0.4, z + 0.62, 1, 1 + trnd() * 0.15);
      if (k % 7 === 6) put("kit-thistle-f-" + k, x + (trnd() - 0.5) * 0.25, z - 0.26, 0.75, 0.85 + trnd() * 0.15);
    });
    {
      let bq = 777;
      const br = () => (bq = bq * 16807 % 2147483647) / 2147483647, skip = (x) => x > 54 && x < 68 || x > 138 && x < 154 || x > 166;
      for (let x = 5, gi = 0; x < 168; x += 3.5 + br() * 5.5, gi++) {
        if (skip(x)) continue;
        const n = 2 + (br() * 2 | 0);
        for (let q = 0; q < n; q++) {
          const px = x + (br() - 0.5) * 1.6, pz = 1 + br() * 1.6, si = br() * 3 | 0, inst = srcs[si].createInstance("kit-deco-thistle-bg-" + gi + "-" + q), sc = 0.9 + br() * 0.4;
          inst.position.set(px, groundHeight(px) - 0.02, pz);
          inst.rotation.y = br() * 6.283;
          inst.scaling.set(sc, sc * (0.9 + br() * 0.25), sc);
          inst.isPickable = false;
          inst.metadata = { decoration: true, kit: true, noshadow: true };
        }
      }
    }
    built.thistleDeck = srcsDeck;
  }
  built.slats = [];
  scene.meshes.slice().filter((m) => m.name === "ground-mark").forEach((m, i) => {
    const bb = m.getBoundingInfo().boundingBox, w = bb.maximumWorld.x - bb.minimumWorld.x, wide = w > 0.4, b = mb();
    const base = wide ? [0.52, 0.37, 0.24] : [0.78, 0.6, 0.34], n = wide ? 5 : 3, gap = 0.012, pw = (w - gap * (n - 1)) / n;
    for (let k = 0; k < n; k++) {
      const px = -w / 2 + pw / 2 + k * (pw + gap), hg = 0.034 + rnd() * 0.026, len = 2.3 * (0.95 + rnd() * 0.05), ph = rnd() * 6.28, tone = jig(base, 0.5 + 0.2 * rnd());
      const col = rnd() < 0.25 ? mixc(tone, [0.72, 0.68, 0.58], 0.35) : tone;
      const cy = hg / 2 - 0.02;
      roundedBox(b, tfm([px, cy, (rnd() - 0.5) * 0.05], 0, (rnd() - 0.5) * 0.04, 0), [pw, hg, len], 8e-3, { grain: 2, lite: true, colorFn: (pos, nn) => scl(col, (nn[1] > 0.5 ? 1 : 0.8) * (0.9 + 0.1 * Math.sin(pos[2] * 6 + ph))) });
      if (wide) for (const sz of [-1, 1]) roundedBox(b, tfm([px + (rnd() - 0.5) * pw * 0.2, hg - 0.02 + 4e-3, sz * (len / 2 - 0.13)]), [0.016, 0.01, 0.016], 3e-3, { color: [0.2, 0.17, 0.14], lite: true });
    }
    const sl = reg(toMesh("kit-slat-" + i, b, woodM, [m.position.x, m.position.y - 0.01, 0]));
    sl.metadata.noshadow = true;
    built.slats.push(sl);
    m.setEnabled(false);
  });
  checkpoints.forEach((cp, i) => built.checkpoints.push(buildCheckpoint(cp, i)));
  built.gate = buildGate(finish);
  let lastT = performance.now();
  const CONF = [];
  {
    const cols = [[0.95, 0.3, 0.25], [0.98, 0.8, 0.25], [0.25, 0.7, 0.72], [0.97, 0.95, 0.85], [0.65, 0.42, 0.8]];
    cols.forEach((c, k) => {
      const m = new B.StandardMaterial("kit-confetti-m-" + k, scene);
      m.disableLighting = true;
      m.emissiveColor = new B.Color3(c[0], c[1], c[2]);
      m.diffuseColor = B.Color3.Black();
      m.specularColor = B.Color3.Black();
      m.backFaceCulling = false;
      const src = B.MeshBuilder.CreatePlane("kit-confetti-src-" + k, { width: 0.07, height: 0.045 }, scene);
      src.material = m;
      src.setEnabled(false);
      src.isPickable = false;
      src.metadata = { decoration: true, kit: true, noshadow: true };
      for (let i = 0; i < 14; i++) {
        const q = src.createInstance("kit-confetti-" + k + "-" + i);
        q.isPickable = false;
        q.alwaysSelectAsActiveMesh = true;
        q.metadata = { decoration: true, kit: true, noshadow: true };
        q.setEnabled(false);
        CONF.push({ m: q, p: [0, 0, 0], v: [0, 0, 0], w: [0, 0, 0], ph: 0 });
      }
    });
  }
  const confetti = { t: 99, on: false };
  function startConfetti() {
    if (!gateLamp) return;
    confetti.t = 0;
    confetti.on = true;
    CONF.forEach((o, i) => {
      const a = i / CONF.length * 6.283 * 7.1, sp = 1.5 + i % 7 * 0.45;
      o.p = [gateLamp.x + Math.cos(a) * 0.7, gateLamp.y + 2.3, -0.2 + Math.sin(a) * 0.9];
      o.v = [Math.cos(a) * sp * 0.7, 2.6 + i % 5 * 0.5, Math.sin(a) * sp * 0.5];
      o.w = [3 + i % 4, 4 + i % 3, 2 + i % 5];
      o.ph = i;
      o.m.position.set(o.p[0], o.p[1], o.p[2]);
      o.m.setEnabled(true);
    });
  }
  let passedFin = false;
  const update = (heroX, state) => {
    const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1e3);
    lastT = now;
    const t = now / 1e3;
    const snapX = state && state.snapshot ? state.snapshot.x : -Infinity, finOn = !!(state && (state.crossed || state.finished));
    if (finOn && !passedFin) startConfetti();
    passedFin = finOn;
    if (confetti.on) {
      confetti.t += dt;
      const fade = confetti.t > 4.2 ? Math.max(0, 1 - (confetti.t - 4.2) / 0.8) : 1;
      for (const o of CONF) {
        o.v[1] -= 3.2 * dt;
        o.v[0] *= 1 - 0.8 * dt;
        o.v[2] *= 1 - 0.8 * dt;
        for (let k = 0; k < 3; k++) o.p[k] += o.v[k] * dt;
        const floor = groundHeight(o.p[0]) + 0.02;
        if (o.p[1] < floor) {
          o.p[1] = floor;
          o.v[0] = o.v[1] = o.v[2] = 0;
          o.w = [0, 0, 0];
        }
        o.m.position.set(o.p[0], o.p[1], o.p[2]);
        o.m.rotation.set(o.w[0] * confetti.t + o.ph, o.w[1] * confetti.t, o.w[2] * confetti.t);
        o.m.scaling.setAll(fade);
      }
      if (confetti.t > 5) {
        confetti.on = false;
        for (const o of CONF) o.m.setEnabled(false);
      }
    }
    for (const a of signsAnim) if (Math.abs(a.x - heroX) < 32) a.mesh.rotation.z = (a.rz0 || 0) + Math.sin(t * 1.5 + a.ph) * (a.small ? 0.025 : 0.05);
    for (const f of flags) if (Math.abs(f.x - heroX) < 30) waveFlag(f, t);
    for (const l of lanterns) {
      const on = snapX >= l.cp.position.x;
      const k = on ? 1 + 0.12 * Math.sin(t * 7 + l.cp.position.x) : 0.35;
      l.mesh.material.emissiveColor.set(1 * k, 0.8 * k, 0.45 * k);
    }
    if (gateLamp) {
      const k = finOn ? 1 + 0.12 * Math.sin(t * 7) : 0.3;
      gateLamp.mesh.material.emissiveColor.set(1 * k, 0.84 * k, 0.5 * k);
    }
    for (const h of halos) {
      const on = h.gate ? finOn : h.cp ? snapX >= h.cp.position.x : true, k = on ? 1 + 0.08 * Math.sin(t * 6 + h.x) : h.gate ? 1e-3 : 0.22;
      h.mesh.scaling.setAll(h.size * k);
    }
    if (window.ClassicGame?.freshRun) {
      window.ClassicGame.freshRun = false;
      clearKept(-1e9);
      clearLogs();
      FX.hold = null;
      FX.bt = -1;
      FX.on = false;
      for (const o of FX.leaves) o.m.setEnabled(false);
      for (const S of POP.list) for (const o of S.items) if (o.on && !o.keep) o.t = o.life;
      for (const q of POP.quads) if (q.on) {
        q.delay = 0;
        q.t = q.life;
      }
      for (const w of built.walls) {
        w.mesh.isVisible = true;
        if (!w.was && w.box.isEnabled()) w.noBack = true;
      }
      for (const c of popCrates) {
        crateBackCancel(c);
        if (!c.was && c.box.isEnabled()) c.noBack = true;
      }
    }
    for (const w of built.walls) {
      const en = w.box.isEnabled();
      if (w.was && !en) {
        w.noBack = !!window.ClassicGame?.prewarming;
        burst(w.box, w.idx);
      } else if (!w.was && en) wallBackWait(w);
      w.was = en;
    }
    if (FX.hold) {
      if (FX.bt < 0) {
        if (Math.abs(FX.hold.box.position.x - heroX) < BACK_R) wallBackStart(FX.hold);
      } else stepBack(dt);
    }
    for (const c of popCrates) {
      const en = c.box.isEnabled();
      if (!c.was && en) crateBackWait(c);
      if (c.was && !en) {
        c.noBack = !!window.ClassicGame?.prewarming;
        crateBackCancel(c);
        try {
          popCrate(c.box, c.kind);
        } catch (e) {
          console.error("popCrate:", e);
        }
      }
      c.was = en;
    }
    if (shake.t < 0.5) shake.t += dt;
    if (FX.on) stepFx(dt);
    keepLogs(heroX);
    POP.heroX = heroX;
    for (const c of popCrates) {
      if (c.pend) {
        if (Math.abs(c.box.position.x - heroX) < BACK_R) crateBackStart(c);
      } else if (c.bt >= 0 && (c.bt += dt) >= BIT_T + BIT_SPREAD) crateBackEnd(c);
    }
    if (POP.on) stepPop(Math.min(dt, 0.05));
  };
  update.kitMeshes = kitMeshes;
  update.built = built;
  update.resetConfetti = () => {
    confetti.on = false;
    confetti.t = 99;
    passedFin = false;
    for (const o of CONF) o.m.setEnabled(false);
  };
  return update;
};
