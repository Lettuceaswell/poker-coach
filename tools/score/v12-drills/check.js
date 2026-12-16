// Gauge v12-drills (claims.md D1-D8, D10): the data, plan and meta claims.   node tools/score/v12-drills/check.js [--part data|plan|meta]
// D9 (the named tests) are run by hand: run8-drills-test, heal/stage-test, heal/ledger-test, v11-leaks/migrate-test. Exit 0/1.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { execFileSync } from 'node:child_process';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
class Mem { constructor() { this.m = new Map(); } get length() { return this.m.size; } key(i) { return [...this.m.keys()][i] ?? null; } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } clear() { this.m.clear(); } }
Object.defineProperty(globalThis, 'localStorage', { value: new Mem(), configurable: true, writable: true }); globalThis.addEventListener = () => {};
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; }, part = arg('--part', 'all');
let bad = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
const BIG = 'club-post-big-hand-check', RIV = 'club-post-river-call';
const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/postflop-club-drills.json'), 'utf8'));
const L = await import('../../../js/club-post-leaks.js'), CP = await import('../../../js/club-post.js'), CLUB = await import('../../../js/club-store.js'), LEDGER = await import('../../../js/ledger.js');
const kind = (k) => String(k || '').split(':')[0];
const flat = (s) => { const b = s.opts.map(o => o.bb); return Math.max(...b) - Math.min(...b) <= 0.5; };

if (part === 'all' || part === 'data') {
  const { MODEL } = await import('../../../js/postflop/poolbr.js'), { untrustedPick } = await import('../../../js/trust-gate.js');
  for (const id of [BIG, RIV]) {
    const S = D.spots.filter(s => s.leak === id), N = S.filter(s => !flat(s)), n = N.length, pct = (f) => (n ? 100 * N.filter(f).length / n : 0);
    ok(n >= 30, `D2 ${id}: ${S.length} priced spots, ${n} not flat (>= 30)`);
    const sides = id === BIG ? ['bet', 'check'] : ['call', 'fold'];
    for (const sd of sides) ok(pct(s => kind(s.pick) === sd) >= 30, `D3 ${id}: ${sd} is the answer on ${pct(s => kind(s.pick) === sd).toFixed(0)}% of the ${n} (>= 30%)`);
    if (id === RIV) ok(S.length > 0 && S.every(s => s.street === 'river' && s.toCall > 0 && s.nPlayers === 2), `D4 ${id}: all ${S.length} are river, facing a bet, heads-up`);
    else ok(S.length > 0 && S.every(s => s.toCall === 0 && s.hclass === 'monster'), `D4 ${id}: all ${S.length} have no bet to face and a very strong hand`);
    ok(S.length > 0 && S.every(s => !untrustedPick({ street: s.street, toCall: s.toCall, nPlayers: s.nPlayers, pick: s.pick, answer: s, reason: s.reason, hclass: s.hclass })), `D4 ${id}: none is withheld by the trust gate`);
    ok(S.length > 0 && S.every(s => s.line && s.line.length > 10 && s.opts.length >= 2 && s.opts.every(o => Number.isFinite(o.bb) && o.lo <= o.bb + 1e-6 && o.hi >= o.bb - 1e-6) && s.reason && s.opts.some(o => o.key === s.pick && o.bb >= Math.max(...s.opts.map(x => x.bb)) - 1e-9 - (s.safer ? 1 : 0)) && L.leakOfPost !== undefined), `D5 ${id}: line, options with intervals, pick is a best row, reason`);
  }
  ok(D.model === MODEL, `D5 model hash is the live model (${D.model})`);
  let r = ''; try { r = execFileSync('node', ['tools/heal/data-invariant-test.js'], { cwd: ROOT, encoding: 'utf8', timeout: 600000 }); ok(true, 'D5 data-invariant-test passes'); } catch (e) { ok(false, 'D5 data-invariant-test: ' + String(e.stdout || e.message).split('\n').filter(x => /FAIL/.test(x)).slice(0, 3).join(' | ')); }
}

