"use strict";
(function() {
  const MP = window.MPMult;
  if (!MP) return;
  MP.ustanovki.push(({ B, scene, api, est, ctx, snyat }) => {
    if (!est("birka")) return;
    const spin = scene.getTransformNodeByName("hero-spin"), squash = scene.getTransformNodeByName("hero-squash");
    if (!spin || !squash) return;
    const R1 = (api.radius || 0.34) * 1.016, W = 0.25, H = 0.2, EL = -0.42, AZ = 0.42, ROLL = 0.16, V = B.Vector3;
    const t = new B.DynamicTexture("birka-tex", { width: 512, height: 408 }, scene, true), c = t.getContext();
    c.fillStyle = "#efe2bd";
    c.fillRect(0, 0, 512, 408);
    let z = 77;
    const R = () => (z = z * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = R() < 0.5 ? "rgba(150,110,60,.07)" : "rgba(255,250,230,.12)";
      c.fillRect(R() * 512, R() * 408, 3 + R() * 14, 2);
    }
    c.strokeStyle = "#4a3320";
    c.lineWidth = 9;
    c.strokeRect(20, 20, 472, 368);
    c.lineWidth = 3;
    c.strokeRect(34, 34, 444, 340);
    c.fillStyle = "#3a2616";
    c.textAlign = "center";
    c.textBaseline = "middle";
    for (const [s, y, k] of [["FRIST:", 100, 82], ["MITTE", 208, 104], ["M\xC4RZ", 316, 104]]) {
      c.font = `700 ${k}px Georgia,"Times New Roman",serif`;
      c.fillText(s, 256, y, 420);
    }
    t.update();
    t.level = 1;
    const mt = new B.StandardMaterial("mult-birka", scene);
    mt.diffuseTexture = t;
    mt.specularColor = new B.Color3(0, 0, 0);
    mt.emissiveTexture = t;
    mt.emissiveColor = new B.Color3(0, 0, 0);
    mt.backFaceCulling = false;
    mt.twoSidedLighting = true;
    const na = (u, v2) => {
      const a = AZ + (u * Math.cos(ROLL) - v2 * Math.sin(ROLL)) / R1 / Math.cos(EL), e = EL + (u * Math.sin(ROLL) + v2 * Math.cos(ROLL)) / R1;
      return new V(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
    };
    const p = [], n = [], uv = [], id = [], X = 10, Y = 8, C = na(0, 0).scale(R1);
    for (let j = 0; j <= Y; j++) for (let i = 0; i <= X; i++) {
      const q = na((i / X - 0.5) * W, (j / Y - 0.5) * H), k = R1 + (i === X && j === 0 ? 0.012 : 0);
      p.push(q.x * k - C.x, q.y * k - C.y, q.z * k - C.z);
      n.push(q.x, q.y, q.z);
      uv.push(i / X, j / Y);
      if (i < X && j < Y) {
        const g = j * (X + 1) + i;
        id.push(g, g + 1, g + X + 2, g, g + X + 2, g + X + 1);
      }
    }
    const m = new B.Mesh("mult-birka", scene), d = new B.VertexData();
    d.positions = p;
    d.normals = n;
    d.uvs = uv;
    d.indices = id;
    d.applyToMesh(m);
    m.material = mt;
    m.isPickable = false;
    m.metadata = { decoration: true };
    m.alwaysSelectAsActiveMesh = true;
    const os = new B.TransformNode("birka-os", scene);
    m.parent = os;
    m.position.copyFrom(C);
    m.setEnabled(false);
    let vid = "net", v = null, w = null, zh = 0, faza = 0, zhiv = false, pryg;
    const BI = MP.birka = {
      get vid() {
        return vid;
      },
      ugol: null,
      nadet() {
        vid = "na";
        zhiv = false;
        pryg = api.state.jumpedAt;
        m.setParent(null);
        m.parent = os;
        m.rotationQuaternion = null;
        m.rotation.set(0, 0, 0);
        m.scaling.set(1, 1, 1);
        m.position.copyFrom(C);
        m.visibility = 1;
        os.parent = squash;
        os.rotation.z = 0;
        os.metadata = null;
        m.setEnabled(true);
      },
      sorvat() {
        if (vid !== "na") return;
        vid = "letit";
        m.computeWorldMatrix(true);
        m.setParent(null);
        const s = api.state;
        v = new V((s.vx || 0) * 0.45 - 0.5, 2.5 + Math.max(0, s.vy || 0) * 0.25, -0.9);
        w = new V(5.5, 2.4, -7);
        zh = 0;
        faza = 0;
      }
    };
    const ob = scene.onBeforeRenderObservable.add(() => {
      if (vid === "net") return;
      const s = api.state, dt = Math.min(scene.getEngine().getDeltaTime() / 1e3, 0.05);
      if (vid === "na") {
        if (BI.ugol !== null) {
          os.parent = squash;
          os.rotation.z = BI.ugol;
          os.metadata = null;
        } else {
          if (!os.metadata) {
            os.parent = spin;
            os.rotation.z -= spin.rotation.z;
            os.metadata = { k: 1 };
          }
          if (s.alive) zhiv = true;
          if (!api.manualTicks && zhiv && (!s.alive || s.charging || s.dash > 0 || s.jumpedAt !== pryg || s.vy > 3.4)) BI.sorvat();
        }
        return;
      }
      if (api.paused) return;
      zh += dt;
      faza += dt * 5.2;
      const k = Math.exp(-1.7 * dt), g = ctx.groundHeight(m.position.x) + 0.03;
      v.x = -0.35 + (v.x + 0.35) * k;
      v.z *= k;
      v.y = Math.max(v.y - 5.2 * dt, -0.75 - 0.25 * Math.sin(faza));
      if (m.position.y > g || v.y > 0) {
        m.position.x += (v.x + 0.55 * Math.cos(faza)) * dt;
        m.position.y += v.y * dt;
        m.position.z += v.z * dt;
        w.scaleInPlace(Math.exp(-0.45 * dt));
        m.rotationQuaternion = m.rotationQuaternion || B.Quaternion.FromEulerVector(m.rotation);
        B.Quaternion.RotationYawPitchRoll(w.y * dt, w.x * dt, w.z * dt).multiplyToRef(m.rotationQuaternion, m.rotationQuaternion);
        m.rotationQuaternion.normalize();
      }
      m.visibility = Math.max(0, Math.min(1, (3.4 - zh) / 0.6));
      if (zh > 3.4) {
        vid = "net";
        m.setEnabled(false);
      }
    });
    snyat.push(() => {
      scene.onBeforeRenderObservable.remove(ob);
      MP.birka = null;
      m.dispose();
      os.dispose();
      t.dispose();
      mt.dispose();
    });
  });
})();
