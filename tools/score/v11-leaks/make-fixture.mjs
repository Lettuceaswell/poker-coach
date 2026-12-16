// Gauge v11-leaks, claim L5/L6 fixture: a rules-2 record written by the code BEFORE the change, plus what its screens said.
//   git archive origin/main js | tar -x -C /tmp/main && node tools/score/v11-leaks/make-fixture.mjs /tmp/main/js
// (the argument is a js/ folder at the rules-2 commit; the script refuses to run on rules 3). Writes fixture-rules2.json:
//   stores    every localStorage key after 520 seeded hands (the first 150 no longer stored: "hands that are gone")
//   expected  what the old code showed: stage.js FAMILIES, families(), getStage(), the climb strip's "Leaks fixed N of 7"
//   tags      per stored decision (hand no -> index -> 'big' | 'river' | ''): which of other's spots the new types must claim
// Deterministic (seeded, fixed clock). The fixture is committed; migrate-test.js reads it.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
class Mem { constructor() { this.m = new Map(); } get length() { return this.m.size; } key(i) { return [...this.m.keys()][i] ?? null; } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } clear() { this.m.clear(); } }
Object.defineProperty(globalThis, 'localStorage', { value: new Mem(), configurable: true, writable: true }); globalThis.addEventListener = () => {};
const dir = process.argv[2]; if (!dir) { console.log('usage: make-fixture.mjs <js folder at the rules-2 commit>'); process.exit(1); }
const imp = (f) => import(pathToFileURL(path.resolve(dir, f)).href);
let now = 1_795_000_000_000; Date.now = () => now;
localStorage.setItem('poker-coach-v1', JSON.stringify({ settings: { table: 'clubwpt', seats: 8 } }));
const CP = await imp('club-post.js'), L = await imp('club-post-leaks.js'), CLUB = await imp('club-store.js'), ST = await imp('stage.js'), HM = await imp('club-home.js');
if (CP.RULES !== 2) { console.log('this folder is not at rules 2 (RULES = ' + CP.RULES + ')'); process.exit(1); }
CP.setPoolCheck({ hash: 'h', inBand: true }, 'h');
const R = '23456789TJQKA'; const cd = (s) => R.indexOf(s[0]) * 4 + 'shdc'.indexOf(s[1]); const cds = (s) => s.split(' ').map(cd);
const REG = { reg: 0.8, casual: 0.2 }, STAT = { casual: 0.1, fish: 0.5, bigfish: 0.4 }, MAN = { maniac: 0.8, reg: 0.2 }, PAS = { casual: 0.5, fish: 0.4, reg: 0.1 };
let seed = 20261215; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const F = 'Ks 7d 2c', T = F + ' 9h', RV = T + ' 4s';
// [weight, tag, template]. tag: 'big' / 'river' = spots that sit in "other spots" under rules 2 and belong to a new type under rules 3
const S = (street, facing, hero, board, players, post, need = 0.28) => ({ street, facing, need: facing ? need : null, pot: 20, players, hero: cds(hero), board: cds(board),
  br: { bettor: facing ? 1 : null, live: players === 2 ? [1] : [1, 2], posterior: players === 2 ? { 1: post } : { 1: post, 2: REG } } });
