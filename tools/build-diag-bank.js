// Builds data/diag-bank.json: the hinge questions of the diagnostic cards (gauge v12-diag; SPEC "Diagnostic questions").
//   node tools/build-diag-bank.js            writes data/diag-bank.json
//   node tools/build-diag-bank.js --check    rebuilds in memory and fails when the stored file differs (nothing hand-edited)
// Every number in a question and its options is computed here, never typed: the bet formulas come from the Concepts cards (js/concepts.js
// M), the cards from the engine (js/cards.js evalHand, equity), the counts by running over the actual unseen cards. The given inputs
// (pot, bet fraction, cards) come from the Concepts pools (POTS, SIZES) or a seeded draw. Each wrong option is the answer of one named
// wrong rule (js/diag.js GAPS[gap].ms); the checker (tools/score/v12-diag/check.js) implements the same rules again, separately.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { M, SIZES, POTS } from '../js/concepts.js';
import { evalHand, category, equity, rankLabel, SUIT_GLYPH } from '../js/cards.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = path.join(ROOT, 'data/diag-bank.json');
export const SEED = 20261216, PER_GAP = 10, MC_SIMS = 20000;
const mulberry32 = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pc = (x) => Math.round(100 * x), f1 = (x) => String(Math.round(x * 10) / 10), r1 = (x) => Math.round(x * 10) / 10;
const card = (c) => rankLabel(c >> 2) + SUIT_GLYPH[c & 3], cards = (cs) => cs.map(card).join(' ');
const WORDS = [[1 / 4, 'a quarter of the pot'], [1 / 3, 'a third of the pot'], [1 / 2, 'half the pot'], [2 / 3, 'two thirds of the pot'], [3 / 4, 'three quarters of the pot']];
const wordsOf = (f) => WORDS.find(([x]) => Math.abs(x - f) < 1e-9)[1];
const FR = (from) => SIZES.filter(([x]) => WORDS.some(([w]) => Math.abs(w - x) < 1e-9) && from(x)).map(([x]) => x);
const shuffle = (a, rnd) => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const choices = (right, wrongs, fmt) => [{ label: fmt(right), n: right, ok: true }, ...Object.entries(wrongs).map(([m, n]) => ({ label: fmt(n), n, m }))];
const pctFmt = (n) => `${n} percent`;
const distinct = (right, wrongs) => new Set([right, ...Object.values(wrongs)]).size === 4;
const unseenOf = (cs) => { const u = new Set(cs), r = []; for (let c = 0; c < 52; c++) if (!u.has(c)) r.push(c); return r; };
const deck = (rnd, n, avoid = []) => { const pool = shuffle(unseenOf(avoid), rnd); return pool.slice(0, n); };

// A wrong option never equals a number the question prints (review 2026-12-16: someone who repeats a printed number must not land on a wrong rule).
// Only a rule defined as repeating a printed number is exempt (multiway: mw-same repeats the printed heads-up chance).
const echoes = (printed, wrongs, exempt = []) => Object.entries(wrongs).some(([m, n]) => !exempt.includes(m) && printed.some(x => Math.abs(x - n) < 1e-9));
// price and bluff: the answers depend on the bet fraction alone, so the pools give five different answers; each fraction is used `per` times
// (with different pots) in a shuffled order, so no answer repeats more than the pool forces.
const an = (n) => (/^(8|11|18)/.test(String(n)) ? 'an' : 'a'); /* "an 18 BB pot" */
const dec2 = (x) => String(Math.round(x * 100) / 100);
function perFraction(rnd, fr, per, okSpot) {
  const out = [];
  for (const f of fr) { let n = 0; for (const P of shuffle(POTS, rnd)) { const s = { P, f, B: Math.round(P * f * 100) / 100 }; if (n < per && okSpot(s)) { out.push(s); n++; } } if (n < per) throw new Error('not enough spots for ' + f); }
  return shuffle(out, rnd);
}

