(function() {
  const FOV = 0.8, TAN_V = Math.tan(FOV / 2);
  const MAX_ASPECT = 3.6;
  const MARGIN_FRAC = 0.15;
  const MIN_MARGIN = 2.5;
  const STATES = [
    [2.1, 2.45, 1, 2.1, 0.85],
    [2.1 + 0, 2.45 + 0.9, 1.45, 2.1, 0.85],
    [1.2, 1.6, 0.62, 0.9, 0.65],
    [0.75, 1.15, 0.36, 0.1, 0.5]
  ];
  const baseZ = (aspect) => -Math.max(8.3, 9 / Math.max(aspect, 1e-3));
  function visible(aspect, Z, states) {
    let l = Infinity, r = -Infinity;
    const asp = aspect > MAX_ASPECT ? MAX_ASPECT : aspect, tanH = TAN_V * (aspect > MAX_ASPECT ? MAX_ASPECT : aspect);
    for (const s of states || STATES) {
      const cz = baseZ(aspect) * s[2], cx = s[0], cy = s[1], tx = s[3], ty = s[4];
      let fx = tx - cx, fy = ty - cy, fz = 0 - cz;
      const fl = Math.hypot(fx, fy, fz);
      fx /= fl;
      fy /= fl;
      fz /= fl;
      let rx = fz, ry = 0, rz = -fx;
      const rl = Math.hypot(rx, rz);
      rx /= rl;
      rz /= rl;
      const ux = fy * rz - fz * ry, uy = fz * rx - fx * rz, uz = fx * ry - fy * rx;
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
        const dx = fx + rx * sx * tanH + ux * sy * TAN_V, dz = fz + rz * sx * tanH + uz * sy * TAN_V;
        if (dz <= 1e-6) continue;
        const t = (Z - cz) / dz, x = cx + dx * t;
        if (x < l) l = x;
        if (x > r) r = x;
      }
    }
    return { l, r };
  }
  function need(aspect, z0, z1, hx0, hx1) {
    const a = visible(aspect, z0), b = visible(aspect, z1), l = Math.min(a.l, b.l), r = Math.max(a.r, b.r);
    const margin = Math.max(MIN_MARGIN, MARGIN_FRAC * (r - l) / 1);
    return { left: hx0 + l - margin, right: hx1 + r + margin, margin };
  }
  function level({ startX = 0, finishX, heroMax = finishX + 6, maxAspect = MAX_ASPECT, layers }) {
    const L = {}, all = { left: Infinity, right: -Infinity };
    for (const [name, z0, z1] of layers) {
      const n = need(maxAspect, z0, z1, startX, heroMax);
      L[name] = n;
      all.left = Math.min(all.left, n.left);
      all.right = Math.max(all.right, n.right);
    }
    return { maxAspect, startX, heroMax, layers: L, left: Math.floor(all.left), right: Math.ceil(all.right) };
  }
  const L0_LAYERS = [["near", -6, 9], ["far", 8, 26]];
  window.MPExtent = { FOV, MAX_ASPECT, MARGIN_FRAC, MIN_MARGIN, STATES, visible, need, level, L0_LAYERS, baseZ };
})();
