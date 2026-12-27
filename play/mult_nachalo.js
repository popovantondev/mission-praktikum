"use strict";
(function() {
  const Q = new URLSearchParams(location.search).get("nachalo") ?? (navigator.webdriver ? "0" : null), FILM = "assets/intro/bewerbungsmaschine", VER = "?v=4", KON = 23.958;
  let v = null, pokazan = false, stopV = null, hvost = null;
  const maloe = () => !!(window.MPDevice?.touch || Math.max(innerWidth, innerHeight) * (devicePixelRatio || 1) < 1500), nado = () => Q !== "0" && Q !== "1" && !pokazan && !navigator.connection?.saveData;
  const N = window.MPNachalo = {
    stat: {},
    zagruzit() {
      if (v || !nado()) return;
      v = document.createElement("video");
      v.playsInline = true;
      v.setAttribute("playsinline", "");
      v.preload = "auto";
      v.disablePictureInPicture = true;
      v.src = FILM + (maloe() ? "-720" : "") + ".mp4" + VER;
      v.load();
    },
    kino(gromk, tekst) {
      if (!nado()) return Promise.resolve(null);
      N.zagruzit();
      pokazan = true;
      return new Promise((ok) => {
        const box = document.createElement("div");
        box.className = "nachalo";
        const kn = document.createElement("button");
        kn.type = "button";
        kn.className = "nachalo-weiter";
        kn.textContent = tekst;
        box.append(v, kn);
        (document.querySelector("#stage") || document.body).append(box);
        const t0 = performance.now();
        let gotov = false, poshlo = false, tm = 0;
        let k0 = 1;
        const razmer = () => {
          const W = box.clientWidth, H = box.clientHeight, st = v.style;
          k0 = !W ? 1 : W < H * 1.7 ? W / (H * 16 / 9) : W > H * 1.9 ? H * 16 / 9 / W : 1;
          if (k0 < 1) {
            const w = Math.max(W, H * 16 / 9), h = w * 9 / 16;
            st.inset = "auto";
            st.left = (W - w) / 2 + "px";
            st.top = (H - h) / 2 + "px";
            st.width = w + "px";
            st.height = h + "px";
          } else st.inset = st.left = st.top = st.width = st.height = st.transform = "";
          blizhe();
        };
        const blizhe = () => {
          if (k0 >= 1) return;
          const q = v.duration ? Math.max(0, Math.min(1, (1.35 - (KON - v.currentTime)) / 1.05)) : 0;
          v.style.transform = "scale(" + (k0 + (1 - k0) * q * q * (3 - 2 * q)).toFixed(4) + ")";
        };
        razmer();
        addEventListener("resize", razmer);
        const ubrat = () => {
          removeEventListener("resize", razmer);
          box.remove();
          try {
            v.pause();
            v.removeAttribute("src");
            v.load();
          } catch {
          }
        }, tishe = (ms, f) => {
          const g0 = v.volume, a = performance.now(), sh = () => {
            const k = Math.min(1, (performance.now() - a) / ms);
            try {
              v.volume = g0 * (1 - k);
            } catch {
            }
            if (k < 1) setTimeout(sh, 20);
            else f?.();
          };
          sh();
        };
        let konchen = false, zhdet = null;
        const doigral = () => {
          if (konchen) return;
          konchen = true;
          clearTimeout(tm);
          removeEventListener("keydown", kl, true);
          box.removeEventListener("pointerdown", ruka);
          zhdet?.();
        };
        const otdat = (kak) => {
          if (gotov) return;
          gotov = true;
          N.stat.kino = kak;
          kn.remove();
          ok((f) => {
            const u = () => {
              box.classList.add("uhodit");
              f();
              if (N.stat.kino === "dosmotren") {
                setTimeout(() => {
                  box.style.visibility = "hidden";
                }, 300);
                const T = setTimeout(() => hvost?.(), 7e3);
                hvost = () => {
                  hvost = null;
                  clearTimeout(T);
                  tishe(200, ubrat);
                };
                v.onended = () => hvost?.();
              } else setTimeout(ubrat, 300);
            };
            if (konchen) setTimeout(u, kak === "propusk" ? 90 : 0);
            else zhdet = u;
          });
        };
        const konec = (kak) => {
          if (konchen) return;
          if (kak !== "dosmotren") tishe(260, () => {
            try {
              v.pause();
            } catch {
            }
          });
          otdat(kak);
          doigral();
        };
        const sled = () => {
          if (konchen) return;
          blizhe();
          const ost = v.duration ? KON - v.currentTime : 9;
          if (ost < 0.75) otdat("dosmotren");
          if (ost < SIN) {
            doigral();
            return;
          }
          requestAnimationFrame(sled);
        };
        const SIN = 0.245;
        requestAnimationFrame(sled);
        const mozhno = () => performance.now() - t0 > 350;
        const kl = (e) => {
          if (e.metaKey || e.ctrlKey || e.altKey || /^F\d+$/.test(e.key)) return;
          e.preventDefault();
          e.stopImmediatePropagation();
          if (!e.repeat && mozhno()) konec("propusk");
        }, ruka = (e) => {
          e.preventDefault();
          if (mozhno()) konec("propusk");
        };
        addEventListener("keydown", kl, true);
        box.addEventListener("pointerdown", ruka);
        v.volume = Math.max(0, Math.min(1, gromk * 1.12));
        v.muted = gromk <= 0;
        v.onended = () => konec("dosmotren");
        v.onerror = () => konec("oshibka");
        v.onplaying = () => {
          poshlo = true;
          box.classList.add("idet");
        };
        const zhdat = (s) => {
          tm = setTimeout(() => {
            if (!poshlo) konec("ne-zagruzilsya");
          }, s);
        };
        zhdat(6e3);
        const p = v.play();
        if (p) p.catch((e) => {
          if (gotov) return;
          if (e.name === "NotAllowedError" && !v.muted) {
            v.muted = true;
            v.play().catch(() => konec("nelzya"));
          } else konec("nelzya");
        });
      });
    },
    stop() {
      hvost?.();
      if (stopV) stopV(false);
    },
    vhod() {
      return N.stat.kino === "dosmotren" && v && !v.muted ? { cherez: Math.max(0.1, 26.4 - v.currentTime), za: 2.2 } : { cherez: 0.2, za: 0.9 };
    },
    vyezd(api) {
      stopV?.(false);
      const D = window.MPMult && MPMult.dom, BI = window.MPMult && MPMult.birka, sc = window.MPMult && MPMult.scene;
      if (Q === "0" || !D || !sc || !(MPMult.stat && MPMult.stat.dom) || !api.running) return Promise.resolve(false);
      return new Promise((ok) => {
        const a = api.actor, st = api.state, R = api.radius, yS = a.position.y - 3 * R, P = D.PUT, M = 60, S = [0], X = [];
        for (let i = 0; i <= M; i++) {
          const t3 = i / M, u = 1 - t3, q = [0, 1].map((e) => u * u * u * P[0][e] + 3 * u * u * t3 * P[1][e] + 3 * u * t3 * t3 * P[2][e] + t3 * t3 * t3 * P[3][e]);
          X.push(q);
          if (i) S.push(S[i - 1] + Math.hypot(q[0] - X[i - 1][0], q[1] - X[i - 1][1]));
        }
        const L1 = S[M], L = L1 - P[3][0], OT = 3.05, TOR = 1.9, V = (L + TOR) / (OT + 0.03), s1 = L - TOR, t1 = s1 / V, t2 = 2 * TOR / V;
        const gde = (s) => {
          if (s >= L1) return [P[3][0] + s - L1, 0, 0];
          let i = 1;
          while (i < M && S[i] < s) i++;
          const k = (s - S[i - 1]) / (S[i] - S[i - 1] || 1), p = X[i - 1], q = X[i];
          return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, Math.atan2(-(q[1] - p[1]), q[0] - p[0])];
        };
        let t = N.stat.t = 0, bylo = performance.now(), tempo = 1, gotov = false;
        const BL = 0.5, tg = a.position.clone(), kc = sc.activeCamera, mz0 = kc.minZ;
        api.manualTicks = true;
        document.body.classList.add("nachalo-vyezd");
        st.grounded = true;
        st.vy = 0;
        const cam = api.camera || MPMult.camera, stav = () => {
          const s = t < t1 ? V * t : s1 + V * (t - t1) - V * V / (4 * TOR) * (t - t1) ** 2, [x, z, u] = gde(Math.min(s, L));
          a.position.set(x, yS + 0.012 * Math.min(1, Math.abs(z)), z);
          a.rotation.y = u;
          if (BI) BI.ugol = (L - Math.min(s, L)) / R;
          st.vx = (t < t1 ? V : Math.max(0, V - V * V / (2 * TOR) * (t - t1))) * tempo;
          st.idle = 0;
        };
        const kadr = sc.onAfterRenderObservable.add(() => {
          const n = performance.now(), d = Math.min((n - bylo) / 1e3, 0.05);
          bylo = n;
          if (!api.running) {
            konec(false);
            return;
          }
          if (api.paused || N.zhdi) return;
          t += d * tempo;
          N.stat.t = t;
          if (t >= t1 + t2) konec(true);
          else stav();
        });
        const kam = sc.onBeforeRenderObservable.add(() => {
          for (const m of teni) m.position.z = a.position.z;
          const c = cam || sc.activeCamera, w = sc.getEngine().getAspectRatio(c), k = Math.max(0, Math.min(1, (w - 2.4) / 0.8));
          if (k > 0 && a.position.x < 0) c.position.x -= a.position.x * k;
          const q = Math.min(1, t / OT), e = 0.72 * q * q * (3 - 2 * q) + 0.28 * (1 - (1 - q) * (1 - q));
          if (e >= 1) {
            if (c.minZ !== mz0) c.minZ = mz0;
            return;
          }
          if (c.minZ !== 0.08) c.minZ = 0.08;
          const E = window.MPExtent;
          if (E && w > 16 / 9) {
            const m = Math.min(w, E.MAX_ASPECT), s = 16 / 9 / m;
            c.fov = 2 * Math.atan(Math.tan(E.FOV / 2) * m / w * (s + (1 - s) * e));
          }
          const G = D.G, f = c.rotation, dx = Math.sin(f.y) * Math.cos(f.x), dy = -Math.sin(f.x), dz = Math.cos(f.y) * Math.cos(f.x), p = c.position, b = a.position, l = Math.hypot(p.x - b.x, p.y - b.y, p.z - b.z), l0 = Math.hypot(BL, 0.07);
          const r = l0 * Math.pow(l / l0, e), mx = (x, y) => x / l0 + (y / l - x / l0) * e, ux = mx(Math.sin(G.f) * BL, p.x - b.x), uy = mx(0.07, p.y - b.y), uz = mx(-Math.cos(G.f) * BL, p.z - b.z), n = r / Math.hypot(ux, uy, uz), g = e * r / l;
          tg.set(b.x + (p.x + dx * l - b.x) * g, b.y + (p.y + dy * l - b.y) * g, b.z + (p.z + dz * l - b.z) * g);
          p.set(b.x + ux * n, b.y + uy * n, b.z + uz * n);
          N.stat.r = r;
          c.setTarget(tg);
        });
        const teni = ["shadow-core", "shadow-contact"].map((n) => sc.getMeshByName(n)).filter(Boolean);
        const bystro = (e) => {
          if (e.type === "keydown" && (e.repeat || e.code === "Escape")) return;
          tempo = 2;
        };
        const konec = (doehal) => {
          if (gotov) return;
          gotov = true;
          stopV = null;
          kc.minZ = mz0;
          if (BI) BI.ugol = null;
          sc.onAfterRenderObservable.remove(kadr);
          sc.onBeforeRenderObservable.remove(kam);
          removeEventListener("keydown", bystro, true);
          removeEventListener("pointerdown", bystro, true);
          document.body.classList.remove("nachalo-vyezd");
          for (const m of teni) m.position.z = 0;
          a.rotation.y = 0;
          st.vx = 0;
          api.manualTicks = false;
          if (doehal) a.position.set(0, yS, 0);
          N.stat.vyezd = doehal ? "doehal" : "prervan";
          ok(doehal);
        };
        stopV = konec;
        addEventListener("keydown", bystro, true);
        addEventListener("pointerdown", bystro, true);
        stav();
      });
    }
  };
})();
