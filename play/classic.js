"use strict";
(async () => {
  let resolveReady;
  const api = window.ClassicGame = {
    ready: false,
    running: false,
    paused: false,
    finishX: 165,
    onFrame: null,
    onFinish: null,
    start() {
    },
    pause() {
    },
    resume() {
    },
    levels: { L0: { id: "L0", ready: true, finishX: 165 }, L1: { id: "L1", ready: false, soon: true } },
    levelId: "L0",
    whenReady: new Promise((r) => {
      resolveReady = r;
    })
  };
  const status = document.querySelector("#status");
  const hint = document.querySelector("#hint");
  const gauge = document.querySelector("#charge");
  const chargeStatus = document.querySelector("#charge-status");
  const canvas = document.querySelector("canvas");
  const motion = document.querySelector("#motion");
  try {
    let applyColor = function(mesh, color) {
      const material = new B.StandardMaterial(mesh.name, scene);
      material.diffuseColor = new B.Color3(...color);
      mesh.material = material;
      return mesh;
    }, segmentAt = function(x) {
      for (let i = 1; i < PN; i++) if (x <= PX[i]) return i;
      return PN - 1;
    }, knotNear = function(x) {
      for (let i = 1; i < PN - 1; i++) if (Math.abs(x - PX[i]) < ROUND) return i;
      return -1;
    }, slopeAt = function(x) {
      const k = knotNear(x);
      if (k < 0) return PS[segmentAt(x)];
      const s1 = PS[k], s2 = PS[k + 1];
      return s1 + (s2 - s1) * (x - PX[k] + ROUND) / (2 * ROUND);
    }, curveAt = function(x) {
      const k = knotNear(x);
      return k < 0 ? 0 : (PS[k + 1] - PS[k]) / (2 * ROUND);
    }, groundHeight = function(x) {
      const k = knotNear(x);
      if (k < 0) {
        const i = segmentAt(x);
        return PY[i - 1] + (x - PX[i - 1]) * PS[i];
      }
      const xk = PX[k], s1 = PS[k], s2 = PS[k + 1], u = x - xk + ROUND;
      return PY[k] + s1 * (x - xk) + (s2 - s1) * u * u / (4 * ROUND);
    }, strip = function(name, z1, depth1, z2, depth2, color) {
      const edge = (z, depth) => terrainXs.map((x) => new V(x, groundHeight(x) - depth, typeof z === "function" ? z(x) : z));
      return applyColor(B.MeshBuilder.CreateRibbon(name, {
        pathArray: [edge(z1, depth1), edge(z2, depth2)],
        sideOrientation: B.Mesh.DOUBLESIDE
      }, scene), color);
    }, mark = function(x, color, width) {
      const paint = applyColor(B.MeshBuilder.CreateBox("ground-mark", {
        width,
        height: 0.018,
        depth: 2.45
      }, scene), color);
      paint.position.set(x, groundHeight(x) + 0.027, 0);
    }, spikeRow = function(x0, n, gap = 0.2) {
      for (let i = 0; i < n; i++) {
        const x = x0 + i * gap;
        const spike = applyColor(B.MeshBuilder.CreateCylinder("spike-" + spikes.length, { diameterBottom: 0.27, diameterTop: 0, height: 0.48, tessellation: 8 }, scene), [0.3, 0.34, 0.27]);
        spike.position.set(x, groundHeight(x) + 0.24, 0);
        spikes.push(spike);
      }
    }, placeholder = function(label, x, z, w, h, d, color, soft) {
      const m = applyColor(soft ? B.MeshBuilder.CreateSphere("PLACEHOLDER:" + label, { diameterX: w, diameterY: h * 1.6, diameterZ: d, segments: 20 }, scene) : B.MeshBuilder.CreateBox("PLACEHOLDER:" + label, { width: w, height: h, depth: d }, scene), color);
      m.position.set(x, groundHeight(x) + h / 2, z);
      m.isPickable = false;
      m.checkCollisions = false;
      m.metadata = { placeholder: label };
      placeholders.push(m);
      return m;
    }, panLayout = function() {
      const cw = landscape.clientWidth, ch = landscape.clientHeight;
      if (!cw || !ch) return;
      const iw = Math.max(cw, ch * 2172 / 724), ih = iw * 724 / 2172;
      panImg.style.width = iw + "px";
      panImg.style.height = ih + "px";
      panW = iw;
      panOff = iw - cw;
      panY = (ch - ih) / 2;
      lastPan = -1;
    }, setBoredStage = function(n) {
      if (n === bored.stage) return;
      const was = bored.stage;
      bored.stage = n;
      hero.setBored(n);
      document.body.classList.toggle("bored", n > 0);
      window.GameAudio?.setMood(n === 2 ? "bored2" : n === 1 ? "bored1" : "play");
      if (n === 0 && was > 0) {
        bored.wakes++;
        bored.lastWakeFromBored = true;
      }
    }, updateBored = function(anyKey) {
      let want = 0;
      if (state.alive && !state.finished && !anyKey && hero.armed && api.running && !api.paused) {
        want = state.idle >= bored.b1 + bored.b2 ? 2 : state.idle >= bored.b1 ? 1 : 0;
      }
      if (anyKey && bored.stage > 0) want = 0;
      if (want < bored.stage || want > bored.stage) setBoredStage(want);
    }, toggle = function(mesh, enabled) {
      mesh.setEnabled(enabled);
      mesh.computeWorldMatrix(true);
      if (mesh !== actor) gfx.refreshShadows();
    }, place = function(x, fall = false) {
      Object.assign(state, { face: 1, vx: 0, vy: 0, grounded: true, alive: true, countdown: 0, charging: false, charge: 0, dash: 0, landing: 0, idle: 0, jumpBuf: 0, djUsed: false, djQueue: 0, slopeBrake: false, windA: 0, coyote: 0, minHold: 0, dashRamp: 0, dashDist: 0, hop: false, hopCool: 0, detachTicks: 0, chargeQueued: false, slopeHist: [], crossed: false, finishing: false, prevSlope: 0, pop: null });
      adaptMoment = true;
      if (fall) {
        actor.position.set(x, centerY(x) + 3 * radius, 0);
        state.grounded = false;
        state.vy = 0;
      } else {
        actor.position.set(x, centerY(x), 0);
        state.grounded = true;
        state.vy = 0;
      }
      toggle(actor, true);
      hero.reset();
      setBoredStage(0);
    }, reset = function() {
      state.finished = false;
      state.runTicks = 0;
      display("");
      state.snapshot = null;
      api.freshRun = true;
      for (const block of breakables) toggle(block, true);
      gfx.refreshShadows();
      place(0, true);
    }, doJump = function(buffered = false) {
      state.charging = false;
      state.charge = 0;
      state.vy = 4.6;
      state.grounded = false;
      state.jumpBuf = 0;
      state.djQueue = 0;
      state.djUsed = false;
      state.coyote = 0;
      state.jumpedAt = state.tick;
      state.minHold = buffered ? MIN_HOLD : 0;
      state.hop = false;
      hero.kick("jump");
      sfx?.jump(Math.abs(state.vx));
    }, fireDash = function(auto) {
      const c = state.charge, held2 = state.chargeT || 0;
      state.dashV0 = state.vx;
      const fd = state.face || 1;
      state.dashTarget = fd * Math.max(fd * state.vx, 4.8 + 3.2 * c);
      state.dashRamp = DASH_RAMP;
      state.dash = 0.55;
      state.dashDist = 0;
      hero.kick("dash", c);
      sfx?.dash(c);
      state.charging = false;
      state.charge = 0;
      state.chargeT = 0;
      api.lastFire = { charge: +c.toFixed(3), auto, held: +held2.toFixed(3), tick: state.tick };
      try {
        window.dispatchEvent(new CustomEvent("mp-charge-fire", { detail: api.lastFire }));
      } catch {
      }
      display(T("hintDash"));
    }, doDoubleJump = function() {
      state.charging = false;
      state.charge = 0;
      state.vy = DJ_VY;
      state.djUsed = true;
      state.djQueue = 0;
      state.jumpBuf = 0;
      state.coyote = 0;
      state.jumpedAt = state.tick;
      state.minHold = MIN_HOLD;
      state.hop = false;
      hero.kick("djump");
      sfx?.jump(Math.abs(state.vx));
    }, popStep = function(p) {
      p.t += dt;
      if (p.phase === "swell") {
        if (p.t < p.swell) return;
        hero.burst(p.x0, p.y0);
        sfx?.pop();
        toggle(actor, false);
        p.phase = "fly";
        p.t = 0;
        p.vis = 0;
      }
      if (p.phase === "fly") {
        const k = Math.min(1, p.t / p.fly), h = POP_HOLD / p.fly, u = smooth01((k - h) / (1 - h));
        const H = Math.min(1.5, 0.5 + 0.1 * p.d);
        p.k = k;
        p.u = u;
        p.fx = p.x0 + (p.x1 - p.x0) * u;
        p.fy = p.y0 + (p.y1 - p.y0) * u + H * Math.sin(Math.PI * u) + 0.12 * Math.min(1, k / h) * (1 - u);
        p.zo = p.zoA * Math.sin(Math.PI * u);
        actor.position.x = p.fx;
        actor.position.y = p.fy;
        if (k < 1) return;
        const x1 = p.x1;
        for (let i = 0; i < breakables.length; i++) toggle(breakables[i], state.snapshot?.enabled[i] ?? true);
        place(x1);
        state.alive = false;
        state.pop = p;
        hero.appear = 1;
        p.phase = "inflate";
        p.t = 0;
        p.zo = 0;
        p.vis = 0.1;
        display(state.snapshot ? T("hintBack") : T("hintStart"));
        return;
      }
      if (p.phase === "inflate") {
        p.vis = 0.1 + 0.9 * Math.min(1, p.t / p.inflate);
        if (p.t >= p.inflate) {
          state.alive = true;
          state.pop = null;
        }
      }
    }, step = function({ up, back, down, jumpHeld, shiftHeld, anyKey, actions: actions2 }) {
      if (state.finished) return;
      state.runTicks++;
      if (!state.alive) {
        if (state.pop) {
          popStep(state.pop);
          return;
        }
        if (--state.countdown > 0) return;
        const x = state.snapshot?.x ?? 0;
        for (let i = 0; i < breakables.length; i++) {
          toggle(breakables[i], state.snapshot?.enabled[i] ?? true);
        }
        place(x);
        display(state.snapshot ? T("hintBack") : T("hintStart"));
        return;
      }
      state.tick++;
      if (state.crossed) {
        up = false;
        back = false;
        down = false;
      }
      state.face = back && !up ? -1 : 1;
      state.landing = Math.max(0, state.landing - dt);
      state.coyote = Math.max(0, state.coyote - dt);
      state.minHold = Math.max(0, state.minHold - dt);
      state.jumpBuf = Math.max(0, state.jumpBuf - dt);
      state.djQueue = Math.max(0, state.djQueue - dt);
      if (state.djQueue > 0 && !state.grounded && !state.djUsed && !state.crossed && (state.tick - state.jumpedAt) * dt >= DJ_GAP) doDoubleJump();
      state.hopCool = Math.max(0, state.hopCool - dt);
      if (state.crossed) actions2.length = 0;
      for (const action of actions2) {
        if (action === "jump" && (state.grounded || state.coyote > 0)) {
          doJump(!state.grounded);
        } else if (action === "jump" && !state.djUsed && !state.crossed) {
          if ((state.tick - state.jumpedAt) * dt >= DJ_GAP) doDoubleJump();
          else state.djQueue = DJ_QUEUE;
        } else if (action === "jump") {
          state.jumpBuf = JUMP_BUFFER;
        } else if (action === "charge" && state.grounded) {
          state.charging = true;
          state.charge = 0;
          state.chargeT = 0;
          state.dash = 0;
          sfx?.charge();
        } else if (action === "charge") {
          state.chargeQueued = true;
        } else if (action === "release" && state.chargeQueued) {
          state.chargeQueued = false;
        } else if (action === "release" && state.charging && !state.crossed) {
          fireDash(false);
        }
      }
      if (state.charging && shiftHeld) {
        const CS = window.ChargeSpec || { rise: 0.75, total: 2 };
        state.chargeT = (state.chargeT || 0) + dt;
        state.charge = Math.min(1, state.chargeT / CS.rise);
        if (state.chargeT >= CS.total && !state.crossed) fireDash(true);
      }
      state.dash = Math.max(0, state.dash - dt);
      const x0 = actor.position.x;
      const surfName = surfaceName(x0);
      const grounded = state.grounded;
      const slopeHere = slopeAt(x0);
      const leftIsUphill = slopeHere < -0.02 || slopeAt(x0 - 0.5) < -0.02;
      const rollRes = grounded ? ROLL_RES[surfName] ?? 1.8 : 0.12;
      const creep = Math.min(0.9, 1.8 * -slopeHere);
      const onDownhill = state.dash <= 0 && !state.charging && grounded && slopeHere < -0.02;
      state.slopeBrake = onDownhill && (down || back && !up && state.vx > creep);
      state.dashRamp = Math.max(0, state.dashRamp - dt);
      if (state.dash > 0 && state.dashRamp > 0) {
        const e = smooth01(1 - state.dashRamp / DASH_RAMP);
        state.vx = state.dashV0 + (state.dashTarget - state.dashV0) * e;
      } else if (state.dash > 0) {
        state.vx = Math.sign(state.vx) * Math.max(0, Math.abs(state.vx) - (down ? 15 : 4) * dt);
      } else if (state.slopeBrake) {
        state.vx += Math.sign(creep - state.vx) * Math.min(Math.abs(creep - state.vx), BRAKE * dt);
      } else if (state.charging || down || up === back) {
        const gs = Math.abs(ROLL_INERTIA * G_ACC * slopeHere / (1 + slopeHere * slopeHere));
        const k = Math.min(1, Math.abs(slopeHere) / 0.03);
        const base = state.charging ? 15 : down ? BRAKE : rollRes;
        const friction = grounded && !state.charging && !down ? base * (1 - k) + Math.min(base, 0.4 * gs) * k : base;
        state.vx = Math.sign(state.vx) * Math.max(0, Math.abs(state.vx) - friction * dt);
      } else {
        const thrust = grounded ? THRUST : AIR_THRUST;
        const target = up ? 3.6 : leftIsUphill ? onDownhill ? creep : 0 : -2.5;
        if (!up && leftIsUphill && state.vx <= target) {
          if (state.vx < 0) state.vx = Math.min(0, state.vx + rollRes * dt);
        } else if (up ? state.vx < target : state.vx > target) {
          state.vx += Math.sign(target - state.vx) * Math.min(Math.abs(target - state.vx), thrust * dt);
        } else {
          const drag = grounded ? rollRes : 1.8;
          state.vx = Math.sign(state.vx) * Math.max(0, Math.abs(state.vx) - drag * dt);
        }
      }
      if (grounded && !down && !state.charging && !state.slopeBrake) {
        state.vx -= ROLL_INERTIA * G_ACC * slopeHere / (1 + slopeHere * slopeHere) * dt;
      }
      {
        let wa = 0;
        if (window.Wind?.gustAt && state.alive && state.dash <= 0 && !state.charging && !down && state.vx > 0.5) {
          const wx = actor.position.x;
          if (WIND_CORRIDORS.some(([a, b]) => wx >= a && wx <= b)) {
            let safe = true;
            for (const h of windHazards()) if (h > wx - 0.5 && h < wx + WIND_SAFE) {
              safe = false;
              break;
            }
            if (safe) wa = WIND_MAX * window.Wind.gustAt(wx, window.Wind.t);
          }
        }
        state.windA += (wa - state.windA) * Math.min(1, 6 * dt);
        if (state.windA > 1e-3) state.vx += state.windA * dt;
      }
      actor.position.x += state.vx * dt;
      if (state.dash > 0) state.dashDist += Math.abs(state.vx) * dt;
      else if (Math.abs(state.vx) < 3) state.dashDist = 0;
      if (actor.position.x < 0) {
        actor.position.x = 0;
        if (state.vx < 0) {
          const hit = -state.vx;
          state.vx = hit > WALL_REST ? WALL_E * hit : 0;
          state.dash = 0;
          state.dashRamp = 0;
          if (hit > 0.25) {
            hero.kick("wall", hit, -1);
            sfx?.wall(hit, soundSurfaceName(0));
          }
        }
      }
      const x1 = actor.position.x;
      const sl = slopeAt(x1);
      state.slopeHist.push(sl);
      if (state.slopeHist.length > 36) state.slopeHist.shift();
      if (state.grounded) {
        const dSl = sl - state.slopeHist[0];
        const vt2 = state.vx * state.vx * (1 + sl * sl), kappa = curveAt(x1) / Math.pow(1 + sl * sl, 1.5);
        if (!state.charging && state.dash <= 0 && state.hopCool <= 0 && state.vx > 2.5 && dSl > 0.2 && state.vx * dSl > 1.5) {
          state.grounded = false;
          state.vy = Math.min(1.5, 0.35 * state.vx * dSl);
          state.hop = true;
          state.coyote = COYOTE;
          state.hopCool = 0.5;
          hero.kick("hop", state.vy);
          sfx?.detach(state.vy);
        } else if (kappa < 0 && vt2 * -kappa > G_ACC / Math.sqrt(1 + sl * sl)) {
          state.grounded = false;
          state.vy = sl * state.vx;
          state.hop = true;
          state.coyote = COYOTE;
          state.hopCool = 0.3;
          state.detachTicks = 12;
          sfx?.detach(state.vy);
        } else {
          actor.position.y = centerY(x1);
        }
      }
      if (!state.grounded) {
        state.vy -= (state.vy > 0 && !jumpHeld && state.minHold <= 0 && !state.hop ? 30 : G_ACC) * dt;
        actor.position.y += state.vy * dt;
        const surfY = centerY(x1);
        if (actor.position.y <= surfY) {
          const inv = 1 / Math.sqrt(1 + sl * sl), nx = -sl * inv, ny = inv, tx = inv, ty = sl * inv;
          const vn = state.vx * nx + state.vy * ny;
          if (state.detachTicks > 0) state.detachTicks--;
          if (vn < 0 && !(state.detachTicks > 0 && -vn < 0.3)) {
            const impact = -vn, vt = state.vx * tx + state.vy * ty;
            actor.position.y = surfY;
            if (impact > 1) {
              state.landing = 0.24;
              hero.kick("land", impact);
            }
            state.landedAt = state.tick;
            state.djQueue = 0;
            state.djUsed = false;
            sfx?.land(impact, soundSurfaceName(x1));
            if (state.jumpBuf <= 0 && !state.charging && !(state.chargeQueued && shiftHeld) && impact > V_REST) {
              const vn2 = (RESTITUTION[surfaceName(x1)] ?? 0.45) * impact, vt2 = vt * TANGENT_KEEP;
              state.vx = vn2 * nx + vt2 * tx;
              state.vy = vn2 * ny + vt2 * ty;
              state.hop = true;
              state.coyote = vn2 <= 2 ? COYOTE : 0;
              if (impact > 1) hero.kick("hop", vn2);
              sfx?.bounce(vn2, soundSurfaceName(x1));
            } else {
              state.vx = vt * tx;
              state.vy = 0;
              state.grounded = true;
              state.hop = false;
              state.coyote = 0;
              if (state.chargeQueued && shiftHeld) {
                state.charging = true;
                state.charge = 0;
                state.chargeT = 0;
                state.dash = 0;
                sfx?.charge();
              }
              state.chargeQueued = false;
              if (state.jumpBuf > 0) doJump(true);
            }
          }
        }
      }
      actor.computeWorldMatrix(true);
      for (const block of breakables) {
        if (!block.isEnabled()) continue;
        if (block.isGate) {
          const bx = block.position.x, by = block.position.y, hy = block.getBoundingInfo().boundingBox.extendSize.y;
          const ax = actor.position.x, ay = actor.position.y;
          const px = clamp(ax, bx - GATE_HX, bx + GATE_HX), py = clamp(ay, by - hy, by + hy);
          const dx = ax - px, dy = ay - py, d = Math.hypot(dx, dy);
          if (d >= radius) continue;
          let nx, ny, pen;
          if (d > 1e-6) {
            nx = dx / d;
            ny = dy / d;
            pen = radius - d;
          } else {
            nx = ax < bx ? -1 : 1;
            ny = 0;
            pen = radius + GATE_HX;
          }
          const vn = state.vx * nx + state.vy * ny;
          if (vn >= 0) continue;
          const impact = -vn;
          if (Math.abs(nx) > 0.7 && impact >= GATE_V && state.dashDist >= GATE_DIST) {
            toggle(block, false);
            sfx?.smash();
            state.vx *= GATE_KEEP;
            display(T("hintGate"));
          } else {
            const outN = impact < WALL_REST ? impact : impact * (1 + WALL_E);
            state.vx += nx * outN;
            state.vy += ny * outN;
            actor.position.x += nx * pen;
            actor.position.y += ny * pen;
            state.dash = 0;
            state.dashRamp = 0;
            state.dashDist = 0;
            if (ny > 0.7) state.djUsed = false;
            if (ny > 0.7 && impact < WALL_REST) {
              state.hop = true;
              state.coyote = COYOTE;
            }
            if (impact > 0.25) {
              hero.kick("wall", impact, nx > 0 ? -1 : 1);
              sfx?.wall(impact, soundSurfaceName(ax));
            }
            actor.computeWorldMatrix(true);
          }
        } else if (actor.intersectsMesh(block, true)) {
          toggle(block, false);
          try {
            sfx?.crate(block.crateKind);
          } catch (e) {
            api.tickErrors = (api.tickErrors || 0) + 1;
            api.lastTickError = String(e && e.stack || e).slice(0, 400);
          }
          hero.kick("poke");
        }
      }
      for (const cp of checkpoints) {
        if (actor.position.x >= cp.position.x && (!state.snapshot || state.snapshot.x < cp.position.x)) {
          adaptMoment = true;
          state.snapshot = { x: cp.position.x, enabled: breakables.map((block) => block.position.x < cp.position.x ? block.isEnabled() : true) };
          display(T("hintCheckpoint"));
          sfx?.checkpoint();
          if (!api.prewarming) window.MPRun?.save("checkpoint", api.levelId, state.runTicks * dt);
        }
      }
      if (actor.position.x >= finishX) state.crossed = true;
      if (state.crossed) {
        if (state.grounded && !state.hop) {
          state.finishing = true;
          state.vx *= Math.exp(-7 * dt);
          if (Math.abs(state.vx) < 0.15) {
            state.finished = true;
            state.vx = 0;
            sfx?.finish();
            if (!api.prewarming) window.MPRun?.save("finish", api.levelId, state.runTicks * dt);
            display(T("hintFinish"));
            api.onFinish?.();
            return;
          }
        }
      }
      const touched = spikes.find((spike) => actor.intersectsMesh(spike, true)) || (THISTLE_BUSH ? thistleRows.find((r) => {
        const ax = actor.position.x, ay = actor.position.y;
        const px = clamp(ax, r.x0, r.x1), gp = groundHeight(px), py = clamp(ay, gp - 0.02, gp + 0.5);
        return Math.hypot(ax - px, ay - py) < radius * 0.8;
      }) : null);
      if (touched) {
        state.alive = false;
        const x02 = actor.position.x, x12 = state.snapshot?.x ?? 0, d = Math.abs(x12 - x02);
        state.vx = 0;
        state.vy = 0;
        state.charging = false;
        state.charge = 0;
        state.dash = 0;
        state.pop = {
          phase: "swell",
          t: 0,
          x0: x02,
          y0: actor.position.y,
          x1: x12,
          y1: centerY(x12),
          d,
          fly: popFlyTime(d),
          swell: POP_SWELL,
          inflate: POP_INFLATE,
          zoA: clamp((d - 4) / 26, 0, 1),
          fx: x02,
          fy: actor.position.y,
          k: 0,
          zo: 0,
          vis: 1
        };
        display(T("hintTrap"));
      }
      const calm = state.grounded && !state.charging && !anyKey && Math.abs(state.vx) < 0.05 && state.dash <= 0;
      state.idle = calm ? state.idle + dt : 0;
      updateBored(anyKey);
      hero.tick(dt, state);
    }, draw = function() {
      const rdt = Math.min((frameDtMs >= 0 ? frameDtMs : engine.getDeltaTime()) / 1e3, 0.1);
      hero.render(rdt, state);
      autoAdapt(rdt);
      gauge.value = state.charge;
      const message = state.charging ? T("charge") + " " + Math.round(state.charge * 100) + "%" : state.dash > 0 ? T("dash") : "";
      const movement = state.finished ? T("stFinish") : !state.alive ? T("stRespawn") : state.grounded ? T("stGround") : T("stAir");
      const x = actor.position.x;
      const metrics = movement + " \xB7 " + Math.abs(state.vx).toFixed(1) + " " + T("ms") + " \xB7 " + Math.floor(x) + " / " + finishX + " " + T("m");
      let gateAhead = false;
      for (let i = 0; i < breakables.length; i++) {
        const b = breakables[i];
        if (b.isGate && b.isEnabled() && b.position.x > x && b.position.x < x + 3) {
          gateAhead = true;
          break;
        }
      }
      let [tipKeys, tipText] = state.finished ? [[], T("tipFinished")] : (() => {
        for (let i = 0; i < tips.length; i++) {
          const t = tips[i];
          if (x < t[0]) return [t[1], t[2]];
        }
        return [[], T("tipDefault")];
      })();
      const instruction = (tipKeys.length ? tipKeys.join(" " + T("or") + " ") + " \u2014 " : "") + tipText;
      if (lesson.textContent !== instruction) lesson.textContent = instruction;
      if (motionAt !== (motionAt = performance.now() / 250 | 0) && motion.textContent !== metrics) motion.textContent = metrics;
      if (chargeStatus.textContent !== message) chargeStatus.textContent = message;
      updateArt(state);
      if (refreezeIn > 0 && --refreezeIn === 0) freezeStatics();
      if (api.onFrame && !api.prewarming) {
        frameInfo.x = x;
        frameInfo.speed = Math.abs(state.vx);
        frameInfo.charge = state.charge;
        frameInfo.charging = state.charging;
        frameInfo.dash = state.dash > 0;
        frameInfo.alive = state.alive;
        frameInfo.finished = !!state.finished;
        frameInfo.tipKeys = tipKeys;
        frameInfo.tipText = tipText;
        frameInfo.hint = hint.textContent;
        let nb = 0;
        for (const b of breakables) if (!b.isEnabled()) nb++;
        frameInfo.broken = nb;
        frameInfo.brokenTotal = breakables.length;
        api.onFrame(frameInfo);
      }
      const pan = Math.round((0.12 + 0.76 * Math.min(x, finishX) / finishX) * 5e3) / 5e3;
      if (pan !== lastPan) {
        panImg.style.transform = "translate3d(" + (-panOff * pan).toFixed(2) + "px," + panY.toFixed(2) + "px,0)";
        lastPan = pan;
      }
      const z = hero.zoom * hero.zoom * (3 - 2 * hero.zoom), gh = groundHeight(x);
      const baseZ = -Math.max(8.3, 9 * canvas.clientHeight / Math.max(canvas.clientWidth, 1));
      {
        const asp = canvas.clientWidth / Math.max(canvas.clientHeight, 1), fv = asp > window.MPExtent.MAX_ASPECT ? 2 * Math.atan(Math.tan(window.MPExtent.FOV / 2) * window.MPExtent.MAX_ASPECT / asp) : window.MPExtent.FOV;
        if (camera.fov !== fv) camera.fov = fv;
      }
      const lerp = (a, b) => a + (b - a) * z;
      const zb = hero.boredZoom * hero.boredZoom * (3 - 2 * hero.boredZoom), lerpB = (a, b) => a + (b - a) * zb;
      const pzo = state.pop ? state.pop.zo || 0 : 0;
      if (gfx.mblurOn) {
        const still = state.alive && Math.abs(state.vx) < 0.3 && state.dash <= 0 && !state.charging && state.grounded && hero.zoom < 0.02 && !state.pop;
        stillFrames = still ? stillFrames + 1 : 0;
        gfx.mbRest(stillFrames > 30);
      }
      camera.position.set(lerpB(lerp(x + 2.1, x + 1.2), x + 0.75), lerpB(lerp(gh + 2.45, gh + 1.6), gh + 1.15) + 0.9 * pzo, lerpB(lerp(baseZ, baseZ * 0.62), baseZ * 0.36) * (1 + 0.45 * pzo));
      if (gfx.mblur && gfx.mblurOn) {
        const fk = state.pop && state.pop.phase === "fly" ? Math.sin(Math.PI * (state.pop.u || 0)) : 0, want = gfx.mbStrength * (1 - 0.85 * fk);
        if (gfx.mblur.motionStrength !== want) gfx.mblur.motionStrength = want;
      }
      camTarget.set(lerpB(lerp(x + 2.1, x + 0.9), x + 0.1), lerpB(lerp(gh + 0.85, gh + 0.65), gh + 0.5), 0);
      camera.setTarget(camTarget);
      gfx.busy = state.dash > 0 || state.charging || state.landing > 0 || !!state.pop || state.hop && !state.grounded;
      gfx.updateSun(actor.position.x);
      gfx.tick(rdt);
      if (window.GameAudio && !api.prewarming) window.GameAudio.update({
        x,
        surface: soundSurfaceName(x),
        wood: window.courseWoodKind ? window.courseWoodKind(x) : 0,
        speed: Math.abs(state.vx),
        grounded: state.grounded && state.alive,
        alive: state.alive,
        paused: api.paused || !api.running,
        charging: state.charging,
        charge: state.charge,
        dash: state.dash > 0,
        dt: rdt,
        slope: slopeAt(x),
        finished: !!state.finished
      });
      scene.render();
    }, hwScale = function() {
      const P = effParams(), dpr = Math.min(window.devicePixelRatio || 1, P.dpr || 2);
      let hw = 1 / dpr * (P.fx ? 1 : 1.5) * autoScale * 100 / sharpness * (quality === "auto" && P.fx ? 100 / autoPct : 1);
      const cw = canvas.clientWidth || innerWidth, ch = canvas.clientHeight || innerHeight;
      hw = Math.max(hw, Math.sqrt(cw * ch / MAX_PX));
      return Math.round(hw * 1e4) / 1e4;
    }, setScale = function() {
      const hw = hwScale();
      if (hw !== lastHw) {
        lastHw = hw;
        engine.setHardwareScalingLevel(hw);
      }
    }, applyQuality = function() {
      const P = effParams(), lowVeg = !P.veg;
      unfreezeStatics();
      setScale();
      for (const m of scene.meshes) if (/^(path-decor|alpine-flowers|far-grass-|pine-sec-|alpine-lite-veg|alps-fore-veg)/.test(m.name)) m.setEnabled(!lowVeg);
      else if (/^(pine-low-|alpine-lite-vlo|alps-fore-vlo)/.test(m.name)) m.setEnabled(lowVeg);
      hero.setLowFx?.(!P.fx);
      gfx.apply(P);
      refreezeIn = 4;
    }, gpuName = function() {
      try {
        const gl = engine._gl, ext = gl.getExtension("WEBGL_debug_renderer_info");
        return String(ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || gl.getParameter(gl.RENDERER) || "?").slice(0, 120);
      } catch {
        return "?";
      }
    }, benchRead = function() {
      try {
        const b = JSON.parse(localStorage.getItem(BENCH_KEY));
        return b && b.v === 1 ? b : null;
      } catch {
        return null;
      }
    }, autoAdapt = function(rdt) {
      if (quality !== "auto" || presetName() === "low" || api.paused || api.lockScale || api.prewarming || api.benchmarking) return;
      adaptRing.push(rdt);
      if (adaptRing.length > 150) adaptRing.shift();
      const stand = state.alive && !state.finished && state.grounded && Math.abs(state.vx) < 0.4 && state.dash <= 0 && !state.charging;
      const checkpointMoment = adaptMoment && state.alive && state.grounded && state.dash <= 0 && !state.charging;
      if (!(stand || checkpointMoment) || adaptRing.length < 45 || performance.now() - adaptLast < 2e4) return;
      adaptMoment = false;
      const med = [...adaptRing].sort((a, b) => a - b)[adaptRing.length >> 1];
      if (adaptTry) {
        const t = adaptTry;
        adaptTry = null;
        if (med > t.med * 0.92) {
          autoScale = t.scale;
          setScale();
          adaptOff = true;
          api.adaptInfo = { reverted: true, before: +(t.med * 1e3).toFixed(1), after: +(med * 1e3).toFixed(1) };
          adaptReset();
          return;
        }
      }
      if (upTry) {
        const t = upTry;
        upTry = null;
        if (med > 1 / 50 && med > t.med * 1.08) {
          autoScale = t.scale;
          setScale();
          upOff = true;
          api.adaptInfo = { upReverted: true, before: +(t.med * 1e3).toFixed(1), after: +(med * 1e3).toFixed(1) };
          adaptReset();
          return;
        }
      }
      if (autoScale > 1 && !upOff && !gfx.degraded && med < 1 / 55) {
        upTry = { scale: autoScale, med };
        autoScale = 1;
        setScale();
        adaptReset();
        return;
      }
      if (adaptOff || med <= 1 / 50) return;
      if (autoScale < 1.5) {
        const want = Math.min(1.5, Math.max(autoScale + 0.25, Math.round(autoScale * Math.sqrt(med * 66) * 4) / 4));
        adaptTry = { scale: autoScale, med };
        autoScale = want;
        setScale();
        adaptReset();
      } else if (gfx.degrade()) adaptReset();
    }, collectStatics = function() {
      const users = /* @__PURE__ */ new Map();
      for (const m of scene.meshes) if (m.material) {
        if (!users.has(m.material)) users.set(m.material, []);
        users.get(m.material).push(m);
      }
      for (const m of scene.meshes) {
        if (!STATIC_RE.test(m.name) || m.isAnInstance || m.parent) continue;
        if (m.instances && m.instances.length) {
          const mat0 = m.material;
          if (mat0 && !staticMats.has(mat0) && users.get(mat0).every((u) => STATIC_RE.test(u.name))) staticMats.add(mat0);
          continue;
        }
        staticMeshes.push(m);
        const mat = m.material;
        if (mat && !staticMats.has(mat) && users.get(mat).every((u) => STATIC_RE.test(u.name))) staticMats.add(mat);
      }
    }, freezeStatics = function() {
      for (const mat of staticMats) if (!mat.isFrozen) mat.freeze();
    }, unfreezeStatics = function() {
      for (const mat of staticMats) if (mat.isFrozen) mat.unfreeze();
    }, held = function(action) {
      return Array.from(keys).some((code) => bindings[code] === action);
    }, handleKey = function(event) {
      const code = Object.hasOwn(bindings, event.code) ? event.code : event.key === "Shift" ? "Shift" : null;
      if (!code || event.metaKey || event.ctrlKey || event.altKey) return;
      event.preventDefault();
      const action = bindings[code];
      if (event.type === "keydown") {
        if (event.repeat || keys.has(code)) return;
        const first = !held(action);
        keys.add(code);
        if (first && action === "jump") actions.push("jump");
        if (first && action === "shift") actions.push("charge");
      } else {
        if (keys.delete(code) && action === "shift" && !held("shift")) actions.push("release");
      }
    }, clearInput = function() {
      keys.clear();
      actions.length = 0;
      state.charging = false;
      state.charge = 0;
    }, tick = function() {
      step({
        anyKey: keys.size > 0,
        up: held("up"),
        back: held("back"),
        down: held("down"),
        jumpHeld: held("jump"),
        shiftHeld: held("shift"),
        actions: actions.splice(0)
      });
    };
    const B = window.BABYLON;
    if (!B.__typedGeo) {
      B.__typedGeo = true;
      const GP = B.Geometry.prototype, setV = GP.setVerticesData, setI = GP.setIndices;
      const VC8 = !/[?&]vc8=0/.test(location.search);
      GP.setVerticesData = function(kind, data, updatable, ...rest) {
        if (Array.isArray(data)) data = new Float32Array(data);
        if (VC8 && kind === "color" && !updatable && (rest[0] == null || rest[0] === 4) && data && data.length >= 64) {
          const nv = this.getTotalVertices();
          if (nv && data.length === nv * 4) {
            let ok = true;
            for (let i = 0; i < data.length; i++) {
              const v = data[i];
              if (!(v >= 0 && v <= 1)) {
                ok = false;
                break;
              }
            }
            if (ok) {
              if (window.__vcKeep) (this.__vq || (this.__vq = {})).color = data;
              const q = new Uint8Array(data.length);
              for (let i = 0; i < data.length; i++) q[i] = Math.round(data[i] * 255);
              this.setVerticesBuffer(new B.VertexBuffer(this._engine, q, kind, { updatable: false, postponeInternalCreation: this._meshes.length === 0, stride: 4, size: 4, type: B.VertexBuffer.UNSIGNED_BYTE, normalized: true }));
              return;
            }
          }
        }
        if (VC8 && kind === "uv" && !updatable && (rest[0] == null || rest[0] === 2) && data && data.length >= 64) {
          const nv = this.getTotalVertices();
          if (nv && data.length === nv * 2) {
            let ok = true;
            for (let i = 0; i < data.length; i++) {
              const v = data[i];
              if (!(v >= 0 && v <= 1)) {
                ok = false;
                break;
              }
            }
            if (ok) {
              if (window.__vcKeep) (this.__vq || (this.__vq = {})).uv = data;
              const q = new Uint16Array(data.length);
              for (let i = 0; i < data.length; i++) q[i] = Math.round(data[i] * 65535);
              this.setVerticesBuffer(new B.VertexBuffer(this._engine, q, kind, { updatable: false, postponeInternalCreation: this._meshes.length === 0, stride: 2, size: 2, type: B.VertexBuffer.UNSIGNED_SHORT, normalized: true }));
              return;
            }
          }
        }
        return setV.call(this, kind, data, updatable, ...rest);
      };
      GP.setIndices = function(ix, ...rest) {
        this._totalIndices = void 0;
        if (Array.isArray(ix)) {
          let mx = 0;
          for (let i = 0; i < ix.length; i++) if (ix[i] > mx) mx = ix[i];
          ix = mx > 65535 ? new Uint32Array(ix) : new Uint16Array(ix);
        }
        return setI.call(this, ix, ...rest);
      };
    }
    const V = B.Vector3;
    const engine = new B.Engine(canvas, true, { alpha: true, stencil: true });
    const scene = new B.Scene(engine);
    const lesson = document.querySelector("#lesson");
    scene.clearColor = new B.Color4(0, 0, 0, 0);
    const camera = new B.FreeCamera("camera", new V(0, 2.9, -9), scene);
    const ambient = new B.HemisphericLight("sky-light", V.Up(), scene);
    ambient.intensity = 0.58;
    ambient.diffuse = new B.Color3(0.8, 0.9, 1);
    ambient.groundColor = new B.Color3(0.42, 0.52, 0.28);
    const sun = new B.DirectionalLight("late-morning-sun", new V(0.65, -1, -0.3), scene);
    sun.diffuse = new B.Color3(1, 0.9, 0.7);
    sun.specular = new B.Color3(0.3, 0.27, 0.2);
    sun.intensity = 0.72;
    const fill = new B.DirectionalLight("camera-fill", new V(0.25, -0.35, 0.9), scene);
    fill.diffuse = new B.Color3(0.78, 0.86, 1);
    fill.specular = B.Color3.Black();
    fill.intensity = 0.3;
    const HAZE = Number((/[?&]haze=([\d.]+)/.exec(location.search) || [])[1]) || 0.03;
    scene.fogMode = B.Scene.FOGMODE_EXP2;
    scene.fogColor = new B.Color3(0.76, 0.85, 0.91);
    scene.fogDensity = HAZE;
    engine.setHardwareScalingLevel(1 / Math.min(window.devicePixelRatio || 1, 2));
    const dt = 1 / 120;
    const SNAP = [1 / 60, 1 / 120, 1 / 30, 1 / 240], FRAME_MIN_MS = 12;
    const MPDiag = window.MPDiag = {
      n: 0,
      buf: new Float64Array(512),
      t0: performance.now(),
      trend: [],
      tt: 0,
      lastJs: 0,
      acc: { n: 0, s: 0, j: 0, m: 0 },
      dump() {
        const out = [], n = Math.min(this.n, 128);
        for (let k = 0; k < n; k++) {
          const i = (this.n - n + k) % 128 * 4;
          out.push({ t: +((this.buf[i] - this.t0) / 1e3).toFixed(2), dtMs: +this.buf[i + 1].toFixed(1), jsMs: +this.buf[i + 2].toFixed(1), paused: !!this.buf[i + 3] });
        }
        return out;
      },
      mem(full) {
        const MB = (b) => Math.round(b / 104857.6) / 10, r = { tex: 0, rt: 0, fb: 0, vb: 0, ib: 0, cpuGeo: 0, cpuPts: 0, canv: 0 }, top = full ? [] : null;
        const chan = (f) => f === 0 || f === 1 || f === 6 || f === 8 ? 1 : f === 2 || f === 7 || f === 9 ? 2 : 4, per = (ty) => ty === 1 ? 4 : ty === 2 ? 2 : 1;
        const texB = (t) => (t.format >= 13 && t.format <= 19 ? 4 : chan(t.format) * per(t.type)) * t.width * t.height * Math.max(1, t.depth || 1) * (t.isCube ? 6 : 1) * (t.generateMipMaps ? 4 / 3 : 1);
        try {
          for (const t of engine.getLoadedTexturesCache()) {
            const b = texB(t), rt = t.source === 5 || t.source === 6 || t.source >= 12;
            r[rt ? "rt" : "tex"] += b;
            if (top && b > 1048576) top.push([(t.url || t.label || "?").split("/").pop().slice(-40), t.width + "x" + t.height, MB(b)]);
          }
          for (const w of engine._renderTargetWrapperCache || []) {
            const s2 = Math.max(1, w.samples || 1), px2 = (w.width || 0) * (w.height || 0);
            if (w._depthStencilBuffer) r.rt += px2 * 4 * s2;
            if (s2 > 1 && w._MSAAFramebuffer) {
              for (const t of w._textures || [w.texture]) if (t) r.rt += chan(t.format) * per(t.type) * px2 * s2;
            }
          }
          const a = engine._gl && engine._gl.getContextAttributes ? engine._gl.getContextAttributes() : {}, px = canvas.width * canvas.height, s = a.antialias ? 4 : 1;
          r.fb = px * (4 + (a.depth || a.stencil ? 4 : 0)) * s + (s > 1 ? px * 4 : 0) + px * 4 * 2;
          const seen = /* @__PURE__ */ new Set();
          for (const m of scene.meshes) {
            const g = m.geometry;
            if (g && !seen.has(g)) {
              seen.add(g);
              for (const k in g._vertexBuffers) {
                const vb = g._vertexBuffers[k], db = vb && vb.getBuffer && vb.getBuffer(), bf = vb && vb._buffer;
                if (db && !seen.has(db)) {
                  seen.add(db);
                  r.vb += db.capacity || 0;
                }
                if (bf && bf._data && !seen.has(bf._data)) {
                  seen.add(bf._data);
                  r.cpuGeo += bf._data.byteLength || bf._data.length * 8 || 0;
                }
              }
              if (g._indexBuffer && !seen.has(g._indexBuffer)) {
                seen.add(g._indexBuffer);
                r.ib += g._indexBuffer.capacity || (g._totalIndices || (g._indices ? g._indices.length : 0)) * (g._indexBuffer.is32Bits ? 4 : 2);
              }
              if (g._indices) r.cpuGeo += g._indices.byteLength || g._indices.length * 8 || 0;
              if (g._positionsCache) r.cpuPts += g._positionsCache.length * 56;
            }
            const ti = m._thinInstanceDataStorage;
            if (ti && ti.matrixData && !seen.has(ti.matrixData)) {
              seen.add(ti.matrixData);
              r.vb += ti.matrixData.byteLength;
              r.cpuGeo += ti.matrixData.byteLength;
            }
          }
          for (const t of scene.textures) {
            const c = t._canvas;
            if (c && c.width) r.canv += c.width * c.height * 4;
          }
        } catch (e) {
          r.err = String(e).slice(0, 80);
        }
        const out = {
          gpuMB: MB(r.tex + r.rt + r.fb + r.vb + r.ib),
          cpuMB: MB(r.cpuGeo + r.cpuPts + r.canv),
          texMB: MB(r.tex),
          rtMB: MB(r.rt),
          canvasFbMB: MB(r.fb),
          vbMB: MB(r.vb),
          ibMB: MB(r.ib),
          cpuGeoMB: MB(r.cpuGeo),
          cpuPtsMB: MB(r.cpuPts),
          dynCanvasMB: MB(r.canv),
          fb: [canvas.width, canvas.height],
          err: r.err
        };
        if (top) out.bigTex = top.sort((p, q) => q[2] - p[2]).slice(0, 15);
        return out;
      }
    };
    const radius = 0.34;
    const finishX = 165;
    const EXT = window.MPExtent.level({ finishX, layers: window.MPExtent.L0_LAYERS });
    EXT.farLeft = Math.floor(EXT.layers.far.left / 4) * 4;
    EXT.farRight = Math.ceil(EXT.layers.far.right / 4) * 4;
    EXT.nearLeft = Math.floor(EXT.layers.near.left / 4) * 4;
    EXT.nearRight = Math.ceil(EXT.layers.near.right / 4) * 4;
    window.MPLevelExtent = EXT;
    const profile = [
      [EXT.farLeft, 0],
      [12, 0],
      [22, -5],
      [50, -5],
      [60, -3.5],
      [72, -3.5],
      [84, -8],
      [110, -8],
      [118, -6.8],
      [175, -6.8],
      [EXT.farRight, -6.8]
    ];
    api.finishX = finishX;
    const ROUND = 1.5;
    const PN = profile.length, PX = new Float64Array(PN), PY = new Float64Array(PN), PS = new Float64Array(PN);
    for (let i = 0; i < PN; i++) {
      PX[i] = profile[i][0];
      PY[i] = profile[i][1];
    }
    for (let i = 1; i < PN; i++) PS[i] = (PY[i] - PY[i - 1]) / (PX[i] - PX[i - 1]);
    const segSlope = (i) => PS[i];
    const centerY = (x) => {
      const s = slopeAt(x);
      return groundHeight(x) + radius * Math.sqrt(1 + s * s) + 5e-3 + (window.courseDeckLift ? window.courseDeckLift(x) : 0);
    };
    const terrainXs = [];
    for (let x = profile[0][0]; x < EXT.nearRight; x += 0.25) terrainXs.push(x);
    terrainXs.push(EXT.nearRight);
    applyColor(B.MeshBuilder.CreateRibbon("meadow", {
      pathArray: [window.courseEdgeZ, -1.1, -0.9, 1, 1.4, 2, [2, -0.15]].map((z) => terrainXs.map((x) => new V(x, groundHeight(x) + (Array.isArray(z) ? z[1] : 0), typeof z === "function" ? z(x) : Array.isArray(z) ? z[0] : z))),
      sideOrientation: B.Mesh.DOUBLESIDE
    }, scene), [0.57, 0.74, 0.32]);
    strip("turf", -1.6, 0, -1.6, 0.34, [0.32, 0.49, 0.23]);
    strip("earth", -1.6, 0.34, -1.6, 4.7, [0.51, 0.35, 0.23]);
    window.createAlps(scene, groundHeight);
    const actor = applyColor(B.MeshBuilder.CreateSphere("actor", { diameter: 2 * radius, segments: 80 }, scene), [0.06, 0.3, 0.98]);
    const shell = actor.clone("actor-skin");
    shell.position.set(0, 0, 0);
    shell.parent = actor;
    actor.visibility = 0;
    actor.ellipsoid = new V(radius, radius, radius);
    const hero = window.createHero({ B, scene, actor, shell, groundHeight, radius });
    const BORED1_AT = 7;
    const BORED2_AFTER = 9;
    const bored = { b1: BORED1_AT, b2: BORED2_AFTER, stage: 0, wakes: 0, lastWakeFromBored: false };
    api.bored = bored;
    api.setBoredTimes = (b1 = BORED1_AT, b2 = BORED2_AFTER) => {
      bored.b1 = b1;
      bored.b2 = b2;
    };
    hero.onBlink = () => {
      api.onBlink?.();
      window.GameAudio?.blink?.();
    };
    hero.onEyes = (seg) => window.GameAudio?.eyes?.(seg);
    hero.onChargeFull = () => window.GameAudio?.chargeFull?.();
    const flag = (name, x, color, w, h) => {
      const m = applyColor(B.MeshBuilder.CreateBox(name, { width: w, height: h, depth: 1.4 }, scene), color);
      m.position.set(x, groundHeight(x) + h / 2, 0);
      return m;
    };
    const checkpoints = [52, 113].map((x, i) => flag("checkpoint-" + i, x, [0.25, 0.82, 0.85], 0.14, 1.1));
    const finish = flag("finish", finishX, [0.7, 0.54, 0.3], 0.16, 1.6);
    api.checkpointXs = checkpoints.map((c) => c.position.x);
    const crateSpecs = [[5, 0], [38, 0], [46, 1], [100, 0], [104, 1], [108, 0], [118, 0], [138, 1]];
    let crateKindN = 0;
    const breakables = crateSpecs.map(([x, gate], i) => {
      const height = gate ? 1.05 : 0.38;
      const block = applyColor(B.MeshBuilder.CreateBox("crate-" + i, {
        height,
        width: gate ? 0.55 : 0.38,
        depth: gate ? 1.55 : 0.38
      }, scene), gate ? [0.36, 0.25, 0.16] : [0.5, 0.35, 0.22]);
      block.position.set(x, groundHeight(x) + height / 2, 0);
      block.isGate = !!gate;
      block.crateKind = gate ? -1 : crateKindN++ % 3;
      return block;
    });
    const THISTLE_BUSH = new URLSearchParams(location.search).get("bush") !== "0";
    const spikes = [];
    spikeRow(10, 3);
    spikeRow(28.5, 3);
    spikeRow(33.1, 3);
    spikeRow(64, 6, 0.4);
    spikeRow(90.5, 3);
    spikeRow(95.1, 3);
    spikeRow(126, 6, 0.4);
    spikeRow(134, 3);
    spikeRow(145, 3);
    spikeRow(155, 3);
    const thistleRows = [];
    for (const sp of spikes) {
      const x = sp.position.x, r = thistleRows[thistleRows.length - 1];
      if (r && x - r.xl < 0.45) {
        r.xl = x;
        r.x1 = x + 0.25;
        r.g1 = Math.max(r.g1, groundHeight(x));
      } else thistleRows.push({ x0: x - 0.12, xl: x, x1: x + 0.25, g0: groundHeight(x), g1: groundHeight(x) });
    }
    api.thistleRows = thistleRows;
    const markXs = [24, 25, 26, 86, 87, 88];
    {
      const pos = [], nor = [], col = [], idx = [], uvs = [], pr = [];
      B.VertexData.ComputeNormals([0, 0, 0, 1, 0, 0, 0, 1, 0], [0, 1, 2], pr);
      const CONV = pr[2] > 0 ? 1 : -1;
      const hr = (a, b) => {
        const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
        return q - Math.floor(q);
      };
      for (const x of markXs) for (let k = 0; k < 4; k++) {
        const cx = x + 0.5 + (k - 1.5) * 0.15 + (hr(x, k) - 0.5) * 0.012, hz = 0.58 - 0.03 * hr(x, k + 7), hx = 0.034 + 6e-3 * hr(x, k + 3), hy = 0.03, rr = 0.016, ang = Math.atan((groundHeight(cx + 0.1) - groundHeight(cx - 0.1)) / 0.2);
        const cy = groundHeight(cx) + 0.015 - hy, ca = Math.cos(ang), sa = Math.sin(ang), half = [hx, hy, hz], tone = 0.93 + 0.14 * hr(x * 3, k + 1), ph = hr(x, k + 11) - 0.5;
        const rgb = [1 * tone, 0.9 * tone, 0.76 * tone + 0.03 * ph];
        for (let f = 0; f < 3; f++) for (const sg of [-1, 1]) {
          const a1 = (f + 1) % 3, a2 = (f + 2) % 3, base = pos.length / 3, M = 6;
          for (let i = 0; i <= M; i++) for (let j = 0; j <= M; j++) {
            const P = [];
            P[f] = sg * half[f];
            P[a1] = (i / M * 2 - 1) * half[a1];
            P[a2] = (j / M * 2 - 1) * half[a2];
            const K = P.map((v, q) => Math.max(-(half[q] - rr), Math.min(half[q] - rr, v))), d = P.map((v, q) => v - K[q]), l = Math.hypot(...d) || 1e-6, n = d.map((v) => v / l), p = K.map((v, q) => v + n[q] * rr);
            pos.push(cx + p[0] * ca - p[1] * sa, cy + hy + p[0] * sa + p[1] * ca, p[2]);
            nor.push(n[0] * ca - n[1] * sa, n[0] * sa + n[1] * ca, n[2]);
            const sh = 0.9 + 0.1 * (0.5 + 0.5 * n[1]), grain = 1 + 0.05 * Math.sin(p[2] * 60 + k * 3 + x);
            const rim = 1 + 0.9 * Math.max(0, 1 - Math.abs(n[1] - 0.55) / 0.45) * (n[1] < 0.95 ? 1 : 0);
            col.push(rgb[0] * sh * grain * rim, rgb[1] * sh * grain * rim, rgb[2] * sh * grain * rim, 1);
            uvs.push(p[2] * 0.85 + hr(x, k + 19) * 3, (f === 2 ? p[1] : f === 0 ? p[1] : p[0]) * 3.2 + hr(x, k + 23));
          }
          const L = M + 1;
          for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) {
            const A = base + i * L + j, Bq = A + 1, C = A + L, D = C + 1, u = [0, 1, 2].map((q) => pos[Bq * 3 + q] - pos[A * 3 + q]), v = [0, 1, 2].map((q) => pos[C * 3 + q] - pos[A * 3 + q]);
            const dot = (u[1] * v[2] - u[2] * v[1]) * nor[A * 3] + (u[2] * v[0] - u[0] * v[2]) * nor[A * 3 + 1] + (u[0] * v[1] - u[1] * v[0]) * nor[A * 3 + 2];
            if (dot * CONV >= 0) idx.push(A, Bq, C, Bq, D, C);
            else idx.push(A, C, Bq, Bq, C, D);
          }
        }
      }
      const m = new B.Mesh("brake-stripe", scene), vd = new B.VertexData();
      vd.positions = pos;
      vd.normals = nor;
      vd.colors = col;
      vd.uvs = uvs;
      vd.indices = idx;
      vd.applyToMesh(m);
      const sm = new B.StandardMaterial("brake-stripe", scene);
      sm.diffuseColor = new B.Color3(1, 1, 1);
      sm.specularColor = new B.Color3(0.03, 0.03, 0.03);
      {
        const tx = new B.DynamicTexture("brake-stripe-wood", { width: 512, height: 128 }, scene, true), c = tx.getContext(), W = 512, H = 128;
        let q = 5150917;
        const R = () => (q = q * 16807 % 2147483647) / 2147483647;
        c.fillStyle = "#efe4d0";
        c.fillRect(0, 0, W, H);
        for (let i = 0; i < 6; i++) {
          const y = R() * H, hh = 6 + R() * 18;
          c.fillStyle = `rgba(${R() < 0.5 ? "120,90,60,0.08" : "255,250,238,0.12"})`;
          for (const dy of [-H, 0, H]) c.fillRect(0, y + dy, W, hh);
        }
        for (let i = 0; i < 150; i++) {
          const y0 = R() * H, A = 0.5 + R() * 2.2, k = 1 + (R() * 4 | 0), ph = R() * 6.28;
          c.strokeStyle = `rgba(${96 + R() * 40 | 0},${66 + R() * 26 | 0},${36 + R() * 18 | 0},${0.1 + R() * 0.28})`;
          c.lineWidth = 0.4 + R() * 1.3;
          for (const dy of [-H, 0, H]) {
            c.beginPath();
            for (let x = 0; x <= W; x += 8) {
              const y = y0 + dy + A * Math.sin(6.283 * k * x / W + ph);
              x ? c.lineTo(x, y) : c.moveTo(x, y);
            }
            c.stroke();
          }
        }
        for (let i = 0; i < 3; i++) {
          const x = 40 + R() * (W - 80), y = 20 + R() * (H - 40), kr = 4 + R() * 4;
          c.fillStyle = "rgba(92,58,30,0.7)";
          c.beginPath();
          c.ellipse(x, y, kr, kr * 0.65, 0, 0, 6.283);
          c.fill();
          for (let r = 1; r <= 3; r++) {
            c.strokeStyle = `rgba(110,72,38,${0.3 - r * 0.07})`;
            c.lineWidth = 1;
            c.beginPath();
            c.ellipse(x, y, kr + r * 3.5, kr * 0.65 + r * 2, 0, 0, 6.283);
            c.stroke();
          }
        }
        for (let i = 0; i < 12; i++) {
          const x = R() * W, y = R() * H, L = 20 + R() * 70;
          c.strokeStyle = `rgba(60,40,22,${0.3 + R() * 0.3})`;
          c.lineWidth = 0.7 + R() * 0.6;
          c.beginPath();
          c.moveTo(x, y);
          c.quadraticCurveTo(x + L / 2, y + (R() - 0.5) * 3, x + L, y + (R() - 0.5) * 2);
          c.stroke();
        }
        for (let i = 0; i < 40; i++) {
          const x = R() * W, y = R() * H, r = 3 + R() * 9;
          const g = c.createRadialGradient(x, y, 0, x, y, r);
          g.addColorStop(0, "rgba(90,70,50,0.12)");
          g.addColorStop(1, "rgba(90,70,50,0)");
          c.fillStyle = g;
          c.fillRect(x - r, y - r, 2 * r, 2 * r);
        }
        tx.update();
        tx.wrapU = tx.wrapV = B.Texture.WRAP_ADDRESSMODE;
        tx.anisotropicFilteringLevel = 8;
        tx.dispose();
        const pt = new B.Texture("tex/Planks012_1K-JPG_Color.jpg", scene, false, false, B.Texture.TRILINEAR_SAMPLINGMODE);
        pt.wrapU = pt.wrapV = B.Texture.WRAP_ADDRESSMODE;
        pt.anisotropicFilteringLevel = 8;
        sm.diffuseTexture = pt;
      }
      if (window.MPSurface) window.MPSurface.attach(B, sm, { id: 0.8, scale: [1.6, 1.2, 3, 2], bump: [0.9, 0.8, 1, 1], color: [0.25, 0.2, 0.3, 0.3] });
      m.material = sm;
      m.useVertexColors = true;
      m.isPickable = false;
      m.checkCollisions = false;
      m.metadata = { decoration: true, noshadow: true };
    }
    for (const x of [8.4, 60, 122]) mark(x, [0.78, 0.62, 0.4], 0.55);
    const placeholders = [];
    for (const x of [18, 41, 83, 106, 124]) placeholder("cow (\u0434\u0435\u043A\u043E\u0440, \u0444\u0438\u043E\u043B\u0435\u0442\u043E\u0432\u0430\u044F \u043A\u043E\u0440\u043E\u0432\u0430)", x, 1.5, 0.9, 0.55, 0.4, [0.5, 0.5, 0.45]);
    {
      const tr = placeholder("cow-trampoline (\u041A\u041E\u0420\u041E\u0412\u0418\u0419 \u0422\u0420\u0410\u041C\u041F\u041B\u0418\u041D: \u0448\u0430\u0440 \u043F\u043E\u0434\u043F\u0440\u044B\u0433\u0438\u0432\u0430\u0435\u0442 \u043D\u0430 \u043A\u043E\u0440\u043E\u0432\u0435; \u043C\u0435\u0445\u0430\u043D\u0438\u043A\u0443 \u0434\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0432 \u0441\u043B\u0435\u0434. \u043F\u0430\u043A\u0435\u0442\u0435)", 76.5, 1.1, 1.3, 0.7, 0.8, [0.46, 0.52, 0.27], true);
      tr.setEnabled(false);
    }
    for (const [x, t] of [
      [3, "sign: \u043A\u043B\u0430\u0432\u0438\u0448\u0438 D / \u2192"],
      [28, "sign: Achtung! B\xFCrokratie voraus"],
      [59, "sign: \u0437\u0430\u0440\u044F\u0434\u0438\u0441\u044C \u0438 \u043F\u0440\u044B\u0433\u0430\u0439"],
      [90, "sign: Bremsen!"],
      [122, "sign: Zweiter Anlauf"],
      [150, "sign: Gleich geschafft"]
    ])
      placeholder(t, x, 1, 0.12, 1.2, 0.5, [0.46, 0.32, 0.2]);
    for (const [x, t] of [[154, "village: \u0434\u043E\u043C 1"], [158.5, "village: \u0434\u043E\u043C 2"], [163, "village: \u0434\u043E\u043C 3"]])
      placeholder(t, x, 3.4, 2, 1.6, 1.2, [0.82, 0.74, 0.6]);
    const surfaceName = (x) => window.courseSurface ? window.courseSurface(x) : "grass";
    const soundSurfaceName = (x) => window.courseSoundSurface ? window.courseSoundSurface(x) : surfaceName(x);
    const updateArt = window.decorateCourse({ B, scene, groundHeight, shell, actor, breakables, checkpoints, finish, span: finishX + 20 });
    {
      const RimPlugin = class extends B.MaterialPluginBase {
        constructor(mat) {
          super(mat, "ToonRim", 210, { TOON_RIM: false });
          this._enable(true);
        }
        prepareDefines(defines) {
          defines.TOON_RIM = true;
        }
        getClassName() {
          return "RimPlugin";
        }
        getCustomCode(shader) {
          return shader === "fragment" ? { CUSTOM_FRAGMENT_BEFORE_FOG: `
            float trN = clamp(dot(normalize(normalW), normalize(viewDirectionW)), 0.0, 1.0);
            float trRim = pow(1.0 - trN, 2.6);
            float trUp = clamp(normalize(normalW).y * 0.5 + 0.6, 0.0, 1.0);
            color.rgb += trRim * trUp * vec3(0.30, 0.38, 0.46) * 0.55;
            color.rgb = mix(color.rgb, color.rgb * vec3(1.06, 1.0, 0.94), 0.5);` } : null;
        }
      };
      for (const m of scene.materials) if (/^(alps-vc|kit-|crate-|spike-|checkpoint-|finish|path-decor-lit|alps-mail)/.test(m.name) && !m.disableLighting) new RimPlugin(m);
    }
    const gfx = (() => {
      const g = { low: false, shadows: null, pipe: null, glow: null, ssao: null, mapRenders: 0, mapX: NaN, degradeStep: 0, degraded: false };
      const SUN = updateArt.SUN;
      const casters = [...breakables, ...spikes, ...checkpoints, finish, ...placeholders];
      for (const m of scene.meshes) if (/^(path-decor|pine-|purple-cow|cow-|chalet)/.test(m.name)) casters.push(m);
      const receivers = ["meadow", "pasture", "slope", "bank", "painted-track", "path-verge-front", "path-verge-back"];
      const sg = new B.ShadowGenerator(1024, sun);
      for (const m of casters) {
        m.receiveShadows = false;
        sg.addShadowCaster(m);
      }
      for (const m of casters) m.computeWorldMatrix(true);
      const sx = new Map(casters.map((m) => [m, m.getBoundingInfo().boundingBox.centerWorld.x]));
      let sm = null, rl = null;
      const bindMap = () => {
        sm = sg.getShadowMap();
        rl = sm.renderList;
        sm.refreshRate = B.RenderTargetTexture.REFRESHRATE_RENDER_ONCE;
        sm.onAfterRenderObservable.add(() => {
          g.mapRenders++;
        });
      };
      for (const n of receivers) {
        const m = scene.getMeshByName(n);
        if (m) m.receiveShadows = true;
      }
      shell.receiveShadows = false;
      sg.usePercentageCloserFiltering = true;
      sg.filteringQuality = B.ShadowGenerator.QUALITY_HIGH;
      sg.bias = 15e-4;
      sg.normalBias = 0.012;
      sg.setDarkness(0.48);
      sg.transparencyShadow = false;
      sg.frustumEdgeFalloff = 0.3;
      const DARK = 0.48;
      const SUN_DIR = new V(SUN.dx, -1, SUN.dz).normalize();
      sun.direction.copyFrom(SUN_DIR);
      const R = V.Cross(V.Up(), SUN_DIR).normalize(), U = V.Cross(SUN_DIR, R).normalize();
      g.setSunDir = (dx, dz) => {
        setReach(dx, dz);
        SUN_DIR.set(dx, -1, dz).normalize();
        sun.direction.copyFrom(SUN_DIR);
        V.CrossToRef(V.Up(), SUN_DIR, R);
        R.normalize();
        V.CrossToRef(SUN_DIR, R, U);
        U.normalize();
        g.mapX = NaN;
      };
      const HALF = 16, STEP = 3, AHEAD = 2;
      let reachL = 0, reachR = 0, back = 22;
      const setReach = (dx, dz) => {
        const r = 12 * Math.hypot(dx, dz);
        reachL = dx > 0 ? 12 * dx : 0;
        reachR = dx < 0 ? -12 * dx : 0;
        back = 22 + r;
        sun.shadowMaxZ = 18 + 2 * back;
      };
      let TEX = 2 * HALF / 1024;
      sun.autoUpdateExtends = false;
      sun.autoCalcShadowZBounds = false;
      sun.shadowOrthoScale = 0;
      sun.orthoLeft = -HALF;
      sun.orthoRight = HALF;
      sun.orthoBottom = -HALF;
      sun.orthoTop = HALF;
      sun.shadowMinZ = 4;
      sun.shadowMaxZ = 40;
      setReach(SUN.dx, SUN.dz);
      bindMap();
      g.shadows = sg;
      g.shadowLevel = 2;
      g.setShadowLevel = (lvl) => {
        g.shadowLevel = lvl;
        if (lvl <= 0) return;
        const size = lvl >= 3 ? 2048 : 1024;
        if (sg.mapSize !== size) {
          sg.mapSize = size;
          bindMap();
          TEX = 2 * HALF / size;
        }
        const fq = lvl === 1 ? B.ShadowGenerator.QUALITY_MEDIUM : B.ShadowGenerator.QUALITY_HIGH;
        if (sg.filteringQuality !== fq) sg.filteringQuality = fq;
        g.mapX = NaN;
      };
      g.casterCount = () => rl.length;
      g.refreshShadows = () => {
        g.mapX = NaN;
      };
      g.updateSun = (hx) => {
        if (!sun.shadowEnabled) return;
        const want = hx + AHEAD;
        const dX = Math.abs(want - g.mapX);
        if (dX < STEP) return;
        if (g.busy && dX < STEP + 2.5 && dX === dX) return;
        g.mapX = Math.round(want / STEP) * STEP;
        const c = new V(g.mapX, groundHeight(g.mapX), 2);
        const a = Math.round(V.Dot(c, R) / TEX) * TEX, b = Math.round(V.Dot(c, U) / TEX) * TEX;
        sun.position.copyFrom(R.scale(a).addInPlace(U.scale(b)).addInPlace(SUN_DIR.scale(V.Dot(c, SUN_DIR) - back)));
        rl.length = 0;
        for (const m of casters) {
          const dd = sx.get(m) - g.mapX;
          if (dd > -21 - reachL && dd < 21 + reachR && m.isEnabled()) rl.push(m);
        }
        sm.resetRefreshCounter();
      };
      const pipe = new B.DefaultRenderingPipeline("fx", false, scene, [camera]);
      pipe.samples = 4;
      pipe.fxaaEnabled = false;
      pipe.bloomEnabled = false;
      pipe.imageProcessingEnabled = true;
      const ip = pipe.imageProcessing;
      ip.contrast = 1.1;
      ip.exposure = 1;
      {
        const cc = new B.ColorCurves();
        cc.globalSaturation = -12;
        cc.globalExposure = 4;
        cc.highlightsHue = 42;
        cc.highlightsDensity = 22;
        cc.highlightsSaturation = 18;
        cc.highlightsExposure = 6;
        cc.midtonesHue = 70;
        cc.midtonesDensity = 10;
        cc.midtonesSaturation = 6;
        cc.shadowsHue = 225;
        cc.shadowsDensity = 28;
        cc.shadowsSaturation = 22;
        cc.shadowsExposure = 14;
        ip.colorCurves = cc;
        ip.colorCurvesEnabled = true;
      }
      ip.vignetteEnabled = true;
      ip.vignetteWeight = 1.4;
      ip.vignetteStretch = 0.2;
      ip.vignetteColor = new B.Color4(0.04, 0.09, 0.07, 0);
      ip.vignetteBlendMode = B.ImageProcessingConfiguration.VIGNETTEMODE_MULTIPLY;
      g.pipe = pipe;
      const glow = new B.GlowLayer("hero-glow", scene, { mainTextureFixedSize: 256, blurKernelSize: 24 });
      glow.intensity = 0.55;
      glow.addIncludedOnlyMesh(shell);
      g.glow = glow;
      let mblur = null;
      const glr = (scene.getEngine().getGlInfo?.() || {}).renderer || "", softGL = /swiftshader|llvmpipe|software/i.test(glr);
      const mbMode = softGL ? "off" : window.MB_MODE || "object";
      let mbOk = mbMode !== "off";
      if (mbOk) {
        const SS = B.Effect.ShadersStore, KEY = "motionBlurPixelShader", BAD = "gl_FragColor.a=1.0;";
        if (SS[KEY] && SS[KEY].includes(BAD)) SS[KEY] = SS[KEY].replace(BAD, "");
        if (!SS[KEY] || SS[KEY].includes(BAD)) {
          console.warn("motion blur off: shader not patched");
          mbOk = false;
        }
      }
      const mbMake = () => {
        if (mblur || !mbOk) return mblur;
        try {
          const gbr = scene.enableGeometryBufferRenderer(0.5);
          if (!gbr) throw new Error("geometry buffer unsupported");
          gbr.enableNormal = false;
          gbr.enableDepth = false;
          mblur = new B.MotionBlurPostProcess("motion-blur", scene, 1, camera, void 0, void 0, void 0, void 0, void 0, true);
          mblur.isObjectBased = mbMode === "object";
          mblur.samples = 4;
          mblur.motionBlurSamples = 16;
        } catch (e) {
          console.warn("motion blur off:", e);
          mbOk = false;
          mbDrop();
        }
        g.mblur = mblur;
        return mblur;
      };
      const mbDrop = () => {
        if (mblur) {
          try {
            camera.detachPostProcess(mblur);
            mblur.dispose(camera);
          } catch {
          }
          mblur = null;
        }
        try {
          if (scene.geometryBufferRenderer) scene.disableGeometryBufferRenderer();
        } catch {
        }
        g.mblur = null;
        g.mblurOn = false;
        g.mbIsRest = false;
      };
      g.mblur = null;
      g.mbAvailable = () => mbOk;
      g.mbStrength = 0.2;
      const mbWanted = () => !g.low && !g.degraded && !!(g.P && g.P.mblur) && g.mbStrength > 1e-3;
      g.setMotionBlur = (on) => {
        on = !!on && g.mbStrength > 1e-3 && mbOk;
        if (!on) {
          if (mblur || scene.geometryBufferRenderer) mbDrop();
          return;
        }
        if (!mbMake()) return;
        g.mblurOn = true;
        g.mbIsRest = false;
        mblur.motionStrength = g.mbStrength;
        const gbr = scene.geometryBufferRenderer;
        if (gbr) gbr.renderList = g.mbList || null;
      };
      g.setMotionStrength = (pct) => {
        g.mbStrength = Math.max(0, Math.min(1, (+pct || 0) / 100)) * 0.5;
        g.setMotionBlur(mbWanted());
      };
      g.mblurOn = false;
      g.mbRest = (rest) => {
        if (!g.mblurOn || g.mbIsRest === rest) return;
        g.mbIsRest = rest;
        const gbr = scene.geometryBufferRenderer;
        if (gbr) gbr.renderList = rest ? [] : null;
      };
      const maxAA = Math.max(1, scene.getEngine().getCaps().maxMSAASamples || 4);
      g.P = null;
      g.apply = (P) => {
        const low = !P.fx;
        g.low = low;
        g.P = P;
        g.degradeStep = 0;
        g.degraded = false;
        fadeTo = null;
        sg.setDarkness(DARK);
        g.setShadowLevel(P.shadows);
        sun.shadowEnabled = P.shadows > 0;
        glow.isEnabled = !low;
        pipe.samples = Math.min(maxAA, Math.max(1, P.aa | 0));
        hero.magic = !low;
        g.setMotionBlur?.(mbWanted());
        fill.setEnabled(!low);
        ambient.intensity = low ? 0.74 : 0.58;
        for (const ps of scene.particleSystems) {
          if (low) ps.stop();
          else ps.start();
        }
        scene.postProcessRenderPipelineManager[low ? "detachCamerasFromRenderPipeline" : "attachCamerasToRenderPipeline"]("fx", camera);
        scene.fogMode = B.Scene.FOGMODE_EXP2;
        g.refreshShadows();
      };
      let fadeTo = null, fadeK = 0;
      g.degrade = () => {
        if (g.low || g.degradeStep >= 2 || !sun.shadowEnabled && g.degradeStep >= 1) return false;
        g.degradeStep++;
        g.degraded = true;
        if (g.degradeStep === 1) {
          pipe.samples = 1;
          glow.isEnabled = false;
          g.setMotionBlur?.(false);
        } else {
          fadeTo = 1;
          fadeK = 0;
        }
        return true;
      };
      g.tick = (dt2) => {
        if (fadeTo === null) return;
        fadeK = Math.min(1, fadeK + dt2 / 0.6);
        sg.setDarkness(DARK + (1 - DARK) * fadeK);
        if (fadeK >= 1) {
          g.onShadowOff?.();
          sun.shadowEnabled = false;
          fadeTo = null;
        }
      };
      return g;
    })();
    const landscape = document.querySelector(".panorama"), panImg = landscape.querySelector(".pan-img");
    let lastPan = -1, panW = 0, panOff = 0, panY = 0;
    panLayout();
    const frameInfo = { finishX };
    const display = (message) => {
      hint.textContent = message;
    };
    const JUMP_BUFFER = 0.45;
    const COYOTE = 0.3;
    const DJ_VY = 3.7;
    const DJ_GAP = 0.1;
    const DJ_QUEUE = 0.18;
    const MIN_HOLD = 0.14;
    const DASH_RAMP = 0.2;
    const SLOPE_FRICTION_MAX = 1.8;
    const smooth01 = (t) => {
      t = Math.max(0, Math.min(1, t));
      return t * t * (3 - 2 * t);
    };
    const sfx = window.GameAudio;
    const G_ACC = 10, ROLL_INERTIA = 0.7;
    const V_REST = 0.5, TANGENT_KEEP = 0.92;
    const RESTITUTION = { wood: 0.6, gravel: 0.5, grass: 0.45 };
    const ROLL_RES = { wood: 1, gravel: 1.5, grass: 1.8 };
    const THRUST = 6, AIR_THRUST = 3, BRAKE = 9;
    const WALL_E = 0.45, WALL_REST = 0.4, GATE_V = 6, GATE_DIST = 1, GATE_KEEP = 0.75;
    const GATE_HX = 0.275;
    const state = { vx: 0, vy: 0, grounded: true, alive: true, countdown: 0, snapshot: null, idle: 0, charge: 0, dash: 0, landing: 0, jumpBuf: 0, djUsed: false, djQueue: 0, landedAt: -1, jumpedAt: -1, slopeBrake: false, windA: 0, tick: 0, coyote: 0, minHold: 0, dashRamp: 0, dashV0: 0, dashTarget: 0, dashDist: 0, hop: false, hopCool: 0, detachTicks: 0, chargeQueued: false, slopeHist: [], crossed: false, finishing: false, prevSlope: 0, runTicks: 0 };
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const WIND_MAX = 0.4, WIND_SAFE = 8, WIND_CORRIDORS = [[14, 27], [40, 62], [66, 89], [96, 124], [140, 165]];
    const windHazards = () => {
      const o = [];
      for (const s of spikes) if (s.isEnabled()) o.push(s.position.x);
      for (const b of breakables) if (b.isEnabled()) o.push(b.position.x);
      o.push(finishX);
      return o;
    };
    const POP_SWELL = 0.15, POP_INFLATE = 0.42, POP_HOLD = 0.12;
    const popFlyTime = (d) => clamp(0.62 + 0.024 * d, 0.7, 1.6);
    const tips = [
      [8, ["D", "\u2192"], T("tip1")],
      [14, ["Leertaste"], T("tip2")],
      [22, [], T("tip3")],
      [27, ["S", "\u2193"], T("tip4")],
      [41, ["Leertaste"], T("tip5")],
      [47, ["Shift"], T("tip6")],
      [54, [], T("tip7")],
      [63, ["Shift"], T("tip8")],
      [70, ["Leertaste"], T("tip9")],
      [86, [], T("tip10")],
      [96, ["S", "\u2193"], T("tip11")],
      [105, ["Shift"], T("tip12")],
      [114, [], T("tip13")],
      [127, ["Shift", "Leertaste"], T("tip14")],
      [136, ["Leertaste"], T("tip15")],
      [140, ["Shift"], T("tip16")],
      [147, ["Leertaste"], T("tip17")],
      [157, ["Leertaste"], T("tip18")]
    ];
    let frameDtMs = -1, motionAt = -1, stillFrames = 0;
    const camTarget = new V(0, 0, 0);
    api.gfx = gfx;
    api.slopeAt = slopeAt;
    api.curveAt = curveAt;
    api.shadowInfo = () => updateArt.shadowInfo;
    api.groundHeight = groundHeight;
    api.sunAt = (x) => updateArt.sunAt(x);
    api.surfaceAt = surfaceName;
    api.drawCalls = () => engine._drawCalls?.current ?? 0;
    const PRESETS = {
      low: { shadows: 0, aa: 0, fx: 0, veg: 0, mblur: false, dpr: 2 },
      medium: { shadows: 1, aa: 2, fx: 1, veg: 1, mblur: false, dpr: 2 },
      high: { shadows: 2, aa: 4, fx: 1, veg: 1, mblur: true, dpr: 2 },
      ultra: { shadows: 3, aa: 8, fx: 1, veg: 1, mblur: true, dpr: 3 }
    };
    const SHARP = [50, 75, 100, 150, 200];
    const DEV = window.MPDevice || {};
    const MAX_PX = DEV.phone ? 22e5 : 4096 * 4096;
    const cleanParams = (c) => {
      c = c || {};
      const h = PRESETS.high;
      return {
        shadows: Math.max(0, Math.min(3, +(c.shadows ?? h.shadows) | 0)),
        aa: [0, 2, 4, 8].includes(+c.aa) ? +c.aa : h.aa,
        fx: +c.fx === 0 ? 0 : 1,
        veg: +c.veg === 0 ? 0 : 1,
        mblur: !!(c.mblur ?? h.mblur),
        dpr: +c.dpr === 3 ? 3 : 2
      };
    };
    let quality = "auto", autoScale = 1, refreezeIn = 0, sharpness = 100, custom = cleanParams(PRESETS.high), autoBase = DEV.phone ? "low" : DEV.touch || DEV.weakHw ? "medium" : "high", lastHw = 0;
    const AUTO_PCT_OK = 90, AUTO_PCT_WEAK = 75;
    let autoPct = DEV.phone || DEV.weakHw || DEV.touch ? AUTO_PCT_WEAK : AUTO_PCT_OK;
    const STEP_DOWN = { ultra: "high", high: "medium", medium: "low", low: "low" };
    let adaptMoment = false, adaptLast = -1e9, adaptTry = null, adaptOff = false, upTry = null, upOff = false;
    const adaptRing = [];
    const adaptReset = () => {
      adaptRing.length = 0;
      adaptLast = performance.now();
    };
    const presetName = () => quality === "auto" ? STEP_DOWN[autoBase] || "medium" : quality;
    const effParams = () => quality === "custom" ? custom : PRESETS[presetName()] || PRESETS.high;
    let gfxKey = "";
    const keyOf = (q, c, sh) => JSON.stringify([q, q === "custom" ? c : 0, sh]);
    api.setGraphics = (o = {}, force = false) => {
      const q = Object.hasOwn(PRESETS, o.quality) || o.quality === "custom" ? o.quality : "auto";
      const c = cleanParams(o.custom || custom), sh = SHARP.includes(+o.sharpness) ? +o.sharpness : sharpness;
      const key = keyOf(q, c, sh);
      if (key === gfxKey && !force) return false;
      const prevP = JSON.stringify(effParams()), prevQ = quality;
      quality = q;
      custom = c;
      sharpness = sh;
      gfxKey = key;
      if (!force && prevQ === q && JSON.stringify(effParams()) === prevP) {
        setScale();
        return true;
      }
      autoScale = 1;
      adaptTry = null;
      adaptOff = false;
      upTry = null;
      upOff = false;
      adaptReset();
      applyQuality();
      return true;
    };
    api.setQuality = (q) => {
      api.setGraphics({ quality: q, custom, sharpness }, true);
    };
    const qInfo = { quality: "auto", setting: "auto", preset: "high", params: null, autoScale: 1, sharpness: 100, hw: 0, bench: null };
    api.getQuality = () => {
      const P = effParams();
      qInfo.quality = P.fx ? "auto" : "low";
      qInfo.setting = quality;
      qInfo.preset = quality === "custom" ? "custom" : presetName();
      qInfo.params = P;
      qInfo.autoScale = autoScale;
      qInfo.sharpness = sharpness;
      qInfo.hw = lastHw;
      qInfo.bench = benchCache;
      qInfo.pct = lastHw ? Math.round(100 / (lastHw * Math.min(window.devicePixelRatio || 1, 2))) : 100;
      qInfo.autoPct = autoPct;
      return qInfo;
    };
    api.PRESETS = PRESETS;
    api.SHARP = SHARP;
    const BENCH_KEY = window.MPMult ? "mp_gfx_bench_mult_v1" : "mp_gfx_bench_v1";
    let benchCache = benchRead();
    const gpuCap = (name) => /swiftshader|llvmpipe|software|microsoft basic/i.test(name) ? "low" : /intel.*(hd graphics( [2-6]\d{2,3})?|gma)|mali-[4t]|adreno.*\b[2-5]\d\d\b|powervr|videocore/i.test(name) && !/iris|arc|uhd graphics 7/i.test(name) ? "medium" : "high";
    const RANK = { low: 0, medium: 1, high: 2 };
    api.runBenchmark = async (opt = {}) => {
      if (api.benchmarking) return null;
      const budget = opt.ms || 3200, t0 = performance.now(), gl = engine._gl, px = new Uint8Array(4);
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const keep = { q: quality, c: custom, sh: sharpness, as: autoScale, x: actor.position.x, y: actor.position.y, pw: api.prewarming, key: gfxKey };
      api.benchmarking = true;
      api.prewarming = true;
      const gpu = gpuName(), cap = gpuCap(gpu);
      const measure = async (preset, ms) => {
        quality = preset;
        sharpness = 100;
        autoScale = 1;
        applyQuality();
        await Promise.race([scene.whenReadyAsync(), wait(3e3)]);
        const out = [], tEnd = performance.now() + ms, xs = [30, 52, 98, 140], per = ms / xs.length;
        for (const x of xs) {
          actor.position.set(x, centerY(x), 0);
          actor.computeWorldMatrix(true);
          const tx = performance.now() + per;
          for (let i = 0; performance.now() < tx || i < 4; i++) {
            const a = performance.now();
            engine.beginFrame();
            draw();
            engine.endFrame();
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
            if (i >= 2) out.push(performance.now() - a);
            await wait(0);
            if (performance.now() > tEnd + 1500) break;
          }
        }
        out.sort((p, q) => p - q);
        return out.length ? +out[out.length >> 1].toFixed(2) : 999;
      };
      let res = null;
      try {
        let high = null, medium = null, pick;
        if (cap === "low") pick = "low";
        else {
          high = await measure("high", budget * 0.55);
          if (high <= 20 && RANK[cap] >= 2) pick = "high";
          else {
            medium = await measure("medium", budget * 0.45);
            pick = medium <= 24 ? "medium" : "low";
          }
          if (RANK[pick] > RANK[cap]) pick = cap;
        }
        res = { v: 1, gpu, cap, high, medium, pick, at: Date.now(), dpr: window.devicePixelRatio || 1, w: canvas.width, h: canvas.height, ms: Math.round(performance.now() - t0) };
        try {
          localStorage.setItem(BENCH_KEY, JSON.stringify(res));
        } catch {
        }
        benchCache = res;
        autoBase = pick;
        autoPct = pick === "high" && !DEV.phone ? AUTO_PCT_OK : AUTO_PCT_WEAK;
      } catch (e) {
        console.warn("benchmark:", e);
      }
      api.setGraphics({ quality: keep.q, custom: keep.c, sharpness: keep.sh }, true);
      actor.position.set(keep.x, keep.y, 0);
      actor.computeWorldMatrix(true);
      gfx.refreshShadows();
      api.prewarming = keep.pw;
      api.benchmarking = false;
      adaptReset();
      if (!api.running) {
        engine.beginFrame();
        draw();
        engine.endFrame();
      }
      return res;
    };
    const STATIC_RE = /^(tuft|meadow|pasture|slope|bank|painted-track|far-ridge|far-grass-|path-verge-|path-decor|alpine-|pine-|soft-shadows|alps-fore|far-pines-)/;
    const staticMeshes = [], staticMats = /* @__PURE__ */ new Set();
    gfx.onShadowOff = () => {
      unfreezeStatics();
      refreezeIn = 4;
    };
    async function prewarm() {
      const t0 = performance.now(), over = () => performance.now() - t0 > 9e3;
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const frame = () => new Promise((r) => {
        let done = false;
        const go = () => {
          if (done) return;
          done = true;
          engine.beginFrame();
          draw();
          engine.endFrame();
          r();
        };
        requestAnimationFrame(go);
        setTimeout(go, 200);
      });
      api.prewarming = true;
      const plog = api.prewarmLog = [], mark2 = (n) => plog.push(n + ":" + Math.round(performance.now() - t0));
      try {
        const seen = /* @__PURE__ */ new Set(), jobs = [];
        for (const m of scene.meshes) {
          if (!m.material || m.isAnInstance) continue;
          const inst = !!(m.instances && m.instances.length || m.hasThinInstances);
          const key = m.material.uniqueId + ":" + (inst ? 1 : 0);
          if (seen.has(key)) continue;
          seen.add(key);
          jobs.push(m.material.forceCompilationAsync(m, { useInstances: inst }).catch(() => {
          }));
        }
        await Promise.race([Promise.all(jobs), wait(6e3)]);
        mark2("compile");
        {
          const tw = performance.now();
          while (performance.now() - tw < 3e3 && !((!window.CowR8 || window.CowR8.stats().ready) && (!window.SheepV4 || window.SheepV4.ready))) await wait(60);
          mark2("tex");
        }
        const gate = breakables.find((b) => b.isGate), crate = breakables.find((b) => !b.isGate);
        const x0 = 4, gy = groundHeight(x0);
        state.dash = 0.5;
        state.charging = true;
        state.charge = 1;
        state.vx = 8;
        state.grounded = true;
        for (const k of ["clay", "gravel", "wood", "leaf", "snow", "grass"]) hero.fx.burst(k, x0, gy + 0.06, 1);
        hero.burst(x0, gy + 0.4);
        if (gate) toggle(gate, false);
        if (crate) toggle(crate, false);
        state.crossed = true;
        actor.position.set(finishX - 1, centerY(finishX - 1), 0);
        actor.computeWorldMatrix(true);
        for (let i = 0; i < 2 && !over(); i++) await frame();
        state.crossed = false;
        updateArt.kit?.resetConfetti?.();
        for (const x of [4, 18, 35, 52, 70, 90, 110, 128, 145, 162]) {
          actor.position.set(x, centerY(x), 0);
          actor.computeWorldMatrix(true);
          for (let i = 0; i < 2 && !over(); i++) await frame();
        }
        mark2("frames");
        if (!over()) {
          actor.position.set(4, centerY(4), 0);
          actor.computeWorldMatrix(true);
          const q = quality;
          quality = "low";
          applyQuality();
          for (const x of [4, 60, 130]) {
            actor.position.set(x, centerY(x), 0);
            actor.computeWorldMatrix(true);
            if (!over()) await frame();
          }
          for (let i = 0; i < 2 && !over(); i++) await frame();
          quality = q;
          autoScale = 1;
          applyQuality();
          for (let i = 0; i < 3 && !over(); i++) await frame();
        }
        mark2("low");
        const debris = scene.meshes.filter((m) => /^kit-(debris|dust)-\d/.test(m.name));
        for (let i = 0; i < 80 && !over() && debris.some((m) => m.isEnabled()); i++) await frame();
        for (const m of debris) m.setEnabled(false);
        for (let i = 0; i < 12; i++) hero.render(0.1, state);
      } catch (e) {
        console.warn("prewarm:", e);
      }
      mark2("end");
      api.prewarming = false;
      adaptReset();
      api.prewarmMs = Math.round(performance.now() - t0);
    }
    api.simulate = (ticks, input = {}, onTick) => {
      for (let i = 0; i < ticks; i++) {
        const inp = typeof input === "function" ? input(i) || {} : input;
        step({
          up: !!inp.up,
          back: !!inp.back,
          down: !!inp.down,
          jumpHeld: !!inp.jumpHeld,
          shiftHeld: !!inp.shiftHeld,
          anyKey: !!(inp.up || inp.back || inp.down || inp.jumpHeld || inp.shiftHeld),
          actions: inp.actions ? [...inp.actions] : []
        });
        if (onTick && onTick(i) === false) return i + 1;
      }
      return ticks;
    };
    api.runTime = () => state.runTicks * dt;
    api.dt = dt;
    api.radius = radius;
    api.breakables = breakables;
    api.setBall = (x, o = {}) => {
      reset();
      actor.position.set(x, o.y ?? centerY(x), 0);
      Object.assign(state, { vx: o.vx ?? 0, vy: o.vy ?? 0, grounded: o.grounded ?? o.y == null });
      state.prevSlope = slopeAt(x);
      state.slopeHist = [];
      actor.computeWorldMatrix(true);
    };
    api.hero = hero;
    api.state = state;
    api.pos = () => actor.position.x;
    api.actor = actor;
    for (const mesh of [...checkpoints, finish, ...breakables, ...spikes]) mesh.computeWorldMatrix(true);
    try {
      window.MPBeauty && (api.beauty = window.MPBeauty({ B, scene, api, gfx, camera, groundHeight, updateArt, finishX, lights: { sun, ambient, fill } }));
    } catch (e) {
      console.warn("beauty:", e);
    }
    await scene.whenReadyAsync();
    const savedUi = (() => {
      try {
        return JSON.parse(localStorage.getItem("mp_settings_v1")) || {};
      } catch {
        return {};
      }
    })();
    const benchOld = benchRead(), gpuNow = gpuName();
    if (benchOld && benchOld.gpu === gpuNow && Object.hasOwn(RANK, benchOld.pick)) {
      autoBase = benchOld.pick;
      autoPct = benchOld.pick === "high" && !DEV.phone ? AUTO_PCT_OK : AUTO_PCT_WEAK;
    }
    quality = Object.hasOwn(PRESETS, savedUi.quality) || savedUi.quality === "custom" ? savedUi.quality : "auto";
    custom = cleanParams(savedUi.gfxCustom);
    sharpness = SHARP.includes(+savedUi.sharpness) ? +savedUi.sharpness : 100;
    await prewarm();
    const benchWanted = /[?&]bench=1/.test(location.search) || !/[?&]bench=0/.test(location.search) && !navigator.webdriver && quality === "auto" && !(benchOld && benchOld.gpu === gpuNow);
    if (benchWanted) {
      status.textContent = T("benchRunning");
      await api.runBenchmark();
    }
    gfxKey = keyOf(quality, custom, sharpness);
    reset();
    collectStatics();
    for (const m of staticMeshes) if (!m.isWorldMatrixFrozen) m.freezeWorldMatrix();
    freezeStatics();
    api.frozen = { meshes: staticMeshes.length, materials: staticMats.size };
    const keys = /* @__PURE__ */ new Set();
    const actions = [];
    const bindings = {
      ArrowUp: "up",
      ArrowRight: "up",
      KeyW: "up",
      KeyD: "up",
      ArrowLeft: "back",
      KeyA: "back",
      ArrowDown: "down",
      KeyS: "down",
      Space: "jump",
      ShiftLeft: "shift",
      ShiftRight: "shift",
      Shift: "shift"
    };
    api.stepTicks = (n) => {
      for (let i = 0; i < n; i++) tick();
      return state.tick;
    };
    api.start = (levelId = "L0") => {
      const lv = api.levels[levelId];
      if (!lv || !lv.ready) return false;
      api.levelId = levelId;
      clearInput();
      reset();
      api.paused = false;
      api.running = true;
      canvas.focus({ preventScroll: true });
      let elapsed = dt / 2;
      let lastLoopT = performance.now(), lastDrawT = 0, nextDrawT = 0, pausedDraws = 0;
      api.wakeDraw = () => {
        pausedDraws = 0;
      };
      const CHASTOTY = [1 / 48, 1 / 50, 1 / 72, 1 / 75, 1 / 90, 1 / 100, 1 / 144, 1 / 165, 1 / 180, 1 / 200], chG = new Float64Array(60), chS = new Float64Array(60);
      let chN = 0, chShag = 0;
      frameDtMs = -1;
      engine.stopRenderLoop();
      engine.runRenderLoop(() => {
        if (api.benchmarking) {
          lastLoopT = performance.now();
          return;
        }
        const now = performance.now(), rawMs = Math.min(now - lastLoopT, 1e3), raw = Math.min(rawMs / 1e3, 0.05);
        lastLoopT = now;
        chG[chN++ % 60] = raw;
        if (chN % 60 === 0) {
          chS.set(chG);
          chS.sort();
          let q = 0;
          for (let i = 15; i < 45; i++) q += chS[i];
          q /= 30;
          let l = 0;
          for (const c of SNAP) if (Math.abs(q - c) < 0.05 * c) l = -1;
          if (!l) {
            for (const c of CHASTOTY) if (Math.abs(q - c) < 0.03 * c) l = c;
          }
          chShag = l;
        }
        let step2 = raw;
        if (chShag > 0) {
          if (Math.abs(raw - chShag) < 0.2 * chShag) step2 = chShag;
        } else if (chShag < 0) {
          for (const c of SNAP) if (Math.abs(raw - c) < 0.2 * c) {
            step2 = c;
            break;
          }
        }
        if (!api.paused && !api.manualTicks) {
          elapsed += step2;
          let guard = 0;
          while (elapsed >= dt && guard++ < 20) {
            try {
              tick();
            } catch (e) {
              api.tickErrors = (api.tickErrors || 0) + 1;
              api.lastTickError = String(e && e.stack || e).slice(0, 400);
              if (api.tickErrors < 4) console.error("tick:", e);
            }
            elapsed -= dt;
          }
          if (elapsed > dt * 20) elapsed = dt / 2;
        } else {
          elapsed = dt / 2;
        }
        if (api.paused && !api.alwaysDraw) {
          if (pausedDraws >= 4) return;
          pausedDraws++;
        } else pausedDraws = 0;
        if (!api.uncapped && api.fpsLimit !== 0) {
          const iv = 1e3 / (api.fpsLimit === 30 ? 30 : 60);
          if (lastDrawT && now < nextDrawT - 2) return;
          nextDrawT = nextDrawT && now - nextDrawT < iv ? nextDrawT + iv : now + iv;
        } else nextDrawT = 0;
        frameDtMs = lastDrawT ? Math.min(now - lastDrawT, 100) : engine.getDeltaTime();
        lastDrawT = now;
        engine._deltaTime = frameDtMs;
        draw();
        api.drawT = now;
        api.drawN = (api.drawN || 0) + 1;
        {
          const dtMs = rawMs, js = performance.now() - now;
          MPDiag.lastJs = js;
          if (dtMs > 40 || js > 30) {
            const D = MPDiag, i = D.n++ % 128 * 4;
            D.buf[i] = now;
            D.buf[i + 1] = dtMs;
            D.buf[i + 2] = js;
            D.buf[i + 3] = api.paused ? 1 : 0;
          }
        }
        {
          const D = MPDiag, A = D.acc;
          A.n++;
          A.s += rawMs;
          A.j += D.lastJs;
          if (rawMs > A.m) A.m = rawMs;
          if (now - D.tt >= 5e3) {
            if (D.tt) {
              const au = window.GameAudio?.diag?.(), r = { t: +((now - D.t0) / 1e3).toFixed(1), fr: A.n, dt: +(A.s / A.n).toFixed(2), dtMax: +A.m.toFixed(1), js: +(A.j / A.n).toFixed(2), act: scene.getActiveMeshes().length, mesh: scene.meshes.length, mat: scene.materials.length, tex: scene.textures.length, paused: !!api.paused, au };
              if (performance.memory) r.heapMB = +(performance.memory.usedJSHeapSize / 1048576).toFixed(0);
              {
                const m = D.mem(false);
                r.gpuMB = m.gpuMB;
                r.cpuMB = m.cpuMB;
                D.memLast = m;
              }
              if (D.trend.length >= 720) D.trend.shift();
              D.trend.push(r);
            }
            D.tt = now;
            A.n = 0;
            A.s = 0;
            A.j = 0;
            A.m = 0;
          }
        }
      });
    };
    api.pause = () => {
      if (!api.running || api.paused) return;
      api.paused = true;
      clearInput();
      setBoredStage(0);
    };
    api.resume = () => {
      api.paused = false;
      canvas.focus({ preventScroll: true });
    };
    api.stop = () => {
      api.running = false;
      api.paused = false;
      engine.stopRenderLoop();
      clearInput();
      reset();
      draw();
    };
    const onKeyDown = (e) => {
      if (api.running && !api.paused && !state.finished) handleKey(e);
    };
    const onKeyUp = (e) => {
      if (api.running && !api.paused) handleKey(e);
      else if (e.code && keys.delete(e.code)) {
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    canvas.addEventListener("blur", clearInput);
    window.addEventListener("blur", clearInput);
    new ResizeObserver(() => {
      engine.resize();
      panLayout();
      setScale();
      draw();
    }).observe(canvas);
    window.addEventListener("mp-settings", () => api.wakeDraw?.());
    draw();
    if (!/[?&]keepdata=1/.test(location.search)) {
      const seen = /* @__PURE__ */ new Set();
      let freed = 0;
      for (const m of scene.meshes) {
        const g = m.geometry;
        if (!g || seen.has(g)) continue;
        seen.add(g);
        for (const k in g._vertexBuffers) {
          const vb = g._vertexBuffers[k], bf = vb && vb._buffer;
          if (bf && bf._data && !vb.isUpdatable() && !bf.isUpdatable?.() && bf._data.byteLength != null) {
            freed += bf._data.byteLength;
            bf._data = null;
          }
        }
        if (g._indices && g._indices.length && !g._indexBufferIsUpdatable && g._indexBuffer) {
          freed += g._indices.byteLength || g._indices.length * 8;
          g._totalIndices = g._indices.length;
          g._indices = [];
        }
        if (g._positionsCache && g._positionsCache.length) {
          freed += g._positionsCache.length * 56;
          g._positionsCache = [];
          g._positions = null;
        }
      }
      api.cpuGeoFreedMB = +(freed / 1048576).toFixed(1);
    }
    status.textContent = "Babylon.js " + B.Engine.Version + " \xB7 Classic " + T("ready");
    api.ready = true;
    setTimeout(() => {
      try {
        const caps = engine.getCaps(), bad = scene.textures.filter((t) => t.isReady && !t.isReady()).map((t) => (t.name || "?").slice(-60));
        MPDiag.texReport = { total: scene.textures.length, notReady: bad.length, bad: bad.slice(0, 20), maxTex: caps.maxTextureSize, webgl2: engine.webGLVersion, gpu: engine.getGlInfo && engine.getGlInfo().renderer || "", dpr: window.devicePixelRatio, canvas: [canvas.width, canvas.height] };
      } catch {
      }
    }, 8e3);
    resolveReady();
  } catch (error) {
    status.textContent = T("startError") + ": " + error.message;
  }
})();