const SPOTS = [
  [8, '', S('flop', true, 'Ah Qc', F, 2, REG)],                  // nothing, facing a flop bet
  [6, '', S('flop', true, 'Jh Th', 'Kh 7h 2c', 2, REG)],         // a flush draw
  [6, '', S('turn', true, '7h 6c', T, 2, REG)],                  // second pair
  [5, '', S('turn', true, 'Kh Qc', T, 2, REG)],                  // top pair, a big bet
  [3, '', S('flop', true, '7h 7c', F, 2, REG)],                  // a set facing a bet
  [8, '', S('flop', false, 'Kh Ac', F, 2, REG)],                 // thin value
  [3, '', S('flop', false, 'Ah Qc', F, 3, REG)],                 // multiway flop
  [4, '', S('turn', false, 'Ah Qc', T, 2, STAT)],                // no pair, a calling station
  [4, '', S('turn', true, 'Kh Qc', T, 2, MAN)],                  // a maniac bets into his pair
  [3, '', S('river', false, 'Kh Qc', RV, 3, REG)],               // one pair multiway
  [2, '', S('river', true, '7h 6c', RV, 2, PAS, 0.36)],          // a big river bet from a passive player
  [5, 'big', S('river', false, '7h 7c', RV, 2, REG)],            // other -> big-hand-check
  [2, 'big', S('flop', false, '7h 7c', F, 3, REG)],              // other -> big-hand-check (multiway)
  [5, 'river', S('river', true, 'Kh Qc', RV, 2, REG)],           // other -> river-call
  [2, 'river', S('river', true, '7h 6c', RV, 2, REG)],           // other -> river-call (a weak pair)
  [3, '', S('river', true, '7h 7c', RV, 2, REG)],                // other, stays: a very strong hand facing a river bet
  [3, '', S('river', true, 'Ah Qc', RV, 2, REG)],                // other, stays: no pair facing a river bet
];
const TOT = SPOTS.reduce((a, s) => a + s[0], 0);
const opt = (k, bb) => ({ k, bb: +bb.toFixed(2), lo: +(bb - 0.4).toFixed(2), hi: +(bb + 0.4).toFixed(2) });
function decision(hand) {
  let u = rnd() * TOT, sp = SPOTS[SPOTS.length - 1]; for (const s of SPOTS) { u -= s[0]; if (u < 0) { sp = s; break; } }
  const [, tag, tpl] = sp, keys = tpl.facing ? ['fold', 'call', 'raise:12'] : ['check', 'bet:7'];
  const v = rnd(), pick = tpl.facing ? (v < 0.45 ? 'fold' : v < 0.85 ? 'call' : 'raise:12') : (v < 0.5 ? 'check' : 'bet:7');
  const opts = keys.map(k => opt(k, k === pick ? 0 : -(3 + 6 * rnd())));
  // he improves: 55% wrong in the first 120 hands, 4% after (so thin-value can close); a wrong pick is a random other option
  const err = hand < 120 ? 0.55 : 0.04, others = keys.filter(k => k !== pick);
  const chosen = rnd() < err ? others[Math.floor(rnd() * others.length)] : pick;
  const r = { ...tpl, mode: 'clubwpt', answerKind: 'table', chosen: chosen === 'fold' ? 'f' : /^(bet|raise)/.test(chosen) ? 'r' : 'c', br: { ...tpl.br, pick, opts, pot: tpl.pot } };
  const pk = opts.find(o => o.k === pick), ch = opts.find(o => o.k === chosen);
  Object.assign(r.br, { chosen, chosenBB: ch.bb, bestBB: pk.bb, lossBB: +(pk.bb - ch.bb).toFixed(2), pickLo: pk.lo, chosenHi: ch.hi, close: false });
  r.hclass = L.handClassOf(r.hero, r.board); r.postLeak = L.bookOf(r);
  return { r, tag };
}
const HANDS = 520, GONE = 150, tags = {}, gone = { other: 0, big: 0, river: 0 };
const cs = CLUB.load();
for (let h = 1; h <= HANDS; h++) {
  now += 60_000;
  const hand = { no: h, t: now, mode: 'clubwpt', bb: 10, net: Math.round((rnd() - 0.45) * 300), decisions: [] }, k = 1 + (rnd() < 0.5 ? 1 : 0), tg = [];
  for (let i = 0; i < k; i++) { const { r, tag } = decision(h); CP.recordDecision(r, now); hand.decisions.push(r); tg.push(tag); if (h <= GONE && r.postLeak === L.OTHER) { gone.other++; if (tag) gone[tag]++; } }
  if (h > GONE) { cs.hands.push(hand); tags[h] = tg; } // the first GONE hands left the store: their chances stay in the record only
}
CLUB.persist();
CP.evaluate(); for (const id of CP.closed()) CP.markShown(id);
const fams = ST.families(), st = ST.getStage();
const strip = HM.climbHTML({ stage: st.stage, name: st.name, next: st.next, of: fams.length, fixed: fams.filter(f => f.closed).length, closedList: [] });
const expected = { FAMILIES: ST.FAMILIES, families: fams.map(f => ({ fam: f.fam, ids: f.ids, closed: f.closed, positive: f.positive, skill: f.skill })), stage: st.stage, inp: { closed: st.inp.closed, skillFams: st.inp.skillFams },
  fixedLine: (/<div class="cl-fixed"[^>]*>.*?<\/div>/.exec(strip) || [''])[0], closed: CP.closed(), ranked: CP.rankedLeaks().map(l => l.id), gone };
const stores = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); stores[k] = localStorage.getItem(k); }
fs.writeFileSync(new URL('./fixture-rules2.json', import.meta.url), JSON.stringify({ made: 'origin/main rules 2 (make-fixture.mjs, seed 20261215)', hands: HANDS, gone: GONE, stores, expected, tags }));
const ids = CP.data().ids;
console.log('fixture written:', Object.entries(ids).map(([k, x]) => `${k.replace('club-post-', '')} ${x.n}/${x.m}`).join(' · '));
console.log('closed:', expected.closed.join(', ') || 'none', '· stage', expected.stage, '·', expected.fixedLine.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(), '· gone other', JSON.stringify(gone));
