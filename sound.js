// The sound of the ground: a crowd that rises and falls with the match, a whistle, and the thud of boot and body.
// Everything is made from noise and tones as it plays, so there are no sound files to download.
// It never takes over from someone's own music, and an iPhone on silent stays silent.
const KEY = 'gaam.sound';
let on = null, C = null, N = null, mood = 0;
export const soundOn = () => { if (on === null) try { on = localStorage.getItem(KEY) !== 'off'; } catch { on = true; } return on; };
export function setSound(v) { on = v; try { v ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, 'off'); } catch {} if (v) { unlock(); level(mood); } else if (C) { N?.out.gain.cancelScheduledValues(0); C.suspend?.(); } }

// Browsers only allow sound that starts from a tap, so app.js calls this on each tap during a match.
export function unlock() {
  if (!soundOn()) return;
  try {
    if (!C) { const K = window.AudioContext || window.webkitAudioContext; if (!K) return; if (navigator.audioSession) navigator.audioSession.type = 'ambient'; C = new K(); N = ground(C); level(mood, 0.1); }
    if (C.state !== 'running') C.resume?.().catch?.(() => {});
  } catch (e) { console.warn('sound', e); C = N = null; }
}

// The standing sound of the crowd: soft noise in three voices, each swelling at its own slow pace.
export function ground(ctx) {
  const len = ctx.sampleRate * 4, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0); let a = 0, b = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; a = 0.985 * a + w * 0.12; b = 0.86 * b + w * 0.2; d[i] = (a + b) * 0.5; }
  for (let i = 0; i < 4000; i++) { const u = i / 4000; d[i] = d[i] * Math.sqrt(u) + d[len - 4000 + i] * Math.sqrt(1 - u); } // no click where it loops
  const out = ctx.createGain(), crowd = ctx.createGain(), lim = ctx.createDynamicsCompressor(); out.gain.value = 0; crowd.gain.value = 0.7; lim.threshold.value = -9; lim.ratio.value = 12; lim.attack.value = 0.002; crowd.connect(out); out.connect(lim); const soft = ctx.createWaveShaper(); soft.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 1.1)); lim.connect(soft); soft.connect(ctx.destination); // rounds off peaks so a big moment never crackles
  for (const [f, q, g, rate, at] of [[380, 0.7, 0.9, 0.13, 0], [820, 0.9, 0.6, 0.21, 1.1], [1500, 1.1, 0.22, 0.34, 2.3]]) {
    const s = ctx.createBufferSource(), p = ctx.createBiquadFilter(), v = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
    s.buffer = buf; s.loop = true; s.loopEnd = (len - 4000) / ctx.sampleRate; p.type = 'bandpass'; p.frequency.value = f; p.Q.value = q; v.gain.value = g; l.frequency.value = rate; lg.gain.value = g * 0.3; l.connect(lg); lg.connect(v.gain);
    s.connect(p); p.connect(v); v.connect(crowd); s.start(0, at); l.start();
  }
  return { out, crowd, buf, ctx };
}
// A burst of the crowd: up fast, then a long fall. lo and hi say how the pitch moves.
export function roar(n, { size = 1, up = 0.25, hold = 0.8, down = 2.6, lo = 600, hi = 1050 }) {
  const c = n.ctx, t = c.currentTime + 0.01, s = c.createBufferSource(), p = c.createBiquadFilter(), g = c.createGain();
  s.buffer = n.buf; s.loop = true; s.playbackRate.value = 1.15; p.type = 'bandpass'; p.Q.value = 0.6; p.frequency.setValueAtTime(lo, t); p.frequency.linearRampToValueAtTime(hi, t + up + hold * 0.5); p.frequency.linearRampToValueAtTime(lo, t + up + hold + down);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(size * 2.4, t + up); g.gain.setValueAtTime(size * 2.4, t + up + hold); g.gain.exponentialRampToValueAtTime(0.001, t + up + hold + down);
  s.connect(p); p.connect(g); g.connect(n.out); s.start(t, Math.random() * 2); s.stop(t + up + hold + down + 0.1);
}
export function whistle(n, blasts = [0.35]) {
  const c = n.ctx; let t = c.currentTime + 0.02;
  for (const len of blasts) {
    const g = c.createGain(), trill = c.createOscillator(), depth = c.createGain(); trill.frequency.value = 38; depth.gain.value = 0.035; trill.connect(depth); depth.connect(g.gain);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.07, t + 0.02); g.gain.setValueAtTime(0.07, t + len); g.gain.linearRampToValueAtTime(0, t + len + 0.05); g.connect(n.out);
    for (const f of [2750, 2960]) { const o = c.createOscillator(); o.frequency.setValueAtTime(f * 0.96, t); o.frequency.linearRampToValueAtTime(f, t + 0.05); o.connect(g); o.start(t); o.stop(t + len + 0.08); }
    trill.start(t); trill.stop(t + len + 0.08); t += len + 0.16;
  }
}
export function thud(n, f = 120, size = 0.5) {
  const c = n.ctx, t = c.currentTime + 0.005, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.4, t + 0.12);
  g.gain.setValueAtTime(size, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.17); o.connect(g); g.connect(n.out); o.start(t); o.stop(t + 0.2);
}
const live = () => on !== false && N && C.state === 'running';
// 0 = silent, about 0.3 between big moments, 0.6 in a highlight
export function level(v, secs = 0.8) { mood = v; if (!N) return; const g = N.out.gain, t = C.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v, t + secs); }
// The home crowd is louder. ours = the home side did it.
export const cheer = (ours, big = 1) => { if (live()) roar(N, ours ? { size: big, hold: 1.4, down: 3.6, hi: 1150 } : { size: big * 0.45, hold: 0.7, down: 2.4, hi: 980 }); };
export const groan = (size = 0.6) => { if (live()) roar(N, { size, up: 0.18, hold: 0.25, down: 1.5, lo: 520, hi: 330 }); };
export const swell = ours => { if (live()) roar(N, { size: ours ? 0.65 : 0.4, up: 1.1, hold: 0.8, down: 1.8, hi: 950 }); };
export const blow = b => { if (live()) whistle(N, b); };
export const boot = () => { if (live()) thud(N, 150, 0.55); };
export const hit = () => { if (live()) thud(N, 85, 0.6); };