if (part === 'all' || part === 'plan') {
  const R = '23456789TJQKA'; const cd = (x) => R.indexOf(x[0]) * 4 + 'shdc'.indexOf(x[1]); const cds = (x) => x.split(' ').map(cd);
  const REG = { reg: 0.8, casual: 0.2 };
  let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
  let now = 1_796_000_000_000; Date.now = () => now;
  const mk = (kn, chosenOf) => { // same planted decisions as migrate-test: kn = big | river | ft
    const facing = kn !== 'big', keys = facing ? ['fold', 'call', 'raise:12'] : ['check', 'bet:7'];
    const v = rnd(), pick = kn === 'big' ? (v < 0.6 ? 'bet:7' : 'check') : (v < 0.55 ? 'fold' : 'call');
    const opts = keys.map(k => ({ k, bb: k === pick ? 0 : -(4 + 4 * rnd()) })).map(o => ({ ...o, lo: o.bb - 0.4, hi: o.bb + 0.4 }));
    const base = kn === 'big' ? { street: 'river', hero: cds('7h 7c'), board: cds('Ks 7d 2c 9h 4s') } : kn === 'river' ? { street: 'river', hero: cds('Kh Qc'), board: cds('Ks 7d 2c 9h 4s') } : { street: 'flop', hero: cds('Jh Th'), board: cds('Kh 7h 2c') };
    const r = { ...base, facing, need: facing ? 0.28 : null, pot: 20, players: 2, mode: 'clubwpt', answerKind: 'table', br: { pick, opts, pot: 20, bettor: facing ? 1 : null, live: [1], posterior: { 1: REG } } };
    const chosen = chosenOf(pick, keys), pk = opts.find(o => o.k === pick), ch = opts.find(o => o.k === chosen);
    Object.assign(r.br, { chosen, chosenBB: ch.bb, bestBB: pk.bb, lossBB: +(pk.bb - ch.bb).toFixed(2), pickLo: pk.lo, chosenHi: ch.hi, close: false });
    r.hclass = L.handClassOf(r.hero, r.board); r.postLeak = L.bookOf(r); return r;
  };
  const mul = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const PD = await import('../../../js/club-post-drills.js'), SCH = await import('../../../js/schedule.js');
  for (const [kn, id, wrong, who] of [['big', BIG, 'check', 'slowplayer'], ['river', RIV, 'call', 'river-caller']]) {
    localStorage.clear(); CLUB.reset(); CP.reset(); LEDGER.reset(); CP.setPoolCheck({ hash: 'h', inBand: true }, 'h'); CP.setHandCount(() => 500);
    for (let i = 0; i < 30; i++) CP.recordDecision(mk(kn, () => wrong), ++now);
    for (let i = 0; i < 12; i++) CP.recordDecision(mk('ft', (p) => (i < 6 ? 'call' : p)), ++now);
    const dt = CP.drillTop();
    ok(L.LEAK_IDS.includes(id) && dt && dt.id === id, `D1 ${who}: ${id} is drill-backed and drillTop() is ${dt && dt.id}`);
    const spots = D.spots, bad = [];
    for (const n of [12, 15, 20, 30]) for (let t = 0; t < 40; t++) {
      localStorage.removeItem(PD.KEY); // fresh schedule per run
      const plan = PD.planDay(spots, { topLeak: id, n, day: 20000 + t, rng: mul(1000 * n + t) }), posts = plan.slots.filter(s => s.kind === 'post'), k = posts.filter(s => s.spot.leak === id).length;
      if (!(k > posts.length / 2)) bad.push(`n${n}/${t}: ${k} of ${posts.length}`);
    }
    ok(!bad.length, `D7 ${who}: every Today set (12/15/20/30 items x 40 runs) holds more than half ${id}${bad.length ? ' - fails: ' + bad.slice(0, 4).join('; ') : ''}`);
  }
}

if (part === 'all' || part === 'meta') {
  const P = await import('../../../js/club-post-drills.js'), ST = await import('../../../js/stage.js');
  const w = (s) => s.split(/\s+/).filter(Boolean).length, sentences = (t) => t.split(/(?<=[.?!])\s+/).filter(Boolean);
  for (const id of [BIG, RIV]) {
    const h = P.HINTS[id];
    ok(h && h.idea && Array.isArray(h.steps) && h.steps.length === 3 && h.brief && h.min, `D6 ${id}: hint card has idea, 3 steps, brief, min`);
    const all = h ? [h.idea, ...h.steps, h.brief, h.min] : [];
    ok(all.length && all.every(t => sentences(t).every(x => w(x) <= 15)) && !all.some(t => /\b(EV|equity|MDF|node|range advantage|solver|GTO)\b/i.test(t)), `D6 ${id}: plain words (<= 15 words a sentence, no jargon)`);
  }
  const spec = fs.readFileSync(path.join(ROOT, 'SPEC.md'), 'utf8'), line = spec.split('\n').find(l => /^.{0,6}v12-drills stage decision/i.test(l)) || '';
  const nine = /exits: nine/i.test(line); // claims.md ruling 'D8 reading'
  ok(!!line, 'D8 SPEC.md records the v12-drills stage decision');
  ok(nine ? ST.FAMILIES.length === 9 : ST.FAMILIES.length === 7, `D8 the code follows the decision (FAMILIES ${ST.FAMILIES.length}, decision ${nine ? 'nine' : 'old seven'})`);
  let diff = 'x'; try { diff = execFileSync('git', ['diff', '--stat', 'origin/main', '--', 'js/exams.js'], { cwd: ROOT, encoding: 'utf8' }); } catch (e) { diff = 'git failed'; }
  ok(diff.trim() === '', 'D10 js/exams.js untouched against origin/main');
  const sw = (b) => (/CACHE\s*=\s*['"]([^'"]+)/.exec(b) || [])[1];
  let swNow = '', swMain = ''; try { swNow = sw(fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8')); swMain = sw(execFileSync('git', ['show', 'origin/main:sw.js'], { cwd: ROOT, encoding: 'utf8' })); } catch (e) { /* */ }
  /* ruling 2026-12-16: the CACHE guard held for the lane only; later ships bump CACHE, so it is reported, not failed */ console.log(`note D10 sw.js CACHE ${swNow} (main ${swMain}), lane-time guard retired`);
}
console.log(bad ? `v12-drills check: ${bad} FAILED` : 'v12-drills check: all passed'); process.exit(bad ? 1 : 0);
