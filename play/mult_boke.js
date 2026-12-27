"use strict";
(function() {
  const MP = window.MPMult;
  if (!MP) return;
  MP.ustanovki.push(({ B, scene, engine, camera, api, P, est, ctx, snyat }) => {
    if (!est("boke") || !(P.bokS > 0)) return;
    const gh = ctx.groundHeight, sun = [-P.dx, 1, -P.dz], sl = Math.hypot(...sun), V = [], Q = new B.Vector3(), cel = /* @__PURE__ */ new Map();
    let sd = 7;
    const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
    for (const m of scene.meshes) {
      if (!m.material || m.material.name !== "alps-vc-veg" || !m.geometry || !m.isEnabled()) continue;
      const p = m.getVerticesData("position"), n = m.getVerticesData("normal"), W = m.computeWorldMatrix(true);
      if (!p || !n) continue;
      const w = W.m, sh = Math.max(1, Math.floor(p.length / 3 / 9e3));
      for (let i = 0; i < p.length; i += 3 * sh) {
        B.Vector3.TransformCoordinatesFromFloatsToRef(p[i], p[i + 1], p[i + 2], W, Q);
        if (Q.z < 4.5 || Q.y - gh(Q.x) < 0.9) continue;
        const a = n[i], b = n[i + 1], c = n[i + 2], nx = a * w[0] + b * w[4] + c * w[8], ny = a * w[1] + b * w[5] + c * w[9], nz = a * w[2] + b * w[6] + c * w[10], l = Math.hypot(nx, ny, nz) || 1;
        const s = (nx * sun[0] + ny * sun[1] + nz * sun[2]) / l / sl, r = rnd();
        if (s < 0.25 || nz / l > 0.35 || r > 0.5) continue;
        const k = Math.round(Q.x / 0.42) + "," + Math.round(Q.y / 0.42) + "," + Math.round(Q.z / 1.5), e = cel.get(k);
        if (!e || e[3] < s + r) cel.set(k, [Q.x, Q.y, Q.z, s + r]);
      }
    }
    const kart = () => {
      const img = (u) => new Promise((r) => {
        const i = new Image();
        i.onload = () => {
          const c = document.createElement("canvas"), w = c.width = 1024, h = c.height = Math.max(1, Math.round(1024 * i.height / i.width)), g = c.getContext("2d", { willReadFrequently: true });
          g.drawImage(i, 0, 0, w, h);
          const d = g.getImageData(0, 0, w, h).data;
          r((x, y) => {
            if (y < 0 || y > 1) return null;
            const k = (Math.min(h - 1, Math.floor(y * h)) * w + Math.floor((x - Math.floor(x)) * w)) * 4;
            return d[k + 3] > 215 ? [d[k], d[k + 1], d[k + 2]] : null;
          });
        };
        i.onerror = () => r(() => null);
        i.src = u;
      });
      return Promise.all([img("assets/lb/lb_ridge.webp?v=lb1208r"), img("assets/lb/lb_forest_near.webp?v=lb1213a")]).then(([a, b]) => {
        const hw = 0.165 * 3072 / 409, hF = 0.3225, lw = hF * 2068 / 360, D = 0.045;
        for (let X = 0; X < 7.2; X += D) for (let y = 0.29; y < 0.68; y += D) {
          let best = null, sum = 0, m = 0;
          for (let i = 0; i < 9; i++) {
            const x = X + rnd() * D, q = y + rnd() * D, c = b((x + 0.31 * lw) / lw, (q - 0.3725) / hF) || a(x / hw, (q - 0.29) / 0.165);
            if (!c) continue;
            const l = c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1;
            sum += l;
            m++;
            if (!best || l > best[3]) best = [x, q, -1, l];
          }
          if (best && m > 5 && best[3] > 60 && best[3] > sum / m * 1.12 && rnd() < 0.4) V.push([rnd(), best]);
        }
        MP.stat.boke.kart = V.length - MP.stat.boke.derev;
      });
    };
    for (const e of cel.values()) V.push([rnd(), e]);
    MP.stat.boke = { derev: V.length };
    let zhiv = true, vb = null, ib = null, N = 0;
    const sobrat = () => {
      if (!zhiv) return;
      V.sort((a, b) => a[0] - b[0]);
      N = V.length;
      if (!N) return;
      const po = new Float32Array(N * 12), uv = new Float32Array(N * 8), ta = new Float32Array(N * 16), I = new Uint32Array(N * 6);
      V.forEach(([, e], i) => {
        const f = rnd() * 6.283, r = 0.78 + 0.44 * rnd(), y = 0.35 + 0.65 * rnd() ** 1.6, c = rnd();
        for (let j = 0; j < 4; j++) {
          po.set([e[0], e[1], e[2]], (i * 4 + j) * 3);
          uv.set([j & 1 ? 1 : -1, j & 2 ? 1 : -1], (i * 4 + j) * 2);
          ta.set([f, r, y, c], (i * 4 + j) * 4);
        }
        I.set([0, 1, 2, 2, 1, 3].map((k) => k + i * 4), i * 6);
      });
      vb = { position: new B.VertexBuffer(engine, po, "position", false, false, 3), uv: new B.VertexBuffer(engine, uv, "uv", false, false, 2), tA: new B.VertexBuffer(engine, ta, "tA", false, false, 4) };
      ib = engine.createIndexBuffer(I);
    };
    kart().then(sobrat, sobrat);
    B.Effect.ShadersStore.multBokeVertexShader = `precision highp float; precision highp sampler2D;
attribute vec3 position; attribute vec2 uv; attribute vec4 tA; uniform mat4 vp; uniform vec4 bF; uniform vec4 bP; uniform vec4 bR; uniform vec4 bL; uniform sampler2D mDep; varying vec2 vP; varying vec2 vS; varying vec4 vC;
float zz(vec2 u) { ivec2 m = textureSize(mDep, 0); float d = texelFetch(mDep, clamp(ivec2(u * vec2(m)), ivec2(0), m - 1), 0).r; return d >= 0.999995 ? 1.0e4 : bP.z / (d * 2.0 - 1.0 - bP.y); }
void main() {
  bool kr = position.z < 0.0; vec4 c = kr ? vec4(((position.x - bL.x) / bP.x * 2.0 - 1.0) * 4000.0, (1.0 - 2.0 * position.y) * 4000.0, 0.0, 4000.0) : vp * vec4(position, 1.0); float z = c.w; gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vP = uv; vS = vec2(0.0); vC = vec4(0.0);
  float k = clamp((1.0 - bF.x / max(z, 0.1) - bF.y) / bF.z, 0.0, 1.0); if (k < 0.02) return;
  vec2 n = c.xy / z; if (max(abs(n.x), abs(n.y)) > 1.08) return;
  vec2 u = n * 0.5 + 0.5, r = bR.x * tA.y * (0.55 + 0.45 * k) * vec2(1.0 / bP.x, 1.0); float v = 0.0;
  for (int i = 0; i < 5; i++) { float a = float(i) * 1.2566; v += step(z - 0.9, zz(u + (i == 0 ? vec2(0.0) : vec2(cos(a), sin(a)) * r * 0.8))); }
  v = smoothstep(0.3, 1.0, v * 0.2) * smoothstep(0.02, 0.16, k) * tA.z * (0.72 + 0.28 * sin(bP.w * (0.7 + tA.w) + tA.x)); if (v < 0.01) return;
  vS = vec2(n.x, n.y / bP.x) * bR.w; vC = vec4(mix(vec3(1.0, 0.86, 0.50), vec3(0.95, 1.0, 0.66), tA.w) * v * bR.y, bR.x * tA.y * (0.55 + 0.45 * k));
  gl_Position = vec4(n + uv * r * 2.0, 0.0, 1.0);
}`;
    B.Effect.ShadersStore.multBokeFragmentShader = `precision highp float; varying vec2 vP; varying vec2 vS; varying vec4 vC; uniform vec4 bR; uniform float bH;
void main() {
  float d = min(1.0 - length(vP), 1.0 - length(vP + vS)); if (d <= 0.0) discard;
  float px = 1.0 / max(vC.a * bH, 1.0), w = max(0.15, px * 1.4), q = d / w;
  gl_FragColor = vec4(vC.rgb * smoothstep(0.0, px * 1.6, d) * mix(1.0 - 0.38 * bR.z, 1.0 + 1.15 * bR.z, exp(-q * q)), 0.0);
}`;
    const ef = new B.Effect({ vertex: "multBoke", fragment: "multBoke" }, ["position", "uv", "tA"], ["vp", "bF", "bP", "bR", "bL", "bH"], ["mDep"], engine);
    const o = scene.onAfterCameraRenderObservable.add((c) => {
      const w = MP.T && MP.T.scn && MP.T.scn.inputTexture, d = w && w._depthStencilTexture;
      if (c !== camera || !MP.on || !d || !vb || !ef.isReady() || !(P.bokS > 0)) return;
      const p = camera.getProjectionMatrix().m, H = engine.getRenderHeight();
      engine.setViewport(camera.viewport);
      engine.enableEffect(ef);
      engine.setState(false);
      engine.setDepthBuffer(false);
      engine.setDepthWrite(false);
      engine.setAlphaMode(B.Constants.ALPHA_SCREENMODE);
      ef.setMatrix("vp", scene.getTransformMatrix());
      ef.setFloat4("bF", P.fok, P.dofN, P.dofK, 0);
      ef.setFloat4("bP", engine.getRenderWidth() / H, p[10], p[14], (window.__windT ?? performance.now() / 1e3) % 3600);
      ef.setFloat4("bR", P.bokR, P.bokS, P.obod, P.limon);
      ef.setFloat("bH", H);
      {
        const as = engine.getRenderWidth() / H, fin = ctx.finishX || 165;
        ef.setFloat4("bL", 2.6 * 0.76 * Math.max(Math.max(as, 2.4) - as, 1e-4) * Math.max(0, Math.min(1, api.actor.position.x / fin)), 0, 0, 0);
      }
      ef._bindTexture("mDep", d);
      engine.bindBuffers(vb, ib, ef);
      engine.drawElementsType(0, 0, Math.min(N, Math.round(N * P.bokN)) * 6);
      engine.setAlphaMode(0);
      engine.setDepthBuffer(true);
      engine.setDepthWrite(true);
    });
    snyat.push(() => {
      scene.onAfterCameraRenderObservable.remove(o);
      zhiv = false;
      if (vb) {
        for (const k in vb) vb[k].dispose();
        engine._releaseBuffer(ib);
      }
    });
  });
})();
