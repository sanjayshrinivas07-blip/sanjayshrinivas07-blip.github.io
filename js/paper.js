/* Paper: the materials, cut-out shapes and scenery for each spread of the pop-up book. */
import * as T from "../vendor/three.js";

/* ---------- materials ---------- */
function canvas(w, h, f) { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); return c; }
function grain(g, w, h, a) { const d = g.getImageData(0, 0, w, h), p = d.data; for (let i = 0; i < p.length; i += 4) { const n = (Math.random() - 0.5) * a; p[i] += n; p[i + 1] += n; p[i + 2] += n; } g.putImageData(d, 0, 0); }
const fibre = new T.CanvasTexture(canvas(256, 256, (g, w, h) => {
  g.fillStyle = "#ececec"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(${i % 2 ? "255,255,255" : "190,190,190"},.35)`; g.beginPath(); const x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); g.lineTo(x + Math.random() * 14 - 7, y + Math.random() * 14 - 7); g.stroke(); }
  grain(g, w, h, 34);
}));
fibre.wrapS = fibre.wrapT = T.RepeatWrapping; fibre.colorSpace = T.SRGBColorSpace;
const mats = {};
export function stock(c, glow = 0) { return mats[c + glow] ||= new T.MeshStandardMaterial({ color: c, map: fibre, roughness: 0.95, side: T.DoubleSide, emissive: glow ? c : 0, emissiveIntensity: glow }); }
const lighter = c => "#" + new T.Color(c).lerp(new T.Color("#ffffff"), 0.35).getHexString();

/* ---------- cutting ---------- */
export function poly(pts, holes = []) { const s = new T.Shape(); pts.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); holes.forEach(h => { const q = new T.Path(); h.forEach((p, i) => i ? q.lineTo(...p) : q.moveTo(...p)); s.holes.push(q); }); return s; }
export const sym = half => poly([...half, ...half.slice().reverse().map(p => [-p[0], p[1]])]);
const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
export function disc(r, x = 0, y = 0, n = 44) { return poly(Array.from({ length: n }, (_, i) => [x + r * Math.cos(i / n * 6.2832), y + r * Math.sin(i / n * 6.2832)])); }
export function cut(shape, color, { glow = 0, thick = 0.035, scale = 1 } = {}) {
  const g = new T.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: 6 }); g.scale(scale, scale, 1);
  const m = new T.Mesh(g, [stock(color, glow), stock(lighter(color), glow)]); m.castShadow = m.receiveShadow = true; return m;
}

/* ---------- the four painted spreads ---------- */
function spread(f) { const t = new T.CanvasTexture(canvas(1536, 1024, (g, w, h) => { f(g, w, h); grain(g, w, h, 16); const s = g.createLinearGradient(w / 2 - 70, 0, w / 2 + 70, 0); s.addColorStop(0, "#0000"); s.addColorStop(0.5, "#0007"); s.addColorStop(1, "#0000"); g.fillStyle = s; g.fillRect(w / 2 - 70, 0, 140, h); })); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }
export const pages = [null,
  spread((g, w, h) => { /* sand, tide lines, a trail of footprints */
    g.fillStyle = "#e3b578"; g.fillRect(0, 0, w, h); g.fillStyle = "#1c6f7d"; g.fillRect(0, 0, w, h * 0.5);
    for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(0, 0); for (let x = 0; x <= w; x += 16) g.lineTo(x, h * (0.5 + k * 0.035) + Math.sin(x / 80 + k) * 12); g.lineTo(w, 0); g.lineWidth = 6; g.strokeStyle = ["#f6ead2", "#d9a566", "#d9a566", "#d6a05f", "#d6a05f"][k]; g.stroke(); }
    g.fillStyle = "#b98246"; for (let i = 0; i < 17; i++) { g.save(); g.translate(180 + i * 66, h * 0.86 + Math.sin(i * 0.5) * 34 + (i % 2) * 26); g.rotate(1.5 + Math.cos(i * 0.5) * 0.3); g.beginPath(); g.ellipse(0, 0, 8, 17, 0, 0, 7); g.ellipse(0, 24, 6, 8, 0, 0, 7); g.fill(); g.restore(); }
  }),
  spread((g, w, h) => { const n = 12, c = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? "#f2e6cf" : "#123c33"; g.fillRect(i * c, j * c, c + 1, c + 1); } g.strokeStyle = "#c8a24a"; g.lineWidth = 10; g.strokeRect(24, 24, w - 48, h - 48); }),
  spread((g, w, h) => { /* wet cobbles under a lamp */
    g.fillStyle = "#4c2a52"; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 42) for (let x = -(y / 42 % 2) * 32; x < w; x += 64) { g.fillStyle = ["#5d3560", "#673a66", "#55305a"][(x * 7 + y * 3 >> 4) % 3]; g.beginPath(); g.roundRect(x + 3, y + 3, 58, 36, 12); g.fill(); }
    const l = g.createRadialGradient(w * 0.6, h * 0.55, 0, w * 0.6, h * 0.55, 460); l.addColorStop(0, "rgba(255,196,110,.75)"); l.addColorStop(1, "rgba(255,150,110,0)"); g.fillStyle = l; g.fillRect(0, 0, w, h);
    for (const [x, y, r] of [[320, 760, 120], [980, 800, 150], [660, 900, 90], [1250, 560, 80]]) { g.fillStyle = "rgba(255,190,170,.35)"; g.beginPath(); g.ellipse(x, y, r, r * 0.42, 0, 0, 7); g.fill(); }
  }),
  spread((g, w, h) => { g.fillStyle = "#f4f6ff"; g.fillRect(0, 0, w, h); g.strokeStyle = "#a9b8f5"; for (let i = 0; i < w; i += 32) { g.lineWidth = i % 160 ? 1.5 : 4; g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } })
];
export const coverArt = back => { const t = new T.CanvasTexture(canvas(768, 1024, (g, w, h) => {
  g.fillStyle = "#b51f2e"; g.fillRect(0, 0, w, h); grain(g, w, h, 26);
  g.strokeStyle = "#f0c25a"; g.lineWidth = 7; g.strokeRect(44, 44, w - 88, h - 88); g.lineWidth = 2; g.strokeRect(60, 60, w - 120, h - 120);
  g.fillStyle = "#f0c25a"; [[52, 52], [w - 52, 52], [52, h - 52], [w - 52, h - 52]].forEach(([x, y]) => { g.save(); g.translate(x, y); g.rotate(0.785); g.fillRect(-20, -20, 40, 40); g.restore(); });
})); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };

/* ---------- cult mark from the cover of The Killer's Silence ---------- */
export const markTex = () => new T.CanvasTexture(canvas(256, 256, g => {
  const r = 62; g.translate(128, 104); g.strokeStyle = g.fillStyle = "#fff"; g.lineCap = "round"; g.shadowColor = "#fff"; g.shadowBlur = 16;
  const dot = (x, y, q) => { g.beginPath(); g.arc(x * r, y * r, q * r, 0, 7); g.fill(); };
  g.beginPath(); g.arc(0, 0, r, -1.2, 4.34); g.arc(0, -r * 0.13, r * 0.86, 4.3, -1.16, true); g.closePath(); g.fill();
  g.lineWidth = 8; g.beginPath(); g.arc(0, -r * 0.18, r * 0.27, 0, 7); g.moveTo(0, r * 0.1); g.lineTo(0, r * 1.35); g.stroke();
  g.lineWidth = 6; g.beginPath(); [-1, 1].forEach(d => { g.moveTo(d * r * 0.25, r); g.quadraticCurveTo(d * r * 0.62, r * 1.1, d * r * 0.56, r * 1.5); g.moveTo(d * r * 0.72, r * 0.75); g.quadraticCurveTo(d * r * 1.05, r * 0.8, d * r * 1.15, r * 1.1); }); g.stroke();
  dot(0, -0.68, 0.11); dot(0, 1.4, 0.2); dot(0, 1.85, 0.15); [-1, 1].forEach(d => { dot(d * 0.54, 1.56, 0.16); dot(d * 1.16, 1.18, 0.14); });
}));

/* ---------- people ---------- */
const COAT = sym([[0, 1], [0.05, 0.99], [0.075, 0.935], [0.07, 0.875], [0.045, 0.835], [0.07, 0.815], [0.16, 0.775], [0.2, 0.7], [0.225, 0.42], [0.2, 0.37], [0.175, 0.39], [0.22, 0.13], [0.115, 0.11], [0.1, 0], [0.02, 0], [0.012, 0.11]]);
const DRESS = sym([[0, 1], [0.06, 0.985], [0.088, 0.92], [0.085, 0.82], [0.1, 0.75], [0.055, 0.77], [0.115, 0.745], [0.13, 0.67], [0.14, 0.47], [0.115, 0.46], [0.075, 0.57], [0.2, 0.2], [0.06, 0.19], [0.055, 0], [0.02, 0], [0.014, 0.19]]);

/* ---------- spreads. add(piece, x, z, delay) hinges a piece on the page ---------- */
export function build(book, level) {
  const spreads = [null, [], [], [], []], ticks = [null, [], [], [], []], out = { spreads, ticks };
  const add = (k, mesh, x, z, delay = 0, y = 0) => { const h = new T.Group(); h.position.set(x, level, z); mesh.position.y += y; h.add(mesh); h.visible = false; book.add(h); spreads[k].push({ h, delay, x, z }); return h; };
  const both = (...m) => { const g = new T.Group(); m.forEach((q, i) => { q.position.z += i * 0.045; g.add(q); }); return g; };

  /* 1. Marina Beach, Chennai */
  {
    const k = 1;
    add(k, both(cut(disc(0.66), "#ffe2a0", { glow: 0.55 })), 0, -1.75, 0, 1.95);
    out.moon = spreads[k][0].h;
    const sky = []; for (let i = 0, x = -2.9; x < 2.9; i++) { const w = 0.18 + (i * 37 % 5) * 0.05, h = 0.3 + (i * 53 % 7) * 0.09; sky.push([x, h], [x + w, h]); x += w; }
    add(k, cut(poly([[-2.9, 0], ...sky, [2.95, 0]]), "#0d4552"), 0, -1.62, 0.05);
    /* gopuram: tiers, niches, and finials along the barrel roof */
    const gop = (s, holes) => { const L = [[-0.62, 0]], R = [[0.62, 0]], H = []; let y = 0.3, w = 0.56; L.push([-0.62, y]); R.push([0.62, y]); for (let i = 0; i < 7; i++) { L.push([-w - 0.035, y], [-w - 0.035, y + 0.05], [-w, y + 0.05], [-w, y + 0.235]); R.push([w + 0.035, y], [w + 0.035, y + 0.05], [w, y + 0.05], [w, y + 0.235]); if (holes) { const n = 5 - (i >> 1); for (let j = 0; j < n; j++) { const c = (j - (n - 1) / 2) * w * 1.7 / n; H.push([[c - 0.035, y + 0.08], [c + 0.035, y + 0.08], [c + 0.035, y + 0.17], [c, y + 0.21], [c - 0.035, y + 0.17]]); } } y += 0.235; w -= 0.045; }
      const top = [[-0.3, y], [-0.32, y + 0.12], [-0.24, y + 0.26]]; for (let j = -2; j <= 2; j++) top.push([j * 0.1 - 0.03, y + 0.28], [j * 0.1, y + 0.42], [j * 0.1 + 0.03, y + 0.28]); top.push([0.24, y + 0.26], [0.32, y + 0.12], [0.3, y]);
      if (holes) H.push([[-0.13, 0.02], [0.13, 0.02], [0.13, 0.2], [0, 0.27], [-0.13, 0.2]]); const p = poly([...L, ...top, ...R.reverse()], H); return p; };
    add(k, both(cut(gop(1, false), "#7a2417"), cut(gop(1, true), "#d9532f")), -2.05, -1.25, 0.12);
    /* lighthouse */
    const haze = new T.CanvasTexture(canvas(4, 128, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, "#fff"); l.addColorStop(0.5, "#444"); l.addColorStop(1, "#000"); g.fillStyle = l; g.fillRect(0, 0, w, h); }));
    const lh = both(cut(sym([[0, 2.3], [0.03, 2.2], [0.15, 2.05], [0.15, 1.98], [0.11, 1.97], [0.11, 1.76], [0.17, 1.74], [0.17, 1.66], [0.12, 1.64], [0.2, 0]]), "#eadcbc"), cut(poly(box(-0.135, 1.2, 0.27, 0.22)), "#c22a2a"), cut(poly(box(-0.165, 0.55, 0.33, 0.24)), "#c22a2a"), cut(disc(0.085, 0, 1.86), "#ffd15c", { glow: 1 })); lh.children[2].position.z = 0.045;
    const lhg = add(k, lh, 2.25, -1.1, 0.16);
    const beam = new T.Mesh(new T.CylinderGeometry(0.02, 0.42, 3.4, 20, 1, true), new T.MeshBasicMaterial({ color: "#ffdf8a", transparent: true, alphaMap: haze, opacity: 0.55, depthWrite: false, side: T.DoubleSide })); beam.geometry.translate(0, -1.7, 0); beam.geometry.rotateZ(-1.5708);
    const bp = new T.Group(); bp.position.set(0, 1.86, 0.1); bp.add(beam); lhg.add(bp); ticks[k].push(t => { bp.rotation.y = 0.5 + Math.sin(t * 0.45) * 0.85; });
    /* sea */
    const wave = (off, h, c, foam) => { const e = []; for (let x = -3.05; x <= 3.06; x += 0.08) e.push([x, h + 0.1 * Math.pow(Math.abs(Math.sin((x + off) * 2.6)), 0.7)]); const top = cut(poly([[-3.05, 0], ...e, [3.05, 0]]), c); if (!foam) return top; const f = cut(poly([...e.map(p => [p[0], p[1] - 0.045]), ...e.slice().reverse()]), "#eefaf4"); return both(top, f); };
    [[0, 0.34, "#0f5f70", -1.15], [0.5, 0.27, "#16808c", -0.8], [0.2, 0.2, "#27a3a4", -0.45], [0.8, 0.13, "#5cc7b8", -0.12]].forEach(([o, h, c, z], i) => { const w = wave(o, h, c, i > 1), g = add(k, w, 0, z, 0.08 + i * 0.05); ticks[k].push(t => { w.position.x = Math.sin(t * (0.55 + i * 0.1) + i * 1.7) * 0.11; w.position.y = Math.sin(t * 0.8 + i) * 0.025; }); });
    const boat = both(cut(poly([[-0.42, 0.26], [-0.3, 0.05], [0.3, 0.05], [0.46, 0.3], [0.34, 0.2], [-0.3, 0.2]]), "#6b1f24"), cut(poly([[0, 0.2], [0, 1], [0.36, 0.34]]), "#f3b33d")); boat.children[1].position.z = -0.02;
    add(k, boat, 1.05, -0.62, 0.22, 0.12); ticks[k].push(t => { boat.rotation.z = Math.sin(t * 0.9) * 0.07; boat.position.y = 0.13 + Math.sin(t * 1.1) * 0.03; });
    /* the Ocean Maiden, folded flat under the waves until every mark is found */
    const hair = cut(sym([[0, 2.06], [0.05, 1.86], [0.12, 1.98], [0.15, 1.82], [0.25, 1.86], [0.24, 1.68], [0.36, 1.5], [0.3, 1.3], [0.52, 1.18], [0.44, 0.98], [0.7, 0.84], [0.58, 0.62], [0.86, 0.44], [0.74, 0.2], [0.98, 0], [0, 0]]), "#1f8f98", { glow: 0.15 }), body = cut(sym([[0, 1.72], [0.1, 1.69], [0.135, 1.56], [0.11, 1.42], [0.05, 1.33], [0.055, 1.24], [0.27, 1.14], [0.35, 0.98], [0.3, 0.6], [0.22, 0.62], [0.2, 0.86], [0.17, 0.6], [0.27, 0], [0, 0]]), "#c9efe2", { glow: 0.12 }), crown = cut(sym([[0, 1.98], [0.035, 1.82], [0.1, 1.9], [0.12, 1.72], [0, 1.69]]), "#ffd15c", { glow: 0.7 }), neck = cut(poly([[-0.2, 1.17], [0, 0.93], [0.2, 1.17], [0.15, 1.18], [0, 1.02], [-0.15, 1.18]]), "#ffd15c", { glow: 0.7 });
    const eyes = both(...[-1, 1].map(d => cut(poly([[d * 0.025, 1.535], [d * 0.055, 1.515], [d * 0.09, 1.54], [d * 0.055, 1.5]]), "#0b3f4c", { thick: 0.01 })), cut(poly([[-0.03, 1.415], [0, 1.4], [0.03, 1.415], [0, 1.425]]), "#c22a2a", { thick: 0.01 }), cut(disc(0.016, 0, 1.61, 12), "#c22a2a", { thick: 0.01 }));
    eyes.children.forEach(e => e.position.z = 0); const m = both(hair, body, crown, neck, eyes), mg = add(k, m, 0, -1.38, 0); m.scale.setScalar(1.18); out.maiden = m; m.position.y = -3; mg.userData.maiden = true;
    out.maidenUp = 0; ticks[k].push((t, dt) => { m.position.y += ((out.maidenUp ? 0.12 : -3) - m.position.y) * Math.min(1, dt * 1.6); m.visible = m.position.y > -2.6; });
    /* Boss and Watson */
    add(k, cut(COAT, "#161320", { scale: 1.42 }), -0.62, 0.72, 0.26); add(k, cut(COAT, "#241d30", { scale: 1.24 }), 0.42, 0.95, 0.3);
    const bird = cut(poly([[-0.2, 0.06], [-0.1, 0.1], [0, 0.02], [0.1, 0.1], [0.2, 0.06], [0.1, 0.06], [0, -0.03], [-0.1, 0.06]]), "#f6ead2", { thick: 0.015 });
    [[-0.95, 2.7, 1], [-0.7, 2.95, 0.7], [1.15, 2.8, 0.85]].forEach(([x, y, s], i) => { const b = bird.clone(); b.scale.setScalar(s); add(k, b, x, -1.4, 0.2 + i * 0.05, y); ticks[k].push(t => { b.position.x = Math.sin(t * 0.3 + i) * 0.16; b.scale.y = s * (0.75 + 0.45 * Math.sin(t * 5 + i * 2)); }); });
    /* seven hidden marks: x, y, z, flat?, size */
    const tex = markTex(); out.marks = [[-2.3, 0.02, 1.35, 1, 0.5], [1.95, 0.02, 1.5, 1, 0.5], [-2.05, 1.18, -1.1, 0, 0.34], [2.25, 0.95, -0.93, 0, 0.27], [-0.95, 0.17, -0.3, 0, 0.28], [1.16, 0.72, -0.52, 0, 0.22], [0.3, 2.12, -1.62, 0, 0.34]].map(([x, y, z, flat, s]) => {
      const q = new T.Mesh(new T.PlaneGeometry(s, s), new T.MeshBasicMaterial({ map: tex, color: "#49f0ff", transparent: true, opacity: 0, depthWrite: false })); q.position.set(x, level + y, z); if (flat) q.rotation.x = -1.5708; q.renderOrder = 3; book.add(q); return { q, hit: false, a: 0 };
    });
  }

  /* 2. Delhi: the board, the market and the hand above it */
  {
    const k = 2;
    const dome = sym([[0, 2.0], [0.02, 1.84], [0.05, 1.82], [0.2, 1.74], [0.33, 1.56], [0.38, 1.34], [0.44, 1.32], [0.44, 1.18], [0.38, 1.17], [0.38, 1.0], [0.62, 0.98], [0.62, 0.86], [1.02, 0.85], [1.02, 0.76], [0.98, 0.75], [0.98, 0.06], [1.05, 0.05], [1.05, 0]]);
    for (let i = -4; i <= 4; i++) dome.holes.push(poly(box(i * 0.2 - 0.05, 0.1, 0.1, 0.56)));
    add(k, both(cut(poly(box(-1, 0, 2, 0.8)), "#f4b23c", { glow: 0.5 }), cut(dome, "#8e3b2b")), 1.75, -1.5, 0.05);
    const chart = (w, h, seed) => new T.CanvasTexture(canvas(256, 160, g => { g.fillStyle = "#071d1a"; g.fillRect(0, 0, 256, 160); let y = 90; for (let i = 0; i < 22; i++) { const d = Math.sin(i * seed) * 22 + Math.cos(i * 0.7 * seed) * 10; g.fillStyle = d < 0 ? "#3ee6a0" : "#ff5a52"; g.fillRect(8 + i * 11, Math.min(y, y + d), 7, Math.abs(d) + 3); y = Math.max(24, Math.min(136, y + d)); } }));
    [[-2.2, 1.35, 1.15, 2.1], [-1.05, 1.7, 0.95, 1.3], [-2.35, 0.55, 0.9, 3.7]].forEach(([x, y, w, s], i) => { const f = cut(poly(box(-w / 2, 0, w, w * 0.64)), "#0a2621"), t = chart(1, 1, s); t.colorSpace = T.SRGBColorSpace; const p = new T.Mesh(new T.PlaneGeometry(w * 0.92, w * 0.56), new T.MeshBasicMaterial({ map: t })); p.position.set(0, w * 0.32, 0.045); const g = new T.Group(), leg = cut(poly(box(-0.03, -y, 0.06, y)), "#0a2621"); g.add(f, p, leg); add(k, g, x, -1.65 + i * 0.14, 0.05 + i * 0.05, y); });
    /* live candles, moved by the prediction game */
    out.candles = []; for (let i = 0; i < 15; i++) { const g = new T.Group(), a = cut(poly(box(-0.09, 0, 0.18, 1)), "#23b883", { glow: 0.25 }), b = cut(poly(box(-0.09, 0, 0.18, 1)), "#e5383b", { glow: 0.25 }); g.add(a, b); const u = (i - 7) / 7; add(k, g, u * 2.7, -0.75 + 0.3 * u * u, 0.12 + i * 0.012); out.candles.push({ a, b, v: 0.3 + 0.5 * Math.exp(-u * u * 4), h: 0.3, up: i % 3 > 0 }); }
    ticks[k].push((t, dt) => out.candles.forEach((c, i) => { c.h += (c.v + 0.05 * Math.sin(t * 1.7 + i) - c.h) * Math.min(1, dt * 4); [c.a, c.b].forEach(m => m.scale.y = Math.max(0.05, c.h)); c.a.visible = c.up; c.b.visible = !c.up; }));
    add(k, cut(COAT, "#0b0d12", { scale: 1.75 }), 0, 0.1, 0.2);
    /* chess pieces */
    const KN = poly([[-0.34, 0], [0.34, 0], [0.34, 0.1], [0.24, 0.16], [0.24, 0.24], [0.2, 0.3], [0.24, 0.62], [0.2, 0.86], [0.06, 1.02], [0.03, 1.12], [-0.03, 1.02], [-0.16, 0.95], [-0.34, 0.74], [-0.36, 0.64], [-0.27, 0.6], [-0.2, 0.66], [-0.08, 0.67], [-0.17, 0.48], [-0.2, 0.3], [-0.24, 0.24], [-0.24, 0.16], [-0.34, 0.1]], [disc(0.028, -0.08, 0.86, 10).getPoints().map(p => [p.x, p.y])]);
    const PAWN = sym([[0, 0.72], [0.1, 0.69], [0.14, 0.59], [0.1, 0.48], [0.15, 0.45], [0.15, 0.41], [0.08, 0.4], [0.12, 0.16], [0.21, 0.12], [0.21, 0]]);
    const KING = sym([[0, 1.2], [0.03, 1.2], [0.03, 1.13], [0.09, 1.13], [0.09, 1.07], [0.03, 1.07], [0.03, 1], [0.18, 0.92], [0.13, 0.7], [0.18, 0.66], [0.1, 0.62], [0.13, 0.2], [0.25, 0.13], [0.25, 0]]);
    add(k, cut(KN, "#f7f0df", { scale: 1.05, thick: 0.06 }), -1.5, 1.15, 0.3); add(k, cut(PAWN, "#c9312f", { thick: 0.06 }), 1.55, 0.85, 0.32); add(k, cut(PAWN, "#c9312f", { thick: 0.06 }), 2.25, 0.5, 0.35);
    const king = cut(KING, "#c9312f", { thick: 0.06 }); add(k, king, 0.95, 1.4, 0.36); ticks[k].push(t => { king.rotation.z = -0.16 + Math.sin(t * 0.8) * 0.05; });
    /* the hand and its strings */
    const HAND = poly([[-0.5, 0.95], [0.3, 1.1], [0.42, 0.72], [0.62, 0.5], [0.86, 0.12], [0.78, 0.06], [0.52, 0.34], [0.5, 0.1], [0.56, -0.32], [0.46, -0.34], [0.36, 0.06], [0.28, -0.42], [0.17, -0.42], [0.18, 0.08], [0, -0.36], [-0.1, -0.33], [-0.02, 0.12], [-0.28, -0.16], [-0.36, -0.1], [-0.2, 0.3], [-0.36, 0.62]]);
    const hand = both(cut(poly([[-0.75, 0.78], [0.45, 1.0], [0.55, 1.75], [-1.05, 1.5]]), "#14101c"), cut(HAND, "#d62b2f")), hg = new T.Group(); hg.add(hand); hand.scale.setScalar(0.95);
    const tips = [[0.82, 0.08], [0.51, -0.32], [0.22, -0.4], [-0.05, -0.33], [-0.32, -0.12]], ends = [[2.25, -2.1], [1.55, -1.95], [0.1, -1.3], [-0.05, -1.3], [-1.45, -1.75]], lp = new Float32Array(30), lg = new T.BufferGeometry(); lg.setAttribute("position", new T.BufferAttribute(lp, 3)); const strings = new T.LineSegments(lg, new T.LineBasicMaterial({ color: "#f6d9a6", transparent: true, opacity: 0.7 })); strings.frustumCulled = false; hg.add(strings);
    add(k, hg, 0, -0.2, 0.24, 3.05); ticks[k].push(t => { hand.position.set(Math.sin(t * 0.6) * 0.12, Math.sin(t * 0.9) * 0.06, 0); hand.rotation.z = Math.sin(t * 0.6) * 0.06; tips.forEach((p, i) => lp.set([p[0] * 0.95 + hand.position.x, p[1] * 0.95 + hand.position.y, 0.05, ends[i][0], ends[i][1] + (i === 2 || i === 3 ? 0 : 0.1), i === 2 || i === 3 ? 0.35 : 0.9], i * 6)); lg.attributes.position.needsUpdate = true; });
  }

  /* 3. The romance: one street, one lamp, one umbrella */
  {
    const k = 3;
    const house = (w, h, c, seed, roof) => { const H = [], n = Math.floor(w / 0.3), m = Math.floor((h - 0.3) / 0.42); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if ((i * 5 + j * 3 + seed) % 4) H.push(box(-w / 2 + 0.12 + i * 0.3, 0.3 + j * 0.42, 0.14, 0.24)); return both(cut(poly(box(-w / 2 + 0.04, 0.04, w - 0.08, h - 0.1)), "#ffbe5c", { glow: 0.65 }), cut(poly(roof ? [[-w / 2, 0], [w / 2, 0], [w / 2, h], [0, h + 0.45], [-w / 2, h]] : [[-w / 2, 0], [w / 2, 0], [w / 2, h], [w / 2 - 0.12, h], [w / 2 - 0.12, h + 0.14], [-w / 2 + 0.1, h + 0.14], [-w / 2 + 0.1, h], [-w / 2, h]], H), c)); };
    add(k, house(1.35, 1.9, "#6b2b5c", 1), -2.25, -1.7, 0.02); add(k, house(1.25, 1.4, "#8a3560", 2, true), -0.95, -1.6, 0.06); add(k, house(1.3, 1.65, "#5a2857", 0), 0.45, -1.7, 0.04); add(k, house(1.4, 1.25, "#a1446a", 3, true), 1.95, -1.55, 0.08);
    /* tree in blossom */
    const crown = (r, x, y, c, s) => cut(poly(Array.from({ length: 22 }, (_, i) => { const a = i / 22 * 6.283, q = r * (0.86 + 0.16 * Math.sin(i * s)); return [x + q * Math.cos(a), y + q * Math.sin(a)]; })), c);
    const tree = both(crown(0.72, 0.05, 1.75, "#d6456f", 2.4), cut(sym([[0.05, 1.7], [0.05, 0.9], [0.09, 0]]), "#3b1836"), crown(0.5, -0.32, 1.5, "#f0709a", 2.1), crown(0.44, 0.36, 1.52, "#ff9cb8", 1.8)); add(k, tree, -2.1, -0.55, 0.14); ticks[k].push(t => { tree.rotation.z = Math.sin(t * 0.7) * 0.015; });
    /* lamp */
    add(k, both(cut(sym([[0, 2.2], [0.05, 2.1], [0.19, 2.02], [0.12, 1.7], [0.035, 1.66], [0.035, 0.2], [0.12, 0.12], [0.12, 0]]), "#23102b"), cut(sym([[0, 2.0], [0.12, 1.98], [0.08, 1.74], [0, 1.74]]), "#ffd98a", { glow: 1.3 })), 1.45, -0.35, 0.18);
    out.lamp = new T.PointLight("#ffb65c", 0, 7, 1.6); out.lamp.position.set(1.3, level + 1.9, 0.25); book.add(out.lamp);
    add(k, both(cut(poly([[-0.6, 0.62], [0.6, 0.62], [0.6, 0.36], [-0.6, 0.36]], [box(-0.55, 0.46, 1.1, 0.04)]), "#3b1836"), cut(poly([[-0.62, 0.3], [0.62, 0.3], [0.62, 0.23], [0.5, 0.23], [0.52, 0], [0.45, 0], [0.42, 0.23], [-0.42, 0.23], [-0.45, 0], [-0.52, 0], [-0.5, 0.23], [-0.62, 0.23]]), "#542147")), 2.3, 0.3, 0.2);
    /* two people who close the distance */
    const him = cut(COAT, "#1c0f2a", { scale: 1.38 }), her = cut(DRESS, "#e8364f", { scale: 1.26 });
    const um = both(cut(poly([[-0.72, 0], [-0.62, 0.22], [-0.36, 0.42], [0, 0.5], [0.36, 0.42], [0.62, 0.22], [0.72, 0], [0.48, 0.07], [0.24, 0], [0, 0.07], [-0.24, 0], [-0.48, 0.07]]), "#ffb02e"), cut(poly(box(-0.014, -0.75, 0.028, 0.8)), "#1c0f2a")); um.position.set(0.24, 1.42, 0.05); const hisG = new T.Group(); hisG.add(him, um);
    add(k, hisG, 0, 0.75, 0.26); add(k, her, 0, 0.8, 0.3); out.near = 0; ticks[k].push((t, dt) => { hisG.position.x += ((-0.24 - (1 - out.near) * 0.85) - hisG.position.x) * Math.min(1, dt * 3); her.position.x += ((0.24 + (1 - out.near) * 0.85) - her.position.x) * Math.min(1, dt * 3); hisG.position.y = Math.abs(Math.sin(hisG.position.x * 9)) * 0.02; });
    /* rain */
    const n = 260, rp = new Float32Array(n * 6), drops = Array.from({ length: n }, () => [Math.random() * 6.4 - 3.2, Math.random() * 4, Math.random() * 3.8 - 1.9, 2.6 + Math.random() * 1.6]), rg = new T.BufferGeometry(); rg.setAttribute("position", new T.BufferAttribute(rp, 3).setUsage(T.DynamicDrawUsage)); const rain = new T.LineSegments(rg, new T.LineBasicMaterial({ color: "#ffd9e6", transparent: true, opacity: 0.42 })); rain.frustumCulled = false; rain.position.y = level; book.add(rain); out.rain = rain;
    ticks[k].push((t, dt) => { drops.forEach((d, i) => { d[1] -= d[3] * dt; if (d[1] < 0) d[1] += 4; rp.set([d[0], d[1], d[2], d[0] + 0.015, d[1] + 0.13, d[2]], i * 6); }); rg.attributes.position.needsUpdate = true; });
  }

  /* 4. A neural network, grown as paper flowers */
  {
    const k = 4, L = [4, 5, 5, 3], C = ["#ff6b57", "#ffc53d", "#2bbfae", "#3a5bff"], nodes = L.map((n, j) => Array.from({ length: n }, (_, i) => [-2.35 + j * 1.567, 0.55 + (i + (5 - n) / 2) * 0.56, -0.5 + 0.28 * Math.sin(i * 2.1 + j)]));
    out.nodes = nodes; out.blooms = [];
    nodes.forEach((col, j) => col.forEach((p, i) => {
      const g = new T.Group(), petals = 6 + j, r = 0.17, pts = []; for (let a = 0; a < petals * 8; a++) { const u = a / (petals * 8) * 6.2832, q = r * (0.84 + 0.2 * Math.abs(Math.cos(u * petals / 2))); pts.push([q * Math.cos(u), q * Math.sin(u)]); }
      const f = both(cut(poly(pts), C[j]), cut(disc(0.075, 0, 0, 20), "#fffaf0", { glow: 0.35 })); f.position.y = p[1]; g.add(cut(poly(box(-0.012, 0, 0.024, p[1])), "#1b3a8f", { thick: 0.015 }), f); add(k, g, p[0], p[2], 0.05 + j * 0.06 + i * 0.03); out.blooms.push(f); ticks[k].push(t => { f.rotation.z = t * 0.12 * (i % 2 ? 1 : -1) + i; const s = 1 + 0.16 * Math.pow(Math.max(0, Math.sin(t * 1.8 - j * 0.9)), 6); f.scale.set(s, s, 1); });
    }));
    /* laptop and a stack of novels */
    const lap = new T.Group(), lid = cut(poly(box(-0.62, 0, 1.24, 0.78)), "#1b2350"), scr = new T.CanvasTexture(canvas(320, 200, g => { g.fillStyle = "#0b1030"; g.fillRect(0, 0, 320, 200); const c = ["#ff9d8f", "#ffd97a", "#8fe8da", "#a8b8ff"]; for (let y = 0; y < 9; y++) { let x = 18 + (y % 3) * 16; for (let i = 0; i < 4; i++) { const w = 24 + (y * 31 + i * 47) % 52; g.fillStyle = c[(y + i) % 4]; g.fillRect(x, 18 + y * 19, w, 8); x += w + 9; } } })); scr.colorSpace = T.SRGBColorSpace;
    const sp = new T.Mesh(new T.PlaneGeometry(1.12, 0.68), new T.MeshBasicMaterial({ map: scr })); sp.position.set(0, 0.39, 0.045); lid.rotation.x = sp.rotation.x = -0.2; lap.add(lid, sp); const kb = new T.Mesh(new T.BoxGeometry(1.24, 0.04, 0.72), stock("#c9d1f2")); kb.position.set(0, 0.02, 0.4); kb.castShadow = true; lap.add(kb); add(k, lap, 1.35, 0.75, 0.3);
    const st = new T.Group(); [["#b51f2e", 0.95, 0.1], ["#1b2350", 0.88, -0.14], ["#ffc53d", 0.8, 0.2]].forEach(([c, w, r], i) => { const b = new T.Mesh(new T.BoxGeometry(w, 0.13, 0.66), stock(c)), p = new T.Mesh(new T.BoxGeometry(w - 0.03, 0.09, 0.67), stock("#fffaf0")); b.position.y = p.position.y = 0.07 + i * 0.135; b.rotation.y = p.rotation.y = r; p.position.x = 0.03; b.castShadow = b.receiveShadow = true; st.add(b, p); }); add(k, st, -1.4, 0.95, 0.28);
  }
  return out;
}
