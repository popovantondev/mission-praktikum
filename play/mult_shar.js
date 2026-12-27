"use strict";
(function() {
  const MP = window.MPMult;
  if (!MP || !MP.est("glaza") || !window.createGlassBall) return;
  const VSEGDA = new URLSearchParams(location.search).get("lico") === "1";
  const staryi = window.createGlassBall, sat = (x) => Math.max(0, Math.min(1, x)), plav = (x) => {
    x = sat(x);
    return x * x * (3 - 2 * x);
  };
  const LOSKUTOV = 11, MALYI = 0.46;
  const VS = `precision highp float;
attribute vec3 position; attribute vec3 normal; uniform mat4 world; uniform mat4 viewProjection;
varying vec3 vP; varying vec3 vN; varying vec3 vO;
void main() { vec4 w = world * vec4(position, 1.0); vP = w.xyz; vN = mat3(world) * normal; vO = normal; gl_Position = viewProjection * w; }`;
  const FS = `precision highp float;
varying vec3 vP; varying vec3 vN; varying vec3 vO;
uniform vec3 cam; uniform vec3 sun; uniform vec3 pr; uniform vec3 up; uniform vec3 vp;
uniform vec4 lico;   // \u0440\u043E\u0441\u0442 \u0433\u043B\u0430\u0437 0..1, \u0432\u0435\u043A\u043E 0..1, \u0440\u0430\u0437\u043C\u0435\u0440 \u0437\u0440\u0430\u0447\u043A\u0430, \u043D\u0430\u043A\u043B\u043E\u043D \u0432\u0435\u043A (+ \u0441\u0435\u0440\u0434\u0438\u0442\u0441\u044F)
uniform vec4 vzgl;   // \u0432\u0437\u0433\u043B\u044F\u0434 x, y (\u0440\u0430\u0434); \u043F\u043E\u0434\u044A\u0451\u043C \u0431\u0440\u043E\u0432\u0435\u0439; \u043D\u0430\u043A\u043B\u043E\u043D \u0431\u0440\u043E\u0432\u0435\u0439 (+ \u043A \u043F\u0435\u0440\u0435\u043D\u043E\u0441\u0438\u0446\u0435 \u0432\u043D\u0438\u0437)
uniform vec4 telo;   // \u0441\u0438\u043B\u0430 \u0440\u0438\u0441\u0443\u043D\u043A\u0430 \u043A\u0440\u0430\u0441\u043A\u0438, \u0431\u043B\u0438\u0437\u043E\u0441\u0442\u044C \u0437\u0435\u043C\u043B\u0438, \u0437\u0430\u0440\u044F\u0434, \u043B\u0438\u043D\u0435\u0439\u043D\u044B\u0439 \u0432\u044B\u0445\u043E\u0434
uniform sampler2D nebo;
const vec3 KONTUR = vec3(.0045, .0060, .0220);
vec2 lok(vec3 d, float yaw, float pit) {
  float cy = cos(yaw), sy = sin(yaw), cp = cos(pit), sp = sin(pit); vec3 f = vec3(sy * cp, sp, cy * cp), r = vec3(cy, 0.0, -sy), u = cross(f, r);
  float a = acos(clamp(dot(d, f), -1.0, 1.0)); vec2 q = vec2(dot(d, r), dot(d, u)); return q * (a / max(length(q), 1e-5)); }
float ov(vec2 q, vec2 r, float w) { vec2 e = q / r; float l = length(e), g = length(e / r) / max(l, 1e-4); return 1.0 - smoothstep(-w, w, (l - 1.0) / max(g, 1e-3)); }
void main() {
  vec3 N = normalize(vN), V = normalize(cam - vP), O = normalize(vO); if (dot(N, V) < 0.0 && lico.y < 0.0) N = -N;   // \u043B\u043E\u0441\u043A\u0443\u0442 \u0432\u0438\u0434\u0435\u043D \u0441 \u043E\u0431\u0435\u0438\u0445 \u0441\u0442\u043E\u0440\u043E\u043D
  float nv = max(dot(N, V), 0.0);
  vec3 d = vec3(dot(N, pr), dot(N, up), dot(N, vp)), L = -sun, K = normalize(-pr * .45 + up * .85 + vp * .55);
  float a = sin(O.x * 3.1 + sin(O.y * 2.7 + 1.3) * 1.5 + O.z * 1.2), b = sin(O.y * 3.4 + sin(O.x * 2.9 + O.z * 1.7) * 1.4 + 2.1);
  float ris = telo.x * (1.0 - .9 * (lico.x > .03 ? ov(lok(d, 0.0, .08), vec2(.86, .74), .30) * min(lico.x, 1.0) : 0.0));
  float m = smoothstep(-.35, .75, a * .62 + b * .5) , lin1 = smoothstep(.16, .04, abs(a * .7 - b * .55 + .1));
  float sv = smoothstep(-.75, 1.0, dot(N, K));                                  // \u043C\u044F\u0433\u043A\u0438\u0439 \u0441\u0432\u0435\u0442 \u043D\u0435\u0431\u0430 \u0441\u0432\u0435\u0440\u0445\u0443-\u0441\u043B\u0435\u0432\u0430
  vec3 c = mix(vec3(.0030, .0055, .0600), vec3(.0120, .0520, .6200), sv);
  c *= mix(1.0, mix(.45, 1.35, m), ris); c += vec3(.030, .120, .420) * lin1 * ris * (.25 + .75 * sv) * .85;
  float df = max(dot(N, L), 0.0); c += vec3(.020, .055, .260) * df;              // \u043D\u0438\u0437\u043A\u043E\u0435 \u0441\u043E\u043B\u043D\u0446\u0435 \u043D\u0430 \u0431\u043E\u043A\u0443
  c *= mix(1.0, .30 + .70 * smoothstep(-1.0, -.10, N.y), telo.y);                // \u0443 \u0437\u0435\u043C\u043B\u0438 \u0442\u0435\u043C\u043D\u0435\u0435
  c += vec3(.010, .045, .260) * telo.z * (.4 + .6 * nv);
  float g = 0.0; vec3 fc = vec3(0.0); float w = clamp(length(fwidth(N)) * .55, .002, .09), e = lico.x;
  if (e > .03) for (int i = 0; i < 2; i++) {
    float s = i == 0 ? -1.0 : 1.0; vec2 q = lok(d, s * .295, .15); if (dot(q, q) > 1.2) continue; q /= e; float W = w / e;
    float v = lico.y, B = 0.0, x = q.x, k1 = 1.0 - min(1.0, x * x / .1024), zk = smoothstep(.45, 1.0, v);
    float y = mix(.385 - min(v, .63) * .77 + s * lico.w * .19 * x + .06 * k1, .315 - sqrt(max(.1722 - x * x, 0.0)), zk);
    c *= 1.0 - .13 * zk * ov(q - vec2(0.0, .02), vec2(.26, .30), .40);
    if (zk < .985) {
      vec2 q0 = q; if (v > .02) q = vec2(x * (1.0 + .36 * zk * zk), y - (y - q.y) / (1.0 - .97 * zk)); float W0 = W; W *= 1.0 + 2.0 * zk;
      float A = ov(q, vec2(.320, .420), W), bel = ov(q, vec2(.285, .385), W);
      vec3 f = mix(KONTUR, vec3(1.62, 1.52, 1.25) * (.82 + .18 * sv), bel);
      vec2 z = q - vec2(vzgl.x - s * .055, vzgl.y - .01), Z = vec2(lico.z);
      f = mix(f, KONTUR, ov(z, vec2(.182, .260) * Z, W) * bel); f = mix(f, vec3(.055, .330, .900), ov(z, vec2(.166, .243) * Z, W) * bel);
      f = mix(f, vec3(.0050, .0060, .0160), ov(z - vec2(0.0, .036) * Z, vec2(.150, .205) * Z, W) * bel);
      f = mix(f, vec3(2.2), ov(z - vec2(-.055, .115) * Z, vec2(.060, .072) * Z, W) * bel); f = mix(f, vec3(1.6), ov(z - vec2(.062, -.045) * Z, vec2(.028, .032) * Z, W) * bel);
      f = mix(f, KONTUR, smoothstep(.45, .80, zk));
      if (v > .02) {                                                             // \u0432\u0435\u043A\u043E: \u0440\u043E\u0432\u043D\u044B\u0439 \u0441\u0440\u0435\u0437 \u0446\u0432\u0435\u0442\u043E\u043C \u0442\u0435\u043B\u0430 \u0438 \u0442\u0451\u043C\u043D\u0430\u044F \u043B\u0438\u043D\u0438\u044F, \u0437\u0430 \u043A\u043E\u043D\u0442\u0443\u0440 \u0433\u043B\u0430\u0437\u0430 \u043D\u0435 \u0432\u044B\u043B\u0435\u0437\u0430\u0435\u0442
        float t = q0.y - y; W = W0; A *= 1.0 - smoothstep(-W, W, t); float th = mix(.026 + .010 * k1, .032, zk);
        B = (1.0 - smoothstep(th - W, th + W, abs(t))) * ov(q0, vec2(mix(.322, .245, zk), .422), W); }
      fc = mix(fc, f, A); fc = mix(fc, KONTUR, B); g = max(g, max(A, B));
    } else {                                                                      // \u0437\u0430\u043A\u0440\u044B\u0442\u044B\u0439 \u0433\u043B\u0430\u0437 \u2014 \u043E\u0434\u043D\u0430 \u0442\u043E\u043D\u043A\u0430\u044F \u0434\u0443\u0433\u0430
      vec2 z = q - vec2(0.0, .315); float r = abs(atan(z.x, -z.y)) < .5445 ? abs(length(z) - .415) : length(vec2(abs(q.x) - .215, q.y + .04));
      B = 1.0 - smoothstep(.032 - W, .032 + W, r); fc = mix(fc, KONTUR, B); g = max(g, B); }
    float k = (1.0 - smoothstep(.45, .68, v)) * smoothstep(.55, 1.0, e);
    if (k > .02) { vec2 p = lok(d, s * (.310 + .02 * vzgl.w), .150 + .500 + .13 * vzgl.z); float an = s * (.07 + vzgl.w * .5), ca = cos(an), sa = sin(an); p = vec2(ca * p.x - sa * p.y, sa * p.x + ca * p.y) / max(k, .05);
      float u = clamp(p.x / .235, -1.0, 1.0), y = .055 * (1.0 - u * u) - .03, n = (s > 0.0 ? u : -u) * .5 + .5, h = .012 + .046 * sin(3.14159 * pow(n, .75)), r = abs(p.x) <= .235 ? abs(p.y - y) - h : length(p - vec2(u * .235, y)) - .012;
      B = 1.0 - smoothstep(-w, w, r); fc = mix(fc, KONTUR, B); g = max(g, B); }
  }
  c = mix(c, fc, g);
  float gl = (1.0 - g * .93) * (lico.y < 0.0 ? .35 : 1.0), F = .075 + .925 * pow(1.0 - nv, 5.0); vec3 R = reflect(-V, N), r;
  { vec3 A = texture2D(nebo, R.xz / (1.0 + abs(R.y)) * .5 + .5).rgb; vec3 S = pow(A, vec3(2.2)) * 1.75; vec2 h = R.xz / max(length(R.xz), 1e-3);
    float x = cam.x * .11, l = .11 + .035 * sin(h.x * 9.0 + x * 2.0) + .016 * sin(h.x * 17.0 + h.y * 5.0 + x * 5.0);
    vec3 Z = mix(vec3(.07, .12, .04), vec3(.20, .17, .13), smoothstep(.30, .62, -R.y)); r = mix(Z, vec3(.030, .055, .030), smoothstep(-.10, -.02, R.y)); r = mix(r, S, smoothstep(l - .07, l + .07, R.y)); }
  c = mix(c, c * .75 + r, F * gl);
  float nh = max(dot(N, normalize(L + V * 1.3)), 0.0); c += vec3(1.0, .86, .62) * (pow(nh, 420.0) * 9.0 + pow(nh, 70.0) * .50 + pow(nh, 22.0) * .07) * (1.0 - g * .92);
  c += vec3(1.0, .72, .42) * pow(1.0 - nv, 3.0) * max(dot(N, L) + .25, 0.0) * .42;
  gl_FragColor = vec4(telo.w > .5 ? c : pow(clamp(c / (1.0 + .18 * c), 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
}`;
  function nebo(B, scene) {
    const S = 512, t = new B.DynamicTexture("hero-mult-nebo", { width: S, height: S }, scene, true), c = t.getContext(), g = c.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S * 0.5);
    for (const [k, v] of [[0, "#2f6fc4"], [0.45, "#3f84d0"], [0.78, "#6fa8dc"], [1, "#a8c8e2"]]) g.addColorStop(k, v);
    c.fillStyle = g;
    c.fillRect(0, 0, S, S);
    let z = 7;
    const r = () => (z = z * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 9; i++) {
      const an = i / 9 * 6.283 + r() * 0.45, R = S * (0.13 + 0.24 * r()), x = S / 2 + Math.cos(an) * R, y = S / 2 + Math.sin(an) * R, q = S * (0.022 + 0.03 * r());
      for (let j = 0; j < 16; j++) {
        const t0 = (r() - 0.5) * 5.2, n = (r() - 0.5) * 1.5, rr = q * (0.55 + 0.75 * r()) * (1 - Math.abs(t0) * 0.2), X = x - Math.sin(an) * t0 * q + Math.cos(an) * n * q, Y = y + Math.cos(an) * t0 * q + Math.sin(an) * n * q, h = c.createRadialGradient(X, Y, 0, X, Y, rr);
        h.addColorStop(0, "rgba(255,252,244,.85)");
        h.addColorStop(0.6, "rgba(250,248,244,.55)");
        h.addColorStop(1, "rgba(240,244,250,0)");
        c.fillStyle = h;
        c.beginPath();
        c.arc(X, Y, rr, 0, 7);
        c.fill();
      }
    }
    t.update();
    t.wrapU = t.wrapV = B.Texture.CLAMP_ADDRESSMODE;
    t.anisotropicFilterLevel = 4;
    return t;
  }
  window.createGlassBall = function(o) {
    const { B, scene, shell, radius } = o, puzyr = staryi(o), V3 = B.Vector3;
    let nov = true;
    const chist = (t) => t.replace(/\/\/.*/g, "");
    B.Effect.ShadersStore.multSharVertexShader = chist(VS);
    B.Effect.ShadersStore.multSharFragmentShader = chist(FS);
    const tex = nebo(B, scene), sozdat = (n, obe) => {
      const m = new B.ShaderMaterial(n, scene, { vertex: "multShar", fragment: "multShar" }, { attributes: ["position", "normal"], uniforms: ["world", "viewProjection", "cam", "sun", "pr", "up", "vp", "lico", "vzgl", "telo"], samplers: ["nebo"] });
      m.backFaceCulling = !obe;
      m.setTexture("nebo", tex);
      return m;
    };
    const mat = sozdat("hero-mult-shar"), matL = sozdat("hero-mult-loskut", true);
    const mini = B.MeshBuilder.CreateSphere("hero-mult-mini", { diameter: 2 * radius, segments: 32 }, scene);
    mini.material = mat;
    mini.isPickable = false;
    mini.rotationQuaternion = null;
    mini.setEnabled(false);
    const kuski = Array.from({ length: LOSKUTOV }, (_, i) => {
      const P = [], N = [], I = [], n = 14, k2 = 4, an = i * 2.399963, y0 = 1 - 2 * (i + 0.5) / LOSKUTOV, q = Math.sqrt(1 - y0 * y0), c = new V3(q * Math.cos(an), y0, q * Math.sin(an)), u = V3.Cross(Math.abs(c.y) > 0.8 ? V3.Right() : V3.Up(), c).normalize(), v = V3.Cross(c, u), kr = (j) => 0.52 * (0.78 + 0.16 * Math.sin(j * 2.1 + i * 1.7) + 0.14 * Math.sin(j * 4.4 + i * 3.1));
      const put = (r, f) => {
        const s = c.scale(Math.cos(r)).add(u.scale(Math.sin(r) * Math.cos(f))).add(v.scale(Math.sin(r) * Math.sin(f)));
        P.push((s.x - c.x) * radius, (s.y - c.y) * radius, (s.z - c.z) * radius);
        N.push(s.x, s.y, s.z);
      };
      put(0, 0);
      for (let a = 1; a <= k2; a++) for (let j = 0; j < n; j++) put(kr(j) * a / k2, j / n * 6.2832);
      for (let j = 0; j < n; j++) {
        const j1 = (j + 1) % n;
        I.push(0, 1 + j, 1 + j1);
        for (let a = 0; a < k2 - 1; a++) {
          const p = 1 + a * n;
          I.push(p + j, p + n + j, p + n + j1, p + j, p + n + j1, p + j1);
        }
      }
      const m = new B.Mesh("hero-mult-loskut-" + i, scene), d = new B.VertexData();
      d.positions = P;
      d.normals = N;
      d.indices = I;
      d.applyToMesh(m);
      m.material = matL;
      m.isPickable = false;
      m.setEnabled(false);
      return { m, c, vel: new V3(), w: new V3(), t: 9, life: 0.6 };
    });
    const STAROE = /^hero-(eye$|pupil|glint|brow$|mouth-line|halo|core|glass$|shard-|pop-|drop-|burst-|trail-\d)/;
    let spryat = null, energy = null, gaze = null, glaza = null;
    const pryatki = (on) => {
      if (!on) {
        if (spryat) for (const m of spryat) m.isVisible = true;
        if (energy) delete energy.render;
        spryat = energy = null;
        return;
      }
      spryat = scene.meshes.filter((m) => STAROE.test(m.name) && m.isVisible);
      for (const m of spryat) m.isVisible = false;
      energy = scene.particleSystems.find((p) => p.name === "hero-fx-energy") || null;
      if (energy) energy.render = () => 0;
      gaze = scene.getTransformNodeByName("hero-gaze");
      glaza = scene.getTransformNodeByName("hero-eyes");
    };
    const S = { est: 1, put: 0, zv: 0, rost: true, vozd: 0, zem: 9, kat: false, dir: 1, dirK: 1, kam: 0, pit: 0, fi: 0, kx: 0, ky: 0, zr: 1, brov: 0.3, bnak: 0, nak: 0, veko: 0, ris: 0.3, morg: 2, mt: 9, zhmur: 0, faza: null, cg: 0 };
    const v0 = new V3(), vp = new V3(), up = new V3(), pr = new V3(), t1 = new V3(), X = new V3(1, 0, 0), Y = new V3(0, 1, 0), sunD = new V3(0.4, -1, -0.3).normalize();
    let sunL = null;
    const lico = new B.Vector4(), vzgl = new B.Vector4(), telo = new B.Vector4(), pusto = new B.Vector4(0, -1, 1, 0), oba = [mat, matL];
    const k = (r, dt) => 1 - Math.exp(-r * dt);
    const hlopok = (p) => {
      const x = p.x0, y = p.y0, z = shell.getAbsolutePosition().z;
      kuski.forEach((q, i) => {
        q.t = 0;
        q.life = 0.55 + 0.25 * Math.random();
        q.m.position.set(x + q.c.x * radius * 1.2, y + q.c.y * radius * 1.2, z + q.c.z * radius * 1.2);
        const s = 2.6 + 2.2 * Math.random();
        q.vel.set(q.c.x * s, q.c.y * s + 1.7, q.c.z * s * 0.5 - 0.3);
        q.w.set(9 * (Math.random() - 0.5), 9 * (Math.random() - 0.5), 12 * (Math.random() - 0.5));
        q.m.rotation.set(0, 0, 0);
        q.m.scaling.setAll(1);
        q.m.setEnabled(true);
      });
      const fx = MP.api && MP.api.hero && MP.api.hero.fx;
      if (fx) {
        fx.burst("snow", x, y - 0.16, 0.6);
      }
    };
    function kadr(dt, s, f) {
      if (!spryat) pryatki(true);
      const pop = s.pop, faza = pop ? pop.phase : null, sp = Math.abs(s.vx || 0), cg = s.charging ? s.charge || 0 : 0, skuka = f.eyes || 0;
      if (faza === "fly" && S.faza !== "fly") hlopok(pop);
      if (S.faza === "inflate" && !faza) S.morg = 0.25;
      S.faza = faza;
      if (s.grounded) {
        S.zem += dt;
        if (S.zem > 0.1) S.vozd = 0;
      } else {
        S.vozd += dt;
        S.zem = 0;
      }
      let want = S.kat ? 0 : 1;
      if (faza || s.charging || VSEGDA || s.finished) want = 1;
      else if (!s.grounded && (S.vozd > 0.1 || S.est > 0.25)) want = 1;
      else if (S.zem > 0.16) want = sp > 2.2 || S.put > 0.24 ? 0 : sp < 0.25 ? 1 : want;
      S.kat = !want;
      const pn = Math.sign(s.vx || 0);
      if (sp < 0.2 || !s.grounded || faza || pn !== S.pn) S.put = 0;
      else S.put += sp * dt;
      S.pn = pn;
      const e0 = S.est;
      S.est = sat(S.est + (want ? dt / (faza ? 0.06 : 0.2) : -dt / 0.13));
      if (want && e0 < 0.05) {
        S.morg = 1.2 + Math.random();
        S.fi = 0;
      }
      if (want) S.fi += (-pn * Math.min(0.5, S.put / radius * 0.6) - S.fi) * k(14, dt);
      else S.fi = Math.max(-1.1, Math.min(1.1, S.fi - (s.vx || 0) / radius * dt));
      const E = S.est, rost = want ? plav(E) + 0.16 * Math.sin(Math.PI * E) * E : plav(E);
      if (faza === "fly") S.dir = pop.x1 >= pop.x0 ? 1 : -1;
      else if (sp > 0.4) S.dir = Math.sign(s.vx);
      else if (s.dash > 0 && s.face) S.dir = s.face < 0 ? -1 : 1;
      S.dirK += (S.dir - S.dirK) * k(9, dt);
      S.kam += ((skuka > 0.3 || s.finished ? 1 : 0) - S.kam) * k(3.5, dt);
      const vy = faza || !(S.vozd > 0.1) ? 0 : s.vy || 0, vverh = Math.max(-1, Math.min(1, vy / 5));
      S.pit += (vverh * 0.16 - 0.1 * cg - S.pit) * k(10, dt);
      const C = scene.activeCamera.globalPosition, O = mini.isEnabled() ? mini.position : shell.getAbsolutePosition();
      C.subtractToRef(O, v0);
      v0.normalize();
      const a = S.dirK * (0.5 * (1 - S.kam) + 0.1 * S.kam), ca = Math.cos(a), sa = Math.sin(a), dx = v0.x;
      t1.set(1 - v0.x * dx, -v0.y * dx, -v0.z * dx);
      t1.normalize();
      vp.set(v0.x * ca + t1.x * sa, v0.y * ca + t1.y * sa, v0.z * ca + t1.z * sa);
      vp.normalize();
      const ro = (x, q2) => {
        const co = Math.cos(q2), si = Math.sin(q2), ax = x.x, ay = x.y;
        x.x = ax * co - ay * si;
        x.y = ax * si + ay * co;
      };
      const uy = vp.y;
      up.set(-vp.x * uy, 1 - vp.y * uy, -vp.z * uy);
      up.normalize();
      if (S.pit) {
        const co = Math.cos(S.pit), si = Math.sin(S.pit), x = vp.x, y = vp.y, z = vp.z;
        vp.set(x * co + up.x * si, y * co + up.y * si, z * co + up.z * si);
        up.set(up.x * co - x * si, up.y * co - y * si, up.z * co - z * si);
      }
      if (S.fi) {
        ro(vp, S.fi);
        ro(up, S.fi);
      }
      V3.CrossToRef(up, vp, pr);
      if (pr.x * t1.x + pr.y * t1.y + pr.z * t1.z < 0) pr.scaleInPlace(-1);
      let kx = 0.035 * S.dirK, ky = 0, zr = 1, brov = 0.3, bnak = 0, nak = 0, veko = 0;
      if (faza === "swell") {
        zr = 0.62;
        brov = 1.5;
        kx = 0;
      } else if (faza === "fly") {
        zr = 0.74;
        brov = 1.25;
        ky = 0.05;
      } else if (faza === "inflate") {
        zr = 0.85;
        brov = 0.8;
      } else if (s.finished) {
        brov = 0.9;
        ky = 0.03;
      } else if (s.charging) {
        nak = 1;
        veko = 0.26 + 0.1 * cg;
        bnak = 0.3;
        brov = -0.35;
        kx = 0.06 * S.dirK;
        zr = 0.92;
      } else if (S.vozd > 0.1) {
        ky = vverh * 0.1;
        brov = 0.55 + 0.6 * Math.max(0, -vverh);
        zr = 1 - 0.2 * Math.max(0, -vverh);
      }
      if (skuka > 0.3 && gaze && glaza && !faza) {
        kx = gaze.position.x / 0.0323 * 0.13;
        ky = gaze.position.y / 0.0323 * 0.09;
        brov = f.bored === 2 ? 0.15 : 0.45;
      }
      const q = k(16, dt);
      S.kx += (kx - S.kx) * q;
      S.ky += (ky - S.ky) * q;
      S.zr += (zr - S.zr) * k(faza ? 30 : 14, dt);
      S.brov += (brov - S.brov) * q;
      S.bnak += (bnak - S.bnak) * q;
      S.nak += (nak - S.nak) * q;
      S.veko += (veko - S.veko) * q;
      S.morg -= dt;
      S.mt += dt;
      S.zhmur = Math.max(0, S.zhmur - dt);
      if (S.morg <= 0) {
        S.morg = 2.4 + 2.6 * Math.random();
        if (!s.charging && faza !== "swell" && faza !== "fly" && E > 0.9 && !(skuka > 0.3)) S.mt = 0;
      }
      let v = S.veko;
      if (S.mt < 0.2) v = Math.max(v, Math.sin(Math.PI * S.mt / 0.2) * 1.05);
      if (skuka > 0.3 && glaza) v = Math.max(v, sat(1 - glaza.scaling.y / Math.max(skuka, 0.05)));
      S.zv = sat(S.zv + (S.zhmur > 0 ? dt / 0.05 : -dt / 0.09));
      v = Math.max(v, plav(S.zv));
      S.ris += ((sp > 0.3 || s.charging || faza === "fly" ? 1 : 0.22) - S.ris) * k(5, dt);
      S.cg += (cg - S.cg) * k(10, dt);
      let m = 1;
      if (faza === "inflate") {
        const p = sat(pop.t / pop.inflate), hs = shell.parent.parent.scaling.y, x = p - 1, bo = 1 + 2.9 * x * x * x + 1.9 * x * x;
        m = (MALYI + (1 - MALYI) * bo) / Math.max(hs, 0.05);
        const h = -(1 - m * hs) * radius / Math.max(hs, 0.05), u = shell.parent.rotation.z;
        shell.position.set(h * Math.sin(u), h * Math.cos(u), 0);
      } else if (shell.position.x || shell.position.y) shell.position.set(0, 0, 0);
      if (shell.scaling.x !== m) shell.scaling.setAll(m);
      if (faza === "inflate") {
        const r = m * shell.parent.parent.scaling.y;
        S.ten = { r, dy: -(1 - r) * radius };
      } else S.ten = null;
      if (faza === "fly" && pop.fx !== void 0) {
        const u = pop.u || 0, r = MALYI * (0.75 + 0.25 * plav(pop.k * 6)), pul = 1 + 0.1 * Math.sin(plav(pop.k * 5) * Math.PI);
        mini.position.set(pop.fx, pop.fy - (1 - MALYI) * radius * plav((u - 0.6) / 0.4), shell.getAbsolutePosition().z);
        mini.rotation.z -= S.dir * dt * 7;
        mini.scaling.set(r / pul, r * pul, r);
        if (!mini.isEnabled()) mini.setEnabled(true);
      } else if (mini.isEnabled()) mini.setEnabled(false);
      for (const q2 of kuski) {
        if (q2.t >= q2.life) {
          if (q2.m.isEnabled()) q2.m.setEnabled(false);
          continue;
        }
        q2.t += dt;
        const d = Math.exp(-1.6 * dt);
        q2.vel.scaleInPlace(d);
        q2.vel.y -= 8.5 * dt;
        q2.m.position.addInPlaceFromFloats(q2.vel.x * dt, q2.vel.y * dt, q2.vel.z * dt);
        q2.m.rotation.addInPlaceFromFloats(q2.w.x * dt, q2.w.y * dt, q2.w.z * dt);
        q2.m.scaling.setAll(Math.max(1e-3, 1 - plav((q2.t / q2.life - 0.5) / 0.5)));
      }
      sunL = sunL || scene.getLightByName("late-morning-sun");
      if (sunL) {
        sunD.copyFrom(sunL.direction);
        sunD.normalize();
      }
      const lin = MP.on || scene.imageProcessingConfiguration.applyByPostProcess ? 1 : 0;
      lico.set(rost, v, S.zr, S.nak);
      vzgl.set(S.kx, S.ky, S.brov, S.bnak);
      telo.set(S.ris, s.grounded && !faza ? 1 : 0, S.cg, lin);
      for (const M of oba) {
        M.setVector3("cam", C);
        M.setVector3("sun", sunD);
        M.setVector3("pr", pr);
        M.setVector3("up", up);
        M.setVector3("vp", vp);
        M.setVector4("lico", M === mat ? lico : pusto);
        M.setVector4("vzgl", vzgl);
        M.setVector4("telo", telo);
      }
    }
    const api = {
      get material() {
        return nov ? mat : puzyr.material;
      },
      pop: puzyr.pop,
      kick(type, power = 1, side = 1) {
        puzyr.kick(type, power, side);
        if (!nov) return;
        if (type === "wall" && power > 1.2) S.zhmur = 0.2;
        else if (type === "land" && power > 3.2) S.zhmur = 0.11;
      },
      setLow(on) {
        puzyr.setLow(on);
      },
      update(dt, s, f) {
        if (nov) kadr(dt, s, f);
        else puzyr.update(dt, s, f);
      },
      debug() {
        return nov ? Object.assign({ shar: 1 }, S) : puzyr.debug();
      }
    };
    MP.shar = { S, mini, kuski, mat };
    MP.ustanovki.push(({ P, snyat }) => {
      const p0 = P.shar, sR = MP.sharR;
      P.shar = 0;
      pryatki(true);
      if (sR) MP.sharR = (a) => {
        if (mini.isEnabled()) {
          const q = mini.position;
          a[0] = q.x;
          a[1] = q.y;
          a[2] = q.z;
          a[3] = radius * mini.scaling.z;
          return a;
        }
        a = sR(a);
        if (S.ten && a[3] > 0) {
          a[1] += S.ten.dy;
          a[3] = radius * S.ten.r;
        }
        return a;
      };
      snyat.push(() => {
        P.shar = p0;
        if (sR) MP.sharR = sR;
        nov = false;
        pryatki(false);
        mini.setEnabled(false);
        for (const q of kuski) q.m.setEnabled(false);
        shell.scaling.setAll(1);
        shell.position.set(0, 0, 0);
        shell.material = puzyr.material;
      });
    });
    return api;
  };
})();
