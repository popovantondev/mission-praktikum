"use strict";
(() => {
  const on = window.PAINTERLY === 1 || window.PAINTERLY === true || /[?&]painterly=1/.test(location.search);
  if (!on) return;
  window.PAINTERLY = 1;
  const TARGET_RE = /^(meadow|slope|pasture|bank|far-ridge|far-grass-|far-pines-|pine-sec-|alps-fore-|chalet-body-)/;
  const P = window.PAINTERLY_PARAMS = Object.assign({ scale: 0.42, mod: 0.34, soft: 0.45, rim: 0.3, cold: 0.5, fresh: 0.6 }, window.PAINTERLY_PARAMS || {});
  const boot = setInterval(() => {
    const G = window.ClassicGame, B = window.BABYLON, scene = B && B.Engine && B.Engine.LastCreatedScene;
    if (!G || !G.ready || !G.actor || !scene || !scene.getMeshByName("meadow")) return;
    clearInterval(boot);
    if (scene._painterlyBooted) return;
    scene._painterlyBooted = true;
    const q = G.getQuality && G.getQuality();
    if (q && q.quality === "low") {
      console.info("painterly: Low \u2014 \u0432\u044B\u043A\u043B\u044E\u0447\u0435\u043D\u043E");
      return;
    }
    try {
      init(B, G, scene);
    } catch (e) {
      console.warn("painterly.js: " + e.message);
    }
  }, 150);
  function makeStrokes(B, scene) {
    const N = 512, tex = new B.DynamicTexture("painterly-strokes", { width: N, height: N }, scene, true);
    const ctx = tex.getContext();
    ctx.fillStyle = "rgb(128,128,128)";
    ctx.fillRect(0, 0, N, N);
    let s = 424242;
    const rnd = () => {
      s |= 0;
      s = s + 1831565813 | 0;
      let t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    const tones = [[70, 70, 70], [128, 128, 128], [190, 190, 190]];
    const stroke = (x, y, len, wid, ang, tone, a) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.fillStyle = `rgba(${tone[0]},${tone[1]},${tone[2]},${a})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, len, wid, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(${tone[0] - 14},${tone[1] - 14},${tone[2] - 14},${a * 0.5})`;
      ctx.lineWidth = 1.2;
      for (let k = -1; k <= 1; k += 2) {
        ctx.beginPath();
        ctx.moveTo(-len * 0.8, k * wid * 0.45);
        ctx.lineTo(len * 0.8, k * wid * 0.45 + (rnd() - 0.5) * 2);
        ctx.stroke();
      }
      ctx.restore();
    };
    for (let i = 0; i < 1100; i++) {
      const x = rnd() * N, y = rnd() * N, len = 10 + rnd() * 26, wid = 4 + rnd() * 7, ang = (rnd() - 0.5) * 1.1 + (rnd() < 0.25 ? 1.2 : 0.1), tone = tones[rnd() * 3 | 0], a = 0.35 + rnd() * 0.45;
      for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) {
        if (x + dx < -40 || x + dx > N + 40 || y + dy < -40 || y + dy > N + 40) continue;
        stroke(x + dx, y + dy, len, wid, ang, tone, a);
      }
    }
    tex.update(true);
    tex.wrapU = tex.wrapV = B.Texture.WRAP_ADDRESSMODE;
    tex.anisotropicFilteringLevel = 4;
    return tex;
  }
  function init(B, G, scene) {
    const tex = makeStrokes(B, scene);
    const sun = scene.getLightByName("late-morning-sun");
    const Plug = class extends B.MaterialPluginBase {
      constructor(mat) {
        super(mat, "Painterly", 230, { PAINTERLY: false });
        this._enable(true);
      }
      prepareDefines(defines) {
        defines.PAINTERLY = true;
      }
      getClassName() {
        return "PainterlyPlugin";
      }
      getSamplers(samplers) {
        samplers.push("ptTex");
      }
      getUniforms() {
        return { ubo: [{ name: "ptSun", size: 3, type: "vec3" }, { name: "ptP", size: 4, type: "vec4" }, { name: "ptP2", size: 2, type: "vec2" }], fragment: "uniform vec3 ptSun; uniform vec4 ptP; uniform vec2 ptP2;" };
      }
      bindForSubMesh(ub) {
        const d = sun ? sun.direction : { x: 0.4, y: -1, z: -0.3 };
        const l = Math.hypot(d.x, d.y, d.z) || 1;
        ub.updateFloat3("ptSun", d.x / l, d.y / l, d.z / l);
        ub.updateFloat4("ptP", P.scale, P.mod, P.rim, P.cold);
        ub.updateFloat2("ptP2", P.soft, P.fresh);
        ub.setTexture("ptTex", tex);
      }
      getCustomCode(shader) {
        if (shader !== "fragment") return null;
        return {
          CUSTOM_FRAGMENT_DEFINITIONS: "uniform sampler2D ptTex;",
          CUSTOM_FRAGMENT_BEFORE_FOG: `
            vec3 ptN = normalize(normalW);
            float ptWall = 1.0 - smoothstep(0.45, 0.75, abs(ptN.y));          // 1 \u2014 \u0441\u0442\u0435\u043D\u0430/\u043A\u0440\u043E\u043C\u043A\u0430, 0 \u2014 \u0437\u0435\u043C\u043B\u044F
            vec2 ptUV = abs(ptN.y) > 0.55 ? vPositionW.xz * vec2(1.0, 1.3) : vec2(vPositionW.x * abs(ptN.z) + vPositionW.z * abs(ptN.x), vPositionW.y * 1.15);
            float ptDist = length(vEyePosition.xyz - vPositionW);
            float ptFar = smoothstep(8.0, 20.0, ptDist);                     // \u0432\u0434\u0430\u043B\u0438 \u2014 \u043A\u0440\u0443\u043F\u043D\u0430\u044F \u043E\u043A\u0442\u0430\u0432\u0430 \u043C\u0430\u0437\u043A\u043E\u0432 (\u043D\u0430 \u044D\u043A\u0440\u0430\u043D\u0435 \u0442\u043E\u0433\u043E \u0436\u0435 \u0440\u0430\u0437\u043C\u0435\u0440\u0430, \u0447\u0442\u043E \u0432\u0431\u043B\u0438\u0437\u0438)
            float ptT = mix(texture2D(ptTex, ptUV * ptP.x).r, texture2D(ptTex, ptUV * ptP.x * 0.38 + vec2(0.37, 0.61)).r, ptFar);
            float ptFade = 1.0 - 0.30 * smoothstep(14.0, 34.0, ptDist);      // \u0443 \u0433\u0440\u0435\u0431\u043D\u044F \u0447\u0443\u0442\u044C \u0441\u043B\u0430\u0431\u0435\u0435 (\u0442\u0430\u043C \u0438\u0445 \u0435\u0449\u0451 \u0438 \u0441\u044A\u0435\u0434\u0430\u0435\u0442 \u0434\u044B\u043C\u043A\u0430)
            float ptL = dot(diffuseBase, vec3(0.30, 0.59, 0.11));
            float ptQ = 0.86 + 0.14 * smoothstep(0.64, 0.80, ptL) + 0.14 * smoothstep(1.00, 1.16, ptL);
            color.rgb *= clamp((mix(ptL, ptQ, ptP2.x) + 0.05) / (ptL + 0.05), 1.0, 1.10);
            float ptSh = 1.0 - smoothstep(0.62, 0.95, ptL);
            color.rgb = mix(color.rgb, color.rgb * vec3(0.96, 1.0, 1.07), ptSh * ptP.w * (1.0 - 0.5 * ptWall));
            float ptGr = clamp((color.g - max(color.r, color.b)) * 4.0, 0.0, 1.0) * (1.0 - ptWall);
            color.rgb *= mix(vec3(1.0), vec3(0.95, 1.03, 0.97), ptGr * ptP2.y);
            float ptM = (ptT - 0.5) * ptP.y * ptFade * (1.0 - 0.45 * ptWall);
            color.rgb *= 1.0 + ptM;
            color.rgb *= ptM < 0.0 ? mix(vec3(1.0), vec3(0.90, 1.0, 1.04), clamp(-ptM * 5.0, 0.0, 1.0)) : mix(vec3(1.0), vec3(1.03, 1.02, 0.96), clamp(ptM * 5.0, 0.0, 1.0));
            float ptNV = clamp(dot(ptN, normalize(viewDirectionW)), 0.0, 1.0);
            float ptRim = pow(1.0 - ptNV, 2.4) * clamp(dot(ptN, -ptSun) * 0.7 + 0.3, 0.0, 1.0) * ptWall;
            color.rgb += ptRim * ptP.z * vec3(1.0, 0.86, 0.62);
            if (ptP.w < 0.0) color.rgb = vec3(ptL * 0.4);`
        };
      }
    };
    const done = [];
    let shared = null;
    const list = window.PAINTERLY_TARGETS ? window.PAINTERLY_TARGETS.map((n) => scene.getMeshByName(n)).filter(Boolean) : scene.meshes.filter((m) => TARGET_RE.test(m.name) && !m.isAnInstance);
    const plugged = /* @__PURE__ */ new Set();
    for (const m of list) {
      const name = m.name;
      if (!m.material) continue;
      let mat = m.material;
      if (mat.isFrozen) mat.unfreeze();
      if (mat.name === "alps-vc") {
        mat = shared || (shared = mat.clone("alps-vc-pt"));
        m.material = mat;
        if (shared._ptDone) {
          done.push(name);
          continue;
        }
        shared._ptDone = true;
      }
      if (!plugged.has(mat)) {
        new Plug(mat);
        plugged.add(mat);
      }
      done.push(name);
    }
    window.Painterly = { tex, P, targets: done, scene };
    console.info("painterly: \u0432\u043A\u043B\u044E\u0447\u0435\u043D\u043E \u043D\u0430 " + done.length + " \u043C\u0435\u0448\u0430\u0445, \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B\u043E\u0432 " + plugged.size);
  }
})();
