import { start } from "./world.js";
import { sound } from "./sound.js";
import { labs } from "./lab.js";

export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const root = document.documentElement, still = matchMedia("(prefers-reduced-motion: reduce)").matches, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/* ---------- the book, or a flat page where WebGL is missing ---------- */
const world = start($("#world")); if (!world) root.classList.add("flat", "ready");

/* ---------- header ---------- */
{
  const bar = $(".bar"), links = $$(".bar nav a"), parts = [["top", ""], ["books", "#books"], ["work", ""], ["lab", "#lab"], ["record", "#record"], ["contact", "#contact"]].map(p => [document.getElementById(p[0]), p[1]]), grounds = $$(".making,.shelf,.case,.exhibit,.record");
  const run = () => { bar.classList.toggle("lit", scrollY > 40); let at = ""; for (const [e, h] of parts) if (e.getBoundingClientRect().top < innerHeight * 0.4) at = h; links.forEach(a => { const on = a.getAttribute("href") === at; a.classList.toggle("at", on); on ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"); });
    const g = grounds.find(e => { const r = e.getBoundingClientRect(); return r.top <= 40 && r.bottom > 40; }); bar.style.setProperty("--here", g ? getComputedStyle(g).backgroundColor : "var(--world)"); };
  addEventListener("scroll", run, { passive: true }); addEventListener("themechange", run); run();
}

/* ---------- light and dark, opening from the button ---------- */
const themeBtn = $("#theme");
function setTheme(t) { root.dataset.theme = t; themeBtn.setAttribute("aria-label", `Switch to ${t === "light" ? "dark" : "light"} mode`); dispatchEvent(new Event("themechange")); $("meta[name=theme-color]").content = t === "light" ? "#c9c3f2" : "#1b1440"; }
function flip() { const t = root.dataset.theme === "light" ? "dark" : "light"; try { localStorage.setItem("theme", t); } catch {} const r = themeBtn.getBoundingClientRect(); root.style.setProperty("--tx", r.x + r.width / 2 + "px"); root.style.setProperty("--ty", r.y + r.height / 2 + "px"); if (document.startViewTransition && !still) document.startViewTransition(() => setTheme(t)); else setTheme(t); }
themeBtn.addEventListener("click", flip); setTheme(root.dataset.theme);

/* ---------- sound ---------- */
const snd = sound(), sBtn = $("#sound"), toggleSound = () => sBtn.setAttribute("aria-pressed", snd.toggle(world?.spread ?? 0));
sBtn.addEventListener("click", toggleSound);
if (world) world.onspread = i => snd.scene(i);

/* ---------- covers: drag to turn, or use the button ---------- */
$$(".titled").forEach(t => {
  const b = $(".bk", t), btn = t.parentNode.querySelector(".turn"); let ry = -24, rx = 4, from = null;
  const set = () => { b.style.setProperty("--ry", ry + "deg"); b.style.setProperty("--rx", rx + "deg"); };
  b.addEventListener("pointerdown", e => { from = [e.clientX, e.clientY, ry, rx]; b.setPointerCapture(e.pointerId); b.classList.add("held"); });
  b.addEventListener("pointermove", e => { if (!from) return; ry = from[2] + (e.clientX - from[0]) * 0.75; rx = clamp(from[3] - (e.clientY - from[1]) * 0.25, -28, 28); set(); });
  const drop = () => { if (!from) return; from = null; b.classList.remove("held"); const turns = Math.round((ry + 24) / 180); ry = turns * 180 + (turns % 2 ? 24 : -24); rx = 4; set(); label(); };
  const label = () => { btn.textContent = Math.round((ry + (Math.abs(ry) % 360 < 90 || Math.abs(ry) % 360 > 270 ? 24 : -24)) / 180) % 2 ? "See the front" : "Turn the cover over"; };
  b.addEventListener("pointerup", drop); b.addEventListener("pointercancel", drop);
  btn.addEventListener("click", () => { const n = Math.round(ry / 180) + 1; ry = n * 180 + (n % 2 ? 24 : -24); set(); label(); });
});

/* ---------- seven marks ---------- */
if (world) {
  world.onfound = n => { snd.ping(n); if (matchMedia("(pointer: coarse)").matches) navigator.vibrate?.(n < 7 ? 25 : [40, 60, 90]); $("#found").textContent = n < 7 ? `${n} of 7 found.` : "All seven. Out past the surf, the Ocean Maiden rises."; if (n === 7) $("#hint").hidden = true; };
  if (matchMedia("(pointer: coarse)").matches) $("#found").textContent = "Slide a finger across the scene to move your light.";
  $("#hint").addEventListener("click", () => world.reveal());
}

/* ---------- the machine that guesses you: a back-off Markov predictor ---------- */
{
  const seen = {}, past = []; let guess = Math.random() < 0.5 ? 0 : 1, hits = 0, streak = 0; const tape = $("#tape"), score = $("#score"), names = ["red", "black"];
  const think = () => { let w = [0.5, 0.5]; for (let n = 0; n <= 4 && n <= past.length; n++) { const c = seen[n + ":" + past.slice(past.length - n).join("")]; if (c) { const k = Math.pow(2.2, n); w[0] += k * c[0] / (c[0] + c[1] + 0.5); w[1] += k * c[1] / (c[0] + c[1] + 0.5); } } return Math.abs(w[0] - w[1]) < 0.02 ? +(Math.random() < 0.5) : +(w[1] > w[0]); };
  const play = c => {
    const hit = c === guess; hits += hit; streak = hit ? 0 : streak + 1; for (let n = 0; n <= 4 && n <= past.length; n++) { const k = n + ":" + past.slice(past.length - n).join(""); (seen[k] ||= [0, 0])[c] = seen[k][c] * 0.96 + 1; } past.push(c);
    const li = el("li", (c ? "b" : "") + (hit ? " hit" : "")); tape.append(li); if (tape.children.length > 26) tape.firstChild.remove(); world?.candle(!hit); snd.tick(hit);
    const n = past.length, p = Math.round(hits / n * 100); let s = hit ? `It guessed ${names[guess]}. It knew.` : `It guessed ${names[guess]}. You slipped past.`;
    s += n < 12 ? ` ${hits} right out of ${n}. Keep going, it needs a few more to learn you.` : p >= 58 ? ` ${hits} right out of ${n}, or ${p}%. A coin would manage 50. You can be calculated.` : p <= 48 ? ` ${hits} right out of ${n}, or ${p}%. You refuse to be calculated.` : ` ${hits} right out of ${n}, or ${p}%. Too close to call.`;
    score.textContent = s; guess = think();
  };
  $$("[data-bet]").forEach(b => b.addEventListener("click", () => play(+b.dataset.bet)));
}

/* ---------- one sentence, five jobs ---------- */
{
  const box = $("#sheet"), jobs = $$("#jobs li"), sec = $("#making");
  /* text, extra?  Extra words exist only in the draft and are cut in the edit. */
  const W = [["It began quietly.", 1], ["The lights"], ["went out,"], ["suddenly,", 1], ["and when they"], ["came back"], ["on at last", 1], ["the chair"], ["was empty."], ["He was gone.", 1]].map(([t, x]) => { const e = el("span", "w" + (x ? " x" : ""), t); return { t, x, e }; });
  const NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg"), path = document.createElementNS(NS, "path"); path.setAttribute("fill", "none"); path.setAttribute("stroke", "#d3263b"); path.setAttribute("stroke-width", "3"); svg.append(path);
  const fr = el("div", "fr"), asks = [["How long does a blown fuse take to fix?", 1], ["Was the seat still warm?", 7]].map(([t, i]) => [el("p", "q", t), i]);
  box.append(fr, svg, ...W.map(w => w.e), ...asks.map(a => a[0])); let P = [], w, h, fs;
  const real = W.filter(x => !x.x);
  function flow(list, width, x0, y0, size, lh, center) { /* simple line breaking in the box's own coordinates */
    const out = new Map(); let line = [], x = 0, y = y0; const k = size / fs, gap = fs * 0.28 * k, end = () => { const off = center ? (width - x + gap) / 2 : 0; line.forEach(([q, px]) => out.set(q, { x: x0 + px + off, y, s: k, r: 0, o: 1 })); line = []; x = 0; y += size * lh; };
    list.forEach(q => { const ww = q.w * k; if (x + ww > width && line.length) end(); line.push([q, x]); x += ww + gap; }); end(); out.h = y - y0; return out;
  }
  function lay() {
    w = box.clientWidth; h = box.clientHeight; const small = w < 560; fs = small ? 27 : Math.min(50, w / 16, h / 9); box.style.setProperty("--fs", fs + "px"); W.forEach(q => q.w = q.e.offsetWidth);
    const spots = small ? [[0.5, 0.1], [0.06, 0.3], [0.48, 0.45], [0.05, 0.6], [0.44, 0.74], [0.08, 0.88]] : [[0.62, 0.14], [0.08, 0.24], [0.44, 0.42], [0.7, 0.62], [0.1, 0.66], [0.4, 0.84]], plot = new Map(); real.forEach((q, i) => plot.set(q, { x: Math.min(spots[i][0] * w, w - q.w * 0.86 - 24), y: spots[i][1] * h - fs * 0.6, s: 0.86, r: [-5, 4, -3, 6, -4, 3][i], o: 1 }));
    const pad = small ? 22 : w * 0.09, wide = w - pad * 2; const top = m => (h - m.h) / 2;
    let a = flow(real, wide, pad, 0, fs * 1.02, small ? 2.3 : 2.1); a = flow(real, wide, pad, top(a) , fs * 1.02, small ? 2.3 : 2.1); let b = flow(W, wide, pad, 0, fs, 1.4); b = flow(W, wide, pad, top(b), fs, 1.4);
    const fw = fr.offsetWidth * 0.78, z = Math.min(fs, fw / 8.6); let c = flow(real, fw, (w - fw) / 2, 0, z, 1.35, true); c = flow(real, fw, (w - fw) / 2, top(c), z, 1.35, true); P = [plot, a, b, b, c];
    asks.forEach(([e, i]) => { const p = a.get(W[i]); e.style.transform = `translate(${Math.min(p.x, w - (w < 560 ? 290 : 400))}px,${p.y + fs * 1.45}px)`; });
    draw();
  }
  function draw() {
    const r = sec.getBoundingClientRect(), t = clamp(-r.top / (r.height - innerHeight)) * 4.8, seg = Math.min(4, Math.floor(t)), f = clamp((t - seg - 0.5) / 0.5), k = still ? 0 : f * f * (3 - 2 * f), A = P[seg], B = P[Math.min(4, seg + 1)], job = Math.min(4, Math.round(Math.max(0, t - 0.25))); if (!A) return;
    const cut = clamp((t - 3) * 2.4), type = clamp((t - 1.5) * 1.3);
    W.forEach((q, i) => { let a = A.get(q), b = B.get(q), o = 1; if (q.x) { a = P[2].get(q); b = a; o = t < 1.5 ? 0 : t > 3.45 ? 1 - clamp((t - 3.45) * 5) : clamp(type * W.length - i); q.e.style.setProperty("--cut", clamp(cut * 3 - W.filter(z => z.x).indexOf(q) * 0.5)); } const m = (n) => a[n] + (b[n] - a[n]) * k; q.e.style.transform = `translate(${m("x")}px,${m("y")}px) rotate(${m("r")}deg) scale(${m("s")})`; q.e.style.opacity = o; q.e.style.setProperty("--c", seg === 0 ? 1 - k : 0); q.now = [m("x") + q.w * m("s") / 2, m("y") + fs * 0.6]; });
    /* the thread joins the cards in the order things happened, not the order they are told */
    const order = [4, 5, 0, 1, 2, 3].map(i => real[i].now); path.setAttribute("d", order.map((p, i) => i ? `Q${(order[i - 1][0] + p[0]) / 2 + 40} ${(order[i - 1][1] + p[1]) / 2 + 46} ${p[0]} ${p[1]}` : `M${p[0]} ${p[1]}`).join("")); path.style.opacity = seg === 0 ? 1 - k : 0;
    asks.forEach(a => a[0].style.opacity = t > 0.95 && t < 1.55 ? 1 : 0); fr.style.opacity = t > 3.85 ? 1 : 0; fr.style.scale = t > 3.85 ? 1 : 1.15; jobs.forEach((j, i) => { j.classList.toggle("at", i === job); });
  }
  addEventListener("scroll", draw, { passive: true }); new ResizeObserver(lay).observe(box); document.fonts.ready.then(lay);
}

/* ---------- later novels, from books.js ---------- */
(window.BOOKS || []).forEach(b => {
  const li = el("li"), t = el("div"); let j; if (b.cover) { j = el("img"); j.src = b.cover; j.alt = "Cover of " + b.title; j.loading = "lazy"; } else j = el("div", "jacket", b.title);
  t.append(el("h3", "", b.title)); if (b.year) t.append(el("p", "", b.year)); if (b.blurb) t.append(el("p", "", b.blurb)); if (b.url) { const a = el("a", "btn solid", "Read on Kindle"); a.href = b.url; a.setAttribute("aria-label", `Read ${b.title} on Kindle`); t.append(a); } li.append(j, t); $("#shelf-list").append(li); $("#shelf").hidden = false;
});

/* ---------- evidence board: naive Bayes, drawn as thread ---------- */
{
  const face = '<path d="M14 92c0-30 56-30 56 0z" fill="currentColor"/><circle cx="42" cy="40" r="19" fill="currentColor"/>', skin = "#fffdf8", red = "#d3263b";
  const who = [["The editor", `<path d="M28 38h12v7H28zM45 38h12v7H45z" fill="${skin}"/><path d="M58 70l12-14" stroke="${red}" stroke-width="5"/>`], ["The neighbour", `<path d="M20 42c-4-32 48-32 44 0 2 12-2 18-4 20l-4-30-28 0-4 30c-3-3-5-10-4-20z" fill="${red}"/>`], ["The rival author", `<path d="M14 30h56v5H14zM26 30l3-17h26l3 17z" fill="${red}"/>`], ["The driver", `<path d="M22 32c0-20 40-20 40 0h14v5H22z" fill="${red}"/>`]];
  const clues = [["A wet umbrella stands in the hall.", [0.2, 0.1, 0.6, 0.5]], ["Only the last chapter is missing. The money beside it is untouched.", [0.5, 0.2, 0.6, 0.1]], ["The lock wasn’t forced.", [0.8, 0.4, 0.1, 0.5]], ["The dog didn’t bark.", [0.7, 0.8, 0.1, 0.6]], ["There is red ink on the door handle.", [0.8, 0.1, 0.3, 0.1]]];
  const board = $("#board"), svg = $("#threads"), say = $("#verdict"), cs = [], ss = [], lines = [];
  clues.forEach(([t]) => { const b = el("button", "clue", t); b.type = "button"; b.setAttribute("aria-pressed", "false"); b.addEventListener("click", () => { b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true"); snd.tick(1); run(); }); $("#clues").append(b); cs.push(b); });
  who.forEach(([n, d], i) => { const li = el("li"), b = el("button"); b.type = "button"; b.innerHTML = `<svg viewBox="0 0 84 92" aria-hidden="true">${face}${d}</svg><b></b><span class="pc"></span>`; $("b", b).textContent = n; b.addEventListener("click", () => accuse(i)); li.append(b); $("#suspects").append(li); ss.push(b); });
  clues.forEach((c, i) => who.forEach((_, j) => { const p = document.createElementNS("http://www.w3.org/2000/svg", "path"); svg.append(p); lines.push([p, i, j]); }));
  const on = i => cs[i].getAttribute("aria-pressed") === "true", count = () => cs.filter((_, i) => on(i)).length;
  function wire() { const o = board.getBoundingClientRect(), narrow = getComputedStyle(board).gridTemplateColumns.split(" ").length < 2; lines.forEach(([p, i, j]) => { const a = cs[i].getBoundingClientRect(), b = $("svg", ss[j]).getBoundingClientRect(), v = clues[i][1][j]; let d; if (narrow) { const x0 = a.right - o.left - 22, y0 = a.top - o.top + a.height / 2, x1 = b.left - o.left + b.width / 2, y1 = b.top - o.top + 4; d = `M${x0} ${y0}C${x0 + 26} ${y0 + 70} ${x1} ${y1 - 90} ${x1} ${y1}`; } else { const x0 = a.left - o.left + cs[i].offsetWidth - 22, y0 = a.top - o.top + a.height / 2, x1 = b.left - o.left + 5, y1 = b.top - o.top + b.height / 2, m = (x0 + x1) / 2; d = `M${x0} ${y0}C${m} ${y0 + 34} ${m} ${y1 + 34} ${x1} ${y1}`; } p.setAttribute("d", d); p.style.strokeWidth = on(i) ? v * v * 13 + 0.8 : 0; p.style.opacity = on(i) ? 0.35 + v * 0.65 : 0; }); }
  function run() {
    let p = [1, 1, 1, 1]; clues.forEach((c, i) => { if (on(i)) p = p.map((v, k) => v * c[1][k]); }); const s = p.reduce((a, b) => a + b); p = p.map(v => v / s); const n = count(), top = p.indexOf(Math.max(...p));
    ss.forEach((b, i) => { $(".pc", b).textContent = Math.round(p[i] * 100) + "%"; b.classList.toggle("top", n > 0 && i === top); });
    say.textContent = !n ? "Everyone starts equal. Pin your first clue." : n < 5 ? `${who[top][0]} looks most likely on ${n} ${n > 1 ? "clues" : "clue"}. Pin another, or choose who to accuse.` : "Every clue is up. Choose who to accuse."; wire();
  }
  function accuse(i) { say.textContent = i === 0 ? (count() < 3 ? "You’re right, but that was a hunch. Pin more clues to prove it." : "Case closed. The editor had a key, knew the dog and carried a red pen. The ending needed cutting.") : ["", "The neighbour didn’t do it. Why bring an umbrella and a red pen from next door?", "The rival didn’t do it. The umbrella fits, but the lock and the dog don’t.", "The driver didn’t do it. They had the chance, but would have taken the money."][i]; }
  new ResizeObserver(wire).observe(board); run();
}

/* ---------- index of skills ---------- */
const S = ["Reading a mood", "#p-sentiment"], E = ["Running a home’s power", "#p-energy"], M = ["Reading handwritten digits", "#p-digits"], C = ["Drawing borders between flowers", "#p-supervised"], KS = ["The Killer’s Silence", "#books"], HV = ["The Human Variable", "#variable"], MK = ["One sentence, five jobs", "#making"];
const INDEX = [["Python", S, E, M, C], ["PyTorch", S, M], ["TensorFlow", S, M], ["Scikit-learn", S, C], ["Pandas", S, E, C], ["NumPy", S, E, M], ["Matplotlib", S, E, C], ["Seaborn", E], ["Fiction", KS, HV, ["The romance in progress", "#romance"]], ["Research", MK, KS, HV], ["Plotting and editing", MK], ["Logical thinking", ["Who took the last chapter?", "#case"]]];
{
  const box = $("#skills"), out = $("#uses"); const show = i => { $$("button", box).forEach((b, k) => b.setAttribute("aria-pressed", k === i)); out.replaceChildren(...INDEX[i].slice(1).map(([t, h]) => { const li = el("li"), a = el("a", "", t); a.href = h; li.append(a); return li; })); };
  INDEX.forEach((r, i) => { const b = el("button", "pick", r[0]); b.type = "button"; b.addEventListener("click", () => show(i)); box.append(b); }); show(0);
}

/* ---------- copy address ---------- */
const copy = async () => { const b = $("#copy"); try { await navigator.clipboard.writeText("sanjayshrinivas07@gmail.com"); b.textContent = "Copied"; } catch { b.textContent = "Couldn’t copy. Select it instead"; } setTimeout(() => b.textContent = "Copy address", 2400); };
$("#copy").addEventListener("click", copy);

/* ---------- search: Cmd or Ctrl K, or / ---------- */
{
  const d = $("#palette"), q = $("#q"), hits = $("#hits"), go = h => () => { d.close(); document.querySelector(h).scrollIntoView(); }, open = u => () => { location.href = u; };
  const all = [["The Killer’s Silence", "Novel", go("#books"), "marina beach chennai boss watson"], ["The Human Variable", "Novel", go("#variable"), "delhi rohan arjun gambling"], ["The romance in progress", "Novel", go("#romance"), "love"], ["Find the seven marks", "Play", go("#search"), "beach cult"], ["Can you be calculated?", "Play", go("#game"), "game predict red black"], ["Who took the last chapter?", "Play", go("#case"), "bayes mystery"], ["How I make a novel", "Writing", go("#making"), "plot research write edit publish"], ["Vyapi Infotech", "Work", go("#work"), "internship job engineer"], ["Sentiment analysis", "Project", go("#p-sentiment"), "nlp transformer bert lstm gru"], ["Energy management", "Project", go("#p-energy"), "reinforcement learning sarsa q-learning"], ["Handwritten digits", "Project", go("#p-digits"), "mnist neural network"], ["Random Forest, SVM and KNN", "Project", go("#p-supervised"), "classification iris"], ["Education", "About", go("#record"), "sastra degree school cgpa"], ["Contact", "About", go("#contact"), "email hire"], ["Books on Amazon", "Link", open("https://www.amazon.com/stores/author/B0CFYHYCC9"), "kindle buy"], ["Code on GitHub", "Link", open("https://github.com/sanjayshrinivas07-blip"), ""], ["Switch light or dark", "Action", () => { d.close(); flip(); }, "theme mode"], ["Turn sound on or off", "Action", () => { d.close(); toggleSound(); }, "audio mute"], ...INDEX.slice(0, 8).map(r => [r[0], "Skill", go(r[1][1]), "skill tool"])];
  let list = [], at = 0; const mark = () => [...hits.children].forEach((li, i) => { li.setAttribute("aria-selected", i === at); if (i === at) { li.scrollIntoView({ block: "nearest" }); q.setAttribute("aria-activedescendant", li.id); } });
  const run = () => { const t = q.value.trim().toLowerCase().split(/\s+/); list = all.filter(r => t.every(w => (r[0] + " " + r[1] + " " + r[3]).toLowerCase().includes(w))); at = 0; hits.replaceChildren(...list.map((r, i) => { const li = el("li", "", r[0]); li.id = "hit" + i; li.setAttribute("role", "option"); li.append(el("span", "", r[1])); li.addEventListener("click", r[2]); li.addEventListener("pointermove", () => { if (at !== i) { at = i; mark(); } }); return li; })); if (!list.length) { const li = el("li", "", "Nothing matches. Try “book” or “neural”."); hits.append(li); } mark(); };
  const show = () => { if (d.open) return d.close(); q.value = ""; d.showModal(); run(); };
  $("#find").addEventListener("click", show); q.addEventListener("input", run); d.addEventListener("click", e => { if (e.target === d) d.close(); });
  q.addEventListener("keydown", e => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); at = (at + (e.key === "ArrowDown" ? 1 : -1) + list.length) % (list.length || 1); mark(); } if (e.key === "Enter") { e.preventDefault(); list[at]?.[2](); } });
  addEventListener("keydown", e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k" || e.key === "/" && !e.target.closest("input,textarea")) { e.preventDefault(); show(); } });
}

labs({ $, $$, el, still, clamp });
