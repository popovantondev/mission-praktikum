"use strict";
(function() {
  const MP = window.MPMult;
  if (!MP) return;
  MP.ustanovki.push(({ B, scene, gfx, camera, P, est, ctx, snyat }) => {
    if (!est("trava")) return;
    const fore = window.alpsForeRocks, gh = ctx.groundHeight;
    if (!fore || !fore.slopeY) {
      console.warn("mult trava: \u043D\u0435\u0442 \u0432\u044B\u0441\u043E\u0442\u044B \u0441\u043A\u043B\u043E\u043D\u0430 (alpsForeRocks) \u2014 \u0442\u0440\u0430\u0432\u0430 \u043F\u0440\u043E\u043F\u0443\u0449\u0435\u043D\u0430");
      return;
    }
    if (!MP.svet) {
      console.info("mult trava: \u043D\u0443\u0436\u0435\u043D \u0441\u0432\u0435\u0442 (bez=svet) \u2014 \u0442\u0440\u0430\u0432\u0430 \u043F\u0440\u043E\u043F\u0443\u0449\u0435\u043D\u0430");
      return;
    }
    let seed = 260325;
    const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const kust = (n, sh) => {
      const pos = [], nor = [], uv = [], uv2 = [], idx = [], RY = [0, 0.38, 0.72, 1];
      for (let b = 0; b < n; b++) {
        const a = b * 2.399963 + R() * 0.9, r0 = 0.1 * Math.sqrt((b + 0.4) / n) * sh, h = 0.38 + 0.62 * R(), gn = (0.18 + 0.42 * R()) * h, w = 0.02 + 9e-3 * R(), dx = Math.cos(a), dz = Math.sin(a), tw = (R() - 0.5) * 1.6;
        const sx = -Math.sin(a + tw), sz = Math.cos(a + tw), ph = R(), tn = R(), base = pos.length / 3;
        for (let j = 0; j < 4; j++) {
          const t = RY[j], cx = dx * (r0 + gn * t * t), cz = dz * (r0 + gn * t * t), cy = h * (t - 0.22 * gn / h * t * t), ww = w * (j === 3 ? 0 : j === 2 ? 0.8 : 1);
          const tx = dx * 2 * gn * t, tz = dz * 2 * gn * t, ty = h;
          let nx = sz * ty, ny = -(sz * tx - sx * tz), nz = -sx * ty;
          const l = Math.hypot(nx, ny, nz) || 1;
          nx /= l;
          ny /= l;
          nz /= l;
          for (const s of j === 3 ? [0] : [-1, 1]) {
            pos.push(cx + sx * ww * s, cy, cz + sz * ww * s);
            nor.push(nx, ny, nz);
            uv.push(s, t);
            uv2.push(ph, tn);
          }
        }
        idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2, base + 2, base + 3, base + 4, base + 3, base + 5, base + 4, base + 4, base + 5, base + 6);
      }
      return { pos, nor, uv, uv2, idx };
    };
    const G = [kust(9, 1), kust(8, 1.25)];
    const pom = (window.artDecoVeg?.rocks || fore.rocks || []).map((r) => [r[0], r[1], r[2], r[3], 0.92, 1]).concat((fore.bushes || []).map((b) => [b[0], b[1], b[2], b[2], 0.3, 0]));
    const hs = (i, j) => {
      const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
      return v - Math.floor(v);
    }, sg3 = (v) => v * v * (3 - 2 * v);
    const shum = (x, z) => {
      const i = Math.floor(x), j = Math.floor(z), u = sg3(x - i), v = sg3(z - j);
      return (hs(i, j) * (1 - u) + hs(i + 1, j) * u) * (1 - v) + (hs(i, j + 1) * (1 - u) + hs(i + 1, j + 1) * u) * v;
    };
    const X0 = P.tx0, X1 = P.tx1, KUS = 12, gust = Math.max(10, Math.min(200, P.trava || 105)), eZ = window.courseEdgeZ || (() => -1.6), cam0 = 2.45, camZ = -8.3;
    const verh = (x, z) => gh(x) + cam0 * (-0.95 - z) / (-0.95 - camZ);
    const yach = /* @__PURE__ */ new Map();
    for (const q of pom) for (let i = Math.floor(q[0] - q[2] * 1.63 - 0.12); i <= Math.floor(q[0] + q[2] * 1.63 + 0.12); i++) {
      let a = yach.get(i);
      if (!a) yach.set(i, a = []);
      a.push(q);
    }
    const pusto = [], blizko = (x) => yach.get(Math.floor(x)) || pusto;
    const grup = /* @__PURE__ */ new Map(), st = 1 / Math.sqrt(gust);
    let vsego = 0;
    for (let x = X0; x < X1; x += st) for (let z = -3.45; z < -1.02; z += st) {
      const px = x + (R() - 0.5) * st * 1.5, pz = z + (R() - 0.5) * st * 1.5, r1 = R(), r2 = R(), r3 = R(), r4 = R(), e = eZ(px);
      if (pz > e + 0.5 || px < X0 || px >= X1) continue;
      const kr = Math.min(1, (e + 0.5 - pz) / 0.3), kx = Math.min(1, (px - X0) / 4, (X1 - px) / 4);
      if (r1 > (0.45 + 0.55 * kr) * kx) continue;
      let sil = 1, niz = 0;
      for (const q of blizko(px)) {
        const ax = (px - q[0]) / q[2], az = (pz - q[1]) / q[3], d = Math.hypot(ax, az);
        if (d < q[4] - (q[5] ? 0.1 * az / d : 0)) {
          sil = 0;
          break;
        }
        if (q[5] && az < 0 && d < 1.63) {
          sil = Math.min(sil, 1 - 0.1 * Math.min(1, -az / d * 1.3) * (1 - Math.max(0, d - 1.11) / 0.52));
          if (d < 1.3) niz = 0.22;
        }
      }
      if (!sil) continue;
      const y = (pz > e ? gh(px) : fore.slopeY(px, pz)) - 0.015;
      const pol = sg3(shum(px * 0.52, pz * 0.75 + 7)), puch = shum(px * 2.2 + 40, pz * 2.7), vys = 0.19 + 0.18 * pol + 0.27 * puch * puch + 0.08 * r2 + (r2 > 0.92 ? 0.17 : 0);
      let h = Math.max(vys * (0.4 + 0.6 * kr) * sil, niz);
      h = Math.min(h, (verh(px, pz) - y) * 0.86);
      if (h < 0.05) continue;
      const k = Math.floor((px - X0) / KUS) * 2 + (r3 < 0.5 ? 0 : 1);
      let g = grup.get(k);
      if (!g) grup.set(k, g = []);
      const a = r4 * 6.2832, s = (0.62 + 0.76 * r3) * (1.25 - 0.8 * vys), nk = h * ((shum(px * 0.75 + 90, pz * 0.9) - 0.42) * 0.75 + (r2 - 0.5) * 0.25), c = Math.cos(a) * s * 0.42, sn = Math.sin(a) * s * 0.42;
      g.push(c, 0, -sn, 0, nk, h, 0, 0, sn, 0, c, 0, px, y, pz, 1);
      vsego++;
    }
    const SV = "uniform mat4 mlSh; " + MP.svet.imenaSh.map((n) => "uniform vec4 " + n + ";").join(" ");
    B.Effect.ShadersStore.mult_travaVertexShader = `precision highp float;
attribute vec3 position; attribute vec3 normal; attribute vec2 uv; attribute vec2 uv2;
#include<instancesDeclaration>
uniform mat4 viewProjection; uniform vec4 tW;
varying vec3 vP; varying vec3 vN; varying vec4 vI; varying float vH;
void main() {
  #include<instancesVertex>
  vec4 p = finalWorld * vec4(position, 1.0); float t = uv.y, k = t * t, ph = p.x * 0.9 + p.z * 0.35;
  p.x += k * (sin(tW.x * 1.3 + ph) * 0.030 + sin(tW.x * 2.9 + ph * 2.3 + uv2.x * 5.0) * 0.010);
  float gs = tW.x - tW.z - (p.x - tW.y) / 12.0;
  float ge = gs <= 0.0 ? 0.0 : (gs < 0.6 ? smoothstep(0.0, 1.0, gs / 0.6) : (gs < 3.1 ? 1.0 : (gs < 6.1 ? smoothstep(0.0, 1.0, 1.0 - (gs - 3.1) / 3.0) : 0.0)));
  p.x += k * tW.w * ge * (0.10 + 0.04 * sin(tW.x * 5.0 + ph));
  vP = p.xyz; vH = finalWorld[1].y; vI = vec4(t, uv2.y, uv.x, uv2.x);
  vec3 a = finalWorld[0].xyz, b = finalWorld[1].xyz, c = finalWorld[2].xyz; vN = a * (normal.x / dot(a, a)) + b * (normal.y / dot(b, b)) + c * (normal.z / dot(c, c));
  gl_Position = viewProjection * p;
}`;
    B.Effect.ShadersStore.mult_travaFragmentShader = `precision highp float; precision highp sampler2D;
varying vec3 vP; varying vec3 vN; varying vec4 vI; varying float vH;
uniform vec3 tC; ${SV}
uniform highp sampler2DShadow mlShTex;
${MP.glsl.svet}
void main() {
  float t = vI.x; vec3 N = normalize(vN), V = normalize(tC - vP), L = mlL.xyz; if (dot(N, V) < 0.0) N = -N;
  N = normalize(N + vec3(0.0, 0.45, 0.0)); float nl = dot(N, L), pr = pow(max(dot(-V, L), 0.0), 3.0);
  vec3 A = mix(vec3(0.045, 0.082, 0.015), vec3(0.262, 0.335, 0.055), smoothstep(0.05, 0.85, t)) * (1.0 + 0.20 * smoothstep(0.50, 0.90, t));
  A *= mix(vec3(0.76, 0.90, 0.92), vec3(1.16, 1.10, 0.95), smoothstep(0.14, 0.50, vH));   // \u0432\u044B\u0441\u043E\u043A\u0438\u0435 \u043F\u0443\u0447\u043A\u0438 \u0441\u0432\u0435\u0442\u043B\u0435\u0435, \u043D\u0438\u0437\u043A\u0438\u0435 \u0433\u0443\u0449\u0435 \u0438 \u0442\u0435\u043C\u043D\u0435\u0435
  A *= mix(vec3(0.74, 0.92, 1.05), vec3(1.22, 1.06, 0.86), vI.y); A = mix(A, vec3(0.34, 0.26, 0.10) * (0.35 + 0.65 * t), step(0.955, vI.w) * 0.85);
  A *= 0.80 + 0.40 * (0.5 + 0.5 * sin(vP.x * 1.1 + sin(vP.z * 2.3) * 1.2));
  float te = mlTen(vP) * mlObl(vP.xz) * mlShar(vP, mlSg), ao = mix(0.40, 1.0, smoothstep(0.0, 0.70, t)); vec3 K = mlK.rgb * te;
  vec3 c = A * (K * (0.16 + 0.62 * max(nl, 0.0)) * ao + mlNebo(N) * (0.30 + 0.60 * t));
  c += A * vec3(1.16, 1.12, 0.40) * K * mlR.w * ao * (0.10 + 0.22 * max(-nl, 0.0) + 0.80 * pr) * smoothstep(0.1, 0.9, t);
  { vec3 h = normalize(L + V); c += K * 0.022 * pow(max(dot(N, h), 0.0), 18.0) * t; c += mlR.rgb * mlZ.w * te * 0.05 * t * (1.0 - t) * 4.0 * smoothstep(0.45, 1.0, abs(vI.z)) * max(L.y + 0.4, 0.0); }
  c *= 1.0 - 0.35 * smoothstep(0.86, 1.0, t);
  c *= min(1.0, 0.7 / max(max(c.r, c.g), max(c.b, 1e-4)));
  gl_FragColor = vec4(c, 1.0);
}`;
    const mt = new B.ShaderMaterial("mult-trava", scene, "mult_trava", { attributes: ["position", "normal", "uv", "uv2"], uniforms: ["world", "viewProjection", "tW", "tC", "mlSh", ...MP.svet.imenaSh], samplers: ["mlShTex"] });
    mt.backFaceCulling = false;
    const sg = gfx.shadows, sh4 = new Float32Array(4);
    let ef = null;
    const put = (n, x, y, z, w) => ef.setFloat4(n, x, y, z, w);
    mt.onBindObservable.add(() => {
      ef = mt.getEffect();
      if (!ef) return;
      const w = window.Wind && window.Wind.gust, t = window.__windT ?? performance.now() / 1e3, g = camera.globalPosition;
      ef.setFloat4("tW", t, w ? w.x0 : 0, w ? w.t0 : -1e9, w ? w.amp : 0);
      ef.setFloat3("tC", g.x, g.y, g.z);
      MP.svet.kazhdyi(put);
      MP.sharR(sh4);
      ef.setFloat4("mlSg", sh4[0], sh4[1], sh4[2], est("shar") ? sh4[3] : 0);
      ef.setMatrix("mlSh", sg.getTransformMatrix());
      const sm = sg.getShadowMap();
      if (sm && sm.depthStencilTexture) ef.setDepthStencilTexture("mlShTex", sm);
    });
    const kuski = [];
    for (const [k, mas] of [...grup].sort((a, b) => a[0] - b[0])) {
      const q = G[k & 1], m = new B.Mesh("mult-trava." + k, scene), vd = new B.VertexData();
      vd.positions = q.pos;
      vd.normals = q.nor;
      vd.uvs = q.uv;
      vd.uvs2 = q.uv2;
      vd.indices = q.idx;
      vd.applyToMesh(m);
      m.material = mt;
      m.isPickable = false;
      m.thinInstanceSetBuffer("matrix", new Float32Array(mas), 16, true);
      m.thinInstanceRefreshBoundingInfo(true);
      m.freezeWorldMatrix();
      m.doNotSyncBoundingInfo = true;
      kuski.push(m);
    }
    MP.svet.trava = true;
    MP.trava = kuski;
    MP.stat.trava = { kustikov: vsego, travinok: Math.round(vsego * 8.5), kuskov: kuski.length };
    snyat.push(() => {
      MP.svet.trava = false;
      for (const m of kuski) m.dispose();
      mt.dispose();
    });
  });
})();
