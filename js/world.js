/* The pop-up book: scroll turns its pages, each spread folds up into a scene, and the pointer is a lantern. */
import * as T from "../vendor/three.js";
import { build, pages, coverArt, stock } from "./paper.js";
import { letters } from "./letters.js";

const still = matchMedia("(prefers-reduced-motion: reduce)").matches, root = document.documentElement;
const coarse = matchMedia("(pointer: coarse)").matches;
const W = 3, D = 4, C = 0.06, BL = 0.16, MID = 0.06, Y0 = BL + C;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const spring = x => x >= 1 ? 1 : x <= 0 ? 0 : 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2);

/* spread, camera position, camera target, screen shift; then the portrait versions */
const VIEW = {
  hero: { s: 0, p: [0.6, 3.6, 9.4], l: [0, 1.0, 0], x: 0.25, mp: [0, 4, 13.5], ml: [0, 0.9, 0], y: 0.17 },
  silence: { s: 1, p: [0.5, 4, 13.2], l: [0, 1.65, 0], x: 0.215, mp: [0, 6.5, 21], ml: [0, 1.4, 0], y: 0.265 },
  search: { s: 1, p: [0, 3.1, 11], l: [0, 1.75, 0], x: 0, mp: [0, 6, 19], ml: [0, 1.3, 0], y: 0.06 },
  variable: { s: 2, p: [0.5, 4.3, 13.2], l: [0, 1.75, 0], x: 0.215, mp: [0, 6.5, 21], ml: [0, 1.7, 0], y: 0.27 },
  game: { s: 2, p: [-2, 2.8, 12.2], l: [0, 1.8, 0], x: 0.215, mp: [0, 5, 20], ml: [0, 1.6, 0], y: 0.26 },
  romance: { s: 3, p: [-0.5, 3.4, 13.4], l: [0, 2.05, 0], x: 0.215, mp: [0, 6, 21.5], ml: [0, 2.1, 0], y: 0.21 },
  work: { s: 4, p: [1.2, 3.8, 13], l: [0, 1.5, 0], x: 0.215, mp: [0, 6.5, 21], ml: [0, 1.4, 0], y: 0.265 },
  contact: { s: 5, p: [-0.6, 3.6, 9.4], l: [0, 1.0, 0], x: 0.25, mp: [0, 4, 13.5], ml: [0, 0.9, 0], y: 0.17 }
};
const TONE = {
  dark: { bg: ["#1b1440", "#06303d", "#0a3027", "#3b1445", "#121f5e", "#1b1440"], foil: "#ffd36b", letter: ["#ffd36b", "#8fe9ee", "#5fd9a6", "#ff8fa9", "#a9baff", "#ffd36b"], hot: "#ffffff", amb: 0.62, sky: "#8fa3ff", gnd: "#3a2440", key: 1.9, keyC: "#dfe6ff", lan: 26, shade: 0.42 },
  light: { bg: ["#c9c3f2", "#ffcfa6", "#b4e2cd", "#ffc2cf", "#bccaff", "#c9c3f2"], foil: "#ffe08a", letter: ["#ffe08a", "#a8401f", "#0d6b4d", "#c4214a", "#2540c4", "#ffe08a"], hot: "#1b1440", amb: 1.75, sky: "#ffffff", gnd: "#ffd9b8", key: 2.5, keyC: "#fff3dd", lan: 7, shade: 0.24 }
};
const SHAPES = ["print", "rings", "wall", "heart", "net", "print"];