// ---------- price and bluff: a pot and a bet from the Concepts pools ----------
function price(rnd) {
  const out = [], T = [
    (s) => `Villain bets ${f1(s.B)} BB into ${an(s.P)} ${s.P} BB pot. Ignore the rake. How often must your hand win for a call to break even?`,
    (s) => `The pot is ${s.P} BB. Villain bets ${wordsOf(s.f)}. Ignore the rake. What chance to win does a call need?`,
    (s) => `It is the turn. The pot is ${s.P} BB and he bets ${f1(s.B)} BB. Ignore the rake. What chance to win makes a call break even?`];
  const wr = (s) => ({ 'price-ratio': pc(s.B / s.P), 'price-left-out': pc(M.alpha(s.P, s.B)), 'price-defend': pc(M.mdf(s.P, s.B)) });
  for (const s of perFraction(rnd, FR((x) => x <= 0.75), 2, (s) => distinct(pc(M.potOdds(s.P, s.B)), wr(s)) && !echoes([s.P, s.B], wr(s)))) {
    const right = pc(M.potOdds(s.P, s.B)), wrongs = wr(s);
    const i = out.length;
    out.push({ id: `price-${i + 1}`, gap: 'price', given: { P: s.P, B: s.B, f: s.f }, q: T[i % 3](s), choices: choices(right, wrongs, pctFmt),
      explain: `The pot with his bet is ${f1(s.P + s.B)} BB. Your call makes it ${f1(s.P + 2 * s.B)} BB. ${f1(s.B)} ÷ ${f1(s.P + 2 * s.B)} = ${right} percent.` });
  }
  return out;
}
function bluff(rnd) {
  const out = [], T = [
    (s) => `On the river you bet ${f1(s.B)} BB into ${an(s.P)} ${s.P} BB pot with nothing. Ignore the rake. How often must he fold for your bet to break even?`,
    (s) => `It is the river and the pot is ${s.P} BB. You bluff ${wordsOf(s.f)}. Ignore the rake. How often must he fold for the bluff to break even?`,
    (s) => `On the river you bluff ${f1(s.B)} BB into ${s.P} BB. Ignore the rake. What fold rate makes the bluff break even?`];
  const wr = (s) => ({ 'bluff-flip': pc(M.mdf(s.P, s.B)), 'bluff-price': pc(M.potOdds(s.P, s.B)), 'bluff-ratio': pc(s.B / s.P) });
  for (const s of perFraction(rnd, FR((x) => x <= 0.75), 2, (s) => distinct(pc(M.alpha(s.P, s.B)), wr(s)) && !echoes([s.P, s.B], wr(s)))) {
    const right = pc(M.alpha(s.P, s.B)), wrongs = wr(s);
    const i = out.length;
    out.push({ id: `bluff-${i + 1}`, gap: 'bluff', given: { P: s.P, B: s.B, f: s.f }, q: T[i % 3](s), choices: choices(right, wrongs, pctFmt),
      explain: `If he folds, you win ${s.P} BB. If he calls, you lose ${f1(s.B)} BB. It breaks even when he folds ${f1(s.B)} ÷ ${f1(s.P + s.B)} = ${right} percent.` });
  }
  return out;
}

// ---------- outs: a flush draw sharing cards with a straight draw; the outs are found by testing every unseen card ----------
// a flush is read with the real suits; a straight is read with the suits taken away (the evaluator returns the flush for a card that makes both)
const noSuits = (cs) => cs.map((c, i) => (c >> 2) * 4 + (i % 4));
const makes = (seen, c, cats) => cats.includes(category(evalHand([...seen, c])));
function outsOf(hero, board) {
  const seen = [...hero, ...board], un = unseenOf(seen), F = un.filter(c => makes(seen, c, [5, 8])), S = un.filter(c => category(evalHand(noSuits([...seen, c]))) === 4);
  return { made: category(evalHand(seen)), F, S, both: F.filter(c => S.includes(c)), U: un.length, K: new Set([...F, ...S]).size, sOnly: S.filter(c => !F.includes(c)).length };
}
/* A flush draw sharing cards with a straight draw leaves only four shapes (open-ended or gutshot, flop or turn): K is 15 or 12 of 47 or 46, so the
   right answers are 32, 33 and 26 percent. Ten questions are spread over the four shapes as evenly as the shapes allow (3, 3, 2, 2); the suits and ranks differ. */
