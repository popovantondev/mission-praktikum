"use strict";
(function() {
  const MP = window.MPMult;
  if (!MP) return;
  MP.ustanovki.push(({ B, scene, engine, api, gfx, est, ctx, snyat }) => {
    if (!est("teni")) return;
    const sg = gfx.shadows, sun = ctx.lights.sun, upd0 = gfx.updateSun, ref0 = gfx.refreshShadows, app0 = gfx.apply;
    if (!sg.getShadowMap()._renderTarget) {
      console.warn("mult teni: Babylon \u0443\u0441\u0442\u0440\u043E\u0435\u043D \u0438\u043D\u0430\u0447\u0435 \u2014 \u043A\u0430\u0440\u0442\u0430 \u0442\u0435\u043D\u0435\u0439 \u0440\u0438\u0441\u0443\u0435\u0442\u0441\u044F \u0446\u0435\u043B\u0438\u043A\u043E\u043C, \u043A\u0430\u043A \u0440\u0430\u043D\u044C\u0448\u0435");
      return;
    }
    const VPERED = 2;
    const DALEKO = 7;
    const SROK = 5.5;
    const VES = 34e4, VES0 = 2500;
    const st = MP.stat.teni = { kart: 0, celikom: 0, chastey: 0, macs: 0, srok: 0, zanovo: 0, vneOkna: 0 };
    let sm = null, zap = null, obs = [];
    let zhiva = false, zX = 0, srazu = true;
    const zD = new B.Vector3();
    let ch = -1, N = 0, nX = 0, vse = false;
    let vZapas = false, risuet = false, zhivaya = null;
    const star = new B.Vector3(), nov = new B.Vector3(), v = new B.Vector3();
    const spisok = [], gran = [], chast = [];
    const brosit = () => {
      if (zap) {
        const d = zap._depthStencilTexture;
        if (d) d.dispose();
        zap._depthStencilTexture = null;
        zap.dispose(true);
        zap = null;
      }
      ch = -1;
    };
    const zavesti = () => {
      const w = sm._renderTarget, d = sm.depthStencilTexture;
      if (!w || !w.texture || !d) return;
      zap = engine.createRenderTargetTexture(sm.getRenderSize(), { generateMipMaps: false, generateDepthBuffer: false, generateStencilBuffer: false, colorAttachment: w.texture, label: "mult-teni" });
      zap.createDepthStencilTexture(d._comparisonFunction, true, false, 1, d.format, "mult-teni");
    };
    const otvyazat = () => {
      for (const [o, h] of obs) o.remove(h);
      obs = [];
      if (sm) sm.getCustomRenderList = null;
      brosit();
      sm = null;
    };
    const privyazat = (t) => {
      otvyazat();
      sm = t;
      zhiva = false;
      if (!sm) return;
      const na = (o, f) => obs.push([o, o.add(f, -1, true)]);
      na(sm.onBeforeBindObservable, () => {
        if (ch < 0 || !zap) return;
        vZapas = true;
        risuet = false;
        star.copyFrom(sun.position);
        sun.position.copyFrom(nov);
        zhivaya = sm._renderTarget;
        sm._renderTarget = zap;
      });
      na(sm.onClearObservable, (_, s) => {
        if (!vZapas) return;
        risuet = true;
        if (ch > 0) s.skipNextObservers = true;
      });
      na(sm.onAfterUnbindObservable, () => {
        if (!vZapas) return;
        vZapas = false;
        sm._renderTarget = zhivaya;
        if (risuet && sm._objectRenderer._currentRefreshId !== -1) {
          st.chastey++;
          ch = vse ? N : ch + 1;
          if (ch >= N) {
            sm._renderTarget = zap;
            zap = zhivaya;
            zX = nX;
            ch = -1;
            st.kart++;
            return;
          }
        }
        sun.position.copyFrom(star);
      });
      sm.getCustomRenderList = () => {
        if (!vZapas) return null;
        if (ch === 0) razbit();
        chast.length = 0;
        for (let i = ch ? gran[ch - 1] : 0, e = vse ? spisok.length : gran[ch]; i < e; i++) chast.push(spisok[i]);
        return chast;
      };
      zavesti();
    };
    const mimo = (m, M) => {
      let a = 0, b = 0, c = 0, d = 0, e = 0, f = 0;
      for (const p of m.getBoundingInfo().boundingBox.vectorsWorld) {
        B.Vector3.TransformCoordinatesToRef(p, M, v);
        if (v.x < -1) a++;
        if (v.x > 1) b++;
        if (v.y < -1) c++;
        if (v.y > 1) d++;
        if (v.z < -1) e++;
        if (v.z > 1) f++;
      }
      return a === 8 || b === 8 || c === 8 || d === 8 || e === 8 || f === 8;
    };
    const razbit = () => {
      const M = sg.getTransformMatrix();
      let k = 0, s = 0;
      gran.length = 0;
      st.vneOkna = 0;
      for (const m of spisok) {
        if (mimo(m, M)) {
          st.vneOkna++;
          continue;
        }
        const w = VES0 + m.getTotalIndices() * Math.max(1, m.thinInstanceCount || 0);
        if (s && s + w > VES) {
          gran.push(k);
          s = 0;
        }
        s += w;
        spisok[k++] = m;
      }
      spisok.length = k;
      gran.push(k);
      N = gran.length;
      st.macs = Math.max(st.macs, N);
    };
    const bezPometki = (hx) => {
      const l = sm.renderList, p = l.push, bylo = l.length > 0;
      if (bylo) l.push = Array.prototype.push;
      const b = gfx.busy;
      gfx.busy = false;
      try {
        upd0(hx);
      } finally {
        gfx.busy = b;
        if (bylo) l.push = p;
      }
      if (bylo && !l.length) for (const m of scene.meshes) m._markSubMeshesAsLightDirty();
    };
    gfx.updateSun = (hx) => {
      const t = sg.getShadowMap();
      if (t !== sm) privyazat(t);
      if (!sun.shadowEnabled || !sm || !zap) {
        ch = -1;
        zhiva = false;
        return upd0(hx);
      }
      const x = hx + VPERED;
      if (srazu || !zhiva || Math.abs(x - zX) > DALEKO || !zD.equals(sun.direction)) {
        ch = -1;
        srazu = false;
        gfx.mapX = NaN;
        bezPometki(hx);
        zhiva = true;
        zX = gfx.mapX;
        zD.copyFrom(sun.direction);
        st.celikom++;
        return;
      }
      if (ch >= 0) {
        if (Math.abs(x - nX) <= DALEKO) {
          vse = Math.abs(x - zX) > SROK;
          if (vse) st.srok++;
          sm.resetRefreshCounter();
          return;
        }
        ch = -1;
        gfx.mapX = NaN;
        st.zanovo++;
      }
      const m0 = gfx.mapX;
      star.copyFrom(sun.position);
      bezPometki(hx);
      if (gfx.mapX === m0) return;
      nov.copyFrom(sun.position);
      sun.position.copyFrom(star);
      nX = gfx.mapX;
      ch = 0;
      vse = false;
      spisok.length = 0;
      for (const m of sm.renderList) spisok.push(m);
    };
    gfx.apply = (p) => {
      srazu = true;
      app0(p);
    };
    gfx.refreshShadows = () => {
      if (api.paused || !api.running) srazu = true;
      ref0();
    };
    const o1 = engine.onContextLostObservable.add(brosit), o2 = engine.onContextRestoredObservable.add(() => {
      sm = null;
    });
    privyazat(sg.getShadowMap());
    snyat.push(() => {
      engine.onContextLostObservable.remove(o1);
      engine.onContextRestoredObservable.remove(o2);
      gfx.updateSun = upd0;
      gfx.refreshShadows = ref0;
      gfx.apply = app0;
      otvyazat();
      gfx.mapX = NaN;
    });
    MP.teni = { get gotovitsya() {
      return ch;
    }, get chastey() {
      return N;
    }, get x() {
      return zX;
    } };
  });
})();
