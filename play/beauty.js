"use strict";
window.MPBeauty = function(ctx) {
  const { B, scene, api, gfx } = ctx;
  const q = (/[?&]lb=([^&]*)/.exec(location.search) || [])[1];
  const ALL = !(q === "0" || q === "none"), off = new Set((q || "").split(",").filter((s) => s[0] === "-").map((s) => s.slice(1)));
  const on = (k) => ALL && !off.has(k);
  const LB = window.MPBeautyState = { on: {}, low: false, stats: {} };
  for (const k of ["clouds", "gold", "decals", "rays", "branch", "sun", "grass", "grade", "haze", "ridge", "letter"]) LB.on[k] = on(k);
  LB.on.rays = ALL && (q || "").split(",").includes("rays");
  if (!ALL) return LB;
  const lowHooks = [], afterApply = [];
  {
    const ap = gfx.apply;
    gfx.apply = (P) => {
      ap(P);
      for (const f of afterApply) f(!P.fx);
      const low = !P.fx;
      if (low !== LB.low) {
        LB.low = low;
        for (const f of lowHooks) f(low);
      }
    };
  }
  if (LB.on.clouds) {
    const N = 256, hash = (x, y, s) => {
      let h = Math.imul(x * 374761393 + y * 668265263 + s * 2246822519, 1274126177);
      h = Math.imul(h ^ h >>> 13, 1274126177);
      return ((h ^ h >>> 16) >>> 0) / 4294967296;
    };
    const sm = (t) => t * t * (3 - 2 * t);
    const vn = (u, v, p, s) => {
      const x = u * p, y = v * p, x0 = Math.floor(x), y0 = Math.floor(y), fx = sm(x - x0), fy = sm(y - y0), w = (a2) => (a2 % p + p) % p;
      const a = hash(w(x0), w(y0), s), b = hash(w(x0 + 1), w(y0), s), c = hash(w(x0), w(y0 + 1), s), d2 = hash(w(x0 + 1), w(y0 + 1), s);
      return a + (b - a) * fx + (c - a) * fy + (a - b - c + d2) * fx * fy;
    };
    const d = new Uint8Array(N * N * 4);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N;
      let f = 0, a = 0.5, t = 0;
      for (let o = 0; o < 4; o++) {
        f += a * vn(u, v, 3 << o, 7 + o * 13);
        t += a;
        a *= 0.5;
      }
      f /= t;
      const c = Math.max(0, Math.min(1, (f - 0.5) / 0.09)), s = c * c * (3 - 2 * c);
      const i = (y * N + x) * 4;
      d[i] = d[i + 1] = d[i + 2] = Math.round(s * 255);
      d[i + 3] = 255;
    }
    const tex = new B.RawTexture(d, N, N, B.Constants.TEXTUREFORMAT_RGBA, scene, true, false, B.Texture.TRILINEAR_SAMPLINGMODE);
    tex.name = "lb-cloud-shadow";
    tex.wrapU = tex.wrapV = B.Texture.WRAP_ADDRESSMODE;
    const C = { ox: 0.13, oy: 0.41, sc: 1 / 56, k: 1, tint: [0.67, 0.75, 0.93], lit: [1.12, 1.09, 0.98], far: [0.5, 0.6, 0.86], near: 0.4, vx: 1.5, vz: 0.25, lowOn: true };
    LB.clouds = C;
    let active = true;
    const NO = /^(hero|actor|kit-(halo|glow|confetti|dust|debris-shadow|pop-shadow)|soft-shadows|shadow-|cow-shadow|sheep-shadow|life-|ground-mark|brake-stripe|PLACEHOLDER|ball-contact|lb-ray)/;
    class CloudPlug extends B.MaterialPluginBase {
      constructor(m) {
        super(m, "LBCloud", 240, { LBCLOUD: false });
        this._enable(true);
      }
      prepareDefines(df) {
        df.LBCLOUD = active;
      }
      getClassName() {
        return "LBCloudPlugin";
      }
      getSamplers(s) {
        s.push("lbCloud");
      }
      getActiveTextures(a) {
        a.push(tex);
      }
      hasTexture(t) {
        return t === tex;
      }
      getUniforms() {
        return { ubo: [{ name: "lbCl", size: 4, type: "vec4" }, { name: "lbClT", size: 4, type: "vec4" }, { name: "lbClL", size: 4, type: "vec4" }, { name: "lbClF", size: 4, type: "vec4" }], fragment: "uniform vec4 lbCl; uniform vec4 lbClT; uniform vec4 lbClL; uniform vec4 lbClF;" };
      }
      bindForSubMesh(ub) {
        ub.updateFloat4("lbCl", C.ox, C.oy, C.sc, C.k);
        ub.updateFloat4("lbClT", C.tint[0], C.tint[1], C.tint[2], C.near);
        ub.updateFloat4("lbClL", C.lit[0], C.lit[1], C.lit[2], 0);
        ub.updateFloat4("lbClF", C.far[0], C.far[1], C.far[2], 0);
        ub.setTexture("lbCloud", tex);
      }
      getCustomCode(sh) {
        if (sh !== "fragment") return null;
        return { CUSTOM_FRAGMENT_DEFINITIONS: "uniform sampler2D lbCloud;", CUSTOM_FRAGMENT_BEFORE_FOG: `
          #ifdef LBCLOUD
          { vec2 lbU = vec2(vPositionW.x + 0.40 * vPositionW.y, vPositionW.z - 0.32 * vPositionW.y) * lbCl.z + lbCl.xy;
            float lbM = texture2D(lbCloud, lbU).r * lbCl.w, lbZ = smoothstep(-6.0, -0.5, vPositionW.z) * (1.0 - smoothstep(24.0, 40.0, vPositionW.z));
            float lbD = mix(lbClT.w, 1.0, smoothstep(-1.0, 11.0, vPositionW.z));
            vec3 lbT = mix(lbClT.rgb, lbClF.rgb, smoothstep(5.0, 16.0, vPositionW.z));   // \u0434\u0430\u043B\u044C\u0448\u0435 \u0442\u0435\u043D\u044C \u0433\u043B\u0443\u0431\u0436\u0435: \u043F\u043E\u043B\u043E\u0441\u0430 \xAB\u0442\u0440\u0430\u0441\u0441\u0430\xBB \u0438 \u043D\u0438\u0437 \u043A\u0430\u0434\u0440\u0430 \u0434\u0435\u0440\u0436\u0430\u0442 \u0442\u043E\u043D, \u0430 \u0434\u043E\u043C\u0430/\u0434\u0435\u0440\u0435\u0432\u044C\u044F/\u043B\u0443\u0433 \u0432\u0434\u0430\u043B\u0438 \u043F\u043E\u043B\u0443\u0447\u0430\u044E\u0442 \u044F\u0432\u043D\u044B\u0435 \u043F\u044F\u0442\u043D\u0430
            color.rgb *= mix(vec3(1.0), mix(lbClL.rgb, mix(vec3(1.0), lbT, lbD), lbM), lbZ); }
          #endif` };
      }
    }
    const done = /* @__PURE__ */ new Set();
    const add = (m) => {
      if (!m || done.has(m) || m.getClassName() !== "StandardMaterial" || NO.test(m.name)) return;
      done.add(m);
      const fr = m.isFrozen;
      if (fr) m.unfreeze();
      new CloudPlug(m);
      if (fr) m.freeze();
    };
    for (const m of scene.materials) add(m);
    scene.onNewMaterialAddedObservable.add((m) => {
      try {
        add(m);
      } catch (e) {
        console.warn("beauty clouds:", e.message);
      }
    });
    LB.stats.cloudMats = () => done.size;
    lowHooks.push((low) => {
      const want = !low || C.lowOn;
      if (want !== active) {
        active = want;
        for (const m of done) {
          const fr = m.isFrozen;
          if (fr) m.unfreeze();
          m.markAsDirty(B.Material.MiscDirtyFlag);
          if (fr) m.freeze();
        }
      }
    });
    scene.onBeforeRenderObservable.add(() => {
      const t = performance.now() / 1e3;
      C.ox = 0.13 - t * C.vx * C.sc % 1;
      C.oy = 0.41 - t * C.vz * C.sc % 1;
    });
  }
  if (LB.on.gold) {
    const { sun, ambient, fill } = ctx.lights;
    const G0 = LB.gold = { sun: [1, 0.77, 0.47], sky: [0.7, 0.8, 0.95], fill: [0.64, 0.76, 0.95], kSun: 1.14, kAmb: 1.13 };
    sun.diffuse.set(...G0.sun);
    ambient.diffuse.set(...G0.sky);
    fill.diffuse.set(...G0.fill);
    const sI = sun.intensity;
    sun.intensity = sI * G0.kSun;
    {
      const st = document.createElement("style");
      st.id = "lb-haze";
      st.textContent = ".panorama::after{background:linear-gradient(to bottom,rgba(238,214,176,.05) 0%,rgba(238,214,176,.26) 22%,rgba(238,214,176,.58) 40%,rgba(238,214,176,.80) 60%,rgba(238,214,176,.92) 100%)!important}";
      document.head.appendChild(st);
    }
    afterApply.push(() => {
      ambient.intensity *= G0.kAmb;
    });
    ambient.intensity *= G0.kAmb;
  }
  if (LB.on.decals) {
    const gh = ctx.groundHeight, width = (x) => 0.73 + 0.15 * Math.sin(x * 1.28) + 0.08 * Math.cos(x * 0.82);
    const UV = { puddle: [293e-5, 0.04297, 0.24316, 0.41016], puddle2: [0.25293, 0.06641, 0.24316, 0.36328], pebbles: [0.50293, 0.02734, 0.24414, 0.44531], leaves: [0.77539, 0.01172, 0.19824, 0.47656], twigs: [0.02832, 0.51172, 0.19238, 0.47656], stones: [0.26562, 0.51172, 0.21875, 0.47656] };
    let seed = 90817;
    const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const busy = [[60 - 0.6, 72 + 0.6], [140 - 0.6, 152 + 0.6], [22, 50], [112, 138], [51, 53.2], [112, 114.2], [162.5, 168]];
    for (const m of scene.meshes) if (/^(spike-|crate-|chalet-kit-wall|kit-slat|chalet-kit-thistle-\d|kit-thistle-[bf])/.test(m.name) && m.getTotalVertices() > 0) {
      const bb = m.getBoundingInfo().boundingBox;
      if (bb.minimumWorld.y < -40) continue;
      busy.push([bb.minimumWorld.x - 0.7, bb.maximumWorld.x + 0.7]);
    }
    {
      const bs = scene.getMeshByName("brake-stripe"), p = bs && bs.getVerticesData(B.VertexBuffer.PositionKind);
      if (p) {
        const xs = [];
        for (let i = 0; i < p.length; i += 3) xs.push(p[i]);
        xs.sort((a2, b) => a2 - b);
        let a = xs[0];
        for (let i = 1; i <= xs.length; i++) if (i === xs.length || xs[i] - xs[i - 1] > 1) {
          busy.push([a - 0.6, xs[i - 1] + 0.6]);
          a = xs[i];
        }
      }
    }
    const items = [], taken = [];
    const free = (x0, x1) => busy.every(([a, b]) => x1 < a || x0 > b) && taken.every(([a, b]) => x1 < a - 0.3 || x0 > b + 0.3);
    const put = (it) => {
      items.push(it);
      taken.push([it[1] - 1 * it[3], it[1] + 1 * it[3]]);
    };
    {
      let last = -99, np = 0;
      for (let x = 2.5; x < 162 && np < (/[?&]puddles=1/.test(location.search) ? 6 : 0); x += 0.25) {
        if (Math.abs(gh(x + 0.8) - gh(x - 0.8)) > 0.26 || x - last < 9 || !free(x - 1, x + 1)) continue;
        const sd = R() < 0.5 ? -1 : 1;
        put(["puddle", x, sd * (0.42 + 0.08 * R()), 1 + 0.15 * R(), (R() - 0.5) * 0.25]);
        np++;
        if (R() < 0.7 && free(x + 1, x + 2.1)) put(["puddle2", x + 1.5 + 0.2 * R(), -sd * 0.42, 0.55 + 0.1 * R(), (R() - 0.5) * 0.4]);
        last = x;
      }
    }
    LB.stats.puddles = items.map((i) => +i[1].toFixed(1));
    LB.stats.busy = busy;
    const place = (kind, x, z, s, tries = 8) => {
      for (let k = 0; k < tries; k++, x += 0.7) if (free(x - 1 * s, x + 1 * s)) {
        put([kind, x, z, s, (R() - 0.5) * 0.5]);
        return;
      }
    };
    {
      const K = ["pebbles", "stones", "twigs", "pebbles", "stones", "pebbles"];
      let n = 0;
      for (let x = 6; x < 160; x += 5 + 2 * R()) {
        const k = K[n % K.length], sg = n % 2 ? 1 : -1;
        n++;
        place(k, x, sg * (0.28 + 0.2 * R()) * (k === "twigs" ? 1.2 : 1), 0.75 + 0.2 * R(), 6);
      }
    }
    for (const x of [155.4, 158.6, 161.2]) place("leaves", x, (R() < 0.5 ? -1 : 1) * (0.25 + 0.2 * R()), 0.95 + 0.2 * R());
    for (const P of window.alpsPaths || []) {
      const x = P[P.length - 1][0];
      if (x > 2 && x < 150) place("stones", x - 0.1, width(x) - 0.42, 0.85 + 0.1 * R(), 2);
    }
    const pos = [], uv = [], idx = [], NU = 6, NV = 3, L0 = 1.95, DK = 1.35;
    for (const [kind, x, z, s, rot] of items) {
      const [u0, v0, uw, vh] = UV[kind], asp = uw * 1024 / (vh * 256), L = L0 * s, D = L / asp * DK, c = Math.cos(rot), sn = Math.sin(rot), flip = R() < 0.5, base = pos.length / 3;
      for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
        const a = (i / NU - 0.5) * L, b = (j / NV - 0.5) * D, px = x + a * c - b * sn, pz = z + a * sn + b * c, w = width(px), au = Math.min(1, Math.abs(pz) / w);
        pos.push(px, gh(px) + 0.014 - 0.03 * au ** 4 + 7e-3, pz);
        uv.push(u0 + uw * (flip ? 1 - i / NU : i / NU), 1 - (v0 + vh * (1 - j / NV)));
      }
      for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
        const A = base + j * (NU + 1) + i, Bq = A + 1, Cq = A + NU + 1, Dq = Cq + 1;
        idx.push(A, Cq, Bq, Bq, Cq, Dq);
      }
    }
    if (items.length) {
      const nor = [];
      B.VertexData.ComputeNormals(pos, idx, nor);
      if (nor[1] < 0) {
        for (let i = 0; i < idx.length; i += 3) {
          const t = idx[i + 1];
          idx[i + 1] = idx[i + 2];
          idx[i + 2] = t;
        }
        nor.length = 0;
        B.VertexData.ComputeNormals(pos, idx, nor);
      }
      const m = new B.Mesh("lb-decals", scene), vd = new B.VertexData();
      vd.positions = pos;
      vd.indices = idx;
      vd.normals = nor;
      vd.uvs = uv;
      vd.applyToMesh(m);
      const mt = new B.StandardMaterial("lb-decals", scene), tx = new B.Texture("assets/lb/lb_decals.webp?v=lb1208a", scene, false, true, B.Texture.TRILINEAR_SAMPLINGMODE);
      tx.hasAlpha = true;
      tx.wrapU = tx.wrapV = B.Texture.CLAMP_ADDRESSMODE;
      tx.anisotropicFilteringLevel = 4;
      mt.diffuseTexture = tx;
      mt.useAlphaFromDiffuseTexture = true;
      mt.specularColor = new B.Color3(0.06, 0.06, 0.06);
      mt.diffuseColor = new B.Color3(0.86, 0.8, 0.7);
      mt.backFaceCulling = true;
      mt.disableDepthWrite = true;
      mt.zOffset = -2;
      m.material = mt;
      m.isPickable = false;
      m.receiveShadows = true;
      m.freezeWorldMatrix();
      LB.stats.decals = items.map(([k, x, z]) => k + "@" + x.toFixed(1) + "," + z.toFixed(2));
    }
  }
  if (LB.on.rays && window.alpsPines) {
    const T = window.alpsPines.trees.filter((t) => t.length >= 5 && t[1] > 3.5 && t[1] < 9.5 && t[0] > 4 && t[0] < 160), hill = window.alpsPines.hillAt;
    T.sort((a, b) => a[0] - b[0]);
    const groups = [];
    let last = -99;
    for (let i = 0; i < T.length; i++) {
      const n = T.filter((t) => Math.abs(t[0] - T[i][0]) < 3.5).length;
      if (n >= 3 && T[i][0] - last > 13) {
        const g = T.filter((t) => Math.abs(t[0] - T[i][0]) < 3.5);
        groups.push([g.reduce((a, t) => a + t[0], 0) / g.length, g.reduce((a, t) => a + t[1], 0) / g.length]);
        last = T[i][0];
      }
    }
    const RAY_K = 0.5, N = 32, H = 256, d = new Uint8Array(N * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < N; x++) {
      const v = y / (H - 1), u = x / (N - 1), au = Math.abs(u - 0.5) * 2;
      const across = (1 - Math.min(1, Math.max(0, (au - 0.3) / 0.65)) ** 2 * (3 - 2 * Math.min(1, Math.max(0, (au - 0.3) / 0.65)))) * (0.85 + 0.15 * Math.cos(u * 18.8)), along = Math.min(1, v / 0.18) * Math.pow(1 - v, 1.4);
      const i = (y * N + x) * 4;
      d[i] = d[i + 1] = d[i + 2] = 255;
      d[i + 3] = Math.round(255 * Math.max(0, Math.min(1, across * along)));
    }
    const tex = new B.RawTexture(d, N, H, B.Constants.TEXTUREFORMAT_RGBA, scene, true, false, B.Texture.TRILINEAR_SAMPLINGMODE);
    tex.name = "lb-ray";
    tex.hasAlpha = true;
    tex.wrapU = tex.wrapV = B.Texture.CLAMP_ADDRESSMODE;
    const S = ctx.updateArt.SUN, Ld = new B.Vector3(S.dx, -1, S.dz).normalize(), Wd = new B.Vector3(Ld.y, -Ld.x, 0).normalize();
    let sd = 4711;
    const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;
    const pos = [], uv = [], idx = [];
    for (const [gx, gz] of groups.slice(0, 10)) for (let k = 0; k < 4; k++) {
      const len = 3.4 + 1.1 * R(), w = 0.45 + 0.5 * R(), z = gz - 0.6 + 1.2 * R(), x = gx - 3 + 1.7 * k + 0.6 * R(), y0 = hill(x) + 0.05;
      const top = new B.Vector3(x, y0, z).subtract(Ld.scale(len)), base = pos.length / 3;
      for (const [a, b] of [[-0.5, 0], [0.5, 0], [-0.5, 1], [0.5, 1]]) {
        const p = top.add(Wd.scale(a * w * (1 + 0.6 * b))).add(Ld.scale(b * len));
        pos.push(p.x, p.y, p.z);
        uv.push(a + 0.5, 1 - b);
      }
      idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
    }
    if (pos.length) {
      const m = new B.Mesh("lb-rays", scene), vd = new B.VertexData();
      vd.positions = pos;
      vd.uvs = uv;
      vd.indices = idx;
      const nor = [];
      B.VertexData.ComputeNormals(pos, idx, nor);
      vd.normals = nor;
      vd.applyToMesh(m);
      const mt = new B.StandardMaterial("lb-ray", scene);
      mt.disableLighting = true;
      mt.diffuseColor = B.Color3.Black();
      mt.specularColor = B.Color3.Black();
      mt.emissiveColor = new B.Color3(1, 0.78, 0.44).scale(RAY_K);
      mt.opacityTexture = tex;
      mt.alphaMode = B.Engine.ALPHA_ADD;
      mt.disableDepthWrite = true;
      mt.backFaceCulling = false;
      mt.fogEnabled = false;
      m.material = mt;
      m.isPickable = false;
      m.freezeWorldMatrix();
      lowHooks.push((low) => m.setEnabled(!low));
      LB.stats.rays = groups.slice(0, 10).map((g) => +g[0].toFixed(1));
    }
  }
  if (LB.on.branch) {
    const cam = ctx.camera, gh = ctx.groundHeight;
    const BR = [
      { x: 66, side: -1, s: 1.15, gap: 1.15, k: "beech", r: 0 },
      { x: 99, side: 1, s: 1.5, gap: 0.15, k: "spruce", r: 0.1 },
      { x: 133, side: -1, s: 1.3, gap: 0.55, k: "maple", r: -0.05 },
      { x: 145, side: 1, s: 0.95, gap: 0.95, k: "birch", r: 0.03 },
      { x: 155, side: -1, s: 1.35, gap: 0.35, k: "spruce", r: -0.1 }
    ];
    const BSZ = { beech: [640, 476], spruce: [640, 362], maple: [640, 509], birch: [434, 640] }, BV = "lb1213b";
    const mats = {};
    const matOf = (k) => {
      if (mats[k]) return mats[k];
      const tx = new B.Texture(k === "beech" ? "assets/lb/lb_branch.webp?v=lb1208b" : "assets/lb/lb_branch_" + k + ".webp?v=" + BV, scene, false, true, B.Texture.TRILINEAR_SAMPLINGMODE);
      tx.hasAlpha = true;
      tx.wrapU = tx.wrapV = B.Texture.CLAMP_ADDRESSMODE;
      const mt = new B.StandardMaterial("lb-branch-" + k, scene);
      mt.diffuseTexture = tx;
      mt.useAlphaFromDiffuseTexture = true;
      mt.disableLighting = true;
      mt.diffuseColor = B.Color3.Black();
      mt.emissiveColor = new B.Color3(0.9, 0.94, 0.84);
      mt.specularColor = B.Color3.Black();
      mt.backFaceCulling = false;
      mt.disableDepthWrite = true;
      mt.fogEnabled = false;
      return mats[k] = mt;
    };
    const W0 = 1.2, br = [];
    BR.forEach((c, i) => {
      const sz = BSZ[c.k], W = W0 * c.s, Hh = W * sz[1] / sz[0], H0 = W * 476 / 640, X = c.x, mt = matOf(c.k);
      const m = B.MeshBuilder.CreatePlane("lb-branch-" + i, { width: W, height: Hh }, scene), gy = gh(X - 2.1);
      m.material = mt;
      m.isPickable = false;
      m.renderingGroupId = 0;
      m.alphaIndex = 1e3;
      m.setPivotPoint(new B.Vector3(-W / 2, Hh / 2, 0));
      m.position.set(X - c.side * (c.gap + W / 2) + (c.side < 0 ? W : 0), gy + 2.45 + 0.42 + 0.12 * (i % 2) + (H0 - Hh) / 2, -9 + 3.5);
      m.scaling.x = c.side > 0 ? 1 : -1;
      br.push({ m, ph: i * 2.1, r: c.r || 0 });
    });
    const fadeZ = (dz) => Math.max(0, Math.min(1, (dz - 2.2) / 0.3, (3.7 - dz) / 0.4));
    scene.onBeforeRenderObservable.add(() => {
      const t = performance.now() / 1e3, cx = cam.position.x;
      for (const b of br) {
        const v = !LB.hideBranch && Math.abs(b.m.position.x - cx) < 5 + W0 ? fadeZ(b.m.position.z - cam.position.z) : 0;
        const near = v > 0.01;
        if (b.m.isEnabled() !== near) b.m.setEnabled(near);
        if (!near) continue;
        b.m.visibility = v;
        const wv = window.Wind ? window.Wind.at(b.m.position.x, t) : 0.3;
        b.m.rotation.z = (b.m.scaling.x < 0 ? -1 : 1) * (b.r + 0.025 * Math.sin(t * 1.1 + b.ph) + 0.05 * wv * Math.sin(t * 2.3 + b.ph));
      }
    });
    LB.stats.branches = BR.map((c) => c.x);
  }
  if (LB.on.letter) {
    const old = scene.getMeshByName("chalet-kit-zusage-letter");
    if (old) {
      const TW = 512, TH = 340, mkTex = (name, draw) => {
        const t = new B.DynamicTexture(name, { width: TW, height: TH }, scene, true);
        const c = t.getContext();
        draw(c);
        t.update(true);
        t.hasAlpha = false;
        t.anisotropicFilteringLevel = 4;
        return t;
      };
      let sd = 5150;
      const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;
      const paper = (c) => {
        c.fillStyle = "#f3ead6";
        c.fillRect(0, 0, TW, TH);
        for (let i = 0; i < 900; i++) {
          c.fillStyle = `rgba(${R() < 0.5 ? "120,100,70" : "255,250,235"},${0.03 + 0.04 * R()})`;
          c.fillRect(R() * TW, R() * TH, 1 + 6 * R(), 1);
        }
        const g = c.createRadialGradient(TW / 2, TH / 2, TH * 0.3, TW / 2, TH / 2, TW * 0.62);
        g.addColorStop(0, "rgba(0,0,0,0)");
        g.addColorStop(1, "rgba(110,80,40,0.22)");
        c.fillStyle = g;
        c.fillRect(0, 0, TW, TH);
      };
      const front = mkTex("lb-letter-front", (c) => {
        paper(c);
        const sx = TW - 118, sy = 22, sw = 88, sh = 104;
        c.fillStyle = "#fffdf6";
        c.fillRect(sx - 6, sy - 6, sw + 12, sh + 12);
        c.fillStyle = "#f3ead6";
        for (let k = 0; k <= 10; k++) for (const [x, y] of [[sx - 6 + k * (sw + 12) / 10, sy - 6], [sx - 6 + k * (sw + 12) / 10, sy + sh + 6], [sx - 6, sy - 6 + k * (sh + 12) / 10], [sx + sw + 6, sy - 6 + k * (sh + 12) / 10]]) {
          c.beginPath();
          c.arc(x, y, 3.2, 0, 6.3);
          c.fill();
        }
        const gs = c.createLinearGradient(0, sy, 0, sy + sh);
        gs.addColorStop(0, "#7fb4d8");
        gs.addColorStop(1, "#d7ecf2");
        c.fillStyle = gs;
        c.fillRect(sx, sy, sw, sh);
        c.fillStyle = "#5e7f97";
        c.beginPath();
        c.moveTo(sx, sy + 78);
        c.lineTo(sx + 26, sy + 40);
        c.lineTo(sx + 44, sy + 62);
        c.lineTo(sx + 62, sy + 30);
        c.lineTo(sx + sw, sy + 70);
        c.lineTo(sx + sw, sy + sh);
        c.lineTo(sx, sy + sh);
        c.fill();
        c.fillStyle = "#fff";
        c.beginPath();
        c.moveTo(sx + 56, sy + 38);
        c.lineTo(sx + 62, sy + 30);
        c.lineTo(sx + 69, sy + 40);
        c.fill();
        c.fillStyle = "#4d8a3c";
        c.fillRect(sx, sy + 86, sw, sh - 86);
        c.fillStyle = "#1d2b3a";
        c.font = "bold 17px Georgia, serif";
        c.fillText("95", sx + 6, sy + 20);
        c.font = "9px Arial";
        c.fillText("DEUTSCHLAND", sx + 8, sy + sh - 6);
        c.strokeStyle = "rgba(40,40,55,0.62)";
        c.lineWidth = 2.2;
        c.beginPath();
        c.arc(sx - 4, sy + 58, 34, 0, 6.3);
        c.stroke();
        c.beginPath();
        c.arc(sx - 4, sy + 58, 25, 0, 6.3);
        c.stroke();
        c.fillStyle = "rgba(40,40,55,0.62)";
        c.font = "bold 10px Arial";
        c.fillText("13.12.", sx - 22, sy + 62);
        for (let k = 0; k < 4; k++) {
          c.beginPath();
          for (let x = 0; x <= 150; x += 4) c.lineTo(sx - 160 + x, sy + 40 + k * 11 + 3.5 * Math.sin(x * 0.11));
          c.stroke();
        }
        c.fillStyle = "#1f2f5c";
        c.font = "italic 30px 'Snell Roundhand','Bradley Hand','Segoe Script',cursive";
        c.save();
        c.translate(150, 196);
        c.rotate(-0.025);
        c.fillText("An die Praktikantin /", 0, 0);
        c.fillText("den Praktikanten", 0, 36);
        c.font = "italic 26px 'Snell Roundhand','Bradley Hand','Segoe Script',cursive";
        c.fillText("Am Ziel 1 \xB7 69117 Heidelberg", 0, 74);
        c.restore();
        c.fillStyle = "rgba(70,60,50,0.55)";
        c.font = "11px Arial";
        c.fillText("Abs.: Personalabteilung \xB7 Talstra\xDFe 5", 22, 34);
        c.save();
        c.translate(120, 120);
        c.rotate(-0.16);
        c.strokeStyle = "rgba(196,34,30,0.82)";
        c.fillStyle = "rgba(196,34,30,0.82)";
        c.lineWidth = 4;
        c.strokeRect(-92, -26, 184, 50);
        c.font = "bold 38px 'Arial Black', Arial, sans-serif";
        c.fillText("ZUSAGE", -80, 13);
        c.globalCompositeOperation = "destination-out";
        for (let i = 0; i < 260; i++) {
          c.fillStyle = `rgba(0,0,0,${0.25 + 0.5 * R()})`;
          c.fillRect(-96 + 192 * R(), -30 + 58 * R(), 1 + 3 * R(), 1 + 2 * R());
        }
        c.restore();
      });
      const back = mkTex("lb-letter-back", (c) => {
        paper(c);
        c.strokeStyle = "rgba(120,95,60,0.45)";
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(TW / 2, TH * 0.62);
        c.lineTo(TW, 0);
        c.stroke();
        c.beginPath();
        c.moveTo(0, TH);
        c.lineTo(TW * 0.42, TH * 0.5);
        c.moveTo(TW, TH);
        c.lineTo(TW * 0.58, TH * 0.5);
        c.stroke();
        const g = c.createLinearGradient(0, 0, 0, TH * 0.62);
        g.addColorStop(0, "rgba(255,255,255,0)");
        g.addColorStop(1, "rgba(90,70,40,0.12)");
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(TW / 2, TH * 0.62);
        c.lineTo(TW, 0);
        c.fill();
        c.fillStyle = "#a3201b";
        c.beginPath();
        for (let k = 0; k < 14; k++) {
          const a = k / 14 * 6.283, r = 30 + 5 * R();
          c.lineTo(TW / 2 + r * Math.cos(a), TH * 0.6 + r * Math.sin(a));
        }
        c.fill();
        c.fillStyle = "#c8352c";
        c.beginPath();
        c.arc(TW / 2, TH * 0.6, 21, 0, 6.3);
        c.fill();
        c.fillStyle = "rgba(255,220,200,0.5)";
        c.beginPath();
        c.arc(TW / 2 - 7, TH * 0.6 - 7, 6, 0, 6.3);
        c.fill();
      });
      const mat = (n, t) => {
        const m = new B.StandardMaterial(n, scene);
        m.diffuseTexture = t;
        m.specularColor = new B.Color3(0.05, 0.05, 0.05);
        m.emissiveColor = new B.Color3(0.24, 0.23, 0.21);
        m.backFaceCulling = true;
        return m;
      };
      const Wl = 0.48, Hl = 0.32, NX = 10, NY = 6, P = [], U = [], I = [], P2 = [], U2 = [];
      for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
        const u = i / NX, v = j / NY, x = (u - 0.5) * Wl, y = (v - 0.5) * Hl;
        const corner = Math.max(0, (u - 0.78) / 0.22) * Math.max(0, (0.25 - v) / 0.25), z = -0.02 * Math.sin(Math.PI * u) - 0.035 * corner * corner;
        P.push(x, y, z);
        U.push(u, v);
        P2.push(x, y, z + 15e-4);
        U2.push(1 - u, v);
      }
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
        const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1;
        I.push(a, b, c, b, d, c);
      }
      const I2 = [];
      for (let k = 0; k < I.length; k += 3) I2.push(I[k], I[k + 2], I[k + 1]);
      const mk = (n, pos, uv, idx, m) => {
        const me = new B.Mesh(n, scene), vd = new B.VertexData(), nor = [];
        B.VertexData.ComputeNormals(pos, idx, nor);
        vd.positions = pos;
        vd.uvs = uv;
        vd.indices = idx;
        vd.normals = nor;
        vd.applyToMesh(me);
        me.material = m;
        me.isPickable = false;
        return me;
      };
      const f = mk("lb-letter-front", P, U, I, mat("lb-letter-front", front)), bk = mk("lb-letter-back", P2, U2, I2, mat("lb-letter-back", back));
      if (f.getVerticesData(B.VertexBuffer.NormalKind)[2] > 0) {
        for (const m of [f, bk]) {
          const ix = m.getIndices();
          for (let k = 0; k < ix.length; k += 3) {
            const t = ix[k + 1];
            ix[k + 1] = ix[k + 2];
            ix[k + 2] = t;
          }
          m.setIndices(ix);
          const n2 = [];
          B.VertexData.ComputeNormals(m.getVerticesData(B.VertexBuffer.PositionKind), ix, n2);
          m.setVerticesData(B.VertexBuffer.NormalKind, n2);
        }
      }
      const root = new B.TransformNode("lb-letter", scene);
      root.position.set(old.position.x + 0.34, old.position.y + 0.86, old.position.z + 0.085);
      root.rotation.z = 0.32;
      f.parent = bk.parent = root;
      old.setEnabled(false);
      for (const m of [f, bk]) {
        m.receiveShadows = true;
        m.freezeWorldMatrix && m.computeWorldMatrix(true);
      }
      LB.stats.letter = [+root.position.x.toFixed(2), +root.position.y.toFixed(2)];
    }
  }
  const { sun: SUNL, ambient: AMB } = ctx.lights;
  if (LB.on.sun && gfx.setSunDir) {
    let ambient_k = function(k) {
      AMB.intensity *= k;
    };
    const SD = LB.sun = { dx: 2.6, dz: -0.85, k: 2.5, amb: 0.8, dark: 0.34 };
    gfx.setSunDir(SD.dx, SD.dz);
    SUNL.intensity *= SD.k;
    afterApply.push(() => {
      ambient_k(SD.amb);
      gfx.shadows.setDarkness(SD.dark);
    });
    ambient_k(SD.amb);
    gfx.shadows.setDarkness(SD.dark);
    const pan = document.querySelector(".panorama");
    if (pan) {
      const gl = document.createElement("div");
      gl.className = "lb-sunglow";
      gl.style.cssText = "position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse 52% 70% at 0% 0%,rgba(255,220,150,.88) 0%,rgba(255,200,125,.42) 36%,rgba(255,190,120,0) 100%)";
      pan.appendChild(gl);
    }
  }
  if ((LB.on.grass || LB.on.sun) && gfx.shadows) {
    const GR = LB.grassP = { dark: [0.8, 0.86, 0.56], tip: [1.7, 1.66, 0.58], tipAdd: [0.07, 0.09, 0], tipK: 3, lit: [1.25, 1.06, 0.74], shade: [0.42, 0.52, 0.84], bias: 35e-4, sat: 1.45 };
    const sg = gfx.shadows;
    let shOn = LB.on.sun && !!gfx.setSunDir, tipOn = LB.on.grass;
    class GrassPlug extends B.MaterialPluginBase {
      constructor(m) {
        super(m, "LBGrass", 245, { LBGRASS_TIP: false, LBGRASS_SH: false });
        this._enable(true);
      }
      prepareDefines(df) {
        df.LBGRASS_TIP = tipOn;
        df.LBGRASS_SH = shOn && gfx.shadowLevel > 0 && !!sg.getShadowMap().depthStencilTexture;
      }
      getClassName() {
        return "LBGrassPlugin";
      }
      getSamplers(sm) {
        sm.push("lbShTex");
      }
      getUniforms() {
        return {
          ubo: [{ name: "lbShM", size: 16, type: "mat4" }, { name: "lbGD", size: 4, type: "vec4" }, { name: "lbGT", size: 4, type: "vec4" }, { name: "lbGA", size: 4, type: "vec4" }, { name: "lbGL", size: 4, type: "vec4" }, { name: "lbGS", size: 4, type: "vec4" }],
          fragment: "uniform mat4 lbShM; uniform vec4 lbGD; uniform vec4 lbGT; uniform vec4 lbGA; uniform vec4 lbGL; uniform vec4 lbGS;"
        };
      }
      bindForSubMesh(ub) {
        ub.updateFloat4("lbGD", GR.dark[0], GR.dark[1], GR.dark[2], GR.tipK);
        ub.updateFloat4("lbGT", GR.tip[0], GR.tip[1], GR.tip[2], GR.sat);
        ub.updateFloat4("lbGA", GR.tipAdd[0], GR.tipAdd[1], GR.tipAdd[2], GR.bias);
        ub.updateFloat4("lbGL", GR.lit[0], GR.lit[1], GR.lit[2], 0);
        ub.updateFloat4("lbGS", GR.shade[0], GR.shade[1], GR.shade[2], 0);
        if (shOn && gfx.shadowLevel > 0) {
          ub.updateMatrix("lbShM", sg.getTransformMatrix());
          const ef = this._material.getEffect(), sm = sg.getShadowMap();
          if (ef && sm && sm.depthStencilTexture) ef.setDepthStencilTexture("lbShTex", sm);
        }
      }
      getCustomCode(sh) {
        if (sh !== "fragment") return null;
        return { CUSTOM_FRAGMENT_DEFINITIONS: "#ifdef LBGRASS_SH\nuniform highp sampler2DShadow lbShTex;\n#endif", CUSTOM_FRAGMENT_BEFORE_FOG: `
          #if defined(LBGRASS_TIP) || defined(LBGRASS_SH)
          { float lbTp = clamp((1.0 - vColor.a) * lbGD.w, 0.0, 1.0);
            float lbLit = 1.0;
            #ifdef LBGRASS_SH
            { vec4 lbP = lbShM * vec4(vPositionW, 1.0); vec3 lbCs = lbP.xyz / lbP.w; vec3 lbUv = vec3(0.5 * lbCs.xy + 0.5, 0.5 * lbCs.z + 0.5 - lbGA.w);
              if (lbUv.x > 0.0 && lbUv.x < 1.0 && lbUv.y > 0.0 && lbUv.y < 1.0 && lbUv.z < 1.0) {
                float e = 1.2 / 1024.0;
                lbLit = (texture(lbShTex, lbUv) + texture(lbShTex, lbUv + vec3(e, e, 0.0)) + texture(lbShTex, lbUv + vec3(-e, e, 0.0)) + texture(lbShTex, lbUv + vec3(e, -e, 0.0)) + texture(lbShTex, lbUv + vec3(-e, -e, 0.0))) * 0.2;
                lbLit = mix(lbLit, 1.0, smoothstep(0.72, 1.0, dot(lbCs.xy, lbCs.xy))); } }
            #endif
            vec3 lbC = color.rgb;
            #ifdef LBGRASS_TIP
            { float lbL = dot(lbC, vec3(0.30, 0.59, 0.11)); lbC = mix(vec3(lbL), lbC, lbGT.w);
              lbC = mix(lbC * lbGD.rgb, lbC * lbGT.rgb + lbGA.rgb * lbTp, lbTp); }
            #endif
            lbC *= mix(lbGS.rgb, lbGL.rgb, lbLit);
            color.rgb = lbC; }
          #endif` };
      }
    }
    const gm = scene.getMaterialByName("verge-paint");
    if (gm) {
      const fr = gm.isFrozen;
      if (fr) gm.unfreeze();
      new GrassPlug(gm);
      if (fr) gm.freeze();
      lowHooks.push(() => {
        const f2 = gm.isFrozen;
        if (f2) gm.unfreeze();
        gm.markAsDirty(B.Material.MiscDirtyFlag);
        if (f2) gm.freeze();
      });
    } else console.warn("beauty grass: \u043D\u0435\u0442 \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B\u0430 verge-paint");
  }
  if (LB.on.grade) {
    const GD = LB.gradeP = { sat: 1.22, warm: [1.07, 1, 0.86], cool: [0.94, 1, 1.08], con: 1.1, mid: 0.42 };
    const NOG = /^(hero|actor|kit-(halo|glow|confetti|dust|debris-shadow|pop-shadow)|soft-shadows|shadow-|cow-shadow|sheep-shadow|cowshade|life-|ground-mark|brake-stripe|PLACEHOLDER|ball-contact|lb-|tuft|verge-paint)/;
    class GradePlug extends B.MaterialPluginBase {
      constructor(m) {
        super(m, "LBGrade", 250, { LBGRADE: false });
        this._enable(true);
      }
      prepareDefines(df) {
        df.LBGRADE = true;
      }
      getClassName() {
        return "LBGradePlugin";
      }
      getUniforms() {
        return { ubo: [{ name: "lbGrA", size: 4, type: "vec4" }, { name: "lbGrW", size: 4, type: "vec4" }, { name: "lbGrC", size: 4, type: "vec4" }], fragment: "uniform vec4 lbGrA; uniform vec4 lbGrW; uniform vec4 lbGrC;" };
      }
      bindForSubMesh(ub) {
        ub.updateFloat4("lbGrA", GD.sat, GD.con, GD.mid, 0);
        ub.updateFloat4("lbGrW", GD.warm[0], GD.warm[1], GD.warm[2], 0);
        ub.updateFloat4("lbGrC", GD.cool[0], GD.cool[1], GD.cool[2], 0);
      }
      getCustomCode(sh) {
        if (sh !== "fragment") return null;
        return { CUSTOM_FRAGMENT_BEFORE_FRAGCOLOR: `
          #ifdef LBGRADE
          { vec3 lbC = color.rgb; float lbL = dot(lbC, vec3(0.30, 0.59, 0.11));
            lbC = mix(vec3(lbL), lbC, lbGrA.x);
            lbC = mix(lbC * lbGrC.rgb, lbC * lbGrW.rgb, smoothstep(0.10, 0.55, lbL));
            lbC = (lbC - lbGrA.z) * lbGrA.y + lbGrA.z;
            color.rgb = max(lbC, vec3(0.0)); }
          #endif` };
      }
    }
    const doneG = /* @__PURE__ */ new Set();
    const addG = (m) => {
      if (!m || doneG.has(m) || m.getClassName() !== "StandardMaterial" || NOG.test(m.name)) return;
      doneG.add(m);
      const fr = m.isFrozen;
      if (fr) m.unfreeze();
      new GradePlug(m);
      if (fr) m.freeze();
    };
    for (const m of scene.materials) addG(m);
    scene.onNewMaterialAddedObservable.add((m) => {
      try {
        addG(m);
      } catch (e) {
        console.warn("beauty grade:", e.message);
      }
    });
    LB.stats.gradeMats = () => doneG.size;
  }
  if (LB.on.haze) {
    const H = LB.haze = { fog: 6e-3 };
    scene.fogDensity = H.fog;
    const st = document.createElement("style");
    st.id = "lb-haze2";
    st.textContent = ".panorama::after{background:linear-gradient(to bottom,rgba(238,214,176,0) 0%,rgba(238,214,176,.04) 24%,rgba(238,214,176,.16) 44%,rgba(238,214,176,.38) 66%,rgba(238,214,176,.62) 100%)!important}";
    document.head.appendChild(st);
  }
  if (LB.on.ridge) {
    const pan = document.querySelector(".panorama"), panImg = pan && pan.querySelector(".pan-img");
    if (pan && panImg) {
      const R0 = LB.ridge = { y1: 0.455, h: 0.165, par: 2.6, ext: 0.24 };
      const el = document.createElement("div");
      el.className = "lb-ridge";
      el.style.cssText = "position:absolute;left:0;top:0;pointer-events:none;will-change:transform;background-repeat:repeat-x,no-repeat";
      pan.parentNode.insertBefore(el, pan.nextSibling);
      let cw = 0, ch = 0, panOff = 1, lastT = "", shiftMax = 0, top = 0;
      const layout = () => {
        const st = pan.parentNode, W = st.clientWidth, Hh = st.clientHeight;
        if (!W || !Hh) return;
        cw = pan.clientWidth;
        ch = pan.clientHeight;
        const iw = Math.max(cw, ch * 2172 / 724);
        panOff = Math.max(1, iw - cw);
        shiftMax = R0.par * 0.76 * panOff;
        const hh = Math.round(R0.h * Hh);
        top = Math.round(R0.y1 * Hh - hh);
        const ex = Math.round(R0.ext * Hh);
        const yF = Math.round(0.5 * hh), hF = hh + ex - yF;
        el.style.background = "url(assets/lb/lb_forest_near.webp?v=lb1213a) " + Math.round(-0.31 * hF * 5.744) + "px " + yF + "px / auto " + hF + "px repeat-x, url(assets/lb/lb_ridge.webp?v=lb1208r) 0 0 / auto " + hh + "px repeat-x";
        el.style.webkitMaskImage = el.style.maskImage = "";
        el.style.width = Math.ceil(cw + shiftMax + 4) + "px";
        el.style.height = hh + ex + "px";
        el.style.top = "0px";
        lastT = "";
        el._top = top;
      };
      layout();
      window.addEventListener("resize", layout);
      scene.onBeforeRenderObservable.add(() => {
        if (pan.clientWidth !== cw || pan.clientHeight !== ch) layout();
        const t = panImg.style.transform;
        if (t === lastT) return;
        lastT = t;
        const m = /translate3d\(([-\d.]+)px/.exec(t);
        const p = m ? -parseFloat(m[1]) / panOff : 0.12, u = Math.max(0, Math.min(1, (p - 0.12) / 0.76));
        el.style.transform = "translate3d(" + (-shiftMax * u).toFixed(1) + "px," + top + "px,0)";
      });
    }
  }
  return LB;
};
