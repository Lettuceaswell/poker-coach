// Gauge v11-leaks, claim L4 (one button): always-fold, always-call and always-bet players never close either new id
// (club-post-big-hand-check, club-post-river-call).   node tools/score/v11-leaks/onebutton-test.js   (exit 0/1, ~40 s)
//   1. The 10,000-run rule of tools/heal/constant-policy-test.js: seeded runs of the real judge() (leakstate.js, the one-button
//      gate included), 200 chances each, checked after every chance: 10,000 runs for each button on each new id, spread evenly
//      over five answer mixes the
//      id can have (big-hand-check: the answer is "bet" 50% to 95% of the time; river-call: "fold" 30% to 80%, the rest call).
//      The mixes measured on the real answer engine sit inside these ranges (naming-results.json: printed below when present).
//   2. The same players through the real recorder (club-post.js recordDecision, real classifier, real options grading): 60 days,
//      24 spots a day, half of them the two new types. No close, no "fine", never ahead of the one-button baseline.
//   3. A player who learns (wrong 60% of the time, then right) does close each new id when the answer is not one button.
//   --engine   also plays the three one-button players on real engine hands with the real answer engine (sim-lib.mjs; about
//              10 minutes on 3 cores) and requires that neither new id ever closed.
//   RUNS=2000  fewer seeded runs (default 10000; about 2 minutes).
import fs from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
if (!isMainThread) { const { playRun } = await import('./sim-lib.mjs'); parentPort.postMessage(playRun(workerData)); }
else {
class Mem { constructor() { this.m = new Map(); } get length() { return this.m.size; } key(i) { return [...this.m.keys()][i] ?? null; } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } clear() { this.m.clear(); } }
Object.defineProperty(globalThis, 'localStorage', { value: new Mem(), configurable: true, writable: true }); globalThis.addEventListener = () => {};
let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { console.log('  FAIL ' + m); fails++; } else if (process.env.V) console.log('  ok   ' + m); };
const CP = await import('../../../js/club-post.js'), L = await import('../../../js/club-post-leaks.js'), LS = await import('../../../js/leakstate.js');
const BIG = 'club-post-big-hand-check', RIV = 'club-post-river-call', NEW = L.NEW_IDS || [];
ok(NEW.includes(BIG) && NEW.includes(RIV) && L.RECORD_IDS.includes(BIG) && L.RECORD_IDS.includes(RIV), 'both new ids are record ids (judged, closable)');
const RUNS = +(process.env.RUNS || 10000);
// ---- 1. the seeded judge rule ----
{
  let sd = 20261215; const rr = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 2 ** 32; };
  // one chance of an id under an answer mix: which buttons are right there. big: bet with prob p, else check (fold = call = check).
  // river: fold with prob p, else call (a raise answer is withheld by the trust gate, so "bet" is never right).
  const polOf = (id, p) => { const u = rr() < p; return id === BIG ? { fold: !u, call: !u, bet: u } : { fold: u, call: !u, bet: false }; };
  const sim = (id, p, button, H = 200) => { let closed = 0;
    for (let r = 0; r < RUNS / 5; r++) { let seq = '';
      for (let t = 0; t < H; t++) { const pol = polOf(id, p); seq += LS.encode(!!pol[button], pol); if (seq.length >= 40 && LS.judge(seq, undefined, seq.length).closed) { closed++; break; } } }
    return closed; };
  const MIX = { [BIG]: [0.5, 0.65, 0.8, 0.9, 0.95], [RIV]: [0.3, 0.45, 0.6, 0.7, 0.8] };
  for (const id of [BIG, RIV]) for (const b of ['fold', 'call', 'bet']) {
    const cs = MIX[id].map(p => sim(id, p, b));
    ok(cs.every(c => c === 0), `${id}: always ${LS.polWord(b)} closes 0 of ${RUNS} runs (${RUNS / 5} at each answer mix: ${MIX[id].join(', ')}) — closes ${cs.join(', ')}`);
    console.log(`  ${id.replace('club-post-', '')}: always ${LS.polWord(b).padEnd(13)} ${RUNS} runs (5 mixes x ${RUNS / 5}) x 200 chances: ${cs.reduce((a, c) => a + c, 0)} closes`);
  }
  // a learner (first 20 at 40% right, then 92%) closes when one button is not already the answer
  const learn = (id, p) => { let closed = 0; const R2 = Math.min(RUNS, 2000);
    for (let r = 0; r < R2; r++) { let seq = ''; for (let t = 0; t < 120; t++) { const pol = polOf(id, p); seq += LS.encode(rr() < (t < 20 ? 0.4 : 0.92), pol); if (seq.length >= 40 && LS.judge(seq, undefined, seq.length).closed) { closed++; break; } } }
    return closed / R2; };
  const lb = learn(BIG, 0.65), lr = learn(RIV, 0.6), lb9 = learn(BIG, 0.9);
  ok(lb >= 0.5 && lr >= 0.5, `a learner closes within 100 chances: big-hand-check ${(100 * lb).toFixed(0)}% of runs (answer "bet" 65%), river-call ${(100 * lr).toFixed(0)}% (answer "fold" 60%)`);
  console.log(`  note: when the answer is "bet" 90% of the time, always-bet is within 10 points of perfect play, so the gate also holds a learner there: ${(100 * lb9).toFixed(0)}% close (see TYPES-NOTES.md)`);
}
// ---- 2. the real recorder ----
{
  const R = '23456789TJQKA'; const cd = (x) => R.indexOf(x[0]) * 4 + 'shdc'.indexOf(x[1]); const cds = (x) => x.split(' ').map(cd);
  const REG = { reg: 0.8, casual: 0.2 }; let seed = 1; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
  const opt = (k, bb) => ({ k, bb, lo: bb - 0.4, hi: bb + 0.4 });
  function spot() {
    const u = rnd(), gap = () => 3 + 6 * rnd();
    if (u < 0.25) { const pick = rnd() < 0.7 ? 'bet:7' : 'check'; return { facing: false, rec: { street: rnd() < 0.5 ? 'river' : 'turn', facing: false, need: null, pot: 14, players: 2, hero: cds('7h 7c'), board: cds('Ks 7d 2c 9h 4s').slice(0, 5), br: { pick, opts: ['check', 'bet:7', 'bet:14'].map(k => opt(k, k === pick ? 0 : -gap())), bettor: null, live: [1], posterior: { 1: REG } } } }; }
    if (u < 0.5) { const pick = rnd() < 0.55 ? 'fold' : 'call'; return { facing: true, rec: { street: 'river', facing: true, need: 0.28, pot: 20, players: 2, hero: cds('Kh Qc'), board: cds('Ks 7d 2c 9h 4s'), br: { pick, opts: ['fold', 'call', 'raise:12'].map(k => opt(k, k === pick ? 0 : -gap())), bettor: 1, live: [1], posterior: { 1: REG } } } }; }
    const v = rnd(), pick = v < 0.55 ? 'fold' : v < 0.9 ? 'call' : 'raise:12';
    return { facing: true, rec: { street: 'flop', facing: true, need: 0.3, pot: 20, players: 2, hero: cds('Ah Qc'), board: cds('Ks 7d 2c'), br: { pick, opts: ['fold', 'call', 'raise:12'].map(k => opt(k, k === pick ? 0 : -gap())), bettor: 1, live: [1], posterior: { 1: REG } } } };
  }
  const finish = (s, chosen) => { const r = { ...s.rec, mode: 'clubwpt', answerKind: 'table', br: { ...s.rec.br } }; if (r.street === 'turn') r.board = r.board.slice(0, 4);
    const pk = r.br.opts.find(o => o.k === r.br.pick), ch = r.br.opts.find(o => o.k === chosen);
    Object.assign(r.br, { chosen, chosenBB: ch.bb, bestBB: pk.bb, lossBB: +(pk.bb - ch.bb).toFixed(2), pickLo: pk.lo, chosenHi: ch.hi, close: false }); r.postLeak = L.bookOf(r); return r; };
  const PLAYERS = { fold: (s) => (s.facing ? 'fold' : 'check'), call: (s) => (s.facing ? 'call' : 'check'), bet: (s) => (s.facing ? 'raise:12' : 'bet:7') };
  const run = (choose) => { localStorage.clear(); CP.reset(); CP.setPoolCheck({ hash: 'h', inBand: true }, 'h'); CP.setHandCount(() => 14400); seed = 4242; let day = 0; const real = Date.now; Date.now = () => 1_800_000_000_000 + day * 864e5;
    const res = { closed: new Set(), fine: new Set(), beat: new Set(), booked: {}, hab: new Set() };
    for (day = 1; day <= 60; day++) { for (let i = 0; i < 24; i++) { const s = spot(), r = finish(s, choose(s, day)); CP.recordDecision(r); res.booked[r.postLeak] = (res.booked[r.postLeak] || 0) + 1; }
      for (const [k, v] of Object.entries(JSON.parse(localStorage.getItem(CP.STATE_KEY) || '{}').habits || {})) if (v.state === 'closed') res.hab.add(k);
      for (const id of [BIG, RIV]) { if (CP.closed().includes(id)) res.closed.add(id); const c = CP.chances(id); if (c.state === 'fine') res.fine.add(id); if (c.gate && c.gate.ok && c.gate.base && c.gate.you.n >= 20) res.beat.add(id); } }
    Date.now = real; return res; };
  for (const [name, f] of Object.entries(PLAYERS)) { const r = run(f);
    ok(r.booked[BIG] > 200 && r.booked[RIV] > 200, `always ${name}: the recorder books both new types (${r.booked[BIG]} + ${r.booked[RIV]} chances)`);
    // big-hand-check may read "not a leak" for always-bet: betting every very strong hand is the right play there (see club-post.js chances); it still never closes
    if (name === 'bet') r.fine.delete(BIG);
    ok(!r.hab.size, `always ${name}: no habit closes either${r.hab.size ? ' — ' + [...r.hab] : ''}`);
    ok(!r.closed.size && !r.fine.size && !r.beat.size, `always ${name} through the real recorder, 60 days: neither new id closes, reads "not a leak" or beats one button${r.closed.size ? ' — closed ' + [...r.closed] : ''}${r.fine.size ? ' — fine ' + [...r.fine] : ''}${r.beat.size ? ' — beat ' + [...r.beat] : ''}`); }
  const learner = run((s, day) => { const err = Math.max(0.03, 0.6 - 0.57 * (day - 1) / 29), ks = s.rec.br.opts.map(o => o.k); if (rnd() >= err) return s.rec.br.pick; const o = ks.filter(k => k !== s.rec.br.pick); return o[Math.floor(rnd() * o.length)]; });
  ok(learner.closed.has(BIG) && learner.closed.has(RIV), `a learning player closes both new ids through the real recorder (${[...learner.closed].join(', ') || 'none'})`);
}
// ---- the measured mixes (real answer engine), when the naming run has been made ----
try {
  const N = JSON.parse(fs.readFileSync(new URL('./naming-results.json', import.meta.url), 'utf8')).runs, tot = { [BIG]: { n: 0, fold: 0, call: 0, bet: 0 }, [RIV]: { n: 0, fold: 0, call: 0, bet: 0 } };
  for (const r of N) for (const id of [BIG, RIV]) { const o = r.ids[id] && r.ids[id].oneButton; if (o) for (const k of ['n', 'fold', 'call', 'bet']) tot[id][k] += o[k]; }
  for (const id of [BIG, RIV]) if (tot[id].n) console.log(`  measured on the real answer engine (${N.length} runs, ${tot[id].n} chances of ${id.replace('club-post-', '')}): one button right — check or fold ${(100 * tot[id].fold / tot[id].n).toFixed(0)}%, check or call ${(100 * tot[id].call / tot[id].n).toFixed(0)}%, bet or raise ${(100 * tot[id].bet / tot[id].n).toFixed(0)}%`);
} catch { console.log('  (no naming-results.json yet: run naming-test.js for the measured answer mixes)'); }
// ---- --engine: the three one-button players on real engine hands ----
if (process.argv.includes('--engine')) {
  const runs = await Promise.all(['fold', 'call', 'bet'].map(p => new Promise((res, rej) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { player: p, seed: 201, minGraded: +(process.env.GRADED || 300), samples: 300 } }); w.on('message', res); w.on('error', rej); })));
  for (const r of runs) { const hit = r.closedEver.filter(id => NEW.includes(id)), st = NEW.map(id => `${id.replace('club-post-', '')} ${r.ids[id] ? r.ids[id].state + ' n ' + r.ids[id].n : 'no chance'}`).join(', ');
    ok(!hit.length && !(r.habitsClosed || []).length && NEW.every(id => !r.ids[id] || r.ids[id].state !== 'fine' || (id === BIG && r.player === 'bet')), `real engine, always ${r.player}: ${r.graded} graded decisions, neither new id closed or read "not a leak" (${st}); closed ever: ${r.closedEver.join(', ') || 'none'}`);
    console.log(`  real engine, always ${r.player}: ${r.graded} graded in ${r.hands} hands · ${st} · closed ever: ${r.closedEver.join(', ') || 'none'}`); }
}
console.log(fails ? `onebutton-test: FAIL (${fails} of ${n})` : `onebutton-test: all ${n} checks passed (L4: one-button players close neither new id; ${RUNS} seeded runs per button and id; the real recorder; a learner closes both)`);
process.exit(fails ? 1 : 0);
}
