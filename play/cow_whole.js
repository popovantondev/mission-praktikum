"use strict";
(() => {
  const PI = Math.PI, cos = Math.cos, sin = Math.sin, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const TW = 768, TH = 536, RECT = { x0: -0.86, x1: 1.3, y0: -0.05, y1: -0.05 + 536 / (768 / 2.16) };
  const PX = TW / (RECT.x1 - RECT.x0);
  const mulberry = (s) => () => {
    s |= 0;
    s = s + 1831565813 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  const POSES = {
    stand: { a: 0.42, nl: 0.42, b: -0.34, fl: { k: 0, f: 0, lift: 0 }, hl: 0 },
    graze: { a: -0.8, nl: 0.46, b: -1.3, fl: { k: 0, f: 0, lift: 0 }, hl: 0 },
    up: { a: 0.58, nl: 0.45, b: -0.24, fl: { k: 0, f: 0, lift: 0 }, hl: 0 },
    step: { a: 0.2, nl: 0.43, b: -0.55, fl: { k: 0.11, f: 0.2, lift: 0.1 }, hl: 0.06 }
  };
  function cr(p0, p1, p2, p3, t) {
    const t2 = t * t, t3 = t2 * t;
    return [0, 1].map((i) => 0.5 * (2 * p1[i] + (-p0[i] + p2[i]) * t + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t2 + (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * t3));
  }
  function sampleLine(pts, per = 8) {
    const out = [], n = pts.length;
    for (let i = 0; i < n - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
      for (let k = 0; k < per; k++) {
        const t = k / per, q = cr(p0, p1, p2, p3, t);
        const ss = t * t * (3 - 2 * t);
        out.push([q[0], q[1], lerp(p1[2], p2[2], ss), lerp(p1[3] ?? p1[2], p2[3] ?? p2[2], ss)]);
      }
    }
    out.push(pts[n - 1].slice());
    return out;
  }
  function tube(pts, per = 8, from = 0) {
    const L = sampleLine(pts, per), A = [], Bk = [];
    for (let i = 0; i < L.length; i++) {
      const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)];
      let dx = b[0] - a[0], dy = b[1] - a[1];
      const d = Math.hypot(dx, dy) || 1;
      dx /= d;
      dy /= d;
      const nx = -dy, ny = dx;
      if (i >= from) {
        A.push([L[i][0] + nx * L[i][2], L[i][1] + ny * L[i][2]]);
        Bk.push([L[i][0] - nx * L[i][3], L[i][1] - ny * L[i][3]]);
      }
    }
    return { plus: A, minus: Bk, line: L };
  }
  function smoothSections(pts) {
    const corners = [];
    pts.forEach((p, i) => {
      if (p[2] === 1) corners.push(i);
    });
    const out = [], n = pts.length;
    for (let ci = 0; ci < corners.length; ci++) {
      const s = corners[ci], e = ci + 1 < corners.length ? corners[ci + 1] : corners[0] + n, seg = [];
      for (let i = s; i <= e; i++) seg.push(pts[i % n]);
      for (let i = 0; i < seg.length - 1; i++) {
        const p0 = seg[Math.max(0, i - 1)], p1 = seg[i], p2 = seg[i + 1], p3 = seg[Math.min(seg.length - 1, i + 2)];
        const steps = Math.max(2, Math.min(8, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 0.025)));
        for (let k = 0; k < steps; k++) out.push(cr(p0, p1, p2, p3, k / steps));
      }
    }
    return out;
  }
  function leg(joints, per = 6) {
    const T = tube(joints, per), last = joints[joints.length - 1], fx = last[0], fy = last[1];
    const hoofBack = [fx - 0.05, fy - 0.052], hoofMid = [fx + 0.012, fy - 0.064], hoofToe = [fx + 0.068, fy - 0.05], hoofTop = [fx + 0.05, fy - 4e-3];
    return { back: T.minus, front: T.plus, hoofBack, hoofMid, hoofToe, hoofTop, line: T.line };
  }
  function frontLegJ(x, pose, far) {
    const f = pose.fl, o = far ? { k: 0, f: 0, lift: 0 } : f, sx = far ? 0 : 0;
    return [[x, 0.62, 0.15], [x + 5e-3, 0.46, 0.105], [x + 0.01 + o.k * 0.9, 0.3 + o.lift * 0.55, 0.062], [x + 0.03 + o.k, 0.205 + o.lift * 0.8, 0.052], [x + 0.025 + o.f * 0.5 + o.k * 0.5, 0.12 + o.lift * 0.9, 0.04], [x + 0.025 + o.f, 0.06 + o.lift, 0.043]];
  }
  function hindLegJ(x, pose, far) {
    const l = far ? 0 : pose.hl;
    return [[x + 0.06, 0.82, 0.215], [x + 0.03, 0.62, 0.17], [x - 0.05, 0.46, 0.115], [x - 0.125 - l * 0.3, 0.34 + l * 0.2, 0.085], [x - 0.055 - l * 0.4, 0.2 + l * 0.5, 0.05], [x + 0 - l * 0.6, 0.06 + l * 0.8, 0.045]];
  }
  function neckHead(pose) {
    const N0 = [0.4, 0.84], a = pose.a, nl = pose.nl, b = pose.b;
    const mid = [N0[0] + cos(a) * nl * 0.5 + sin(a) * 0.02, N0[1] + sin(a) * nl * 0.5];
    const poll = [N0[0] + cos(a) * nl, N0[1] + sin(a) * nl];
    const bm = lerp(a, b, 0.55);
    const hl = 0.35;
    const h1 = [poll[0] + cos(bm) * hl * 0.3, poll[1] + sin(bm) * hl * 0.3];
    const h2 = [poll[0] + cos(b) * hl * 0.74, poll[1] + sin(b) * hl * 0.74];
    const muz = [poll[0] + cos(b) * hl, poll[1] + sin(b) * hl];
    const pts = [[N0[0], N0[1], 0.18, 0.28], [mid[0], mid[1], 0.15, 0.22], [poll[0], poll[1], 0.13, 0.14], [h1[0], h1[1], 0.17, 0.19], [h2[0], h2[1], 0.125, 0.12], [muz[0], muz[1], 0.105, 0.095]];
    return { T: tube(pts, 9), poll, muz, h1, h2, a, b, N0 };
  }
  function bodyShape(pose) {
    const NH = neckHead(pose);
    const hind = leg(hindLegJ(-0.5, pose, false)), front = leg(frontLegJ(0.44, pose, false));
    const P = [];
    P.push([-0.63, 0.975, 1]);
    P.push([-0.72, 0.915, 0], [-0.755, 0.83, 0]);
    hind.back.slice(2).forEach((p) => P.push([p[0] - 0.012, p[1], 0]));
    P.push([hind.hoofBack[0], hind.hoofBack[1], 0], [hind.hoofMid[0], hind.hoofMid[1], 0], [hind.hoofToe[0], hind.hoofToe[1], 0], [hind.hoofTop[0], hind.hoofTop[1], 0]);
    hind.front.slice().reverse().slice(1).filter((p) => p[1] < 0.56).forEach((p) => P.push([p[0], p[1], 0]));
    P.push(
      [-0.36, 0.5, 0],
      [-0.35, 0.4, 0],
      [-0.335, 0.32, 0],
      [-0.3, 0.27, 0],
      [-0.245, 0.255, 0],
      [-0.195, 0.285, 0],
      [-0.165, 0.345, 0],
      [-0.15, 0.43, 0],
      [-0.06, 0.4, 0],
      [0.12, 0.4, 0],
      [0.3, 0.44, 0]
    );
    front.back.slice(5).forEach((p) => P.push([p[0], p[1], 0]));
    P.push([front.hoofBack[0], front.hoofBack[1], 0], [front.hoofMid[0], front.hoofMid[1], 0], [front.hoofToe[0], front.hoofToe[1], 0], [front.hoofTop[0], front.hoofTop[1], 0]);
    front.front.slice().reverse().slice(1).filter((p) => p[1] < 0.5).forEach((p) => P.push([p[0], p[1], 0]));
    P.push([0.545, 0.545, 0]);
    const m = NH.T.minus;
    m.slice(Math.round(m.length * 0.1)).filter((p) => p[0] > 0.575 || p[1] < 0.5).forEach((p) => P.push([p[0], p[1], 0]));
    {
      const b = NH.b, nx = -sin(b), ny = cos(b), mz = NH.muz, d = (t, o) => [mz[0] + cos(b) * t - nx * o, mz[1] + sin(b) * t - ny * o, 0];
      P.push(d(0.012, 0.102), d(0.062, 0.07), d(0.09, 0), d(0.068, -0.066), d(0.015, -0.1));
    }
    const pl = NH.T.plus;
    for (let i = pl.length - 1; i >= Math.round(pl.length * 0.2); i--) P.push([pl[i][0], pl[i][1], 0]);
    P.push([0.4, 1.015, 0], [0.26, 1, 0], [0.12, 0.985, 0], [-0.08, 0.972, 0], [-0.26, 0.992, 0], [-0.4, 1.02, 0], [-0.54, 1, 0]);
    return { pts: P, path: smoothSections(P), NH, hind, front };
  }
  const FAR = [[0.27, 1], [-0.3, 0]];
  function farLegShapes(pose) {
    const shapes = [];
    FAR.forEach(([x, isFront]) => {
      const J = isFront ? frontLegJ(x, pose, true) : hindLegJ(x, pose, true);
      const lg = leg(J), P = [];
      lg.back.forEach((p) => P.push([p[0], p[1], 0]));
      P.push([lg.hoofBack[0], lg.hoofBack[1], 0], [lg.hoofMid[0], lg.hoofMid[1], 0], [lg.hoofToe[0], lg.hoofToe[1], 0], [lg.hoofTop[0], lg.hoofTop[1], 0]);
      lg.front.slice().reverse().forEach((p) => P.push([p[0], p[1], 0]));
      P[0][2] = 1;
      P.push(P[0].slice());
      P.pop();
      shapes.push(smoothSections(P));
    });
    return shapes;
  }
  function earShape(NH, far) {
    const u = [cos(NH.b), sin(NH.b)], ang = far ? NH.b + 0.95 : PI - 0.28 + 0.3 * NH.b, off = far ? 0.115 : 0.02;
    const base = [NH.poll[0] + u[0] * off - u[1] * (far ? -0.05 : 0), NH.poll[1] + u[1] * off + u[0] * (far ? 0.05 : 0) + 0.045];
    const L = far ? 0.19 : 0.25, W = far ? 0.8 : 1, d = [cos(ang), sin(ang)], nx = -d[1], ny = d[0], at = (t, o) => [base[0] + d[0] * L * t + nx * o * W, base[1] + d[1] * L * t + ny * o * W, 0];
    const tip = at(1, 0), b1 = at(0, 0.04), b2 = at(0, -0.04);
    b1[2] = 1;
    b2[2] = 1;
    const pts = [b1, at(0.3, 0.075), at(0.65, 0.074), at(0.9, 0.046), tip, at(0.9, -0.036), at(0.62, -0.058), at(0.3, -0.06), b2];
    return { path: smoothSections(pts), base, tip, ang };
  }
  function hornShape(NH, far) {
    const u = [cos(NH.b), sin(NH.b)], v = [-sin(NH.b), cos(NH.b)], loc = (s, t) => [NH.poll[0] + u[0] * s + v[0] * t, NH.poll[1] + u[1] * s + v[1] * t];
    const c = far ? [[0.1, 0.09], [0.13, 0.16], [0.17, 0.235], [0.13, 0.295], [0.07, 0.31]] : [[-0.02, 0.09], [-0.07, 0.15], [-0.09, 0.225], [-0.045, 0.285], [0.02, 0.3]];
    const L = sampleLine(c.map((q, i) => {
      const p = loc(q[0], q[1]);
      return [p[0], p[1], 0.036 * (1 - i / 4.6) + 4e-3];
    }), 6);
    const A = [], Bk = [];
    for (let i = 0; i < L.length; i++) {
      const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)];
      let dx = b[0] - a[0], dy = b[1] - a[1];
      const dd = Math.hypot(dx, dy) || 1;
      dx /= dd;
      dy /= dd;
      A.push([L[i][0] - dy * L[i][2], L[i][1] + dx * L[i][2]]);
      Bk.push([L[i][0] + dy * L[i][2], L[i][1] - dx * L[i][2]]);
    }
    return { poly: A.concat(Bk.reverse()), base: L[0], tip: L[L.length - 1] };
  }
  function tailLine() {
    return [[-0.63, 0.935, 0.045], [-0.72, 0.915, 0.042], [-0.775, 0.83, 0.036], [-0.79, 0.64, 0.026], [-0.775, 0.42, 0.018], [-0.76, 0.27, 0.013]];
  }
  function noiseFactory(rng) {
    const N = 64, g = Array.from({ length: 3 }, () => Float32Array.from({ length: N * N }, () => rng()));
    const sm = (t) => t * t * (3 - 2 * t);
    const vn = (o, x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y), fx = sm(x - xi), fy = sm(y - yi), G = g[o], at = (i, j) => G[(j % N + N) % N * N + (i % N + N) % N];
      return lerp(lerp(at(xi, yi), at(xi + 1, yi), fx), lerp(at(xi, yi + 1), at(xi + 1, yi + 1), fx), fy);
    };
    return (x, y, oct = 3) => {
      let s = 0, a = 0.5, f = 1, tot = 0;
      for (let i = 0; i < oct; i++) {
        s += a * vn(i % 3, x * f + i * 17, y * f + i * 31);
        tot += a;
        a *= 0.5;
        f *= 2.1;
      }
      return s / tot;
    };
  }
  const BREEDS = {
    violet: { name: "\u0444\u0438\u043E\u043B\u0435\u0442\u043E\u0432\u0430\u044F", base: [80, 52, 144], white: [250, 246, 255], cover: 0.3, scale: 1.7 },
    violet2: { name: "\u0444\u0438\u043E\u043B\u0435\u0442\u043E\u0432\u0430\u044F \u0442\u0451\u043C\u043D\u0430\u044F", base: [64, 42, 122], white: [248, 244, 254], cover: 0.26, scale: 2.1 },
    violet3: { name: "\u0444\u0438\u043E\u043B\u0435\u0442\u043E\u0432\u0430\u044F \u0441\u0432\u0435\u0442\u043B\u0430\u044F", base: [104, 70, 170], white: [250, 246, 255], cover: 0.34, scale: 1.5 }
  };
  const WARM = [255, 226, 178], COOL = [104, 98, 150], GRASS = [150, 165, 70], LITE = [150, 118, 224];
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const rgb = (c, al = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${al})`;
  const PINK = [238, 168, 176];
  function pickBreed(seed) {
    const r = mulberry(seed * 6151 + 7)();
    return r < 0.4 ? "violet" : r < 0.7 ? "violet2" : "violet3";
  }
  function pathOf(ctx, P, X, Y) {
    ctx.beginPath();
    P.forEach((p, i) => i ? ctx.lineTo(X(p[0]), Y(p[1])) : ctx.moveTo(X(p[0]), Y(p[1])));
    ctx.closePath();
  }
  function paint(seed, o = {}) {
    const pose = POSES[o.pose || "graze"], rng = mulberry(seed * 7919 + 13), noise = noiseFactory(mulberry(seed * 104729 + 5));
    const breedKey = BREEDS[o.breed] ? o.breed : pickBreed(seed), br = BREEDS[breedKey], mir = !!o.mirror;
    const X = (x) => (mir ? RECT.x1 + RECT.x0 - x : x) - RECT.x0, Xp = (x) => X(x) * PX, Yp = (y) => (RECT.y1 - y) * PX;
    const WX = (px) => {
      const x = px / PX + RECT.x0;
      return mir ? RECT.x1 + RECT.x0 - x : x;
    }, WY = (py) => RECT.y1 - py / PX;
    const S = bodyShape(pose), NH = S.NH, far = farLegShapes(pose);
    const mk = () => {
      const c = document.createElement("canvas");
      c.width = TW;
      c.height = TH;
      return c;
    };
    const lumJit = (rng() - 0.5) * 0.08, patchSeed = rng() * 50, coverJ = br.cover + (rng() - 0.5) * 0.1, scaleJ = br.scale * (0.85 + rng() * 0.3), hueJ = (rng() - 0.5) * 14, sockJ = rng();
    const baseC = [br.base[0] + hueJ, br.base[1], br.base[2] - hueJ * 0.6];
    const blend = (target, op, draw, alpha) => {
      const t = mk(), tc = t.getContext("2d");
      tc.drawImage(target, 0, 0);
      tc.globalCompositeOperation = op;
      tc.globalAlpha = alpha;
      draw(tc);
      tc.globalAlpha = 1;
      tc.globalCompositeOperation = "destination-in";
      tc.drawImage(target, 0, 0);
      const g = target.getContext("2d");
      g.save();
      g.globalCompositeOperation = "copy";
      g.drawImage(t, 0, 0);
      g.restore();
    };
    const mask = mk(), mx = mask.getContext("2d");
    mx.fillStyle = "#000";
    pathOf(mx, S.path, Xp, Yp);
    mx.fill();
    const tailT = tube(tailLine(), 6), ear = earShape(NH, false), ear2 = earShape(NH, true);
    const tailPoly = tailT.plus.concat(tailT.minus.slice().reverse());
    pathOf(mx, ear.path, Xp, Yp);
    mx.fill();
    pathOf(mx, tailPoly, Xp, Yp);
    mx.fill();
    const mdat = mx.getImageData(0, 0, TW, TH).data;
    const headSeg = { a: NH.poll, b: NH.muz };
    const dHead = (wx, wy) => {
      const ax = headSeg.a[0], ay = headSeg.a[1], bx = headSeg.b[0], by = headSeg.b[1], dx = bx - ax, dy = by - ay, t = clamp(((wx - ax) * dx + (wy - ay) * dy) / (dx * dx + dy * dy), 0, 1.15);
      return { d: Math.hypot(wx - ax - dx * t, wy - ay - dy * t), t };
    };
    const col = mk(), cx = col.getContext("2d"), img = cx.createImageData(TW, TH), D = img.data;
    const thr = 0.5 + (0.5 - coverJ) * 0.5, sm = (a, b, v) => clamp((v - a) / (b - a), 0, 1);
    const ND = NH.N0, chest = [ND[0] + 0.12, 0.64];
    for (let py = 0; py < TH; py++) for (let px = 0; px < TW; px++) {
      const i = (py * TW + px) * 4, al = mdat[i + 3];
      if (!al) continue;
      const wx = WX(px), wy = WY(py), hd = dHead(wx, wy), rag = noise(wx * 8 + 3, wy * 8 + 5, 2) - 0.5;
      const rawT = ((wx - NH.poll[0]) * (NH.muz[0] - NH.poll[0]) + (wy - NH.poll[1]) * (NH.muz[1] - NH.poll[1])) / (0.35 * 0.35), rag2 = noise(wx * 17 + 11, wy * 17 + 2, 2) - 0.5, isHead = rawT > 0.1 + rag * 0.45 + rag2 * 0.5 && hd.d < 0.15 + rag * 0.07;
      const m = noise(wx * scaleJ + patchSeed, wy * scaleJ * 1.25 + patchSeed * 0.7, 3) + 0.14 * rag;
      let pv = sm(-0.5, 0.5, (m - thr) / 0.024);
      pv = Math.max(pv, 1 - sm(0, 0.03, Math.hypot(wx - chest[0], (wy - chest[1]) * 0.9) - 0.12 - rag * 0.12 + 0.03));
      pv = Math.max(pv, 1 - sm(-0.02, 0.02, wy - 0.335 - sockJ * 0.03 - rag * 0.16));
      pv = Math.max(pv, (1 - sm(-0.03, 0.03, wy - 0.43 - rag * 0.1)) * sm(0.52, 0.62, noise(wx * 3 + 7, wy * 3, 2)));
      if (isHead) pv = 1;
      let c = mix(baseC, br.white, pv);
      const ud = Math.hypot((wx + 0.255) / 0.105, (wy - 0.36) / 0.115);
      if (ud < 1.15) c = mix(c, [246, 178, 186], 1 - sm(0.85, 1.15, ud));
      const tone = 1 + lumJit;
      D[i] = clamp(c[0] * tone, 0, 255);
      D[i + 1] = clamp(c[1] * tone, 0, 255);
      D[i + 2] = clamp(c[2] * tone, 0, 255);
      D[i + 3] = al;
    }
    cx.putImageData(img, 0, 0);
    const out = mk(), ox = out.getContext("2d");
    ox.drawImage(col, 0, 0);
    const shadeCol = [172, 152, 214], deepCol = [188, 168, 226];
    function shade(maskCanvas, dx, dy, blur, alpha, colr) {
      blend(out, "multiply", (g) => {
        const t = mk(), tx = t.getContext("2d");
        tx.fillStyle = rgb(colr);
        tx.fillRect(0, 0, TW, TH);
        const cut = mk(), cc = cut.getContext("2d");
        cc.filter = `blur(${blur}px)`;
        cc.drawImage(maskCanvas, dx, dy);
        cc.filter = "none";
        tx.globalCompositeOperation = "destination-out";
        tx.drawImage(cut, 0, 0);
        g.drawImage(t, 0, 0);
      }, alpha);
    }
    shade(col, -8, -14, 7, 0.8, shadeCol);
    shade(col, -3, -62, 22, 0.55, deepCol);
    blend(out, "screen", (g) => {
      const t = mk(), tx = t.getContext("2d");
      tx.fillStyle = rgb([86, 64, 120]);
      tx.fillRect(0, 0, TW, TH);
      const cut = mk(), cc = cut.getContext("2d");
      cc.filter = "blur(10px)";
      cc.drawImage(col, 9, 16);
      tx.globalCompositeOperation = "destination-out";
      tx.drawImage(cut, 0, 0);
      g.drawImage(t, 0, 0);
    }, 0.8);
    const soft = (pts, w, al, colr, op) => blend(out, op || "multiply", (g) => {
      g.filter = "blur(6px)";
      g.strokeStyle = rgb(colr);
      g.lineWidth = w * PX;
      g.lineCap = "round";
      g.lineJoin = "round";
      g.beginPath();
      pts.forEach((p, i) => i ? g.lineTo(Xp(p[0]), Yp(p[1])) : g.moveTo(Xp(p[0]), Yp(p[1])));
      g.stroke();
      g.filter = "none";
    }, al);
    soft([[0.22, 0.88], [0.3, 0.74], [0.36, 0.6]], 0.05, 0.6, shadeCol);
    soft([[-0.28, 0.8], [-0.3, 0.66], [-0.27, 0.54]], 0.045, 0.6, shadeCol);
    soft([[-0.58, 0.8], [-0.52, 0.64], [-0.5, 0.5]], 0.04, 0.55, shadeCol);
    soft([[0.1, 0.7], [0.02, 0.58], [-0.02, 0.46]], 0.05, 0.55, shadeCol);
    soft([[0.28, 0.66], [0.2, 0.55], [0.18, 0.46]], 0.045, 0.5, shadeCol);
    soft([[NH.N0[0] + 0.08, NH.N0[1] - 0.18], [NH.N0[0] + cos(NH.a) * 0.28, NH.N0[1] + sin(NH.a) * 0.28 - 0.14]], 0.045, 0.6, shadeCol);
    {
      const pa = NH.poll, nx = -sin(NH.a), ny = cos(NH.a);
      soft([[pa[0] + nx * 0.08 - cos(NH.a) * 0.05, pa[1] + ny * 0.08 - sin(NH.a) * 0.05], [pa[0] - nx * 0.12 - cos(NH.a) * 0.04, pa[1] - ny * 0.12 - sin(NH.a) * 0.04]], 0.035, 0.55, shadeCol);
    }
    soft([[0.28, 0.985], [0.1, 0.965], [-0.1, 0.955], [-0.3, 0.985]], 0.03, 0.55, [70, 50, 100], "screen");
    soft([[-0.46, 0.99], [-0.6, 0.96]], 0.035, 0.5, [70, 50, 100], "screen");
    const src = ox.getImageData(0, 0, TW, TH).data;
    const ECX = -0.04, ECY = 0.8, ERX = 0.72, ERY = 0.46;
    const flow = (wx, wy) => {
      const dh = dHead(wx, wy);
      if (dh.d < 0.14 && wx > NH.poll[0] - 0.03) return NH.b;
      const t = ((wx - NH.N0[0]) * cos(NH.a) + (wy - NH.N0[1]) * sin(NH.a)) / pose.nl;
      if (t > 0.1 && t < 1.2 && Math.abs(-(wx - NH.N0[0]) * sin(NH.a) + (wy - NH.N0[1]) * cos(NH.a)) < 0.27) return NH.a;
      if (wy < 0.4) return -PI / 2 + (wx < 0 ? -0.15 : 0) * (1 - wy);
      const tt = Math.atan2((wy - ECY) / ERY, (wx - ECX) / ERX);
      return Math.atan2(ERY * cos(tt), -ERX * sin(tt));
    };
    const nStr = 1500;
    ox.save();
    ox.globalCompositeOperation = "source-atop";
    ox.lineCap = "round";
    for (let k = 0; k < nStr; k++) {
      const px = rng() * TW | 0, py = rng() * TH | 0, i = (py * TW + px) * 4;
      if (src[i + 3] < 250) {
        continue;
      }
      const wx = WX(px), wy = WY(py);
      let ang = flow(wx, wy);
      if (mir) ang = PI - ang;
      const len = 16 + rng() * 20, w = 3 + rng() * 4, ny = 1 - clamp((wy - 0.3) / 0.75, 0, 1);
      let c = [src[i], src[i + 1], src[i + 2]];
      const r = rng(), dark = (c[0] + c[1] + c[2]) / 3 < 150;
      const sh = (r - 0.5) * 2 * 0.04, tone = rng();
      if (tone < 0.34) c = mix(c, dark ? LITE : WARM, (dark ? 0.2 : 0.28) * (1 - ny) + 0.04);
      else if (tone < 0.68) c = mix(c, GRASS, 0.04);
      else c = mix(c, COOL, 0.22 * ny + 0.04);
      c = c.map((v) => clamp(v * (1 + sh * 2.5), 0, 255));
      ox.strokeStyle = rgb(c, 0.2);
      ox.lineWidth = w + 1;
      ox.beginPath();
      const dx = cos(ang) * len * 0.5, dy = -sin(ang) * len * 0.5, bend = (rng() - 0.5) * 4;
      ox.moveTo(px - dx, py - dy);
      ox.quadraticCurveTo(px + bend * dy / len * 2, py - bend * dx / len * 2, px + dx, py + dy);
      ox.stroke();
    }
    ox.restore();
    const rimCol = [44, 24, 84];
    ox.save();
    ox.globalCompositeOperation = "source-atop";
    ox.lineCap = "round";
    ox.strokeStyle = rgb(rimCol, 0.2);
    ox.lineWidth = 1.5;
    for (let k = 0; k < 420; k++) {
      const px = rng() * TW | 0, py = rng() * TH | 0, i = (py * TW + px) * 4;
      if (src[i + 3] < 250) continue;
      const wx = WX(px), wy = WY(py);
      const inSh = wy < 0.56 && wy > 0.3 && wx > -0.35 && wx < 0.35 || wy < 0.2 && wx > -0.2 || wx > 0.45 && wy < 0.5 && wy > 0.2;
      if (!inSh) continue;
      const L = 7 + rng() * 6;
      ox.beginPath();
      ox.moveTo(px - L * 0.5, py + L * 0.5);
      ox.lineTo(px + L * 0.5, py - L * 0.5);
      ox.stroke();
    }
    ox.restore();
    {
      const e = ear, ec = mix(baseC, [255, 255, 255], 0.04);
      ox.save();
      const g = ox.createLinearGradient(Xp(e.base[0]), Yp(e.base[1]), Xp(e.tip[0]), Yp(e.tip[1]));
      g.addColorStop(0, rgb(mix(ec, [20, 10, 50], 0.1)));
      g.addColorStop(1, rgb(mix(ec, LITE, 0.15)));
      pathOf(ox, e.path, Xp, Yp);
      ox.fillStyle = g;
      ox.fill();
      const mid = [lerp(e.base[0], e.tip[0], 0.5), lerp(e.base[1], e.tip[1], 0.5)], rot = Math.atan2(-(e.tip[1] - e.base[1]), mir ? -(e.tip[0] - e.base[0]) : e.tip[0] - e.base[0]);
      ox.fillStyle = rgb(PINK, 0.8);
      ox.beginPath();
      ox.ellipse(Xp(mid[0]), Yp(mid[1]), 0.074 * PX, 0.026 * PX, rot, 0, PI * 2);
      ox.fill();
      ox.strokeStyle = rgb(rimCol);
      ox.lineWidth = 2.4;
      ox.lineJoin = "round";
      pathOf(ox, e.path, Xp, Yp);
      ox.stroke();
      ox.restore();
    }
    const hp = (t, off) => {
      const a = NH.b, bx = lerp(NH.poll[0], NH.muz[0], t), by = lerp(NH.poll[1], NH.muz[1], t);
      return [bx - sin(a) * off, by + cos(a) * off];
    };
    ox.save();
    ox.globalCompositeOperation = "source-atop";
    {
      const m1 = hp(1, -5e-3), g = ox.createRadialGradient(Xp(m1[0]), Yp(m1[1]), 2, Xp(m1[0]), Yp(m1[1]), 0.125 * PX);
      g.addColorStop(0, rgb(PINK, 1));
      g.addColorStop(0.72, rgb([232, 160, 168], 0.95));
      g.addColorStop(1, rgb([232, 160, 168], 0));
      ox.fillStyle = g;
      ox.beginPath();
      ox.arc(Xp(m1[0]), Yp(m1[1]), 0.125 * PX, 0, PI * 2);
      ox.fill();
      const ch = hp(0.52, 0), g2 = ox.createRadialGradient(Xp(ch[0]), Yp(ch[1]), 1, Xp(ch[0]), Yp(ch[1]), 0.07 * PX);
      g2.addColorStop(0, "rgba(240,140,170,0.5)");
      g2.addColorStop(1, "rgba(240,140,170,0)");
      ox.fillStyle = g2;
      ox.beginPath();
      ox.arc(Xp(ch[0]), Yp(ch[1]), 0.07 * PX, 0, PI * 2);
      ox.fill();
    }
    ox.restore();
    ox.save();
    const sg = mir ? -1 : 1;
    const eyeAt = (t, off, k) => {
      const eye = hp(t, off), ex = Xp(eye[0]), ey = Yp(eye[1]);
      ox.fillStyle = "rgba(252,248,244,0.97)";
      ox.beginPath();
      ox.ellipse(ex, ey, 0.036 * k * PX, 0.032 * k * PX, 0, 0, PI * 2);
      ox.fill();
      ox.fillStyle = "#4a2c3a";
      ox.beginPath();
      ox.ellipse(ex + sg * 3e-3 * k * PX, ey + 2e-3 * PX, 0.028 * k * PX, 0.028 * k * PX, 0, 0, PI * 2);
      ox.fill();
      ox.fillStyle = "#150d16";
      ox.beginPath();
      ox.ellipse(ex + sg * 4e-3 * k * PX, ey + 3e-3 * PX, 0.018 * k * PX, 0.019 * k * PX, 0, 0, PI * 2);
      ox.fill();
      ox.fillStyle = "rgba(255,255,255,0.97)";
      ox.beginPath();
      ox.arc(ex - sg * 9e-3 * k * PX, ey - 0.01 * k * PX, 9e-3 * k * PX, 0, PI * 2);
      ox.fill();
      ox.beginPath();
      ox.arc(ex + sg * 0.011 * k * PX, ey + 0.011 * k * PX, 4e-3 * k * PX, 0, PI * 2);
      ox.fill();
      ox.strokeStyle = rgb(rimCol, 0.9);
      ox.lineWidth = 2.2 * k;
      ox.lineCap = "round";
      ox.beginPath();
      ox.ellipse(ex, ey, 0.037 * k * PX, 0.033 * k * PX, 0, PI * 1.05, PI * 1.95);
      ox.stroke();
      ox.lineWidth = 1.6 * k;
      ox.beginPath();
      ox.moveTo(ex + sg * 0.034 * k * PX, ey - 0.012 * PX);
      ox.lineTo(ex + sg * 0.048 * k * PX, ey - 0.02 * PX);
      ox.moveTo(ex + sg * 0.036 * k * PX, ey - 4e-3 * PX);
      ox.lineTo(ex + sg * 0.052 * k * PX, ey - 6e-3 * PX);
      ox.stroke();
    };
    eyeAt(0.3, 0.045, 1);
    eyeAt(0.4, 0.118, 0.6);
    {
      const n1 = hp(1, 0.032), n2 = hp(1, -0.036);
      ox.fillStyle = "rgba(96,40,64,0.85)";
      [n1, n2].forEach((n) => {
        ox.beginPath();
        ox.ellipse(Xp(n[0]), Yp(n[1]), 0.02 * PX, 0.012 * PX, 0, 0, PI * 2);
        ox.fill();
      });
      ox.strokeStyle = "rgba(96,40,64,0.8)";
      ox.lineWidth = 2.4;
      ox.lineCap = "round";
      ox.lineJoin = "round";
      const A = hp(1, -0.078), B = hp(0.8, -0.1), C = hp(0.62, -0.08), D2 = hp(0.56, -0.035);
      ox.beginPath();
      ox.moveTo(Xp(A[0]), Yp(A[1]));
      ox.quadraticCurveTo(Xp(B[0]), Yp(B[1]), Xp(C[0]), Yp(C[1]));
      ox.lineTo(Xp(D2[0]), Yp(D2[1]));
      ox.stroke();
    }
    ox.restore();
    {
      const t = 0.5, cx0 = NH.N0[0] + cos(NH.a) * pose.nl * t, cy0 = NH.N0[1] + sin(NH.a) * pose.nl * t, nx = -sin(NH.a), ny = cos(NH.a), hwp = 0.12, hwm = 0.185;
      const p1 = [cx0 + nx * (hwp + 0.03), cy0 + ny * (hwp + 0.03)], p2 = [cx0 - nx * (hwm + 0.025), cy0 - ny * (hwm + 0.025)], pm = [cx0 + cos(NH.a) * 0.035 + nx * 0, cy0 + sin(NH.a) * 0.035];
      const band = (w, c, off) => {
        ox.strokeStyle = c;
        ox.lineWidth = w * PX;
        ox.beginPath();
        ox.moveTo(Xp(p1[0]) + off, Yp(p1[1]));
        ox.quadraticCurveTo(Xp(pm[0]) + off, Yp(pm[1]), Xp(p2[0]) + off, Yp(p2[1]));
        ox.stroke();
      };
      ox.save();
      ox.globalCompositeOperation = "source-atop";
      ox.lineCap = "butt";
      band(0.082, rgb(rimCol), 0);
      band(0.07, "#c96424", 0);
      band(0.02, "rgba(255,196,120,0.6)", -0.012 * PX);
      ox.setLineDash([5, 6]);
      band(6e-3, "rgba(60,30,20,0.5)", 0.02 * PX);
      ox.setLineDash([]);
      ox.restore();
      const bx = Xp(p2[0]), by = Yp(p2[1]) - 0.03 * PX, bw = 0.085 * PX, bh = 0.13 * PX;
      ox.save();
      const g = ox.createLinearGradient(bx - bw, 0, bx + bw, 0);
      g.addColorStop(0, "#f9de84");
      g.addColorStop(0.5, "#e3ad3a");
      g.addColorStop(1, "#a8731f");
      ox.fillStyle = g;
      ox.beginPath();
      ox.moveTo(bx - bw * 0.55, by);
      ox.lineTo(bx + bw * 0.55, by);
      ox.quadraticCurveTo(bx + bw * 0.75, by + bh * 0.5, bx + bw * 1.08, by + bh);
      ox.quadraticCurveTo(bx, by + bh * 1.12, bx - bw * 1.08, by + bh);
      ox.quadraticCurveTo(bx - bw * 0.75, by + bh * 0.5, bx - bw * 0.55, by);
      ox.closePath();
      ox.fill();
      ox.strokeStyle = rgb(rimCol, 0.95);
      ox.lineWidth = 2;
      ox.lineJoin = "round";
      ox.stroke();
      ox.fillStyle = "#5a3a14";
      ox.beginPath();
      ox.arc(bx, by + bh + 2, 0.014 * PX, 0, PI * 2);
      ox.fill();
      ox.fillStyle = "rgba(255,255,255,0.55)";
      ox.beginPath();
      ox.ellipse(bx - bw * 0.35, by + bh * 0.4, bw * 0.12, bh * 0.2, 0.1, 0, PI * 2);
      ox.fill();
      ox.restore();
    }
    {
      const lt = tailLine()[5];
      const tx = lt[0], ty = lt[1];
      const g = ox.createLinearGradient(0, Yp(ty + 0.03), 0, Yp(ty - 0.14));
      g.addColorStop(0, rgb(mix(baseC, [24, 14, 40], 0.3)));
      g.addColorStop(1, "#241838");
      ox.fillStyle = g;
      ox.beginPath();
      ox.moveTo(Xp(tx - 0.014), Yp(ty + 0.02));
      ox.quadraticCurveTo(Xp(tx - 0.055), Yp(ty - 0.06), Xp(tx - 0.03), Yp(ty - 0.15));
      ox.quadraticCurveTo(Xp(tx + 0), Yp(ty - 0.17), Xp(tx + 0.03), Yp(ty - 0.14));
      ox.quadraticCurveTo(Xp(tx + 0.05), Yp(ty - 0.06), Xp(tx + 0.014), Yp(ty + 0.02));
      ox.closePath();
      ox.fill();
    }
    const hoofPath = (c, l, col0, al) => {
      const q = [[l.hoofTop[0] - 0.085, l.hoofTop[1] + 0.012], l.hoofBack, [l.hoofMid[0] - 0.01, l.hoofMid[1] - 4e-3], [l.hoofToe[0] - 8e-3, l.hoofToe[1] - 6e-3], [l.hoofTop[0] + 4e-3, l.hoofTop[1] + 4e-3]].map((p) => [Xp(p[0]), Yp(p[1])]);
      c.beginPath();
      const m0 = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      let s0 = m0(q[q.length - 1], q[0]);
      c.moveTo(s0[0], s0[1]);
      for (let k = 0; k < q.length; k++) {
        const e = m0(q[k], q[(k + 1) % q.length]);
        c.quadraticCurveTo(q[k][0], q[k][1], e[0], e[1]);
      }
      c.closePath();
      c.fillStyle = rgb(col0, al);
      c.strokeStyle = c.fillStyle;
      c.lineWidth = 6;
      c.lineJoin = "round";
      c.fill();
      c.stroke();
    };
    ox.save();
    ox.globalCompositeOperation = "source-atop";
    [S.hind, S.front].forEach((l) => hoofPath(ox, l, [58, 42, 84], 0.95));
    ox.restore();
    ox.save();
    ox.strokeStyle = rgb(rimCol);
    ox.lineJoin = "round";
    ox.lineCap = "round";
    ox.globalAlpha = 0.92;
    ox.lineWidth = 2.6;
    pathOf(ox, S.path, Xp, Yp);
    ox.stroke();
    ox.restore();
    ox.save();
    ox.beginPath();
    ox.rect(0, 0, TW, TH);
    S.path.forEach((p, i) => i ? ox.lineTo(Xp(p[0]), Yp(p[1])) : ox.moveTo(Xp(p[0]), Yp(p[1])));
    ox.closePath();
    ox.clip("evenodd");
    ox.strokeStyle = rgb(rimCol);
    ox.lineWidth = 2.2;
    ox.lineJoin = "round";
    pathOf(ox, tailPoly, Xp, Yp);
    ox.stroke();
    ox.restore();
    {
      const T = mk(), tc = T.getContext("2d");
      {
        const e = ear2, ec = mix(baseC, LITE, 0.1);
        tc.save();
        const g = tc.createLinearGradient(Xp(e.base[0]), Yp(e.base[1]), Xp(e.tip[0]), Yp(e.tip[1]));
        g.addColorStop(0, rgb(mix(ec, [20, 10, 50], 0.1)));
        g.addColorStop(1, rgb(mix(ec, LITE, 0.15)));
        pathOf(tc, e.path, Xp, Yp);
        tc.fillStyle = g;
        tc.fill();
        const mid = [lerp(e.base[0], e.tip[0], 0.5), lerp(e.base[1], e.tip[1], 0.5)], rot = Math.atan2(-(e.tip[1] - e.base[1]), mir ? -(e.tip[0] - e.base[0]) : e.tip[0] - e.base[0]);
        tc.fillStyle = rgb(PINK, 0.75);
        tc.beginPath();
        tc.ellipse(Xp(mid[0]), Yp(mid[1]), 0.055 * PX, 0.02 * PX, rot, 0, PI * 2);
        tc.fill();
        tc.strokeStyle = rgb(rimCol);
        tc.lineWidth = 2.4;
        tc.lineJoin = "round";
        pathOf(tc, e.path, Xp, Yp);
        tc.stroke();
        tc.restore();
      }
      [true, false].forEach((f) => {
        const h = hornShape(NH, f), g = tc.createLinearGradient(Xp(h.base[0]), Yp(h.base[1]), Xp(h.tip[0]), Yp(h.tip[1]));
        g.addColorStop(0, "#fbe8a0");
        g.addColorStop(0.55, "#eebb4e");
        g.addColorStop(1, "#c8892a");
        tc.save();
        pathOf(tc, h.poly, Xp, Yp);
        tc.fillStyle = g;
        tc.fill();
        tc.strokeStyle = rgb(rimCol);
        tc.lineWidth = 2;
        tc.lineJoin = "round";
        tc.stroke();
        tc.restore();
      });
      ox.save();
      ox.globalCompositeOperation = "destination-over";
      ox.drawImage(T, 0, 0);
      ox.restore();
    }
    const farC = mk(), fx = farC.getContext("2d");
    fx.fillStyle = "#000";
    far.forEach((P) => {
      pathOf(fx, P, Xp, Yp);
      fx.fill();
    });
    fx.globalCompositeOperation = "source-in";
    const fgr = fx.createLinearGradient(0, Yp(0.52), 0, Yp(0.26));
    const fTop = mix(baseC, COOL, 0.3).map((v) => v * 0.8), fLow = mix(br.white, COOL, 0.5).map((v) => v * 0.86);
    fgr.addColorStop(0, rgb(fTop));
    fgr.addColorStop(1, rgb(fLow));
    fx.fillStyle = fgr;
    fx.fillRect(0, 0, TW, TH);
    fx.globalCompositeOperation = "source-atop";
    const fd = fx.getImageData(0, 0, TW, TH).data;
    fx.lineCap = "round";
    for (let k = 0; k < 520; k++) {
      const px = rng() * TW | 0, py = rng() * TH | 0, i = (py * TW + px) * 4;
      if (fd[i + 3] < 250) continue;
      const tn = rng();
      const c = mix([fd[i], fd[i + 1], fd[i + 2]], tn < 0.35 ? LITE : tn < 0.7 ? COOL : GRASS, tn < 0.35 ? 0.16 : 0.12);
      fx.strokeStyle = rgb(c.map((v) => v * (1 + (rng() - 0.5) * 0.08)), 0.42);
      fx.lineWidth = 2.5 + rng() * 3;
      const L = 7 + rng() * 7;
      fx.beginPath();
      fx.moveTo(px - 1, py - L);
      fx.lineTo(px + 1, py + L);
      fx.stroke();
    }
    fx.globalCompositeOperation = "source-over";
    [leg(frontLegJ(FAR[0][0], pose, true)), leg(hindLegJ(FAR[1][0], pose, true))].forEach((l) => hoofPath(fx, l, [52, 38, 74], 0.9));
    fx.strokeStyle = rgb(rimCol, 0.9);
    fx.lineWidth = 2.2;
    fx.lineJoin = "round";
    far.forEach((P) => {
      pathOf(fx, P, Xp, Yp);
      fx.stroke();
    });
    return { canvas: out, far: farC, breed: br.name, rect: RECT, W: TW, H: TH, pose: o.pose || "graze", S };
  }
  function silhouette(ctx, x, y, scale, poseName, withFar = true) {
    const pose = POSES[poseName], S = bodyShape(pose), ear = earShape(S.NH), tailT = tube(tailLine(), 6);
    const X = (wx) => x + wx * scale, Y = (wy) => y - wy * scale;
    ctx.save();
    ctx.fillStyle = "#000";
    if (withFar) farLegShapes(pose).forEach((P) => {
      ctx.fillStyle = "#555";
      pathOf(ctx, P, X, Y);
      ctx.fill();
    });
    ctx.fillStyle = "#000";
    pathOf(ctx, S.path, X, Y);
    ctx.fill();
    pathOf(ctx, ear.path, X, Y);
    ctx.fill();
    pathOf(ctx, earShape(S.NH, true).path, X, Y);
    ctx.fill();
    [false, true].forEach((f) => {
      pathOf(ctx, hornShape(S.NH, f).poly, X, Y);
      ctx.fill();
    });
    pathOf(ctx, tailT.plus.concat(tailT.minus.slice().reverse()), X, Y);
    ctx.fill();
    ctx.restore();
  }
  function create(scene, seed, o = {}) {
    const B = window.BABYLON, mir = !!o.mirror, P = paint(seed, o), sc = o.scale || 1;
    const NX = 28, NY = 16;
    const tex = (c) => {
      const t = new B.DynamicTexture("cw" + seed + Math.random(), c, scene, true, B.Texture.TRILINEAR_SAMPLINGMODE);
      t.hasAlpha = true;
      t.wrapU = t.wrapV = B.Texture.CLAMP_ADDRESSMODE;
      t.anisotropicFilteringLevel = 4;
      t.update(true);
      return t;
    };
    const nearT = tex(P.canvas), farT = tex(P.far);
    const mat = (t, name, tint) => {
      const m = new B.StandardMaterial(name, scene);
      m.diffuseColor = B.Color3.Black();
      m.specularColor = B.Color3.Black();
      m.emissiveTexture = t;
      m.opacityTexture = t;
      m.emissiveColor = tint || B.Color3.Black();
      m.disableLighting = true;
      m.backFaceCulling = false;
      m.useAlphaFromDiffuseTexture = false;
      return m;
    };
    const grid = (name, nx, ny, x0, x1, y0, y1, zOff, material, sh) => {
      const pos = [], uv = [], idx = [], bx = [], by = [];
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
        const wx = lerp(x0, x1, i / nx), wy = lerp(y0, y1, j / ny);
        bx.push(wx);
        by.push(wy);
        pos.push(0, 0, 0);
        uv.push((wx - RECT.x0) / (RECT.x1 - RECT.x0), (wy - RECT.y0) / (RECT.y1 - RECT.y0));
      }
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const a = j * (nx + 1) + i;
        idx.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1);
      }
      const m = new B.Mesh(name, scene), vd = new B.VertexData();
      vd.positions = pos;
      vd.indices = idx;
      vd.uvs = uv;
      vd.normals = pos.map((_, k) => k % 3 === 2 ? -1 : 0);
      vd.applyToMesh(m, true);
      m.material = material;
      m.isPickable = false;
      m.alwaysSelectAsActiveMesh = true;
      const g = { mesh: m, bx, by, zOff, sh, n: bx.length };
      return g;
    };
    const root = new B.TransformNode("cowwhole" + seed, scene);
    root.position.set(o.x || 0, o.y || 0, o.z || 0);
    const near = grid("cw-near", NX, NY, RECT.x0, RECT.x1, RECT.y0, RECT.y1, 0, mat(nearT, "cwm-n" + seed));
    const farG = grid("cw-far", 14, 8, RECT.x0, RECT.x1, RECT.y0, 0.8, 0.03, mat(farT, "cwm-f" + seed));
    const shm = new B.StandardMaterial("cwm-s" + seed, scene);
    shm.diffuseColor = B.Color3.Black();
    shm.specularColor = B.Color3.Black();
    shm.emissiveColor = B.Color3.Black();
    shm.disableLighting = true;
    shm.opacityTexture = nearT;
    shm.alpha = 0.4;
    shm.backFaceCulling = false;
    const shadow = grid("cw-shadow", NX, NY, RECT.x0, RECT.x1, 0, RECT.y1, 0, shm);
    const SUN = [0.65, -1, -0.3], dir = mir ? -1 : 1;
    const meshes = [near.mesh, farG.mesh, shadow.mesh];
    near.mesh.parent = root;
    farG.mesh.parent = root;
    shadow.mesh.parent = root;
    near.mesh.alphaIndex = 20;
    farG.mesh.alphaIndex = 19;
    shadow.mesh.alphaIndex = -3;
    let neckBend = 0;
    const NECK = P.S.NH.N0;
    const place = () => {
      const upd = (g, shadowMode) => {
        const p = new Float32Array(g.n * 3);
        for (let k = 0; k < g.n; k++) {
          let x = g.bx[k], y = g.by[k];
          const w = clamp((x - 0.36) / 0.35, 0, 1) * clamp((y - 0.1) / 0.5, 0, 1);
          if (neckBend && w > 0) {
            const ang = neckBend * w * w * (3 - 2 * w), cx = NECK[0], cy = NECK[1], dx = x - cx, dy = y - cy;
            x = cx + dx * cos(ang) - dy * sin(ang);
            y = cy + dx * sin(ang) + dy * cos(ang);
          }
          {
            p[k * 3] = x * sc;
            p[k * 3 + 1] = y * sc;
            p[k * 3 + 2] = g.zOff * sc;
          }
        }
        g.mesh.updateVerticesData(B.VertexBuffer.PositionKind, p);
      };
      upd(near, false);
      upd(farG, false);
    };
    const fixShadow = () => {
      const p = shadow.mesh.getVerticesData(B.VertexBuffer.PositionKind);
      for (let k = 0; k < shadow.n; k++) {
        const y = shadow.by[k];
        let x = shadow.bx[k];
        const w = clamp((x - 0.36) / 0.35, 0, 1) * clamp((y - 0.1) / 0.5, 0, 1);
        let yy = y;
        if (neckBend && w > 0) {
          const ang = neckBend * w * w * (3 - 2 * w), cx = NECK[0], cy = NECK[1], dx = x - cx, dy = y - cy;
          x = cx + dx * cos(ang) - dy * sin(ang);
          yy = cy + dx * sin(ang) + dy * cos(ang);
        }
        p[k * 3] = (x + SUN[0] * yy) * sc;
        p[k * 3 + 1] = 6e-3;
        p[k * 3 + 2] = SUN[2] * -1 * -1 * yy * sc * 1;
        p[k * 3 + 2] = SUN[2] * yy * sc;
      }
      shadow.mesh.updateVerticesData(B.VertexBuffer.PositionKind, p);
    };
    place();
    fixShadow();
    return { root, meshes, verts: near.n + farG.n + shadow.n, vertsEach: [near.n, farG.n, shadow.n], breed: P.breed, tex: [nearT, farT], bend(a) {
      neckBend = a;
      place();
      fixShadow();
    } };
  }
  window.CowWhole = { pickBreed, paint, silhouette, create, POSES, BREEDS, RECT, TW, TH };
})();
