"use strict";
console.info("hero fx", "m1207g");
const BORED_BLINK_SEC = 0.34;
const BORED_DOUBLE_GAP = 0.2;
const BORED_BLINK_EVERY = [2, 1.6];
const BORED_LOOK_CYCLE = 8.4;
const BORED_TURN = 0.2;
const BORED_ZOOM_IN_RATE = 0.4, ZOOM_OUT_RATE = 2, WAKE_SLOW = 1.6;
const SINK_D = 0.045, SINK_MAX = 0.06;
const FIRST_SECTION = 14;
const FX_Z = 0.34, SPRITE_GAP = 0.02;
window.createHero = function({ B, scene, actor, shell, groundHeight, radius }) {
  const V = B.Vector3;
  const squash = new B.TransformNode("hero-squash", scene);
  squash.parent = actor;
  const spin = new B.TransformNode("hero-spin", scene);
  spin.parent = squash;
  shell.parent = spin;
  const smooth = (t) => {
    t = Math.max(0, Math.min(1, t));
    return t * t * (3 - 2 * t);
  };
  const camFwd = new V(0, 0, 1);
  const mat = (name, c, emissive) => {
    const m = new B.StandardMaterial(name, scene);
    m.diffuseColor = new B.Color3(...c);
    m.specularColor = new B.Color3(0.25, 0.25, 0.25);
    if (emissive) m.emissiveColor = new B.Color3(...emissive);
    return m;
  };
  const rawAlphaTex = (name, w, h, rgb, alphaAt, mips = false) => {
    const d = new Uint8Array(w * h * 4), c = rgb.split(",").map(Number);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      d[i] = c[0];
      d[i + 1] = c[1];
      d[i + 2] = c[2];
      d[i + 3] = Math.round(255 * Math.max(0, Math.min(1, alphaAt(x, y))));
    }
    const t = new B.RawTexture(d, w, h, B.Constants.TEXTUREFORMAT_RGBA, scene, mips, false, mips ? B.Texture.TRILINEAR_SAMPLINGMODE : B.Texture.BILINEAR_SAMPLINGMODE);
    t.hasAlpha = true;
    t.wrapU = t.wrapV = B.Texture.CLAMP_ADDRESSMODE;
    t.name = name + "-tex";
    return t;
  };
  const stopAlpha = (stops, t) => {
    if (t <= stops[0][0]) return stops[0][1];
    for (let k = 1; k < stops.length; k++) if (t <= stops[k][0]) {
      const [t0, a0] = stops[k - 1], [t1, a1] = stops[k];
      return a0 + (a1 - a0) * (t - t0) / (t1 - t0);
    }
    return stops[stops.length - 1][1];
  };
  const SOFT_STOPS = {
    ring: [[0, 0], [0.55, 0], [0.82, 1], [1, 0]],
    core: [[0, 1], [0.28, 0.95], [0.6, 0.3], [1, 0]],
    glow: [[0, 0.95], [0.35, 0.55], [0.7, 0.16], [1, 0]]
  };
  const soft = (name, rgb, kind = "glow") => {
    const size = 128, h = size / 2;
    let tex;
    if (kind === "drop") {
      const d = new Uint8Array(size * size * 4), rim = rgb.split(",").map(Number), cen = [235, 246, 255];
      const aS = [[0, 1], [0.3, 0.95], [0.45, 0.95], [0.75, 0.35], [1, 0]];
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        const r = Math.hypot(x + 0.5 - h, y + 0.5 - h) / h, i = (y * size + x) * 4, k = Math.max(0, Math.min(1, (r - 0.3) / 0.15));
        for (let q = 0; q < 3; q++) d[i + q] = Math.round(cen[q] + (rim[q] - cen[q]) * k);
        d[i + 3] = Math.round(255 * stopAlpha(aS, r));
      }
      tex = new B.RawTexture(d, size, size, B.Constants.TEXTUREFORMAT_RGBA, scene, false, false, B.Texture.BILINEAR_SAMPLINGMODE);
      tex.hasAlpha = true;
      tex.wrapU = tex.wrapV = B.Texture.CLAMP_ADDRESSMODE;
    } else {
      const stops = SOFT_STOPS[kind] || SOFT_STOPS.glow;
      tex = rawAlphaTex(name, size, size, rgb, (x, y) => stopAlpha(stops, Math.hypot(x + 0.5 - h, y + 0.5 - h) / h));
    }
    const m = new B.StandardMaterial(name, scene);
    m.disableLighting = true;
    m.diffuseTexture = tex;
    m.emissiveTexture = tex;
    m.useAlphaFromDiffuseTexture = true;
    m.specularColor = B.Color3.Black();
    m.backFaceCulling = false;
    return m;
  };
  const deco = (mesh) => {
    mesh.isPickable = false;
    mesh.checkCollisions = false;
    return mesh;
  };
  const sprite = (name, material, alphaIndex = 2) => {
    const p = deco(B.MeshBuilder.CreatePlane(name, { size: 1 }, scene));
    p.material = material;
    p.billboardMode = B.Mesh.BILLBOARDMODE_ALL;
    p.alphaIndex = alphaIndex;
    return p;
  };
  const bodyTex = (() => {
    const W = 512, Ht = 256;
    const t = new B.DynamicTexture("hero-body-tex", { width: W, height: Ht }, scene, true);
    const c = t.getContext();
    const g = c.createLinearGradient(0, 0, 0, Ht);
    g.addColorStop(0, "#1e6bff");
    g.addColorStop(0.5, "#0f52ee");
    g.addColorStop(1, "#0a3ccc");
    c.fillStyle = g;
    c.fillRect(0, 0, W, Ht);
    const blob = (x, y, rx, ry, a) => {
      for (const dx of [-W, 0, W]) {
        const gg = c.createRadialGradient(x + dx, y, 0, x + dx, y, rx);
        gg.addColorStop(0, `rgba(90,170,255,${a})`);
        gg.addColorStop(1, "rgba(90,170,255,0)");
        c.save();
        c.translate(x + dx, y);
        c.scale(1, ry / rx);
        c.translate(-(x + dx), -y);
        c.fillStyle = gg;
        c.fillRect(x + dx - rx, y - rx, rx * 2, rx * 2);
        c.restore();
      }
    };
    blob(W * 0.5, Ht * 0.5, 190, 22, 0.4);
    for (const [u, v, r, a] of [[0.08, 0.3, 46, 0.3], [0.3, 0.72, 52, 0.26], [0.52, 0.26, 40, 0.3], [0.74, 0.7, 48, 0.26], [0.92, 0.45, 44, 0.24]]) blob(W * u, Ht * v, r, r * 0.8, a);
    t.update();
    t.wrapU = B.Texture.WRAP_ADDRESSMODE;
    t.anisotropicFilterLevel = 4;
    return t;
  })();
  const body = new B.PBRMaterial("hero-body", scene);
  body.albedoTexture = bodyTex;
  body.metallic = 0;
  body.roughness = 0.5;
  body.clearCoat.isEnabled = true;
  body.clearCoat.intensity = 0.4;
  body.clearCoat.roughness = 0.5;
  body.sheen.isEnabled = true;
  body.sheen.intensity = 0.22;
  body.sheen.color = new B.Color3(0.25, 0.55, 1);
  window.MPHeroColor = { rgb: [0.25, 0.55, 1] };
  window.dispatchEvent(new Event("mp-ballcolor"));
  body.environmentIntensity = 0.16;
  body.directIntensity = 1;
  try {
    const env = new B.EquiRectangularCubeTexture("assets/bavaria-panorama.jpg", scene, 128);
    body.reflectionTexture = env;
  } catch (e) {
  }
  body.emissiveColor = new B.Color3(0, 0.06, 0.3);
  shell.material = body;
  const glass = window.createGlassBall && !/[?&]glass=0/.test(location.search) ? window.createGlassBall({ B, scene, shell, radius, env: body.reflectionTexture }) : null;
  if (glass) shell.material = glass.material;
  const HALO_Z = 1.25, HALO_K = 1.12;
  const haloMat = soft("hero-halo-mat", "35,105,255", "glow");
  const halo = sprite("hero-halo", haloMat, 1);
  halo.billboardMode = B.Mesh.BILLBOARDMODE_NONE;
  halo.renderingGroupId = 0;
  const coreM = soft("hero-core-mat", "170,225,255", "glow"), glintM2 = soft("hero-glass-mat", "255,255,255", "core");
  const coreFx = sprite("hero-core", coreM, 3), glassFx = sprite("hero-glass", glintM2, 4);
  coreFx.renderingGroupId = 1;
  glassFx.renderingGroupId = 1;
  scene.setRenderingAutoClearDepthStencil(1, false, false, false);
  body.sheen.intensity = 0.42;
  body.sheen.color = new B.Color3(0.35, 0.65, 1);
  const faceRoot = new B.TransformNode("hero-face", scene);
  faceRoot.parent = squash;
  const eyesRoot = new B.TransformNode("hero-eyes", scene);
  eyesRoot.parent = faceRoot;
  const mouthRoot = new B.TransformNode("hero-mouth", scene);
  mouthRoot.parent = faceRoot;
  const white = mat("hero-eye-white", [0.99, 0.97, 0.88], [0.3, 0.3, 0.27]);
  const pupil = mat("hero-pupil", [0.05, 0.12, 0.2]);
  const glintM = mat("hero-glint", [1, 1, 1], [0.8, 0.8, 0.8]);
  const browM = mat("hero-brow", [0.04, 0.1, 0.3], [0.02, 0.05, 0.15]);
  const part = (name, d, pos, m, scale, parent) => {
    const s = deco(B.MeshBuilder.CreateSphere(name, { diameter: d, segments: 16 }, scene));
    s.material = m;
    s.position.set(...pos);
    s.scaling.set(...scale);
    s.parent = parent;
    return s;
  };
  const EYE_R = 0.0725, PUPIL_D = 0.058, GAZE_MAX = EYE_R * 0.9 - PUPIL_D / 2 - 4e-3;
  const gaze = new B.TransformNode("hero-gaze", scene);
  gaze.parent = eyesRoot;
  for (const x of [-0.105, 0.105]) {
    part("hero-eye", EYE_R * 2, [x, 0.075, -0.302], white, [1, 1.04, 0.42], eyesRoot);
    part("hero-pupil", PUPIL_D, [x, 2e-3, -0.352], pupil, [1, 1, 0.45], gaze);
    part("hero-glint", 0.022, [x + 0.011, 8e-3, -0.365], glintM, [1, 1, 0.5], gaze);
  }
  const brows = [-1, 1].map((sd) => {
    const b = new B.TransformNode("hero-brow-root", scene);
    b.parent = faceRoot;
    b.position.set(sd * 0.105, 0.19, -0.282);
    const m = deco(B.MeshBuilder.CreateCapsule("hero-brow", { radius: 95e-4, height: 0.092, tessellation: 12, subdivisions: 2 }, scene));
    m.material = browM;
    m.rotation.z = Math.PI / 2;
    m.parent = b;
    return { root: b, mesh: m, sd };
  });
  const mouthPts = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14, x = -0.048 + t * 0.096, y = -0.118 + 0.011 * Math.sin(t * Math.PI * 2) + 0.012 * (t - 0.5);
    mouthPts.push(new V(x, y, -Math.sqrt(Math.max(1e-3, radius * radius - x * x - y * y)) - 4e-3));
  }
  const mouth = deco(B.MeshBuilder.CreateTube("hero-mouth-line", { path: mouthPts, radius: 78e-4, tessellation: 10, cap: B.Mesh.CAP_ALL }, scene));
  mouth.material = pupil;
  mouth.parent = mouthRoot;
  eyesRoot.position.set(0, 0.075, 0);
  for (const c of eyesRoot.getChildren()) if (c !== gaze) c.position.y -= 0.075;
  faceRoot.setEnabled(false);
  const sparks = [];
  let flash = 0, wasFull = false;
  const TRAIL = 22, LINES = 9;
  const trailMat = soft("hero-trail-mat", "110,185,255", "glow");
  const streakMat = (() => {
    const W = 256, Hh = 32, tex = rawAlphaTex("hero-streak", W, Hh, "200,230,255", (x, y) => {
      const u = (x + 0.5) / W, v = (y + 0.5) / Hh * 2 - 1;
      const across = Math.max(0, Math.exp(-v * v * 5) - 67e-4) / 0.9933;
      const along = Math.pow(Math.min(1, u / 0.9), 1.6) * (u > 0.8 ? Math.max(0, 1 - (u - 0.8) / 0.2) : 1);
      return 0.8 * across * along;
    });
    const m = new B.StandardMaterial("hero-streak", scene);
    m.disableLighting = true;
    m.diffuseTexture = tex;
    m.emissiveTexture = tex;
    m.useAlphaFromDiffuseTexture = true;
    m.specularColor = B.Color3.Black();
    m.backFaceCulling = false;
    return m;
  })();
  const lineMat = streakMat;
  const coreMat = soft("hero-trail-core", "225,242,255", "glow");
  const trailMeshes = Array.from({ length: TRAIL }, (_, i) => {
    const m = sprite("hero-trail-" + i, i % 3 === 0 ? coreMat : trailMat, 2);
    m.setEnabled(false);
    return m;
  });
  const lineMeshes = Array.from({ length: LINES }, (_, i) => {
    const m = deco(B.MeshBuilder.CreatePlane("hero-line-" + i, { size: 1 }, scene));
    m.material = lineMat;
    m.alphaIndex = 2;
    m.setEnabled(false);
    return m;
  });
  const trailSamples = [];
  let dashFade = 0;
  let heroDir = 1;
  const dirOf = (st) => st && st.face < 0 ? -1 : 1;
  const dustMat = soft("hero-dust-mat", "235,228,205", "glow");
  const DUST_N = 36;
  const dust = Array.from({ length: DUST_N }, (_, i) => {
    const m = sprite("hero-dust-" + i, dustMat, 2);
    m.setEnabled(false);
    return Object.assign(m, { life: 0, vx: 0, vy: 0, size: 0.2 });
  });
  let dustNext = 0;
  const FX_CELL = 64;
  const fxSheet = (name, cells, draw) => {
    const t = new B.DynamicTexture(name, { width: FX_CELL * cells, height: FX_CELL }, scene, true);
    const c = t.getContext();
    c.clearRect(0, 0, FX_CELL * cells, FX_CELL);
    for (let i = 0; i < cells; i++) {
      c.save();
      c.translate(i * FX_CELL, 0);
      c.beginPath();
      c.rect(0, 0, FX_CELL, FX_CELL);
      c.clip();
      draw(c, i, FX_CELL);
      c.restore();
    }
    t.update();
    t.hasAlpha = true;
    t.wrapU = t.wrapV = B.Texture.CLAMP_ADDRESSMODE;
    return t;
  };
  const rawSheet = (name, cells, rgb, alphaFn) => rawAlphaTex(name, FX_CELL * cells, FX_CELL, rgb, (x, y) => alphaFn(Math.floor(x / FX_CELL), (x % FX_CELL + 0.5) / FX_CELL, (y + 0.5) / FX_CELL), true);
  const puffSheet = (name, cells, rgb) => {
    const c = rgb.split(",").map(Number), W = FX_CELL * cells, H = FX_CELL, d = new Uint8Array(W * H * 4);
    const hash = (n) => {
      const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
      return x - Math.floor(x);
    };
    for (let i = 0; i < cells; i++) {
      const blobs = [[0.5, 0.5, 0.34]];
      for (let k = 0; k < 4; k++) {
        const an = hash(i * 9 + k) * 6.283, rr = 0.12 + 0.12 * hash(i * 9 + k + 40);
        blobs.push([0.5 + Math.cos(an) * rr, 0.5 + Math.sin(an) * rr, 0.2 + 0.1 * hash(i * 9 + k + 80)]);
      }
      for (let y = 0; y < H; y++) for (let x = 0; x < FX_CELL; x++) {
        const u = (x + 0.5) / FX_CELL, v = (y + 0.5) / H;
        let keep = 1, dens = 0;
        for (const [bx, by, br] of blobs) {
          const t2 = Math.hypot(u - bx, v - by) / br, a = t2 >= 1 ? 0 : Math.pow(1 - t2 * t2, 2) * 0.62;
          keep *= 1 - a;
          dens += a;
        }
        const al = 1 - keep, rc = Math.min(1, Math.hypot(u - 0.5, v - 0.5) / 0.42);
        const lit = 1.12 - 0.34 * rc * rc - 0.1 * Math.min(1, dens * 0.5);
        const o = (y * W + i * FX_CELL + x) * 4;
        d[o] = Math.min(255, c[0] * lit);
        d[o + 1] = Math.min(255, c[1] * lit);
        d[o + 2] = Math.min(255, c[2] * (lit * 0.96 + 0.04));
        d[o + 3] = Math.round(255 * Math.min(1, al * 1.15));
      }
    }
    const t = new B.RawTexture(d, W, H, B.Constants.TEXTUREFORMAT_RGBA, scene, true, false, B.Texture.TRILINEAR_SAMPLINGMODE);
    t.hasAlpha = true;
    t.wrapU = t.wrapV = B.Texture.CLAMP_ADDRESSMODE;
    t.name = name + "-tex";
    return t;
  };
  const leafColors = ["#6f8f33", "#9aa83a", "#c79a35", "#a8632a", "#7a8a2e", "#d6b44a"];
  const leafDraw = (c, i, S) => {
    const col = leafColors[i % leafColors.length];
    c.translate(S / 2, S / 2);
    c.rotate((i - 2) * 0.35);
    c.fillStyle = col;
    c.strokeStyle = "rgba(60,40,10,0.55)";
    c.lineWidth = 2;
    c.beginPath();
    if (i % 4 === 0) {
      c.ellipse(0, 0, S * 0.19, S * 0.42, 0, 0, Math.PI * 2);
    } else if (i % 4 === 1) {
      c.moveTo(0, -S * 0.46);
      c.quadraticCurveTo(S * 0.3, -S * 0.1, 0, S * 0.44);
      c.quadraticCurveTo(-S * 0.3, -S * 0.1, 0, -S * 0.46);
    } else if (i % 4 === 2) {
      c.moveTo(0, -S * 0.42);
      c.bezierCurveTo(S * 0.5, -S * 0.4, S * 0.38, S * 0.16, 0, S * 0.42);
      c.bezierCurveTo(-S * 0.38, S * 0.16, -S * 0.5, -S * 0.4, 0, -S * 0.42);
    } else {
      c.moveTo(0, -S * 0.44);
      c.lineTo(S * 0.24, -S * 0.12);
      c.lineTo(S * 0.4, -S * 0.04);
      c.lineTo(S * 0.14, S * 0.14);
      c.lineTo(0, S * 0.44);
      c.lineTo(-S * 0.14, S * 0.14);
      c.lineTo(-S * 0.4, -S * 0.04);
      c.lineTo(-S * 0.24, -S * 0.12);
      c.closePath();
    }
    c.fill();
    c.beginPath();
    c.moveTo(0, -S * 0.38);
    c.lineTo(0, S * 0.42);
    c.stroke();
  };
  const bladeDraw = (c, i, S) => {
    const cols = [["#4f7a2a", "#8db84a"], ["#5f8d33", "#a5c85a"], ["#3f6c2c", "#7fae44"]][i % 3];
    for (let k = 0; k < 3; k++) {
      const bx = S * (0.34 + k * 0.16), lean = (k - 1) * 0.12 * S + (i - 1) * 0.05 * S, g = c.createLinearGradient(0, S, 0, 0);
      g.addColorStop(0, cols[0]);
      g.addColorStop(1, cols[1]);
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(bx - 3, S * 0.92);
      c.quadraticCurveTo(bx + lean * 0.2, S * 0.5, bx + lean, S * (0.08 + 0.1 * k));
      c.quadraticCurveTo(bx + 3 + lean * 0.3, S * 0.5, bx + 3, S * 0.92);
      c.fill();
    }
  };
  const pebbleDraw = (c, i, S) => {
    const cols = ["#8b8a80", "#b3aa94", "#6b6d66", "#a09886"];
    c.fillStyle = cols[i % 4];
    c.beginPath();
    c.ellipse(S / 2, S / 2, S * (0.3 + 0.05 * (i % 2)), S * 0.24, i * 0.8, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "rgba(255,255,255,0.22)";
    c.beginPath();
    c.ellipse(S * 0.42, S * 0.42, S * 0.1, S * 0.07, 0, 0, Math.PI * 2);
    c.fill();
  };
  const chipDraw = (c, i, S) => {
    const cols = ["#c79a62", "#a8793f", "#dcb67e"];
    c.fillStyle = cols[i % 3];
    c.translate(S / 2, S / 2);
    c.rotate(i * 0.7);
    c.fillRect(-S * 0.32, -S * 0.08, S * 0.64, S * 0.16);
  };
  const DUST_K = 1.7;
  const mkPS = (name, tex, cells, cap, o) => {
    const ps = new B.ParticleSystem("hero-fx-" + name, cap, scene);
    ps.particleTexture = tex;
    ps.emitter = new V(0, 0, FX_Z);
    ps.isAnimationSheetEnabled = cells > 1;
    ps.spriteCellWidth = FX_CELL;
    ps.spriteCellHeight = FX_CELL;
    ps.startSpriteCellID = 0;
    ps.endSpriteCellID = cells - 1;
    ps.spriteRandomStartCell = true;
    ps.spriteCellChangeSpeed = 0;
    ps.emitRate = 0;
    ps.manualEmitCount = -1;
    ps.blendMode = B.ParticleSystem.BLENDMODE_STANDARD;
    ps.minLifeTime = o.life[0];
    ps.maxLifeTime = o.life[1];
    ps.minSize = o.size[0];
    ps.maxSize = o.size[1];
    ps.minAngularSpeed = o.spin?.[0] ?? 0;
    ps.maxAngularSpeed = o.spin?.[1] ?? 0;
    ps.minInitialRotation = 0;
    ps.maxInitialRotation = o.rot ? 6.28 : 0;
    ps.gravity = new V(0, o.gravity ?? 0, 0);
    ps.color1 = new B.Color4(...o.c1);
    ps.color2 = new B.Color4(...o.c2);
    ps.colorDead = new B.Color4(o.c2[0], o.c2[1], o.c2[2], 0);
    ps.minEmitBox = new V(-0.08, 0, -0.05);
    ps.maxEmitBox = new V(0.08, 0.02, 0.05);
    ps.direction1 = new V(-1, 1, 0);
    ps.direction2 = new V(1, 1, 0);
    ps.minEmitPower = 1;
    ps.maxEmitPower = 2;
    ps.updateSpeed = 0.016;
    ps.disposeOnStop = false;
    if (o.grow) {
      ps.addSizeGradient(0, o.size[0] * 0.55 * DUST_K, o.size[1] * 0.55 * DUST_K);
      ps.addSizeGradient(1, o.size[0] * o.grow * DUST_K, o.size[1] * o.grow * DUST_K);
      ps._grow = [o.size[0] * DUST_K, o.size[1] * DUST_K, 0.55, o.grow];
    }
    if (o.drag) {
      ps.addDragGradient(0, o.drag);
      ps.addDragGradient(1, o.drag);
    }
    ps.userData = { size: [o.size[0], o.size[1]], gravity: o.gravity ?? 0 };
    ps.start();
    return ps;
  };
  const fxSys = {
    clay: mkPS("clay", puffSheet("fx-clay", 3, "196,164,118"), 3, 140, { life: [0.5, 1], size: [0.2, 0.46], gravity: 0.25, c1: [1, 1, 1, 0.8], c2: [1, 1, 1, 0.5], grow: 1.9, drag: 1.2, rot: true, spin: [-1, 1] }),
    dustSoft: mkPS("dust-soft", puffSheet("fx-dust-soft", 3, "200,172,128"), 3, 40, { life: [0.3, 0.55], size: [0.12, 0.24], gravity: 0.1, c1: [1, 1, 1, 0.26], c2: [1, 1, 1, 0.16], grow: 1.6, drag: 2, rot: true }),
    gravelDust: mkPS("gravel-dust", puffSheet("fx-gravel-dust", 3, "178,170,150"), 3, 100, { life: [0.45, 0.85], size: [0.14, 0.3], gravity: 0.15, c1: [1, 1, 1, 0.6], c2: [1, 1, 1, 0.4], grow: 1.7, drag: 1.2, rot: true }),
    pebble: mkPS("pebble", fxSheet("fx-pebble", 4, pebbleDraw), 4, 80, { life: [0.4, 0.8], size: [0.035, 0.075], gravity: -9, c1: [1, 1, 1, 1], c2: [1, 1, 1, 1], rot: true, spin: [-8, 8] }),
    woodDust: mkPS("wood-dust", puffSheet("fx-wood-dust", 3, "222,196,150"), 3, 40, { life: [0.22, 0.45], size: [0.07, 0.14], gravity: 0.1, c1: [1, 1, 1, 0.35], c2: [1, 1, 1, 0.2], grow: 1.4, drag: 2.2, rot: true }),
    chip: mkPS("chip", fxSheet("fx-chip", 3, chipDraw), 3, 60, { life: [0.35, 0.7], size: [0.045, 0.09], gravity: -8, c1: [1, 1, 1, 1], c2: [1, 1, 1, 1], rot: true, spin: [-10, 10] }),
    leaf: mkPS("leaf", fxSheet("fx-leaf", 6, leafDraw), 6, 90, { life: [1, 2], size: [0.13, 0.24], gravity: -1.6, c1: [1, 1, 1, 1], c2: [1, 1, 1, 1], rot: true, spin: [-6, 6], drag: 1.6 }),
    blade: mkPS("blade", fxSheet("fx-blade", 3, bladeDraw), 3, 70, { life: [0.55, 1.1], size: [0.1, 0.17], gravity: -3.5, c1: [1, 1, 1, 1], c2: [1, 1, 1, 1], rot: true, spin: [-5, 5], drag: 1 }),
    snow: mkPS("snow", puffSheet("fx-snow", 3, "246,250,255"), 3, 140, { life: [0.8, 1.4], size: [0.14, 0.3], gravity: -0.5, c1: [1, 1, 1, 0.6], c2: [1, 1, 1, 0.4], grow: 2, drag: 1.6, rot: true }),
    magic: mkPS("magic", rawSheet("fx-magic", 1, "100,160,255", (i, u, v) => stopAlpha([[0, 0.85], [0.35, 0.45], [1, 0]], Math.hypot(u - 0.5, v - 0.5) / 0.4)), 1, 50, { life: [0.7, 1.4], size: [0.05, 0.1], gravity: 0.35, c1: [0.55, 0.78, 1, 0.75], c2: [0.45, 0.68, 1, 0.45], grow: 0.15, drag: 1.5, rot: true, spin: [-2, 2] }),
    sparkle: mkPS("sparkle", rawSheet("fx-sparkle", 1, "245,250,255", (i, u, v) => stopAlpha([[0, 1], [0.5, 0.7], [1, 0]], Math.hypot(u - 0.5, v - 0.5) / 0.34)), 1, 60, { life: [0.5, 1], size: [0.04, 0.09], gravity: -1.2, c1: [1, 1, 1, 1], c2: [1, 1, 1, 0.8] })
  };
  const energy = (() => {
    const S = 64, d = new Uint8Array(S * S * 4), cen = [242, 250, 255], rim = [84, 160, 255], aS = [[0, 1], [0.24, 0.96], [0.42, 0.45], [0.68, 0.13], [1, 0]];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const r = Math.hypot(x + 0.5 - S / 2, y + 0.5 - S / 2) / (S / 2), i = (y * S + x) * 4, k = Math.max(0, Math.min(1, (r - 0.16) / 0.3));
      for (let q = 0; q < 3; q++) d[i + q] = Math.round(cen[q] + (rim[q] - cen[q]) * k);
      d[i + 3] = Math.round(255 * stopAlpha(aS, r));
    }
    const tex = new B.RawTexture(d, S, S, B.Constants.TEXTUREFORMAT_RGBA, scene, false, false, B.Texture.BILINEAR_SAMPLINGMODE);
    tex.hasAlpha = true;
    tex.wrapU = tex.wrapV = B.Texture.CLAMP_ADDRESSMODE;
    tex.name = "fx-energy-tex";
    const ps = new B.ParticleSystem("hero-fx-energy", 20, scene);
    ps.particleTexture = tex;
    ps.emitter = new V(0, 0, FX_Z);
    ps.emitRate = 0;
    ps.manualEmitCount = 0;
    ps.blendMode = B.ParticleSystem.BLENDMODE_STANDARD;
    ps.minLifeTime = 0.5;
    ps.maxLifeTime = 1;
    ps.minSize = ps.maxSize = 1e-3;
    ps.minEmitPower = ps.maxEmitPower = 0;
    ps.gravity = new V(0, 0, 0);
    ps.color1 = new B.Color4(1, 1, 1, 0);
    ps.color2 = new B.Color4(1, 1, 1, 0);
    ps.colorDead = new B.Color4(1, 1, 1, 0);
    ps.minEmitBox = new V(0, 0, 0);
    ps.maxEmitBox = new V(0, 0, 0);
    ps.updateSpeed = 0.016;
    ps.disposeOnStop = false;
    const E = { dt: 0, T: 0, bx: 0, by: 0, vx: 0, dir: 1, cg: 0, soft: false, vis: 1, q: [], live: 0 }, R = radius, rnd = Math.random;
    const init = (p, e) => {
      const m = E.q.length ? E.q.shift() : 0, a = rnd() * 6.283;
      e.live = true;
      e.m = m;
      e.ph = rnd() * 6.283;
      p.age = 1e-6;
      if (m === 1) {
        e.a = a;
        e.r0 = e.r = R * (1.9 + 0.7 * rnd());
        e.w = (rnd() < 0.5 ? -1 : 1) * (2.2 + 2.6 * rnd());
        e.s = 0.11 + 0.08 * rnd();
        p.lifeTime = 1.6;
      } else if (m === 2 || m === 3) {
        const back = E.dir >= 0 ? Math.PI : 0, aa = m === 3 ? back + (rnd() - 0.5) * 1.5 : a, sp = m === 3 ? 2.2 + 2.8 * rnd() : 1.3 + 1.4 * rnd();
        e.x = E.bx + Math.cos(aa) * R * 1.06;
        e.y = E.by + Math.sin(aa) * R * 1.02;
        e.vx = Math.cos(aa) * sp + (m === 3 ? E.vx * 0.25 : 0);
        e.vy = Math.sin(aa) * sp * 0.85;
        e.s = 0.13 + 0.09 * rnd();
        p.lifeTime = 0.32 + 0.3 * rnd();
      } else {
        const sp0 = Math.min(1, Math.abs(E.vx) / 8), back = E.dir >= 0 ? Math.PI : 0, aa = rnd() < 0.75 * sp0 ? back + (rnd() - 0.5) * 2.4 : a, rr = R * (1.1 + 0.22 * rnd()), tg = (rnd() < 0.5 ? -1 : 1) * (0.18 + 0.3 * rnd());
        e.x = E.bx + Math.cos(aa) * rr;
        e.y = E.by + Math.sin(aa) * rr * 0.95;
        e.vx = -Math.sin(aa) * tg + E.vx * 0.3;
        e.vy = Math.cos(aa) * tg + 0.16 + 0.14 * rnd();
        e.s = 0.09 + 0.08 * rnd();
        p.lifeTime = (0.7 + 0.6 * rnd()) * (1 - 0.35 * sp0);
      }
    };
    ps.updateFunction = (particles) => {
      const dt = E.dt;
      let live = 0;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i], e = p._e || (p._e = { live: false });
        if (!e.live || p.age === 0) init(p, e);
        else p.age += dt;
        let dead = p.age >= p.lifeTime, al = 0, sz = e.s, wh = 0;
        const u = p.age / p.lifeTime;
        if (!dead) {
          if (e.m === 1) {
            e.r -= (0.5 + 2.4 * E.cg + 1.6 * (1 - e.r / e.r0)) * R * dt;
            e.a += e.w * (0.6 + 1.2 * E.cg) * (e.r0 / Math.max(e.r, R)) * dt;
            if (e.r < R * 1.04) dead = true;
            else {
              p.position.set(E.bx + Math.cos(e.a) * e.r, E.by + Math.sin(e.a) * e.r * 0.96, FX_Z);
              const k = (e.r0 - e.r) / (e.r0 - R);
              al = Math.min(1, k * 5) * Math.min(1, (e.r - R * 1.04) / (R * 0.12)) * (0.7 + 0.3 * E.cg);
              sz = e.s * (1.1 - 0.4 * k);
              wh = 0.3 + 0.5 * k;
            }
          } else {
            const kd = Math.exp(-(e.m ? 4.5 : 1.3) * dt);
            e.vx *= kd;
            e.vy *= kd;
            e.x += e.vx * dt;
            e.y += e.vy * dt;
            const dx = e.x - E.bx, dy = e.y - E.by, dl = Math.hypot(dx, dy) || 1, need = R * 1.06;
            if (dl < need) {
              e.x = E.bx + dx / dl * need;
              e.y = E.by + dy / dl * need;
            }
            p.position.set(e.x, e.y, FX_Z);
            al = e.m ? Math.min(1, u * 12) * (1 - u * u) : Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.02)), 0.7) * 0.92;
            sz = e.s * (e.m ? 1 - 0.55 * u : 0.75 + 0.5 * Math.sin(Math.PI * u));
            wh = e.m ? 0.5 : 0;
          }
        }
        if (dead) {
          const last = particles[particles.length - 1];
          e.live = false;
          if (last !== p) {
            p._e = last._e || { live: false };
            last._e = e;
          }
          ps.recycleParticle(p);
          i--;
          continue;
        }
        if (!E.soft) al *= 0.82 + 0.18 * Math.sin(E.T * 13 + e.ph);
        p.size = sz;
        p.color.set(0.8 + 0.2 * wh, 0.9 + 0.1 * wh, 1, al * E.vis);
        live++;
      }
      E.live = live;
    };
    ps.start();
    return { ps, E, emit(mode, n) {
      for (let i = 0; i < n && E.q.length < 48; i++) E.q.push(mode);
    } };
  })();
  const fxPending = {};
  const fxStats = { emitted: 0, byKind: {}, byName: {} };
  function fxEmit(name, n, x, y, vx, vy, spread) {
    if (n <= 0) return;
    const e = fxPending[name] || (fxPending[name] = { n: 0, x, y, vx: 0, vy: 0, spread: 0.3 });
    e.n += n;
    e.x = x;
    e.y = y;
    e.vx = vx;
    e.vy = Math.max(e.vy, vy);
    e.spread = Math.max(e.spread, spread);
  }
  const groundAt = (x) => window.courseGround ? window.courseGround(x) : "clay";
  const frac = {};
  const take = (key, v) => {
    frac[key] = (frac[key] || 0) + v;
    const n = Math.floor(frac[key]);
    frac[key] -= n;
    return n;
  };
  const touching = () => {
    const px = actor.position.x;
    return actor.position.y - groundHeight(px) - radius * Math.sqrt(1 + ((groundHeight(px + 0.1) - groundHeight(px - 0.1)) / 0.2) ** 2) < 0.12;
  };
  function surfaceBurst(kind, x, y, power, vx, vy, spread, key) {
    if (hero.lowFx) return;
    if (key !== "test" && !touching()) return;
    fxStats.emitted++;
    fxStats.byKind[kind] = (fxStats.byKind[kind] || 0) + 1;
    const cnt = (v, k) => take(key + ":" + k, v);
    if ((key === "puff" || key === "dash") && kind !== "wood" && kind !== "gravel" && kind !== "snow" && kind !== "leaf") {
      fxEmit("dustSoft", cnt(1.5 + 4 * power, "s"), x, y, vx * 0.7, Math.max(vy, 0) * 0.7, spread * 0.6);
      fxEmit("clay", cnt(0.4 + 1.2 * power, "c"), x, y, vx * 0.7, Math.max(vy, 0) * 0.7, spread * 0.6);
      return;
    }
    if (key === "roll") {
      if (kind === "wood") {
        fxEmit("woodDust", cnt(0.1 + 0.5 * power, "d"), x, y, vx, vy * 0.5, spread);
        return;
      }
      if (kind === "snow") {
        fxEmit("snow", cnt(0.6 + 1.5 * power, "s"), x, y, vx, vy, spread);
        return;
      }
      fxEmit("dustSoft", cnt(0.5 + 1.6 * power, "r"), x, y, vx * 0.6, vy, spread * 0.8);
      if (kind === "gravel") fxEmit("pebble", cnt(0.3 * power, "p"), x, y, vx * 0.8, vy + 1, spread);
      if (kind === "leaf") fxEmit("leaf", cnt(0.8 * power, "l"), x, y, vx, vy + 1.2, spread);
      if (kind !== "clay" && kind !== "gravel" && kind !== "leaf") fxEmit("blade", cnt(0.15 * power, "b"), x, y, vx, vy * 0.5, spread);
      return;
    }
    if (kind === "clay") {
      fxEmit("clay", cnt(2 + 7 * power, "c"), x, y, vx, vy, spread);
    } else if (kind === "gravel") {
      fxEmit("gravelDust", cnt(1 + 4 * power, "d"), x, y, vx, vy, spread);
      fxEmit("pebble", cnt(1 + 5 * power, "p"), x, y, vx * 0.8, vy + 1.2, spread);
    } else if (kind === "wood") {
      fxEmit("woodDust", cnt(0.15 + 1.1 * power, "d"), x, y, vx, vy * 0.5, spread);
      fxEmit("chip", cnt(0.5 + 3 * power, "c"), x, y, vx * 0.9, vy + 0.6, spread);
    } else if (kind === "leaf") {
      fxEmit("leaf", cnt(4 + 12 * power, "l"), x, y, vx, vy + 1.5, spread * 1.3);
      fxEmit("clay", cnt(0.5 + 1.5 * power, "c"), x, y, vx, vy, spread);
    } else if (kind === "snow") {
      fxEmit("snow", cnt(2 + 6 * power, "s"), x, y, vx, vy, spread);
      fxEmit("sparkle", cnt(1 + 4 * power, "k"), x, y, vx * 0.7, vy + 0.8, spread);
    } else {
      fxEmit("blade", cnt(0.8 + 3 * power, "b"), x, y, vx, vy * 0.5, spread);
      fxEmit("clay", cnt(0.5 + 1.5 * power, "c"), x, y, vx, vy, spread);
    }
  }
  function puff(x, y, vx, vy, n, size = 0.2) {
    if (hero.lowFx) return;
    surfaceBurst(groundAt(x), x, y, Math.min(1.5, 0.15 * n + (size - 0.15) * 2), vx, vy, 0.3 + Math.abs(vx) * 0.1, "puff");
  }
  let frontKey = "", frontDz = 1.2;
  function pickFrontDz() {
    const cam = scene.activeCamera;
    if (!cam) return frontDz;
    const az = actor.getAbsolutePosition().z, ax = actor.position.x, gy = groundHeight(ax), key = az.toFixed(2);
    if (key === frontKey) return frontDz;
    const isHero = (m) => {
      let q = m;
      while (q) {
        if (q === actor || /^hero|^actor/i.test(q.name || "")) return true;
        q = q.parent;
      }
      return false;
    };
    const pred = (m) => {
      if (!m.isEnabled() || !m.isVisible || m.visibility <= 0.01 || m.getTotalVertices() === 0 || isHero(m)) return false;
      const bb = m.getBoundingInfo().boundingBox, mn = bb.minimumWorld, mx = bb.maximumWorld;
      return mn.x - 0.5 <= ax && mx.x + 0.5 >= ax && mx.y >= gy - 0.6 && mn.y <= gy + 0.6 && !isHero(m);
    };
    const o = new V(ax, gy - 0.12, az), r2 = new B.Ray(o, new V(0, 0, -1), 4);
    const hit = scene.pickWithRay(r2, pred);
    let found = hit && hit.hit ? hit.distance : 0.3;
    if (window.__dbgDust) console.info("dust edge", hit && hit.hit ? hit.pickedMesh.name : "none", found.toFixed(2));
    frontKey = key;
    frontDz = Math.min(3, found + 0.35);
    if (!hero.frontLogged) {
      hero.frontLogged = true;
      console.info("hero fx dust plane", frontDz.toFixed(2), "z", az.toFixed(2));
    }
    return frontDz;
  }
  function flushFx() {
    const cam = scene.activeCamera, dzF = cam ? pickFrontDz() : 0;
    for (const [name, e] of Object.entries(fxPending)) {
      const ps = fxSys[name], s = name === "woodDust" || name === "chip" ? Math.min(e.spread, 0.14) : e.spread;
      const az = actor.position.z, wz = ps.worldOffset ? ps.worldOffset.z : 0;
      let t = 1, ex = e.x, ey = e.y, ez = az + FX_Z;
      if (cam) {
        const C2 = cam.position, cz = C2.z - wz;
        ez = az - dzF;
        t = Math.max(0.3, Math.min(1, (ez - cz) / (az - cz)));
        ex = C2.x + (e.x - C2.x) * t;
        ey = C2.y + (e.y - C2.y) * t;
      }
      const ud = ps.userData;
      ps.minSize = ud.size[0] * t;
      ps.maxSize = ud.size[1] * t;
      ps.gravity.y = ud.gravity * t;
      if (ps._grow) {
        const g = ps.getSizeGradients(), z = ps._grow;
        g[0].factor1 = z[0] * z[2] * t;
        g[0].factor2 = z[1] * z[2] * t;
        g[1].factor1 = z[0] * z[3] * t;
        g[1].factor2 = z[1] * z[3] * t;
      }
      ps.minEmitBox.set(-0.08 * t, 0, -0.05);
      ps.maxEmitBox.set(0.08 * t, 0.02 * t, 0.05);
      ps.emitter.set(ex, ey, ez);
      ps.direction1.set((e.vx - s) * t, e.vy * 0.15 * t, -0.08);
      ps.direction2.set((e.vx + s) * t, (e.vy * 0.6 + 0.12) * t, 0.08);
      ps.minEmitPower = 0.6;
      ps.maxEmitPower = 1.5;
      ps.manualEmitCount = Math.min(Math.ceil(e.n), 40);
      fxStats.byName[name] = (fxStats.byName[name] || 0) + ps.manualEmitCount;
      delete fxPending[name];
    }
  }
  const ringMat = soft("hero-burst-ring", "110,180,255", "ring");
  const dropMats = [soft("hero-drop-a", "40,120,240", "drop"), soft("hero-drop-b", "90,170,255", "drop")];
  const burstRing = sprite("hero-burst-ring", ringMat, 4);
  burstRing.setEnabled(false);
  const burstFlash = sprite("hero-burst-flash", soft("hero-burst-flash-mat", "190,225,255", "glow"), 4);
  burstFlash.setEnabled(false);
  const DROPS = 26;
  const drops = Array.from({ length: DROPS }, (_, i) => {
    const m = sprite("hero-drop-" + i, dropMats[i % 2], 4);
    m.setEnabled(false);
    return Object.assign(m, { vx: 0, vy: 0, size: 0.1 });
  });
  const burst = { t: -1, x: 0, y: 0 };
  const burstRing2 = sprite("hero-burst-ring2", ringMat, 4);
  burstRing2.setEnabled(false);
  const BUBBLES = 4;
  const shardMat = (() => {
    const S = 64, d = new Uint8Array(S * S * 4), sat = (v) => Math.max(0, Math.min(1, v));
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const u = (x + 0.5) / S, v = (y + 0.5) / S, i = (y * S + x) * 4;
      const dA = 0.46 - Math.hypot(u - 0.5, v - 0.5), dB = Math.hypot(u - 0.5, v - 0.1) - 0.5, a = sat(dA / 0.06) * sat(dB / 0.07), rimK = sat(1 - dA / 0.16);
      d[i] = Math.round(70 + 175 * rimK);
      d[i + 1] = Math.round(150 + 100 * rimK);
      d[i + 2] = 255;
      d[i + 3] = Math.round(255 * a * (0.42 + 0.55 * rimK));
    }
    const tex = new B.RawTexture(d, S, S, B.Constants.TEXTUREFORMAT_RGBA, scene, false, false, B.Texture.BILINEAR_SAMPLINGMODE);
    tex.hasAlpha = true;
    tex.wrapU = tex.wrapV = B.Texture.CLAMP_ADDRESSMODE;
    tex.name = "hero-shard-tex";
    const m = new B.StandardMaterial("hero-shard-mat", scene);
    m.disableLighting = true;
    m.diffuseTexture = tex;
    m.emissiveTexture = tex;
    m.useAlphaFromDiffuseTexture = true;
    m.specularColor = B.Color3.Black();
    m.backFaceCulling = false;
    return m;
  })();
  const mkPlane = (name, m) => {
    const q = deco(B.MeshBuilder.CreatePlane(name, { size: 1 }, scene));
    q.material = m;
    q.alphaIndex = 5;
    q.setEnabled(false);
    return q;
  };
  const shards = Array.from({ length: 9 }, (_, i) => Object.assign(mkPlane("hero-shard-" + i, shardMat), { vx: 0, vy: 0, w: 0, size: 0.3, life: 0.4, on: false }));
  const rayMat = soft("hero-pop-ray-mat", "215,236,255", "core");
  const rays = Array.from({ length: 8 }, (_, i) => Object.assign(mkPlane("hero-pop-ray-" + i, rayMat), { a: 0, len: 0.5 }));
  const popCore = sprite("hero-pop-flame-core", soft("hero-pop-flame-core-mat", "225,242,255", "core"), 6);
  const popGlow = sprite("hero-pop-flame-glow", soft("hero-pop-flame-glow-mat", "70,150,255", "glow"), 5);
  const popTailM = soft("hero-pop-flame-tail-mat", "110,180,255", "glow");
  const popTail = Array.from({ length: 6 }, (_, i) => sprite("hero-pop-flame-tail-" + i, popTailM, 5));
  for (const m of [popCore, popGlow, ...popTail]) m.setEnabled(false);
  const popHist = [];
  let popHistT = 0;
  const backOut = (x) => {
    const c = 1.9, y = x - 1;
    return 1 + (c + 1) * y * y * y + c * y * y;
  };
  const K = 160, C = 10;
  const spring = { s: 0, sv: 0, h: 0, hv: 0 };
  const hero = {
    sink: 0,
    sinkV: 0,
    eyes: 0,
    zoom: 0,
    idle: 0,
    blinks: 0,
    dustCount: 0,
    trailCount: 0,
    flashes: 0,
    spin: 0,
    sparkCount: sparks.length,
    appear: 1,
    burstCount: 0,
    vibe: 0,
    bored: 0,
    boredK: 0,
    boredZoom: 0,
    zoomV: 0,
    boredZoomV: 0,
    droop: 0,
    wakeSlow: false,
    zoomOutK: ZOOM_OUT_RATE,
    eyeMoves: 0,
    onEyes: null,
    softFx: false,
    setLowFx(on) {
      this.lowFx = !!on;
      glass?.setLow(on);
    },
    glass,
    fx: { stats: fxStats, systems: fxSys, burst: (kind, x, y, power = 1) => surfaceBurst(kind, x, y, power, 0, 0.6, 0.9, "test") },
    dash: false,
    blinking: false,
    onBlink: null,
    onChargeFull: null,
    setBored(stage) {
      stage = stage | 0;
      if (stage === this.bored) return;
      if (stage === 0 && this.bored > 0) this.wakeSlow = true;
      this.bored = stage;
      if (stage === 1) {
        this._blinkIn = Math.min(this._blinkIn ?? 0.4, 0.4);
        this._dbl = false;
      }
      if (stage === 2) {
        this._lookT = 0;
        this._lookSeg = -1;
      }
    },
    kick(type, power = 1, side = 1) {
      if (type === "jump") spring.sv += 1.7;
      else if (type === "land") {
        spring.sv -= Math.min(power, 7) * 0.5;
        this.sinkV += Math.min(power, 7) * 0.06;
        const px = actor.position.x, pw = Math.min(1.5, power / 5);
        surfaceBurst(groundAt(px), px, groundHeight(px) + 0.06, pw, 0, 0.4 + 0.5 * pw, 0.9 + 0.9 * pw, "land");
      } else if (type === "dash") {
        spring.hv += 1.1;
        spring.sv -= 0.35;
        const dr = side < 0 ? -1 : 1, px = actor.position.x - 0.3 * dr;
        surfaceBurst(groundAt(px), px, groundHeight(px) + 0.08, 0.6 + 0.6 * Math.min(1, power), dr * (-2.4 - 1.6 * Math.min(1, power)), 0.9, 0.7, "dash");
      } else if (type === "djump") {
        spring.sv += 1.2;
        if (!hero.lowFx) {
          const px = actor.position.x, py = actor.position.y - radius * 0.9;
          fxEmit("sparkle", 8, px, py, 0, 0.1, 1.1);
          fxEmit("dustSoft", 6, px, py, 0, -0.1, 1);
        }
      } else if (type === "poke") spring.sv += 0.8;
      else if (type === "hop") {
        spring.sv += 0.6 * Math.min(power, 2.5);
        const px = actor.position.x;
        surfaceBurst(groundAt(px), px, groundHeight(px) + 0.06, Math.min(1, Math.abs(power) / 5) * 0.8, 0, 0.3, 0.6, "hop");
      } else if (type === "wall") {
        spring.hv -= Math.min(power, 5) * 0.35;
        spring.sv += 0.3;
        const px = actor.position.x + 0.3 * side;
        surfaceBurst(groundAt(px), px, groundHeight(px) + 0.15, Math.min(1.2, power / 5), -0.5 * side, 0.8, 0.7, "wall");
      }
    },
    burst(x, y) {
      burst.t = 0;
      burst.x = x;
      burst.y = y;
      this.burstCount++;
      {
        const a0 = Math.random() * 6.283, ns = this.lowFx ? 5 : shards.length;
        shards.forEach((q, i) => {
          q.on = i < ns;
          if (!q.on) return;
          const a = a0 + (i + (Math.random() - 0.5) * 0.6) / ns * 6.283, sp = 2.4 + 2 * Math.random();
          q.vx = Math.cos(a) * sp;
          q.vy = Math.sin(a) * sp + 0.9;
          q.w = (Math.random() < 0.5 ? -1 : 1) * (3 + 6 * Math.random());
          q.size = 0.3 + 0.2 * Math.random();
          q.life = 0.36 + 0.18 * Math.random();
          const r0 = radius * (0.7 + 0.3 * Math.random());
          q.position.set(x + Math.cos(a) * r0, y + Math.sin(a) * r0, -0.04 + 0.01 * i);
          q.rotation.z = a - Math.PI / 2 + (Math.random() - 0.5) * 0.9;
        });
        rays.forEach((q, i) => {
          q.a = a0 + 0.4 + (i + (Math.random() - 0.5) * 0.5) / rays.length * 6.283;
          q.len = 0.5 + 0.4 * Math.random();
          q.rotation.z = q.a;
        });
      }
      drops.forEach((d, i) => {
        const bub = i < BUBBLES, n = bub ? BUBBLES : DROPS - BUBBLES, j = bub ? i : i - BUBBLES;
        const a = j / n * Math.PI * 2 + Math.random() * 0.5, sp = bub ? 0.9 + Math.random() * 1 : 2.4 + Math.random() * 2;
        d.bub = bub;
        d.vx = Math.cos(a) * sp;
        d.vy = Math.sin(a) * sp * 0.9 + (bub ? 0.35 : 0.5);
        d.size = bub ? 0.17 + Math.random() * 0.16 : 0.07 + Math.random() * 0.06;
        d.ph = Math.random() * 6.283;
        d.life = bub ? 0.5 + 0.38 * Math.random() : 0.55 + 0.3 * Math.random();
        d.gone = false;
        d.position.set(x + Math.cos(a) * 0.2, y + Math.sin(a) * 0.2, (Math.random() - 0.5) * 0.3);
      });
    },
    tick(dt, st) {
      const target = -0.035 * st.charge + (st.grounded ? 0 : Math.max(-0.03, Math.min(0.05, st.vy * 0.01)));
      spring.sv += (-K * (spring.s - target) - C * spring.sv) * dt;
      spring.s += spring.sv * dt;
      const hTarget = st.dash > 0 ? 0.045 * smooth(1 - st.dash / 0.55 + 1e-3) * (st.dash > 0.45 ? 1 : 1) : 0;
      spring.hv += (-K * (spring.h - hTarget) - C * spring.hv) * dt;
      spring.h += spring.hv * dt;
      {
        const cover = { grass: 1, clay: 0.85, leaf: 0.9, snow: 1.25, gravel: 0.7, wood: 0.35 }[groundAt(actor.position.x)] ?? 0.85;
        const depth = st.alive && st.grounded ? SINK_D * radius * 2 * cover : 0;
        this.sinkV += (-170 * (this.sink - depth) - 12 * this.sinkV) * dt;
        this.sink = Math.min(SINK_MAX * radius * 2, Math.max(0, this.sink + this.sinkV * dt));
      }
      heroDir = dirOf(st);
      this._n = (this._n || 0) + 1;
      if (this._n % 3 === 0) {
        for (const s of trailSamples) s.age += 3 * dt;
        if (st.dash > 0 && st.alive && !this.lowFx) trailSamples.push({ x: actor.position.x, y: actor.position.y, age: 0 });
        while (trailSamples.length && trailSamples[0].age > 0.5) trailSamples.shift();
        if (trailSamples.length > TRAIL) trailSamples.shift();
      }
      if (st.dash > 0 && st.grounded && this._n % 8 === 0) {
        puff(actor.position.x - 0.3 * heroDir, groundHeight(actor.position.x) + 0.08, -1.6 * heroDir, 0.8, 1, 0.22);
        this.dustCount++;
      }
      if (st.charging && st.grounded && this._n % Math.max(5, Math.round(16 - 12 * st.charge)) === 0) {
        const side = this._n % 2 ? 1 : -1;
        puff(actor.position.x + side * 0.4, groundHeight(actor.position.x) + 0.05, side * (0.8 + 1.6 * st.charge), 0.5 + 0.5 * st.charge, 1, 0.16);
        this.dustCount++;
      }
      if (st.grounded && st.alive && !st.charging && st.dash <= 0) {
        const sp = Math.abs(st.vx);
        if (sp > 1.5) {
          const px = actor.position.x - Math.sign(st.vx) * 0.25, k = Math.min(1, (sp - 1.5) / 5);
          this._roll = (this._roll || 0) + dt * (1.6 + 2.2 * Math.min(k, 0.6));
          if (this._roll >= 1) {
            this._roll = 0;
            surfaceBurst(groundAt(px), px, groundHeight(px) + 0.04, 0.1 + 0.2 * Math.min(k, 0.6), -Math.sign(st.vx) * (0.5 + 0.25 * Math.min(sp, 6)), 0.3 + 0.15 * k, 0.2 + 0.1 * k, "roll");
          }
        }
      }
      for (const p of dust) {
        if (p.life <= 0) continue;
        p.life -= dt;
        p.position.x += p.vx * dt;
        p.position.y += p.vy * dt;
        p.vy -= 1.2 * dt;
        p.vx *= 0.985;
      }
    },
    reset() {
      Object.assign(spring, { s: 0, sv: 0, h: 0, hv: 0 });
      trailSamples.length = 0;
      flash = 0;
      wasFull = false;
      this.spin = 0;
      dashFade = 0;
      this.appear = 0;
      this.vibe = 0;
      for (const sp of sparks) sp.hist.length = 0;
      for (const p of dust) {
        p.life = 0;
        p.setEnabled(false);
      }
      for (const k of Object.keys(fxPending)) delete fxPending[k];
      for (const ps of Object.values(fxSys)) ps.reset();
      frontKey = "";
      this.eyes = 0;
      this.zoom = 0;
      this.zoomV = 0;
      this.boredZoomV = 0;
      this.idle = 0;
      this.bored = 0;
      this.boredK = 0;
      this.boredZoom = 0;
      this.droop = 0;
      this.wakeSlow = false;
      this.zoomOutK = ZOOM_OUT_RATE;
      faceRoot.rotation.y = 0;
      faceRoot.setEnabled(false);
      this._idleAnim = false;
      document.body.classList.remove("idle-anim");
      this.sink = 0;
      this.sinkV = 0;
    },
    render(rdt, st) {
      rdt = Math.min(rdt, 0.1);
      flushFx();
      this._time = (this._time || 0) + rdt;
      const T = this._time, hp = actor.position, cg = st.charge;
      this.appear = Math.min(1, this.appear + rdt / 0.35);
      const ap = smooth(this.appear);
      const pp = st.pop;
      let popS = 1;
      if (glass) {
        const gp = glass.pop;
        gp.thin = 0;
        gp.rim = 0;
        gp.core = -1;
        if (pp && pp.phase === "swell") {
          const k2 = Math.min(1, pp.t / pp.swell), e = k2 * k2 * (3 - 2 * k2);
          gp.thin = 0.95 * e;
          gp.rim = 1.5 * e * e;
          gp.core = 1.1 + 1 * e;
        } else if (pp && pp.phase === "inflate") {
          const r = 1 - Math.min(1, pp.t / pp.inflate);
          gp.thin = 0.9 * r * r;
          gp.rim = 0.9 * r;
          gp.core = 1.6 - 0.6 * (1 - r);
        }
      }
      if (pp && pp.phase === "swell") {
        const k2 = Math.min(1, pp.t / pp.swell);
        if (k2 < 0.32) popS = 1 - 0.09 * Math.sin(k2 / 0.32 * Math.PI * 0.5);
        else {
          const q = (k2 - 0.32) / 0.68;
          popS = 0.91 + 0.41 * q * q * (3 - 2 * q);
        }
      } else if (pp && pp.phase === "inflate") {
        const k2 = Math.min(1, pp.t / pp.inflate);
        popS = 0.1 + 0.9 * backOut(smooth(k2) * 0.6 + k2 * 0.4);
      }
      const sy = 1 + spring.s, sx = 1 - 0.55 * spring.s;
      const stretch = 1 + spring.h;
      const ps = (0.55 + 0.45 * ap) * popS;
      squash.scaling.set(sx * stretch * ps, sy * (1 - 0.5 * spring.h) * ps, sx * (1 - 0.3 * spring.h) * ps);
      const spinTarget = st.charging ? 5 + 30 * cg : 0;
      this.spin += (spinTarget - this.spin) * Math.min(1, rdt * (st.charging ? 4 : 3));
      spin.rotation.z -= dirOf(st) * this.spin * rdt;
      {
        const R0 = radius || 0.34;
        if (st.grounded || this._rollW === void 0) this._rollW = (st.vx || 0) / R0;
        else this._rollW *= Math.exp(-0.25 * rdt);
        if (!st.alive) this._rollW = 0;
        spin.rotation.z -= this._rollW * rdt;
        this.rollW = this._rollW;
      }
      this.vibe += ((st.charging ? 1 : 0) - this.vibe) * Math.min(1, rdt * 8);
      const vib = 0.01 * this.vibe * (0.35 + cg);
      squash.position.set(Math.sin(T * 83) * vib, Math.sin(T * 97 + 1) * vib * 0.7 - this.sink, 0);
      const ballX = hp.x + squash.position.x, ballY = hp.y + squash.position.y, ballZ = hp.z;
      const ballR = radius * Math.max(squash.scaling.x, squash.scaling.y, squash.scaling.z);
      const putClear = (m, x, y, z, s) => {
        const dx = x - ballX, dy = y - ballY, dz = z - ballZ, d = Math.hypot(dx, dy, dz), need = ballR + s + SPRITE_GAP;
        const k2 = d < need ? need / Math.max(d, 1e-4) : 1;
        m.position.set(ballX + dx * k2, ballY + dy * k2, ballZ + dz * k2);
      };
      if (scene.activeCamera) scene.activeCamera.getDirectionToRef(B.Axis.Z, camFwd);
      const nX = -camFwd.x, nY = -camFwd.y, nZ = -camFwd.z;
      const ballFront = radius * Math.hypot(squash.scaling.x * nX, squash.scaling.y * nY, squash.scaling.z * nZ) + SPRITE_GAP;
      const putFront = (m, x, y, z) => {
        const t = (x - ballX) * nX + (y - ballY) * nY + (z - ballZ) * nZ, k2 = t < ballFront ? ballFront - t : 0;
        m.position.set(x + nX * k2, y + nY * k2, z + nZ * k2);
      };
      const full = st.charging && cg >= 1;
      if (full && !wasFull) {
        flash = this.softFx ? 0.25 : 1;
        this.flashes++;
        this.onChargeFull?.();
      }
      wasFull = full;
      flash = Math.max(0, flash - rdt * 2.2);
      const glow = 0.3 + 0.5 * cg + (st.dash > 0 ? 0.45 : 0) + 0.6 * flash;
      body.emissiveColor.set(0 + glow * 0.03, 0.05 + glow * 0.12, 0.26 + glow * 0.28);
      glass?.update(rdt, st, { flash, bored: this.bored, eyes: this.eyes, appear: ap });
      halo.position.set(hp.x, hp.y, HALO_Z);
      const hs = 1.4 + 0.4 * cg + (st.dash > 0 ? 0.3 : 0) + 0.5 * flash;
      halo.scaling.set(hs * HALO_K, hs * HALO_K, 1);
      {
        const want = !glass && this.magic !== false && st.alive && !faceRoot.isEnabled(), pul = 0.5 + 0.5 * Math.sin(T * 3.1) * Math.sin(T * 1.7 + 1);
        this._coreK = (this._coreK ?? 1) + ((want ? 1 : 0) - (this._coreK ?? 1)) * Math.min(1, rdt * (want ? 2.2 : 9));
        const on = this._coreK > 0.01, ck = this._coreK * this._coreK * (3 - 2 * this._coreK);
        coreFx.setEnabled(on);
        glassFx.setEnabled(on);
        if (on) {
          const cs = 0.5 + 0.08 * pul + 0.12 * cg + 0.1 * flash;
          putFront(coreFx, hp.x, hp.y, -0.37);
          coreFx.scaling.set(cs, cs, 1);
          coreFx.visibility = Math.min(1, (0.38 + 0.2 * pul + 0.25 * cg + 0.3 * flash) * ap) * ck;
          putFront(glassFx, hp.x - 0.13, hp.y + 0.14, -0.38);
          glassFx.scaling.set(0.24, 0.13, 1);
          glassFx.rotation.z = 0.7;
          glassFx.visibility = 0.55 * ap * ck;
        }
      }
      const dashing = st.dash > 0, calmIdle = st.idle > 2;
      {
        const E = energy.E, on = st.alive && !faceRoot.isEnabled() && !(pp && pp.phase), sp0 = Math.min(1, Math.abs(st.vx) / 8), lk = this.lowFx ? 0.5 : 1;
        E.dt = rdt;
        E.T = T;
        E.bx = ballX;
        E.by = ballY;
        E.vx = st.vx;
        E.dir = Math.abs(st.vx) > 0.3 ? Math.sign(st.vx) : dirOf(st);
        E.cg = cg;
        E.soft = !!this.softFx;
        E.vis = Math.min(1, ap) * (st.alive ? 1 : 0);
        if (on) {
          if (!energy.ps.isStarted()) energy.ps.start();
          energy.emit(0, take("en0", (calmIdle ? 1.2 : 2 + 4 * sp0 + (dashing ? 4 : 0)) * lk * rdt));
          if (st.charging && cg > 0.02) energy.emit(1, take("en1", (3 + 7 * cg) * lk * rdt));
          if (flash > 0.9 && !this._enFull) energy.emit(2, Math.round(5 * lk));
          if (dashing && !this._enDash) energy.emit(3, Math.round(6 * lk));
          this._twAt = (this._twAt ?? 1.5) - rdt;
          if (this._twAt <= 0 && !this.lowFx) {
            this._twAt = (st.charging || dashing ? 0.3 : 5) * (0.7 + 0.8 * Math.random()) / (1 + 2 * cg);
            window.GameAudio?.magic?.(Math.min(1, 0.2 + 0.6 * cg + 0.4 * sp0 + flash));
          }
        } else E.q.length = 0;
        this._enFull = flash > 0.9;
        this._enDash = dashing;
        energy.ps.manualEmitCount = E.q.length;
        this.sparksVisible = on ? 1 : 0;
        this.energyLive = E.live;
      }
      halo.visibility = st.alive ? Math.min(1, (0.26 + 0.25 * cg + (st.dash > 0 ? 0.1 : 0) + 0.3 * flash) * ap) : 0;
      this.trailCount = trailSamples.length;
      for (let i = 0; i < TRAIL; i++) {
        const m = trailMeshes[i], s = trailSamples[trailSamples.length - 1 - i];
        if (!s) {
          m.setEnabled(false);
          continue;
        }
        const f = 1 - s.age / 0.5;
        m.setEnabled(true);
        m.position.set(s.x, s.y, 0.12);
        m.scaling.setAll((0.18 + 0.4 * f) * (i % 3 === 0 ? 0.6 : 1));
        m.visibility = Math.min(1, Math.max(0, f * 1.1)) * (i % 3 === 0 ? 0.5 : 0.8);
      }
      dashFade += ((dashing && !this.lowFx && st.alive ? 1 : 0) - dashFade) * Math.min(1, rdt * (dashing ? 14 : 5));
      for (let i = 0; i < LINES; i++) {
        const m = lineMeshes[i];
        if (dashFade < 0.02) {
          m.setEnabled(false);
          continue;
        }
        const rate = 1.6 + 0.9 * (i * 0.61 % 1), ph = T * rate + i * 0.37, cyc2 = Math.floor(ph), p = ph - cyc2;
        const h1 = Math.sin((i + 1) * 12.9898 + cyc2 * 78.233) * 43758.5453, r1 = h1 - Math.floor(h1);
        const h2 = Math.sin((i + 1) * 39.346 + cyc2 * 11.135) * 24634.6345, r2 = h2 - Math.floor(h2);
        const len = 0.55 + 0.6 * r1, env = Math.sin(Math.PI * p);
        m.setEnabled(true);
        m.position.set(hp.x - heroDir * (0.34 + len * 0.5 + p * 0.7), hp.y + (r2 - 0.5) * 0.62, 0.15 + i * 1e-3);
        m.scaling.set(heroDir * len * (0.7 + 0.3 * env), 0.11, 1);
        m.visibility = env * env * dashFade;
      }
      for (const p of dust) {
        if (p.life <= 0) {
          if (p.isEnabled()) p.setEnabled(false);
          continue;
        }
        p.setEnabled(true);
        const f = p.life / p.maxLife;
        p.scaling.setAll(p.size * (0.7 + 1.3 * (1 - f)));
        p.visibility = Math.pow(f, 0.8) * 0.55;
      }
      if (burst.t >= 0) {
        burst.t += rdt;
        const bt = burst.t, dur = 0.9;
        const e1 = 1 - Math.pow(1 - Math.min(1, bt / 0.3), 3), t2 = bt - 0.06, e2 = t2 > 0 ? 1 - Math.pow(1 - Math.min(1, t2 / 0.72), 2.4) : 0;
        burstRing.setEnabled(bt < 0.32);
        burstRing.position.set(burst.x, burst.y, 0.1);
        burstRing.scaling.setAll(0.55 + 2 * e1);
        burstRing.visibility = Math.max(0, 1 - bt / 0.32);
        burstRing2.setEnabled(t2 > 0 && t2 < 0.72);
        burstRing2.position.set(burst.x, burst.y, 0.11);
        burstRing2.scaling.setAll(0.7 + 4.2 * e2);
        burstRing2.visibility = t2 > 0 ? 0.55 * Math.pow(Math.max(0, 1 - t2 / 0.72), 1.5) : 0;
        const fk = bt < 0.07 ? bt / 0.07 : Math.max(0, 1 - (bt - 0.07) / 0.27);
        burstFlash.setEnabled(bt < 0.34);
        burstFlash.position.set(burst.x, burst.y, 0.12);
        burstFlash.scaling.setAll(0.7 + 1.5 * Math.min(1, bt / 0.14));
        burstFlash.visibility = fk * fk * (3 - 2 * fk) * 0.9;
        for (const q of shards) {
          const u = bt / q.life;
          if (!q.on || u >= 1) {
            if (q.isEnabled()) q.setEnabled(false);
            continue;
          }
          const kd = Math.exp(-3 * rdt);
          q.vx *= kd;
          q.vy = q.vy * kd - 5.5 * rdt;
          q.position.x += q.vx * rdt;
          q.position.y += q.vy * rdt;
          q.rotation.z += q.w * rdt;
          q.scaling.setAll(q.size * (0.75 + 0.45 * Math.min(1, bt / 0.05)) * (1 - 0.4 * u * u));
          q.visibility = Math.min(1, bt / 0.025) * (u < 0.45 ? 1 : 1 - ((u - 0.45) / 0.55) ** 1.5);
          if (!q.isEnabled()) q.setEnabled(true);
        }
        {
          const ru = bt / 0.16, e = 1 - (1 - Math.min(1, ru)) ** 2.2, on = ru < 1 && !this.lowFx;
          for (const q of rays) {
            if (q.isEnabled() !== on) q.setEnabled(on);
            if (!on) continue;
            const rr = radius * (1 + 2.3 * e) + q.len * 0.3;
            q.position.set(burst.x + Math.cos(q.a) * rr, burst.y + Math.sin(q.a) * rr, -0.08);
            q.scaling.set(q.len * (0.35 + 0.9 * Math.sin(Math.PI * Math.min(1, ru * 1.1))), 0.075 * (1 - 0.5 * e), 1);
            q.visibility = 1 - e * e * e;
          }
        }
        const fly = pp && pp.phase === "fly" && pp.fx !== void 0, fx = fly ? pp.fx : burst.x, fy = fly ? pp.fy : burst.y;
        for (const d of drops) {
          if (d.gone) {
            if (d.isEnabled()) d.setEnabled(false);
            continue;
          }
          const u = bt / d.life;
          if (u >= 1) {
            d.gone = true;
            d.setEnabled(false);
            continue;
          }
          if (d.bub) {
            const kd = Math.exp(-3.4 * rdt);
            d.vx *= kd;
            d.vy = d.vy * kd + 0.55 * rdt;
            d.position.x += d.vx * rdt + Math.sin(bt * 5 + d.ph) * 0.12 * rdt;
            d.position.y += d.vy * rdt;
            const grow = Math.min(1, bt / 0.08), end = u > 0.82 ? (u - 0.82) / 0.18 : 0;
            d.scaling.setAll(d.size * (0.5 + 0.5 * grow) * (1 + 0.35 * end));
            d.visibility = (0.72 + 0.28 * Math.sin(bt * 17 + d.ph)) * (1 - end * end) * Math.min(1, bt / 0.04);
          } else {
            const kd = Math.exp(-5.5 * rdt);
            d.vx *= kd;
            d.vy *= kd;
            if (bt > 0.2) {
              const dx = fx - d.position.x, dy = fy - d.position.y, dl = Math.hypot(dx, dy) || 1, pull = Math.min(60, 26 * (bt - 0.2) / 0.2);
              d.vx += (dx / dl * pull - dy / dl * pull * 0.35) * rdt;
              d.vy += (dy / dl * pull + dx / dl * pull * 0.35) * rdt;
              if (dl < 0.14) {
                d.gone = true;
                d.setEnabled(false);
                continue;
              }
            }
            d.position.x += d.vx * rdt;
            d.position.y += d.vy * rdt;
            d.scaling.setAll(d.size * (1 - 0.5 * u));
            d.visibility = Math.min(1, bt / 0.03) * (1 - u * u) * (0.8 + 0.2 * Math.sin(bt * 30 + d.ph));
          }
          if (!d.isEnabled()) d.setEnabled(true);
        }
        if (bt >= dur) {
          burst.t = -1;
          burstRing.setEnabled(false);
          burstRing2.setEnabled(false);
          burstFlash.setEnabled(false);
          for (const d of drops) d.setEnabled(false);
          for (const q of shards) q.setEnabled(false);
          for (const q of rays) q.setEnabled(false);
        }
      }
      {
        const fly = !!(pp && pp.phase === "fly"), inf = !!(pp && pp.phase === "inflate");
        let vis = 0, size = 1, fx = hp.x, fy = hp.y;
        if (fly) {
          const k2 = pp.k || 0;
          vis = Math.min(1, 0.5 + k2 * 6);
          size = 1 + 0.5 * Math.max(0, 1 - k2 / 0.15);
          fx = pp.fx;
          fy = pp.fy;
        } else if (inf) {
          const k2 = Math.min(1, pp.t / pp.inflate), r = 1 - k2;
          vis = r * r;
          size = 1 + 1.4 * k2;
        }
        const on = vis > 0.01, pul = 1 + 0.12 * Math.sin(T * 18);
        if (popCore.isEnabled() !== on) popCore.setEnabled(on);
        if (popGlow.isEnabled() !== (on && !this.lowFx)) popGlow.setEnabled(on && !this.lowFx);
        if (on) {
          popCore.position.set(fx, fy, -0.5);
          popCore.scaling.setAll(0.2 * size * pul);
          popCore.visibility = Math.min(1, vis);
          popGlow.position.set(fx, fy, -0.48);
          popGlow.scaling.setAll(0.85 * size * pul);
          popGlow.visibility = Math.min(1, vis) * 0.9;
        }
        if (fly && !this.lowFx) {
          popHistT += rdt;
          if (!popHist.length) popHist.push([fx, fy]);
          while (popHistT >= 1 / 60) {
            popHistT -= 1 / 60;
            popHist.unshift([fx, fy]);
            if (popHist.length > 14) popHist.pop();
          }
          popTail.forEach((m, i) => {
            const h = popHist[(i + 1) * 2];
            if (!h) {
              m.setEnabled(false);
              return;
            }
            const f = 1 - (i + 1) / (popTail.length + 1);
            m.setEnabled(true);
            m.position.set(h[0], h[1], -0.46);
            m.scaling.setAll(0.1 + 0.3 * f);
            m.visibility = 0.55 * f;
          });
        } else if (popHist.length || popHistT) {
          popHist.length = 0;
          popHistT = 0;
          for (const m of popTail) m.setEnabled(false);
        }
      }
      const armed = hp.x > FIRST_SECTION;
      const calm = armed && st.idle > 3;
      this.zoomOutK = this.wakeSlow ? ZOOM_OUT_RATE / WAKE_SLOW : ZOOM_OUT_RATE;
      const ease = (n, to, k2, A) => {
        const v = this[n], d = to - v, w = Math.sign(d), s = this[n + "V"] * w, st2 = Math.min(Math.max(Math.abs(d) * Math.min(1, rdt * k2), rdt * 0.05), (Math.max(0, s) + A * rdt) * rdt);
        if (Math.abs(d) <= st2) {
          this[n + "V"] = 0;
          this[n] = to;
        } else {
          this[n + "V"] = rdt > 0 ? w * st2 / rdt : 0;
          this[n] = v + w * st2;
        }
      };
      ease("zoom", calm ? 1 : 0, calm ? 0.45 : this.zoomOutK, calm ? 1.2 : 5);
      const bs = this.bored;
      ease("boredZoom", bs > 0 ? 1 : 0, bs > 0 ? BORED_ZOOM_IN_RATE : this.zoomOutK, bs > 0 ? 1 : 5);
      if (this.zoom < 0.02 && this.boredZoom < 0.02) this.wakeSlow = false;
      this.boredK += ((bs > 0 ? 1 : 0) - this.boredK) * Math.min(1, rdt * (bs > 0 ? 1.5 : 4));
      this.droop += ((bs === 2 ? 0.3 : bs === 1 ? 0.1 : 0) - this.droop) * Math.min(1, rdt * 1);
      const wantEyes = armed && st.idle > 5 || bs > 0 ? 1 : 0;
      this.eyes += (wantEyes - this.eyes) * Math.min(1, rdt * (wantEyes ? 2.5 : 9));
      if (this.eyes < 0.02 && !wantEyes) this.eyes = 0;
      const idleAnim = !!(st.alive && (calm || wantEyes || bs > 0));
      if (idleAnim !== this._idleAnim) {
        this._idleAnim = idleAnim;
        document.body.classList.toggle("idle-anim", idleAnim);
      }
      if (!wantEyes) this._idleT = 0;
      else this._idleT = (this._idleT || 0) + rdt;
      const cyc = this._idleT % 6;
      let gx = 0, gy = GAZE_MAX * 0.3;
      if (cyc >= 4.9 && cyc < 5.3) {
        gx = 0.01;
        gy = GAZE_MAX * 0.2;
      }
      if (bs === 1) {
        gx = 0;
        gy = GAZE_MAX * 0.3;
      }
      let gazeRate = 6;
      if (bs === 2) {
        this._lookT = (this._lookT || 0) + rdt;
        const u = this._lookT % BORED_LOOK_CYCLE, f = BORED_LOOK_CYCLE / 4.2;
        const seg = u < 0.7 * f ? 0 : u < 1.7 * f ? 1 : u < 2.8 * f ? 2 : u < 3.4 * f ? 3 : 4;
        if (seg !== this._lookSeg) {
          this._lookSeg = seg;
          if (seg === 1 || seg === 2 || seg === 3) {
            this.eyeMoves++;
            this.onEyes?.(seg);
          }
        }
        if (seg === 1) {
          gx = -GAZE_MAX;
          gy = GAZE_MAX * 0.8;
        } else if (seg === 2) {
          gx = GAZE_MAX;
          gy = GAZE_MAX * 0.8;
        } else {
          gx = 0;
          gy = GAZE_MAX * 0.3;
        }
        gazeRate = 7;
      }
      let gl = Math.hypot(this._gx || 0, this._gy || 0);
      this._gx = (this._gx || 0) + (gx - (this._gx || 0)) * Math.min(1, rdt * gazeRate);
      this._gy = (this._gy || 0) + (gy - (this._gy || 0)) * Math.min(1, rdt * gazeRate);
      gl = Math.hypot(this._gx, this._gy);
      const k = gl > GAZE_MAX ? GAZE_MAX / gl : 1;
      gaze.position.set(this._gx * k, this._gy * k, 0);
      this.gazeOffset = gl * k;
      this.pupilExtent = (Math.hypot(this._gx * k, this._gy * k + 2e-3) + PUPIL_D / 2) / EYE_R;
      this.gazeMax = GAZE_MAX;
      const wob = Math.sin(this._idleT * 1.7);
      faceRoot.rotation.z = (-0.07 + 0.025 * wob) * this.eyes * (1 - 0.7 * this.boredK);
      faceRoot.rotation.y = -BORED_TURN * this.boredK;
      const browY = [0.19 + (0.05 + 8e-3 * wob), 0.19 - 6e-3 + 4e-3 * Math.sin(this._idleT * 1.3 + 1)];
      const browRot = [0.2 + 0.04 * wob, 0.26 - 0.03 * wob];
      brows.forEach((b, i) => {
        b.root.position.y = 0.19 + (browY[i] - 0.19) * this.eyes * (1 - 0.6 * this.boredK) - 0.012 * this.boredK;
        b.root.rotation.z = browRot[i] * this.eyes;
      });
      this._blinkIn = (this._blinkIn ?? 2.5) - rdt;
      if (wantEyes && this.eyes > 0.9 && this._blinkIn <= 0 && !this.blinking) {
        this.blinking = true;
        this._blinkT = 0;
        this.blinks++;
        this.onBlink?.();
      }
      let lid = 1;
      if (this.blinking) {
        this._blinkT += rdt;
        const bd = bs > 0 ? BORED_BLINK_SEC : 0.22;
        lid = Math.max(0.03, 1 - Math.sin(Math.PI * Math.min(1, this._blinkT / bd)));
        if (this._blinkT >= bd) {
          this.blinking = false;
          if (bs > 0 && !this._dbl) {
            this._dbl = true;
            this._blinkIn = BORED_DOUBLE_GAP;
          } else {
            this._dbl = false;
            this._blinkIn = bs > 0 ? BORED_BLINK_EVERY[0] + Math.random() * BORED_BLINK_EVERY[1] : 2.2 + Math.random() * 2;
          }
        }
      }
      lid *= 1 - this.droop;
      const open = this.eyes;
      faceRoot.setEnabled(open > 0.02);
      eyesRoot.scaling.set(1, Math.max(1e-3, open * lid), 1);
      mouthRoot.scaling.setAll(Math.max(1e-3, open));
      for (const b of brows) b.root.scaling.setAll(Math.max(1e-3, open));
    },
    get armed() {
      return actor.position.x > FIRST_SECTION;
    },
    get eyesVisible() {
      return faceRoot.isEnabled();
    },
    squashScale: () => ({ x: squash.scaling.x, y: squash.scaling.y })
  };
  if (glass) {
    const k0 = hero.kick;
    hero.kick = function(type, power = 1, side = 1) {
      glass.kick(type, power, side);
      return k0.apply(this, arguments);
    };
  }
  return hero;
};
