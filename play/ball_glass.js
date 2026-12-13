"use strict";
window.createGlassBall = function({ B, scene, shell, radius, env }) {
  const V = B.Vector3, C3 = B.Color3;
  const VS = `precision highp float;
attribute vec3 position; attribute vec3 normal;
uniform mat4 world; uniform mat4 viewProjection;
varying vec3 vWPos; varying vec3 vWN; varying vec3 vON;
void main() {
  vec4 wp = world * vec4(position, 1.0);
  vWPos = wp.xyz; vWN = mat3(world) * normal; vON = normal;
  gl_Position = viewProjection * wp;
}`;
  const FS = `precision highp float;
varying vec3 vWPos; varying vec3 vWN; varying vec3 vON;
uniform vec3 cameraPosition; uniform mat4 view; uniform mat4 invRot;
uniform samplerCube envTex;
uniform vec3 sunDir; uniform vec3 sunCol; uniform vec3 skyCol; uniform vec3 gndCol;
uniform vec3 absorb;      // \u043A\u043E\u044D\u0444\u0444\u0438\u0446\u0438\u0435\u043D\u0442\u044B \u043F\u043E\u0433\u043B\u043E\u0449\u0435\u043D\u0438\u044F \u0441\u0442\u0435\u043A\u043B\u0430 (\u043D\u0430 \u0440\u0430\u0434\u0438\u0443\u0441): \u0442\u043E\u043B\u0449\u0435 \u2014 \u0441\u0438\u043D\u0435\u0435
uniform vec3 coreCol; uniform float coreI; uniform float coreR;
uniform vec3 veinCol; uniform float veinI; uniform float veinT;
uniform vec3 rimCol; uniform float rimI;
uniform vec4 ripple;      // xyz \u2014 \u043D\u0430\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u0435 (\u043C\u0438\u0440) \u043E\u0442\u043A\u0443\u0434\u0430 \u043F\u043E\u0448\u043B\u0430 \u0432\u043E\u043B\u043D\u0430, w \u2014 \u0444\u0430\u0437\u0430 0..1 (\u22651 \u2014 \u043D\u0435\u0442 \u0432\u043E\u043B\u043D\u044B)
uniform float rippleI;
uniform float envI; uniform float linearOut; uniform float lowQ;
vec3 toLin(vec3 c) { return pow(c, vec3(2.2)); }
float veins(vec3 p, float t) {
  float a = sin(p.x * 4.1 + sin(p.y * 3.3 + t * 0.7) * 1.6 + t * 0.35);
  float b = sin(p.y * 3.7 + sin(p.z * 4.4 - t * 0.5) * 1.5 - t * 0.27);
  float c = sin(p.z * 3.9 + sin(p.x * 3.1 + t * 0.6) * 1.4 + t * 0.21);
  float v = 1.0 - abs(a * 0.5 + b * 0.35 + c * 0.3);
  return pow(clamp(v, 0.0, 1.0), 10.0);
}
void main() {
  vec3 N = normalize(vWN), Vd = normalize(cameraPosition - vWPos);
  float NdV = clamp(dot(N, Vd), 0.0, 1.0);
  vec3 R = refract(-Vd, N, 1.0 / 1.45);
  float L = max(-2.0 * dot(N, R), 0.0);              // \u0434\u043B\u0438\u043D\u0430 \u0445\u043E\u0440\u0434\u044B \u0432 \u0440\u0430\u0434\u0438\u0443\u0441\u0430\u0445, 0..2
  vec3 trans = exp(-absorb * L);                      // \u0411\u0435\u0440: \u043D\u0430\u0441\u043A\u0432\u043E\u0437\u044C \u0443 \u043A\u0440\u0430\u044F \u2014 \u0441\u0432\u0435\u0442\u043B\u043E-\u043B\u0430\u0437\u0443\u0440\u043D\u043E, \u0432 \u0441\u0435\u0440\u0435\u0434\u0438\u043D\u0435 \u2014 \u0433\u043B\u0443\u0431\u043E\u043A\u0438\u0439 \u0441\u0438\u043D\u0438\u0439
  vec3 Pexit = N + R * L, Nexit = -normalize(Pexit);
  vec3 R2 = refract(R, Nexit, 1.45); if (dot(R2, R2) < 0.01) R2 = reflect(R, Nexit);
  vec3 behind = toLin(textureCube(envTex, R2).rgb);
  float tc = clamp(-dot(N, R), 0.0, L);
  float dmin = length(N + R * tc);
  float core = exp(-dmin * dmin / (coreR * coreR));
  float halo = exp(-dmin * dmin / (coreR * coreR * 5.0));
  vec3 inner = coreCol * (core * coreI + halo * coreI * 0.22) + vec3(0.55, 0.75, 1.0) * pow(core, 6.0) * coreI * 0.35;   // \u0431\u0435\u043B\u0451\u0441\u043E\u0435 \u2014 \u0442\u043E\u043B\u044C\u043A\u043E \u043A\u0440\u043E\u0448\u0435\u0447\u043D\u0430\u044F \u0441\u0435\u0440\u0434\u0446\u0435\u0432\u0438\u043D\u0430
  float mk = 0.0;
  {
    vec3 Ro = (invRot * vec4(R, 0.0)).xyz, Po = normalize(vON);
    float vs = 0.0;
    for (int i = 1; i <= 3; i++) { float s = L * (float(i) / 4.0); vec3 q = Po + Ro * s; vs += veins(q * 1.0, veinT) * (1.0 - 0.6 * length(q)); }
    inner += veinCol * vs * veinI;
    float eqA = exp(-pow(Po.y / 0.10, 2.0)), eqB = exp(-pow((Po.x * 0.8 + Po.z * 0.6) / 0.075, 2.0));
    float s1 = exp(-pow(length(Po - normalize(vec3(0.62, 0.5, -0.6))) / 0.26, 2.0)), s2 = exp(-pow(length(Po - normalize(vec3(-0.55, -0.45, -0.7))) / 0.24, 2.0)), s3 = exp(-pow(length(Po - normalize(vec3(0.05, -0.85, -0.5))) / 0.2, 2.0));
    mk = max(max(eqA * 0.55, eqB * 0.45), max(s1, max(s2 * 0.9, s3 * 0.8)));
    inner += veinCol * mk * veinI * 0.55;
    mk *= smoothstep(0.0, 0.25, NdV);   // \u0443 \u0441\u0430\u043C\u043E\u0433\u043E \u043A\u0440\u0430\u044F \u043D\u0435 \u0440\u0438\u0441\u0443\u0435\u043C (\u0442\u0430\u043C \u0424\u0440\u0435\u043D\u0435\u043B\u044C)
  }
  vec3 col = behind * trans * 0.32 + inner * (0.3 + 0.7 * trans.b);
  float ndl = dot(N, -sunDir);
  col += sunCol * 0.06 * clamp(ndl * 0.5 + 0.5, 0.0, 1.0) * vec3(0.4, 0.6, 1.0);
  col += mix(gndCol, skyCol, N.y * 0.5 + 0.5) * 0.05;
  float F = 0.04 + 0.96 * pow(1.0 - NdV, 5.0);
  vec3 refl = toLin(textureCube(envTex, reflect(-Vd, N)).rgb);
  col = mix(col, refl * envI, clamp(F * 0.9, 0.0, 1.0));
  col += rimCol * rimI * pow(1.0 - NdV, 2.6);
  col += vec3(0.5, 0.8, 1.0) * mk * (0.22 + 0.14 * veinI);   // 07.12: \u0440\u0438\u0441\u0443\u043D\u043E\u043A \u043D\u0430 \u043F\u043E\u0432\u0435\u0440\u0445\u043D\u043E\u0441\u0442\u0438 \u0432\u0438\u0434\u0435\u043D \u044F\u0432\u043D\u043E \u2014 \u0432\u0440\u0430\u0449\u0435\u043D\u0438\u0435 \u043F\u0440\u0438 \u043A\u0430\u0447\u0435\u043D\u0438\u0438 \u0447\u0438\u0442\u0430\u0435\u0442\u0441\u044F
  vec3 Nv = normalize((view * vec4(N, 0.0)).xyz);
  vec3 Hk = normalize(normalize(vec3(-0.55, 0.62, -0.75)) + vec3(0.0, 0.0, -1.0));
  float nh = clamp(dot(Nv, Hk), 0.0, 1.0);
  vec2 hp = Nv.xy; float hr = length(hp);
  vec2 hu = vec2(-0.66, 0.75);
  float hAl = dot(hp, hu), hAc = (hp.x * hu.y - hp.y * hu.x) / max(hr, 0.001);
  float hRad = (hr - 0.66) / (hr > 0.66 ? 0.085 : 0.15);
  float soft = exp(-hRad * hRad) * exp(-hAc * hAc / 0.36) * smoothstep(0.0, 0.25, hAl) + 0.22 * exp(-(1.0 - nh) / 0.035);
  float tight = pow(nh, 2500.0);
  vec3 Hs = normalize(-sunDir + Vd);
  float sun = pow(clamp(dot(N, Hs), 0.0, 1.0), 400.0);
  col += vec3(0.82, 0.92, 1.0) * soft * 0.66 + vec3(1.0) * tight * 1.5 + sunCol * sun * 0.7;
  if (ripple.w < 1.0) {
    float ang = acos(clamp(dot(N, ripple.xyz), -1.0, 1.0)) / 3.14159;   // 0 \u2014 \u0432 \u0442\u043E\u0447\u043A\u0435 \u0443\u0434\u0430\u0440\u0430, 1 \u2014 \u043D\u0430\u043F\u0440\u043E\u0442\u0438\u0432
    float ring = exp(-pow((ang - ripple.w * 0.95) / 0.09, 2.0)) * pow(1.0 - ripple.w, 1.5);
    col += (rimCol * 1.6 + vec3(0.05, 0.12, 0.2)) * ring * rippleI;
  }
  col = max(col, vec3(0.0));
  gl_FragColor = vec4(linearOut > 0.5 ? col : pow(col, vec3(1.0 / 2.2)), 1.0);
}`;
  B.Effect.ShadersStore.glassBallVertexShader = VS;
  B.Effect.ShadersStore.glassBallFragmentShader = FS;
  const mat = new B.ShaderMaterial("hero-glass-ball", scene, { vertex: "glassBall", fragment: "glassBall" }, {
    attributes: ["position", "normal"],
    uniforms: [
      "world",
      "viewProjection",
      "view",
      "cameraPosition",
      "invRot",
      "sunDir",
      "sunCol",
      "skyCol",
      "gndCol",
      "absorb",
      "coreCol",
      "coreI",
      "coreR",
      "veinCol",
      "veinI",
      "veinT",
      "rimCol",
      "rimI",
      "ripple",
      "rippleI",
      "envI",
      "linearOut",
      "lowQ"
    ],
    samplers: ["envTex"]
  });
  mat.setTexture("envTex", env);
  mat.backFaceCulling = true;
  mat.emissiveColor = new C3(0.02, 0.12, 0.42);
  const lin = (r, g, b) => new C3(Math.pow(r, 2.2), Math.pow(g, 2.2), Math.pow(b, 2.2));
  const PAL = {
    absorbSlow: new V(3.4, 1.7, 0.3),
    absorbFast: new V(3, 1.1, 0.25),
    coreSlow: lin(0.3, 0.62, 1),
    coreFast: lin(0.3, 0.78, 1),
    coreCharge: lin(0.42, 0.66, 1),
    vein: lin(0.42, 0.72, 1),
    rim: lin(0.36, 0.68, 1),
    bored: lin(0.45, 0.58, 0.85)
  };
  const st = {
    absorb: PAL.absorbSlow.clone(),
    core: PAL.coreSlow.clone(),
    vein: PAL.vein.clone(),
    rim: PAL.rim.clone(),
    speedK: 0,
    coreI: 0.9,
    veinT: 0,
    veinW: 0.35,
    pulse: 0,
    pulsePh: 0,
    rippleT: 1,
    rippleDir: new V(0, -1, 0),
    rippleI: 0,
    boredK: 0,
    lowQ: 0,
    landFlash: 0
  };
  const invRot = new B.Matrix(), tmpQ = new B.Quaternion(), sunDir = new V(0.4, -1, -0.32).normalize();
  let sunL = null, sky = null, t = 0;
  mat.onBindObservable.add(() => {
    const ef = mat.getEffect();
    if (!ef) return;
    shell.getWorldMatrix().decompose(void 0, tmpQ, void 0);
    B.Matrix.FromQuaternionToRef(tmpQ, invRot);
    invRot.transpose();
    ef.setMatrix("invRot", invRot);
  });
  const lerpC = (o, a, b, k) => o.set(a.r + (b.r - a.r) * k, a.g + (b.g - a.g) * k, a.b + (b.b - a.b) * k);
  const smooth = (x) => {
    x = Math.max(0, Math.min(1, x));
    return x * x * (3 - 2 * x);
  };
  const api = {
    material: mat,
    pop: { thin: 0, rim: 0, core: -1 },
    kick(type, power = 1, side = 1) {
      if (type === "land" && power > 1.2) {
        st.rippleT = 0;
        st.rippleDir.set(0, -1, 0);
        st.rippleI = Math.min(1.4, 0.35 + power * 0.14);
        st.landFlash = Math.min(1, power / 7);
      } else if (type === "wall") {
        st.rippleT = 0;
        st.rippleDir.set(side >= 0 ? 1 : -1, 0, 0);
        st.rippleI = Math.min(1.4, 0.4 + power * 0.18);
        st.landFlash = Math.min(1, power / 6);
      } else if (type === "djump") {
        st.rippleT = 0;
        st.rippleDir.set(0, -1, 0);
        st.rippleI = 0.9;
        st.landFlash = 0.6;
      } else if (type === "jump") st.landFlash = Math.max(st.landFlash, 0.25);
    },
    setLow(on) {
      st.lowQ = on ? 1 : 0;
    },
    update(rdt, s, f) {
      t += rdt;
      const sp = Math.abs(s.vx || 0), dashing = s.dash > 0, cg = s.charge || 0;
      const sk = Math.min(1, Math.max(0, (sp - 1.5) / 7.5)) * 0.85 + (dashing ? 0.15 : 0);
      st.speedK += (sk - st.speedK) * Math.min(1, rdt * 1.7);
      st.boredK += ((f.bored > 0 || f.eyes > 0.5 ? 1 : 0) - st.boredK) * Math.min(1, rdt * (f.bored > 0 || f.eyes > 0.5 ? 0.8 : 1.4));
      const k = smooth(st.speedK), bk = smooth(st.boredK);
      st.absorb.set(PAL.absorbSlow.x + (PAL.absorbFast.x - PAL.absorbSlow.x) * k, PAL.absorbSlow.y + (PAL.absorbFast.y - PAL.absorbSlow.y) * k, PAL.absorbSlow.z + (PAL.absorbFast.z - PAL.absorbSlow.z) * k);
      lerpC(st.core, PAL.coreSlow, PAL.coreFast, k);
      lerpC(st.core, st.core, PAL.coreCharge, cg * 0.8);
      lerpC(st.core, st.core, PAL.bored, bk * 0.6);
      const hz = (0.3 + 0.25 * k) * (1 - bk) + 0.18 * bk + 2.1 * cg;
      st.pulsePh += rdt * hz * Math.PI * 2;
      const beat = cg > 0.05 ? Math.pow(0.5 + 0.5 * Math.sin(st.pulsePh), 3) : 0.5 + 0.5 * Math.sin(st.pulsePh);
      st.landFlash = Math.max(0, st.landFlash - rdt * 2.4);
      const flash = f.flash || 0;
      st.coreI = Math.min(1.6, (0.8 + 0.25 * beat + 0.3 * k + 0.35 * cg + (dashing ? 0.3 : 0) + 0.5 * flash + 0.5 * st.landFlash) * (1 - 0.5 * bk)) * (s.alive === false ? 0 : 1) * (f.appear ?? 1);
      st.veinT += rdt * (0.6 + 1.6 * k + 3.5 * cg + (dashing ? 2 : 0)) * (1 - 0.8 * bk);
      st.rippleT = Math.min(1, st.rippleT + rdt / 0.6);
      sunL = sunL || scene.getLightByName("late-morning-sun");
      sky = sky || scene.getLightByName("sky-light");
      if (sunL) sunDir.copyFrom(sunL.direction).normalize();
      const sI = sunL ? sunL.intensity : 1, aI = sky ? sky.intensity : 0.6;
      mat.setVector3("sunDir", sunDir);
      mat.setColor3("sunCol", sunL ? sunL.diffuse.scale(sI) : new C3(1, 0.95, 0.85));
      mat.setColor3("skyCol", sky ? sky.diffuse.scale(aI) : new C3(0.6, 0.7, 0.9));
      mat.setColor3("gndCol", sky ? sky.groundColor.scale(aI) : new C3(0.3, 0.4, 0.2));
      if (api.pop.thin > 0) st.absorb.scaleInPlace(1 - api.pop.thin);
      if (api.pop.core >= 0) st.coreI = api.pop.core;
      mat.setVector3("absorb", st.absorb);
      mat.setColor3("coreCol", st.core);
      mat.setFloat("coreI", st.coreI);
      mat.setFloat("coreR", 0.27 + 0.04 * beat + 0.05 * cg);
      mat.setColor3("veinCol", st.vein);
      mat.setFloat("veinI", (0.7 + 0.5 * k + 0.9 * cg + 0.6 * flash) * (1 - 0.6 * bk) * (s.alive === false ? 0 : 1));
      mat.setFloat("veinT", st.veinT);
      mat.setColor3("rimCol", st.rim);
      mat.setFloat("rimI", 0.32 + 0.25 * cg + 0.15 * k + 0.4 * flash + api.pop.rim);
      mat.setVector4("ripple", new B.Vector4(st.rippleDir.x, st.rippleDir.y, st.rippleDir.z, st.rippleT));
      mat.setFloat("rippleI", st.rippleI);
      mat.setFloat("envI", 0.85);
      mat.setFloat("lowQ", st.lowQ);
      mat.setFloat("linearOut", scene.imageProcessingConfiguration.applyByPostProcess ? 1 : 0);
      const gl = 0.3 + 0.5 * cg + (dashing ? 0.45 : 0) + 0.6 * flash + 0.4 * st.landFlash;
      mat.emissiveColor.set(0 + gl * 0.02, 0.03 + gl * 0.09, 0.16 + gl * 0.24).scaleInPlace(1 - 0.4 * bk);
    },
    debug() {
      return { speedK: +st.speedK.toFixed(2), coreI: +st.coreI.toFixed(2), boredK: +st.boredK.toFixed(2), ripple: +st.rippleT.toFixed(2), low: st.lowQ };
    }
  };
  return api;
};