const OUTS_SHAPES = [['open', false], ['open', false], ['open', false], ['open', true], ['open', true], ['open', true], ['gut', false], ['gut', false], ['gut', true], ['gut', true]];
function drawOuts(rnd, kind, turn) {
  const s = Math.floor(rnd() * 4), t = (s + 1 + Math.floor(rnd() * 3)) % 4;
  const r = kind === 'open' ? 4 + Math.floor(rnd() * 8) : 5 + Math.floor(rnd() * 8); // open: ranks r, r-1 (hero), r-2, r-3 (board): ends r+1 and r-4. gut: r, r-2 (hero), r-3, r-4 (board): the gap r-1
  const lo = kind === 'open' ? r - 4 : r - 5, hi = r + 1, avoid = (b) => b >= lo && b <= hi;
  const blanks = Array.from({ length: 13 }, (_, b) => b).filter(b => !avoid(b));
  if (!blanks.length || r > 11) return null;
  const b = blanks[Math.floor(rnd() * blanks.length)], hero = kind === 'open' ? [r * 4 + s, (r - 1) * 4 + s] : [r * 4 + s, (r - 2) * 4 + s];
  const board = kind === 'open' ? [(r - 2) * 4 + s, (r - 3) * 4 + t, b * 4 + s] : [(r - 3) * 4 + s, (r - 4) * 4 + t, b * 4 + s];
  if (turn) { const tb = blanks[Math.floor(rnd() * blanks.length)], tu = (s + 1 + Math.floor(rnd() * 3)) % 4; board.push(tb * 4 + tu); }
  if (new Set([...hero, ...board]).size !== hero.length + board.length) return null;
  return { hero, board };
}
function outs(rnd) {
  const out = [], tried = new Set();
  for (const [kind, turn] of shuffle(OUTS_SHAPES, rnd)) {
    for (let k = 0; k < 400; k++) {
      const d = drawOuts(rnd, kind, turn); if (!d) continue;
      const { hero, board } = d, key = JSON.stringify([hero, board]); if (tried.has(key)) continue; tried.add(key);
      const o = outsOf(hero, board);
      if (o.made >= 4 || o.F.length < 8 || o.S.length < 4 || !o.both.length || o.K !== (kind === 'open' ? 15 : 12)) continue; /* the shape asked for: open-ended 15 cards, gutshot 12 */
      const right = pc(o.K / o.U), wrongs = { 'outs-suit': pc((13 + o.sOnly) / o.U), 'outs-twice': pc((o.F.length + o.S.length) / o.U), 'outs-times4': Math.min(99, 4 * o.K) };
      if (!distinct(right, wrongs)) continue;
      out.push({ id: `outs-${out.length + 1}`, gap: 'outs', given: { hero, board },
        q: `You hold ${cards(hero)}. The board is ${cards(board)}. You have a flush draw and a straight draw. How often does the next card finish a straight or a flush?`,
        choices: choices(right, wrongs, pctFmt),
        explain: `${o.F.length} cards make your flush. ${o.S.length} make your straight. ${o.both.length} do both, so count them once. ${o.K} of the ${o.U} cards you cannot see finish a hand: ${right} percent.` });
      break;
    }
  }
  return out;
}

