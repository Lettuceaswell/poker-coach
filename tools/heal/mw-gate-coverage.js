#!/usr/bin/env node
// How much of a ClubWPT hero's postflop play has a trusted (shown, graded) table answer, before and after gauge v10-mw's gate change.
// Seeded 8-seat ClubWPT hands, hero plays the 'reg' bot; at every hero postflop decision the engine answers on a quick budget and
// js/trust-gate.js judges the pick with the hand class (after) and without it (before = every multiway bet withheld).
//   node tools/heal/mw-gate-coverage.js [--hands 6000] [--seed 9950000]
import { Game } from '../../js/engine.js';
import { makeBot, decide } from '../../js/bots.js';
import { spotFromGame, brAnswer } from '../../js/postflop/poolbr.js';
import { handClassOf } from '../../js/club-post-leaks.js';
import { classify } from '../../js/handclass.js';
import { untrustedPick } from '../../js/trust-gate.js';
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : +process.argv[i + 1]; };
const HANDS = arg('hands', 6000), SEED = arg('seed', 9950000);
function mulberry32(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const T = { all: 0, mw: 0, heldBefore: 0, heldAfter: 0, mwHeldBefore: 0, mwHeldAfter: 0, opened: 0, potOpened: 0, mwMonsterNoBet: 0, openedRaise: 0, heldAfterRaise: 0 };
const why = {};
for (let h = 0; h < HANDS; h++) {
  const rng = mulberry32(SEED + h), g = new Game({ sb: 5, bb: 10, rng, rake: { pct: 0.05, capBB: 6 } }), taken = new Set();
  for (let i = 0; i < 8; i++) g.addPlayer({ ...makeBot(taken, rng, { pool: 'clubwpt' }), ...(i === 0 ? { persona: 'reg' } : {}), stack: 1000, isHero: i === 0 });
  g.startHand();
  let guard = 0;
  while (!g.handOver && guard++ < 250) {
    const s = g.toAct;
    if (s === 0 && g.street !== 'preflop' && g.players.filter(p => g.inHand(p)).length >= 2) {
      const spot = spotFromGame(g, 0), n = spot.live.length, hclass = handClassOf(spot.hero, spot.board);
      const r = brAnswer(spot, { seed: SEED + h, timeBudgetMs: 90, robust: false });
      const q = { street: spot.street, toCall: spot.toCall, nPlayers: n, pick: r.pick, answer: r };
      const before = untrustedPick(q), after = untrustedPick({ ...q, hclass });
      T.all++; if (n >= 3) T.mw++;
      if (before) { T.heldBefore++; if (n >= 3) T.mwHeldBefore++; const k = before + ' / ' + hclass + ' / ' + ((classify(spot.hero, spot.board) || {}).strength || '?'); why[k] = (why[k] || 0) + 1; }
      if (after) { if (String(r.pick).startsWith('raise')) T.heldAfterRaise++; T.heldAfter++; if (n >= 3) T.mwHeldAfter++; }
      if (before && !after) { if (String(r.pick).startsWith('raise')) T.openedRaise++; T.opened++; T.potOpened += spot.pot / spot.bb; }
      if (n >= 3 && hclass === 'monster' && !(spot.toCall > 0)) T.mwMonsterNoBet++;
    }
    const d = decide(g, s, rng); g.act(d.type, d.to);
  }
}
const pc = (a, b) => (b ? (100 * a / b).toFixed(1) + '%' : 'n/a');
console.log(`${HANDS} hands, ${T.all} hero postflop decisions, ${pc(T.mw, T.all)} with three or more players`);
console.log(`withheld before: ${pc(T.heldBefore, T.all)} of all, ${pc(T.mwHeldBefore, T.mw)} of multiway`);
console.log(`withheld after:  ${pc(T.heldAfter, T.all)} of all, ${pc(T.mwHeldAfter, T.mw)} of multiway`);
console.log(`opened: ${T.opened} decisions (${pc(T.opened, T.all)} of all, ${pc(T.opened, T.mw)} of multiway), mean pot ${(T.potOpened / Math.max(1, T.opened)).toFixed(1)} BB; a very strong hand checked to him multiway: ${T.mwMonsterNoBet}`);
console.log(`opened by a raise (v11-mwr): ${T.openedRaise}; withheld after that are raises: ${T.heldAfterRaise}`);
console.log('withheld before, by reason / hand class / strength:', JSON.stringify(why));
console.log('TOTALS ' + JSON.stringify({ hands: HANDS, all: T.all, mw: T.mw, heldBefore: T.heldBefore, heldAfter: T.heldAfter, mwHeldBefore: T.mwHeldBefore, mwHeldAfter: T.mwHeldAfter, opened: T.opened, openedRaise: T.openedRaise }));
