"use strict";
(function() {
  const MP = window.MPMult;
  if (!MP) return;
  MP.ustanovki.push(({ B, scene, camera, api, P, est, ctx, snyat }) => {
    if (!est("kamera") || !(P.kam < 1)) return;
    const nash = new B.Vector3(NaN, 0, 0), T = new B.Vector3(), gh = ctx.groundHeight, fok = P.fok;
    const o = scene.onBeforeAnimationsObservable.add(() => {
      const p = camera.position, a = api.actor;
      if (!a || p.equals(nash)) return;
      const x = a.position.x, d = -p.z, h = api.hero, sm = (v) => v * v * (3 - 2 * v), s = (1 - sm(h.zoom)) * (1 - sm(h.boredZoom)), k = 1 - (1 - P.kam) * s, dx = P.kamX * s;
      T.set(x + 2.1, gh(x) + 0.85, 0);
      if (s <= 0) {
        P.fok = fok + Math.max(0, d - 8.3);
        nash.copyFrom(p);
        return;
      }
      p.set(T.x + (p.x - T.x) * k + dx, T.y + (p.y - T.y) * k, p.z * k);
      if (s === 1) camera.rotation.y = 0;
      nash.copyFrom(p);
      P.fok = fok * (1 - (1 - P.kam) * s) + Math.max(0, d - 8.3) * k;
    });
    snyat.push(() => {
      scene.onBeforeAnimationsObservable.remove(o);
      P.fok = fok;
    });
  });
})();