// ---------- multiway: the engine's own estimate against n random hands (seeded, so the same numbers every build) ----------
function multiway(rnd) {
  const out = [], usedRight = new Set();
  for (let tries = 0; out.length < PER_GAP && tries < 600; tries++) {
    const c = deck(rnd, 5), hero = c.slice(0, 2), board = c.slice(2), n = 2 + (out.length % 3), seed = 1000 + 17 * out.length + tries;
    const quick = equity(hero, board, 1, 3000, mulberry32(seed));
    if (quick < 0.72 || quick > 0.94) continue;
    const E1 = equity(hero, board, 1, MC_SIMS, mulberry32(seed)), EN = equity(hero, board, n, MC_SIMS, mulberry32(seed + 1));
    const right = pc(EN), wrongs = { 'mw-same': pc(E1), 'mw-add': pc(1 - n * (1 - E1)), 'mw-share': pc(1 / (n + 1)) };
    if (!distinct(right, wrongs) || [right, ...Object.values(wrongs)].some(x => x < 1 || x > 99) || usedRight.has(right) || echoes([n, pc(E1)], wrongs, ['mw-same'])) continue;
    const near = [right, ...Object.values(wrongs)].sort((a, b) => a - b); if (near.some((x, i) => i && x - near[i - 1] < 3)) continue; // keep the four choices at least 3 points apart
    usedRight.add(right);
    out.push({ id: `multiway-${out.length + 1}`, gap: 'multiway', given: { hero, board, n, sims: MC_SIMS, seed },
      q: `You hold ${cards(hero)} on a flop of ${cards(board)}. Against one random hand you win about ${pc(E1)} percent. ${n} other players each hold a random hand. How often do you win now?`,
      choices: choices(right, wrongs, pctFmt),
      explain: `Each extra player is one more hand that can beat you. Against ${n} random hands you win about ${right} percent, down from ${pc(E1)} percent.` });
  }
  return out;
}

// ---------- range: how many ways he can hold two named ranks, counted over the cards neither in his hand nor on the board ----------
const PLURAL = { 9: 'jacks', 10: 'queens', 11: 'kings', 12: 'aces' }, NAME = { 9: 'J', 10: 'Q', 11: 'K', 12: 'A' };
/* How many ways: uX x uY with 2 to 4 cards of each rank left (not both 4: 16 is the range-dead answer; fewer than 2 would make one-rank equal one-hand or the right answer).
   That leaves five answers, 4, 6, 8, 9 and 12; the ten questions use each twice. The seen cards are placed to give the counts: (4 - uX) cards of the first rank, (4 - uY) of the second. */
const RANGE_PAIRS = { 4: [[2, 2]], 6: [[2, 3], [3, 2]], 8: [[2, 4], [4, 2]], 9: [[3, 3]], 12: [[3, 4], [4, 3]] };
function range(rnd) {
  const out = [], seen = new Set();
  for (const target of shuffle([4, 4, 6, 6, 8, 8, 9, 9, 12, 12], rnd)) {
    for (let tries = 0; tries < 2000; tries++) {
      const [wantX, wantY] = RANGE_PAIRS[target][Math.floor(rnd() * RANGE_PAIRS[target].length)], hi = 9 + Math.floor(rnd() * 4), lo = 9 + Math.floor(rnd() * 4); if (hi === lo) continue;
      const total = 5 + (tries % 2), suits = (r) => shuffle([0, 1, 2, 3], rnd), pool = [];
      for (const [r, want] of [[hi, wantX], [lo, wantY]]) pool.push(...suits(r).slice(0, 4 - want).map(su => r * 4 + su));
      const others = Array.from({ length: 13 }, (_, r) => r).filter(r => r !== hi && r !== lo);
      while (pool.length < total) { const c = others[Math.floor(rnd() * others.length)] * 4 + Math.floor(rnd() * 4); if (!pool.includes(c)) pool.push(c); }
      const c = shuffle(pool, rnd), hero = c.slice(0, 2), board = c.slice(2);
      const un = unseenOf([...hero, ...board]), uX = un.filter(x => (x >> 2) === hi).length, uY = un.filter(x => (x >> 2) === lo).length, right = uX * uY;
      if (right !== target) continue;
      const wrongs = { 'range-one-hand': 1, 'range-dead': 16, 'range-one-rank': uX }; if (!distinct(right, wrongs)) continue;
      const key = JSON.stringify([hero, board]); if (seen.has(key)) continue; seen.add(key);
      out.push({ id: `range-${out.length + 1}`, gap: 'range', given: { hero, board, ranks: [hi, lo] },
        q: `The board is ${cards(board)}. You hold ${cards(hero)}. How many ways can he hold ${NAME[hi]}-${NAME[lo]}, in any suits?`,
        choices: choices(right, wrongs, (n) => `${n} way${n === 1 ? '' : 's'}`),
        explain: `${uX} ${PLURAL[hi]} and ${uY} ${PLURAL[lo]} are left. Each one pairs with each other one: ${uX} × ${uY} = ${right} ways.` });
      break;
    }
  }
  return out;
}

