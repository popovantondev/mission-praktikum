"use strict";
(function() {
  const MP = window.MPMult;
  if (!MP) return;
  const DIR = "assets/korova3d/", V = "?v=2", SH = 16e3;
  const POVOROT = 0.5;
  const zagr = MP.est("korova") ? fetch(DIR + "opis.json" + V).then((r) => r.json()).then(async (o) => {
    const b = {};
    await Promise.all(Object.keys(o).map(async (k) => {
      b[k] = razbor(o[k], await (await fetch(DIR + k + ".bin" + V)).arrayBuffer());
    }));
    return b;
  }) : null;
  if (zagr) zagr.catch((e) => console.warn("mult korova:", e.message));
  function razbor(o, buf) {
    const n = o.v, i16 = (at2, c) => new Int16Array(buf, at2, c), f = (a, k) => Float32Array.from(a, (v) => v / k);
    let at = 0;
    const P = f(i16(at, n * 3), SH);
    at += n * 6;
    const U = f(i16(at, n * 2), 32767);
    at += n * 4;
    const m = {};
    for (const k of o.m) {
      const d = i16(at, n * 3), p = new Float32Array(n * 3);
      at += n * 6;
      for (let i = 0; i < p.length; i++) p[i] = P[i] + d[i] / SH;
      m[k] = { p };
    }
    const I = new Uint16Array(buf, at, o.t * 3);
    at += o.t * 6;
    const i8 = () => {
      const a = new Int8Array(buf, at, n * 3);
      at += n * 3;
      return a;
    }, N = f(i8(), 127);
    for (const k of o.m) {
      const d = i8(), q = new Float32Array(n * 3);
      for (let i = 0; i < q.length; i++) q[i] = N[i] + d[i] / 63;
      m[k].n = q;
    }
    return { P, N, U, I, m, imena: o.m };
  }
  const cl = (v) => Math.max(0, Math.min(1, v)), sm = (v) => {
    v = cl(v);
    return v * v * (3 - 2 * v);
  };
  MP.ustanovki.push(({ B, scene, gfx, api, est, snyat }) => {
    if (!est("korova") || !zagr) return;
    const sp = [], mats = [];
    let zhivo = true, vkl = false, gotovo = false;
    const nizko = () => false;
    const mat = (kart) => {
      let m = mats.find((q) => q.kart === kart);
      if (m) return m.m;
      const t = new B.Texture(DIR + kart + ".webp" + V, scene, false, false, B.Texture.TRILINEAR_SAMPLINGMODE);
      t.anisotropicFilteringLevel = 4;
      t.wrapU = t.wrapV = B.Texture.CLAMP_ADDRESSMODE;
      const s = new B.StandardMaterial("mult-korova-" + kart, scene);
      s.diffuseTexture = t;
      s.diffuseColor = new B.Color3(1.18, 1.16, 1.2);
      s.specularColor = new B.Color3(0, 0, 0);
      s.backFaceCulling = false;
      mats.push({ kart, m: s, t });
      return s;
    };
    const sdelat = (g, c, i) => {
      const m = new B.Mesh("mult-korova." + i, scene), vd = new B.VertexData();
      vd.positions = g.P;
      vd.normals = g.N;
      vd.uvs = g.U;
      vd.indices = g.I;
      vd.applyToMesh(m);
      const mg = new B.MorphTargetManager(scene), w = {};
      mg.optimizeInfluencers = false;
      for (const k of g.imena) {
        const t = new B.MorphTarget(k, 0, scene);
        t.setPositions(g.m[k].p);
        t.setNormals(g.m[k].n);
        mg.addTarget(t);
        w[k] = t;
      }
      m.morphTargetManager = mg;
      m.material = mat((c.far ? "d" : "m") + (c.far ? i % 4 : i ? 0 : 1));
      m.isPickable = false;
      const s = c.w / 1.67 * 1.05, ug = c.dir > 0 ? POVOROT : Math.PI - POVOROT, M = B.Matrix.Scaling(s, s, s).multiply(B.Matrix.RotationY(ug + (c.far ? (i % 3 - 1) * 0.25 : 0))), a = M.asArray().slice();
      for (let r = 0; r < 3; r++) a[r * 4 + 1] += c.k * a[r * 4];
      a[12] = c.cx - c.dir * 0.12 * s;
      a[13] = c.m.position.y - c.h / 2 + 5e-3 - c.k * c.dir * 0.12 * s;
      a[14] = c.cz;
      m.freezeWorldMatrix(B.Matrix.FromArray(a));
      m.setEnabled(false);
      let z = c.seed * 7919 % 2147483647;
      const rnd = () => (z = z * 48271 % 2147483647) / 2147483647;
      return { m, mg, w, c, rnd, t: rnd() * 50, fz: rnd() * 6, zh: 1, zhT: 3 + rnd() * 6, est: true, mo: 1 + rnd() * 3, uh: 2 + rnd() * 4, go: 0, goC: 0, goT: rnd() * 4, hvA: 0.6 };
    };
    zagr.then((g) => {
      const K = window.alpsCows;
      if (!zhivo || !K || !window.CowR8 || !K.length || !K[0].hoof) return;
      K.forEach((c, i) => sp.push(sdelat(g[(c.far ? "d_" : "b_") + (c.variant === 1 ? "stoit" : "past")], c, i)));
      gotovo = true;
    }).catch((e) => console.warn("mult korova:", e.message));
    const pokaz = (on) => {
      vkl = on;
      for (const k of sp) k.m.setEnabled(on);
      if (!on) for (const k of sp) k.c.m.setEnabled(window.CowR8.stats().ready);
      gfx.mapX = NaN;
    };
    const st = (k, n, v) => {
      const t = k.w[n];
      if (t && Math.abs(t.influence - v) > 4e-3) t.influence = v;
    };
    let kadr = 0;
    const o = scene.onBeforeRenderObservable.add(() => {
      if (!gotovo) return;
      const on = !nizko();
      if (on !== vkl) pokaz(on);
      if (!on) return;
      kadr++;
      for (const k of sp) if (k.c.m.isEnabled(false)) k.c.m.setEnabled(false);
      if (api.paused || !api.running) return;
      const dt = Math.min(0.1, scene.getEngine().getDeltaTime() / 1e3), bx = api.actor ? api.actor.position.x : 0;
      for (let i = 0; i < sp.length; i++) {
        const k = sp[i], c = k.c;
        if (Math.abs(c.cx - bx) > 34) continue;
        let d = dt;
        if (c.far) {
          if ((kadr + i) % 3) continue;
          d = dt * 3;
        }
        k.t += d;
        const mu = c.mouth || 0;
        if ((k.zhT -= d) < 0) {
          k.est = !k.est;
          k.zhT = k.est ? 5 + k.rnd() * 7 : 1.2 + k.rnd() * 1.6;
          if (!k.est) k.goC = (k.rnd() - 0.4) * 1.6;
        }
        k.zh += ((k.est ? 1 : 0) * (1 - mu) - k.zh) * Math.min(1, d * 6);
        k.fz += d * 5.2 * c.rate;
        st(k, "chS", k.zh * Math.sin(k.fz));
        st(k, "chC", k.zh * (0.5 + 0.5 * Math.cos(k.fz)));
        st(k, "moo", mu);
        if ((k.goT -= d) < 0) {
          k.goT = 3 + k.rnd() * 5;
          k.goC = (k.rnd() - 0.45) * (k.est ? 0.7 : 1.5);
        }
        k.go += (k.goC - k.go) * Math.min(1, d * 1.6);
        st(k, "go", k.go * (1 - 0.7 * mu));
        st(k, "nk", 0.25 * Math.sin(k.t * 0.7) * (1 - mu));
        if ((k.mo -= d) < -0.2) k.mo = k.rnd() < 0.2 ? 0.12 : 1.8 + k.rnd() * 3.6;
        st(k, "mo", k.mo < 0 ? sm(1 - Math.abs(k.mo + 0.1) / 0.1) : 0);
        if ((k.uh -= d) < -0.5) k.uh = 2 + k.rnd() * 5;
        st(k, "uh", (k.uh < 0 ? 0.7 * Math.sin(-k.uh * 25) * sm(1 + k.uh * 2) : 0) + 0.4 * mu);
        k.hvA += (0.55 + 0.6 * sm(Math.sin(k.t * 0.37) * 2) - k.hvA) * Math.min(1, d);
        st(k, "hv", k.hvA * Math.sin(k.t * 2.3));
      }
    });
    const upd0 = gfx.updateSun;
    gfx.updateSun = (hx) => {
      const x0 = gfx.mapX;
      upd0(hx);
      if (!vkl || gfx.mapX === x0) return;
      const l = gfx.shadows.getShadowMap().renderList;
      for (const k of sp) if (Math.abs(k.c.cx - gfx.mapX) < 28) l.push(k.m);
    };
    MP.korova = { sp, get vkl() {
      return vkl;
    } };
    snyat.push(() => {
      zhivo = false;
      scene.onBeforeRenderObservable.remove(o);
      gfx.updateSun = upd0;
      if (gotovo && vkl) pokaz(false);
      for (const k of sp) {
        k.mg.dispose();
        k.m.dispose();
      }
      for (const q of mats) {
        q.t.dispose();
        q.m.dispose();
      }
      gotovo = false;
    });
  });
})();
