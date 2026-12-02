"use strict";
window.MPFastUpdate = (mesh, kind, data) => {
  const vb = mesh.getVertexBuffer && mesh.getVertexBuffer(kind);
  if (vb && vb.isUpdatable() && vb.updateDirectly) vb.updateDirectly(data, 0);
  else mesh.updateVerticesData(kind, data);
};
window.MPSurface = /* @__PURE__ */ (() => {
  const N = 256, ID = { stone: 0.9, wood: 0.8, leaf: 0.7, bark: 0.6, plain: 1 };
  let raw = null;
  const hash = (x, y, s) => {
    let h = Math.imul(x * 374761393 + y * 668265263 + s * 2246822519, 1274126177);
    h = Math.imul(h ^ h >>> 13, 1274126177);
    return ((h ^ h >>> 16) >>> 0) / 4294967296;
  };
  const sm = (t) => t * t * (3 - 2 * t);
  function vn(u, v, px, py, s) {
    const x = u * px, y = v * py, x0 = Math.floor(x), y0 = Math.floor(y), fx = sm(x - x0), fy = sm(y - y0);
    const w = (a2, p) => (a2 % p + p) % p, a = hash(w(x0, px), w(y0, py), s), b = hash(w(x0 + 1, px), w(y0, py), s), c = hash(w(x0, px), w(y0 + 1, py), s), d = hash(w(x0 + 1, px), w(y0 + 1, py), s);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }
  function fbm(u, v, px, py, oct, s) {
    let f = 0, a = 0.5, t = 0;
    for (let o = 0; o < oct; o++) {
      f += a * vn(u, v, px << o, py << o, s + o * 17);
      t += a;
      a *= 0.5;
    }
    return f / t;
  }
  function cell(u, v, p, s) {
    const x = u * p, y = v * p, xi = Math.floor(x), yi = Math.floor(y);
    let d1 = 9, d2 = 9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const cx = xi + i, cy = yi + j, wx = (cx % p + p) % p, wy = (cy % p + p) % p;
      const dx = cx + hash(wx, wy, s) - x, dy = cy + hash(wx, wy, s + 5) - y, d = Math.hypot(dx * 1, dy * 1.35);
      if (d < d1) {
        d2 = d1;
        d1 = d;
      } else if (d < d2) d2 = d;
    }
    return [d1, d2];
  }
  function build() {
    const data = new Uint8Array(N * N * 4), cl = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N, i = (y * N + x) * 4;
      const big = fbm(u, v, 3, 3, 4, 11), grain = fbm(u, v, 24, 24, 2, 29), crk = Math.abs(fbm(u, v, 5, 5, 3, 47) - 0.5);
      let st = 0.62 * big + 0.28 * grain + 0.1;
      st -= 0.32 * Math.max(0, 1 - crk / 0.035);
      if (hash(x, y, 3) > 0.985) st += 0.12;
      const wv = fbm(u, v, 2, 4, 3, 61), ring = 0.5 + 0.5 * Math.sin((v * 9 + wv * 0.5) * Math.PI * 2), fib = fbm(u, v, 2, 20, 2, 73), streak = fbm(u, v, 1, 12, 3, 83);
      const wd = 0.28 + 0.14 * ring + 0.34 * streak + 0.18 * fib + 0.06 * fbm(u, v, 4, 6, 2, 79);
      const [c1, c2] = cell(u, v, 11, 91), [d1, d2] = cell(u, v, 19, 103), l1 = Math.min(1, Math.max(0, 1 - c1 * 1.3)) * 0.6 + Math.min(1, (c2 - c1) * 3) * 0.4, l2 = Math.min(1, Math.max(0, 1 - d1 * 1.3)) * 0.6 + Math.min(1, (d2 - d1) * 3) * 0.4;
      const lf = 0.45 * Math.max(l1, l2 * 0.9) + 0.25 * Math.min(l1, l2) + 0.3 * fbm(u, v, 3, 3, 3, 97);
      const fur = fbm(u, v, 18, 3, 3, 113), plt = fbm(u, v, 6, 2, 2, 127), bk = 0.25 + 0.55 * sm(Math.min(1, Math.max(0, (fur - 0.35) * 2.6))) + 0.2 * plt;
      data[i] = cl(st);
      data[i + 1] = cl(wd);
      data[i + 2] = cl(lf);
      data[i + 3] = cl(bk);
    }
    return data;
  }
  function texture(B, scene) {
    if (raw && raw.getScene() === scene && !raw.isDisposed?.()) return raw;
    raw = new B.RawTexture(build(), N, N, B.Constants.TEXTUREFORMAT_RGBA, scene, true, false, B.Texture.TRILINEAR_SAMPLINGMODE);
    raw.name = "mp-surface";
    raw.wrapU = raw.wrapV = B.Texture.WRAP_ADDRESSMODE;
    raw.anisotropicFilteringLevel = 4;
    return raw;
  }
  function attach(B, mat, o = {}) {
    const scene = mat.getScene(), tex = o.tex || texture(B, scene);
    const deck = o.deck || null;
    const sc = o.scale || [1.6, 1.1, 3.2, 2.2], bp = o.bump || [1, 0.7, 0.9, 1], ca = o.color || [0.55, 0.42, 0.45, 0.5];
    const P = class extends B.MaterialPluginBase {
      constructor(m) {
        super(m, "MPSurface", 205, { MPSURF: false, MPSURF_FIXED: false });
        this._enable(true);
      }
      prepareDefines(d) {
        d.MPSURF = true;
        d.MPSURF_FIXED = o.id != null;
      }
      getClassName() {
        return "MPSurfacePlugin";
      }
      getSamplers(s) {
        s.push("mpsSampler");
        if (deck) s.push("mpsDeckC", "mpsDeckN");
      }
      getActiveTextures(a) {
        a.push(tex);
        if (deck) a.push(deck.c, deck.n);
      }
      getAnimatables() {
      }
      hasTexture(t) {
        return t === tex || deck && (t === deck.c || t === deck.n);
      }
      isReadyForSubMesh() {
        return tex.isReady() && (!deck || deck.c.isReady() && deck.n.isReady());
      }
      getUniforms() {
        return {
          ubo: [{ name: "mpsP", size: 4, type: "vec4" }, { name: "mpsScale", size: 4, type: "vec4" }, { name: "mpsBump", size: 4, type: "vec4" }, { name: "mpsCol", size: 4, type: "vec4" }],
          fragment: "uniform vec4 mpsP; uniform vec4 mpsScale; uniform vec4 mpsBump; uniform vec4 mpsCol;"
        };
      }
      bindForSubMesh(ub) {
        const low = window.ClassicGame?.getQuality?.().quality === "low";
        ub.updateFloat4("mpsP", o.id ?? -1, o.far ?? 16, window.__surfOff ? 0 : 1, window.__surfDbg ? 1 : window.__surfMode || (low ? 2 : 0));
        ub.updateFloat4("mpsScale", ...sc);
        ub.updateFloat4("mpsBump", ...bp);
        ub.updateFloat4("mpsCol", ...ca);
        ub.setTexture("mpsSampler", tex);
        if (deck) {
          ub.setTexture("mpsDeckC", deck.c);
          ub.setTexture("mpsDeckN", deck.n);
        }
      }
      getCustomCode(shader) {
        if (shader === "vertex") return { CUSTOM_VERTEX_MAIN_END: "\n#if defined(VERTEXCOLOR) && !defined(MPSURF_FIXED)\nvColor.a = colorUpdated.a;\n#endif\n" };
        if (shader !== "fragment") return null;
        return {
          CUSTOM_FRAGMENT_DEFINITIONS: (deck ? "uniform sampler2D mpsDeckC;\nuniform sampler2D mpsDeckN;\n" : "") + "uniform sampler2D mpsSampler;\n#ifdef WEBGL2\n#define MPS_TEX(uv, gx, gy) textureGrad(mpsSampler, uv, gx, gy)\n#define MPS_TEX2(s, uv, gx, gy) textureGrad(s, uv, gx, gy)\n#else\n#define MPS_TEX(uv, gx, gy) texture2D(mpsSampler, uv)\n#define MPS_TEX2(s, uv, gx, gy) texture2D(s, uv)\n#endif\n",
          CUSTOM_FRAGMENT_UPDATE_DIFFUSE: `
          {
          #ifdef MPSURF_FIXED
            float mpsId = mpsP.x;
          #elif defined(VERTEXCOLOR)
            float mpsId = vColor.a;
          #else
            float mpsId = 1.0;
          #endif
            vec3 mpsDx = dFdx(vPositionW), mpsDy = dFdy(vPositionW);   // \u043F\u0440\u043E\u0438\u0437\u0432\u043E\u0434\u043D\u044B\u0435 \u2014 \u0432\u043D\u0435 \u0432\u0435\u0442\u0432\u043B\u0435\u043D\u0438\u0439 (\u0432\u043D\u0443\u0442\u0440\u0438 \u043D\u0435\u043E\u0434\u043D\u043E\u0440\u043E\u0434\u043D\u043E\u0433\u043E if \u043E\u043D\u0438 \u043D\u0435 \u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0435\u043D\u044B)
            ${deck ? `
            if (abs(mpsId - 0.75) < 0.02 && mpsP.z > 0.5) {   // PLANKS012: \u043D\u0430\u0441\u0442\u0438\u043B \u2014 \u0442\u0435\u043A\u0441\u0442\u0443\u0440\u0430 \u0434\u043E\u0441\u043E\u043A ambientCG (\u0446\u0432\u0435\u0442 + NormalGL), \u0442\u0440\u0438\u043F\u043B\u0430\u043D\u0430\u0440\u043D\u043E \u043F\u043E \u043C\u0438\u0440\u0443
              vec3 dN = abs(normalize(vNormalW)); vec3 dW = dN * dN * dN * dN; dW /= (dW.x + dW.y + dW.z);
              float dS = ${deck.scale.toFixed(4)};
              vec3 dP = vPositionW * dS;
              vec2 uX = dP.zy, uY = dP.zx, uZ = dP.xy;   // \u0437\u0435\u0440\u043D\u043E \u0432\u0434\u043E\u043B\u044C u: \u043D\u0430 \u0432\u0435\u0440\u0445\u0443 u = z (\u043F\u043E\u043F\u0435\u0440\u0451\u043A \u0442\u0440\u043E\u043F\u044B, \u0432\u0434\u043E\u043B\u044C \u0434\u043E\u0441\u043A\u0438)
              vec2 gx1 = mpsDx.zy * dS, gx2 = mpsDy.zy * dS, gy1 = mpsDx.zx * dS, gy2 = mpsDy.zx * dS, gz1 = mpsDx.xy * dS, gz2 = mpsDy.xy * dS;
              vec3 cX = MPS_TEX2(mpsDeckC, uX, gx1, gx2).rgb, cY = MPS_TEX2(mpsDeckC, uY + vec2(0.37, 0.11), gy1, gy2).rgb, cZ = MPS_TEX2(mpsDeckC, uZ, gz1, gz2).rgb;
              vec3 tc = cX * dW.x + cY * dW.y + cZ * dW.z;
              float vl = clamp(dot(baseColor.rgb, vec3(0.3333)) / 0.24, 0.45, 1.5);   // \u0442\u043E\u043D \u0438 AO \u043E\u0442 \u0432\u0435\u0440\u0448\u0438\u043D (\u043E\u0442\u0442\u0435\u043D\u043E\u043A \u043A\u0430\u0436\u0434\u043E\u0439 \u0434\u043E\u0441\u043A\u0438, \u043D\u0438\u0437 \u0442\u0435\u043C\u043D\u0435\u0435)
              baseColor.rgb = tc * vec3(${deck.tint}) * vl;
              float dFade = 1.0 - smoothstep(10.0, 20.0, length(vEyePosition.xyz - vPositionW));
              vec3 nX = MPS_TEX2(mpsDeckN, uX, gx1, gx2).rgb * 2.0 - 1.0, nY = MPS_TEX2(mpsDeckN, uY + vec2(0.37, 0.11), gy1, gy2).rgb * 2.0 - 1.0, nZ = MPS_TEX2(mpsDeckN, uZ, gz1, gz2).rgb * 2.0 - 1.0;
              vec3 dn = dW.y * (nY.x * vec3(0.0, 0.0, 1.0) + nY.y * vec3(1.0, 0.0, 0.0)) + dW.x * (nX.x * vec3(0.0, 0.0, 1.0) + nX.y * vec3(0.0, 1.0, 0.0)) + dW.z * (nZ.x * vec3(1.0, 0.0, 0.0) + nZ.y * vec3(0.0, 1.0, 0.0));
              dn -= normalW * dot(dn, normalW);
              normalW = normalize(normalW + dn * ${deck.bump.toFixed(3)} * dFade);
            }` : ""}
            vec4 mpsSel = vec4(step(abs(mpsId - 0.9), 0.04), step(abs(mpsId - 0.8), 0.04), step(abs(mpsId - 0.7), 0.04), step(abs(mpsId - 0.6), 0.04));
            float mpsOn = dot(mpsSel, vec4(1.0)) * mpsP.z;
            if (mpsOn > 0.5) {
              float mpsDist = length(vEyePosition.xyz - vPositionW);
              float mpsFade = 1.0 - smoothstep(mpsP.y * 0.45, mpsP.y, mpsDist);
              float mpsCFade = 1.0 - smoothstep(mpsP.y, mpsP.y * 3.0, mpsDist);
              vec3 mpsN = abs(normalize(vNormalW)); vec3 mpsW = mpsN * mpsN * mpsN * mpsN; mpsW /= (mpsW.x + mpsW.y + mpsW.z);
              float mpsS = dot(mpsSel, mpsScale);
              vec3 mpsP3 = vPositionW * mpsS;
              vec2 mpsUX = mpsP3.zy, mpsUY = mpsP3.zx, mpsUZ = mpsP3.xy;
              vec2 dXx = mpsDx.zy * mpsS, dXy = mpsDy.zy * mpsS, dYx = mpsDx.zx * mpsS, dYy = mpsDy.zx * mpsS, dZx = mpsDx.xy * mpsS, dZy = mpsDy.xy * mpsS;
              vec4 mpsTX = MPS_TEX(mpsUX, dXx, dXy), mpsTY = MPS_TEX(mpsUY, dYx, dYy), mpsTZ = MPS_TEX(mpsUZ, dZx, dZy);
              float mpsH = dot(mpsSel, mpsTX * mpsW.x + mpsTY * mpsW.y + mpsTZ * mpsW.z);
              if (mpsP.w < 2.5) baseColor.rgb *= mix(1.0, 0.62 + 0.76 * mpsH, dot(mpsSel, mpsCol) * mpsCFade);
              float mpsMF = mpsSel.x * smoothstep(3.0, 10.0, mpsDist) * (1.0 - smoothstep(mpsP.y * 3.0, mpsP.y * 5.0, mpsDist));
              if (mpsMF > 0.002 && mpsP.w < 2.5) {
                float mpsK = 0.4; vec3 mpsQ = mpsP3 * mpsK;
                vec4 mpsMT = MPS_TEX(mpsQ.zy, dXx * mpsK, dXy * mpsK) * mpsW.x + MPS_TEX(mpsQ.zx, dYx * mpsK, dYy * mpsK) * mpsW.y + MPS_TEX(mpsQ.xy, dZx * mpsK, dZy * mpsK) * mpsW.z;
                float mpsM = mpsMT.r, mpsL = smoothstep(0.52, 0.7, mpsMT.b) * smoothstep(0.25, 0.75, mpsMT.g);
                baseColor.rgb *= mix(1.0, 0.56 + 0.9 * mpsM, 0.85 * mpsMF);
                baseColor.rgb = mix(baseColor.rgb, baseColor.rgb * vec3(1.1, 1.07, 0.86) + vec3(0.035, 0.03, 0.0), mpsL * 0.6 * mpsMF);
              }
              if (mpsFade > 0.0 && abs(mpsP.w - 2.0) > 0.5) {
                vec3 mpsFw = (abs(mpsDx) + abs(mpsDy)) * mpsS;
                float mpsE0 = max(max(mpsFw.x, mpsFw.y), mpsFw.z), mpsE = clamp(mpsE0 * 1.25, 3.0 / 256.0, 0.125);
                mpsFade *= 1.0 - smoothstep(1.0 / 256.0, 3.5 / 256.0, mpsE0);   // \u043F\u0438\u043A\u0441\u0435\u043B\u044C \u043A\u0440\u0443\u043F\u043D\u0435\u0435 1,5\u20135 \u0442\u0435\u043A\u0441\u0435\u043B\u0435\u0439: \u043C\u0435\u043B\u043A\u0438\u0439 \u0440\u0435\u043B\u044C\u0435\u0444 \u0443\u0436\u0435 \u043D\u0435 \u0440\u0430\u0437\u0440\u0435\u0448\u0430\u0435\u0442\u0441\u044F \u2014 \u0433\u0430\u0441\u0438\u043C, \u0430 \u043D\u0435 \u043C\u0435\u0440\u0446\u0430\u0435\u043C
                float hX = dot(mpsSel, mpsTX), hY = dot(mpsSel, mpsTY), hZ = dot(mpsSel, mpsTZ);
                vec2 gX = vec2(dot(mpsSel, MPS_TEX(mpsUX + vec2(mpsE, 0.0), dXx, dXy)) - hX, dot(mpsSel, MPS_TEX(mpsUX + vec2(0.0, mpsE), dXx, dXy)) - hX) / mpsE;
                vec2 gY = vec2(dot(mpsSel, MPS_TEX(mpsUY + vec2(mpsE, 0.0), dYx, dYy)) - hY, dot(mpsSel, MPS_TEX(mpsUY + vec2(0.0, mpsE), dYx, dYy)) - hY) / mpsE;
                vec2 gZ = vec2(dot(mpsSel, MPS_TEX(mpsUZ + vec2(mpsE, 0.0), dZx, dZy)) - hZ, dot(mpsSel, MPS_TEX(mpsUZ + vec2(0.0, mpsE), dZx, dZy)) - hZ) / mpsE;
                vec3 mpsG = vec3(0.0, gX.y, gX.x) * mpsW.x + vec3(gY.y, 0.0, gY.x) * mpsW.y + vec3(gZ.x, gZ.y, 0.0) * mpsW.z;
                mpsG -= normalW * dot(mpsG, normalW);
                normalW = normalize(normalW - dot(mpsSel, mpsBump) * 0.05 * mpsFade * mpsG);
              }
              if (abs(mpsP.w - 1.0) < 0.5) baseColor.rgb = vec3(mpsH, mpsSel.y, mpsSel.x);
            }
          }`
        };
      }
    };
    return new P(mat);
  }
  return { ID, attach, texture };
})();