export function start(canvas) {
  let ren; try { ren = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" }); } catch { return null; }
  ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(33, 1, 0.5, 80), book = new T.Group(); scene.add(book);
  const hemi = new T.HemisphereLight(), key = new T.DirectionalLight(), lantern = new T.PointLight("#ffbf73", 0, 9, 1.7); key.position.set(-3.5, 7.5, 5.5); key.castShadow = true; key.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048); Object.assign(key.shadow.camera, { left: -5.5, right: 5.5, top: 6, bottom: -5, near: 1, far: 20 }); key.shadow.bias = -0.0008; key.shadow.normalBias = 0.025; key.shadow.radius = 4;
  scene.add(hemi, key, lantern);
  const ground = new T.Mesh(new T.PlaneGeometry(60, 60), new T.ShadowMaterial()); ground.rotation.x = -1.5708; ground.receiveShadow = true; scene.add(ground);

  /* ---- binding ---- */
  const solid = (w, h, d, m) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.castShadow = b.receiveShadow = true; return b; };
  const pageMat = (i, side) => new T.MeshStandardMaterial({ map: pages[i], roughness: 0.95, side });
  const SEG = 28, uvR = [], uvL = [], idx = []; for (let i = 0; i <= SEG; i++) for (let j = 0; j < 2; j++) { uvR.push(0.5 + i / SEG / 2, j); uvL.push(0.5 - i / SEG / 2, j); }
  for (let i = 0; i < SEG; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const pos = () => { const p = new Float32Array((SEG + 1) * 6); for (let i = 0; i <= SEG; i++) for (let j = 0; j < 2; j++) p.set([i / SEG * W, 0, j ? -D / 2 : D / 2], (i * 2 + j) * 3); return new T.BufferAttribute(p, 3); };
  const sheet = (p, uv) => { const g = new T.BufferGeometry(); g.setAttribute("position", p); g.setAttribute("uv", new T.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  const cloth = coverArt(), cloth2 = coverArt(true), red = stock("#a31b29"), edge = stock("#f5ecd8");
  function half(first) { /* a cover with a slice of the pages glued to it */
    const g = new T.Group(), s = first ? 1 : -1, c = solid(W + 0.1, C, D + 0.2, [red, red, first ? new T.MeshStandardMaterial({ map: cloth, roughness: 0.62 }) : red, first ? red : new T.MeshStandardMaterial({ map: cloth2, roughness: 0.62 }), red, red]);
    c.position.set(W / 2 + 0.03, s * (BL + C / 2), 0); const b = solid(W - 0.03, BL - 0.004, D, edge); b.position.set(W / 2, s * BL / 2, 0);
    const q = new T.Mesh(sheet(pos(), first ? uvL : uvR), pageMat(first ? 1 : 4, first ? T.BackSide : T.FrontSide)); q.position.y = -s * 0.004; q.receiveShadow = true; g.add(c, b, q); book.add(g); return g;
  }
  const front = half(true), back = half(false);
  const ml = solid(W - 0.05, 1, D - 0.02, edge), mr = solid(W - 0.05, 1, D - 0.02, edge); ml.position.x = -W / 2; mr.position.x = W / 2; book.add(ml, mr);
  const spine = solid(0.44, 0.07, D + 0.2, red); book.add(spine);
  const left = new T.Mesh(sheet(pos(), uvL), pageMat(1, T.BackSide)), right = new T.Mesh(sheet(pos(), uvR), pageMat(1, T.FrontSide)); left.geometry.attributes.position.array.forEach((v, i, a) => { if (i % 3 === 0) a[i] = -v; }); left.geometry.computeVertexNormals(); { const n = left.geometry.attributes.normal.array; for (let i = 1; i < n.length; i += 3) n[i] = -1; } left.receiveShadow = right.receiveShadow = true; book.add(left, right);
  const lp = pos(), leafA = new T.Mesh(sheet(lp, uvR), pageMat(1, T.FrontSide)), leafB = new T.Mesh(sheet(lp, uvL), pageMat(2, T.BackSide)), leaf = new T.Group(); leafA.castShadow = leafA.receiveShadow = leafB.receiveShadow = true; leaf.add(leafA, leafB); book.add(leaf);
  const setTex = (m, i) => { if (m.material.map !== pages[i]) { m.material.map = pages[i]; } };

  const pop = build(book, Y0 + MID + 0.004), ink = letters(pop.nodes); scene.add(ink.mesh);
  const holdA = new T.Group(), holdB = new T.Group(), holdR = new T.Group(), holdW = new T.Group(), holdH = new T.Group(), holdN = new T.Group();
  holdA.position.set(W / 2, BL + C + 0.012, 0); holdA.rotation.x = -1.5708; front.add(holdA); holdB.position.set(W / 2, -(BL + C + 0.012), 0); holdB.rotation.set(1.5708, 0, 0); back.add(holdB);
  const base = Y0 + MID; holdR.position.set(0, base + 1.95, -1.84); holdW.position.y = base; holdH.position.set(0, base + 3.25, -0.7); holdN.position.y = base; book.add(holdR, holdW, holdH, holdN);
  const HOLD = [holdA, holdR, holdW, holdH, holdN, holdB];

  /* ---- state ---- */
  const views = [...document.querySelectorAll("[data-view]")]; let tops = [], w = 1, h = 1, mobile = false, tone, s = 0, live = false, ready = false, last = 0, clock = 0, intro = still ? 1 : 0, slow = 0, ratio = Math.min(devicePixelRatio || 1, coarse ? 1.75 : 2), floor = -1;
  const ptr = { x: 0, y: 0, px: -999, py: -999, sx: 0, sy: 0, on: false }, camP = new T.Vector3(), camL = new T.Vector3(), shift = [0, 0], tmp = new T.Vector3(), col = new T.Color(), ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 0, 1), -1.3), hit = new T.Vector3(0, 2, 1.3);
  const api = { spread: 0, view: "hero", found: 0, onfound: null, onspread: null, candle, reveal, onframe: null };
  const measure = () => { tops = views.map(v => v.getBoundingClientRect().top + scrollY); };
  function size() { w = innerWidth; h = canvas.clientHeight || innerHeight; mobile = w / h < 0.9; ren.setPixelRatio(ratio); ren.setSize(w, h, false); cam.aspect = w / h; measure(); kick(); }
  function paint() { tone = TONE[root.dataset.theme === "light" ? "light" : "dark"]; hemi.color.set(tone.sky); hemi.groundColor.set(tone.gnd); hemi.intensity = tone.amb; key.color.set(tone.keyC); key.intensity = tone.key; ground.material.opacity = tone.shade; ink.u.hot.value.set(tone.hot); ground.material.needsUpdate = true; kick(); }

  function where() { /* which two views we are between, and how far */
    let i = 0, k = 0; for (let j = 1; j < tops.length; j++) { const q = (scrollY - (tops[j] - h)) / (h * 0.92); if (q > 0) { i = j - 1; k = Math.min(1, q); } }
    return { a: views[i].dataset.view, b: views[Math.min(i + 1, views.length - 1)].dataset.view, k: still ? Math.round(k) : k };
  }
  const lamp = document.getElementById("lamp"), lampAt = [0, 0]; let lampOn = false, from = "", target;
  function draw(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; if (!still) clock += dt; if (intro < 1) intro = Math.min(1, intro + dt / 2.4);
    const at = where(), A = VIEW[at.a], B = VIEW[at.b], e = smooth(0, 1, at.k), ease = still ? 1 : 1 - Math.exp(-dt * 7);
    target = lerp(A.s, B.s, at.k); s += (target - s) * ease; if (Math.abs(target - s) < 0.0005) s = target;
    api.view = at.k > 0.5 ? at.b : at.a;
    /* book */
    const k = Math.min(4, Math.floor(s)), t = s - k, th = Math.PI * smooth(0.14, 0.9, t), mid = clamp((s - 1) / 3), a0 = k === 0 ? th : Math.PI, a4 = k === 4 ? th : 0;
    front.rotation.z = a0; front.position.y = lerp(Y0 + MID + 0.002, Y0, a0 / Math.PI); back.rotation.z = a4; back.position.y = lerp(Y0, Y0 + MID + 0.002, a4 / Math.PI);
    const L = MID * (k === 4 ? 1 : mid), Rr = MID - L; ml.visible = L > 0.002; ml.scale.y = Math.max(L, 0.001); ml.position.y = Y0 + L / 2; mr.visible = Rr > 0.002; mr.scale.y = Math.max(Rr, 0.001); mr.position.y = Y0 + Rr / 2;
    left.visible = k >= 1; left.position.y = Y0 + L + 0.003; setTex(left, Math.max(1, k)); right.visible = !(k === 4 && t > 0); right.position.y = Y0 + Rr + 0.003; setTex(right, Math.min(4, t > 0.001 ? k + 1 : Math.max(1, k)));
    leaf.visible = k >= 1 && k <= 3 && t > 0.001; if (leaf.visible) {
      setTex(leafA, k); setTex(leafB, k + 1); const P = lp.array, lag = 1.25 * Math.sin(th); let x = 0, y = 0; for (let i = 0; i <= SEG; i++) { const a = th - lag * (i / SEG - 0.25) * (i / SEG > 0.25 ? 1 : 0.4) ; if (i) { x += Math.cos(a) * W / SEG; y += Math.max(-0.002, Math.sin(a) * W / SEG); } for (let j = 0; j < 2; j++) { P[(i * 2 + j) * 3] = x; P[(i * 2 + j) * 3 + 1] = y; } } lp.needsUpdate = true; leafA.geometry.computeVertexNormals(); leafB.geometry.attributes.normal.array.set(leafA.geometry.attributes.normal.array); leafB.geometry.attributes.normal.needsUpdate = true; leaf.position.y = Y0 + MID + 0.008; }
    const shut = 1 - smooth(0, 0.8, s) + smooth(4.25, 5, s), spA = s < 2.5 ? lerp(Math.PI / 2, 0, a0 / Math.PI) : lerp(0, -Math.PI / 2, a4 / Math.PI); spine.rotation.z = spA; spine.position.set(-Math.sin(spA) * 0.05, lerp(0.035, 0.25, Math.abs(Math.sin(spA))), 0);
    book.position.x = s < 2.5 ? -W / 2 * (1 - smooth(0.1, 0.95, s)) : W / 2 * smooth(4.05, 0.9 + 4, s); const fl = still ? 0 : Math.sin(clock * 0.8) * 0.05;
    book.position.y = shut * (1.05 + fl); book.rotation.x = shut * 0.98; book.rotation.y = shut * (0.16 * (s < 2.5 ? -1 : 1) + ptr.sx * 0.22) + (1 - shut) * ptr.sx * 0.05; book.position.z = shut * 0.2;
    /* pop-ups */
    let here = Math.round(s); for (let j = 1; j <= 4; j++) {
      const up = s <= j ? smooth(0.7, 1, s - (j - 1)) : 1 - smooth(0, 0.2, s - j), on = up > 0.001; pop.spreads[j].forEach(q => { const v = s <= j ? spring(clamp((up * 1.45 - q.delay) / 0.95)) : up; q.h.visible = on && v > 0.02; q.h.rotation.x = -1.5708 * (1 - v); q.h.scale.setScalar(Math.max(0.01, Math.min(1, v * 1.4))); });
      if (on) pop.ticks[j].forEach(f => f(clock, dt)); if (j === 1) pop.marks.forEach(m => m.q.visible = up > 0.95); if (j === 3) { pop.rain.visible = up > 0.3; pop.rain.material.opacity = 0.4 * up; pop.lamp.intensity = up * (tone.lan > 10 ? 16 : 5); }
    }
    const rv = document.querySelector('[data-view="romance"]'); if (rv) pop.near = still ? 1 : clamp((0.15 - rv.getBoundingClientRect().top / h) / 0.6);
    /* camera */
    if (ptr.on && !still) { const f = 1 - Math.exp(-dt * 7.5); ptr.sx += (ptr.x - ptr.sx) * f; ptr.sy += (ptr.y - ptr.sy) * f; }
    const pp = mobile ? "mp" : "p", ll = mobile ? "ml" : "l"; const kk = still ? 1 : 1 - Math.exp(-dt * 6);
    tmp.set(...A[pp]).lerp(new T.Vector3(...B[pp]), e); const turn = Math.sin(e * Math.PI) * (A.s !== B.s ? 1 : 0); tmp.y += turn * 0.8; if (!mobile) tmp.x += turn * 0.9; tmp.x += ptr.sx * 0.55; tmp.y += ptr.sy * 0.3; tmp.z *= mobile ? clamp(0.5 / (w / h), 0.82, 1.12) : clamp(1.6 / (w / h), 0.9, 1.45);
    if (!from) camP.copy(tmp).add(new T.Vector3(0, still ? 0 : 3, still ? 0 : 5)); camP.lerp(tmp, kk); tmp.set(...A[ll]).lerp(new T.Vector3(...B[ll]), e); if (!from) camL.copy(tmp); camL.lerp(tmp, kk); from = at.a;
    cam.position.copy(camP); cam.lookAt(camL); const sx = mobile ? 0 : lerp(A.x, B.x, e), sy = mobile ? lerp(A.y, B.y, e) : 0; shift[0] += (sx - shift[0]) * kk; shift[1] += (sy - shift[1]) * kk; cam.setViewOffset(w, h, -shift[0] * w, shift[1] * h, w, h); cam.updateMatrixWorld();
    /* lantern */
    ray.setFromCamera({ x: ptr.on ? ptr.x : Math.sin(clock * 0.4) * 0.4 + shift[0], y: ptr.on ? ptr.y : 0.1 }, cam); plane.constant = -1.3 - shut * 1.3; ray.ray.intersectPlane(plane, hit); hit.y = clamp(hit.y, 0.5, 5); lantern.position.lerp(hit, still ? 1 : 1 - Math.exp(-dt * 16)); lantern.intensity = tone.lan * (1 - shut * 0.72);
    /* colour */
    const c0 = Math.min(5, Math.floor(s)), c1 = Math.min(5, c0 + 1), cf = smooth(0.2, 0.9, s - c0); col.set(tone.bg[c0]).lerp(ink.u.cA.value.set(tone.bg[c1]), cf); root.style.setProperty("--world", "#" + col.getHexString());
    /* letters */
    const i0 = Math.min(4, k), kl = k >= 5 ? 1 : t, u = ink.u; ink.use(SHAPES[i0], SHAPES[i0 + 1]); u.k.value = smooth(0.05, 0.98, kl); u.time.value = clock; u.intro.value = intro; u.cA.value.set(tone.letter[i0]); u.cB.value.set(tone.letter[i0 + 1]); const op = j => j === 2 ? 0.5 : j === 1 ? 0.8 : j === 4 ? 0.85 : 1; u.oA.value = op(i0); u.oB.value = op(i0 + 1); u.wave.value = i0 === 4 ? 1 - kl : i0 === 3 ? kl : 0;
    holdR.rotation.z = -clock * 0.03; const beat = still ? 1 : 1 + 0.035 * Math.pow(Math.max(0, Math.sin(clock * 2.6)), 6); holdH.scale.setScalar(0.95 * beat); holdH.rotation.y = Math.sin(clock * 0.5) * 0.18;
    scene.updateMatrixWorld(); u.mA.value.copy(HOLD[i0].matrixWorld); u.mB.value.copy(HOLD[i0 + 1].matrixWorld); if (ptr.on) { u.ro.value.copy(ray.ray.origin); u.rd.value.copy(ray.ray.direction); } else u.ro.value.set(0, 99, 0);
    /* the lantern ring shows exactly where the light points */
    const lit = ptr.on && (at.b === "search" && at.k > 0.8 || at.a === "search" && at.k < 0.3), reach = mobile ? 34 : 44; lamp.classList.toggle("on", !!lit); if (lit) { const f = still || !lampOn ? 1 : 1 - Math.exp(-dt * 26); lampAt[0] += (ptr.px - lampAt[0]) * f; lampAt[1] += (ptr.py - lampAt[1]) * f; lamp.style.transform = `translate(${lampAt[0]}px,${lampAt[1]}px)`; } lampOn = lit;
    /* hidden marks */
    if (here === 1) pop.marks.forEach((m, i) => { m.q.getWorldPosition(tmp).project(cam); const d = Math.hypot((tmp.x + 1) / 2 * w - ptr.px, (1 - tmp.y) / 2 * h - ptr.py); if (!m.hit && ptr.on && api.view === "search" && d < reach) reveal(i); m.a += ((m.hit ? 1 : ptr.on && api.view === "search" ? 0.5 * smooth(reach * 4, reach, d) : 0) - m.a) * (still ? 1 : 1 - Math.exp(-dt * 15)); m.q.material.opacity = m.a; });
    if (here !== floor) { floor = here; api.spread = here; api.onspread?.(here); }
    ren.render(scene, cam); api.onframe?.();
    if (dt > 0.024 && !still) { if (++slow > 40 && ratio > 1) { ratio = Math.max(1, ratio * 0.85); slow = 0; size(); } } else slow = Math.max(0, slow - 1);
  }
  function reveal(i) { if (i == null) i = pop.marks.findIndex(m => !m.hit); const m = pop.marks[i]; if (!m || m.hit) return; m.hit = true; api.found++; if (api.found === 7) pop.maidenUp = 1; api.onfound?.(api.found); kick(); }
  function candle(up) { const c = pop.candles; for (let i = 0; i < c.length - 1; i++) { c[i].v = c[i + 1].v; c[i].up = c[i + 1].up; } const z = c[c.length - 1]; z.up = up; z.v = clamp(c[c.length - 2].v + (up ? 0.22 : -0.24), 0.12, 1.5); kick(); }

  const seen = new Set(), loop = now => { if (!live) return; draw(now); const rest = still && Math.abs(target - s) < 0.001; if (rest) live = false; else requestAnimationFrame(loop); };
  function kick() { if (!live && ready && seen.size && !document.hidden) { live = true; last = performance.now(); requestAnimationFrame(loop); } }
  const io = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)); if (!seen.size) live = false; else kick(); });
  views.forEach(v => io.observe(v));
  const move = e => { ptr.on = true; ptr.px = e.clientX; ptr.py = e.clientY; ptr.x = e.clientX / w * 2 - 1; ptr.y = 1 - e.clientY / h * 2; kick(); };
  const mouse = e => { if (e.pointerType !== "touch") move(e); };
  addEventListener("pointermove", mouse, { passive: true }); addEventListener("pointerdown", mouse, { passive: true }); root.addEventListener("pointerleave", e => { if (e.pointerType !== "touch") ptr.on = false; });
  /* Touch: browsers cancel pointer events once a drag becomes a scroll, so the light listens to touch events instead.
     On the beach a sideways, diagonal or held drag steers the light; a vertical swipe still scrolls. */
  { const zone = document.getElementById("search"); let a = null, lock = 0, lift = 0, rest = 0; /* lock: 0 undecided, 1 steering, -1 scrolling */
    const at = t => move({ clientX: t.clientX, clientY: t.clientY - lift });
    addEventListener("touchstart", e => { const t = e.touches[0]; clearTimeout(rest); lift = 0; lock = 0; a = { x: t.clientX, y: t.clientY, t: performance.now(), beach: zone.contains(e.target) && !e.target.closest("button") }; at(t); }, { passive: true });
    zone.addEventListener("touchmove", e => { if (!a || !a.beach || e.touches.length > 1) return; const t = e.touches[0], dx = Math.abs(t.clientX - a.x), dy = Math.abs(t.clientY - a.y); if (!lock && dx + dy > 3) lock = e.cancelable && (performance.now() - a.t > 220 || dy < dx * 1.7) ? 1 : -1; if (lock > 0 && e.cancelable) e.preventDefault(); }, { passive: false });
    addEventListener("touchmove", e => { const t = e.touches[0]; if (a && a.beach) lift = Math.min(54, Math.hypot(t.clientX - a.x, t.clientY - a.y) * 0.8); at(t); }, { passive: true });
    const end = e => { if (e.touches.length) return; a = null; rest = setTimeout(() => ptr.on = false, 2500); }; addEventListener("touchend", end, { passive: true }); addEventListener("touchcancel", end, { passive: true }); }
  addEventListener("scroll", kick, { passive: true }); addEventListener("resize", size); addEventListener("themechange", paint); document.addEventListener("visibilitychange", () => { if (document.hidden) live = false; else kick(); });
  new ResizeObserver(measure).observe(document.body);
  canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); live = false; root.classList.add("flat"); });
  Promise.race([Promise.all([document.fonts.load("700 58px 'Anek Latin'"), document.fonts.ready]), new Promise(r => setTimeout(r, 2000))]).catch(() => {}).then(() => { ink.paint(); paint(); size(); s = VIEW[where().b].s * where().k + VIEW[where().a].s * (1 - where().k); ready = true; kick(); root.classList.add("ready"); });
  return api;
}
