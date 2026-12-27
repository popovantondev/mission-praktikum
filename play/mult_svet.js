"use strict";
(function() {
  const MP = window.MPMult;
  if (!MP) return;
  MP.glsl.svet = `
float mlTen(vec3 p) {
  vec4 q = mlSh * vec4(p, 1.0); vec3 u = vec3(q.xy * 0.5 + 0.5, q.z * 0.5 + 0.5 - mlL.w); float k = max(abs(q.x), abs(q.y));
  if (k > 0.99 || u.z >= 1.0) return 1.0;
  const float e = 0.8 / 1024.0;
  float s = texture(mlShTex, u + vec3(e, 0.4 * e, 0.0)) + texture(mlShTex, u + vec3(-0.4 * e, e, 0.0)) + texture(mlShTex, u + vec3(-e, -0.4 * e, 0.0)) + texture(mlShTex, u + vec3(0.4 * e, -e, 0.0));
  return mix(s * 0.25, 1.0, smoothstep(0.85, 0.99, k));
}
float mlObl(vec2 p) {
  vec2 q = p * 0.062 + vec2(mlK.w * 0.012, mlK.w * 0.004);
  float v = sin(q.x * 1.7 + sin(q.y * 1.3) * 1.4) + 0.8 * sin(q.y * 2.1 + q.x * 0.8 + 1.7) + 0.35 * sin(q.x * 3.1 - q.y * 1.9);
  return mix(mlS.w, 1.0, smoothstep(-1.2, 0.2, v));
}
float mlShar(vec3 p, vec4 b) {
  vec3 o = b.xyz - p; float t = dot(o, mlL.xyz); if (b.w <= 0.0 || t <= 0.0 || t > 6.0) return 1.0;
  return mix(0.15, 1.0, smoothstep(b.w * (0.80 - 0.10 * t), b.w * (1.12 + 0.12 * t), length(o - mlL.xyz * t)));
}
float mlH2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float mlSh1(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mlH2(i), mlH2(i + vec2(1.0, 0.0)), f.x), mix(mlH2(i + vec2(0.0, 1.0)), mlH2(i + vec2(1.0, 1.0)), f.x), f.y); }
float mlH3(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
vec4 mlSh3(vec3 x) { vec3 i = floor(x), f = fract(x), u = f * f * (3.0 - 2.0 * f), d = 6.0 * f * (1.0 - f); vec2 o = vec2(0.0, 1.0);
  float a = mlH3(i), b = mlH3(i + o.yxx), c = mlH3(i + o.xyx), e = mlH3(i + o.yyx), g = mlH3(i + o.xxy), h = mlH3(i + o.yxy), k = mlH3(i + o.xyy), l = mlH3(i + o.yyy);
  float k1 = b - a, k2 = c - a, k3 = g - a, k4 = a - b - c + e, k5 = a - c - g + k, k6 = a - b - g + h, k7 = -a + b + c - e + g - h - k + l;
  return vec4(a + k1 * u.x + k2 * u.y + k3 * u.z + k4 * u.x * u.y + k5 * u.y * u.z + k6 * u.z * u.x + k7 * u.x * u.y * u.z, d * (vec3(k1, k2, k3) + u.yzx * vec3(k4, k5, k6) + u.zxy * vec3(k6, k4, k5) + k7 * u.yzx * u.zxy)); }
#ifdef MULT_TROPA
float mlBug(vec2 p) { return mlSh1(p * vec2(1.5, 2.3)) * 0.050 + mlSh1(p * vec2(5.3, 7.1) + 3.7) * 0.016 + mlSh1(p * vec2(15.0, 19.0) + 9.1) * 0.0045; }
void mlKam(vec2 p, float sh, float dolya, float px, inout vec3 a, inout vec3 n, inout float ten) {
  vec2 c = floor(p / sh), h = vec2(mlH2(c), mlH2(c + 17.3)), g = vec2(mlH2(c + 41.7), mlH2(c + 73.1)); if (h.x > dolya) return;
  float r = sh * mix(0.13, 0.27, g.x * g.x), an = g.y * 6.2832, cs = cos(an), sn = sin(an);
  vec2 q = p - (c + 0.5 + (h.yx - 0.5) * vec2(0.36, 0.36)) * sh; h.x /= dolya;
  vec2 w = vec2(cs * q.x + sn * q.y, (cs * q.y - sn * q.x) * mix(1.15, 1.7, h.x)); float vid = smoothstep(0.8, 2.2, r / px);
  vec2 tq = q + normalize(mlL.xz) * r * 0.75, tw = vec2(cs * tq.x + sn * tq.y, (cs * tq.y - sn * tq.x) * mix(1.15, 1.7, h.x));
  ten *= 1.0 - 0.60 * vid * (1.0 - smoothstep(0.6, 1.25, length(tw) / r));
  float d = length(w) / r, k = vid * (1.0 - smoothstep(1.0 - px / r, 1.0 + px / r, d));
  vec3 kn = normalize(vec3(q.x / r * 0.95, 0.75, q.y / r * 0.95)); n = normalize(mix(n, kn, k)); ten = mix(ten, 1.0, k);
  a = mix(a, mix(vec3(0.30, 0.25, 0.19), vec3(0.50, 0.44, 0.35), h.x) * (0.75 + 0.5 * g.x), k * 0.85);
}
#endif
vec3 mlNebo(vec3 n) { return mix(mlZ.rgb, mlS.rgb, n.y * 0.5 + 0.5); }
vec3 mlZelen(vec3 a) { float w = clamp((a.g - max(a.r, a.b)) / max(a.g, 0.02) * 4.0, 0.0, 1.0), l = dot(a, vec3(0.2126, 0.7152, 0.0722)); return mix(a, mix(vec3(l), a, mlT.w) * mlT.rgb, w); }
`;
  const VID = [
    [7, /^(kit-glow-|kit-gate-glow|kit-halo)/],
    [8, /^hero-halo-mat/],
    [null, /^(hero|actor|kit-(confetti|dust)|life-mat-midges|PLACEHOLDER|lb-ray$)/],
    [6, /^(soft-shadows|shadow-|cow-shadow|sheep-shadow|kit-debris-shadow|kit-pop-shadow)/],
    [4, /^kit-sign-m-/],
    [1, /^(alps-vc-veg|kit-plant-m)$/],
    [2, /^(verge-paint|tuft)$/],
    [3, /^(cow-|purple-cow|sheep-mat|life-mat|lb-branch)/],
    [5, /^(meadow|pasture|slope-grass|alps-grass-light|verge-edge|course-path-paint|house-path-mat|brake-stripe|lb-decals|ground-mark|turf|earth)/]
  ];
  const vidOf = (m) => {
    for (const [v, re] of VID) if (re.test(m.name)) return v;
    return m.disableLighting ? 3 : 0;
  };
  MP.ustanovki.push(({ B, scene, gfx, P, est, ctx, snyat }) => {
    if (!est("svet")) return;
    const sg = gfx.shadows, sun = ctx.lights.sun, prosvet = est("prosvet"), kray = est("kray"), obl = est("obl") ? P.obl : 1;
    const S = MP.svet = { t: 0, tick: () => {
      const w = window.__windT ?? performance.now() / 1e3;
      S.t = Math.floor(w % 5e3 * 4) / 4;
    } };
    scene.onBeforeRenderObservable.add(S.tick);
    S.kazhdyi = (put) => {
      const d = sun.direction;
      put("mlL", -d.x, -d.y, -d.z, P.bias);
      put("mlK", P.sun[0], P.sun[1], P.sun[2], S.t);
      put("mlS", P.nebo[0], P.nebo[1], P.nebo[2], obl);
      put("mlZ", P.zem[0], P.zem[1], P.zem[2], kray ? P.kray : 0);
      put("mlT", P.zelT[0], P.zelT[1], P.zelT[2], P.zelS);
      put("mlR", P.krayC[0], P.krayC[1], P.krayC[2], prosvet ? P.listva : 0);
      put("mlB", P.tab[0], P.tab[1], P.tab[2], S.trava ? P.zamena + (S.zad ? 1 : 0) + (S.kromka ? 1 : 0) + (S.vid ? 0.25 : 0) : 0);
    };
    S.imena = ["mlL", "mlK", "mlS", "mlZ", "mlT", "mlR", "mlB"];
    S.imenaSh = [...S.imena, "mlSg"];
    const plugs = /* @__PURE__ */ new Set(), sh4 = new Float32Array(4), FL = (v) => v.toFixed(1);
    let nov = 0;
    const sSharom = (v) => v === 2 || v === 5, DOSKI = /^path-decor-lit$/;
    let novD = false;
    class Svet extends B.MaterialPluginBase {
      get imena() {
        return sSharom(this.vid ?? nov) || (this.doski ?? novD) ? S.imenaSh : S.imena;
      }
      constructor(m, vid) {
        super(m, "MultSvet", 900, { MULT: false, MULT_UN: false, MULT_VYR: false, MULT_DOSKI: false, MULT_TROPA: false, MULT_KAMEN: 0, MULT_VID: 0 });
        this.vid = vid;
        this.doski = novD;
        this.tropa = est("tropa") && m.name === "course-path-paint";
        this.kamen = !est("kamen") ? 0 : m.name === "kit-stone-m" ? 2 : m.name === "kit-plaster-m" ? 3 : m.name === "kit-shed-wood-m" ? 4 : /^(alps-vc|path-decor-lit|mult-melochi)$/.test(m.name) ? 1 : 0;
        this.un = !!m.disableLighting;
        this.vyr = /^lb-branch/.test(m.name);
        this._ub = null;
        this._put = (n, x, y, z, w) => this._ub.updateFloat4(n, x, y, z, w);
        this._enable(true);
        plugs.add(this);
      }
      prepareDefines(df) {
        df.MULT = MP.ok !== false;
        df.MULT_UN = this.un;
        df.MULT_VYR = this.vyr;
        df.MULT_DOSKI = this.doski;
        df.MULT_TROPA = this.tropa;
        df.MULT_KAMEN = this.kamen;
        df.MULT_VID = this.vid;
      }
      getClassName() {
        return "MultSvetPlugin";
      }
      getAttributes(a) {
        if ((this.vid ?? nov) === 1) a.push("mlUv");
      }
      getSamplers(s) {
        s.push("mlShTex");
      }
      getUniforms() {
        return { ubo: [{ name: "mlSh", size: 16, type: "mat4" }, ...this.imena.map((name) => ({ name, size: 4, type: "vec4" }))], fragment: "uniform mat4 mlSh;" + this.imena.map((n) => " uniform vec4 " + n + ";").join("") };
      }
      bindForSubMesh(ub) {
        this._ub = ub;
        S.kazhdyi(this._put);
        if (this.vid > 5) return;
        if (sSharom(this.vid) || this.doski) {
          MP.sharR(sh4);
          ub.updateFloat4("mlSg", sh4[0], sh4[1], sh4[2], est("shar") ? sh4[3] : 0);
        }
        ub.updateMatrix("mlSh", sg.getTransformMatrix());
        const ef = this._material.getEffect(), sm = sg.getShadowMap();
        if (ef && sm && sm.depthStencilTexture) ef.setDepthStencilTexture("mlShTex", sm);
      }
      getCustomCode(sh) {
        if (sh === "vertex" && (this.vid ?? nov) === 1) return { CUSTOM_VERTEX_DEFINITIONS: "attribute vec2 mlUv; varying vec2 mlLp;", CUSTOM_VERTEX_MAIN_END: "mlLp = mlUv;" };
        if (sh === "vertex") return (this.vid ?? nov) !== 2 ? null : { CUSTOM_VERTEX_DEFINITIONS: "varying float mlVes;", CUSTOM_VERTEX_MAIN_END: "#ifdef VERTEXCOLOR\nmlVes = colorUpdated.a;\n#else\nmlVes = 1.0;\n#endif" };
        if (sh !== "fragment") return null;
        return { CUSTOM_FRAGMENT_DEFINITIONS: ((this.vid ?? nov) === 2 ? "varying float mlVes;\n" : (this.vid ?? nov) === 1 ? "varying vec2 mlLp;\n" : "") + "#if defined(MULT) && MULT_VID < 6\nuniform highp sampler2DShadow mlShTex;\n" + MP.glsl.svet + "#endif\n", CUSTOM_FRAGMENT_BEFORE_FRAGCOLOR: `
#ifdef MULT
#if MULT_VID == 6
  color.rgb = pow(max(baseColor.rgb * clamp(emissiveColor, 0.0, 1.0), vec3(0.0)), vec3(2.2)); color.a = 1.0 - pow(max(1.0 - color.a, 0.0), 1.7);
  color.a *= 1.0 - smoothstep(0.015, 0.06, dot(color.rgb, vec3(0.2126, 0.7152, 0.0722)));
  color.a *= smoothstep(-1.95, -1.65, vPositionW.z);
#elif MULT_VID == 8
  color.rgb = vec3(0.30, 0.62, 1.10); color.a = pow(clamp(color.a, 0.0, 1.0), 2.6);
#elif MULT_VID == 7
  color.rgb *= 1.7;
#else
{
  #ifdef MULT_UN
  vec3 mA = baseColor.rgb * clamp(emissiveColor, 0.0, 1.0);
  #else
  vec3 mA = baseColor.rgb * diffuseColor.rgb;
  #endif
  mA = pow(max(mA, vec3(0.0)), vec3(2.2));
  float mGr = clamp((mA.g - max(mA.r, mA.b)) / max(mA.g, 0.02) * 4.0, 0.0, 1.0);
  bool mList = mA.b < 0.5 * mA.g && mA.g > 0.5 * mA.r && dot(mA, vec3(0.2126, 0.7152, 0.0722)) < 0.5;
  mA = mlZelen(mA); vec3 mGl = vec3(0.0);   // mGl \u2014 \u0433\u043B\u0430\u0434\u043A\u0430\u044F \u043D\u043E\u0440\u043C\u0430\u043B\u044C \u043A\u0430\u043C\u043D\u044F: \u043F\u043E \u0431\u0443\u0433\u0440\u0438\u0441\u0442\u043E\u0439 \u043A\u0440\u0430\u0439 \u0442\u0435\u043D\u0438 \u0440\u0432\u0430\u043B\u0441\u044F \u043F\u044F\u0442\u043D\u0430\u043C\u0438
  #if MULT_KAMEN == 4
  mA *= vec3(1.55, 1.50, 1.42);   // \u0441\u0430\u0440\u0430\u0438: \u0441\u0442\u0430\u0440\u043E\u0435 \u0434\u0435\u0440\u0435\u0432\u043E \u043D\u0430 \u0441\u043E\u043B\u043D\u0446\u0435 \u0441\u0432\u0435\u0442\u043B\u0435\u0435, \u0434\u043E\u0441\u043A\u0438 \u0447\u0438\u0442\u0430\u044E\u0442\u0441\u044F
  #elif MULT_KAMEN == 3
  { // \u0448\u0442\u0443\u043A\u0430\u0442\u0443\u0440\u043A\u0430 \u0431\u0435\u043B\u043E\u0433\u043E \u0434\u043E\u043C\u0430: \u0441\u043B\u0435\u0434\u044B \u0442\u0451\u0440\u043A\u0438, \u0437\u0435\u0440\u043D\u043E, \u0443 \u0437\u0435\u043C\u043B\u0438 \u0442\u0435\u043C\u043D\u0435\u0435, \u043F\u043E\u0434 \u043A\u0440\u044B\u0448\u0435\u0439 \u043F\u043E\u0442\u0451\u043A\u0438
    float bel = smoothstep(0.28, 0.45, min(mA.r, mA.b)); vec2 w = vec2(vPositionW.x + vPositionW.z, vPositionW.y); float px = length(fwidth(w)), e = 0.012, zr = 1.0 - smoothstep(0.006, 0.022, px);
    float a0 = mlSh1(w * 13.0), g0 = mlSh1(w * 46.0) * zr, ax = mlSh1((w + vec2(e, 0.0)) * 13.0) - a0, ay = mlSh1((w + vec2(0.0, e)) * 13.0) - a0, k1 = mlSh1(w * vec2(1.7, 1.1)), pt = mlSh1(vec2(w.x * 7.0, w.y * 0.7));
    normalW = normalize(normalW - (vec3(ax, ay, 0.0) * 0.9 + vec3(0.0, (g0 - 0.5) * 0.10 * zr, 0.0)) * bel);
    mA *= mix(vec3(1.0), mix(vec3(0.80, 0.78, 0.74), vec3(1.06, 1.04, 1.00), smoothstep(0.2, 0.8, k1 * 0.55 + a0 * 0.30 + pt * 0.15)) * (0.95 + 0.10 * g0), bel); }
  #elif MULT_KAMEN > 0 && defined(VERTEXCOLOR)
  #if MULT_KAMEN == 1
  if (abs(vColor.a - 0.9) < 0.04)
  #endif
  { vec3 p = vPositionW * 2.6, q = normalize(vNormalW); if (dot(q, viewDirectionW) < 0.0) q = -q;
    float px = length(fwidth(vPositionW)), zr = 1.0 - smoothstep(0.012, 0.035, px); vec3 fc = cross(dFdx(vPositionW), dFdy(vPositionW)); fc /= max(length(fc), 1e-9); if (dot(fc, q) < 0.0) fc = -fc;
    vec4 a = mlSh3(p * 1.3), b = mlSh3(p * 3.1 + 7.0), c = mlSh3(p * 7.3 + 3.0), d = zr > 0.0 ? mlSh3(p * 17.0 + 11.0) : vec4(0.5, 0.0, 0.0, 0.0);
    float n1 = a.x, n2 = c.x, n3 = b.x, h0 = a.x * 0.50 + abs(b.x - 0.5) * 0.35 + c.x * 0.10 + (d.x - 0.5) * 0.035 * zr;
    vec3 gr = a.yzw * 0.65 + clamp((b.x - 0.5) * 5.0, -1.0, 1.0) * b.yzw * 1.08 + c.yzw * 0.73 + d.yzw * 0.60 * zr; gr -= q * dot(gr, q); mGl = q;
    float mh = smoothstep(0.60, 0.82, q.y * 0.55 + n1 * 0.30 + n3 * 0.18 + (n2 - 0.5) * 0.16);
    normalW = normalize(mix(normalize(normalW), normalize(mix(q, fc, 0.40)), 0.8) - gr * mix(0.22, 0.16, mh));
    mA *= mix(vec3(0.76, 0.78, 0.83), vec3(1.42, 1.30, 1.12), smoothstep(0.25, 0.75, n1)) * (0.70 + 0.60 * h0) * (0.88 + 0.24 * n2);
    mA *= mix(1.0, mix(0.70, 1.0, smoothstep(0.0, 0.05 + px * 2.0, abs(b.x - 0.5 + (c.x - 0.5) * 0.22))), smoothstep(0.50, 0.66, n1 + (d.x - 0.5) * 0.25)) * (0.76 + 0.48 * smoothstep(0.2, 0.8, c.x)) * mix(1.0, 0.60 + 0.80 * d.x, zr);
    mA = mix(mA, vec3(0.44, 0.43, 0.33), 0.60 * smoothstep(0.68, 0.76, n3 * 0.8 + n2 * 0.2) * smoothstep(0.35, 0.6, n1));   // \u043B\u0438\u0448\u0430\u0439\u043D\u0438\u043A
    mA = mix(mA, mix(vec3(0.060, 0.092, 0.016), vec3(0.165, 0.205, 0.040), n2 * 0.6 + 0.4 * h0), 0.9 * mh); }
  #endif
  #if MULT_VID == 1
  float mIg = 1.0;
  if (mlLp.y > 2.5) {   // \u0437\u0430\u043D\u0430\u0432\u0435\u0441\u043A\u0430 \u043F\u043E\u0434 \u043B\u0430\u043F\u043E\u0439 \u2014 \u0441\u0432\u0438\u0441\u0430\u044E\u0449\u0438\u0435 \u0432\u0435\u0442\u043E\u0447\u043A\u0438
    float v = (mlLp.y - 3.0) * 7.0, px = fwidth(v), f = abs(fract(v) - 0.5) * 2.0, k = 1.0 - smoothstep(0.35, 0.9, px);
    if (f * mlLp.x > 1.0 - 0.75 * mlLp.x + (1.0 - k)) discard; mIg = mix(1.0, 1.15 - 0.55 * f, k);
  } else if (mlLp.y > 0.5) {   // \u043B\u0430\u043F\u0430: \u043E\u0441\u044C, \u043F\u043E \u0431\u043E\u043A\u0430\u043C \u0432\u0435\u0442\u043E\u0447\u043A\u0438 \u0432\u043F\u0435\u0440\u0451\u0434-\u043D\u0430\u0440\u0443\u0436\u0443, \u043D\u0430 \u043D\u0438\u0445 \u0438\u0433\u043B\u044B, \u043C\u0435\u043B\u044C\u0447\u0435 \u0442\u043E\u0447\u043A\u0438 \u044D\u043A\u0440\u0430\u043D\u0430 \u0440\u0438\u0441\u0443\u043D\u043E\u043A \u0433\u0430\u0441\u043D\u0435\u0442, \u0438\u043D\u0430\u0447\u0435 \u0440\u044F\u0431\u044C
    float u = mlLp.y - 1.0, a = mlLp.x, b = abs(a), w = (u - 0.30 * b) * 7.0, px = (fwidth(u) + 0.30 * fwidth(b)) * 7.0, k = 1.0 - smoothstep(0.30, 0.85, px);
    float d = abs(fract(w + step(0.0, a) * 0.5) - 0.5) * 2.0, kn = 1.0 - smoothstep(0.35, 0.9, fwidth(b) * 13.0 + px * 0.5), ig = mix(0.5, abs(fract(b * 13.0 - d * 0.9) - 0.5) * 2.0, kn);
    float kr = mix(1.25, 0.30, smoothstep(0.05, 1.0, b)) * (1.0 - 0.45 * smoothstep(0.75, 1.0, u)) + (ig - 0.5) * 0.42;
    if (d > kr + (1.0 - k) * 1.2) discard;
    float os = 1.0 - smoothstep(0.03, 0.10, b), tel = 1.0 - d; mIg = mix(1.0, (0.46 + 0.80 * tel) * (0.78 + 0.44 * ig), k);
    mA = mix(mA, vec3(0.075, 0.055, 0.025), 0.45 * os * k * (1.0 - u));
    mA *= mix(vec3(1.0), vec3(1.30, 1.20, 0.90), smoothstep(0.55, 1.0, max(b, u)) * tel * k);
  }
  mA *= mIg;
  #endif
  vec3 mN = normalize(normalW), mV = viewDirectionW, mLd = mlL.xyz; float mNL = dot(mN, mLd), mNV = dot(mN, mV);
  float mTn = mlTen(vPositionW + (dot(mGl, mGl) > 0.5 ? mGl : mN) * 0.05) * mlObl(vPositionW.xz);
  #if MULT_VID == 2 || MULT_VID == 5 || defined(MULT_DOSKI)
  mTn *= mlShar(vPositionW, mlSg);
  #endif
  vec3 mK = mlK.rgb * mTn, mC;
  float mPr = pow(max(dot(-mV, mLd), 0.0), 3.0);
  #if MULT_VID == 1
    #if defined(VERTEXCOLOR)
    float mW = max(step(abs(vColor.a - 0.7), 0.05), 0.6 * mGr);
    #else
    float mW = mGr;
    #endif
    float mD = mix(max(mNL, 0.0), clamp((mNL + 0.25) / 1.25, 0.0, 1.0) * 0.9, mW);
    mC = mA * (mK * mD + mlNebo(mN) * 0.85);
    mC += mA * vec3(1.16, 1.12, 0.40) * mK * mlR.w * mW * (0.10 + 0.22 * max(-mNL * sign(mNV), 0.0) + 0.80 * mPr);
  #elif MULT_VID == 2
    if (mlB.w > 2.5 && mlVes < 0.995 && abs(vPositionW.z) > 0.55 && abs(vPositionW.z) < 1.2) discard;   // \u043A\u0440\u043E\u043C\u043A\u0430 \u0442\u0440\u043E\u043F\u044B \u2014 \u0442\u0440\u0430\u0432\u0438\u043D\u043A\u0438 mult_predmety.js
    if (mlB.w > 0.5 && mlVes < 0.995 && vPositionW.z < -1.15 && vPositionW.x > ${FL(P.tx0 + 2)} && vPositionW.x < ${FL(P.tx1 - 2)}) discard;
    if (mlB.w > 1.5 && mlVes < 0.995 && vPositionW.z > 1.0 && vPositionW.z < ${FL(P.tzB)} - 0.9 + 1.8 * mlSh1(vPositionW.xx * 0.7 + vec2(0.0, 4.0)) && vPositionW.x > ${FL(P.tx0 + 2)} && vPositionW.x < ${FL(P.tx1 - 2)}) discard;
    #if defined(VERTEXCOLOR)
    float mTp = clamp((1.0 - mlVes) * 3.0, 0.0, 1.0);
    #else
    float mTp = 0.55;
    #endif
    if (mList) mA.r = mix(mA.r, min(mA.r, mA.g * 0.74), 0.8);
    mA *= mix(vec3(1.25), mix(vec3(0.78, 0.84, 0.74), vec3(1.15, 1.10, 0.95), mTp), max(mGr, 0.35 * mTp));
    mC = mA * (mK * (0.26 + 0.25 * mTp) + mlS.rgb * (0.55 + 0.35 * mTp));
    mC += mA * vec3(1.16, 1.12, 0.40) * mK * mlR.w * mix(0.25, 1.0, mTp) * (0.10 + 0.85 * mPr);
  #elif MULT_VID == 3
    #ifdef MULT_VYR
    if (color.a < 0.3) discard;
    #endif
    vec3 mSv = mlK.rgb * mix(0.65, 1.0, mTn) * 0.30 + mlS.rgb * 0.60 + mlZ.rgb * 0.45;   // \u043F\u043B\u043E\u0441\u043A\u0430\u044F \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0430: \u043F\u043E\u043B\u043D\u0430\u044F \u0442\u0435\u043D\u044C \u0434\u0435\u043B\u0430\u043B\u0430 \u043A\u043E\u0440\u043E\u0432\u0443 \u0441\u0435\u0440\u044B\u043C \u0432\u044B\u0440\u0435\u0437\u043E\u043C
    #ifndef MULT_VYR
    mSv = mix(mSv, vec3(dot(mSv, vec3(0.2126, 0.7152, 0.0722))), 0.75);   // \u0437\u0432\u0435\u0440\u0438 \u0432 Low: \u0442\u0451\u043F\u043B\u044B\u0439 \u0441\u0432\u0435\u0442 \u0434\u0435\u043B\u0430\u043B \u0444\u0438\u043E\u043B\u0435\u0442\u043E\u0432\u0443\u044E \u043A\u043E\u0440\u043E\u0432\u0443 \u0440\u043E\u0437\u043E\u0432\u043E\u0439, \u043E\u0432\u0446\u0443 \u043F\u0435\u0440\u0441\u0438\u043A\u043E\u0432\u043E\u0439
    #endif
    mC = mA * mSv;
  #elif MULT_VID == 4
    mC = mA * mlB.rgb * (0.94 + 0.06 * mTn);
  #else
    #if MULT_VID == 5
    if (vPositionW.z > -1.75 && vPositionW.z < 2.4) { vec2 q = vec2(vPositionW.x * 52.0 + sin(vPositionW.z * 9.0) * 1.5, vPositionW.z * 13.0 + vPositionW.y * 9.0); float n = mlSh1(q) * 0.6 + mlSh1(q * vec2(2.2, 1.6) + 5.1) * 0.4, g = mlSh1(vPositionW.xz * vec2(3.1, 4.3));
      mA *= mix(vec3(1.0), vec3(0.98, 0.94, 0.70) * (0.34 + 1.05 * n) * (0.72 + 0.56 * g), mGr); }
    if (vPositionW.z < -1.3) { mA *= mix(vec3(1.0), vec3(0.62, 0.64, 0.55), mGr);
      if (mlB.w > 0.5) mA = mix(mA, vec3(0.075, 0.115, 0.025), (1.0 - smoothstep(-1.75, -1.35, vPositionW.z)) * smoothstep(${FL(P.tx0)}, ${FL(P.tx0 + 5)}, vPositionW.x) * (1.0 - smoothstep(${FL(P.tx1 - 5)}, ${FL(P.tx1)}, vPositionW.x)) * 0.9);
      if (mlB.w > 0.5) { vec2 q = vec2(vPositionW.x * 46.0 + sin(vPositionW.z * 7.0) * 1.6, vPositionW.z * 9.0); float n = mlSh1(q) * 0.65 + mlSh1(q * vec2(2.1, 1.7) + 7.3) * 0.35; mA *= mix(1.0, 0.45 + 1.15 * n, 1.0 - smoothstep(-1.55, -1.25, vPositionW.z)); } }
    if (fract(mlB.w) > 0.1) { float z = vPositionW.z, k = max(1.0 - smoothstep(-1.80, -1.35, z), smoothstep(1.0, 1.5, z) * (1.0 - smoothstep(${FL(P.tzB)} - 1.2, ${FL(P.tzB)}, z))) * step(${FL(P.tx0 + 2)}, vPositionW.x) * step(vPositionW.x, ${FL(P.tx1 - 2)});
      mA *= mix(vec3(1.0), vec3(0.42, 0.52, 0.55), k * mGr); }
    #endif
    #ifdef MULT_TROPA
    { vec2 p = vPositionW.xz; float px = max(length(dFdx(p)), length(dFdy(p))), zn = mlSh1(p * vec2(46.0, 58.0)), kr = smoothstep(0.35, 0.95, abs(p.y));
      float b0 = mlBug(p); vec2 gb = (vec2(mlBug(p + vec2(0.02, 0.0)), mlBug(p + vec2(0.0, 0.02))) - b0) / 0.02;
      mN = normalize(mN - vec3(gb.x, 0.0, gb.y) * 1.1);
      float pes = mix(0.5, zn, clamp(1.6 - px * 90.0, 0.0, 1.0));
      mA *= (0.80 + 0.40 * pes) * mix(vec3(0.82, 0.78, 0.72), vec3(1.10, 1.06, 1.00), smoothstep(0.012, 0.052, b0));
      float ten = 1.0; mlKam(p, 0.115, 0.20 + 0.25 * kr, px, mA, mN, ten); mlKam(p + 5.3, 0.31, 0.12 + 0.22 * kr, px, mA, mN, ten);
      mK *= ten; mA *= 0.75 + 0.25 * ten; mNL = dot(mN, mLd); }
    #endif
    vec3 mNb = mlNebo(mN);
    #ifdef MULT_DOSKI
    if (mlSg.w > 0.0) { vec3 o = mlSg.xyz - vPositionW; float d2 = max(dot(o, o), 1e-4); float kt = (1.0 - smoothstep(0.50, 2.05, length(o.xz + vec2(0.10, -0.14)) / mlSg.w)) * step(0.0, o.y) * (1.0 - smoothstep(1.15, 2.2, o.y / mlSg.w)); mA *= 1.0 - 0.93 * kt; mNb *= 1.0 - 0.8 * clamp(max(dot(mN, o), 0.0) * inversesqrt(d2) * mlSg.w * mlSg.w / d2, 0.0, 1.0); }   // \u0448\u0430\u0440 \u0437\u0430\u0441\u043B\u043E\u043D\u044F\u0435\u0442 \u0434\u043E\u0441\u043A\u0430\u043C \u043D\u0435\u0431\u043E
    #endif
    mC = mA * (mK * max(mNL, 0.0) + mNb);
    #if MULT_VID == 0
      #ifndef MULT_UN
      mC += mA * pow(clamp(emissiveColor, 0.0, 1.0), vec3(1.6));
      #endif
      { vec3 h = normalize(mLd + mV); mC += mK * step(0.0, mNL) * pow(max(dot(mN, h), 0.0), 24.0) * 0.06; }
    #endif
  #endif
  #if MULT_VID < 2
    mC += mlR.rgb * mlZ.w * mTn * pow(1.0 - clamp(abs(mNV), 0.0, 1.0), 3.2) * smoothstep(-0.25, 0.6, mNL) * (0.25 + 2.2 * mA);
  #endif
  color.rgb = min(mC, vec3(12.0));
}
#endif
#endif
` };
      }
    }
    const done = /* @__PURE__ */ new Set();
    const add = (m) => {
      if (!m || done.has(m) || m.getClassName() !== "StandardMaterial") return;
      done.add(m);
      const v = vidOf(m);
      if (v === null) return;
      const fr = m.isFrozen;
      if (fr) m.unfreeze();
      nov = v;
      novD = DOSKI.test(m.name);
      new Svet(m, v);
      novD = false;
      if (fr) m.freeze();
      if (/^lb-branch/.test(m.name)) {
        m.disableDepthWrite = false;
        snyat.push(() => {
          m.disableDepthWrite = true;
        });
      }
      if (/^cow-r8/.test(m.name)) {
        m.forceDepthWrite = true;
        snyat.push(() => {
          m.forceDepthWrite = false;
        });
      }
    };
    for (const m of scene.materials) add(m);
    const ob = scene.onNewMaterialAddedObservable.add((m) => {
      if (MP.on) try {
        add(m);
      } catch (e) {
        console.warn("mult svet:", m.name, e.message);
      }
    });
    snyat.push(() => {
      scene.onNewMaterialAddedObservable.remove(ob);
      for (const p of plugs) {
        const m = p._material, fr = m.isFrozen;
        if (fr) m.unfreeze();
        m.markAsDirty(B.Material.AllDirtyFlag);
        if (fr) m.freeze();
      }
    });
    const lr = scene.getMeshByName("lb-rays");
    if (lr) {
      lr.setEnabled(false);
      snyat.push(() => lr.setEnabled(true));
    }
    MP.stat.materialov = plugs.size;
  });
})();