// Hits the net, or comes back off the post.
export const net = () => { if (live()) thud(N, 210, 0.3); };

// What each moment of a highlight sounds like (marks from highlights.js). side = who the clip belongs to (0 = home).
export function clipSound(k, side) {
  const home = side === 0;
  if (k.kind === 'strike') { boot(); swell(home); }
  else if (k.kind === 'score') { if (k.kind2 === 'goal') { net(); cheer(home, 1.15); } else { cheer(home, k.kind2 === 'two' ? 0.85 : 0.55); blow([0.18]); } }
  else if (k.kind === 'wide') home ? groan(0.6) : cheer(true, 0.45);
  else if (k.kind === 'save') { hit(); home ? groan(0.9) : cheer(true, 0.8); }
  else if (k.kind === 'turn') { hit(); cheer(home, 0.5); }
  else if (k.kind === 'card') { blow([0.5]); home ? groan(0.7) : cheer(true, 0.4); }
}
// The same for a line of commentary, when no clip is shown.
export function lineSound(e) {
  const home = e.side === 0;
  if (e.type === 'ht' || e.type === 'eth' || e.type === 'et') blow([0.3, 0.8]);
  else if (e.type === 'ft') blow([0.3, 0.3, 0.9]);
  else if (e.type === 'goal') cheer(home, 1.15);
  else if (['two', 'free2'].includes(e.type)) cheer(home, 0.85);
  else if (['point', 'free', 'freefar'].includes(e.type)) cheer(home, 0.5);
  else if (['wide', 'wide2', 'freewide'].includes(e.type)) home ? groan(0.5) : cheer(true, 0.35);
  else if (e.type === 'save') home ? groan(0.8) : cheer(true, 0.6);
  else if (['black', 'red', 'penalty'].includes(e.type)) blow([0.5]);
}
// The words that flash up in Be a player. home: whether the good thing happened to the home side.
export function bigSound(txt, home) {
  if (txt === 'Goal') { net(); cheer(home, 1.15); } else if (txt === 'Two points') cheer(home, 0.85); else if (txt === 'Point') cheer(home, 0.55);
  else if (/^They score/.test(txt)) cheer(home, 0.6); else if (/wide|post|saved|blocked/i.test(txt)) groan(0.6); else hit();
}
export const button = () => `<button class="snd" data-act="sound" data-p="sound" aria-pressed="${soundOn()}" aria-label="Crowd sound"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path class="wave" d="M15 9a4 4 0 010 6M17.5 6.5a7.5 7.5 0 010 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path class="mute" d="M15.5 9.5l5 5M20.5 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>`;
