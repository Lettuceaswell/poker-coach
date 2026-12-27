// HEAL W2-CLIMB: synthetic profiles for the stage shots and stage-test, built from the swarm's veteran-closed profile (after the
// app's own rules-v2 migration), by editing the stores the stage reads. Labelled synthetic; never used as real play data.
//   synth-close   = veteran-closed + 40 new right answers on "thin value" that beat one button (the leak closes; moment unseen).
//                   Results untouched: still clearly losing -> stage 1 with a fix.
//   synth-stage2  = veteran-closed with every hand's result flipped (winning), no close -> stage 2 (485 hands, not losing).
//   synth-stage3  = synth-stage2 + the thin-value close (seen) + 20 right answers on "bluffing stations" -> stage 3.
// KIT_ORIGIN=http://127.0.0.1:<port> node heal/W2-CLIMB/tools/build-profiles.mjs
import fs from 'fs'; import path from 'path';
import { openApp, sleep } from '../../../tester-swarm/kit/kit.mjs';
const here = path.dirname(new URL(import.meta.url).pathname), out = path.join(here, '../profiles');
const src = path.join(here, '../../../tester-swarm/kit/profiles/veteran-closed.json');
export async function build(name, { flip = false, close = false, seen = false, station = false, exams = 0 }) {
  const app = await openApp({ profile: src }); await sleep(900);
  await app.page.evaluate(async ({ flip, close, seen, station, exams }) => {
    const CP = await import('./js/club-post.js'); CP.evaluate();
    const s = JSON.parse(localStorage.getItem(CP.KEY));
    const add = (id, chars) => { const L = s.ids[id]; L.n += chars.length; L.seq.l = (L.seq.l + chars).slice(-100); L.last = Date.now(); };
    // right answers where only one button is right, rotating, so pressing one button scores about half (the gate is honest)
    if (close) add('club-post-thin-value', Array.from({ length: 40 }, (_, i) => (i % 2 ? 'd' : 'j')).join(''));
    if (station) add('club-post-no-bluff-station', Array.from({ length: 20 }, (_, i) => (i % 2 ? 'd' : 'j')).join(''));
    localStorage.setItem(CP.KEY, JSON.stringify(s));
    if (flip) {
      const c = JSON.parse(localStorage.getItem('pc-club-v1')); for (const h of c.hands) if (typeof h.net === 'number') h.net = -h.net; localStorage.setItem('pc-club-v1', JSON.stringify(c));
      const l = JSON.parse(localStorage.getItem('pc-ledger-v1') || 'null'); if (l && l.retired) { for (const D of Object.values(l.retired.clubwpt || {})) D.net = -D.net; localStorage.setItem('pc-ledger-v1', JSON.stringify(l)); }
    }
    // GD-54: strong 8 days ago, then 5 right today: that is what closes a leak
    CP.reset(); const real = Date.now; if (close) Date.now = () => real() - 8 * 864e5; CP.evaluate(); Date.now = real;
    if (close) for (let i = 0; i < 5; i++) CP.laterCheck('club-post-thin-value', { src: 'today', right: true });
    if (seen) for (const id of CP.closed()) CP.markShown(id);
    if (exams) { // stamped weekly check-ups passing the first `exams` exams (js/exams.js), 2026-12-15: stage exits need them
      const st = (beat, per100, r, rd, t) => ({ ids: [], answers: [], stamp: { t, beat, per100, r, rd } }), w = {}, d = 864e5, now = Date.now();
      w['2026-W40'] = st(true, 900, 1300, 150, now - 40 * d); if (exams >= 2) { w['2026-W41'] = st(true, 390, 1460, 100, now - 33 * d); w['2026-W42'] = st(true, 390, 1460, 100, now - 26 * d); }
      localStorage.setItem('pc-checkup-v1', JSON.stringify({ v: 1, weeks: w }));
    }
  }, { flip, close, seen, station, exams });
  const dump = await app.page.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k !== '__swarm_seeded') o[k] = localStorage.getItem(k); } return o; });
  fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, name + '.json'), JSON.stringify(dump));
  const st = await (async () => { const a2 = await openApp({ profile: path.join(out, name + '.json') }); await sleep(900); const r = await a2.page.evaluate(() => { const g = window.__poker.stage.get(); return { stage: g.stage, inp: { hands: g.inp.hands, closed: g.inp.closed, skillFams: g.inp.skillFams, wr: g.inp.wr && [g.inp.wr.per100, g.inp.wr.lo, g.inp.wr.hi] } }; }); await a2.close(); return r; })();
  if (!process.env.QUIET) console.log(name, JSON.stringify(st), app.errors.length ? app.errors : '');
  await app.close();
  return st;
}
export const RECIPES = { 'synth-close': { close: true }, 'synth-stage2': { flip: true, exams: 1 }, 'synth-stage3': { flip: true, close: true, seen: true, station: true, exams: 2 } };
export const profilePath = (name) => path.join(out, name + '.json');
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) for (const [n, r] of Object.entries(RECIPES)) await build(n, r);
