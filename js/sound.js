/* All sound is synthesised here: surf, a trading floor, rain and a slow chord. Off until asked for. */
export function sound() {
  let ctx, out, beds = [], on = false, cur = 0, noise;
  function make() {
    ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate); const d = noise.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = 0.97 * b + 0.03 * (Math.random() * 2 - 1); d[i] = b * 6 + (Math.random() * 2 - 1) * 0.12; }
    const bed = f => { const g = ctx.createGain(); g.gain.value = 0; g.connect(out); f(g); beds.push(g); };
    const wash = (g, type, freq, vol, rate, depth) => { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; const v = ctx.createGain(); v.gain.value = vol; s.connect(f).connect(v).connect(g); s.start(); if (rate) { const l = ctx.createOscillator(), a = ctx.createGain(); l.frequency.value = rate; a.gain.value = vol * depth; l.connect(a).connect(v.gain); l.start(); } };
    const drone = (g, fs, vol, type = "sine") => fs.forEach((f, i) => { const o = ctx.createOscillator(), v = ctx.createGain(), l = ctx.createOscillator(), a = ctx.createGain(); o.type = type; o.frequency.value = f; v.gain.value = vol; l.frequency.value = 0.07 + i * 0.03; a.gain.value = vol * 0.6; l.connect(a).connect(v.gain); l.start(); o.connect(v).connect(g); o.start(); });
    bed(g => drone(g, [110, 164.8, 220.5], 0.05)); bed(g => { wash(g, "lowpass", 620, 0.5, 0.11, 0.85); wash(g, "highpass", 2500, 0.1, 0.11, 0.9); drone(g, [73.4], 0.05); });
    bed(g => { drone(g, [55, 82.6, 87.3], 0.07, "triangle"); wash(g, "bandpass", 300, 0.12, 0.5, 0.6); }); bed(g => { wash(g, "highpass", 1400, 0.24); wash(g, "lowpass", 300, 0.2, 0.2, 0.4); drone(g, [174.6, 220, 261.6, 329.6], 0.028); });
    bed(g => drone(g, [130.8, 196, 246.9, 293.7], 0.035)); bed(g => drone(g, [110, 164.8, 220.5], 0.05));
  }
  const fade = (p, v, t) => p.setTargetAtTime(v, ctx.currentTime, t);
  function mix() { beds.forEach((g, i) => fade(g.gain, i === cur ? 1 : 0, 0.7)); }
  function note(f, len, vol, type = "sine") { if (!on) return; const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + len); o.connect(g).connect(out); o.start(); o.stop(ctx.currentTime + len); }
  return {
    toggle(i) { if (!ctx) make(); on = !on; ctx.resume(); cur = i; mix(); fade(out.gain, on ? 0.55 : 0, 0.25); return on; },
    scene(i) { if (i === cur) return; cur = i; if (!on) return; mix(); /* a page turning */ const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime; s.buffer = noise; f.type = "bandpass"; f.frequency.setValueAtTime(700, t); f.frequency.exponentialRampToValueAtTime(3800, t + 0.35); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.7, t + 0.14); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55); s.connect(f).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + 0.6); },
    ping(n) { note([440, 494, 587, 659, 784, 880, 1175][n - 1] || 440, 1.6, 0.25); }, tick(hit) { note(hit ? 190 : 420, 0.18, 0.2, "triangle"); }
  };
}
