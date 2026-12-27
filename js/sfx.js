// v118 sound + haptics for earned beats only (ROADMAP F.2; dopamine audit: congruence, proportion).
// Synthesised with WebAudio, no files. Small win = small sound; passing a rival = the one fanfare.
// Off in Settings (Sound: On/Off) silences both sound and vibration. Never plays before a user gesture (browsers block it anyway).
let on = true, ctx = null;
/* iPhone WebAudio follows the ring/silent switch; 'playback' lets the earned beats through while Sound is On (Safari 16.4+). */
const session = () => { try { if (typeof navigator !== 'undefined' && navigator.audioSession) navigator.audioSession.type = on ? 'playback' : 'auto'; } catch { /* none */ } };
export const setOn = (v) => { on = v !== false; session(); syncMusic(); };
export const isOn = () => on;
function make() {
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
  try { if (!ctx) { ctx = new C(); ctx.addEventListener('statechange', syncMusic); } return ctx; } catch { return null; }
}
function ac() {
  if (!on || typeof window === 'undefined') return null;
  const c = make(); if (!c) return null;
  if (c.state !== 'running') { try { c.resume(); } catch { /* next tap */ } }
  return c;
}
/* v121 iPhone: Safari starts WebAudio only inside a tap. The sounds fire on timers (the count-up, the reveal),
   so the context is unlocked on every tap until it runs: resume + one silent sample. After the app returns from
   the background iOS leaves it 'interrupted', so the next tap unlocks it again. */
function unlock() {
  if (!on) return; const c = make(); if (!c || c.state === 'running') return;
  try { c.resume(); const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); } catch { /* none */ }
}
if (typeof window !== 'undefined') for (const ev of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(ev, unlock, { capture: true, passive: true });
/* iPhone has no navigator.vibrate. Safari 18 gives a haptic tick when a switch checkbox is toggled, so a hidden one
   stands in for a short buzz there (one tick, whatever the pattern). */
let sw = null;
function tick() {
  try {
    if (!sw) { const l = document.createElement('label'), i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); l.appendChild(i); l.addEventListener('click', (e) => e.stopPropagation()); /* never reaches the app's own click handlers */
      l.setAttribute('aria-hidden', 'true'); l.style.cssText = 'position:fixed;left:-99px;top:0;width:1px;height:1px;opacity:0;pointer-events:none'; document.body.appendChild(l); sw = l; }
    sw.click();
  } catch { /* none */ }
}
// one soft bell-ish note: sine + a quiet octave, fast attack, exponential decay
function note(c, f, at, dur = 0.18, vol = 0.12, type = 'sine') {
  const t = c.currentTime + at, g = c.createGain(), o = c.createOscillator(), o2 = c.createOscillator(), g2 = c.createGain();
  o.type = type; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 2; g2.gain.value = 0.25;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); o2.connect(g2); g2.connect(g); g.connect(c.destination); o.start(t); o2.start(t); o.stop(t + dur + 0.02); o2.stop(t + dur + 0.02);
}
const buzz = (p) => { if (!on) return; try { if (navigator.vibrate) navigator.vibrate(p); else tick(); } catch { /* none */ } };
const C5 = 523.25, E5 = 659.25, G5 = 783.99, C6 = 1046.5, E6 = 1318.5;
export const SOUNDS = {
  right: (c) => { note(c, E5, 0, 0.14, 0.09); note(c, G5, 0.07, 0.2, 0.09); buzz(12); }, // a right answer: two quick rising notes
  tick: (c, k = 0) => { note(c, 880 + 440 * k, 0, 0.05, 0.035, 'triangle'); }, // the count-up: pitch climbs with the number
  detent: (c) => { note(c, 660, 0, 0.035, 0.03, 'triangle'); buzz(6); }, // dragging a bet: one light tick per size (I-424)
  land: (c) => { note(c, G5, 0, 0.22, 0.1); buzz(18); }, // the number lands
  pass: (c) => { [C5, E5, G5, C6].forEach((f, i) => note(c, f, i * 0.09, 0.3, 0.11)); note(c, E6, 0.4, 0.6, 0.09); buzz([30, 50, 70]); }, // passed a rival
};
export function play(name, ...a) { const c = ac(); const f = SOUNDS[name]; if (!c || !f) return false; try { f(c, ...a); return true; } catch { return false; } }
/* Menu music (Levi's pick 2026-12-25: take 2a, "Jewel Bass", made locally with ACE-Step; tools/music/README.md).
   One loop under Home only: app.js says when Home is the top screen (wantMusic), Settings has Music On/Off, and
   Sound Off silences it too. It never makes the audio context itself, so nothing plays or downloads before a tap.
   The MP3 is padded, so the loop runs between stored points in WebAudio; an <audio loop> would leave a gap. */
const MUSIC = { file: '../audio/menu.mp3', start: 0.25, len: 41.142938, vol: 0.3 };
let musicOn = true, musicWant = false, mBuf = null, mLoad = null, mSrc = null, mGain = null;
export const setMusic = (v) => { musicOn = v !== false; syncMusic(); };
export const wantMusic = (v) => { musicWant = !!v; syncMusic(); };
function stopMusic() {
  if (!mSrc) return; const s = mSrc, g = mGain; mSrc = null; mGain = null;
  try { const t = ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.08); s.stop(t + 0.5); } catch { try { s.stop(); } catch { /* gone */ } }
}
function syncMusic() {
  const should = on && musicOn && musicWant && typeof document !== 'undefined' && !document.hidden;
  if (!should) { stopMusic(); return; }
  const c = ctx; if (mSrc || !c || c.state !== 'running') return; /* the first tap starts the context; its statechange calls back here */
  if (!mBuf) {
    if (!mLoad) mLoad = fetch(new URL(MUSIC.file, import.meta.url)).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
      .then(b => c.decodeAudioData(b)).then(b => { mBuf = b; syncMusic(); }).catch(() => { mLoad = null; });
    return;
  }
  try {
    const s = c.createBufferSource(), g = c.createGain(), t = c.currentTime;
    s.buffer = mBuf; s.loop = true; s.loopStart = MUSIC.start; s.loopEnd = MUSIC.start + MUSIC.len;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(MUSIC.vol, t + 1.2);
    s.connect(g); g.connect(c.destination); s.start(0, MUSIC.start); mSrc = s; mGain = g;
  } catch { /* next call tries again */ }
}
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', syncMusic);
export const __music = () => ({ playing: !!mSrc, loaded: !!mBuf, asked: !!mLoad });
export const __musicLoop = () => (mSrc ? { loop: mSrc.loop, loopStart: mSrc.loopStart, loopEnd: mSrc.loopEnd, duration: mSrc.buffer.duration } : null);
/* test hooks (tools/sfx-test.mjs) */
export const __state = () => (ctx ? ctx.state : null);
export const __suspend = () => (ctx ? ctx.suspend() : null);
