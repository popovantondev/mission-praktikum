"use strict";
(function() {
  const Q = new URLSearchParams(location.search);
  const SAM = Q.get("mult") === "1", DEV = window.MPDevice || {};
  const slabo = () => {
    try {
      const b = JSON.parse(localStorage.getItem("mp_gfx_bench_mult_v1"));
      return !!b && b.v === 1 && b.pick === "low";
    } catch {
      return false;
    }
  };
  if (Q.get("mult") === "0") return;
  const LEGKO = Q.get("legko") === "1" || !SAM && !!(DEV.touch || DEV.weakHw || slabo());
  const SCH = "mp_neu_start", schet0 = (n) => {
    try {
      if (n === null) localStorage.removeItem(SCH);
      else localStorage.setItem(SCH, String(n));
    } catch {
    }
  };
  if (LEGKO && !SAM) {
    let n = 0;
    try {
      n = +localStorage.getItem(SCH) || 0;
    } catch {
    }
    if (n >= 2) {
      console.warn("mult: \u0434\u0432\u0435 \u0437\u0430\u0433\u0440\u0443\u0437\u043A\u0438 \u043F\u043E\u0434\u0440\u044F\u0434 \u043E\u0431\u043E\u0440\u0432\u0430\u043B\u0438\u0441\u044C \u2014 \u043F\u0440\u0435\u0436\u043D\u0438\u0439 \u0432\u0438\u0434");
      return;
    }
    schet0(n + 1);
    addEventListener("pagehide", () => schet0(null));
  }
  const bez = new Set((Q.get("bez") || "").split(",").map((s) => s.trim()).filter(Boolean));
  const LL = LEGKO && !bez.has("luchi") && !bez.has("tuman"), DL = LEGKO && !bez.has("dof");
  if (LEGKO) for (const k of ["luchi", "dof"]) bez.add(k);
  const MP = {
    on: false,
    ok: null,
    legko: LEGKO,
    bez,
    est: (k) => !bez.has(k),
    load: Math.max(0, Math.min(60, +Q.get("load") || 0)),
    stat: {},
    ustanovki: [],
    snyat: [],
    P: {
      dx: 2.35,
      dz: -1.25,
      sun: [5.2, 3.5, 1.92],
      nebo: [0.4, 0.51, 0.68],
      zem: [0.29, 0.24, 0.14],
      tab: [1.18, 1.02, 0.84],
      bias: 9e-4,
      obl: 0.55,
      listva: 1.5,
      kray: 0.62,
      krayC: [1, 0.72, 0.42],
      zelT: [1.18, 1.02, 0.94],
      zelS: 0.84,
      den: 4e-3,
      H: 5,
      tum: [0.12, 0.15, 0.19],
      shaft: 0.35,
      dal: 60,
      shag: 30,
      dofP: 12,
      luP: 12,
      luK: 3,
      luZ: 3,
      veer: 0.7,
      fok: 8.7,
      dofN: 0.3,
      dofK: 0.62,
      dofR: 62e-4,
      bokR: 0.013,
      bokS: 0.6,
      bokN: 0.5,
      obod: 0.75,
      limon: 0.6,
      bloom: 0.085,
      porog: 1.25,
      exp: 0.94,
      sat: 1.1,
      con: 1.06,
      vin: 0.26,
      shar: 0.85,
      panG: [2, 1.86, 1.62],
      lesG: 1,
      panC: 0.33,
      zar: 0.12,
      dalB: 0.9,
      trava: LEGKO ? 70 : 105,
      zamena: 1,
      tx0: -14,
      tx1: 194,
      tzB: 4.6,
      listL: 0.085,
      kam: 0.86,
      kamX: 0.35,
      gorC: 1,
      gorT: 1.2
    }
  };
  for (const s of (Q.get("mp") || "").split(",")) {
    const i = s.indexOf(":");
    if (i < 0) continue;
    const k = s.slice(0, i), v = s.slice(i + 1).split("/").map(Number);
    if (!(k in MP.P) || v.some(Number.isNaN) || Array.isArray(MP.P[k]) && v.length !== 3) {
      console.warn("mult: \u043D\u0435 \u043F\u043E\u043D\u044F\u043B ?mp=" + s);
      continue;
    }
    MP.P[k] = Array.isArray(MP.P[k]) ? v : v[0];
  }
  {
    const c = document.createElement("canvas");
    c.width = c.height = 8;
    let g = null, F = null;
    try {
      g = c.getContext("webgl2", { antialias: false, depth: false, alpha: false });
      F = g && proba(g);
    } catch (e) {
      MP.stat.proba = String(e);
    }
    const l = g && g.getExtension("WEBGL_lose_context");
    if (l) l.loseContext();
    if (!F) {
      console.warn("mult: \u044D\u0442\u0430 \u0432\u0438\u0434\u0435\u043E\u043A\u0430\u0440\u0442\u0430 \u043D\u0435 \u0443\u043C\u0435\u0435\u0442 \xAB\u0434\u0440\u043E\u0431\u043D\u044B\u0439 \u0446\u0432\u0435\u0442 + \u0433\u043B\u0443\u0431\u0438\u043D\u0430\xBB (" + (MP.stat.proba || "\u043D\u0435\u0442 WebGL 2") + ") \u2014 \u0438\u0433\u0440\u0430 \u0438\u0434\u0451\u0442 \u0432 \u043F\u0440\u0435\u0436\u043D\u0435\u043C \u0432\u0438\u0434\u0435");
      return;
    }
  }
  window.MPMult = MP;
  const cv = document.querySelector("canvas");
  if (cv) {
    const get0 = cv.getContext;
    cv.getContext = function(t, o) {
      return get0.call(this, t, o && /^webgl/.test(t) ? Object.assign({}, o, { antialias: false }) : o);
    };
  }
  MP.glsl = {
    mir: `
uniform vec4 mC; uniform vec4 mR; uniform vec4 mU; uniform vec4 mF; uniform vec4 mL; uniform vec4 mK; uniform vec4 mT; uniform vec4 mT2;
vec3 mLuch(vec2 uv) { return mF.xyz + (uv.x * 2.0 - 1.0) * mR.xyz + (uv.y * 2.0 - 1.0) * mU.xyz; }
float mZ(float d) { return d >= 0.999995 ? 1.0e4 : mU.w / (d * 2.0 - 1.0 - mR.w); }`,
    tuman: `
float mTau(vec3 rd, float L) {
  float z0 = mT.x * exp(-max(mC.y - mT.z, -3.0) / mT.y), k = rd.y * L / mT.y;
  float f = abs(k) < 0.001 ? 1.0 : (1.0 - exp(-clamp(k, -2.2, 60.0))) / clamp(k, -2.2, 60.0);
  return z0 * L * f;
}
float mFaza(vec3 rd) { float s = max(dot(rd, mL.xyz), 0.0); return 0.22 + 1.5 * s * s * s; }`,
    ten: `
uniform highp sampler2DShadow mShTex; uniform mat4 mSh;
float mTen(vec3 p) {
  vec4 q = mSh * vec4(p, 1.0); vec3 u = vec3(q.xy * 0.5 + 0.5, q.z * 0.5 + 0.5 - mL.w);
  float k = max(abs(q.x), abs(q.y));
  if (k > 0.99 || u.z >= 1.0) return 1.0;
  return mix(texture(mShTex, u), 1.0, smoothstep(0.85, 0.99, k));
}`,
    agx: `
vec3 mAgx(vec3 v) {
  v = mat3(.842479, .0423282, .0423757, .0784336, .8784686, .0784336, .0792237, .0791661, .879143) * max(v, vec3(1e-6));
  v = (clamp(log2(max(v, vec3(1e-9))), -12.47393, 4.026069) + 12.47393) / 16.5;
  vec3 q = v * v, w = q * q;
  v = 15.5 * w * q - 40.14 * w * v + 31.96 * w - 6.868 * q * v + .4298 * q + .1191 * v - .00232;
  v = pow(max(v, vec3(0.0)), vec3(1.30));
  float l = dot(v, vec3(.2126, .7152, .0722)); v = l + 1.38 * (v - l);
  return clamp(mat3(1.196879, -.0528969, -.0529716, -.0980209, 1.151903, -.0980435, -.0990297, -.0989612, 1.1510737) * v, 0.0, 1.0);
}`
  };
  const HEAD = "precision highp float; precision highp sampler2D;\nvarying vec2 vUV; uniform sampler2D textureSampler;\n";
  const FS = {
    polov: HEAD + MP.glsl.mir + `
uniform sampler2D mDep; uniform vec4 mD;
float mKr(float d) { return clamp((1.0 - mD.x / mZ(d) - mD.y) / mD.z, 0.0, 1.0); }
void main() {
  ivec2 m = textureSize(textureSampler, 0) - 1, p = min(ivec2(gl_FragCoord.xy) * 2, m);
  vec3 c = vec3(0.0); float w = 0.0, a = 0.0;
  for (int i = 0; i < 4; i++) {
    ivec2 q = min(p + ivec2(i & 1, i >> 1), m);
    float k = mKr(texelFetch(mDep, q, 0).r), v = k + 0.002;
    c += min(texelFetch(textureSampler, q, 0).rgb, vec3(14.0)) * v; w += v; a += k;
  }
  gl_FragColor = vec4(c / w, a * 0.25);
}`,
    dof: HEAD + `
uniform vec4 mD; uniform vec4 mB;
void main() {
  vec4 c0 = texture(textureSampler, vUV);
  if (c0.a < 0.02) { gl_FragColor = c0; return; }
  vec3 c = c0.rgb * 0.6; float w = 0.6;
  vec2 l = (vUV * 2.0 - 1.0) * mB.y, r = mD.w * vec2(float(textureSize(textureSampler, 0).y) / float(textureSize(textureSampler, 0).x), 1.0) * c0.a;
  for (int i = 0; i < PROB; i++) {
    float t = (float(i) + 0.5) / PROB.0, a = float(i) * 2.399963, q = sqrt(t);
    vec2 p = vec2(cos(a), sin(a)) * q; vec4 s = texture(textureSampler, vUV + p * r);
    float e = (1.0 - q) * 3.0, k = smoothstep(0.0, 0.35, s.a) * mix(1.0, 0.45 + 1.5 * exp(-e * e), mB.x) * smoothstep(0.0, 0.2, 1.08 - length(p + l));
    c += s.rgb * k; w += k;
  }
  gl_FragColor = vec4(c / w, c0.a);
}`,
    yark: HEAD + `
uniform vec4 mB;
void main() {
  vec2 e = 1.0 / vec2(textureSize(textureSampler, 0)); vec3 c = vec3(0.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec3 s = min(texture(textureSampler, vUV + e * 1.3 * vec2(float(x), float(y))).rgb, vec3(10.0));
    c += s * float((2 - abs(x)) * (2 - abs(y)));
  }
  c /= 16.0;
  gl_FragColor = vec4(c * smoothstep(mB.x * 0.6, mB.x * 1.8, max(c.r, max(c.g, c.b))), 1.0);
}`,
    razm: HEAD + `
uniform vec2 mS;
void main() {
  vec2 e = mS / vec2(textureSize(textureSampler, 0)); vec3 c = texture(textureSampler, vUV).rgb * 0.1784; 
  c += (texture(textureSampler, vUV + e * 1.43).rgb + texture(textureSampler, vUV - e * 1.43).rgb) * 0.2310;
  c += (texture(textureSampler, vUV + e * 3.35).rgb + texture(textureSampler, vUV - e * 3.35).rgb) * 0.1270;
  c += (texture(textureSampler, vUV + e * 5.27).rgb + texture(textureSampler, vUV - e * 5.27).rgb) * 0.0428;
  c += (texture(textureSampler, vUV + e * 7.20).rgb + texture(textureSampler, vUV - e * 7.20).rgb) * 0.0100;
  gl_FragColor = vec4(c, 1.0);
}`,
    luchi: HEAD + MP.glsl.mir + MP.glsl.ten + `
uniform sampler2D mDep; uniform vec4 mLz;
float h31(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float ns(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); vec2 o = vec2(0.0, 1.0);
  return mix(mix(mix(h31(i), h31(i + o.yxx), f.x), mix(h31(i + o.xyx), h31(i + o.yyx), f.x), f.y), mix(mix(h31(i + o.xxy), h31(i + o.yxy), f.x), mix(h31(i + o.xyy), h31(i + o.yyy), f.x), f.y), f.z); }
float veer(vec3 rd, float L) {
  if (mLz.y <= 0.0) return 1.0;
  vec3 a = normalize(cross(mL.xyz, vec3(0.0, 1.0, 0.0))), b = cross(mL.xyz, a); vec2 q = normalize(vec2(dot(rd, a), dot(rd, b)) + 1e-5);
  float n = ns(vec3(q * 9.0, mLz.z * 0.12)) * 0.6 + ns(vec3(q * 23.0 + 5.0, mLz.z * 0.17)) * 0.4;
  return mix(1.0, 0.12 + 2.3 * smoothstep(0.40, 0.72, n), mLz.y * smoothstep(3.0, 25.0, L));
}
const float BA[16] = float[16](0., 8., 2., 10., 12., 4., 14., 6., 3., 11., 1., 9., 15., 7., 13., 5.);
void main() {
  ivec2 g = ivec2(gl_FragCoord.xy);
  float z = mZ(texture(mDep, vUV).r); vec3 l = mLuch(vUV); float n = length(l), L = min(z * n, mT2.w); vec3 rd = l / n;
  float j = (BA[(g.x & 3) + (g.y & 3) * 4] + 0.5) / 16.0, M = min(L, mT2.y), dt = M / PROB.0, acc = 0.0, vse = 0.0;
  for (int i = 0; i < PROB; i++) {
    float t = (float(i) + j) * dt; vec3 p = mC.xyz + rd * t;
    float h = exp(-max(p.y - mT.z, -3.0) / mT.y);
    float v = h * exp(-mT.x * h * t) * (1.0 + mLz.x * smoothstep(1.0, 4.0, p.z) * (1.0 - smoothstep(10.0, 17.0, p.z))); vse += v; acc += mTen(p) * v;
  }
  gl_FragColor = vec4(vse * pow(clamp(acc / max(vse, 1e-5), 0.0, 1.0), mK.w) * dt * mT.x * veer(rd, L), min(L, 200.0), 0.0, 1.0);
}`,
    luchi2: HEAD + `
void main() {
  ivec2 m = textureSize(textureSampler, 0) - 1, p = ivec2(gl_FragCoord.xy);
  float z = texelFetch(textureSampler, min(p, m), 0).g, a = 0.0, w = 0.0;
  for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) {
    vec2 s = texelFetch(textureSampler, clamp(p + ivec2(x, y), ivec2(0), m), 0).rg;
    float k = 1.0 / (1.0 + abs(s.g - z) * 1.5 / (1.0 + 0.08 * z)); k *= k;
    a += s.r * k; w += k;
  }
  gl_FragColor = vec4(a / w, z, 0.0, 1.0);
}`,
    svod: HEAD + MP.glsl.mir + MP.glsl.tuman + MP.glsl.agx + `
uniform sampler2D mScn; uniform sampler2D mDep; uniform sampler2D mDof; uniform sampler2D mBlm; uniform sampler2D mLuc;
uniform vec4 mD; uniform vec4 mB; uniform vec4 mG; uniform vec4 mShar; uniform vec4 mShr2;
uniform vec4 mLz;
#ifdef LUCHI_L
float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float ns2(vec2 x) { vec2 i = floor(x), f = fract(x), o = vec2(0.0, 1.0); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + o.yx), f.x), mix(h21(i + o.xy), h21(i + o.yy), f.x), f.y); }
#endif
void main() {
  float d = texture(mDep, vUV).r, z = mZ(d); vec3 l = mLuch(vUV); float n = length(l), dist = z * n, L = min(dist, mT2.x); vec3 rd = l / n;
  vec3 c = min(texture(mScn, vUV).rgb, vec3(14.0));
#ifdef DOF
  { float k = clamp((1.0 - mD.x / z - mD.y) / mD.z, 0.0, 1.0); c = mix(c, texture(mDof, vUV).rgb, smoothstep(0.04, 0.30, k)); }
#endif
#ifdef DOF_L
  { float k = clamp((1.0 - mD.x / z - mD.y) / mD.z, 0.0, 1.0);
    if (k > 0.04) { vec4 s = texture(mDof, vUV); vec3 a = s.rgb * (0.25 + s.a); float w = 0.25 + s.a; vec2 r = mLz.w * k * vec2(mB.w / 1.3, 1.0);
      for (int i = 0; i < 6; i++) { float t = float(i) * 1.0472 + 0.4, q = (i & 1) == 0 ? 1.0 : 0.55; s = texture(mDof, vUV + vec2(cos(t), sin(t)) * r * q); float v = smoothstep(0.0, 0.35, s.a); a += s.rgb * v; w += v; }
      c = mix(c, a / w, smoothstep(0.04, 0.30, k)); } }
#endif
  vec3 s0 = c;
  float T = 1.0;
#ifdef TUMAN
  { T = exp(-mTau(rd, L)); float r = 1.0 - T;
  #ifdef LUCHI
    { vec2 e = 1.0 / vec2(textureSize(mLuc, 0)), u = vUV / e - 0.5, f = fract(u); u = (floor(u) + 0.5) * e; float a = 0.0, w = 0.0, zl = min(dist, mT2.w);
      for (int i = 0; i < 4; i++) { vec2 o = vec2(float(i & 1), float(i >> 1)); vec2 s = texture(mLuc, u + o * e).rg;
        float k = (abs(1.0 - o.x - f.x) * abs(1.0 - o.y - f.y) + 0.02) / (1.0 + 2.0 * abs(s.g - zl) / (1.0 + 0.1 * zl)); a += s.r * k; w += k; }
      float M = min(L, mT2.y); r = a / w + max(exp(-mTau(rd, M)) - T, 0.0) * 0.8; }
  #endif
  #ifdef LUCHI_L
    if (L > 3.0) { vec3 a = normalize(cross(mL.xyz, vec3(0.0, 1.0, 0.0))), b = cross(mL.xyz, a); vec2 q = normalize(vec2(dot(rd, a), dot(rd, b)) + 1e-5); float t = mLz.z * 0.06;
      float n = ns2(q * 9.0 + t) * 0.6 + ns2(q * 23.0 + 5.0 - t) * 0.4; r *= mix(1.0, 0.12 + 2.3 * smoothstep(0.40, 0.72, n), mLz.y * smoothstep(3.0, 25.0, L)); }
  #endif
    c = c * T + mT2.z * mK.rgb * mFaza(rd) * r * mix(1.0, mShr2.y, smoothstep(35.0, 160.0, dist)) + vec3(mT.w, mD.w, mG.w) * (1.0 - T); }
#endif
#ifdef BLOOM
  c += texture(mBlm, vUV).rgb * mB.y;
#endif
  vec2 q = (vUV - 0.5) * vec2(1.0, mB.w); float vg = smoothstep(0.12, 0.55, dot(q, q)) * mB.z;
  c *= 1.0 - vg * vec3(0.92, 0.88, 0.80);
  c *= mG.x;
#ifdef CVET
  c = mAgx(c); { float y = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(y), c, mG.y); c = mix(vec3(.45), c, mG.z);
    c += vec3(-.004, 0.0, .014) * (1.0 - y) * (1.0 - y); c *= mix(vec3(1.0), vec3(1.0, .99, .965), y); }
#else
  c = pow(clamp(c / (1.0 + 0.18 * c), 0.0, 1.0), vec3(1.0 / 2.2));
#endif
#ifdef SHAR
  { vec3 o = mShar.xyz - mC.xyz; float tb = dot(o, rd), dd = length(o - rd * tb);
    float k = (1.0 - smoothstep(mShar.w * 0.95, mShar.w * 1.01, dd)) * step(abs(dist - tb), mShar.w * 1.6) * mShr2.x;
    c = mix(c, pow(clamp(s0, 0.0, 1.0), vec3(1.0 / 2.2)), k); }
#endif
  c += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
#ifdef FON
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
#else
  float al = z > 9000.0 ? 1.0 - T : 1.0; gl_FragColor = vec4(clamp(c, 0.0, 1.0) * al, al);
#endif
}`,
    nagr: HEAD + `
void main() {
  vec2 e = 1.0 / vec2(textureSize(textureSampler, 0)); vec4 c = texture(textureSampler, vUV), a = vec4(0.0);
  for (int i = 0; i < 12; i++) { float t = float(i) * 0.5236; a += texture(textureSampler, vUV + vec2(cos(t), sin(t)) * e * (2.0 + float(i))); }
  gl_FragColor = c + a * 1.0e-6;
}`
  };
  MP.FS = FS;
  function proba(gl) {
    gl.getExtension("EXT_color_buffer_float");
    gl.getExtension("EXT_color_buffer_half_float");
    gl.getExtension("OES_texture_float_linear");
    const W = 8, H = 8, sh = (t, s) => {
      const o = gl.createShader(t);
      gl.shaderSource(o, s);
      gl.compileShader(o);
      return o;
    };
    const pr = gl.createProgram(), vs = sh(gl.VERTEX_SHADER, "#version 300 es\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}"), fs = sh(gl.FRAGMENT_SHADER, "#version 300 es\nprecision highp float;precision highp sampler2D;uniform sampler2D a;uniform sampler2D b;out vec4 o;void main(){vec3 c=texelFetch(a,ivec2(4),0).rgb;float d=texelFetch(b,ivec2(4),0).r;o=vec4(abs(c.r-2.)<.1&&abs(c.g-3.)<.1&&abs(d-.25)<.01?1.:0.);}");
    gl.attachShader(pr, vs);
    gl.attachShader(pr, fs);
    gl.linkProgram(pr);
    const del = [], tex = (i, f, t) => {
      const o = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, o);
      gl.texImage2D(gl.TEXTURE_2D, 0, i, W, H, 0, f, t, null);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
      del.push(() => gl.deleteTexture(o));
      return o;
    };
    const fb = () => {
      const o = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, o);
      del.push(() => gl.deleteFramebuffer(o));
      return o;
    };
    const cel = () => gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    const odin = (F, s) => {
      while (gl.getError()) {
        if (gl.isContextLost()) return false;
      }
      gl.activeTexture(gl.TEXTURE0);
      const c = tex(F.i, F.f, F.t), d = tex(gl.DEPTH_COMPONENT32F, gl.DEPTH_COMPONENT, gl.FLOAT), a = fb();
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c, 0);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, d, 0);
      if (!cel()) return false;
      let m = a;
      if (s > 1) {
        m = fb();
        for (const [at, f] of [[gl.COLOR_ATTACHMENT0, F.i], [gl.DEPTH_ATTACHMENT, gl.DEPTH_COMPONENT32F]]) {
          const r = gl.createRenderbuffer();
          del.push(() => gl.deleteRenderbuffer(r));
          gl.bindRenderbuffer(gl.RENDERBUFFER, r);
          gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, f, W, H);
          gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, r);
        }
        if (!cel()) return false;
      }
      gl.disable(gl.SCISSOR_TEST);
      gl.disable(gl.BLEND);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.CULL_FACE);
      gl.disable(gl.STENCIL_TEST);
      gl.colorMask(true, true, true, true);
      gl.depthMask(true);
      gl.viewport(0, 0, W, H);
      gl.clearColor(2, 3, 0.5, 1);
      gl.clearDepth(0.25);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.clearDepth(1);
      if (s > 1) {
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, m);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, a);
        gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);
      }
      const o = tex(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE);
      fb();
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o, 0);
      gl.useProgram(pr);
      gl.uniform1i(gl.getUniformLocation(pr, "a"), 0);
      gl.uniform1i(gl.getUniformLocation(pr, "b"), 1);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, d);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, c);
      if (gl.bindVertexArray) gl.bindVertexArray(null);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      const px = new Uint8Array(4);
      gl.readPixels(4, 4, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return !gl.getError() && px[0] > 200;
    };
    const FM = [{ n: "R11F_G11F_B10F", i: gl.R11F_G11F_B10F, f: gl.RGB, t: gl.UNSIGNED_INT_10F_11F_11F_REV }, { n: "RGBA16F", i: gl.RGBA16F, f: gl.RGBA, t: gl.HALF_FLOAT }];
    let res = null;
    const log = [];
    for (const s of [4, 2, 1]) {
      for (const F of FM) {
        if (res) break;
        let g = false;
        try {
          g = odin(F, s);
        } catch (e) {
          log.push(String(e));
        }
        log.push(F.n + "\xD7" + s + (g ? " \u0434\u0430" : " \u043D\u0435\u0442"));
        if (g) res = { fmt: F.n, s };
      }
      if (res) break;
    }
    for (const f of del) f();
    gl.deleteProgram(pr);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindRenderbuffer(gl.RENDERBUFFER, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.useProgram(null);
    MP.stat.proba = log.join(", ");
    return res;
  }
  MP.proba = proba;
  const snyat = MP.snyat;
  MP.cssOff = (sel) => {
    for (const el of document.querySelectorAll(sel)) {
      const v = el.style.visibility;
      el.style.visibility = "hidden";
      snyat.push(() => {
        el.style.visibility = v;
      });
    }
  };
  MP.otkat = (why) => {
    if (MP.ok === false) return;
    MP.ok = false;
    MP.on = false;
    MP.stat.otkaz = String(why && why.stack || why);
    console.error("mult: \u0432\u0438\u0434 \u043C\u0443\u043B\u044C\u0442\u0444\u0438\u043B\u044C\u043C\u0430 \u0432\u044B\u043A\u043B\u044E\u0447\u0435\u043D, \u0438\u0433\u0440\u0430 \u0438\u0434\u0451\u0442 \u0432 \u043F\u0440\u0435\u0436\u043D\u0435\u043C \u0432\u0438\u0434\u0435. \u041F\u0440\u0438\u0447\u0438\u043D\u0430:", MP.stat.otkaz.slice(0, 900));
    for (let i = snyat.length - 1; i >= 0; i--) {
      try {
        snyat[i]();
      } catch (e) {
        console.error("mult: \u043E\u0442\u043A\u0430\u0442:", String(e).slice(0, 200));
      }
    }
    snyat.length = 0;
    if (!gotovo) {
      const u = new URL(location.href);
      u.searchParams.set("mult", "0");
      location.replace(u.href);
    }
  };
  let gotovo = false;
  MP.ustanovka = (ctx) => {
    const { B, scene, api, gfx, camera, lights } = ctx, P = MP.P, est = MP.est, engine = scene.getEngine(), gl = engine._gl, C = B.Constants;
    Object.assign(MP, { B, scene, engine, camera, gfx, api, ctx });
    if (api.whenReady) api.whenReady.then(() => {
      gotovo = true;
      schet0(null);
    });
    if (engine.webGLVersion < 2) throw new Error("\u043D\u0443\u0436\u0435\u043D WebGL 2");
    const F = proba(gl);
    engine.wipeCaches(true);
    if (!F) throw new Error("\u043D\u0435\u0442 \u0446\u0435\u043B\u0438 \xAB\u0434\u0440\u043E\u0431\u043D\u044B\u0439 \u0446\u0432\u0435\u0442 + \u0433\u043B\u0443\u0431\u0438\u043D\u0430\xBB: " + MP.stat.proba);
    if (!gfx.shadows || !gfx.setSunDir) throw new Error("\u043D\u0435\u0442 \u043A\u0430\u0440\u0442\u044B \u0442\u0435\u043D\u0435\u0439 \u0441\u043E\u043B\u043D\u0446\u0430");
    MP.stat.cel = F;
    const caps = engine.getCaps(), R11 = F.fmt === "R11F_G11F_B10F", HF = C.TEXTURETYPE_HALF_FLOAT, RGBA = C.TEXTUREFORMAT_RGBA;
    {
      const k = "particlesPixelShader", q0 = B.Effect.ShadersStore[k], q1 = q0 && q0.replace(/gl_FragColor\s*=\s*baseColor;/, "baseColor.a=pow(clamp(baseColor.a,0.0,1.0),2.2);gl_FragColor=baseColor;");
      if (q1 && q1 !== q0) {
        B.Effect.ShadersStore[k] = q1;
        snyat.push(() => {
          B.Effect.ShadersStore[k] = q0;
        });
      } else console.warn("mult: \u0448\u0435\u0439\u0434\u0435\u0440 \u0447\u0430\u0441\u0442\u0438\u0446 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D \u2014 \u0438\u0441\u043A\u0440\u044B \u0448\u0430\u0440\u0430 \u043C\u043E\u0433\u0443\u0442 \u0431\u044B\u0442\u044C \u0441\u043B\u0438\u0448\u043A\u043E\u043C \u0441\u0438\u043D\u0438\u043C\u0438");
    }
    {
      const s0 = engine._isStencilEnable;
      engine._isStencilEnable = false;
      snyat.push(() => {
        engine._isStencilEnable = s0;
      });
    }
    const K = MP.kadr = { C: new Float32Array(4), R: new Float32Array(4), U: new Float32Array(4), F: new Float32Array(4), asp: 1 };
    const sg = gfx.shadows, sun = lights.sun;
    const schet = () => {
      const m = camera.getViewMatrix().m, p = camera.getProjectionMatrix().m, g = camera.globalPosition, tx = 1 / p[0], ty = 1 / p[5];
      K.C[0] = g.x;
      K.C[1] = g.y;
      K.C[2] = g.z;
      K.C[3] = 0;
      K.asp = ty > 0 ? tx / ty : 1;
      K.R[0] = m[0] * tx;
      K.R[1] = m[4] * tx;
      K.R[2] = m[8] * tx;
      K.R[3] = p[10];
      K.U[0] = m[1] * ty;
      K.U[1] = m[5] * ty;
      K.U[2] = m[9] * ty;
      K.U[3] = p[14];
      K.F[0] = m[2];
      K.F[1] = m[6];
      K.F[2] = m[10];
      K.F[3] = 0;
    };
    const f4 = (e, n, a) => e.setFloat4(n, a[0], a[1], a[2], a[3]);
    const obshee = (e) => {
      const d = sun.direction;
      f4(e, "mC", K.C);
      f4(e, "mR", K.R);
      f4(e, "mU", K.U);
      f4(e, "mF", K.F);
      e.setFloat4("mL", -d.x, -d.y, -d.z, P.bias);
      e.setFloat4("mK", P.sun[0], P.sun[1], P.sun[2], P.luK);
      e.setFloat4("mT", P.den, P.H, K.C[1] - 2.45, P.tum[0]);
      e.setFloat4("mT2", P.dal, P.shag, P.shaft, 120);
    };
    const MIR = ["mC", "mR", "mU", "mF", "mL", "mK", "mT", "mT2"];
    const tuman = est("tuman"), luchi = tuman && est("luchi"), dof = est("dof"), bloom = est("bloom"), shar = est("shar"), fon = est("fon");
    const opr = "\n" + [tuman && "TUMAN", luchi && "LUCHI", LL && "LUCHI_L", dof && "DOF", DL && "DOF_L", bloom && "BLOOM", est("cvet") && "CVET", shar && "SHAR", fon && "FON"].filter(Boolean).map((s) => "#define " + s).join("\n") + "\n";
    const T = {};
    const sp = [];
    const scnFmt = { type: R11 ? C.TEXTURETYPE_UNSIGNED_INT_10F_11F_11F_REV : HF, format: R11 ? C.TEXTUREFORMAT_RGB : RGBA };
    let vhod = "scn", razmer = 1, fmt = scnFmt;
    const shag = (fs, u, s, bind, vyh, r) => {
      sp.push({ fs, u, s, bind, vhod, razmer, fmt });
      vhod = vyh;
      razmer = r;
      fmt = { type: HF, format: RGBA };
    };
    const B1 = (e, n, t) => {
      if (t && t.inputTexture && t.inputTexture.texture) e._bindTexture(n, t.inputTexture.texture);
    };
    const gl1 = (e) => {
      const w = T.scn.inputTexture;
      if (w && w._depthStencilTexture) e._bindTexture("mDep", w._depthStencilTexture);
    };
    const mD = (e) => e.setFloat4("mD", P.fok, P.dofN, P.dofK, P.dofR);
    if (dof || bloom || DL) shag("polov", [...MIR, "mD"], ["mDep"], (e) => {
      obshee(e);
      gl1(e);
      mD(e);
    }, "pol", 0.5);
    if (dof) shag("dof", ["mD", "mB"], [], (e) => {
      mD(e);
      e.setFloat4("mB", P.obod, P.limon, 0, 0);
    }, "dof", 0.5);
    if (bloom) {
      shag("yark", ["mB"], [], (e) => e.setFloat4("mB", P.porog, 0, 0, 0), "yar", 0.25);
      shag("razm", ["mS"], [], (e) => e.setFloat2("mS", 1, 0), "bl1", 0.125);
      shag("razm", ["mS"], [], (e) => e.setFloat2("mS", 0, 1), "bl2", 0.125);
    }
    if (luchi) {
      shag("luchi", [...MIR, "mSh", "mLz"], ["mDep", "mShTex"], (e) => {
        obshee(e);
        gl1(e);
        e.setFloat4("mLz", P.luZ, P.veer, (window.__windT ?? performance.now() / 1e3) % 3600, 0);
        e.setMatrix("mSh", sg.getTransformMatrix());
        const sm = sg.getShadowMap();
        if (sm && sm.depthStencilTexture) e.setDepthStencilTexture("mShTex", sm);
      }, "lu1", 0.25);
      shag("luchi2", [], [], null, "luc", 0.25);
    }
    const sh4 = new Float32Array(4);
    MP.sharR = (a) => {
      const o = api.actor, s = api.state && api.state.pop, fly = s && s.phase === "fly";
      if (!o || fly) {
        a[0] = a[2] = a[3] = 0;
        a[1] = -999;
        return a;
      }
      const p = o.position, k = api.hero && api.hero.squashScale ? api.hero.squashScale() : null;
      a[0] = p.x;
      a[1] = p.y;
      a[2] = p.z;
      a[3] = 0.34 * (k ? Math.sqrt(Math.max(k.x * k.y, 0)) : 1);
      return a;
    };
    shag("svod", [...MIR, "mD", "mB", "mG", "mShar", "mShr2", "mLz"], ["mScn", "mDep", "mDof", "mBlm", "mLuc"], (e) => {
      obshee(e);
      gl1(e);
      B1(e, "mScn", T.scn);
      if (dof) B1(e, "mDof", T.dof);
      else if (DL) B1(e, "mDof", T.pol);
      if (LL || DL) e.setFloat4("mLz", P.luZ, P.veer, (window.__windT ?? performance.now() / 1e3) % 3600, P.dofR * 0.84);
      if (bloom) B1(e, "mBlm", T.bl2);
      if (luchi) B1(e, "mLuc", T.luc);
      e.setFloat4("mD", P.fok, P.dofN, P.dofK, P.tum[1]);
      e.setFloat4("mB", P.porog, P.bloom, P.vin, 1.3 / K.asp);
      e.setFloat4("mG", P.exp, P.sat, P.con, P.tum[2]);
      MP.sharR(sh4);
      f4(e, "mShar", sh4);
      e.setFloat4("mShr2", sh4[3] > 0 ? P.shar : 0, P.dalB, 0, 0);
    }, "ekran", 1);
    for (let i = 0; i < MP.load; i++) {
      fmt = { type: C.TEXTURETYPE_UNSIGNED_BYTE, format: RGBA };
      shag("nagr", [], [], null, "n" + i, 1);
    }
    const pps = MP.pps = [];
    for (let i = 0; i < sp.length; i++) {
      const s = sp[i];
      B.Effect.ShadersStore["mult_" + s.fs + "FragmentShader"] = FS[s.fs].replace(/PROB/g, Math.max(4, Math.min(32, (s.fs === "dof" ? P.dofP : P.luP) | 0)));
      const pp = new B.PostProcess("mult-" + s.fs + "-" + i, "mult_" + s.fs, s.u, s.s, s.razmer, camera, C.TEXTURE_BILINEAR_SAMPLINGMODE, engine, false, s.fs === "svod" ? opr : null, s.fmt.type, "postprocess", null, false, s.fmt.format);
      T[s.vhod] = pp;
      pps.push(pp);
      if (i === 0) {
        pp.samples = Math.min(F.s, LEGKO && !DEV.touch ? 2 : 4, caps.maxMSAASamples || 1);
        pp.onSizeChangedObservable.add((p) => {
          const w = p.inputTexture;
          if (!w) return;
          if (!w._depthStencilTexture) w.createDepthStencilTexture(0, false, false, p.samples, C.TEXTUREFORMAT_DEPTH32_FLOAT);
          w.resolveMSAADepth = true;
        });
        pp.onApplyObservable.add(schet);
      }
      pp.onSizeChangedObservable.add((p) => {
        const zhiv = p._textures.data.slice(0, p._textures.length), c = p._textureCache;
        for (let j = c.length - 1; j >= 0; j--) if (!zhiv.includes(c[j].texture)) {
          c[j].texture.dispose();
          c.splice(j, 1);
        }
      });
      if (s.bind) pp.onApplyObservable.add(s.bind);
    }
    MP.T = T;
    snyat.push(() => {
      for (const p of pps) p.dispose(camera);
      pps.length = 0;
    });
    {
      let zap = null;
      const pusto = [];
      MP.prohody = (on) => {
        if (on) {
          if (zap) {
            camera._postProcesses = zap;
            zap = null;
          }
        } else if (!zap) {
          zap = camera._postProcesses;
          camera._postProcesses = pusto;
        }
      };
    }
    const ip = scene.imageProcessingConfiguration, svet = est("svet"), priem = [];
    const apply0 = gfx.apply, degrade0 = gfx.degrade, post = scene.postProcessRenderPipelineManager;
    const posle = () => {
      if (!MP.on) return;
      post.detachCamerasFromRenderPipeline("fx", camera);
      if (gfx.glow) gfx.glow.isEnabled = false;
      gfx.setMotionBlur && gfx.setMotionBlur(false);
      if (!(gfx.shadowLevel > 0)) gfx.setShadowLevel(1);
      sun.shadowEnabled = true;
      scene.fogMode = B.Scene.FOGMODE_NONE;
      if (svet) {
        if (lights.fill) lights.fill.setEnabled(false);
        for (const m of scene.meshes) if (m.receiveShadows) {
          m.receiveShadows = false;
          priem.push(m);
        }
      }
      ip.applyByPostProcess = true;
      gfx.refreshShadows();
    };
    if (gfx.setMotionBlur) {
      const smb0 = gfx.setMotionBlur;
      gfx.setMotionBlur = (on) => smb0(MP.on ? false : on);
      snyat.push(() => {
        gfx.setMotionBlur = smb0;
      });
    }
    if (api.runBenchmark && !SAM && LEGKO && slabo()) {
      const rb0 = api.runBenchmark, KL = "mp_gfx_bench_mult_v1";
      api.runBenchmark = async (o) => {
        const r = await rb0(o);
        try {
          const b = JSON.parse(localStorage.getItem(KL));
          if (b && b.pick !== "low") {
            b.pick = "low";
            localStorage.setItem(KL, JSON.stringify(b));
          }
        } catch {
        }
        return r;
      };
      snyat.push(() => {
        api.runBenchmark = rb0;
      });
    }
    if (api.runBenchmark && !SAM && !LEGKO) {
      const rb0 = api.runBenchmark;
      api.runBenchmark = async (o) => {
        const r = await rb0(o);
        if (MP.on && !gotovo && r && r.pick === "low" && slabo()) {
          location.reload();
          await new Promise(() => {
          });
        }
        return r;
      };
      snyat.push(() => {
        api.runBenchmark = rb0;
      });
    }
    MP.on = true;
    gfx.apply = (p) => {
      apply0(p);
      try {
        posle();
      } catch (e) {
        MP.otkat(e);
      }
    };
    gfx.degrade = () => false;
    snyat.push(() => {
      gfx.apply = apply0;
      gfx.degrade = degrade0;
      ip.applyByPostProcess = false;
      for (const m of priem) m.receiveShadows = true;
      gfx.setSunDir(2.6, -0.85);
      if (gfx.P) {
        const fr = scene.materials.filter((m) => m.isFrozen);
        for (const m of fr) m.unfreeze();
        apply0(gfx.P);
      }
    });
    if (svet) gfx.setSunDir(P.dx, P.dz);
    const ob = engine.onEffectErrorObservable && engine.onEffectErrorObservable.add((ev) => {
      const n = ev.effect && ev.effect.name;
      const imya = typeof n === "string" ? n : JSON.stringify(n);
      setTimeout(() => MP.otkat("\u0448\u0435\u0439\u0434\u0435\u0440 " + imya + ": " + String(ev.errors).slice(0, 600)), 0);
    });
    snyat.push(() => {
      if (ob) engine.onEffectErrorObservable.remove(ob);
    });
    for (const f of MP.ustanovki) f(MP);
    posle();
    MP.ok = true;
    console.info("mult: \u0432\u043A\u043B\u044E\u0447\u0435\u043D\u043E" + (LEGKO ? " (\u043E\u0431\u043B\u0435\u0433\u0447\u0451\u043D\u043D\u044B\u0439)" : "") + " \xB7 \u0446\u0435\u043B\u044C " + F.fmt + " \xD7" + F.s + " \xB7 \u043F\u0440\u043E\u0445\u043E\u0434\u043E\u0432 " + pps.length + (bez.size ? " \xB7 \u0431\u0435\u0437 " + [...bez].join(",") : "") + (MP.load ? " \xB7 \u043B\u0438\u0448\u043D\u0438\u0445 " + MP.load : ""));
  };
  const ust0 = window.MPBeauty;
  window.MPBeauty = (ctx) => {
    let r, err = null;
    try {
      r = ust0 && ust0(ctx);
    } catch (e) {
      err = e;
    }
    try {
      MP.ustanovka(ctx);
    } catch (e) {
      MP.otkat(e);
    }
    if (err) throw err;
    return r;
  };
})();
