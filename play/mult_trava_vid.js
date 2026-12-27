"use strict";
(function() {
  const MP = window.MPMult;
  if (!MP) return;
  MP.ustanovki.push(({ B, scene, gfx, camera, P, est, ctx, snyat }) => {
    if (!est("travavid") || !MP.trava || !MP.trava.length || !MP.svet) return;
    const mt0 = MP.trava[0].material, vse = scene.meshes.filter((m) => m.material === mt0), pered = new Set(MP.trava), kochki = /* @__PURE__ */ new Set([...MP.trava, ...MP.travaZad || []]);
    if (MP.legko) {
      const byli = /* @__PURE__ */ new Set();
      for (const m of vse) {
        const g = m.geometry, p = m.getVerticesData("position"), u = m.getVerticesData("uv");
        if (!g || !p || !u || byli.has(g)) continue;
        byli.add(g);
        const n = new Float32Array(p);
        for (let i = 0; i + 1 < u.length / 2; i++) if (u[i * 2] === -1 && u[i * 2 + 2] === 1) for (let k = 0; k < 3; k++) {
          const a = p[i * 3 + k], b = p[i * 3 + 3 + k], d2 = (b - a) * 0.2;
          n[i * 3 + k] = a - d2;
          n[i * 3 + 3 + k] = b + d2;
        }
        m.setVerticesData("position", n);
      }
    }
    const hs = (i, j) => {
      const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
      return v - Math.floor(v);
    };
    const SH = 0.62, o = { m: 0, dx: 0, dz: 0, a: 0, b: 0 };
    const kochka = (x, z) => {
      const u = x / SH, v = z / (SH * 0.85), i0 = Math.floor(u), j0 = Math.floor(v);
      let d1 = 9, d2 = 9;
      for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) {
        const cx = i + 0.15 + 0.7 * hs(i, j), cz = j + 0.15 + 0.7 * hs(i + 57, j - 31), d3 = Math.hypot(u - cx, v - cz);
        if (d3 < d1) {
          d2 = d1;
          d1 = d3;
          o.dx = u - cx;
          o.dz = v - cz;
          o.a = hs(i + 11, j + 5);
          o.b = hs(i - 7, j + 91);
        } else if (d3 < d2) d2 = d3;
      }
      const t = Math.min(1, (d2 - d1) / 0.55);
      o.m = t * t * (3 - 2 * t);
      return o;
    };
    const kam = (window.alpsForeRocks ? window.alpsForeRocks.rocks : []).map((r) => [r[0], r[1], r[2] * 0.8, r[3] * 0.8]), vKamne = (x, z) => z < -1.6 && kam.some((r) => ((x - r[0]) / r[2]) ** 2 + ((z - r[1]) / r[3]) ** 2 < 1);
    let seed = 90817;
    const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const D = 0.1, GX = P.tx0 - 6, GZ = -3.8, NX = Math.ceil((P.tx1 + 6 - GX) / D), NZ = Math.ceil((P.tzB + 1.4 - GZ) / D), PUST = -1e6, verh = new Float32Array(NX * NZ).fill(PUST), dan = [];
    let bylo = 0, stalo = 0;
    for (const m of vse) {
      const s = m.thinInstanceGetWorldMatrices ? m._thinInstanceDataStorage.matrixData : null;
      if (!s) continue;
      const n = m.thinInstanceCount, a = new Float32Array(n * 16), c = new Float32Array(n * 3);
      let k = 0;
      bylo += n;
      for (let i = 0; i < n; i++) {
        const q = i * 16, x = s[q + 12], z = s[q + 14], r = R(), w = kochka(x, z), r2 = R();
        if (kochki.has(m) && r > (pered.has(m) ? 0.88 : 0.68) + 0.7 * w.m) continue;
        if (pered.has(m) && vKamne(x, z)) continue;
        const p = k * 16;
        for (let j = 0; j < 16; j++) a[p + j] = s[q + j];
        if (kochki.has(m)) {
          const f = pered.has(m) ? (0.42 + 0.72 * w.m) * (0.74 + 0.4 * w.a) : (0.42 + 0.92 * w.m) * (0.68 + 0.66 * w.a), h = a[p + 5] * f, e = h * 0.62;
          a[p + 4] = a[p + 4] * f + w.dx * e;
          a[p + 6] = w.dz * e;
          a[p + 5] = h;
        }
        c[k * 3] = w.b;
        c[k * 3 + 1] = r2;
        c[k * 3 + 2] = kochki.has(m) ? w.m : 0.7;
        k++;
        const gx = Math.round((x - GX) / D), gz = Math.round((z - GZ) / D), v = s[q + 13] + a[p + 5] * 0.86;
        if (gx < 1 || gz < 1 || gx >= NX - 1 || gz >= NZ - 1) continue;
        for (let e = -1; e <= 1; e++) for (let g = -1; g <= 1; g++) {
          const y = gz + e, t = y * NX + gx + g, vv = v - (e || g ? 0.12 : 0);
          if (vv > verh[t]) verh[t] = vv;
        }
      }
      stalo += k;
      dan.push([m, a, c, k]);
    }
    const sgl = (src, r) => {
      const t1 = new Float32Array(src.length), t2 = new Float32Array(src.length);
      const pr = (a, b, sx, sy, X, Y) => {
        for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) {
          let s = 0, n = 0;
          for (let e = -r; e <= r; e++) {
            const u = x + e;
            if (u < 0 || u >= X) continue;
            const v = a[u * sx + y * sy];
            if (v > -1e5) {
              s += v;
              n++;
            }
          }
          b[x * sx + y * sy] = n ? s / n : PUST;
        }
      };
      pr(src, t1, 1, NX, NX, NZ);
      pr(t1, t2, NX, 1, NZ, NX);
      return t2;
    };
    const H1 = sgl(verh, 1), H2 = sgl(verh, 3), at = (H, x, z) => {
      const i = Math.round((x - GX) / D), j = Math.round((z - GZ) / D);
      return i < 0 || j < 0 || i >= NX || j >= NZ ? PUST : H[j * NX + i];
    };
    const d = ctx.lights.sun.direction, dl = Math.hypot(d.x, d.z) || 1, lx = -d.x / dl, lz = -d.z / dl, tg = -d.y / dl;
    for (const [m, a, c, n] of dan) {
      const A = new Float32Array(n * 4), T = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) {
        const x = a[i * 16 + 12], y = a[i * 16 + 13], z = a[i * 16 + 14];
        let oc = -1;
        for (let s = 0.2; s < 1.3; s += D) {
          const v = at(H1, x + lx * s, z + lz * s) - s * tg - y - 0.05;
          if (v > oc) oc = v;
        }
        const h0 = at(H2, x, z), g = (px, pz) => {
          const v = at(H1, px, pz);
          return v > -1e5 ? v : h0;
        };
        const gx = (g(x + 0.15, z) - g(x - 0.15, z)) / 0.3, gz = (g(x, z + 0.15) - g(x, z - 0.15)) / 0.3;
        A[i * 4] = oc;
        A[i * 4 + 1] = Math.max(-2, Math.min(2, -gx));
        A[i * 4 + 2] = Math.max(-2, Math.min(2, -gz));
        A[i * 4 + 3] = Math.max(0.12, Math.min(0.8, h0 - y));
        T[i * 4] = c[i * 3];
        T[i * 4 + 1] = c[i * 3 + 1];
        T[i * 4 + 2] = c[i * 3 + 2];
      }
      m.thinInstanceSetBuffer("matrix", a.subarray(0, n * 16), 16, true);
      m.thinInstanceSetBuffer("tA", A, 4, true);
      m.thinInstanceSetBuffer("tB", T, 4, true);
      m.thinInstanceRefreshBoundingInfo(true);
    }
    const SS = B.Effect.ShadersStore, z1 = (s, a, b) => {
      if (!s.includes(a)) throw new Error("\u0442\u0440\u0430\u0432\u0430: \u043D\u0435 \u043D\u0430\u0448\u0451\u043B \u0432 \u0448\u0435\u0439\u0434\u0435\u0440\u0435 " + a);
      return s.replace(a, b);
    };
    let vs = SS.mult_travaVertexShader;
    vs = z1(vs, "attribute vec2 uv2;", "attribute vec2 uv2; attribute vec4 tA; attribute vec4 tB; varying vec4 vA; varying vec4 vB;");
    vs = z1(vs, "vP = p.xyz;", "vP = p.xyz; vA = tA; vB = vec4(tB.xy, p.y - finalWorld[3].y, tB.z);");
    SS.mult_trava_vidVertexShader = vs;
    SS.mult_trava_vidFragmentShader = `precision highp float; precision highp sampler2D;
varying vec3 vP; varying vec3 vN; varying vec4 vI; varying float vH; varying vec4 vA; varying vec4 vB;
uniform vec3 tC; uniform vec4 tV; uniform vec4 tU; uniform mat4 mlSh; ${MP.svet.imenaSh.map((n) => "uniform vec4 " + n + ";").join(" ")}
uniform highp sampler2DShadow mlShTex;
${MP.glsl.svet}
void main() {
  float t = vI.x, y = vB.z; vec3 Nl = normalize(vN), V = normalize(tC - vP), L = mlL.xyz; if (dot(Nl, V) < 0.0) Nl = -Nl;
  vec3 Nk = normalize(vec3(vA.y * tV.z, 1.0, vA.z * tV.z)), N = normalize(Nl * 0.45 + Nk);
  float nl = dot(N, L), pr = pow(max(dot(-V, L), 0.0), 3.0);
  vec3 A = mix(vec3(0.028, 0.080, 0.022), vec3(0.150, 0.288, 0.048), smoothstep(0.05, 0.95, t * mix(1.0, 0.42 + 0.58 * smoothstep(0.06, 0.34, y), tU.x)));
  { float pl = 0.5 + 0.25 * (sin(vP.x * 1.7 + sin(vP.z * 1.9) * 1.6) + sin(vP.z * 2.6 + vP.x * 0.8)); A *= mix(1.0, (0.50 + 0.85 * fract(vI.w * 7.31 + vB.y * 3.7)) * (0.80 + 0.36 * pl) * (0.58 + 0.56 * vB.w), tU.y); }
  A *= mix(vec3(0.70, 0.88, 1.10), vec3(1.34, 1.08, 0.80), vB.x) * mix(vec3(0.82, 0.90, 1.0), vec3(1.16, 1.09, 0.95), vI.y);
  A = mix(A, vec3(0.30, 0.25, 0.11) * (0.35 + 0.65 * t), step(0.965, vI.w) * 0.8);
  A *= 1.0 + 0.16 * smoothstep(-0.25, 0.25, vI.z) - 0.08;
  float oc = vA.x + (vI.w - 0.5) * 0.10, sv = mix(1.0, smoothstep(oc - 0.13, oc + 0.05, y), tV.x), gl = clamp(y / vA.w, 0.0, 1.0), ao = mix(1.0, mix(0.12, 1.0, gl * gl * (3.0 - 2.0 * gl)), tV.y);
  float te = mlTen(vP) * mlObl(vP.xz) * mlShar(vP, mlSg); vec3 K = mlK.rgb * te * sv * mix(1.0, 0.22 + 0.78 * smoothstep(0.25, 0.95, max(gl * 0.8, t) * (0.70 + 0.45 * fract(vI.w * 5.17 + vB.y * 2.3))), tU.x);   // \u0438 \u043F\u0440\u044F\u043C\u043E\u0435 \u0441\u043E\u043B\u043D\u0446\u0435 \u043D\u0435 \u0434\u043E\u0441\u0442\u0430\u0451\u0442 \u0434\u043E \u043D\u0438\u0437\u0430 \u043A\u043E\u0440\u043E\u0442\u043A\u043E\u0439 \u0442\u0440\u0430\u0432\u044B
  vec3 c = A * (K * (0.10 + 0.80 * max(nl, 0.0)) + mlNebo(N) * 1.05 * ao);
  c += A * vec3(0.92, 1.16, 0.34) * K * mlR.w * tU.w * (0.08 + 0.20 * max(-dot(Nl, L), 0.0) + 0.55 * pr) * smoothstep(0.1, 0.9, t);
  { vec3 h = normalize(L + V); c += K * 0.020 * pow(max(dot(normalize(Nl + Nk * 0.5), h), 0.0), 18.0) * t; }
  { float lu = dot(c, vec3(0.25, 0.65, 0.10)); c = mix(c, lu * vec3(0.98, 1.06, 0.62), tU.z); }   // \u043C\u0435\u043D\u044C\u0448\u0435 \u043A\u0438\u0441\u043B\u043E\u0442\u044B
  c *= 1.0 - 0.30 * smoothstep(0.86, 1.0, t);
  { float m = max(max(c.r, c.g), max(c.b, 1e-4)), q = 0.42; if (m > q) c *= (q + (m - q) / (1.0 + 1.3 * (m - q))) / m; }
  gl_FragColor = vec4(c * tV.w, 1.0);
}`;
    const mt = new B.ShaderMaterial("mult-trava-vid", scene, "mult_trava_vid", { attributes: ["position", "normal", "uv", "uv2", "tA", "tB"], uniforms: ["world", "viewProjection", "tW", "tC", "tV", "tU", "mlSh", ...MP.svet.imenaSh], samplers: ["mlShTex"] });
    mt.backFaceCulling = false;
    const V = MP.travaVid = [0.65, 0.92, 2.1, 2];
    const U = MP.travaVid2 = [1, 1, 0.1, 0.65];
    const sg = gfx.shadows, sh4 = new Float32Array(4);
    let ef = null;
    const put = (n, x, y, z, w) => ef.setFloat4(n, x, y, z, w);
    mt.onBindObservable.add(() => {
      ef = mt.getEffect();
      if (!ef) return;
      const w = window.Wind && window.Wind.gust, t = window.__windT ?? performance.now() / 1e3, g = camera.globalPosition;
      ef.setFloat4("tW", t, w ? w.x0 : 0, w ? w.t0 : -1e9, w ? w.amp : 0);
      ef.setFloat3("tC", g.x, g.y, g.z);
      ef.setFloat4("tV", V[0], V[1], V[2], V[3]);
      ef.setFloat4("tU", U[0], U[1], U[2], U[3]);
      MP.svet.kazhdyi(put);
      MP.sharR(sh4);
      ef.setFloat4("mlSg", sh4[0], sh4[1], sh4[2], est("shar") ? sh4[3] : 0);
      ef.setMatrix("mlSh", sg.getTransformMatrix());
      const sm = sg.getShadowMap();
      if (sm && sm.depthStencilTexture) ef.setDepthStencilTexture("mlShTex", sm);
    });
    for (const [m] of dan) m.material = mt;
    MP.svet.vid = true;
    MP.stat.travaVid = { bylo, stalo };
    snyat.push(() => {
      MP.svet.vid = false;
      mt.dispose();
    });
  });
})();
