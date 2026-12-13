"use strict";
window.courseEdgeZ = (x) => -1.6 + 0.18 * Math.sin(0.9 * x) + 0.1 * Math.sin(2.3 * x + 1) + 0.05 * Math.sin(5.1 * x);
window.decorateCourse = function({ B, scene, groundHeight, shell, actor, breakables, checkpoints, finish, span }) {
  const V = B.Vector3;
  {
    const sunL = scene.getLightByName("late-morning-sun"), fillL = scene.getLightByName("camera-fill");
    if (sunL) {
      sunL.diffuse = new B.Color3(1, 0.93, 0.8);
      sunL.intensity = 0.95;
    }
    if (fillL) {
      fillL.diffuse = new B.Color3(0.66, 0.8, 1);
    }
  }
  const mat = (name, color, emissive = 0) => {
    const m = new B.StandardMaterial(name, scene);
    m.diffuseColor = new B.Color3(...color);
    m.specularColor = new B.Color3(0.08, 0.08, 0.08);
    if (emissive) m.emissiveColor = new B.Color3(color[0] * emissive, color[1] * emissive, color[2] * emissive);
    return m;
  };
  const materials = {
    grass: mat("course-grass-paint", [0.69, 0.79, 0.4]),
    path: mat("course-path-paint", [0.82, 0.7, 0.46]),
    earth: mat("cutaway-earth", [0.48, 0.31, 0.21]),
    earthLight: mat("cutaway-earth-light", [0.61, 0.4, 0.25]),
    earthDark: mat("cutaway-earth-shadow", [0.34, 0.23, 0.18]),
    stone: mat("cutaway-stone", [0.53, 0.55, 0.48]),
    stoneLight: mat("cutaway-stone-light", [0.7, 0.68, 0.56]),
    wood: mat("crate-wood", [0.46, 0.31, 0.19]),
    woodLight: mat("crate-wood-light", [0.62, 0.45, 0.28]),
    woodDark: mat("crate-wood-shadow", [0.35, 0.2, 0.12]),
    strawLight: mat("crate-straw-light", [0.78, 0.64, 0.36]),
    strawDark: mat("crate-straw-dark", [0.5, 0.38, 0.19]),
    twine: mat("crate-twine", [0.38, 0.27, 0.14]),
    pole: mat("flag-pole", [0.31, 0.24, 0.16]),
    pennant: mat("flag-pennant", [0.52, 0.3, 0.2]),
    teal: mat("flag-teal", [0.13, 0.53, 0.54]),
    white: mat("ball-eye-white", [0.99, 0.97, 0.82]),
    pupil: mat("ball-pupil", [0.08, 0.17, 0.18]),
    glint: mat("ball-eye-glint", [1, 1, 1], 0.25),
    green: mat("ball-green", [0.12, 0.73, 0.34]),
    greenLight: mat("ball-green-light", [0.35, 0.91, 0.49]),
    shadow: mat("ball-contact-shadow", [0.1, 0.16, 0.13])
  };
  const setDecor = (mesh) => {
    mesh.isPickable = false;
    mesh.checkCollisions = false;
    mesh.metadata = { ...mesh.metadata || {}, decoration: true };
    return mesh;
  };
  const box = (name, size, position, material, parent = null) => {
    const m = setDecor(new B.Mesh(name, scene)), g = roundedBoxData(size.width, size.height, size.depth, Math.min(0.03, Math.min(size.width, size.height, size.depth) * 0.42)), vd = new B.VertexData();
    vd.positions = g.pos;
    vd.normals = g.nor;
    vd.indices = g.idx;
    vd.applyToMesh(m);
    m.material = material;
    m.position.copyFrom(position);
    if (parent) m.parent = parent;
    return m;
  };
  const sphere = (name, diameter, position, material, parent = null, scaling = null) => {
    const m = setDecor(B.MeshBuilder.CreateSphere(name, { diameter, segments: 12 }, scene));
    m.material = material;
    m.position.copyFrom(position);
    if (scaling) m.scaling.copyFrom(scaling);
    if (parent) m.parent = parent;
    return m;
  };
  const XL = -8, X1o = span + 9;
  let zone = 0;
  const zs = (x0 = X0) => {
    zone = x0 < XL ? 1 : x0 >= X1o ? 2 : 0;
    return x0;
  };
  const zn = (x, d) => {
    const nx = x + d;
    if (zone === 1) {
      if (nx >= XL) {
        zone = 0;
        return XL;
      }
      return nx;
    }
    if (zone === 0 && nx >= X1o) zone = 2;
    if (zone === 2 && nx >= X1) zone = 0;
    return nx;
  };
  const mkRng = (sm, sl, sr) => {
    const st = [sm, sl, sr === void 0 ? (sl ^ 2654435769) >>> 0 : sr];
    const f = () => {
      const k = zone;
      st[k] = Math.imul(st[k], 1664525) + 1013904223 >>> 0;
      return st[k] / 4294967296;
    };
    f.get = () => st[0];
    f.set = (v) => {
      st[0] = v;
    };
    return f;
  };
  const random = mkRng(16921, 729683222);
  const ARC0 = -60, ARCS = 0.1, arcTab = [0];
  for (let x = ARC0; x < 260; x += ARCS) {
    const dy = groundHeight(x + ARCS) - groundHeight(x);
    arcTab.push(arcTab[arcTab.length - 1] + Math.sqrt(ARCS * ARCS + dy * dy));
  }
  const arcX = (x) => {
    const f = Math.max(0, Math.min(arcTab.length - 1.001, (x - ARC0) / ARCS)), i = f | 0;
    return arcTab[i] + (arcTab[i + 1] - arcTab[i]) * (f - i) + ARC0;
  };
  const zArc = (z, y, x) => z + 0.45 * (y - groundHeight(x));
  function paintSurface(mesh, colors, vertical, blades = null) {
    const size = 256;
    const texture = new B.DynamicTexture(mesh.name + "-gouache", size, scene, true);
    const ctx = texture.getContext();
    ctx.fillStyle = colors[0];
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 2600; ++i) {
      const x = random() * size, y = random() * size;
      const wide = i < 340;
      const width2 = wide ? 5 + 16 * random() : 1 + 4 * random();
      const height = wide ? 2 + 6 * random() : 0.6 + 1.5 * random();
      const angle = (random() - 0.5) * 0.5;
      ctx.fillStyle = colors[1 + i % (colors.length - 1)];
      ctx.globalAlpha = wide ? 0.18 : 0.4;
      for (const xx of [x, x + (x < size / 2 ? size : -size)]) {
        for (const yy of [y, y + (y < size / 2 ? size : -size)]) {
          ctx.beginPath();
          ctx.ellipse(xx, yy, width2, height, angle, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    if (blades) {
      let sb = 7771 + mesh.name.length * 131;
      const rb = () => {
        sb = Math.imul(sb, 1664525) + 1013904223 >>> 0;
        return sb / 4294967296;
      };
      ctx.lineCap = "round";
      for (let i = 0; i < blades.n; i++) {
        const x = rb() * size, y = rb() * size, L = 2 + rb() * 5, a = (rb() - 0.5) * 0.9, dk = rb() < 0.55;
        ctx.strokeStyle = dk ? blades.dark[rb() * blades.dark.length | 0] : blades.light[rb() * blades.light.length | 0];
        ctx.globalAlpha = dk ? 0.45 : 0.32;
        ctx.lineWidth = 0.7 + rb() * 0.9;
        for (const xx of [x, x + (x < size / 2 ? size : -size)]) for (const yy of [y, y + (y < size / 2 ? size : -size)]) {
          ctx.beginPath();
          ctx.moveTo(xx, yy);
          ctx.quadraticCurveTo(xx + Math.sin(a) * L * 0.3, yy - L * 0.5, xx + Math.sin(a) * L, yy - L * Math.cos(a));
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }
    texture.update();
    texture.wrapU = texture.wrapV = B.Texture.WRAP_ADDRESSMODE;
    mesh.material.diffuseTexture = texture;
    mesh.material.diffuseColor = new B.Color3(0.87, 0.88, 0.85);
    mesh.material.specularColor = B.Color3.Black();
    const pos = mesh.getVerticesData(B.VertexBuffer.PositionKind);
    const uv = [];
    for (let i = 0; i < pos.length; i += 3) {
      uv.push(arcX(pos[i]) / 3, (vertical ? pos[i + 1] : zArc(pos[i + 2], pos[i + 1], pos[i])) / 3);
    }
    mesh.setVerticesData(B.VertexBuffer.UVKind, uv);
  }
  const ground = scene.getMeshByName("meadow");
  paintSurface(ground, ["#7f9449", "#5f7738", "#98a253", "#68832f"], false, { n: 5200, dark: ["#3e5a24", "#4a6a2a", "#35502a"], light: ["#9fb35a", "#b4b866", "#8daa55"] });
  const grass = scene.getMeshByName("pasture");
  paintSurface(grass, ["#76894a", "#5e7537", "#87924f"], false, { n: 5200, dark: ["#3e5a24", "#4a6a2a", "#35502a"], light: ["#9fb35a", "#b4b866", "#8daa55"] });
  for (const n of ["earth", "turf"]) scene.getMeshByName(n)?.setEnabled(false);
  for (const m of [ground, grass]) m.alwaysSelectAsActiveMesh = true;
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const smooth = (e0, e1, x) => {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };
  const width = (x) => 0.73 + 0.15 * Math.sin(x * 1.28) + 0.08 * Math.cos(x * 0.82);
  const X0 = -48, X1 = Math.max(X1o, window.MPLevelExtent ? window.MPLevelExtent.nearRight : X1o);
  const earthC = hex("#dcc392"), gravelC = hex("#c4bba3"), boardBed = hex("#5c4a33"), dryC = hex("#e6cf9c");
  const boards = [[60, 72], [140, 152]];
  const LEAF = [156, 164], leafGround = hex("#a58e55");
  function surfaceAt(x) {
    let c = earthC;
    c = mix(c, gravelC, smooth(20, 24, x) * (1 - smooth(48, 52, x)));
    c = mix(c, dryC, smooth(72, 76, x) * (1 - smooth(106, 110, x)));
    c = mix(c, gravelC, smooth(110, 114, x) * (1 - smooth(136, 140, x)));
    for (const [a, b] of boards) c = mix(c, boardBed, smooth(a - 0.15, a + 0.1, x) * (1 - smooth(b - 0.1, b + 0.15, x)));
    c = mix(c, leafGround, smooth(LEAF[0] - 2, LEAF[0], x) * (1 - smooth(LEAF[1], LEAF[1] + 2, x)) * 0.8);
    return c;
  }
  const isGravel = (x) => x > 22 && x < 50 || x > 112 && x < 138;
  const isBoard = (x) => boards.some(([a, b]) => x > a - 0.2 && x < b + 0.2);
  const onWood = (x, z, m) => boards.some(([a, b]) => x > a - 0.21 - m && x < b + m && Math.abs(z) < width(x) + 0.19 + m);
  const _dum = { pos: [], idx: [], col: [], uv: [] };
  const _bdumL = { pos: [], idx: [], col: [] };
  let owOff = false;
  const pathCells = /* @__PURE__ */ new Set(), PC = 0.2, pkey = (x, z) => Math.round(x / PC) + "," + Math.round(z / PC);
  for (const P of window.alpsPaths || []) for (let i = 0; i + 1 < P.length; i++) {
    const [x0, z0] = P[i], [x1, z1] = P[i + 1], L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / 0.08));
    for (let k = 0; k <= n; k++) {
      const x = x0 + (x1 - x0) * k / n, z = z0 + (z1 - z0) * k / n;
      for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) if ((a * PC) ** 2 + (c * PC) ** 2 <= 0.34 ** 2) pathCells.add(pkey(x + a * PC, z + c * PC));
    }
  }
  const onHousePath = (x, z) => z > width(x) - 0.05 && pathCells.has(pkey(x, z));
  const pathMouths = (window.alpsPaths || []).map((P) => P[P.length - 1][0]);
  const mouthAt = (x) => pathMouths.reduce((m, mx) => Math.max(m, 1 - smooth(0.22, 0.5, Math.abs(x - mx))), 0);
  const ow = (buf, x, z, m = 0.12) => {
    if (owOff || !onWood(x, z, m) && !onHousePath(x, z)) return buf;
    _dum.pos.length = _dum.idx.length = _dum.col.length = _dum.uv.length = 0;
    return _dum;
  };
  const underBoards = (x) => boards.reduce((m, [a, b]) => Math.max(m, smooth(a - 0.15, a + 0.05, x) * (1 - smooth(b - 0.05, b + 0.15, x))), 0);
  const US = [-1, -0.8, -0.55, -0.28, 0, 0.28, 0.55, 0.8, 1];
  const grassEdge = hex("#8fa652");
  const hn = (x, k) => {
    const t = Math.sin(x * 127.1 + k * 311.7) * 43758.5453;
    return t - Math.floor(t);
  };
  const edgeNoise = (x, k) => 0.09 * (hn(x, k) - 0.5) + 0.07 * Math.sin(x * 2.3 + k * 1.7) * Math.sin(x * 0.9 + k);
  const pathLines = US.map((u) => {
    const line = [], col = [];
    for (let x = X0; x <= X1; x += 0.25) {
      const w = width(x), au = Math.abs(u), en = au > 0.9 ? edgeNoise(x, u) : au > 0.7 ? 0.4 * edgeNoise(x, u) : 0;
      line.push(new V(x, groundHeight(x) + 0.014 - 0.03 * au ** 4 - 8e-3 * underBoards(x), u * w + en));
      let c = surfaceAt(x);
      const n = 0.93 + 0.07 * Math.sin(x * 2.3 + u * 5) + 0.04 * Math.sin(x * 0.7 - u * 3);
      c = c.map((v) => v * n * (1 + 0.07 * (1 - smooth(0, 0.5, au))));
      c = c.map((v) => v * (1 - 0.2 * smooth(0.55, 1, au)));
      c = mix(c, grassEdge, smooth(0.86, 1, au) * 0.65 * (u > 0 ? 1 - 0.85 * mouthAt(x) : 1));
      col.push(c);
    }
    return { line, col };
  });
  const path = setDecor(B.MeshBuilder.CreateRibbon("painted-track", { pathArray: pathLines.map((p) => p.line), sideOrientation: B.Mesh.DOUBLESIDE }, scene));
  path.material = materials.path;
  paintSurface(path, ["#f4efe2", "#dcd6c4", "#fffaf0", "#e6dfcc"], false);
  path.material.diffuseColor = new B.Color3(1, 1, 1);
  {
    const cols = [];
    for (const p of pathLines) for (const c of p.col) cols.push(c[0], c[1], c[2], 1);
    path.setVerticesData(B.VertexBuffer.ColorKind, cols.concat(cols));
    path.useVertexColors = true;
  }
  path.alwaysSelectAsActiveMesh = true;
  const vergeRows = [[1, "#7c9744"], [1.18, "#8ca651"], [1.5, "#859c4d"]];
  const vergeMat = mat("verge-edge", [1, 1, 1]);
  for (const sd of [-1, 1]) {
    const nv = Math.ceil((X1 - X0) / 0.25) + 1;
    const verge = setDecor(B.MeshBuilder.CreateRibbon("path-verge" + (sd < 0 ? "-front" : "-back"), {
      pathArray: (() => {
        const rows = vergeRows.map(() => []);
        for (let i = 0; i < nv; i++) {
          const x = X0 + i * 0.25, w = width(x);
          let prev = 0;
          vergeRows.forEach(([k], ri) => {
            let z = w * k + (ri === 0 ? 0 : ri === 1 ? 1.4 : 2.6) * edgeNoise(x, sd * 3 + ri);
            if (ri > 0) z = Math.max(z, prev + 0.4 * w * (k - vergeRows[ri - 1][0]));
            prev = z;
            rows[ri].push(new V(x, groundHeight(x) + 8e-3, sd * z));
          });
        }
        return rows;
      })(),
      sideOrientation: B.Mesh.DOUBLESIDE
    }, scene));
    verge.material = vergeMat;
    const cols = [], dark = hex("#6f8f3c");
    vergeRows.forEach(([, h], ri) => {
      for (let i = 0; i < nv; i++) {
        const x = X0 + i * 0.25, c = hex(h), k = 0.94 + 0.08 * Math.sin(i * 0.9), br = ri === 0 ? 0 : smooth(0.35, 0.8, 0.5 + 0.5 * Math.sin(x * 1.9 + sd * 2 + ri) * Math.sin(x * 0.67 + ri * 3)) * (ri === 1 ? 0.75 : 0.55);
        const m = mix(c, dark, br);
        cols.push(m[0] * k, m[1] * k, m[2] * k, 1);
      }
    });
    verge.setVerticesData(B.VertexBuffer.ColorKind, cols.concat(cols));
    verge.useVertexColors = true;
    verge.alwaysSelectAsActiveMesh = true;
  }
  const edgeZ = window.courseEdgeZ;
  const slopeKeys = [
    [-1.6, 0, "#8ba74f", 1],
    [-1.95, 0.22, "#7a9a45", 0.6],
    [-2.7, 0.95, "#698b3e", 0.3],
    [-3.8, 2, "#5c7e39", 0.1],
    [-5.4, 3.5, "#5c7f39", 0],
    [-8, 6, "#527238", 0],
    [-16, 15, "#486432", 0],
    [-40, 40, "#3f582c", 0]
  ];
  const slopeRows = [];
  for (let i = 0; i < slopeKeys.length - 1; i++) {
    const [z0, d0, h0, k0] = slopeKeys[i], [z1, d1, h1, k1] = slopeKeys[i + 1], n = Math.max(1, Math.round(Math.abs(z1 - z0) / (i < 4 ? 0.9 : 2.5)));
    for (let j = 0; j < n; j++) {
      const t = j / n;
      slopeRows.push([z0 + (z1 - z0) * t, d0 + (d1 - d0) * t, mix(hex(h0), hex(h1), t), k0 + (k1 - k0) * t]);
    }
  }
  {
    const [z, d, h, k] = slopeKeys[slopeKeys.length - 1];
    slopeRows.push([z, d, hex(h), k]);
  }
  const rowZ = (r, x) => r[0] + (edgeZ(x) + 1.6) * r[3];
  const slopeD = (x, z) => {
    if (z >= rowZ(slopeRows[0], x)) return 0;
    let prev = slopeRows[0];
    for (let i = 1; i < slopeRows.length; i++) {
      const r = slopeRows[i], zp = rowZ(prev, x), zr = rowZ(r, x);
      if (z >= zr) return prev[1] + (r[1] - prev[1]) * (z - zp) / (zr - zp);
      prev = r;
    }
    return slopeRows[slopeRows.length - 1][1];
  };
  const slopePts = [-78, -68, -58];
  for (let x = -48; x < 200; x += 0.25) slopePts.push(x);
  slopePts.push(200, 212, 224);
  const skirtRow = [slopeKeys[0][0] + 0.25, 0.03, hex(slopeKeys[0][2]), 1];
  const slopeAll = [skirtRow, ...slopeRows];
  const slope = setDecor(B.MeshBuilder.CreateRibbon("slope", { pathArray: slopeAll.map((r) => slopePts.map((x) => new V(x, groundHeight(x) - r[1], rowZ(r, x)))), sideOrientation: B.Mesh.DOUBLESIDE }, scene));
  slope.material = mat("slope-grass", [1, 1, 1]);
  paintSurface(slope, ["#7a9845", "#61803a", "#8ea952", "#566f33", "#979553"], false, { n: 5200, dark: ["#3e5a24", "#4a6a2a", "#35502a"], light: ["#9fb35a", "#b4b866", "#8daa55"] });
  slope.material.diffuseColor = new B.Color3(1, 1, 1);
  {
    const cols = [], ri = slopeAll.length;
    slopeAll.forEach((r, ir) => {
      const far = Math.min(1, ir / (ri * 0.5));
      for (const x of slopePts) {
        const n1 = Math.sin(x * 0.31 + ir * 0.55) * Math.sin(x * 0.13 - ir * 0.22), n2 = Math.sin(x * 0.83 + ir * 0.7) * Math.cos(x * 0.47 + ir * 0.3);
        const k = 0.95 + 0.07 * Math.sin(x * 0.55) * Math.cos(x * 0.21) + (0.08 + 0.12 * far) * n1 + 0.05 * far * n2;
        const warm = 0.06 * far * n1;
        const jb = 1 - smooth(0.03, 0.85, r[1]), jk = [1 + 0.85 * jb, 1 + 0.5 * jb, 1 + 1.9 * jb];
        cols.push(r[2][0] * k * (1 + warm) * jk[0], r[2][1] * k * jk[1], r[2][2] * k * (1 - warm) * jk[2], 1);
      }
    });
    slope.setVerticesData(B.VertexBuffer.ColorKind, cols.concat(cols));
    slope.useVertexColors = true;
  }
  slope.alwaysSelectAsActiveMesh = true;
  const softNormals = (m, k = 0.6) => {
    const n = m && m.getVerticesData(B.VertexBuffer.NormalKind);
    if (!n) return;
    for (let i = 0; i < n.length; i += 3) {
      const sg = n[i + 1] >= 0 ? 1 : -1, x = n[i] * (1 - k), y = n[i + 1] * (1 - k) + sg * k, z = n[i + 2] * (1 - k), l = Math.hypot(x, y, z) || 1;
      n[i] = x / l;
      n[i + 1] = y / l;
      n[i + 2] = z / l;
    }
    m.setVerticesData(B.VertexBuffer.NormalKind, n);
  };
  const worldUV = (m) => {
    const p = m.getVerticesData(B.VertexBuffer.PositionKind), uv = [];
    for (let i = 0; i < p.length; i += 3) uv.push(arcX(p[i]) / 3, zArc(p[i + 2], p[i + 1], p[i]) / 3);
    m.setVerticesData(B.VertexBuffer.UVKind, uv);
  };
  {
    const bank = scene.getMeshByName("bank");
    if (bank) {
      worldUV(bank);
      bank.alwaysSelectAsActiveMesh = true;
    }
  }
  {
    const pos = ground.getVerticesData(B.VertexBuffer.PositionKind), nv = pos.length / 3 / 2, rows = 7, per = nv / rows, rk = [1, 0.93, 0.86, 0.86, 0.93, 1, 1], cols = [];
    for (let i = 0; i < nv; i++) {
      const k = rk[Math.floor(i / per)];
      cols.push(k, k, k, 1);
    }
    ground.setVerticesData(B.VertexBuffer.ColorKind, cols.concat(cols));
    ground.useVertexColors = true;
  }
  {
    const ridge = scene.getMeshByName("far-ridge"), c = ridge && ridge.getVerticesData(B.VertexBuffer.ColorKind);
    if (c) {
      const nv = c.length / 4, last = ridge.getVerticesData(B.VertexBuffer.PositionKind);
      let zmax = -1e9;
      for (let i = 0; i < nv; i++) zmax = Math.max(zmax, last[i * 3 + 2]);
      const fog = scene.fogColor;
      for (let i = 0; i < nv; i++) {
        const z = last[i * 3 + 2];
        if (z > zmax - 0.01) {
          c[i * 4] = c[i * 4] * 0.5 + fog.r * 0.5;
          c[i * 4 + 1] = c[i * 4 + 1] * 0.5 + fog.g * 0.5;
          c[i * 4 + 2] = c[i * 4 + 2] * 0.5 + fog.b * 0.5;
        }
      }
      ridge.setVerticesData(B.VertexBuffer.ColorKind, c);
      ridge.alwaysSelectAsActiveMesh = true;
    }
  }
  {
    const pas = scene.getMeshByName("pasture");
    if (pas) {
      const pp = pas.getVerticesData(B.VertexBuffer.PositionKind), hill = window.alpsPines ? window.alpsPines.hillAt : null;
      if (hill) {
        let zmax = -1e9;
        for (let i = 0; i < pp.length; i += 3) zmax = Math.max(zmax, pp[i + 2]);
        const ZN = zmax + 0.3, t = 0.3 / 2.5;
        for (let i = 0; i < pp.length; i += 3) if (pp[i + 2] > zmax - 1e-3) {
          const x = pp[i], r11 = hill(x) + 0.15 + (11 - 8.5) * 0.02 + 0.12 * Math.sin(x * 0.23 + 11 * 0.4);
          pp[i + 1] = pp[i + 1] + (r11 - pp[i + 1]) * t + 0.02;
          pp[i + 2] = ZN;
        }
        pas.setVerticesData(B.VertexBuffer.PositionKind, pp);
        pas.refreshBoundingInfo();
      }
    }
  }
  for (const n of ["meadow", "slope", "bank", "pasture", "far-ridge", "painted-track", "path-verge-front", "path-verge-back"]) softNormals(scene.getMeshByName(n));
  const litB = { pos: [], idx: [], col: [] }, flatB = { pos: [], idx: [], col: [], uv: [] }, flatL = { pos: [], idx: [], col: [], uv: [] }, shadeB = { pos: [], idx: [], col: [] };
  const pickN = [0, 0, 0];
  const pick = () => pickN[zone]++ & 1 ? flatL : flatB;
  const litS = { pos: [], idx: [], col: [] }, litL = { pos: [], idx: [], col: [] }, litOf = (buf) => buf === flatB ? litS : buf === flatL ? litL : litB;
  const WU = 0.125, WV = 0.875;
  const tri = (b, p, c) => {
    const i = b.pos.length / 3;
    for (let k = 0; k < 3; k++) {
      b.pos.push(...p[k]);
      b.col.push(...c[k]);
      if (b.uv) b.uv.push(WU, WV);
    }
    b.idx.push(i, i + 1, i + 2);
  };
  const jit = (v, a) => v * (1 + (random() - 0.5) * a);
  const slopeAtX = (x) => Math.max(-1.2, Math.min(1.2, (groundHeight(x + 0.15) - groundHeight(x - 0.15)) / 0.3));
  function lump(cx, cy, cz, rx, ry, rz, rgb, yaw = 0, seg = 7, rings = 3, wobble = 0.18, buf = litB) {
    buf = ow(buf, cx, cz, 0.1 + 0.6 * Math.max(rx, rz));
    const cs = Math.cos(yaw), sn = Math.sin(yaw), base = buf.pos.length / 3, sl = slopeAtX(cx), ca = 1 / Math.sqrt(1 + sl * sl);
    const verts = [];
    const put = (lx, ly, lz, shade) => {
      const x = lx * cs + lz * sn, z = -lx * sn + lz * cs;
      buf.pos.push(cx + (x - ly * sl) * ca, cy + (ly + x * sl) * ca, cz + z);
      const k = 0.55 + 0.6 * shade;
      buf.col.push(rgb[0] * k, rgb[1] * k, rgb[2] * k, 1);
      if (buf.uv) buf.uv.push(WU, WV);
    };
    for (let r = 0; r <= rings; r++) {
      const phi = Math.PI / 2 * (1 - r / rings);
      for (let i = 0; i < (r === rings ? seg : seg); i++) {
        const th = i / seg * Math.PI * 2, wb = 1 + (random() - 0.5) * wobble;
        const rr = Math.cos(phi) * wb;
        put(Math.cos(th) * rx * rr, Math.sin(phi) * ry * (1 + (random() - 0.5) * wobble), Math.sin(th) * rz * rr, Math.sin(phi) * 0.8 + 0.2 * (Math.cos(th) * 0.5 + 0.5));
        if (r === 0) break;
      }
    }
    const ring = (r) => r === 0 ? [0] : Array.from({ length: seg }, (_, i) => 1 + (r - 1) * seg + i);
    for (let r = 1; r <= rings; r++) {
      const a = ring(r - 1), bb = ring(r);
      for (let i = 0; i < seg; i++) {
        const j = (i + 1) % seg;
        if (r === 1) buf.idx.push(base + a[0], base + bb[i], base + bb[j]);
        else buf.idx.push(base + a[i], base + bb[i], base + bb[j], base + a[i], base + bb[j], base + a[j]);
      }
    }
  }
  const _pr = [];
  B.VertexData.ComputeNormals([0, 0, 0, 1, 0, 0, 0, 1, 0], [0, 1, 2], _pr);
  const CONV = _pr[2] > 0 ? 1 : -1;
  function roundedBoxData(w, h, d, r, lines = 4) {
    const half = [w / 2, h / 2, d / 2];
    r = Math.min(r, Math.min(...half) * 0.9);
    const ln = half.map((hh) => {
      const c = hh - r;
      return lines === 4 ? [-hh, -c, c, hh] : [-hh, -(c + r * 0.5), -c, c, c + r * 0.5, hh];
    });
    const map = /* @__PURE__ */ new Map(), pos = [], nor = [], idx = [];
    const vid = (P) => {
      const K = P.map((v, j) => Math.max(-(half[j] - r), Math.min(half[j] - r, v))), dd = P.map((v, j) => v - K[j]), len = Math.hypot(...dd);
      const n = dd.map((v) => v / len), p = K.map((v, j) => v + n[j] * r), key = p.map((v) => Math.round(v * 1e5)).join(",");
      let id = map.get(key);
      if (id === void 0) {
        id = pos.length / 3;
        map.set(key, id);
        pos.push(...p);
        nor.push(...n);
      }
      return id;
    };
    for (let f = 0; f < 3; f++) for (const sg of [-1, 1]) {
      const a1 = (f + 1) % 3, a2 = (f + 2) % 3, ids = [];
      for (const pa of ln[a1]) for (const pb of ln[a2]) {
        const P = [];
        P[f] = sg * half[f];
        P[a1] = pa;
        P[a2] = pb;
        ids.push(vid(P));
      }
      const L = ln[a2].length;
      const quad = (i0, i1, i2, i3) => {
        const A = ids[i0], Bq = ids[i1], Cq = ids[i2], g = [0, 1, 2].map((j) => 0), u = [0, 1, 2].map((j) => pos[Bq * 3 + j] - pos[A * 3 + j]), v = [0, 1, 2].map((j) => pos[Cq * 3 + j] - pos[A * 3 + j]);
        g[0] = u[1] * v[2] - u[2] * v[1];
        g[1] = u[2] * v[0] - u[0] * v[2];
        g[2] = u[0] * v[1] - u[1] * v[0];
        const dot = g[0] * nor[A * 3] + g[1] * nor[A * 3 + 1] + g[2] * nor[A * 3 + 2];
        if (dot * CONV >= 0) idx.push(ids[i0], ids[i1], ids[i2], ids[i1], ids[i3], ids[i2]);
        else idx.push(ids[i0], ids[i2], ids[i1], ids[i1], ids[i2], ids[i3]);
      };
      for (let i = 0; i < ln[a1].length - 1; i++) for (let j = 0; j < L - 1; j++) quad(i * L + j, i * L + j + 1, (i + 1) * L + j, (i + 1) * L + j + 1);
    }
    return { pos, nor, idx };
  }
  const _rb = /* @__PURE__ */ new Map();
  function plank(cx, cy, cz, w, h, d, rgb, r = Math.min(0.02, h * 0.3)) {
    const key = [w, h, d, r].join(",");
    let g = _rb.get(key);
    if (!g) _rb.set(key, g = roundedBoxData(w, h, d, r));
    const base = litB.pos.length / 3;
    for (let i = 0; i < g.pos.length; i += 3) {
      litB.pos.push(cx + g.pos[i], cy + h / 2 + g.pos[i + 1], cz + g.pos[i + 2]);
      const k = 0.7 + 0.3 * Math.max(0, Math.min(1, (g.pos[i + 1] + h / 2) / h));
      litB.col.push(rgb[0] * k, rgb[1] * k, rgb[2] * k, 0.8);
    }
    for (const i of g.idx) litB.idx.push(base + i);
  }
  function softShadow(cx, cz, y, rx, rz, alpha, hf = groundHeight) {
    const small = Math.max(rx, rz) < 0.25, base = shadeB.pos.length / 3, n = small ? 8 : 12, R = small ? 2 : 3, off = y - hf(cx, cz);
    shadeB.pos.push(cx, y, cz);
    shadeB.col.push(0.08, 0.14, 0.05, alpha);
    for (let r = 1; r <= R; r++) for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, px = cx + Math.cos(a) * rx * r / R, pz = cz + Math.sin(a) * rz * r / R;
      shadeB.pos.push(px, hf(px, pz) + off, pz);
      shadeB.col.push(0.08, 0.14, 0.05, alpha * (1 - r / R));
    }
    for (let i = 0; i < n; i++) shadeB.idx.push(base, base + 1 + i, base + 1 + (i + 1) % n);
    for (let r = 0; r < R - 1; r++) for (let i = 0; i < n; i++) {
      const a0 = base + 1 + r * n + i, a1 = base + 1 + r * n + (i + 1) % n, b0 = a0 + n, b1 = a1 + n;
      shadeB.idx.push(a0, b0, a1, a1, b0, b1);
    }
  }
  const stones = [hex("#8f877b"), hex("#a1988a"), hex("#7a7368"), hex("#a89f8e"), hex("#868074")];
  const greens = [hex("#4c7a2e"), hex("#5d8c34"), hex("#6f9a3c"), hex("#3f6c2c")];
  const petals = [hex("#f6cf3b"), hex("#fff3d0"), hex("#e2578f"), hex("#4f7fe0"), hex("#ee6a3a")];
  const ATL = 256, CELL = 64, flowerCell = (c) => ({ u0: c % 4 * CELL / ATL, v1: 1 - Math.floor(c / 4) * CELL / ATL });
  const atlas = new B.DynamicTexture("blooms-atlas", ATL, scene, true);
  {
    const ctx = atlas.getContext();
    ctx.clearRect(0, 0, ATL, ATL);
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, CELL, CELL);
    const css = (c) => `rgb(${c.map((v) => Math.round(Math.min(1, v) * 255)).join(",")})`;
    petals.forEach((pc, i) => {
      const c = i + 1, ox = c % 4 * CELL + CELL / 2, oy = Math.floor(c / 4) * CELL + CELL / 2, n = i === 1 ? 9 : i === 5 ? 6 : 5;
      const pr = i === 1 ? 6 : 9, pd = i === 1 ? 14 : 12;
      for (let k = 0; k < n; k++) {
        const a = k / n * Math.PI * 2 + 0.3, px = ox + Math.cos(a) * (pd + 2), py = oy + Math.sin(a) * (pd + 2), L = pr * 1.55, Wd = pr * (i === 1 ? 0.5 : 0.78);
        const g = ctx.createRadialGradient(ox, oy, 4, px + Math.cos(a) * 5, py + Math.sin(a) * 5, L + 6);
        g.addColorStop(0, css(pc.map((v) => v * 0.62)));
        g.addColorStop(0.45, css(pc));
        g.addColorStop(1, css(pc.map((v) => Math.min(1, v * 1.12 + 0.07))));
        ctx.fillStyle = g;
        ctx.strokeStyle = css(pc.map((v) => v * 0.7));
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.ellipse(px, py, L, Wd, a, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      const cg = ctx.createRadialGradient(ox - 1, oy - 1, 0, ox, oy, 8);
      cg.addColorStop(0, "#ffe27a");
      cg.addColorStop(0.75, "#e9a824");
      cg.addColorStop(1, "#8a5a14");
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(ox, oy, i === 1 ? 7 : 8, 0, Math.PI * 2);
      ctx.fill();
    });
    atlas.update();
    atlas.hasAlpha = true;
    atlas.wrapU = atlas.wrapV = B.Texture.CLAMP_ADDRESSMODE;
  }
  function bloom(buf, cx, cy, z, r, cell, rot) {
    const { u0, v1 } = flowerCell(cell), e = 0.5 / ATL, i = buf.pos.length / 3, cs = Math.cos(rot), sn = Math.sin(rot);
    for (const [dx, dy, u, v] of [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]]) {
      buf.pos.push(cx + (dx * cs - dy * sn) * r, cy + (dx * sn + dy * cs) * r, z);
      buf.col.push(1, 1, 1, 1);
      buf.uv.push(u0 + e + u * (CELL / ATL - 2 * e), v1 - CELL / ATL + e + v * (CELL / ATL - 2 * e));
    }
    buf.idx.push(i, i + 2, i + 1, i, i + 3, i + 2);
  }
  function flower(x, y, z, h, pet, buf = pick(), fs = 1) {
    buf = ow(buf, x, z);
    const lean = (random() - 0.5) * 0.05, sc = [0.2, 0.42, 0.18];
    tri(buf, [[x - 0.01, y, z], [x + 0.01, y, z], [x + lean, y + h, z]], [sc, sc, [0.3, 0.55, 0.22]].map((c) => [...c, 1]));
    const r = (0.04 + random() * 0.035) * fs;
    bloom(buf, x + lean, y + h, z - 2e-3, r * 1.08, Math.max(0, petals.indexOf(pet)) + 1, (random() - 0.5) * 0.6);
  }
  const PROF_BLADE = (t) => Math.sqrt(Math.max(0, 1 - t * t)) * (0.78 + 0.22 * Math.min(1, t * 3));
  const PROF_LEAF = (t) => Math.pow(Math.max(0, Math.sin(Math.PI * (0.05 + 0.95 * t))), 0.7);
  const TS3 = [0, 0.42, 0.72, 0.9], TS2 = [0, 0.58, 0.86];
  function ribbon(buf, P, D, K, e, W, prof, ts, c0, c1, w0 = 0, w1 = 1) {
    const base = buf.pos.length / 3, n = ts.length;
    const put = (t, w, side) => {
      const cx = P[0] + D[0] * t + K[0] * t * t, cy = P[1] + D[1] * t + K[1] * t * t, cz = P[2] + D[2] * t + K[2] * t * t, k = Math.pow(t, 0.8), sh = side < 0 ? 0.9 : side > 0 ? 1.05 : 1.08;
      buf.pos.push(cx + e[0] * w * side, cy + e[1] * w * side, cz + e[2] * w * side);
      buf.col.push(Math.min(1, (c0[0] + (c1[0] - c0[0]) * k) * sh), Math.min(1, (c0[1] + (c1[1] - c0[1]) * k) * sh), Math.min(1, (c0[2] + (c1[2] - c0[2]) * k) * sh), 1 - (w0 + (w1 - w0) * Math.pow(t, 1.3)));
      if (buf.uv) buf.uv.push(WU, WV);
    };
    for (const t of ts) {
      const w = W * prof(t);
      put(t, w, -1);
      put(t, w, 1);
    }
    put(1, 0, 0);
    for (let i = 0; i < n - 1; i++) {
      const L2 = base + 2 * i;
      buf.idx.push(L2, L2 + 1, L2 + 3, L2, L2 + 3, L2 + 2);
    }
    const L = base + 2 * (n - 1);
    buf.idx.push(L, L + 1, base + 2 * n);
  }
  function softBlade(buf, x, y, z, h, w, yaw, lean, c0, c1, ts) {
    const e = [Math.cos(yaw), 0, Math.sin(yaw)];
    ribbon(buf, [x, y, z], [0, h, 0], [e[0] * lean * h, -0.22 * Math.abs(lean) * h, e[2] * lean * h], e, w, PROF_BLADE, ts || (h > 0.2 ? TS3 : TS2), c0, c1);
  }
  const GPAL = [
    [[0.15, 0.26, 0.1], [0.47, 0.62, 0.26]],
    [[0.12, 0.24, 0.13], [0.38, 0.55, 0.34]],
    [[0.21, 0.26, 0.1], [0.62, 0.63, 0.31]],
    [[0.1, 0.21, 0.08], [0.31, 0.5, 0.18]],
    [[0.17, 0.28, 0.11], [0.53, 0.67, 0.29]]
  ];
  function clump(buf, x, y, z, h, sp, n, rr, wk = 1) {
    buf = ow(buf, x, z, 0.08);
    const [lo, hi] = GPAL[sp], tone = 0.86 + rr() * 0.26, hue = (rr() - 0.5) * 0.1, skew = (rr() - 0.5) * 0.5;
    for (let k = 0; k < n; k++) {
      const u = n === 1 ? 0 : k / (n - 1) - 0.5, yaw = u * 1.4 + (rr() - 0.5) * 0.8, hh = h * (0.62 + 0.45 * rr()) * (1 - 0.35 * Math.abs(u));
      const lean = u * 0.95 + skew + (rr() - 0.5) * 0.3, w = (0.011 + 0.028 * Math.sqrt(hh)) * (0.8 + 0.4 * rr()) * wk, kk = tone * (0.9 + 0.18 * rr());
      const c0 = [lo[0] * kk * (1 + hue), lo[1] * kk, lo[2] * kk * (1 - hue)], c1 = [hi[0] * kk * (1 + hue), hi[1] * kk, hi[2] * kk * (1 - hue)];
      softBlade(buf, x + u * 0.06 * wk + (rr() - 0.5) * 0.03, y, z + (rr() - 0.5) * 0.04, hh, w, yaw, lean, c0, c1);
    }
  }
  function panicle(buf, x, y, z, h, rr) {
    buf = ow(buf, x, z, 0.08);
    const lean = (rr() - 0.5) * 0.3, purple = rr() < 0.35, tone = 0.85 + rr() * 0.3;
    const s0 = [0.2 * tone, 0.32 * tone, 0.13 * tone], s1 = [0.42 * tone, 0.52 * tone, 0.25 * tone];
    const h0 = purple ? [0.42 * tone, 0.34 * tone, 0.33 * tone] : [0.55 * tone, 0.5 * tone, 0.3 * tone], h1 = purple ? [0.66 * tone, 0.55 * tone, 0.52 * tone] : [0.8 * tone, 0.74 * tone, 0.48 * tone];
    ribbon(buf, [x, y, z], [0, h, 0], [lean * h, 0, 0], [1, 0, 0], 55e-4, PROF_BLADE, TS2, s0, s1);
    const t0 = 0.74, P = [x + lean * h * t0 * t0, y + h * t0, z], L = h * (0.24 + 0.1 * rr());
    ribbon(buf, P, [lean * h * 0.55, L, 0], [lean * L * 0.4, 0, 0], [1, 0, 0], 0.017 + 0.01 * rr(), PROF_LEAF, TS3, h0, h1, Math.pow(t0, 1.3), 1);
  }
  function rosette(buf, x, y, z, r, rr) {
    buf = ow(buf, x, z, 0.1 + r);
    const n = 5 + (rr() * 3 | 0), a0 = rr() * 6.28, tone = 0.85 + rr() * 0.3, g = rr() < 0.5 ? [0.27, 0.45, 0.17] : [0.33, 0.5, 0.24];
    for (let k = 0; k < n; k++) {
      const a = a0 + k / n * 6.2832 + (rr() - 0.5) * 0.5, len = r * (0.75 + 0.5 * rr()), p = 0.35 + 0.4 * rr(), dx = Math.cos(a), dz = Math.sin(a) * 0.8;
      const kk = tone * (0.9 + 0.2 * rr()), c0 = [g[0] * 0.6 * kk, g[1] * 0.6 * kk, g[2] * 0.6 * kk], c1 = [g[0] * 1.15 * kk, g[1] * 1.12 * kk, g[2] * 1.05 * kk];
      ribbon(buf, [x, y, z], [dx * len * Math.cos(p), len * Math.sin(p), dz * len * Math.cos(p)], [0, -len * 0.3 * Math.sin(p), 0], [-Math.sin(a), 0, Math.cos(a)], len * 0.3, PROF_LEAF, TS3, c0, c1, 0, 0.35);
    }
  }
  function fringe(buf, x, z, Wd, H, n, sp, rr, hf, back = 0.35) {
    buf = ow(buf, x, z, 0.08 + Wd / 2);
    const [lo, hi] = GPAL[sp], tone = 0.84 + rr() * 0.28, hue = (rr() - 0.5) * 0.08, yaw = (rr() - 0.5) * 0.5, cs = Math.cos(yaw), sn = Math.sin(yaw), tw = Wd / n, base = buf.pos.length / 3;
    const col = (k, kk, a) => {
      const c = [lo[0] + (hi[0] - lo[0]) * k, lo[1] + (hi[1] - lo[1]) * k, lo[2] + (hi[2] - lo[2]) * k];
      buf.col.push(c[0] * kk * (1 + hue), c[1] * kk, c[2] * kk * (1 - hue), a);
      if (buf.uv) buf.uv.push(WU, WV);
    };
    const put = (u, h, gy, lz) => {
      const px = x + u * cs - lz * sn, pz = z + u * sn + lz * cs;
      buf.pos.push(px, gy + h, pz);
      return [px, pz];
    };
    const us = [];
    for (let i = 0; i <= n; i++) us.push(-Wd / 2 + i * tw + (i > 0 && i < n ? (rr() - 0.5) * tw * 0.3 : 0));
    for (const u of us) {
      const px = x + u * cs, pz = z + u * sn;
      buf.pos.push(px, hf(px, pz) - 0.012, pz);
      col(0, tone * 0.86, 1);
    }
    for (let i = 0; i < n; i++) {
      const c = (us[i] + us[i + 1]) / 2, w = (us[i + 1] - us[i]) / 2, th = H * (0.55 + 0.65 * rr()), lx = (rr() - 0.5) * w * 1.4, gy = hf(x + c * cs, z + c * sn) - 0.012, kk = tone * (0.9 + 0.2 * rr());
      for (const [f, ww, k, a] of [[0.55, 0.86, 0.5, 0.6], [0.85, 0.5, 0.85, 0.25]]) for (const sd of [-1, 1]) {
        put(c + lx * f * f + sd * w * ww, th * f, gy, back * th * f);
        col(k, kk, a);
      }
      put(c + lx, th, gy, back * th);
      col(1, kk, 0);
      const b0 = base + i, b1 = base + i + 1, T = base + n + 1 + i * 5;
      buf.idx.push(b0, b1, T + 1, b0, T + 1, T, T, T + 1, T + 3, T, T + 3, T + 2, T + 2, T + 3, T + 4);
    }
  }
  function tuft(x, y, z, h, buf = pick()) {
    buf = ow(buf, x, z);
    h = Math.min(h, 0.6);
    const R8 = [random(), random(), random(), random(), random(), random(), random(), random()];
    let q = R8[0] * 4294967296 >>> 0 ^ 2654435769;
    const rr = () => {
      q = Math.imul(q, 1664525) + 1013904223 >>> 0;
      return q / 4294967296;
    };
    const sp = R8[1] < 0.25 ? 2 : R8[2] * 5 | 0;
    clump(buf, x, y, z, h * 1.05, sp, 2 + (R8[3] < 0.55 ? 1 : 0), rr, 1.2);
  }
  function fern(x, y, z, L, buf = pick()) {
    buf = ow(buf, x, z, 0.1 + 0.5 * L);
    const n = 5, lo = [...greens[3].map((v) => v * 0.75), 1], mid = [...greens[0], 1], hi = [...greens[2].map((v) => Math.min(1, v * 1.12)), 1];
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2 + random() * 0.5, dx = Math.cos(a), dz = Math.sin(a) * 0.3, len = L * (0.75 + random() * 0.5), w = 0.05 * (len / 0.3);
      ribbon(buf, [x, y, z], [dx * len, len * 0.95, dz * len * 0.8], [dx * len * 0.15, -len * 0.55, 0], [-dz, 0.25, dx], w * 0.75, PROF_LEAF, TS3, lo, hi, 0, 0.8);
    }
  }
  function weldIco(sub) {
    const vd = B.VertexData.CreateIcoSphere({ radius: 1, subdivisions: sub, flat: false }), map = /* @__PURE__ */ new Map(), P = [], remap = [];
    for (let i = 0; i < vd.positions.length; i += 3) {
      const key = [0, 1, 2].map((j) => Math.round(vd.positions[i + j] * 1e3)).join(",");
      let id = map.get(key);
      if (id === void 0) {
        id = P.length;
        map.set(key, id);
        P.push([vd.positions[i], vd.positions[i + 1], vd.positions[i + 2]]);
      }
      remap.push(id);
    }
    return { P, idx: Array.from(vd.indices, (i) => remap[i]) };
  }
  const FB = 0.3;
  function protoBlob(sub, seed, amp, squash) {
    const { P, idx } = weldIco(sub), ph = [seed * 1.7, seed * 2.9, seed * 0.6, seed * 4.1];
    const V2 = P.map(([x, y, z]) => {
      const n = 1 + amp * 0.5 * (Math.sin(x * 2.1 + ph[0]) * Math.cos(y * 1.7 + ph[1]) + 0.6 * Math.sin(z * 3.1 + ph[2] + x * 1.3) + 0.4 * Math.sin((x + y + z) * 4.2 + ph[3]));
      let py = y * n * squash;
      if (py < -FB) py = -FB + (py + FB) * 0.12;
      return [x * n, py, z * n];
    });
    return { V: V2, idx };
  }
  const rockProtos = [protoBlob(3, 1.1, 0.26, 0.62), protoBlob(3, 2.6, 0.22, 0.55), protoBlob(3, 4.3, 0.28, 0.7), protoBlob(3, 5.9, 0.24, 0.6), protoBlob(3, 8.1, 0.25, 0.66)];
  const rockHi = [protoBlob(4, 1.1, 0.24, 0.62), protoBlob(4, 2.6, 0.2, 0.55), protoBlob(4, 4.3, 0.24, 0.7)];
  const bushProtos = [protoBlob(3, 7.7, 0.3, 0.85), protoBlob(3, 9.2, 0.26, 0.78), protoBlob(3, 11.3, 0.32, 0.8)];
  const rockLo = [protoBlob(2, 1.7, 0.22, 0.62), protoBlob(2, 3.4, 0.2, 0.58), protoBlob(2, 6.2, 0.24, 0.66)], bushLo = [protoBlob(2, 8.3, 0.26, 0.82), protoBlob(2, 10.4, 0.24, 0.8)];
  const pickP = (lo, mid, hi, rx, flat) => {
    const a = rx < (flat ? 0.22 : 0.12) ? lo : rx > 0.3 ? hi : mid;
    ;
    return a[random() * a.length | 0];
  };
  const bushHi = [protoBlob(4, 7.7, 0.28, 0.85), protoBlob(4, 12.5, 0.26, 0.8)];
  const LDIR = (() => {
    const v = [-0.5, 0.8, 0.3], l = Math.hypot(...v);
    return v.map((c) => c / l);
  })();
  let blobGN = null;
  function blob(buf, pr, cx, gy, cz, rx, ry, rz, rgb, yaw, bake, sink = 0.12, aoLow = 0.56, aid = 1) {
    buf = ow(buf, cx, cz, 0.1 + 0.6 * Math.max(rx, rz));
    const cs = Math.cos(yaw), sn = Math.sin(yaw), base = buf.pos.length / 3, cy = gy - sink * ry + FB * ry;
    const sl = slopeAtX(cx), ca = 1 / Math.sqrt(1 + sl * sl);
    let gk = null, gc = 1, gs = 0;
    if (blobGN) {
      const g = blobGN, l = Math.hypot(g[0], g[1], g[2]), gy1 = g[1] / l, ax = [g[2] / l, 0, -g[0] / l], al = Math.hypot(ax[0], ax[2]);
      if (al > 1e-5) {
        gk = [ax[0] / al, 0, ax[2] / al];
        gc = gy1;
        gs = al;
      }
    }
    for (const [x, y, z] of pr.V) {
      const lx = x * rx, lz = z * rz, px = lx * cs + lz * sn, pj = (y + FB) * ry;
      if (gk) {
        const v = [px, pj, -lx * sn + lz * cs], kv = [gk[1] * v[2] - gk[2] * v[1], gk[2] * v[0] - gk[0] * v[2], gk[0] * v[1] - gk[1] * v[0]], kd = (gk[0] * v[0] + gk[2] * v[2]) * (1 - gc);
        buf.pos.push(cx + v[0] * gc + kv[0] * gs + gk[0] * kd, cy - FB * ry + v[1] * gc + kv[1] * gs, cz + v[2] * gc + kv[2] * gs + gk[2] * kd);
      } else buf.pos.push(cx + (px - pj * sl) * ca, cy - FB * ry + (pj + px * sl) * ca, cz - lx * sn + lz * cs);
      let k = aoLow + (1.08 - aoLow) * Math.min(1, Math.max(0, (y + FB) / (1 + FB)));
      if (bake) {
        const l = Math.hypot(x, y, z) || 1, nx = x / l * cs + z / l * sn, nz = -(x / l) * sn + z / l * cs;
        k *= 0.82 + 0.34 * Math.max(0, nx * LDIR[0] + y / l * LDIR[1] + nz * LDIR[2]);
      }
      const t = 0.95 + 0.05 * Math.sin(x * 5 + y * 3 + z * 4 + yaw * 7);
      buf.col.push(rgb[0] * k * t, rgb[1] * k * t, rgb[2] * k * t, aid);
      if (buf.uv) buf.uv.push(WU, WV);
    }
    for (const i of pr.idx) buf.idx.push(base + i);
  }
  let _keep = null;
  const rockKeepOut = (cx, cz, r) => {
    if (!_keep) {
      _keep = checkpoints.map((c) => [c.position.x, 0.95, 0.95]);
      scene.meshes.forEach((m) => {
        const lab = m.metadata && m.metadata.placeholder;
        if (!lab) return;
        if (lab.startsWith("sign:")) _keep.push([m.position.x, m.position.z, 0.7]);
        else if (lab.startsWith("village:")) _keep.push([m.position.x, m.position.z, 1.7]);
        else if (lab.startsWith("cow (")) _keep.push([m.position.x, m.position.z, 1.1]);
      });
      for (const x of [152.2, 65, finish.position.x]) _keep.push([x, 1, 0.8]);
      _keep.push([finish.position.x, -1, 0.8]);
      _keep.push([finish.position.x, 0, 1.4]);
    }
    for (const [kx, kz, kr] of _keep) if (Math.hypot(cx - kx, cz - kz) < kr + r) return true;
    return false;
  };
  const decoRocks = [];
  const rock = (cx, gy, cz, rx, ry, rz, rgb, yaw, buf = litB, sink = 0.12, hf = null) => {
    if (rx < 0.7 && Math.abs(cz) < width(cx) + 0.2 && [8.4, 60, 122].some((mx) => Math.abs(cx - mx) < 0.275 + rx + 0.25)) {
      random();
      return;
    }
    if (rockKeepOut(cx, cz, Math.max(rx, rz))) {
      random();
      return;
    }
    if (Math.max(rx, rz) > 0.12) decoRocks.push([cx, cz, rx, rz]);
    if (hf) {
      const e = 0.08, dx = (hf(cx + e, cz) - hf(cx - e, cz)) / (2 * e), dz = (hf(cx, cz + e) - hf(cx, cz - e)) / (2 * e);
      blobGN = [-dx, 1, -dz];
      sink = Math.max(sink, 0.22);
    }
    blob(litOf(buf), pickP(rockLo, rockProtos, rockHi, rx, true), cx, gy, cz, rx, ry, rz, rgb, yaw, false, sink, 0.45, 0.9);
    blobGN = null;
  };
  function bushLeaves(buf, pr, cx, gy, cz, rx, ry, rz, rgb, yaw, bake) {
    const n = Math.min(48, Math.round(rx * 110));
    if (n < 5) return;
    const cs = Math.cos(yaw), sn = Math.sin(yaw), sl = slopeAtX(cx), ca = 1 / Math.sqrt(1 + sl * sl), cy = gy - 0.15 * ry + FB * ry;
    const W = (x, y, z) => {
      const lx = x * rx, lz = z * rz, px = lx * cs + lz * sn, pj = (y + FB) * ry;
      return [cx + (px - pj * sl) * ca, cy - FB * ry + (pj + px * sl) * ca, cz - lx * sn + lz * cs];
    };
    for (let i = 0; i < n; i++) {
      const [x, y, z] = pr.V[random() * pr.V.length | 0];
      if (y < 0.05) continue;
      const l = Math.hypot(x, y, z) || 1, o = 1.03 + 0.07 * random(), p = W(x * o, y * o, z * o), q = W(x * o * 1.5, y * o * 1.5 + 0, z * o * 1.5);
      let d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
      const dl = Math.hypot(...d) || 1;
      d = d.map((v2) => v2 / dl);
      let t1 = [-d[2], 0, d[0]];
      const l1 = Math.hypot(t1[0], t1[2]) || 1;
      t1 = [t1[0] / l1, 0, t1[2] / l1];
      const t2 = [d[1] * t1[2] - d[2] * t1[1], d[2] * t1[0] - d[0] * t1[2], d[0] * t1[1] - d[1] * t1[0]];
      const rot = random() * 3.14, ca2 = Math.cos(rot), sa2 = Math.sin(rot), r = (0.035 + 0.035 * random()) * Math.min(rx, rz) * 4 + 0.012, flat = 0.45 + 0.3 * random(), tilt = (random() - 0.5) * 0.9;
      const u = [t1[0] * ca2 + t2[0] * sa2, t1[1] * ca2 + t2[1] * sa2, t1[2] * ca2 + t2[2] * sa2], v = [t2[0] * ca2 - t1[0] * sa2, t2[1] * ca2 - t1[1] * sa2, t2[2] * ca2 - t1[2] * sa2];
      const hue = random(), k = (0.8 + 0.4 * random() + 0.25 * y / l) * (bake ? 0.82 + 0.34 * Math.max(0, d[0] * LDIR[0] + d[1] * LDIR[1] + d[2] * LDIR[2]) : 1);
      const col = [rgb[0] * k * (0.92 + 0.22 * hue), rgb[1] * k * (0.96 + 0.1 * hue), rgb[2] * k * (0.85 + 0.1 * (1 - hue))], dark = col.map((c) => c * 0.82), la = bake ? 1 : 0.7;
      col.push(la);
      dark.push(la);
      const NL = 8, ring = Array.from({ length: NL }, (_, j) => {
        const g = j / NL * 6.283, x1 = Math.cos(g) * r, y1 = Math.sin(g) * r * flat, w = (0.5 + 0.5 * Math.cos(g)) * tilt * r;
        return [p[0] + u[0] * x1 + v[0] * y1 + d[0] * w, p[1] + u[1] * x1 + v[1] * y1 + d[1] * w, p[2] + u[2] * x1 + v[2] * y1 + d[2] * w];
      });
      const top = [p[0] + d[0] * r * 0.25, p[1] + d[1] * r * 0.25, p[2] + d[2] * r * 0.25];
      for (let j = 0; j < NL; j++) {
        const a = ring[j], b2 = ring[(j + 1) % NL];
        tri(buf, [top, a, b2], [col, dark, dark]);
      }
    }
  }
  const bushOld = (cx, gy, cz, rx, ry, rz, rgb, yaw, buf = litB) => {
    const flat0 = false;
    buf = ow(litOf(buf), cx, cz, 0.1 + 0.6 * Math.max(rx, rz));
    const pr = pickP(bushLo, bushProtos, bushProtos, rx, true);
    const hh = (k) => {
      const t = Math.sin(cx * 91.7 + cz * 47.3 + k * 13.1) * 43758.5453;
      return t - Math.floor(t);
    }, tn = 0.88 + 0.24 * hh(0), c0 = [rgb[0] * tn * (0.94 + 0.14 * hh(11)), rgb[1] * tn, rgb[2] * tn * (0.9 + 0.2 * hh(12))];
    blob(buf, pr, cx, gy, cz, rx, ry * (0.85 + 0.3 * hh(13)), rz, c0, yaw, flat0, 0.15, 0.6, 0.7);
    const nl = rx > 0.1 ? 1 + (hh(1) < 0.55 ? 1 : 0) : 0;
    for (let l = 0; l < nl; l++) {
      const a = hh(2 + l) * 6.283, d = 0.5 + 0.3 * hh(5 + l), s = 0.45 + 0.25 * hh(8 + l), lp = bushLo[hh(9 + l) * 2 | 0];
      blob(buf, lp, cx + Math.cos(a) * rx * d, gy - 0.01, cz + Math.sin(a) * rz * d * 0.7, rx * s, ry * s * (0.8 + 0.3 * hh(14 + l)), rz * s, c0.map((v, i) => v * (0.9 + 0.2 * hh(17 + l + i))), yaw + a, flat0, 0.15, 0.6, 0.7);
    }
    if (!window.__lowBush) bushLeaves(buf, pr, cx, gy, cz, rx, ry, rz, c0, yaw, flat0);
  };
  const VEG = window.MPVeg, vegB = VEG ? VEG.newBuf() : null, vegS = VEG ? VEG.newBuf() : null, vegL = VEG ? VEG.newBuf() : null, vegLo = VEG ? VEG.newBuf() : null, _bdum = { pos: [], idx: [], col: [] };
  const bush = (cx, gy, cz, rx, ry, rz, rgb, yaw, buf = litB, hf = null) => {
    if (!VEG) return bushOld(cx, gy, cz, rx, ry, rz, rgb, yaw, buf);
    const tgt = ow(litOf(buf), cx, cz, 0.1 + 0.6 * Math.max(rx, rz)), pr = pickP(bushLo, bushProtos, bushProtos, rx, true);
    if (!window.__lowBush) {
      bushLeaves(_bdum, pr, cx, gy, cz, rx, ry, rz, rgb, yaw, false);
      _bdum.pos.length = _bdum.idx.length = _bdum.col.length = 0;
    }
    if (tgt === _dum) return;
    const vb = tgt === litS ? vegS : tgt === litL ? vegL : vegB, sd = (Math.imul(Math.round(cx * 1e3) + 7, 2654435761) ^ Math.imul(Math.round(cz * 1e3) + 13, 40503)) >>> 0;
    let gn = [-slopeAtX(cx), 1, 0];
    if (hf) {
      const e = 0.08;
      gn = [-(hf(cx + e, cz) - hf(cx - e, cz)) / (2 * e), 1, -(hf(cx, cz + e) - hf(cx, cz - e)) / (2 * e)];
    }
    vegQ.push([vb, cx, gy, cz, rx, ry, sd, gn]);
  };
  const vegQ = [], vegPlant = () => {
    const fr = (window.alpsForeRocks?.rocks || []).concat(decoRocks), placed = [];
    for (const [vb, cx, gy, cz, rx, ry, sd, gn] of vegQ) {
      const w = rx * 0.95;
      if (fr.some(([x0, z0, ax, az]) => {
        if (Math.max(ax, az) < 0.8 * w) return false;
        const m = cz > z0 ? w : w * 0.5;
        return ((cx - x0) / (ax + m)) ** 2 + ((cz - z0) / (az + m)) ** 2 < 1;
      })) continue;
      placed.push([cx, cz, w]);
      VEG.bush(vb, cx, gy, cz, w, ry * 1.3, VEG.bushKind(sd), sd, 0, gn);
      if (vb === vegL) VEG.bush(vegLo, cx, gy, cz, w, ry * 1.3, VEG.bushKind(sd), sd, 2, gn);
    }
    window.artDecoVeg = { rocks: fr, bushes: placed, queued: vegQ.length };
  };
  for (let x = zs(); x < X1; x = zn(x, 0.55 + random() * 0.9)) {
    const board = isBoard(x) || isBoard(x + 0.5) || isBoard(x - 0.5);
    for (const sd of [-1, 1]) {
      if (random() < 0.55 && !board) {
        const s = 0.06 + random() * 0.09, c = stones[random() * 4 | 0], z = sd * (width(x) + 0.06 + random() * 0.14);
        rock(x, groundHeight(x), z, s * 1.5, s * (sd < 0 ? 0.8 : 1.1), s * 1.1, c, random() * 3, litB, 0.3);
        softShadow(x + s * 0.5, z + s * 0.3, groundHeight(x) + 0.016, s * 2.4, s * 1.8, 0.6);
      }
    }
  }
  let gi = 0;
  for (let x = 22; x < 138; x += 0.18) {
    if (!isGravel(x)) continue;
    const z = (random() - 0.5) * 2 * width(x) * 0.9;
    if (Math.abs(z) < 0.3 && random() < 0.7) continue;
    const s = 0.032 + random() * 0.024, c = mix(stones[random() * 4 | 0], gravelC, 0.5), rot = random() * 3;
    if (++gi % 5 === 1 || gi % 5 === 3) continue;
    lump(x, groundHeight(x) + 6e-3, z, s * 1.4, s * 0.55, s, c, rot, 5, 2, 0.3);
  }
  for (const rx of [6, 15, 33, 47, 79, 96, 120, 131, 160]) {
    if (isBoard(rx)) continue;
    const sd = random() < 0.5 ? -1 : 1, w = width(rx), z0 = sd * (w - 0.08);
    for (let k = 0; k < 2; k++) lump(rx + k * 0.05, groundHeight(rx) + 5e-3, z0 + sd * 0.23 * (k ? 1 : 0.1), 0.07, 0.04 + k * 0.01, 0.3, hex("#7a5334"), 0.25 * (k ? -1 : 1), 6, 2, 0.1);
    softShadow(rx + 0.04, z0 + sd * 0.1, groundHeight(rx) + 0.016, 0.16, 0.34, 0.22);
  }
  for (const bx of [3, 18, 41, 66.5, 83, 99, 117, 133, 155]) {
    if (isBoard(bx) || [8.4, 60, 122].some((mx) => Math.abs(bx - mx) < 0.9)) continue;
    const sd = bx % 2 ? 1 : -1, z = sd * (width(bx) * 0.62);
    lump(bx, groundHeight(bx) + 3e-3, z, 0.34, 0.045, 0.2, mix(surfaceAt(bx), [0.55, 0.42, 0.28], 0.25), 0, 7, 2, 0.1, _bdumL);
    blob(litB, rockLo[Math.round(bx) % 3], bx, groundHeight(bx), z, 0.26, 0.07, 0.17, mix(stones[Math.round(bx * 7) % 5], surfaceAt(bx), 0.25), bx * 1.3, false, 0.45, 0.5, 0.9);
    softShadow(bx + 0.03, z - 0.02, groundHeight(bx) + 0.014, 0.34, 0.24, 0.3);
  }
  for (const [da, db] of boards) for (let x = da + 0.8; x < db - 0.5; x += 1.3 + random() * 2.2) {
    const sd = random() < 0.5 ? -1 : 1, s = 0.03 + random() * 0.035, z = sd * (width(x) * (0.35 + 0.5 * random()));
    if (Math.abs(z) < 0.28) continue;
    random();
    random();
    random();
  }
  const PLANKS_TEX = new URLSearchParams(location.search).get("planks") !== "0";
  const DECK_V = +(new URLSearchParams(location.search).get("deck") ?? 2);
  const deckGaps = [];
  for (const [a, b] of boards) {
    const nOld = Math.ceil((b - a) / 0.47 - 1e-6), rv = [];
    for (let i = 0; i < nOld; i++) rv.push(random());
    const hsh = (x, k) => Math.abs(Math.sin(x * k + 1.3) * 43758.5453) % 1, xs = [];
    {
      const W0 = DECK_V === 2 ? 0.16 : 0.3, WV2 = DECK_V === 2 ? 0.07 : 0.16, G0 = DECK_V === 2 ? 8e-3 : 0.03, GV = DECK_V === 2 ? 0.02 : 0.05;
      let w = W0 + WV2 * hsh(a, 17.1), x = a;
      while (x < b) {
        xs.push([x, w]);
        const w2 = W0 + WV2 * hsh(x + 0.37, 17.1);
        const gp9 = G0 + GV * hsh(x, 29.7);
        deckGaps.push(x + w / 2 + gp9 / 2);
        x += (w + w2) / 2 + gp9;
        w = w2;
      }
    }
    xs.forEach(([x, wBoard], bi) => {
      let sd3 = (Math.imul(Math.round(x * 100) + 7919, 2654435761) ^ Math.round(rv[bi % nOld] * 1e6)) >>> 0;
      const rn = () => {
        sd3 = Math.imul(sd3, 1664525) + 1013904223 >>> 0;
        return sd3 / 4294967296;
      };
      const wd = width(x) + 0.1, cxp = x + (rn() - 0.5) * 0.02, wp = wBoard + (rn() - 0.5) * 0.01, hp = DECK_V === 2 ? wBoard * 0.5 : 0.036 + (rn() - 0.5) * 0.02, cut = rn() * 0.06, dp = 2 * wd - cut, oz = (rn() - 0.5) * Math.min(0.04, cut);
      const kb = (DECK_V === 2 ? 0.82 : 1) + (rn() - 0.5) * 0.16, dh = (rn() - 0.5) * 0.1, base = [0.45 * kb * (1 + dh), 0.305 * kb * (1 + dh * 0.3), 0.19 * kb * (1 - dh)];
      const t1 = (rn() - 0.5) * 0.024, t2 = (rn() - 0.5) * 0.024, yaw = (rn() - 0.5) * 0.024, cyp = groundHeight(cxp) - 2e-3, sl = slopeAtX(cxp);
      const cs = Math.cos(yaw), sn = Math.sin(yaw), r0 = DECK_V === 2 ? hp * 0.85 : 0.012;
      const T = (lx, lz, yl) => [cxp + lx * cs - (lz + oz) * sn, cyp + yl + lx * sl + lx / (wp / 2) * t1 + lz / (dp / 2) * t2, (lz + oz) * cs + lx * sn];
      const key = [wp, hp, dp, r0].join(",");
      let g = _rb.get(key);
      if (!g) _rb.set(key, g = roundedBoxData(wp, hp, dp, r0));
      const hw = hsh(x, 91.7), hm = hsh(x, 37.3), grad = (hsh(x, 63.1) - 0.5) * 0.16;
      const cls = hw < 0.24 ? base.map((v, j) => v + ([0.5, 0.47, 0.43][j] - v) * 0.5) : hw < 0.4 ? base.map((v) => v * 0.76) : hw < 0.54 ? [base[0] * 1.1, base[1] * 0.95, base[2] * 0.86] : hw < 0.62 ? base.map((v, j) => v + ([0.66, 0.48, 0.28][j] - v) * 0.55) : base;
      const colAt = (lz, lx) => {
        const endF = Math.max(0, Math.min(1, (Math.abs(lz) - (dp / 2 - 0.38)) / 0.38)), moss = hm < 0.5 ? endF * endF * (0.25 + 0.4 * hm) : 0;
        const tk = (1 + grad * lz / (dp / 2)) * (1 - 0.13 * endF * endF), ek = 1 - 0.14 * Math.max(0, Math.min(1, (Math.abs(lx) - (wp / 2 - 0.03)) / 0.03));
        return cls.map((v, j) => (v * tk + ([0.3, 0.38, 0.15][j] - v * tk) * moss) * ek);
      };
      const b0 = litB.pos.length / 3;
      for (let i = 0; i < g.pos.length; i += 3) {
        const q = T(g.pos[i], g.pos[i + 2], g.pos[i + 1] + hp / 2), k = 0.7 + 0.3 * Math.max(0, Math.min(1, (g.pos[i + 1] + hp / 2) / hp)), c = colAt(g.pos[i + 2], g.pos[i]);
        litB.pos.push(q[0], q[1], q[2]);
        litB.col.push(c[0] * k, c[1] * k, c[2] * k, PLANKS_TEX ? 0.75 : 0.8);
      }
      for (const i of g.idx) litB.idx.push(b0 + i);
      const disc = (lx0, lz0, rx, rz, rot, cIn, cMid, cOut, lift, n = 10) => {
        if (PLANKS_TEX) return;
        const v0 = litB.pos.length / 3, cr = Math.cos(rot), sr = Math.sin(rot), put = (lx, lz, c) => {
          const q = T(lx, lz, hp + lift);
          litB.pos.push(q[0], q[1], q[2]);
          litB.col.push(c[0], c[1], c[2], 0.8);
        };
        put(lx0, lz0, cIn);
        for (const [rs, c] of [[0.55, cMid], [1, cOut]]) for (let i = 0; i < n; i++) {
          const A = i / n * 6.2832, ex = Math.cos(A) * rx * rs, ez = Math.sin(A) * rz * rs;
          put(lx0 + ex * cr - ez * sr, lz0 + ex * sr + ez * cr, c);
        }
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          litB.idx.push(v0, v0 + 1 + i, v0 + 1 + j, v0 + 1 + i, v0 + 1 + n + i, v0 + 1 + j, v0 + 1 + j, v0 + 1 + n + i, v0 + 1 + n + j);
        }
      };
      if (rn() > 0.2) {
        rn();
        rn();
        rn();
      }
      const nk = rn() < 0.55 ? 1 + (rn() < 0.3 ? 1 : 0) : 0;
      for (let k = 0; k < nk; k++) {
        const kx = (rn() - 0.5) * (DECK_V === 2 ? 0.02 : wp * 0.5), kz = (rn() - 0.5) * (dp - 0.7), rr = 0.014 + rn() * 8e-3, cc = colAt(kz, kx);
        disc(kx, kz, rr, rr * (1.8 + rn() * 0.8), (rn() - 0.5) * 0.4, cc.map((v) => v * 0.42), cc.map((v) => v * 0.62), cc.map((v) => v * 0.97), 4e-3);
      }
      if (DECK_V !== 2) for (const nx of [-1, 1]) for (const nz of [-1, 1]) {
        const lx = nx * wp * 0.3 + (rn() - 0.5) * 0.02, lz = nz * (dp / 2 - 0.2) + (rn() - 0.5) * 0.02;
        disc(lx, lz, 75e-4, 75e-4, 0, [0.13, 0.11, 0.1], [0.2, 0.17, 0.14], colAt(lz, lx).map((v) => v * 0.9), 6e-3);
      }
      const ng = 2 + Math.floor(rn() * 3);
      for (let k = 0; k < ng; k++) {
        const gx = (rn() - 0.5) * (DECK_V === 2 ? 0.03 : wp - 0.08), gz = (rn() - 0.5) * Math.max(0, dp - 1.9), cc = colAt(gz, gx), dk = 0.86 + rn() * 0.06;
        disc(gx, gz, 4e-3 + rn() * 4e-3, 0.45 + rn() * 0.4, (rn() - 0.5) * 0.03, cc.map((v) => v * dk), cc.map((v) => v * (dk + 1) / 2), cc, 3e-3, 8);
      }
      if (rn() < 0.3) {
        const sz = rn() < 0.5 ? -1 : 1, gx = (rn() - 0.5) * (wp * 0.5), len = 0.08 + rn() * 0.14, gz = sz * (dp / 2 - 0.02 - len / 2), cc = colAt(gz, gx);
        disc(gx, gz, 4e-3, len / 2, (rn() - 0.5) * 0.06, cc.map((v) => v * 0.35), cc.map((v) => v * 0.6), cc, 35e-4, 8);
      }
    });
    {
      const xl = xs[xs.length - 1], x0 = xs[0][0] - xs[0][1] / 2 - 0.04, x1 = xl[0] + xl[1] / 2 + 0.04;
      const extrude = (x02, x12, sd, zIn, yTop, H, dep, rr, rgb) => {
        const N = Math.max(2, Math.ceil((x12 - x02) / 0.2)), prof = [];
        for (const [cz, cy, a0] of [[dep - rr, -rr, 0], [rr, -rr, Math.PI / 2], [rr, -H + rr, Math.PI], [dep - rr, -H + rr, Math.PI * 1.5]])
          for (let k = 0; k <= 2; k++) {
            const an = a0 + k * Math.PI / 4;
            prof.push([cz + Math.cos(an) * rr, cy + Math.sin(an) * rr]);
          }
        const P = prof.length, base = litB.pos.length / 3, ends = [], mz = dep / 2, my = -H / 2;
        for (let i = 0; i <= N; i++) {
          const x = x02 + (x12 - x02) * i / N, zi = zIn(x), yt = yTop(x);
          const e = Math.min(1, Math.min(x - x02, x12 - x) / 0.06), taper = 0.82 + 0.18 * Math.sqrt(Math.max(0, e));
          const hv = Math.abs(Math.sin(x * 53.1 + sd) * 9137.7) % 1, kk = 0.93 + 0.1 * hv;
          for (const [dz, dy] of prof) {
            litB.pos.push(x, yt + my + (dy - my) * taper, zi + sd * (mz + (dz - mz) * taper));
            const sh = 0.7 + 0.3 * Math.max(0, Math.min(1, (dy + H) / H));
            litB.col.push(rgb[0] * sh * kk, rgb[1] * sh * kk, rgb[2] * sh * kk, 0.8);
          }
          if (i === 0 || i === N) {
            litB.pos.push(x + (i ? 0.012 : -0.012), yt + my, zi + sd * mz);
            litB.col.push(rgb[0] * 0.8, rgb[1] * 0.8, rgb[2] * 0.8, 0.8);
            ends.push(litB.pos.length / 3 - 1);
          }
        }
        const off = (i) => i * P + (i > 0 ? 1 : 0);
        const tri2 = (p, q, r, out) => {
          const A = litB.pos.slice(p * 3, p * 3 + 3), Bq = litB.pos.slice(q * 3, q * 3 + 3), C = litB.pos.slice(r * 3, r * 3 + 3);
          const u = [Bq[0] - A[0], Bq[1] - A[1], Bq[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
          if ((n[0] * out[0] + n[1] * out[1] + n[2] * out[2]) * CONV >= 0) litB.idx.push(p, q, r);
          else litB.idx.push(p, r, q);
        };
        for (let i = 0; i < N; i++) for (let j = 0; j < P; j++) {
          const j2 = (j + 1) % P, a1 = base + off(i) + j, a2 = base + off(i) + j2, b1 = base + off(i + 1) + j, b2 = base + off(i + 1) + j2;
          const pm = [(prof[j][0] + prof[j2][0]) / 2, (prof[j][1] + prof[j2][1]) / 2], out = [0, pm[1] - my, sd * (pm[0] - mz)];
          tri2(a1, b1, a2, out);
          tri2(a2, b1, b2, out);
        }
        for (const [k, i] of [[0, 0], [1, N]]) for (let j = 0; j < P; j++) tri2(ends[k], base + off(i) + j, base + off(i) + (j + 1) % P, [k ? 1 : -1, 0, 0]);
      };
      for (const sd of [-1, 1]) {
        const top = sd < 0 ? 0.045 : 0.058, sink = 0.045, dep = 0.085, f0 = Math.sin(a * 12.9898 + sd * 4.1) * 43758.5453, kc = 0.94 + 0.12 * (f0 - Math.floor(f0));
        const zIn = (x) => sd * (width(x) + 0.106);
        extrude(x0, x1, sd, zIn, (x) => groundHeight(x) + top, top + sink, dep, 0.022, [0.4 * kc, 0.26 * kc, 0.15 * kc]);
        const ns = Math.max(1, Math.round((x1 - x0 - 0.3) / 1.5));
        for (let s = 0; s <= ns; s++) {
          const x = x0 + 0.15 + (x1 - x0 - 0.3) * s / ns, hs = Math.abs(Math.sin(x * 71.3 + sd * 2.3) * 5413.1) % 1;
          if (DECK_V >= 1 && sd > 0) continue;
          plank(x + (hs - 0.5) * 0.05, groundHeight(x) - 0.06, zIn(x) + sd * (dep + 0.028), 0.05, top + 0.095 + 0.02 * hs, 0.05, [0.36 * (0.95 + 0.1 * hs), 0.24, 0.14], 0.022);
        }
        if (DECK_V >= 1 && sd > 0) {
          const np = Math.max(1, Math.round((x1 - x0 - 0.2) / 1.6)), zp = (x) => zIn(x) + sd * (dep + 0.05);
          for (let s = 0; s <= np; s++) {
            const x = x0 + 0.1 + (x1 - x0 - 0.2) * s / np;
            plank(x, groundHeight(x) - 0.1, zp(x), 0.075, 0.68, 0.075, [0.36, 0.24, 0.14], 0.03);
          }
          extrude(x0 + 0.04, x1 - 0.04, sd, (x) => zp(x) - sd * 0.04, (x) => groundHeight(x) + 0.6, 0.075, 0.08, 0.034, [0.42, 0.28, 0.16]);
          extrude(x0 + 0.04, x1 - 0.04, sd, (x) => zp(x) - sd * 0.03, (x) => groundHeight(x) + 0.33, 0.05, 0.06, 0.022, [0.38, 0.25, 0.15]);
        }
      }
    }
  }
  {
    let s7 = 70411;
    const r7 = () => {
      s7 = Math.imul(s7, 1664525) + 1013904223 >>> 0;
      return s7 / 4294967296;
    };
    owOff = true;
    for (const [a, b] of boards) for (const sd of [-1, 1]) for (let x = a - 0.5; x < b + 0.5; x += 0.2 + r7() * 0.12) {
      const z = sd * (width(x) + 0.215 + r7() * 0.06), buf = r7() < 0.5 ? flatB : flatL;
      fringe(buf, x, z, 0.26 + r7() * 0.12, (sd < 0 ? 0.08 : 0.12) + r7() * 0.07, 4 + (r7() * 3 | 0), r7() * GPAL.length | 0, r7, (px) => groundHeight(px) + 0.01, sd < 0 ? 0.15 : 0.35);
      if (r7() < 0.6) tuft(x + (r7() - 0.5) * 0.15, groundHeight(x) + 0.01, sd * (width(x) + 0.26 + r7() * 0.12), 0.1 + r7() * 0.12, buf);
    }
    owOff = false;
  }
  for (let x = zs(); x < X1; x = zn(x, 0.9 + random() * 1.4)) {
    for (const sd of [-1, 1]) {
      if (random() < 0.5) {
        const front = sd < 0, s = (front ? 0.12 : 0.2) + random() * 0.1, z = sd * (width(x) + 0.35 + random() * 0.55), g = groundHeight(x);
        if (isBoard(x - s) || isBoard(x + 2 * s)) continue;
        const c = greens[random() * 4 | 0];
        bush(x, g, z, s * 1.7, s * (front ? 0.85 : 1.15), s * 1.3, c, random() * 3);
        if (random() < 0.7) bush(x + s, g, z + (random() - 0.5) * 0.1, s * 1.1, s * 0.8, s * 0.9, greens[2], random() * 3);
        softShadow(x + s * 0.7, z + 0.05, g + 0.016, s * 2.4, s * 1.7, 0.42);
      }
    }
  }
  for (let x = zs(); x < X1; x = zn(x, 1.6 + random() * 2.2)) {
    for (const sd of [-1, 1]) {
      if (random() < 0.4) continue;
      const pet = petals[random() * petals.length | 0], n = 3 + (random() * 4 | 0);
      for (let k = 0; k < n; k++) {
        const fx = x + (random() - 0.5) * 0.5, fz = sd * (width(fx) + 0.14 + random() * 0.5);
        if (isBoard(fx) && Math.abs(fz) < width(fx) + 0.32) continue;
        flower(fx, groundHeight(fx), fz, (sd < 0 ? 0.08 : 0.12) + random() * 0.11, pet);
      }
    }
  }
  for (let x = zs(); x < X1; x = zn(x, 0.16 + random() * 0.18)) {
    for (const sd of [-1, 1]) if (random() < 0.5) {
      const fx = x, fz = sd * (width(fx) + 0.08 + random() * 0.75);
      if (isBoard(fx) && Math.abs(fz) < width(fx) + 0.32) continue;
      tuft(fx, groundHeight(fx), fz, 0.07 + random() * 0.1);
    }
  }
  for (let x = zs(); x < X1; x = zn(x, 1.4 + random() * 1.8)) {
    const z = -(2 + random() * 1.4), d = slopeD(x, z), y = groundHeight(x) - d;
    const rr = 0.3 + random() * 0.25, hf = (px, pz = z) => groundHeight(px) - slopeD(px, pz);
    if (random() < 0.5) rock(x, y, z, rr, 0.2 + random() * 0.15, 0.25 + random() * 0.05, stones[random() * 4 | 0], random() * 3, litB, 0.12, hf);
    else bush(x, y, z, 0.35, 0.22, 0.28, greens[random() * 4 | 0], random() * 3, litB, hf);
    softShadow(x + 0.1, z - 0.02, y + 0.02, 0.7, 0.5, 0.45, hf);
  }
  for (let x = zs(); x < X1; x = zn(x, 0.7 + random() * 1)) {
    const z = -(1.75 + random() * 2.2), d = slopeD(x, z), fx = x;
    if (random() < 0.5) flower(fx, groundHeight(fx) - d, z, 0.14 + random() * 0.14, petals[random() * petals.length | 0]);
    else tuft(fx, groundHeight(fx) - d, z, 0.12 + random() * 0.15);
  }
  {
    const rnd2 = mkRng(90210, 1013904242);
    const surf = (x, z) => groundHeight(x) - slopeD(x, z);
    for (let x = zs(); x < X1; x = zn(x, 0.055 + rnd2() * 0.05)) {
      const z = edgeZ(x) + (rnd2() - 0.5) * 0.34;
      tuft(x, surf(x, z) - 0.01, z, 0.16 + rnd2() * 0.22);
    }
    for (let x = zs(); x < X1; x = zn(x, 1.2 + rnd2() * 1.3)) {
      const z = edgeZ(x) - 0.08 - rnd2() * 0.25, s = 0.11 + rnd2() * 0.08, c = greens[rnd2() * 4 | 0];
      bush(x, surf(x, z), z, s * 1.8, s * 1.7 * (0.8 + rnd2() * 0.3), s * 1.4, c, rnd2() * 3, pick(), surf);
    }
    for (let x = zs(); x < X1; x = zn(x, 0.2 + rnd2() * 0.3)) {
      for (const zr of [-(2.4 + rnd2() * 1)]) if (rnd2() < 0.7) {
        const z = zr, t0 = 0.2 + rnd2() * 0.22;
        tuft(x, surf(x, z) - 0.01, z, t0 * (1 + (-z - 2) * 0.12));
      }
    }
    for (let x = zs(); x < X1; x = zn(x, 0.07 + rnd2() * 0.07)) {
      for (let q = 0; q < 2; q++) {
        const z = -(1.85 + rnd2() * 1.65), y0 = surf(x, z) - 0.01, cap = 0.2 + 0.17 * (-z - 1.85), t = rnd2(), hh = cap * (0.3 + 0.7 * rnd2());
        if (t < 0.56) tuft(x, y0, z, hh * (0.8 + 0.5 * rnd2()));
        else if (t < 0.68) fern(x, y0, z, Math.min(0.5, 0.16 + hh * 0.7));
        else if (t < 0.83) flower(x, y0, z, 0.1 + hh * 0.8, petals[rnd2() * petals.length | 0], pick(), 1.1 + 0.18 * (-z - 1.85));
        else if (t < 0.92) {
          const s2 = 0.07 + rnd2() * 0.1;
          if (rnd2() < 0.55) continue;
          bush(x, y0, z, s2 * 1.8, s2 * 1.1, s2 * 1.5, greens[rnd2() * 4 | 0], rnd2() * 3, pick(), surf);
        } else {
          const s2 = 0.05 + rnd2() * 0.09;
          rock(x, y0, z, s2 * 1.5, s2 * 0.9, s2 * 1.2, stones[rnd2() * 4 | 0], rnd2() * 3, pick(), 0.12, surf);
          softShadow(x + s2 * 0.4, z - s2 * 0.2, y0 + 0.025, s2 * 2.2, s2 * 1.7, 0.4, surf);
        }
      }
    }
    {
      const r3 = mkRng(31337, 528734635);
      const blade = (x, y, z, h, yaw, tone, buf) => {
        const cs = Math.cos(yaw), sn = Math.sin(yaw), w = 0.02 + 0.075 * h, lean = (r3() - 0.5) * h * 0.6;
        const g0 = greens[r3() * 4 | 0], lo = g0.map((v) => v * 0.62 * tone), hi = greens[2].map((v) => Math.min(1, v * 1.12 * tone));
        softBlade(buf, x, y, z, h, w * 0.8, yaw, lean / Math.max(0.05, h), lo, hi);
      };
      for (let x = zs(); x < X1; x = zn(x, 0.07 + r3() * 0.07)) {
        for (let q = 0; q < 1; q++) {
          const z = -(1.8 + Math.pow(r3(), 1.3) * 1.7), cx = x + (r3() - 0.5) * 0.05, y0 = surf(cx, z) - 6e-3, hh = (0.1 + r3() * 0.17) * (1 + (-z - 1.8) * 0.3), tone = 0.9 + r3() * 0.4, buf = pick(), a0 = r3() * 3.14;
          for (let k = 0; k < 3; k++) blade(cx + (k - 1.5) * 0.02 * (r3() + 0.4), y0, z + (r3() - 0.5) * 0.04, hh * (0.6 + r3() * 0.7), a0 + k * 0.8 + r3() * 0.5, tone, buf);
        }
      }
      const leaf = (x, z, r, buf, c0, c1) => {
        const n = 8, a0 = r3() * 6.28, y = (px, pz) => surf(px, pz) + 7e-3;
        for (let m = 0; m < 3; m++) {
          const am = a0 + m * 2.094, lx = x + Math.cos(am) * r * 0.62, lz = z + Math.sin(am) * r * 0.5, cy = y(lx, lz), P = [];
          for (let i = 0; i < n; i++) {
            const a = i / n * 6.2832, px = lx + Math.cos(a) * r * 0.62, pz = lz + Math.sin(a) * r * 0.5;
            P.push([px, y(px, pz), pz]);
          }
          for (let i = 0; i < n; i++) tri(buf, [[lx, cy, lz], P[i], P[(i + 1) % n]], [[...c0, 1], [...c1, 1], [...c1, 1]]);
        }
      };
      for (let x = zs(); x < X1; x = zn(x, 0.7 + r3() * 1.3)) {
        const cz = -(1.9 + r3() * 2.6), cx = x, nl = 5 + (r3() * 4 | 0), rr = 0.22 + r3() * 0.16;
        for (let k = 0; k < nl; k++) {
          const a = r3() * 6.28, d = Math.sqrt(r3()) * rr, lx = cx + Math.cos(a) * d * 1.6, lz = cz + Math.sin(a) * d, lr = 0.05 + r3() * 0.04, sh = 0.85 + r3() * 0.3;
          leaf(lx, lz, lr, pick(), greens[1].map((v) => v * 1.15 * sh), greens[0].map((v) => v * 0.8 * sh));
        }
        const nb = 1 + (r3() * 3 | 0), pet = r3() < 0.6 ? petals[1] : petals[2];
        for (let k = 0; k < nb; k++) {
          const a = r3() * 6.28, d = Math.sqrt(r3()) * rr * 0.9, bx = cx + Math.cos(a) * d * 1.6, bz = cz + Math.sin(a) * d;
          flower(bx, surf(bx, bz), bz, 0.04 + r3() * 0.05, pet, pick(), 0.55 + r3() * 0.2);
        }
      }
      for (let x = zs(); x < X1; x = zn(x, 0.8 + r3() * 2.6)) for (const sd of [-1, 1]) {
        if (r3() < 0.25) continue;
        const nt = 3 + (r3() * 5 | 0);
        for (let k = 0; k < nt; k++) {
          const tx = x + (r3() - 0.5) * 0.6, tz = sd * (width(tx) * (0.86 + r3() * 0.3) + edgeNoise(tx, sd * 2));
          if (isBoard(tx) || Math.abs(tz) < 0.3) continue;
          tuft(tx, groundHeight(tx) + 0.01, tz, 0.06 + r3() * 0.11, pick());
        }
        if (r3() < 0.5) {
          const tx = x + (r3() - 0.5) * 0.5, tz = sd * (width(tx) * (0.82 + r3() * 0.25) + edgeNoise(tx, sd * 2)), s2 = 0.018 + r3() * 0.03;
          if (!isBoard(tx) && Math.abs(tz) > 0.3) rock(tx, groundHeight(tx) + 4e-3, tz, s2 * 1.5, s2 * 0.9, s2 * 1.2, stones[r3() * 4 | 0], r3() * 3, pick());
        }
      }
      for (let x = zs(); x < X1; x = zn(x, 0.07 + r3() * 0.13)) {
        if (r3() < 0.3) continue;
        const tz = width(x) * (1.3 + r3() * 0.5) + edgeNoise(x, 5), g = groundHeight(x);
        if (isBoard(x)) continue;
        tuft(x, g + 6e-3, tz, 0.07 + r3() * 0.14, pick());
      }
      const wash = (cx, cz, rx, rz, c, al) => {
        const base = shadeB.pos.length / 3, n = 16, rot = (r3() - 0.5) * 0.5, ph = r3() * 6, RS = [0.45, 0.8, 1], AS = [0.85, 0.4, 0];
        shadeB.pos.push(cx, surf(cx, cz) + 0.04, cz);
        shadeB.col.push(c[0], c[1], c[2], al);
        for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) {
          const a = i / n * 6.2832, k = RS[r] * (1 + 0.25 * Math.sin(a * 3 + ph)), ex = Math.cos(a) * rx * k, ez = Math.sin(a) * rz * k, px = cx + ex * Math.cos(rot) - ez * Math.sin(rot), pz = cz + ex * Math.sin(rot) + ez * Math.cos(rot);
          shadeB.pos.push(px, surf(px, pz) + 0.04, pz);
          shadeB.col.push(c[0], c[1], c[2], al * AS[r]);
        }
        for (let i = 0; i < n; i++) shadeB.idx.push(base, base + 1 + i, base + 1 + (i + 1) % n);
        for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) {
          const a0 = base + 1 + r * n + i, a1 = base + 1 + r * n + (i + 1) % n, b0 = a0 + n, b1 = a1 + n;
          shadeB.idx.push(a0, b0, a1, a1, b0, b1);
        }
      };
      for (let x = zs(); x < X1; x = zn(x, 0.9 + r3() * 1.5)) {
        const z = -(1.9 + r3() * 1.5), big = 0.9 + r3() * 1.6;
        if (r3() < 0.55) wash(x, z, big, big * 0.32, [0.68, 0.82, 0.3], 0.28 + r3() * 0.14);
        else wash(x, z, big, big * 0.34, [0.1, 0.24, 0.06], 0.2 + r3() * 0.12);
      }
    }
    const hill = window.alpsPines ? window.alpsPines.hillAt : ((x) => groundHeight(x) + 0.12 + 0.12 * Math.sin(x * 0.31));
    const pastY = (x, z) => z < 3.7 ? groundHeight(x) - 0.02 + (hill(x) - groundHeight(x) + 0.02) * Math.max(0, (z - 2) / 1.7) : hill(x);
    const XR = Math.min(X1o, 172);
    for (let x = zs(); x < XR; x = zn(x, 0.3 + rnd2() * 0.3)) {
      for (let q = 0; q < 2; q++) {
        const z = 2.5 + rnd2() * 5.8, y0 = pastY(x, z) - 0.02, t = rnd2();
        if (t < 0.6) tuft(x, y0, z, 0.22 + rnd2() * 0.3);
        else if (t < 0.9) flower(x, y0, z, 0.2 + rnd2() * 0.2, petals[rnd2() * petals.length | 0]);
        else {
          const s2 = 0.16 + rnd2() * 0.12;
          bush(x, y0, z, s2 * 1.6, s2 * 1.35, s2 * 1.4, greens[rnd2() * 4 | 0], rnd2() * 3, pick());
        }
      }
    }
    for (let x = zs(); x < XR; x = zn(x, 0.17 + rnd2() * 0.18)) {
      const z = 8.1 + rnd2() * 0.7, y0 = pastY(x, Math.min(z, 8.5)) - 0.04;
      tuft(x, y0, z, 0.4 + rnd2() * 0.35);
    }
    for (let x = zs(); x < XR; x = zn(x, 1.6 + rnd2() * 1.6)) {
      const s2 = 0.28 + rnd2() * 0.22;
      bush(x, pastY(x, 8.4) - 0.04, 8.4 + rnd2() * 0.3, s2 * 1.8, s2 * 1.3, s2 * 1.5, greens[rnd2() * 4 | 0], rnd2() * 3, pick());
    }
    {
      const r8 = mkRng(51197, 1779033703, 3144134277);
      for (let x = zs(XR); x < X1; x = zn(x, 0.3 + r8() * 0.3)) for (let q = 0; q < 2; q++) {
        const z = 2.5 + r8() * 5.8, y0 = pastY(x, z) - 0.02, t = r8();
        if (t < 0.6) tuft(x, y0, z, 0.22 + r8() * 0.3);
        else if (t < 0.9) flower(x, y0, z, 0.2 + r8() * 0.2, petals[r8() * petals.length | 0]);
        else if (t < 0.96) {
          const s2 = 0.16 + r8() * 0.12;
          bush(x, y0, z, s2 * 1.6, s2 * 1.35, s2 * 1.4, greens[r8() * 4 | 0], r8() * 3);
        } else {
          const s2 = 0.08 + r8() * 0.1;
          rock(x, y0, z, s2 * 1.5, s2 * 0.9, s2 * 1.2, stones[r8() * 5 | 0], r8() * 3);
        }
      }
      for (let x = zs(XR); x < X1; x = zn(x, 0.17 + r8() * 0.18)) {
        const z = 8.1 + r8() * 0.7;
        tuft(x, pastY(x, Math.min(z, 8.5)) - 0.04, z, 0.4 + r8() * 0.35);
      }
      for (let x = zs(XR); x < X1; x = zn(x, 1.6 + r8() * 1.6)) {
        const s2 = 0.28 + r8() * 0.22;
        bush(x, pastY(x, 8.4) - 0.04, 8.4 + r8() * 0.3, s2 * 1.8, s2 * 1.3, s2 * 1.5, greens[r8() * 4 | 0], r8() * 3);
      }
    }
    {
      const r5 = mkRng(20931, 1541459225);
      const pgNs = [0, 0, 0];
      const pickG = () => pgNs[zone]++ & 3 ? flatB : flatL;
      const spAt = (x, z) => {
        const n = 0.5 + 0.28 * Math.sin(x * 0.53 + z * 1.7) + 0.22 * Math.sin(x * 1.31 - z * 0.9 + 2) * Math.cos(x * 0.29 + 1);
        return Math.max(0, Math.min(4, n * 5 | 0));
      };
      const fRows = (z0, z1, dzs, H0, H1, wd0, wd1, hf, x0 = X0, x1 = X1, tw = 0.075) => {
        for (let zr = z0; zr > z1; zr -= (zone = 0, dzs * (0.8 + 0.4 * r5()))) {
          const f = (z0 - zr) / (z0 - z1);
          for (let x = zs(x0) + r5() * 0.3; x < x1; ) {
            const Wd = wd0 + (wd1 - wd0) * f * r5() + 0.12 * r5(), z = zr + (r5() - 0.5) * dzs * 1.6, cx = x + Wd / 2;
            if (Math.abs(z) > width(cx) + 0.07 && !(isBoard(cx) && Math.abs(z) < width(cx) + 0.45)) fringe(pickG(), cx, z, Wd, (H0 + (H1 - H0) * f) * (0.8 + 0.4 * r5()), Math.max(3, Math.round(Wd / (tw * (1 + f * 0.4)))), spAt(cx, z), r5, hf);
            x += Wd * (0.7 + 0.25 * r5());
            if (zone === 1 && x >= XL) {
              zone = 0;
              x = XL + r5() * 0.3;
            } else if (zone === 0 && x >= X1o && x1 > X1o) zone = 2;
            if (zone === 2 && x >= x1) zone = 0;
          }
        }
      };
      fRows(-0.95, -1.62, 0.16, 0.05, 0.08, 0.22, 0.3, (px, pz) => groundHeight(px) + 2e-3);
      fRows(-1.62, -3.55, 0.105, 0.09, 0.32, 0.22, 0.5, (px, pz) => surf(px, Math.min(pz, edgeZ(px) - 0.01)));
      fRows(2.5, 0.95, 0.2, 0.1, 0.06, 0.3, 0.3, (px, pz) => pastY(px, Math.max(pz, width(px) * 1.3)) + 4e-3);
      fRows(8.45, 2.5, 0.3, 0.3, 0.16, 0.6, 0.35, (px, pz) => pastY(px, Math.min(pz, 8.5)) - 5e-3, X0, XR, 0.11);
      for (let x = zs(); x < X1; x = zn(x, 0.04 + r5() * 0.04)) {
        for (let q = 0; q < 4; q++) {
          const ez = edgeZ(x), dz = 0.02 + Math.pow(r5(), 0.75) * 1.9, z = ez - dz, y0 = surf(x, z) - 8e-3, t = r5();
          const cap = Math.min(0.62, 0.24 + 0.24 * dz);
          if (t < 0.74 || dz < 0.25) clump(pickG(), x, y0, z, cap * (0.55 + 0.45 * r5()), spAt(x, z), 3 + (r5() * (3 + dz * 1.6) | 0), r5, 1.2 + 0.45 * dz);
          else if (t < 0.84) panicle(pickG(), x, y0, z, cap * (1 + 0.35 * r5()), r5);
          else rosette(pickG(), x, y0 + 4e-3, z, 0.07 + 0.06 * r5(), r5);
        }
      }
      for (let x = zs(); x < X1; x = zn(x, 0.06 + r5() * 0.05)) {
        const z0 = -width(x) * 1.16, ez = edgeZ(x);
        if (ez > z0 - 0.05) continue;
        const z = z0 - r5() * (z0 - ez), y0 = groundHeight(x) - 0.01;
        if (isBoard(x) || isBoard(x + 0.3) || isBoard(x - 0.3)) continue;
        clump(pickG(), x, y0, z, 0.09 + 0.1 * r5(), spAt(x, z), 3 + (r5() * 2 | 0), r5, 1.1);
      }
      for (let x = zs(); x < X1; x = zn(x, 0.07 + r5() * 0.06)) {
        for (let q = 0; q < 3; q++) {
          const z = width(x) * 1.3 + 0.1 + r5() * (2.55 - width(x) * 1.3), y0 = pastY(x, z) - 0.012, t = r5();
          if (isBoard(x) && z < width(x) + 0.4) continue;
          if (t < 0.86) clump(pickG(), x, y0, z, 0.14 + 0.14 * r5(), spAt(x, z), 3 + (r5() * 2 | 0), r5, 1.15);
          else rosette(pickG(), x, y0 + 4e-3, z, 0.08 + 0.05 * r5(), r5);
        }
      }
      for (let x = zs(); x < XR; x = zn(x, 0.07 + r5() * 0.06)) {
        for (let q = 0; q < 4; q++) {
          const z = 2.5 + r5() * 6, y0 = pastY(x, Math.min(z, 8.5)) - 0.02, t = r5(), d = (z - 2.5) / 6;
          if (t < 0.9) clump(pickG(), x, y0, z, (0.24 + 0.2 * r5()) * (1 + 0.3 * d), spAt(x, z), 3 + (r5() * 2 | 0), r5, 1.6 + 0.6 * d);
          else panicle(pickG(), x, y0, z, 0.4 + 0.2 * r5(), r5);
        }
      }
      fRows(8.45, 2.5, 0.3, 0.3, 0.16, 0.6, 0.35, (px, pz) => pastY(px, Math.min(pz, 8.5)) - 5e-3, XR, X1, 0.11);
      for (let x = zs(XR); x < X1; x = zn(x, 0.07 + r5() * 0.06)) for (let q = 0; q < 4; q++) {
        const z = 2.5 + r5() * 6, y0 = pastY(x, Math.min(z, 8.5)) - 0.02, t = r5(), d = (z - 2.5) / 6;
        if (t < 0.9) clump(pickG(), x, y0, z, (0.24 + 0.2 * r5()) * (1 + 0.3 * d), spAt(x, z), 3 + (r5() * 2 | 0), r5, 1.6 + 0.6 * d);
        else panicle(pickG(), x, y0, z, 0.4 + 0.2 * r5(), r5);
      }
      const XF = span - 22, XE = X1, pickG8 = () => pgNs[zone]++ & 7 ? flatB : flatL;
      fRows(-0.95, -1.62, 0.12, 0.08, 0.12, 0.22, 0.3, (px, pz) => groundHeight(px) + 2e-3, XF, XE);
      fRows(-1.62, -3.55, 0.105, 0.09, 0.32, 0.22, 0.5, (px, pz) => surf(px, Math.min(pz, edgeZ(px) - 0.01)), XF, XE);
      for (let x = zs(XF); x < XE; x = zn(x, 0.04 + r5() * 0.04)) for (let q = 0; q < 4; q++) {
        const ez = edgeZ(x), dz = 0.02 + Math.pow(r5(), 0.75) * 1.9, z = ez - dz, y0 = surf(x, z) - 8e-3, t = r5(), cap = Math.min(0.62, 0.24 + 0.24 * dz);
        if (t < 0.8 || dz < 0.25) clump(pickG8(), x, y0, z, cap * (0.55 + 0.45 * r5()), spAt(x, z), 3 + (r5() * (3 + dz * 1.6) | 0), r5, 1.2 + 0.45 * dz);
        else if (t < 0.9) panicle(pickG8(), x, y0, z, cap * (1 + 0.35 * r5()), r5);
        else rosette(pickG8(), x, y0 + 4e-3, z, 0.07 + 0.06 * r5(), r5);
      }
      for (let x = zs(XF); x < XE; x = zn(x, 0.03 + r5() * 0.03)) {
        const z = -width(x) * 1.12 - r5() * Math.max(0, -width(x) * 1.12 - edgeZ(x)), y0 = groundHeight(x) - 0.01;
        clump(pickG8(), x, y0, z, 0.14 + 0.16 * r5(), spAt(x, z), 3 + (r5() * 3 | 0), r5, 1.2);
      }
      for (let x = zs(XF + 0.5); x < XE; x = zn(x, 1.6 + r5() * 2.2)) {
        const z = -(2 + r5() * 1.4), y = surf(x, z), sz = 0.12 + 0.12 * r5();
        if (r5() < 0.55) bush(x, y, z, sz * 1.8, sz * 1.2, sz * 1.5, greens[r5() * 4 | 0], r5() * 3, pickG8() === flatB ? flatB : flatL, surf);
        else {
          rock(x, y, z, sz * 1.4, sz * 0.8, sz * 1.1, stones[r5() * 4 | 0], r5() * 3, flatL, 0.12, surf);
          softShadow(x + sz * 0.3, z - sz * 0.15, y + 0.025, sz * 2.2, sz * 1.6, 0.45, surf);
        }
      }
    }
  }
  {
    const lc = ["#7d8a45", "#a39a4a", "#b08a3e", "#94603a", "#7f7a3a", "#b59a5c"].map(hex);
    let s4 = 4242;
    const r4 = () => {
      s4 = Math.imul(s4, 1664525) + 1013904223 >>> 0;
      return s4 / 4294967296;
    };
    for (let k = 0; k < 200; k++) {
      const x = LEAF[0] - 1 + r4() * (LEAF[1] - LEAF[0] + 2), w = width(x), z = (r4() * 2 - 1) * w * 1.05;
      if (Math.abs(z) < 0.38) continue;
      const a = r4() * Math.PI * 2, L = 0.07 + r4() * 0.06, Wd = L * (0.5 + r4() * 0.15), tone = 0.85 + r4() * 0.25;
      const col = lc[r4() * lc.length | 0].map((v) => Math.min(1, v * tone)), dark = col.map((v) => v * 0.72), cs = Math.cos(a), sn = Math.sin(a), n = 8;
      const P = (u, v) => {
        const px = x + u * cs - v * sn;
        return [px, groundHeight(px) + 0.016, z + u * sn + v * cs];
      };
      const ring = [];
      for (let i = 0; i < n; i++) {
        const A = i / n * 6.2832, e = 1 + 0.08 * Math.sin(A * 3 + k);
        ring.push(P(Math.cos(A) * L * e, Math.sin(A) * Wd * e));
      }
      const c0 = [...dark, 1], c1 = [...col, 1];
      for (let i = 0; i < n; i++) tri(flatB, [P(0, 0), ring[i], ring[(i + 1) % n]], [c0, c1, c1]);
    }
  }
  const kit = window.buildArtKit ? window.buildArtKit({ B, scene, groundHeight, breakables, checkpoints, finish }) : null;
  for (const m of scene.meshes) if (/^spike-/.test(m.name)) softShadow(m.position.x + 0.03, m.position.z, groundHeight(m.position.x) + (onWood(m.position.x, m.position.z, 0) ? 0.034 : 0.02), 0.2, 0.17, 0.5);
  if (kit && kit.built && kit.built.thistles) {
    let s9 = 9091;
    const r9 = () => {
      s9 = Math.imul(s9, 1664525) + 1013904223 >>> 0;
      return s9 / 4294967296;
    };
    const done = /* @__PURE__ */ new Set(), extraDeck = [];
    for (let ti = 0; ti < kit.built.thistles.length; ti++) {
      let t = kit.built.thistles[ti];
      let x = t.position.x;
      const z = t.position.z;
      if (!onWood(x, z, 0)) continue;
      if (kit.built.thistleDeck && t.metadata && t.metadata.si !== void 0) {
        const nt = kit.built.thistleDeck[t.metadata.si].createInstance(t.name + "-d");
        nt.position.copyFrom(t.position);
        nt.rotation.copyFrom(t.rotation);
        nt.scaling.copyFrom(t.scaling);
        nt.scaling.x *= 1.3;
        nt.scaling.z *= 1.3;
        nt.isPickable = false;
        nt.metadata = t.metadata;
        t.dispose();
        kit.built.thistles[ti] = nt;
        t = nt;
      }
      {
        let bd = 0.16, bg = null;
        for (const g of deckGaps) {
          const d = Math.abs(g - x);
          if (d < bd) {
            bd = d;
            bg = g;
          }
        }
        if (bg !== null) {
          x = bg;
          t.position.x = bg;
        }
      }
      const top = groundHeight(x) + 0.03;
      t.position.y = top + 0.012;
      if (kit.built.thistleDeck && t.metadata && t.metadata.si !== void 0) {
        let g2 = null, bd2 = 9;
        for (const g of deckGaps) {
          const d = Math.abs(g - x);
          if (d > 0.18 && d < 0.5 && d < bd2) {
            bd2 = d;
            g2 = g;
          }
        }
        if (g2 !== null) {
          const ct = kit.built.thistleDeck[(t.metadata.si + 1) % 3].createInstance(t.name + "-c"), cz = z + (r9() < 0.5 ? -0.16 : 0.16);
          ct.position.set(g2, groundHeight(g2) + 0.042, cz);
          ct.rotation.y = r9() * 6.283;
          const sc = 0.8 + 0.2 * r9();
          ct.scaling.set(sc * 1.25, sc * (0.85 + 0.15 * r9()), sc * 1.25);
          ct.isPickable = false;
          ct.metadata = { decoration: true, kit: true, noshadow: true };
          extraDeck.push(ct);
        }
      }
      const key = Math.round(x * 4) + "," + Math.round(z * 4);
      if (done.has(key)) continue;
      done.add(key);
      blob(litB, rockLo[r9() * 3 | 0], x, top, z, 0.15 + 0.04 * r9(), 0.045, 0.12 + 0.03 * r9(), [0.27, 0.21, 0.14], r9() * 6, false, 0.2, 0.55, 1);
      for (let q = 0; q < 3; q++) {
        const a = r9() * 6.283, d = 0.07 + 0.05 * r9();
        blob(litB, rockLo[r9() * 3 | 0], x + Math.cos(a) * d, top + 0.01, z + Math.sin(a) * d * 0.8, 0.06 + 0.03 * r9(), 0.03, 0.05, [0.3 + 0.06 * r9(), 0.4 + 0.06 * r9(), 0.15], r9() * 6, false, 0.25, 0.6, 0.7);
      }
      owOff = true;
      for (let q = 0; q < 4; q++) {
        const a = r9() * 6.283;
        clump(pick(), x + Math.cos(a) * 0.12, top + 5e-3, z + Math.sin(a) * 0.1, 0.08 + 0.06 * r9(), 0, 3, r9, 1);
      }
      owOff = false;
      softShadow(x + 0.04, z - 0.02, top + 6e-3, 0.26, 0.2, 0.5, (px) => groundHeight(px) + 0.03);
    }
    for (const e of extraDeck) kit.built.thistles.push(e);
  }
  if (kit) {
    const bs = kit.built, bb = (m) => m.getBoundingInfo().boundingBox;
    for (const [, post] of bs.signs) softShadow(post.position.x + 0.05, post.position.z - 0.02, groundHeight(post.position.x) + 0.02, 0.3, 0.26, 0.7);
    for (const body of bs.checkpoints.flat().filter((m) => /^chalet-kit-checkpoint-\d/.test(m.name))) softShadow(body.position.x + 0.08, body.position.z - 0.05, groundHeight(body.position.x) + 0.02, 0.52, 0.42, 0.7);
    {
      const gate = bs.gate[0];
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) softShadow(gate.position.x + sx * 0.78 + 0.08, sz * 0.98 - 0.04, groundHeight(gate.position.x) + 0.02, 0.32, 0.28, 0.7);
    }
    for (const m of [...bs.sheds, ...bs.rocks]) {
      const b = bb(m), cx = (b.minimumWorld.x + b.maximumWorld.x) / 2, cz = (b.minimumWorld.z + b.maximumWorld.z) / 2;
      softShadow(cx + 0.12, cz - 0.05, groundHeight(cx) + 0.02, (b.maximumWorld.x - b.minimumWorld.x) / 2 + 0.2, (b.maximumWorld.z - b.minimumWorld.z) / 2 + 0.16, 0.65);
    }
  } else for (const m of [...checkpoints, finish]) softShadow(m.position.x + 0.02, m.position.z - 0.55, groundHeight(m.position.x) + 0.02, 0.2, 0.22, 0.35);
  if (window.alpsPines) {
    const { trees, hillAt } = window.alpsPines;
    for (const [x, z, s] of trees) softShadow(x + 0.16 * s, z - 0.04, hillAt(x) + 0.03, 0.62 * s, 0.5 * s, 0.7, hillAt);
  }
  if (window.alpsForeRocks) {
    const { rocks, slopeY } = window.alpsForeRocks, hs = (px, pz) => slopeY(px, pz) + 0.03;
    for (const [x, z, rx, rz] of rocks) softShadow(x + rx * 0.22, z - rz * 0.12, hs(x, z) + 0.02, rx * 1.4, rz * 1.3, 0.5, hs);
  }
  function build(name, b, material, extra) {
    const m = setDecor(new B.Mesh(name, scene)), vd = new B.VertexData();
    vd.positions = b.pos;
    vd.indices = b.idx;
    vd.colors = b.col;
    if (b.uv) vd.uvs = b.uv;
    if (extra?.normals) {
      vd.normals = [];
      B.VertexData.ComputeNormals(b.pos, b.idx, vd.normals);
    }
    vd.applyToMesh(m);
    m.material = material;
    m.alwaysSelectAsActiveMesh = true;
    m.freezeWorldMatrix();
    m.doNotSyncBoundingInfo = true;
    return m;
  }
  const litMat = new B.StandardMaterial("path-decor-lit", scene);
  litMat.specularColor = B.Color3.Black();
  litMat.diffuseColor = new B.Color3(1, 1, 1);
  litMat.backFaceCulling = false;
  litMat.twoSidedLighting = true;
  const deckTex = PLANKS_TEX ? (() => {
    const mk = (u) => {
      const t = new B.Texture(u, scene, false, false, B.Texture.TRILINEAR_SAMPLINGMODE);
      t.wrapU = t.wrapV = B.Texture.WRAP_ADDRESSMODE;
      t.anisotropicFilteringLevel = 8;
      return t;
    };
    return { c: mk("tex/Planks012_1K-JPG_Color.jpg"), n: mk("tex/Planks012_1K-JPG_NormalGL.jpg"), scale: 1 / 2.7, bump: 0.9, tint: "0.94, 0.86, 0.76" };
  })() : null;
  if (window.MPSurface) window.MPSurface.attach(B, litMat, { deck: deckTex, scale: [2.2, 1.5, 3.2, 2.2], bump: [1.1, 1, 0.85, 1], color: [0.6, 0.78, 0.5, 0.5] });
  function buildLit(nm, src, size, cull, plainKey = null) {
    const groups = /* @__PURE__ */ new Map();
    for (let t = 0; t < src.idx.length; t += 3) {
      const k = Math.floor(src.pos[src.idx[t] * 3] / size);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(src.idx[t], src.idx[t + 1], src.idx[t + 2]);
    }
    for (const [k, tris] of [...groups.entries()].sort((a, b) => a[0] - b[0])) {
      const map = /* @__PURE__ */ new Map(), pos = [], col = [], idx = [];
      for (const vi of tris) {
        let ni = map.get(vi);
        if (ni === void 0) {
          ni = pos.length / 3;
          map.set(vi, ni);
          pos.push(src.pos[vi * 3], src.pos[vi * 3 + 1], src.pos[vi * 3 + 2]);
          col.push(src.col[vi * 4], src.col[vi * 4 + 1], src.col[vi * 4 + 2], src.col[vi * 4 + 3]);
        }
        idx.push(ni);
      }
      const m = build(k === plainKey ? nm : nm + "." + k, { pos, idx, col }, litMat, { normals: true });
      if (cull) {
        m.alwaysSelectAsActiveMesh = false;
        m.doNotSyncBoundingInfo = false;
        m.refreshBoundingInfo();
        m.doNotSyncBoundingInfo = true;
      }
    }
  }
  buildLit("path-decor", litB, 10, true, -1);
  buildLit("alpine-flowers-lit", litS, 12, true);
  buildLit("alpine-lite-lit", litL, 12, true);
  if (VEG) vegPlant();
  if (VEG) {
    VEG.build(B, scene, "path-decor-veg.", vegB, 10);
    VEG.build(B, scene, "alpine-flowers-veg.", vegS, 12);
    VEG.build(B, scene, "alpine-lite-veg.", vegL, 12);
    for (const m of VEG.build(B, scene, "alpine-lite-vlo.", vegLo, 12)) m.setEnabled(false);
  }
  if (window.alpsPaths && window.alpsPaths.length) {
    const hp = { pos: [], idx: [], col: [], uv: [] }, hill = window.alpsPines ? window.alpsPines.hillAt : ((x) => groundHeight(x) + 0.12);
    const hAt = (x, z) => z <= 2 ? groundHeight(x) : z < 3.7 ? groundHeight(x) - 0.02 + (hill(x) - groundHeight(x) + 0.02) * (z - 2) / 1.7 : hill(x);
    const trackY = (x, z) => groundHeight(x) + 0.014 - 0.03 * Math.min(1, Math.abs(z) / width(x)) ** 4;
    const US2 = [-1, -0.6, -0.2, 0.2, 0.6, 1], dirt = hex("#8a7150"), worn = hex("#a88d63"), turf = hex("#5f7a34");
    for (const P of window.alpsPaths) {
      const base = hp.pos.length / 3;
      let sLen = 0;
      for (let i = 0; i < P.length; i++) {
        const [x, z] = P[i], [xa, za] = P[Math.max(0, i - 1)], [xb, zb] = P[Math.min(P.length - 1, i + 1)], tx = xb - xa, tz = zb - za, tl = Math.hypot(tx, tz) || 1, nx = -tz / tl, nz = tx / tl;
        if (i) sLen += Math.hypot(x - P[i - 1][0], z - P[i - 1][1]);
        const wE = width(x), mo = smooth(wE + 0.55, wE - 0.02, z);
        const w = 0.2 + 0.06 * (1 - i / (P.length - 1)) + 0.02 * Math.sin(sLen * 1.9 + P[0][0]) + 0.2 * mo * mo;
        US2.forEach((u, k) => {
          const au = Math.abs(u), en = au > 0.9 ? 0.03 * Math.sin(sLen * 3.3 + P[0][0] * 1.3 + (u > 0 ? 0 : 2.1)) + 0.015 * Math.sin(sLen * 6.1 + (u > 0 ? 1 : 4)) : 0, px = x + nx * (u * w + en), pz = z + nz * (u * w + en);
          let c = au > 0.9 ? mix(dirt, turf, 0.7 * (1 - mo)) : mix(worn, dirt, au * 0.8);
          const kk = 0.92 + 0.08 * Math.sin(i * 1.3 + k);
          const sp = 0.9 + 0.1 * Math.sin(px * 3.1 + pz * 2.3) + 0.06 * Math.sin(px * 7.7 - pz * 5.9);
          c = c.map((v) => v * kk * sp);
          c = mix(c, surfaceAt(px).map((v) => v * 0.9), 0.55 * mo * smooth(wE + 0.25, wE - 0.05, pz));
          const yOn = hAt(px, pz) + 0.032 - 0.01 * au, yTr = pz < wE + 0.02 ? trackY(px, pz) + 4e-3 : groundHeight(px) + 0.012;
          hp.pos.push(px, yOn + (yTr - yOn) * smooth(wE + 0.4, wE - 0.02, pz), pz);
          hp.col.push(c[0] * 1.16, c[1] * 1.16, c[2] * 1.16, 0.9);
          hp.uv.push(sLen * 1.25, (u + 1) * 0.5);
        });
      }
      const nU = US2.length;
      for (let i = 0; i + 1 < P.length; i++) for (let k = 0; k + 1 < nU; k++) {
        const a = base + i * nU + k, b2 = a + 1, c2 = a + nU, d2 = c2 + 1;
        hp.idx.push(a, c2, b2, b2, c2, d2);
      }
    }
    const pm = setDecor(new B.Mesh("house-paths", scene)), vd = new B.VertexData();
    vd.positions = hp.pos;
    vd.indices = hp.idx;
    vd.colors = hp.col;
    vd.uvs = hp.uv;
    vd.normals = [];
    B.VertexData.ComputeNormals(hp.pos, hp.idx, vd.normals);
    for (let i = 1; i < vd.normals.length; i += 3) if (vd.normals[i] < 0) {
      vd.normals[i - 1] *= -1;
      vd.normals[i] *= -1;
      vd.normals[i + 1] *= -1;
    }
    vd.applyToMesh(pm);
    const pmM = new B.StandardMaterial("house-path-mat", scene);
    pmM.diffuseColor = B.Color3.White();
    pmM.specularColor = B.Color3.Black();
    pmM.backFaceCulling = false;
    pmM.zOffset = -2;
    {
      const tx = new B.DynamicTexture("house-path-tex", { width: 512, height: 256 }, scene, true), c = tx.getContext(), W = 512, H = 256;
      let q = 7340033;
      const R = () => (q = q * 16807 % 2147483647) / 2147483647;
      const wrapX = (f) => {
        for (const dx of [-W, 0, W]) f(dx);
      };
      c.fillStyle = "#ded2bd";
      c.fillRect(0, 0, W, H);
      {
        const g = c.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, "rgba(70,90,40,0.38)");
        g.addColorStop(0.16, "rgba(90,80,50,0.1)");
        g.addColorStop(0.36, "rgba(255,248,230,0.16)");
        g.addColorStop(0.64, "rgba(255,248,230,0.16)");
        g.addColorStop(0.84, "rgba(90,80,50,0.1)");
        g.addColorStop(1, "rgba(70,90,40,0.38)");
        c.fillStyle = g;
        c.fillRect(0, 0, W, H);
      }
      for (let i = 0; i < 70; i++) {
        const x = R() * W, y = H * (0.1 + 0.8 * R()), r = 10 + R() * 40, dk = R() < 0.55;
        wrapX((dx) => {
          const g = c.createRadialGradient(x + dx, y, 0, x + dx, y, r);
          g.addColorStop(0, dk ? "rgba(80,60,40,0.14)" : "rgba(255,250,236,0.14)");
          g.addColorStop(1, "rgba(0,0,0,0)");
          c.fillStyle = g;
          c.fillRect(x + dx - r, y - r, 2 * r, 2 * r);
        });
      }
      for (let i = 0; i < 24; i++) {
        let x = R() * W, y = H * (0.2 + 0.6 * R());
        c.strokeStyle = `rgba(70,52,34,${0.18 + R() * 0.16})`;
        c.lineWidth = 0.6 + R() * 0.6;
        c.beginPath();
        c.moveTo(x, y);
        for (let k = 0; k < 4; k++) {
          x += 6 + R() * 12;
          y += (R() - 0.5) * 10;
          c.lineTo(x, y);
        }
        c.stroke();
      }
      for (let i = 0; i < 420; i++) {
        const x = R() * W, y = H * (0.08 + 0.84 * R()), r = 0.8 + R() * R() * 4.2, tn = 150 + R() * 80 | 0, ed = Math.abs(y / H - 0.5) * 2;
        if (R() < ed * 0.5) continue;
        wrapX((dx) => {
          c.fillStyle = "rgba(50,40,30,0.32)";
          c.beginPath();
          c.ellipse(x + dx + r * 0.25, y + r * 0.35, r * 1.05, r * 0.75, 0, 0, 6.283);
          c.fill();
          c.fillStyle = `rgb(${tn},${tn - 6},${tn - 16})`;
          c.beginPath();
          c.ellipse(x + dx, y, r, r * 0.72, R() * 3, 0, 6.283);
          c.fill();
          if (r > 1.6) {
            c.fillStyle = "rgba(255,255,248,0.35)";
            c.beginPath();
            c.ellipse(x + dx - r * 0.3, y - r * 0.25, r * 0.4, r * 0.25, 0, 0, 6.283);
            c.fill();
          }
        });
      }
      for (let i = 0; i < 260; i++) {
        const top = R() < 0.5, x = R() * W, y0 = top ? R() * H * 0.2 : H - R() * H * 0.2, L = 5 + R() * 14, lean = (R() - 0.5) * 6;
        c.strokeStyle = `rgba(${60 + R() * 40 | 0},${90 + R() * 50 | 0},${36 + R() * 20 | 0},${0.45 + R() * 0.35})`;
        c.lineWidth = 0.8 + R() * 0.9;
        const sg = top ? 1 : -1;
        wrapX((dx) => {
          c.beginPath();
          c.moveTo(x + dx, y0 - sg * 2);
          c.quadraticCurveTo(x + dx + lean * 0.5, y0 + sg * L * 0.5, x + dx + lean, y0 + sg * L);
          c.stroke();
        });
      }
      tx.update();
      tx.wrapU = B.Texture.WRAP_ADDRESSMODE;
      tx.wrapV = B.Texture.CLAMP_ADDRESSMODE;
      tx.anisotropicFilteringLevel = 8;
      pmM.diffuseTexture = tx;
    }
    if (window.MPSurface) window.MPSurface.attach(B, pmM, { far: 14, scale: [3.4, 1, 1, 1], bump: [0.6, 0, 0, 0], color: [0.3, 0, 0, 0] });
    pm.material = pmM;
    pm.receiveShadows = true;
    pm.freezeWorldMatrix();
  }
  const flatMat = new B.StandardMaterial("verge-paint", scene);
  flatMat.disableLighting = true;
  flatMat.emissiveColor = B.Color3.White();
  flatMat.backFaceCulling = false;
  flatMat.diffuseTexture = atlas;
  flatMat.diffuseColor = B.Color3.White();
  flatMat.alphaCutOff = 0.45;
  flatMat.useAlphaFromDiffuseTexture = true;
  flatMat.transparencyMode = B.Material.MATERIAL_ALPHATEST;
  {
    const WindPlugin = class extends B.MaterialPluginBase {
      constructor(mat2) {
        super(mat2, "GrassWind", 200, { GRASS_WIND: false });
        this._enable(true);
        this.t = 0;
      }
      prepareDefines(defines) {
        defines.GRASS_WIND = true;
      }
      getUniforms() {
        return { ubo: [{ name: "gwTime", size: 1, type: "float" }, { name: "gwGust", size: 4, type: "vec4" }], vertex: "uniform float gwTime; uniform vec4 gwGust;" };
      }
      bindForSubMesh(ub) {
        ub.updateFloat("gwTime", this.t);
        {
          const g = window.Wind && window.Wind.gust;
          ub.updateFloat4("gwGust", g ? g.x0 : 0, g ? g.t0 : -1e9, g ? g.amp : 0, 0);
        }
      }
      getClassName() {
        return "WindPlugin";
      }
      getCustomCode(shader) {
        return shader === "vertex" ? { CUSTOM_VERTEX_UPDATE_POSITION: `
          float gwW = 1.0 - color.a;
          float gwPh = positionUpdated.x * 0.9 + positionUpdated.z * 0.35;
          positionUpdated.x += gwW * (sin(gwTime * 1.3 + gwPh) * 0.035 + sin(gwTime * 2.9 + gwPh * 2.3) * 0.012);
          float gs = gwTime - gwGust.y - (positionUpdated.x - gwGust.x) / 12.0;
          float ge = gs <= 0.0 ? 0.0 : (gs < 0.6 ? smoothstep(0.0, 1.0, gs / 0.6) : (gs < 3.1 ? 1.0 : (gs < 6.1 ? smoothstep(0.0, 1.0, 1.0 - (gs - 3.1) / 3.0) : 0.0)));
          positionUpdated.x += gwW * gwGust.z * ge * (0.10 + 0.04 * sin(gwTime * 5.0 + gwPh));` } : null;
      }
    };
    const wp = new WindPlugin(flatMat);
    scene.onBeforeRenderObservable.add(() => {
      wp.t = window.__windT ?? performance.now() / 1e3;
    });
  }
  function buildSplit(name, b, material, size) {
    const groups = /* @__PURE__ */ new Map();
    for (let t = 0; t < b.idx.length; t += 3) {
      const k = Math.floor(b.pos[b.idx[t] * 3] / size);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(b.idx[t], b.idx[t + 1], b.idx[t + 2]);
    }
    for (const [k, tris] of [...groups.entries()].sort((a, c) => a[0] - c[0])) {
      const map = /* @__PURE__ */ new Map(), pos = [], col = [], uv = [], idx = [];
      for (const vi of tris) {
        let ni = map.get(vi);
        if (ni === void 0) {
          ni = pos.length / 3;
          map.set(vi, ni);
          pos.push(b.pos[vi * 3], b.pos[vi * 3 + 1], b.pos[vi * 3 + 2]);
          col.push(b.col[vi * 4], b.col[vi * 4 + 1], b.col[vi * 4 + 2], b.col[vi * 4 + 3]);
          uv.push(b.uv[vi * 2], b.uv[vi * 2 + 1]);
        }
        idx.push(ni);
      }
      const m = build(name + "." + k, { pos, idx, col, uv }, material);
      m.alwaysSelectAsActiveMesh = false;
      m.doNotSyncBoundingInfo = false;
      m.refreshBoundingInfo();
      m.doNotSyncBoundingInfo = true;
    }
  }
  buildSplit("alpine-flowers", flatB, flatMat, 12);
  buildSplit("alpine-lite", flatL, flatMat, 12);
  {
    let enzian = function(buf, x, y, z, H, rr) {
      const lean = (rr() - 0.5) * 0.12, sc0 = [0.22, 0.33, 0.18], sc1 = [0.42, 0.52, 0.28], tone = 0.9 + rr() * 0.2;
      ribbon(buf, [x, y, z], [0, H, 0], [lean * H, 0, 0], [1, 0, 0], 0.017, PROF_BLADE, TS3, sc0, sc1, 0, 0.3);
      const lc0 = [0.17 * tone, 0.3 * tone, 0.22 * tone], lc1 = [0.45 * tone, 0.6 * tone, 0.44 * tone];
      [0.06, 0.2, 0.36, 0.52, 0.68].forEach((t, i) => {
        const [sx, sy] = stemAt(x, y, H, lean, t), L = H * (0.34 - 0.3 * t) * (0.85 + 0.3 * rr());
        for (const dx of [-1, 1]) leaf(buf, [sx, sy, z + dx * 0.01 * (i % 2 ? 1 : -1)], dx, L, 0.5 + 0.15 * rr(), 0.35 + 0.15 * rr(), L * 0.36, lc0, lc1, 0.3 * t, 0.3 * t + 0.25);
      });
      [0.5, 0.64, 0.77, 0.89, 1].forEach((t, i) => {
        const [sx, sy] = stemAt(x, y, H, lean, t), n = i === 4 ? 5 : 7 + (rr() * 3 | 0), a0 = rr() * 6.28, from = buf.col.length;
        for (let k = 0; k < n; k++) {
          const a = a0 + k / n * 6.283, rad = (i === 4 ? 0.02 : 0.045) * (0.8 + 0.4 * rr());
          bloom(buf, sx + Math.cos(a) * rad, sy + Math.sin(a) * rad * 0.35 + 0.012 * rr(), z - 0.02 - 0.03 * Math.max(0, -Math.sin(a)), 0.028 + 0.016 * rr(), 1, rr() * 3);
        }
        wbl(buf, from, 0.3 * Math.pow(t, 1.3));
      });
    }, germer = function(buf, x, y, z, H, rr) {
      const lean = (rr() - 0.5) * 0.1, tone = 0.9 + rr() * 0.2, lc0 = [0.2 * tone, 0.36 * tone, 0.14 * tone], lc1 = [0.52 * tone, 0.7 * tone, 0.3 * tone];
      ribbon(buf, [x, y, z], [0, H, 0], [lean * H, 0, 0], [1, 0, 0], 0.02, PROF_BLADE, TS3, [0.25, 0.36, 0.16], [0.48, 0.56, 0.3], 0, 0.3);
      const nl = 7 + (rr() * 3 | 0);
      for (let k = 0; k < nl; k++) {
        const t = 0.04 + 0.5 * k / nl, [sx, sy] = stemAt(x, y, H, lean, t), L = H * (0.4 - 0.35 * t) * (0.85 + 0.3 * rr()), dx = k % 2 ? 1 : -1;
        leaf(buf, [sx, sy, z - 0.02 * Math.sin(k * 2.4)], dx * (0.55 + 0.45 * rr()), L, 0.75 + 0.2 * rr(), 0.3 + 0.2 * rr(), L * 0.42, lc0, lc1, 0.2 * t, 0.2 * t + 0.3);
      }
      const from = buf.col.length;
      for (let b = 0; b < 6; b++) {
        const t = 0.62 + 0.36 * b / 5, [sx, sy] = stemAt(x, y, H, lean, t), dx = b % 2 ? 1 : -1, L = H * (0.2 - 0.14 * b / 5) * (0.8 + 0.4 * rr());
        ribbon(buf, [sx, sy, z - 0.01], [dx * L, L * 0.55, 0], [dx * L * 0.1, -L * 0.15, 0], [0, 1, 0], 6e-3, PROF_BLADE, TS2, [0.36, 0.44, 0.22], [0.5, 0.56, 0.3], 0.3 * t, 0.35 * t + 0.1);
        for (let k = 0; k < 6; k++) {
          const q = (k + 0.5) / 6;
          bloom(buf, sx + dx * L * q, sy + L * 0.55 * q - L * 0.12 * q * q + (rr() - 0.5) * 0.02, z - 0.03, 0.017 + 9e-3 * rr(), 2, rr() * 3);
        }
      }
      for (let k = 0; k < 8; k++) {
        const t = 0.88 + 0.12 * k / 7, [sx, sy] = stemAt(x, y, H, lean, t);
        bloom(buf, sx + (rr() - 0.5) * 0.03, sy, z - 0.03, 0.019 + 8e-3 * rr(), 2, rr() * 3);
      }
      for (let i = from; i < buf.col.length; i += 4) {
        buf.col[i] *= 0.86;
        buf.col[i + 2] *= 0.82;
      }
      wbl(buf, from, 0.28);
    };
    const seed0 = random.get();
    let fq = 20261201;
    const fr = () => {
      fq = Math.imul(fq, 1664525) + 1013904223 >>> 0;
      return fq / 4294967296;
    };
    const CY = 2.45, CZ = -8.3, surf = (x, z) => groundHeight(x) - slopeD(x, z);
    const lineY = (x, zc, zt) => groundHeight(x) + CY - CY * (zc - CZ) / (zt - CZ);
    const topAt = (x, zc, f) => {
      const a = lineY(x, zc, -width(x)), b = lineY(x, zc, 0);
      return a + (b - a) * f;
    };
    const hz = [...breakables.map((b) => b.position.x), ...scene.meshes.filter((m) => /^spike-\d+$/.test(m.name)).map((m) => m.position.x)];
    const fore = (window.alpsForeRocks?.rocks || []).map(([x, z, rx, rz]) => [x, z, Math.max(rx, rz)]).concat(window.alpsForeRocks?.bushes || [], window.artDecoVeg?.bushes || [], decoRocks.filter((r) => r[1] < -1.5).map(([x, z, rx, rz]) => [x, z, Math.max(rx, rz)]));
    const free = (x, z, r) => hz.every((h) => Math.abs(h - x) > 2.2) && fore.every(([fx, fz, fw]) => Math.hypot(fx - x, (fz - z) * 1.3) > fw + r + 0.12);
    const wbl = (buf, from, w) => {
      for (let i = from; i < buf.col.length; i += 4) buf.col[i + 3] = 1 - w;
    };
    const leaf = (buf, P, dx, L, up, droop, W, c0, c1, w0, w1) => {
      const ax = [dx * L * 0.8, L * up, -0.08 * L], al = Math.hypot(ax[0], ax[1]) || 1;
      ribbon(buf, P, ax, [dx * L * 0.2, -L * droop, 0], [-ax[1] / al, ax[0] / al, 0], W, PROF_LEAF, TS3, c0, c1, w0, w1);
    };
    const stemAt = (x, y, H, lean, t) => [x + lean * H * t * t, y + H * t];
    const groups = [], KINDS = ["gras", "enzian", "germer", "fels", "farn"];
    let prevK = -1, gi2 = 0;
    for (let x = 6 + fr() * 5; x < span - 6; x += 9 + fr() * 11) {
      let k;
      do
        k = fr() * KINDS.length | 0;
      while (k === prevK);
      let z = -(1.95 + fr() * 0.6), ok = false;
      for (let t = 0; t < 6 && !ok; t++) {
        if (free(x, z, k === 3 ? 0.6 : 0.45)) ok = true;
        else x += 0.9;
      }
      if (!ok) continue;
      prevK = k;
      const gid = gi2++, rr = (() => {
        let q = fr() * 4294967296 >>> 0;
        return () => {
          q = Math.imul(q, 1664525) + 1013904223 >>> 0;
          return q / 4294967296;
        };
      })();
      const flat = { pos: [], idx: [], col: [], uv: [] }, lit = { pos: [], idx: [], col: [] }, y = surf(x, z) - 0.01;
      const f = KINDS[k] === "fels" ? 0.05 + 0.3 * rr() : 0.3 + 0.65 * rr(), H = topAt(x, z, f) - y;
      const hf = (px, pz = z) => surf(px, pz);
      let r = 0.45;
      if (KINDS[k] === "gras") {
        for (let c = 0; c < 3; c++) clump(flat, x + (c - 1) * 0.16 + (rr() - 0.5) * 0.08, y, z + (rr() - 0.5) * 0.12, H / 1.07 * (c === 1 ? 1 : 0.8 + 0.12 * rr()), [0, 2, 4, 1][rr() * 4 | 0], 8 + (rr() * 5 | 0), rr, 1.5 + 0.6 * rr());
        for (let p = 0, n = 3 + (rr() * 3 | 0); p < n; p++) panicle(flat, x + (rr() - 0.5) * 0.45, y, z + (rr() - 0.5) * 0.12, H * (0.86 + 0.1 * rr()), rr);
      } else if (KINDS[k] === "enzian") {
        enzian(flat, x, y, z, H, rr);
        if (rr() < 0.6) enzian(flat, x + 0.22 + 0.1 * rr(), surf(x + 0.25, z + 0.06) - 0.01, z + 0.06, H * (0.7 + 0.15 * rr()), rr);
        clump(flat, x - 0.12, y, z - 0.04, H * 0.32, 0, 7, rr, 1.3);
        clump(flat, x + 0.1, y, z - 0.08, H * 0.26, 4, 6, rr, 1.2);
      } else if (KINDS[k] === "germer") {
        germer(flat, x, y, z, H, rr);
        clump(flat, x + 0.2, y, z - 0.05, H * 0.36, 2, 7, rr, 1.3);
        panicle(flat, x - 0.25, y, z, H * 0.55, rr);
      } else if (KINDS[k] === "fels") {
        const rx = 0.4 + 0.16 * rr(), ry = (H + 0.04) / 0.73, rz = rx * (0.75 + 0.2 * rr());
        r = rx + 0.1;
        rock(x, y + 0.01, z - 0.05, rx, ry, rz, stones[rr() * stones.length | 0], rr() * 6.28, lit, 0.22, hf);
        for (const sd of [-1, 1]) clump(flat, x + sd * (rx * 0.85 + 0.05), surf(x + sd * rx * 0.9, z - 0.1) - 0.01, z - 0.1, H * (0.55 + 0.2 * rr()), [0, 2, 4][rr() * 3 | 0], 7, rr, 1.3);
        panicle(flat, x + rx * 0.7, surf(x + rx * 0.7, z - 0.12), z - 0.12, H * (0.8 + 0.1 * rr()), rr);
      } else {
        for (let p = 0; p < 2; p++) fern(x + (p - 0.5) * 0.3, y, z + (rr() - 0.5) * 0.1, H * (p ? 1.35 : 1.6), flat);
        clump(flat, x + 0.05, y, z - 0.06, H * 0.55, 3, 6, rr, 1.3);
      }
      for (let p = 0; p < 4; p++) {
        const px = x + (rr() - 0.5) * 0.9;
        rosette(flat, px, surf(px, z - 0.1) - 0.01, z - 0.1 + (rr() - 0.5) * 0.15, 0.1 + 0.08 * rr(), rr);
      }
      softShadow(x + 0.12, z + 0.02, y + 0.03, r * 1.5, r * 0.9, KINDS[k] === "fels" ? 0.55 : 0.4, hf);
      const mm = [];
      if (flat.idx.length) {
        const m = build("alpine-fg." + gid, flat, flatMat);
        m.alwaysSelectAsActiveMesh = false;
        m.doNotSyncBoundingInfo = false;
        m.refreshBoundingInfo();
        m.doNotSyncBoundingInfo = true;
        mm.push(m);
      }
      if (lit.idx.length) {
        const m = build("alpine-fg-rock." + gid, lit, litMat, { normals: true });
        m.alwaysSelectAsActiveMesh = false;
        m.doNotSyncBoundingInfo = false;
        m.refreshBoundingInfo();
        m.doNotSyncBoundingInfo = true;
        mm.push(m);
      }
      groups.push({ x, z, kind: KINDS[k], H, top: y + H, meshes: mm });
    }
    random.set(seed0);
    window.artForeground = groups.map((g) => ({ x: +g.x.toFixed(2), z: +g.z.toFixed(2), kind: g.kind, h: +g.H.toFixed(2), top: +g.top.toFixed(3), meshes: g.meshes.map((m) => m.name) }));
    scene.onBeforeRenderObservable.add(() => {
      const cam = scene.activeCamera;
      if (!cam) return;
      for (const g of groups) {
        const d = g.z - cam.position.z, v = Math.max(0, Math.min(1, (d - 0.9) / 1.4)), on = v > 0.02 && Math.abs(g.x - cam.position.x) < 14;
        for (const m of g.meshes) {
          if (m.isEnabled() !== on) m.setEnabled(on);
          if (on && m.visibility !== v) m.visibility = v;
        }
      }
    });
  }
  const shadeMat = new B.StandardMaterial("soft-shadows", scene);
  shadeMat.disableLighting = true;
  shadeMat.emissiveColor = B.Color3.White();
  shadeMat.backFaceCulling = false;
  shadeMat.useVertexAlpha = true;
  const shadeMesh = build("soft-shadows", shadeB, shadeMat);
  shadeMesh.hasVertexAlpha = true;
  shadeMesh.alphaIndex = 0;
  const crateDiscs = [];
  for (const [index, crate] of breakables.entries()) {
    const e = crate.getBoundingInfo().boundingBox.extendSize;
    crate.computeWorldMatrix(true);
    const inv = crate.getWorldMatrix().clone().invert(), n = 16, RR = 3, pos = [], col = [], idx = [];
    const cx = crate.position.x + 0.05, cz = crate.position.z - 0.02, rx = e.x * 1.6 + 0.12, rz = e.z * 1.15 + 0.12;
    const put = (wx, wz, a) => {
      const v = B.Vector3.TransformCoordinates(new B.Vector3(wx, groundHeight(wx) + 0.025, wz), inv);
      pos.push(v.x, v.y, v.z);
      col.push(0.06 + 0.02 * (1 - a / 0.72), 0.11 + 0.03 * (1 - a / 0.72), 0.04 + 0.01 * (1 - a / 0.72), a);
    };
    put(cx, cz, 0.72);
    for (let r = 1; r <= RR; r++) for (let i = 0; i < n; i++) {
      const q = i / n * Math.PI * 2;
      put(cx + Math.cos(q) * rx * r / RR, cz + Math.sin(q) * rz * r / RR, 0.72 * (1 - r / RR));
    }
    for (let i = 0; i < n; i++) idx.push(0, 1 + i, 1 + (i + 1) % n);
    for (let r = 0; r < RR - 1; r++) for (let i = 0; i < n; i++) {
      const a0 = 1 + r * n + i, a1 = 1 + r * n + (i + 1) % n, b0 = a0 + n, b1 = a1 + n;
      idx.push(a0, b0, a1, a1, b0, b1);
    }
    const d = setDecor(new B.Mesh("shadow-disc-" + index, scene)), vd = new B.VertexData();
    vd.positions = pos;
    vd.indices = idx;
    vd.colors = col;
    vd.applyToMesh(d);
    d.material = shadeMat;
    d.hasVertexAlpha = true;
    d.alphaIndex = 0;
    d.parent = crate;
    d.isPickable = false;
    d.checkCollisions = false;
    d.alwaysSelectAsActiveMesh = true;
    d.metadata = { decoration: true, noshadow: true, crateDisc: index };
    crateDiscs.push(d);
  }
  let baleN = 0;
  for (const [index, crate] of breakables.entries()) {
    if (crate.isGate) continue;
    {
      const e0 = crate.getBoundingInfo().boundingBox.extendSize, hf = [e0.x, e0.y, e0.z];
      const hs = Math.sin(index * 12.9898 + 4.1) * 43758.5453, S1 = hs - Math.floor(hs), hs2 = Math.sin(index * 78.233 + 1.7) * 24634.6345, S2 = hs2 - Math.floor(hs2), hs3 = Math.sin(index * 39.346 + 9.1) * 13758.5453, S3 = hs3 - Math.floor(hs3);
      const rnd = (a, b = 0, c = 0) => {
        const q = Math.sin(a * 127.1 + b * 311.7 + c * 74.7 + index * 19.19) * 43758.5453;
        return q - Math.floor(q);
      };
      const vn1 = (t, s) => {
        const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f);
        return rnd(i, s) * (1 - u) + rnd(i + 1, s) * u;
      };
      const ss = (a, b, x) => {
        const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
        return t * t * (3 - 2 * t);
      };
      const bk = baleN++, S4 = rnd(91, 7), S5 = rnd(93, 3);
      const yaw = (bk % 2 ? Math.PI / 2 : 0) + (S2 < 0.5 ? -1 : 1) * (0.1 + 0.25 * S1), cy = Math.cos(yaw), sy0 = Math.sin(yaw);
      const endOn = bk % 2 === 1, hb = [hf[0] * (1.1 + 0.3 * S2), hf[1] * (endOn ? 0.74 + 0.12 * S3 : 0.78 + 0.18 * S3), hf[2] * (endOn ? 0.86 + 0.14 * S1 : 0.66 + 0.16 * S1)];
      {
        const E = hb[0] * Math.abs(cy) + hb[2] * Math.abs(sy0), tgt = hf[0] * (0.94 + 0.08 * S4) * Math.cos(Math.abs(Math.atan((groundHeight(crate.position.x + 0.15) - groundHeight(crate.position.x - 0.15)) / 0.3))), k = tgt / E;
        hb[0] *= k;
        hb[2] *= k;
      }
      const bulge = 0.03 + 0.06 * S5, shear = (S4 - 0.5) * 0.03, slope2 = Math.atan((groundHeight(crate.position.x + 0.15) - groundHeight(crate.position.x - 0.15)) / 0.3), ca = Math.cos(slope2), sa = Math.sin(slope2);
      const xf = (x, y, z, nx, ny, nz) => {
        const u = x / hb[0], bw = 1 + bulge * (1 - u * u);
        z *= bw;
        if (y > 0) y *= 1 + 0.6 * bulge * (1 - u * u);
        x += shear * (y + hb[1]) / (2 * hb[1]);
        let X = x * cy - z * sy0, Z = x * sy0 + z * cy, Y = y - hf[1] + hb[1];
        const NX2 = nx * cy - nz * sy0, NZ2 = nx * sy0 + nz * cy;
        const Yr = Y + hf[1], X2 = X * ca - Yr * sa, Y2 = X * sa + Yr * ca - hf[1];
        return [X2, Y2, Z, NX2 * ca - ny * sa, NX2 * sa + ny * ca, NZ2];
      };
      const R = Math.min(0.085 + 0.02 * S2, hb[1] * 0.6, hb[2] * 0.6), N = 56, pos = [], nor = [], col = [], idx = [];
      const PAL = [[1, 0.93, 0.7], [1.04, 0.9, 0.62], [0.93, 0.95, 0.7], [0.96, 0.92, 0.78], [1.02, 0.86, 0.6]][(bk * 3 + Math.floor(S3 * 5)) % 5];
      const tint = [1 + 0.04 * (S1 - 0.5), 1 + 0.04 * (S2 - 0.5), 1 + 0.04 * (S3 - 0.5)];
      const nTw = 2 + (bk + (S5 > 0.5 ? 1 : 0)) % 2, TW = nTw === 2 ? [hb[0] * (0.38 + 0.16 * S3), -hb[0] * (0.38 + 0.16 * S2)] : [hb[0] * (S4 - 0.5) * 0.12, hb[0] * (0.58 + 0.08 * S3), -hb[0] * (0.58 + 0.08 * S2)];
      for (let f = 0; f < 3; f++) for (const sg of [-1, 1]) {
        const a1 = (f + 1) % 3, a2 = (f + 2) % 3, base = pos.length / 3;
        for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
          const P = [];
          P[f] = sg * hb[f];
          P[a1] = (i / N * 2 - 1) * hb[a1];
          P[a2] = (j / N * 2 - 1) * hb[a2];
          const K = P.map((v, k) => Math.max(-(hb[k] - R), Math.min(hb[k] - R, v))), dd = P.map((v, k) => v - K[k]), len = Math.hypot(...dd) || 1e-6, n = dd.map((v) => v / len);
          const fx = [Math.abs(P[0]) / hb[0], Math.abs(P[1]) / hb[1], Math.abs(P[2]) / hb[2]].sort((a, b2) => b2 - a), nearEdge = ss(0.72, 0.98, fx[1]);
          const off = -0.012 * nearEdge * (0.4 + rnd(Math.round(P[0] * 90), Math.round(P[1] * 90), Math.round(P[2] * 90))) - 6e-3 * vn1((P[0] + P[1] * 1.7 + P[2] * 2.3) * 22, 3) * nearEdge;
          const p = K.map((v, k) => v + n[k] * (R + off));
          let x = p[0], y = p[1], z = p[2], r, g, b;
          {
            const kind = bk % 3, yn = (y + hb[1]) / (2 * hb[1]), nL = kind === 0 ? 20 : 6, lay = Math.floor(Math.max(0, Math.min(0.999, yn)) * nL), fr = yn * nL - lay;
            const edge = ss(0, 0.14, fr) * (1 - ss(0.86, 1, fr)), lr = rnd(lay, 31 + kind);
            const stamp = (cx, cz, rad, wx, wz) => {
              const d = Math.hypot(wx - cx, wz - cz);
              return d < rad ? d > rad * 0.72 ? 1 : rnd(Math.round(wx * 300), Math.round(wz * 300), 5) > 0.55 && d > rad * 0.25 && d < rad * 0.6 ? 0.8 : 0 : 0;
            };
            if (kind === 0) {
              const sh = 0.9 + 0.08 * lr;
              r = 0.97 * sh;
              g = 0.95 * sh;
              b = 0.88 * sh;
              if (f === 1 && sg > 0) {
                const ln = Math.sin(z * 150 + 1.2) > 0.55 && Math.abs(x) < hb[0] * 0.8 && Math.abs(z) < hb[2] * 0.8 ? 0.55 : 1;
                r *= ln;
                g *= ln;
                b *= ln;
                const st = stamp(hb[0] * 0.28, hb[2] * 0.1, Math.min(hb[0], hb[2]) * 0.45, x, z);
                if (st) {
                  r = r * (1 - st) + 0.78 * st;
                  g = g * (1 - st) + 0.14 * st;
                  b = b * (1 - st) + 0.12 * st;
                }
              } else {
                const e = 0.78 + 0.22 * edge;
                r *= e;
                g *= e;
                b *= e;
                if (f === 2) {
                  const st = stamp(0, 0, Math.min(hb[0] * 0.55, hb[1] * 0.85), x, y);
                  if (st) {
                    r = r * (1 - st) + 0.78 * st;
                    g = g * (1 - st) + 0.14 * st;
                    b = b * (1 - st) + 0.12 * st;
                  }
                }
              }
            } else if (kind === 1) {
              const pal = [[0.93, 0.78, 0.46], [0.36, 0.56, 0.82], [0.46, 0.7, 0.46], [0.84, 0.4, 0.34], [0.94, 0.8, 0.5], [0.62, 0.48, 0.74]][(lay + bk) % 6], sh = 0.92 + 0.1 * lr, e = 0.72 + 0.28 * edge;
              r = pal[0] * sh * e;
              g = pal[1] * sh * e;
              b = pal[2] * sh * e;
              if (f === 1 && sg > 0) {
                const tab = Math.abs(z) < hb[2] * 0.5 && x > hb[0] * 0.15 && x < hb[0] * 0.65 ? 1 : 0;
                if (tab) {
                  r = 0.97;
                  g = 0.95;
                  b = 0.86;
                }
              }
              if (f === 2 && Math.abs(y) < hb[1] * 0.85 && Math.abs(x) < hb[0] * 0.35 && Math.abs(y + hb[1] * 0.1) < hb[1] * 0.3) {
                r = 0.97;
                g = 0.95;
                b = 0.86;
              }
            } else {
              r = 1;
              g = 0.8;
              b = 0.02;
              if (f === 1 && sg < 0) {
                r *= 0.8;
                g *= 0.8;
              }
              if (f === 2 && sg < 0) {
                if (Math.abs(x) < hb[0] * 0.55 && Math.abs(y - hb[1] * 0.35) < hb[1] * 0.07) {
                  r = 0.1;
                  g = 0.08;
                  b = 0.05;
                } else if (Math.abs(x) < hb[0] * 0.55 && Math.abs(y + hb[1] * 0.25) < hb[1] * 0.22) {
                  r = 0.97;
                  g = 0.95;
                  b = 0.88;
                }
              }
              const sd = 0.94 + 0.06 * vn1(z * 40 + y * 30, 2);
              r *= sd;
              g *= sd;
              b *= sd;
            }
            if (kind < 2 && f !== 0) {
              const dA = Math.min(...TW.map((t) => Math.abs(x - t))), tw = 1 - ss(8e-3, 0.016, dA);
              if (tw > 0) {
                r += (0.74 - r) * tw * 0.9;
                g += (0.16 - g) * tw * 0.9;
                b += (0.14 - b) * tw * 0.9;
                const q = 6e-3 * tw;
                x -= n[0] * q;
                y -= n[1] * q;
                z -= n[2] * q;
              }
            }
          }
          const ao = 0.82 + 0.18 * ss(-hb[1], hb[1] * 0.6, y);
          r *= ao * tint[0];
          g *= ao * tint[1];
          b *= ao * tint[2];
          const Q = xf(x, y, z, n[0], n[1], n[2]);
          pos.push(Q[0], Q[1], Q[2]);
          nor.push(Q[3], Q[4], Q[5]);
          col.push(Math.min(1, r), Math.min(1, g), Math.min(1, b), 1);
        }
        const L = N + 1;
        for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
          const A = base + i * L + j, Bq = A + 1, C = A + L, D = C + 1, u = [0, 1, 2].map((k) => pos[Bq * 3 + k] - pos[A * 3 + k]), v = [0, 1, 2].map((k) => pos[C * 3 + k] - pos[A * 3 + k]);
          const gz = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], dot = gz[0] * nor[A * 3] + gz[1] * nor[A * 3 + 1] + gz[2] * nor[A * 3 + 2];
          if (dot * CONV >= 0) idx.push(A, Bq, C, Bq, D, C);
          else idx.push(A, C, Bq, Bq, C, D);
        }
      }
      for (let s = 0; s < 0; s++) {
        const ax = Math.floor(rnd(s, 21) * 3), sx = rnd(s, 22) < 0.5 ? -1 : 1, sy2 = rnd(s, 23) < 0.5 ? -1 : 1, t = (rnd(s, 24) * 2 - 1) * 0.92;
        const c = [0, 0, 0], o1 = (ax + 1) % 3, o2 = (ax + 2) % 3;
        c[ax] = t * hb[ax];
        c[o1] = sx * (hb[o1] - R * 0.35);
        c[o2] = sy2 * (hb[o2] - R * 0.35);
        const dir = [0, 0, 0];
        dir[o1] = sx * (0.7 + 0.3 * rnd(s, 25));
        dir[o2] = sy2 * (0.7 + 0.3 * rnd(s, 26));
        dir[ax] = (rnd(s, 27) - 0.5) * 1.2;
        const dl = Math.hypot(...dir), L2 = 0.022 + 0.03 * rnd(s, 28), wd = 45e-4, tip = c.map((v, k) => v + dir[k] / dl * L2), side = [0, 0, 0];
        side[ax === 0 ? 1 : 0] = wd;
        const b0 = pos.length / 3, lit = 0.95 + 0.1 * rnd(s, 29);
        for (const q of [c.map((v, k) => v - side[k]), c.map((v, k) => v + side[k]), tip]) {
          const Q = xf(q[0], q[1], q[2], dir[0] / dl, dir[1] / dl, dir[2] / dl);
          pos.push(Q[0], Q[1], Q[2]);
          nor.push(Q[3], Q[4], Q[5]);
          col.push(0.93 * lit * tint[0], 0.79 * lit * tint[1], 0.47 * lit * tint[2], 1);
        }
        idx.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 1);
      }
      const vd = new B.VertexData();
      vd.positions = pos;
      vd.normals = nor;
      vd.colors = col;
      vd.indices = idx;
      vd.applyToMesh(crate);
      crate.setBoundingInfo(new B.BoundingInfo(new B.Vector3(-hf[0], -hf[1], -hf[2]), new B.Vector3(hf[0], hf[1], hf[2])));
      crate.useVertexColors = true;
      crate.hasVertexAlpha = false;
      if (crate.material) {
        crate.material.diffuseColor = new B.Color3(1, 1, 1);
        crate.material.specularColor = new B.Color3(0.02, 0.02, 0.02);
      }
    }
  }
  const flags = [];
  function flagAt(x, y, color, name) {
    const root = new B.TransformNode(name + "-flag-root", scene);
    root.position.set(x, y, -0.65);
    const pole = box(name + "-pole", { width: 0.055, height: 1.85, depth: 0.055 }, new V(0, 0.8, 0), materials.pole, root);
    pole.rotation.z = -0.035;
    const cloth = setDecor(B.MeshBuilder.CreateRibbon(name + "-pennant", {
      pathArray: [
        [new V(0.035, 1.62, -0.025), new V(0.63, 1.48, -0.025), new V(0.4, 1.17, -0.025), new V(0.035, 1.26, -0.025)],
        [new V(0.035, 1.62, 0.025), new V(0.63, 1.48, 0.025), new V(0.4, 1.17, 0.025), new V(0.035, 1.26, 0.025)]
      ],
      sideOrientation: B.Mesh.DOUBLESIDE
    }, scene));
    cloth.parent = root;
    cloth.material = color;
    cloth.isPickable = false;
    flags.push({ root, cloth, phase: flags.length * 0.9 });
    return root;
  }
  if (!kit) {
    for (const [i, cp] of checkpoints.entries()) flagAt(cp.position.x, groundHeight(cp.position.x), materials.teal, "checkpoint" + i);
    flagAt(finish.position.x, groundHeight(finish.position.x), materials.woodLight, "finish");
  }
  const SUN = { dx: 0.4, dz: -0.32 };
  const SUN_U = 8e-3, IMG_W = 2172, IMG_H = 724;
  function sunAt(x) {
    const W = 1280, H = 720, Hp = H * 0.8, sc = Math.max(W / IMG_W, Hp / IMG_H);
    const p = 0.12 + 0.76 * Math.max(0, Math.min(1, x / (span - 20)));
    const sunX = SUN_U * IMG_W * sc - p * (IMG_W * sc - W);
    const sxn = (sunX - W / 2) / (W / 2);
    return { dx: -sxn * 1.25, dz: 0.55, sxn };
  }
  const NX = 18, NZ = 8;
  function shadowTexture(name, stops) {
    const N = 128, d = new Uint8Array(N * N * 4);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const r = Math.hypot(x + 0.5 - N / 2, y + 0.5 - N / 2) / (N / 2);
      let al = stops[stops.length - 1][1];
      if (r <= stops[0][0]) al = stops[0][1];
      else for (let q = 1; q < stops.length; q++) if (r <= stops[q][0]) {
        al = stops[q - 1][1] + (stops[q][1] - stops[q - 1][1]) * (r - stops[q - 1][0]) / (stops[q][0] - stops[q - 1][0]);
        break;
      }
      const i = (y * N + x) * 4;
      d[i] = 18;
      d[i + 1] = 30;
      d[i + 2] = 12;
      d[i + 3] = Math.round(255 * Math.max(0, Math.min(1, al)));
    }
    const t = new B.RawTexture(d, N, N, B.Constants.TEXTUREFORMAT_RGBA, scene, false, false, B.Texture.BILINEAR_SAMPLINGMODE);
    t.hasAlpha = true;
    t.wrapU = t.wrapV = B.Texture.CLAMP_ADDRESSMODE;
    return t;
  }
  function shadowGrid(name, texture, alphaIndex) {
    const m = setDecor(new B.Mesh(name, scene)), vd = new B.VertexData();
    const pos = [], uv = [], idx = [];
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
      pos.push(0, 0, 0);
      uv.push(i / NX, 1 - j / NZ);
    }
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const a = j * (NX + 1) + i, b = a + 1, c2 = a + NX + 1, d = c2 + 1;
      idx.push(a, c2, b, b, c2, d);
    }
    vd.positions = pos;
    vd.indices = idx;
    vd.uvs = uv;
    vd.applyToMesh(m, true);
    const mt = new B.StandardMaterial(name + "-mat", scene);
    mt.disableLighting = true;
    mt.diffuseTexture = texture;
    mt.useAlphaFromDiffuseTexture = true;
    mt.emissiveColor = new B.Color3(0.05, 0.09, 0.04);
    mt.diffuseColor = B.Color3.Black();
    mt.specularColor = B.Color3.Black();
    mt.backFaceCulling = false;
    mt.disableDepthWrite = true;
    mt.zOffset = -2;
    m.material = mt;
    m.alphaIndex = alphaIndex;
    m.alwaysSelectAsActiveMesh = true;
    m.isVisible = false;
    return Object.assign(m, { pos });
  }
  const shadowCore = shadowGrid("shadow-core", shadowTexture("shadow-core-tex", [[0, 1], [0.4, 0.8], [0.75, 0.3], [1, 0]]), 0);
  const shadowContact = shadowGrid("shadow-contact", shadowTexture("shadow-contact-tex", [[0, 0.6], [0.4, 0.42], [1, 0]]), 0);
  const WALL_HX = 0.275, WALL_HZ = 0.775, WALL_EDGE = 0.22;
  const NOCLIP = { alpha: 1, map: (px) => px };
  const colH = new Float64Array(NX + 1);
  function wallClip(cx, rx, pz, alpha) {
    let fa = 1, side = 0, w = 0;
    for (let bi = 0; bi < breakables.length; bi++) {
      const gt = breakables[bi];
      if (!gt.isGate || !gt.isEnabled()) continue;
      const wl = gt.position.x - WALL_HX - 0.04, wh = gt.position.x + WALL_HX + 0.04, left = cx - rx, right = cx + rx;
      if (right <= wl || left >= wh) continue;
      const az = Math.abs(pz), ww = az <= WALL_HZ ? 1 : az >= WALL_HZ + WALL_EDGE ? 0 : 1 - smoothStep((az - WALL_HZ) / WALL_EDGE);
      if (ww <= 0) continue;
      w = ww;
      side = cx < (wl + wh) / 2 ? -1 : 1;
      const room = side < 0 ? wl - left : right - wh;
      fa = Math.min(fa, 1 - ww * (1 - smoothStep(room / (rx * 0.9))));
      const L = left, R = right, S = side, WW = w, WL = wl, WH = wh;
      return { alpha: fa, map: (px) => {
        const t = (px - L) / (2 * rx), tg = S < 0 ? L + t * Math.max(0.02, WL - L) : WH + t * Math.max(0.02, R - WH);
        return px + WW * (tg - px);
      } };
    }
    return NOCLIP;
  }
  function smoothStep(v) {
    v = Math.max(0, Math.min(1, v));
    return v * v * (3 - 2 * v);
  }
  function placeShadow(m, cx, cz, rx, rz, alpha) {
    const pos = m.pos;
    let k = 0, ok, sumFa = 0;
    let haveCol = false;
    for (let j = 0; j <= NZ; j++) {
      const pz = cz + (j / NZ - 0.5) * 2 * rz, clip = wallClip(cx, rx, pz, alpha);
      sumFa += clip.alpha;
      if (clip === NOCLIP) {
        if (!haveCol) {
          for (let i = 0; i <= NX; i++) colH[i] = groundHeight(cx + (i / NX - 0.5) * 2 * rx) + 0.04;
          haveCol = true;
        }
        for (let i = 0; i <= NX; i++) {
          pos[k++] = cx + (i / NX - 0.5) * 2 * rx;
          pos[k++] = colH[i];
          pos[k++] = pz;
        }
      } else for (let i = 0; i <= NX; i++) {
        const px = clip.map(cx + (i / NX - 0.5) * 2 * rx);
        pos[k++] = px;
        pos[k++] = groundHeight(px) + 0.04;
        pos[k++] = pz;
      }
    }
    alpha *= sumFa / (NZ + 1);
    ok = alpha > 0.01;
    m.isVisible = ok;
    m.visibility = Math.min(1, alpha);
    if (ok) (window.MPFastUpdate || ((mm, k2, d) => mm.updateVerticesData(k2, d)))(m, B.VertexBuffer.PositionKind, pos);
  }
  const shadowDbg = { core: null, cx: 0, cz: 0, t: 0, h: 0 };
  const DECK_LIFT = DECK_V === 2 ? 0.075 : 0.03;
  window.courseDeckLift = (x) => {
    let m = 0;
    for (const [a, b] of boards) {
      const u = Math.min((x - (a - 0.2)) / 0.3, (b + 0.2 - x) / 0.3);
      m = Math.max(m, Math.max(0, Math.min(1, u)));
    }
    return DECK_LIFT * m * m * (3 - 2 * m);
  };
  window.courseSurface = (x) => isBoard(x) ? "wood" : isGravel(x) ? "gravel" : "grass";
  const SOUND_PLANKS = [[8.4 - 0.3, 8.4 + 0.3], [60 - 0.3, 60 + 0.3], [122 - 0.3, 122 + 0.3], ...[24, 25, 26, 86, 87, 88].map((x) => [x + 0.2, x + 0.8])];
  window.courseSoundSurface = (x) => SOUND_PLANKS.some(([a, b]) => x > a && x < b) ? "wood" : window.courseSurface(x) === "gravel" ? "grass" : window.courseSurface(x);
  window.courseWoodKind = (x) => {
    if (x > boards[0][0] - 0.2 && x < boards[0][1] + 0.2) return 1;
    if (x > boards[1][0] - 0.2 && x < boards[1][1] + 0.2) return 2;
    for (const c of [8.4, 60, 122]) if (Math.abs(x - c) < 0.3) return 3;
    return SOUND_PLANKS.some(([a, b]) => x > a && x < b) ? 4 : 0;
  };
  window.courseGround = (x) => isBoard(x) ? "wood" : isGravel(x) ? "gravel" : x > LEAF[0] - 1 && x < LEAF[1] + 1 ? "leaf" : "clay";
  const update = function update2(state) {
    const x = actor.position.x;
    const y = groundHeight(x);
    shell.rotation.z = -x / 0.34;
    shell.rotation.x = Math.sin(x * 0.42) * 0.06;
    const smoothS = (v) => {
      v = Math.max(0, Math.min(1, v));
      return v * v * (3 - 2 * v);
    };
    const r = 0.34, s0 = (groundHeight(x + 0.2) - groundHeight(x - 0.2)) / 0.4;
    const air = Math.max(0, actor.position.y - groundHeight(x) - r * Math.sqrt(1 + s0 * s0));
    const alive = state.alive !== false ? 1 : state.pop ? state.pop.vis || 0 : 0;
    let t = Math.max(0, actor.position.y - groundHeight(x));
    for (let n = 0; n < 4; n++) t = Math.max(0, actor.position.y - groundHeight(x + SUN.dx * t));
    t = Math.min(t, 6);
    const cx = x + Math.min(0.75, SUN.dx * t), cz = -1.3 * Math.tanh(-SUN.dz * t / 1.3);
    const sg = (groundHeight(cx + 0.2) - groundHeight(cx - 0.2)) / 0.4;
    const k = 1 / Math.max(0.35, 1 + sg * SUN.dx);
    const rx = r * Math.sqrt(1 + SUN.dx * SUN.dx) * 0.9 * k * (1 + 0.35 * smoothS(air / 2)), rz = r * 0.95 * (1 + 0.3 * smoothS(air / 2));
    placeShadow(shadowCore, cx, cz, rx, rz, alive * 0.7 * (1 - smoothS(air / 3.2)));
    const xc = x + r * s0 / Math.sqrt(1 + s0 * s0), kc = 1 / Math.max(0.5, 1 + s0 * 0.5);
    placeShadow(shadowContact, xc, -0.04, r * 0.7 * kc, r * 0.7, alive * 0.5 * (1 - smoothS(air / 0.35)));
    shadowDbg.cx = cx;
    shadowDbg.cz = cz;
    shadowDbg.t = t;
    shadowDbg.h = air;
    shadowDbg.k = k;
    update2.shadowInfo = shadowDbg;
    if (kit) kit(x, state);
    for (const flag of flags) {
      const wave = Math.sin(performance.now() / 1e3 * 3 + flag.phase) * 0.035;
      flag.cloth.rotation.y = wave;
      flag.cloth.rotation.z = -wave * 0.55;
    }
  };
  update.kit = kit;
  update.sunAt = sunAt;
  update.shadowMeshes = { core: shadowCore, contact: shadowContact };
  update.SUN = SUN;
  update.crateDiscs = crateDiscs;
  for (const b of [litB, flatB, flatL, shadeB, litS, litL, vegB, vegS, vegL, vegLo, _dum, _bdum, _bdumL]) if (b) {
    for (const k in b) if (Array.isArray(b[k])) b[k] = [];
  }
  return update;
};
