"use strict";
(function() {
  const MP = window.MPMult;
  if (!MP) return;
  MP.ustanovki.push(({ B, scene, api, P, est, kadr, ctx, snyat }) => {
    if (!est("fon")) return;
    B.Effect.ShadersStore.mult_fonVertexShader = `precision highp float; attribute vec3 position; varying vec2 vUV;
void main() { vUV = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 1.0, 1.0); }`;
    B.Effect.ShadersStore.mult_fonFragmentShader = `precision highp float; varying vec2 vUV;
uniform sampler2D fPan; uniform sampler2D fHr; uniform sampler2D fLes; uniform vec4 fA; uniform vec4 fG; uniform vec4 fK; uniform vec4 fT; uniform vec4 fH;
vec4 kr(sampler2D t, vec2 u, vec2 gx, vec2 gy) { vec4 c = textureGrad(t, u, gx, gy); c.rgb = clamp((c.rgb - (1.0 - c.a) * vec3(0.10, 0.12, 0.10)) / max(c.a, 0.15), 0.0, 1.0); c.a = smoothstep(0.25, 0.85, c.a); return c; }
void main() {
  float x = vUV.x * fA.x, y = 1.0 - vUV.y, iw = max(fA.x, 0.8 * 3.0), ih = iw * 724.0 / 2172.0, off = max(iw - fA.x, 0.0001);
  vec2 u = vec2((x + off * fA.y) / iw, clamp((y - (0.8 - ih) * 0.5) / ih, 0.0, 1.0));
  vec3 c = pow(texture(fPan, vec2(u.x, 1.0 - u.y)).rgb, vec3(2.2));
  c *= fG.rgb * pow(max(dot(c, vec3(0.2126, 0.7152, 0.0722)), 0.02) / 0.45, fT.w);   // \u0447\u0443\u0442\u044C \u043A\u043E\u043D\u0442\u0440\u0430\u0441\u0442\u043D\u0435\u0435: \u0441\u0438\u043B\u0443\u044D\u0442 \u0433\u043E\u0440 \u0434\u0435\u0440\u0436\u0438\u0442\u0441\u044F \u0441\u043A\u0432\u043E\u0437\u044C \u0434\u044B\u043C\u043A\u0443
  { float l = dot(c, vec3(0.2126, 0.7152, 0.0722)), g = smoothstep(0.17, 0.27, y) * (1.0 - smoothstep(0.02, 0.22, (c.b - c.r) / max(c.b, 0.05) - 0.18));
    vec3 q = mix(vec3(0.62, 0.78, 1.18), vec3(1.14, 1.0, 0.80), smoothstep(0.35, 1.9, l)) * pow(max(l, 0.02) / 2.35, fH.y); c = mix(c, mix(vec3(l), c, 1.25) * q, g * fH.x); }
  float s = 2.6 * 0.76 * off * clamp((fA.y - 0.12) / 0.76, 0.0, 1.0);
  float hw = 0.165 * 3072.0 / 409.0, hF = 0.3225, lw = hF * 2068.0 / 360.0;
  vec2 a = vec2((x + s) / hw, (y - 0.29) / 0.165), b = vec2((x + s + 0.31 * lw) / lw, (y - 0.3725) / hF);
  if (y > 0.285) {
    vec2 ax = dFdx(vec2(a.x, -a.y)), ay = dFdy(vec2(a.x, -a.y)), bx = dFdx(vec2(b.x, -b.y)), by = dFdy(vec2(b.x, -b.y));
    vec4 r = kr(fHr, vec2(a.x, 1.0 - clamp(a.y, 0.002, 0.998)), ax, ay); r.a *= step(0.0, a.y);
    vec3 rc = pow(r.rgb, vec3(2.2)) * vec3(1.25, 1.05, 0.95) * fG.w;
    c = mix(c, mix(rc, fT.rgb, 0.20), r.a);
    vec4 l = kr(fLes, vec2(b.x, 1.0 - clamp(b.y, 0.002, 0.998)), bx, by); l.a *= step(0.0, b.y);
    vec3 lc = pow(l.rgb, vec3(2.2)) * vec3(1.30, 1.05, 0.95) * fG.w;
    c = mix(c, mix(lc, fT.rgb, 0.12), l.a);
  }
  { vec2 g = vec2(x / (0.62 * fA.x), y / 0.75); c += fK.rgb * fK.w * exp(-2.4 * dot(g, g)); }
  gl_FragColor = vec4(c, 1.0);
}`;
    const T = (url, rep) => {
      const t = new B.Texture(url, scene, false, true, B.Texture.TRILINEAR_SAMPLINGMODE, null, (m2) => console.error("mult: \u043D\u0435\u0442 \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0438 " + url, m2 || ""));
      t.wrapU = rep ? B.Texture.WRAP_ADDRESSMODE : B.Texture.CLAMP_ADDRESSMODE;
      t.wrapV = B.Texture.CLAMP_ADDRESSMODE;
      t.anisotropicFilteringLevel = 2;
      return t;
    };
    const mt = new B.ShaderMaterial("mult-fon", scene, "mult_fon", { attributes: ["position"], uniforms: ["fA", "fG", "fK", "fT", "fH"], samplers: ["fPan", "fHr", "fLes"] });
    const pan = T("assets/bavaria-panorama-graded.jpg", false), hr = T("assets/lb/lb_ridge.webp?v=lb1208r", true), les = T("assets/lb/lb_forest_near.webp?v=lb1213a", true);
    mt.setTexture("fPan", pan);
    mt.setTexture("fHr", hr);
    mt.setTexture("fLes", les);
    mt.backFaceCulling = false;
    mt.disableDepthWrite = true;
    const m = new B.Mesh("mult-fon", scene), vd = new B.VertexData();
    vd.positions = [-1, -1, 0, 3, -1, 0, -1, 3, 0];
    vd.indices = [0, 1, 2];
    vd.applyToMesh(m);
    m.material = mt;
    m.alwaysSelectAsActiveMesh = true;
    m.doNotSyncBoundingInfo = true;
    m.isPickable = false;
    m.freezeWorldMatrix();
    const act = api.actor || ctx.api.actor, fin = ctx.finishX || 165, cv = MP.engine.getRenderingCanvas();
    mt.onBindObservable.add(() => {
      const e = mt.getEffect();
      if (!e) return;
      const p = MP.camera.getProjectionMatrix().m, asp = p[5] / p[0], x = (act || api.actor).position.x;
      e.setFloat4("fA", asp, 0.12 + 0.76 * Math.min(x, fin) / fin, 0, 0);
      e.setFloat4("fG", P.panG[0], P.panG[1], P.panG[2], P.lesG);
      e.setFloat4("fK", P.sun[0], P.sun[1] * 0.92, P.sun[2] * 0.85, P.zar);
      e.setFloat4("fT", 0.5, 0.43, 0.36, P.panC);
      e.setFloat4("fH", P.gorC, P.gorT, 0, 0);
    });
    MP.fon = m;
    MP.cssOff(".panorama, .lb-ridge, .lb-sunglow");
    snyat.push(() => {
      m.dispose(false, true);
    });
  });
})();