// ---------- plan: how much of his stack goes in if he bets a fraction of the pot on every street and is called ----------
/* The plan pool is a quarter, two thirds and three quarters of the pot. A third (3 x the bet = the printed pot) and a half (3 x the bet = the flop and turn bets together)
   made a wrong option equal a printed number or another option. Every term is shown to a hundredth and the total is the sum of the terms shown, then the
   tenth the right option shows; a spot is used only when those two agree. */
const cents = (x) => Math.round(x * 100), tenth = (c) => Math.floor(c / 10 + 0.5) / 10;
function plan(rnd) {
  const out = [], S = 100, all = [];
  for (const P of POTS) for (const f of FR((x) => [1 / 4, 2 / 3, 3 / 4].some(y => Math.abs(y - x) < 1e-9))) {
    const b1 = P * f, pot1 = P + 2 * b1, b2 = f * pot1, pot2 = pot1 + 2 * b2, b3 = f * pot2, T = b1 + b2 + b3;
    if (T <= S) all.push({ P, f, b1, pot1, b2, pot2, b3, T });
  }
  for (const s of shuffle(all, rnd)) {
    if (out.length >= PER_GAP) break;
    const right = r1(s.T), wrongs = { 'plan-flat': r1(3 * s.b1), 'plan-one': r1(s.b1), 'plan-skip': r1(s.b1 + s.b2) };
    const sum = cents(s.b1) + cents(s.b2) + cents(s.b3);
    if (!distinct(right, wrongs) || echoes([s.P, S], wrongs) || tenth(sum) !== right) continue;
    const tail = sum === Math.round(right * 100) ? `${dec2(right)} BB.` : `${dec2(sum / 100)}, or ${dec2(right)} BB to the nearest tenth.`;
    out.push({ id: `plan-${out.length + 1}`, gap: 'plan', given: { P: s.P, S, f: s.f },
      q: `The flop pot is ${s.P} BB and you each have ${S} BB. You bet ${wordsOf(s.f)} on every street and he calls each time. How many BB have you put in by the river?`,
      choices: choices(right, wrongs, (n) => `${f1(n)} BB`),
      explain: `Flop bet ${dec2(s.b1)}, so the pot is now ${dec2(s.pot1)} BB. Turn bet ${dec2(s.b2)}, so the pot is now ${dec2(s.pot2)} BB. River bet ${dec2(s.b3)}. Together: ${dec2(s.b1)} + ${dec2(s.b2)} + ${dec2(s.b3)} = ${tail}` });
  }
  return out;
}

export function build() {
  const gens = { price, outs, multiway, bluff, range, plan }, gaps = {};
  for (const [g, fn] of Object.entries(gens)) gaps[g] = fn(mulberry32(SEED + Object.keys(gens).indexOf(g) * 101));
  return { v: 1, built: 'tools/build-diag-bank.js', seed: SEED, gaps };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const b = build(), text = JSON.stringify(b, null, 1) + '\n';
  if (process.argv.includes('--check')) { const same = fs.existsSync(OUT) && JSON.stringify(JSON.parse(fs.readFileSync(OUT, 'utf8'))) === JSON.stringify(b); console.log(same ? 'diag-bank.json is what build() makes' : 'diag-bank.json differs from build()'); process.exit(same ? 0 : 1); }
  fs.writeFileSync(OUT, text);
  console.log('wrote data/diag-bank.json: ' + Object.entries(b.gaps).map(([g, q]) => `${g} ${q.length}`).join(', '));
}
