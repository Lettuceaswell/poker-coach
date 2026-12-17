// Concepts: keep the building blocks of GTO theory in memory (design notes: CONCEPTS.md).
// Recall the what, get reminded of the why: every card asks first (retrieval practice, Roediger &
// Karpicke 2006), then the back pairs the answer with why it matters (elaborative interrogation,
// Pressley et al. 1987; Dunlosky et al. 2013) and the formula it comes from. Look-alike bet-math ideas
// are used as each other's wrong choices (discrimination via interleaving, Rohrer & Taylor 2007).
// Spaced across days with its own store (Cepeda et al. 2008). Every number is computed here.
// Text rules: "percent" spelled out, no percent sign; green only on the right answer (.rec).
// HEAL W2-CURRICULUM: never quiz an idea before teaching it (B-084): a new idea opens on a teach screen (what, the inputs, how to use it
// at the table with a worked example, its rule, the next idea), then one recall question. New ideas come in stage order (B-233).
// "Don't remember" shows the answer and is scheduled for tomorrow, but does not come back in the same run (no doubled queue).
import { sessionTilesHTML, notePractice } from './drill-coach.js';
import { rule, ruleBoxHTML, loadRules, setCardNames } from './rules.js';
import { getStage } from './stage.js';

const STORE = 'pc-concepts-v1';
export const STEPS = [1, 3, 7, 16, 35, 80];
const DAY = 864e5;
export const dayOf = (t = Date.now()) => { const d = new Date(t); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / DAY); };
const rnd = (n) => Math.floor(Math.random() * n);
const pick = (a) => a[rnd(a.length)];
const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const shuffle = (a) => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = rnd(i + 1); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const f1 = (x) => String(Math.round(x * 10) / 10);
const pc = (x) => Math.round(100 * x);
const bb = (x) => `${x < 0 ? 'minus ' : ''}${f1(Math.abs(x))} BB`;

// ---------- the bet family: one pot and bet, four numbers ----------
export const M = {
  potOdds: (P, B) => B / (P + 2 * B),   // caller's equity needed
  mdf: (P, B) => P / (P + B),           // share the caller must continue
  alpha: (P, B) => B / (P + B),         // how often a pure bluff must work
  bluffShare: (P, B) => B / (P + 2 * B),// bluffs in a balanced polarized river bet (= caller's pot odds)
};
export const SIZES = [[0.25, '1/4 pot'], [1 / 3, '1/3 pot'], [0.5, '1/2 pot'], [2 / 3, '2/3 pot'], [0.75, '3/4 pot'], [1, 'pot'], [1.5, '1.5x pot'], [2, '2x pot']];
export const POTS = [6, 12, 18, 24, 30, 36]; // multiples of 6: every size below is exact, so labels match the anchor table
function spot(minF = 0.25, maxF = 2) {
  const fs = SIZES.filter(([f]) => f >= minF - 1e-9 && f <= maxF + 1e-9);
  const P = pick(POTS), [f, name] = pick(fs);
  const B = Math.round(P * f * 100) / 100;
  return { P, B, name };
}
const betText = (s, who = 'Villain bets') => `${who} ${f1(s.B)} BB into a ${f1(s.P)} BB pot`;

// percent choices: right answer plus look-alikes at the same numbers, padded with near misses
function pctChoices(truth, wrongs) {
  const c = pc(truth), set = [c];
  for (const w of wrongs.map(pc)) if (w >= 1 && w <= 99 && !set.includes(w)) set.push(w);
  for (const d of [8, -8, 13, -13, 4, -4, 20]) { if (set.length >= 4) break; const w = c + d; if (w >= 1 && w <= 99 && !set.includes(w)) set.push(w); }
  return { choices: shuffle(set.slice(0, 4)).map(v => ({ label: `${v} percent`, ok: v === c })), shown: `${c} percent` };
}
function bbChoices(truth, wrongs) {
  const r = (x) => Math.round(x * 10) / 10, t = r(truth), set = [t];
  for (const w of wrongs.map(r)) if (!set.some(s => Math.abs(s - w) < 0.15)) set.push(w);
  for (const d of [2, -2, 3.5, -3.5, 1, 5]) { if (set.length >= 4) break; const w = r(t + d); if (!set.some(s => Math.abs(s - w) < 0.15)) set.push(w); }
  return { choices: shuffle(set.slice(0, 4)).map(v => ({ label: bb(v), ok: v === t })), shown: bb(t) };
}
function numChoices(truth, wrongs, fmt = String) {
  const set = [truth];
  for (const w of wrongs) if (w >= 0 && !set.includes(w)) set.push(w);
  for (const d of [1, -1, 2, 3, -2, 4]) { if (set.length >= 4) break; const w = truth + d; if (w >= 0 && !set.includes(w)) set.push(w); }
  return { choices: shuffle(set.slice(0, 4)).map(v => ({ label: fmt(v), ok: v === truth })), shown: fmt(truth) };
}
const two = (yes, no, isYes) => [{ label: yes, ok: isYes }, { label: no, ok: !isYes }];

// numbers from his own stored hands (facing a bet with a known price), else null
function handSpot(H) {
  const out = [];
  for (const h of [...(H?.history?.hands || [])].reverse().slice(0, 60)) for (const d of h.decisions || []) {
    if (!d.facing || d.need == null || !(d.pot > 0) || d.need <= 0.05 || d.need >= 0.45) continue;
    const B = Math.round((d.need * d.pot / (1 - d.need)) * 10) / 10, P = Math.round((d.pot - B) * 10) / 10;
    if (B > 0 && P > 0) out.push({ P, B, label: `Your ${d.street || ''} in hand #${h.no}`.replace('  ', ' ') });
  }
  return out.length ? pick(out) : null;
}

// combos by rank with dead cards (suits unknown): pair n(n-1)/2, non-pair n1*n2
const comb = { pair: (n) => n * (n - 1) / 2, two: (a, b) => a * b };

// ---------- concepts ----------
// each: id, name, what (one line), why (one line), formula, lies, fakes (plausible but wrong traps),
// gen.what(H) / gen.use(H) -> { q, choices, explain }, spots: [situations this idea decides]
export const CONCEPTS = [
  {
    id: 'ev', near: ['foldeq', 'potodds', 'alpha'], name: 'Expected value (EV)',
    what: 'The average result of a decision if you made it many times: what you win times how often, minus what you lose times how often.',
    why: 'Decisions are judged by their average, not by whether this one hand won. A good call can lose and still be right.',
    formula: 'EV = (win chance × what you win) − (lose chance × what you lose)',
    lies: 'EV is only as good as the guesses inside it: if your read of their range or your equity is wrong, the EV is wrong too.',
    fakes: ['EV only applies to all-in hands; before the river it means nothing.', 'A decision that lost money this hand had negative EV.'],
    spots: ['You called a river bet, lost, and wonder whether the call was a mistake anyway.', 'You compare calling, raising and folding by what each earns on average.'],
    gen: {
      what() {
        const s = spot(0.33, 1.5), e = pick([0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.6]);
        const win = s.P + s.B, ev = e * win - (1 - e) * s.B;
        const c = bbChoices(ev, [e * win, e * win - s.B, (e - 0.5) * win]);
        return { q: `${betText(s)}. You call ${f1(s.B)} BB and win ${pc(e)} percent of the time. What is the EV of the call?`, ...c,
          explain: `${pc(e)} percent × ${f1(win)} BB won − ${pc(1 - e)} percent × ${f1(s.B)} BB lost = ${f1(e * win)} − ${f1((1 - e) * s.B)} = ${c.shown}.` };
      },
      use(H) {
        const s = handSpot(H) || { ...spot(0.33, 1.5), label: 'Sample spot' };
        const need = M.potOdds(s.P, s.B), e = Math.max(0.05, Math.min(0.9, need + pick([-0.12, -0.08, -0.05, 0.05, 0.08, 0.12])));
        const ev = e * (s.P + s.B) - (1 - e) * s.B;
        return { q: `${s.label}: villain bets ${f1(s.B)} BB into ${f1(s.P)} BB. You win ${pc(e)} percent of the time. Does calling make or lose money on average?`,
          choices: two('Makes money', 'Loses money', ev > 0),
          explain: `EV of calling = ${pc(e)} percent × ${f1(s.P + s.B)} − ${pc(1 - e)} percent × ${f1(s.B)} = ${bb(ev)}. ${ev > 0 ? 'Positive: call, even though you lose more often than you win.' : 'Negative: fold, even if you would win this hand sometimes.'}` };
      },
    },
  },
  {
    id: 'potodds', near: ['implied', 'realize', 'ev', 'mdf'], name: 'Pot odds (equity needed)',
    what: 'The share of the time your hand must win for a call to break even, set by the price of the bet.',
    why: 'It is the bar your hand has to clear: call with more equity than this, fold with less.',
    formula: 'Equity needed = call ÷ (pot + call), where the pot is everything in the middle now, his bet included',
    lies: 'It ignores the money still to come. You may win more later (implied odds), and out of position or with a weak hand you will not collect all your equity (realization), so you need more than the number says.',
    fakes: ['Pot odds are the chance your hand improves on the next card.', 'If you have the pot odds, calling is always right, whatever comes on later streets.'],
    spots: ['Villain bets half the pot on the river and you hold one pair: is the price good enough?', 'You hold a flush draw facing a bet and wonder if your equity covers the call.'],
    gen: {
      what() {
        const s = spot(), t = M.potOdds(s.P, s.B);
        const c = pctChoices(t, [M.mdf(s.P, s.B), M.alpha(s.P, s.B), s.B / s.P]);
        return { q: `${betText(s)} (${s.name}): the pot is now ${f1(s.P + s.B)} BB, his bet included. How much equity do you need to call?`, ...c,
          explain: `Call ÷ (pot + call) = ${f1(s.B)} ÷ (${f1(s.P + s.B)} + ${f1(s.B)}) = ${f1(s.B)} ÷ ${f1(s.P + 2 * s.B)} = ${c.shown}.` };
      },
      use(H) {
        const s = handSpot(H) || { ...spot(), label: 'Sample spot' };
        const need = M.potOdds(s.P, s.B), e = Math.max(0.03, Math.min(0.95, need + pick([-0.1, -0.06, 0.06, 0.1])));
        return { q: `${s.label}: villain bets ${f1(s.B)} BB into ${f1(s.P)} BB. Your hand wins ${pc(e)} percent against their range. Call or fold?`,
          choices: two('Call', 'Fold', e > need),
          explain: `You need ${pc(need)} percent (${f1(s.B)} ÷ (pot now ${f1(s.P + s.B)} + ${f1(s.B)})) and have ${pc(e)} percent, so ${e > need ? 'calling clears the bar' : 'calling falls short'}. ${e > need ? 'Call.' : 'Fold.'}` };
      },
    },
  },
  {
    id: 'mdf', near: ['potodds', 'bluffshare', 'mixed'], name: 'Minimum defense frequency (MDF)',
    what: 'The share of your range that must call or raise so a bet cannot profit with any two cards.',
    why: 'Fold more than this and villain makes money by betting every hand, bluffs included.',
    formula: 'Defend = pot ÷ (pot + bet)',
    lies: 'It assumes the bettor could be bluffing with anything. When your range is weak (capped) or villain rarely bluffs, the solver folds more than MDF, and against an under-bluffer you should too.',
    fakes: ['MDF tells you the equity a single hand needs to call.', 'MDF is a target for the bettor: bet so often that the caller folds this share.'],
    spots: ['Villain bets pot on a dry river and you hold a bluff-catcher: are you folding too much overall?', 'Facing a small c-bet, you are tempted to fold most of your hands.'],
    gen: {
      what() {
        const s = spot(), t = M.mdf(s.P, s.B);
        const c = pctChoices(t, [M.potOdds(s.P, s.B), M.alpha(s.P, s.B), 1 - M.potOdds(s.P, s.B)]);
        return { q: `${betText(s)} (${s.name}). What share of your range must continue (MDF)?`, ...c,
          explain: `${f1(s.P)} ÷ (${f1(s.P)} + ${f1(s.B)}) = ${f1(s.P)} ÷ ${f1(s.P + s.B)} = ${c.shown}. Fold more and any bluff profits.` };
      },
      use() {
        const s = spot(), n = pick([10, 20, 30]), t = Math.round(n * M.mdf(s.P, s.B));
        const c = numChoices(t, [Math.round(n * M.potOdds(s.P, s.B)), Math.round(n * M.alpha(s.P, s.B)), Math.round(n / 2)], (v) => `${v} hands`);
        return { q: `${betText(s)} (${s.name}). You reached the river with ${n} hands. At least how many should you keep?`, ...c,
          explain: `MDF ${pc(M.mdf(s.P, s.B))} percent of ${n} hands ≈ ${c.shown}. Keep the best ones and fold the rest.` };
      },
    },
  },
  {
    id: 'alpha', near: ['foldeq', 'bluffshare', 'ev'], name: 'Bluff break-even',
    what: 'How often a pure bluff must make villain fold to break even.',
    why: 'If villain folds more often than this, bluffing any two cards prints money; less often, and the bluff burns chips.',
    formula: 'Folds needed = bet ÷ (pot + bet)',
    lies: 'It is for hands that never win when called. A semi-bluff with outs needs fewer folds, because it sometimes wins after a call.',
    fakes: ['It is the share of your betting range that should be bluffs.', 'Bigger bets need fewer folds to break even.'],
    spots: ['You hold nothing on the river and wonder if villain folds often enough to bluff.', 'Villain is a big folder; you weigh a pure bluff with seven-high.'],
    gen: {
      what() {
        const s = spot(), t = M.alpha(s.P, s.B);
        const c = pctChoices(t, [M.potOdds(s.P, s.B), M.mdf(s.P, s.B), s.B / s.P]);
        return { q: `You bluff ${f1(s.B)} BB into a ${f1(s.P)} BB pot (${s.name}). How often must villain fold to break even?`, ...c,
          explain: `You risk ${f1(s.B)} to win ${f1(s.P)}: ${f1(s.B)} ÷ (${f1(s.P)} + ${f1(s.B)}) = ${c.shown}.` };
      },
      use() {
        const s = spot(), t = M.alpha(s.P, s.B), f = Math.max(0.05, Math.min(0.95, t + pick([-0.15, -0.08, 0.08, 0.15])));
        const ev = f * s.P - (1 - f) * s.B;
        return { q: `River, you have no showdown value. A ${f1(s.B)} BB bluff into ${f1(s.P)} BB gets folds ${pc(f)} percent of the time. Bluff or give up?`,
          choices: two('Bluff', 'Give up', ev > 0),
          explain: `Break-even is ${pc(t)} percent folds; they fold ${pc(f)} percent. EV = ${pc(f)} percent × ${f1(s.P)} − ${pc(1 - f)} percent × ${f1(s.B)} = ${bb(ev)}.` };
      },
    },
  },
  {
    id: 'bluffshare', near: ['alpha', 'mdf', 'mixed', 'shape'], name: "Bettor's bluff share",
    what: 'In a balanced river bet with only strong hands and bluffs, the share of bets that should be bluffs.',
    why: 'At this share the caller cannot win by always calling or always folding. It equals the caller’s pot odds: the same number from the other seat.',
    formula: 'Bluffs in the betting range = bet ÷ (pot + 2 × bet)   (= the caller’s pot odds)',
    lies: 'It is a river rule for polarized ranges. On earlier streets your "bluffs" have outs, so you bet more of them; and against players who never fold, bluff less.',
    fakes: ['Bigger bets should contain fewer bluffs.', 'It is the share of the time villain must fold for a bluff to work.'],
    spots: ['You are building a river betting range and wonder how many bluffs to pair with your value hands.', 'You bet pot on the river with 10 value hands and ask how many bluffs keep you balanced.'],
    gen: {
      what() {
        const s = spot(0.33, 2), t = M.bluffShare(s.P, s.B);
        const c = pctChoices(t, [M.alpha(s.P, s.B), M.mdf(s.P, s.B), s.B / s.P]);
        return { q: `You bet ${f1(s.B)} BB into ${f1(s.P)} BB on the river (${s.name}) with a polarized range. What share of your bets should be bluffs?`, ...c,
          explain: `${f1(s.B)} ÷ (${f1(s.P)} + 2 × ${f1(s.B)}) = ${c.shown}, the same as the price the caller gets.` };
      },
      use() {
        const s = spot(0.33, 2), v = pick([6, 8, 10, 12]), t = Math.round(v * s.B / (s.P + s.B));
        const c = numChoices(t, [Math.round(v * M.bluffShare(s.P, s.B)), Math.round(v * M.mdf(s.P, s.B)), v], (x) => `${x} bluffs`);
        return { q: `River bet of ${f1(s.B)} BB into ${f1(s.P)} BB (${s.name}) with ${v} value hands. About how many bluffs make villain's bluff-catchers indifferent?`, ...c,
          explain: `Bluffs ÷ (value + bluffs) should be ${pc(M.bluffShare(s.P, s.B))} percent, so bluffs ≈ ${v} × ${f1(s.B)} ÷ ${f1(s.P + s.B)} ≈ ${c.shown}.` };
      },
    },
  },
  {
    id: 'implied', near: ['potodds', 'realize', 'spr'], name: 'Implied odds',
    what: 'The extra chips you must win on later streets, when you hit, to make a call without the direct price worthwhile.',
    why: 'It is why calling with draws and small pairs can be right even when the pot odds say fold.',
    formula: 'Extra needed later = call ÷ equity − (pot + bet + call)',
    lies: 'Only if you really get paid when you hit and do not lose a big pot when you hit and are beaten (reverse implied odds). Short stacks cap it.',
    fakes: ['Implied odds let you call with any draw as long as stacks are deep.', 'Implied odds lower the equity a made hand needs on the river.'],
    spots: ['You hold a small pair facing a raise with deep stacks, hoping to flop a set.', 'You have a gutshot facing a bet that the pot odds say to fold.'],
    gen: {
      what() {
        const s = spot(0.5, 1), e = pick([0.12, 0.16, 0.18, 0.2]), need = s.B / e - (s.P + 2 * s.B);
        const c = bbChoices(need, [s.B / e, s.B / e - s.P, (M.potOdds(s.P, s.B) - e) * (s.P + 2 * s.B)]);
        return { q: `${betText(s)}. Your draw hits ${pc(e)} percent of the time. How much more must you win when you hit to break even on the call?`, ...c,
          explain: `A ${f1(s.B)} BB call at ${pc(e)} percent needs a total pot of ${f1(s.B)} ÷ ${pc(e)} percent = ${f1(s.B / e)} BB. The pot after calling is ${f1(s.P + 2 * s.B)}, so you need ${c.shown} more later.` };
      },
    },
  },
  {
    id: 'realize', near: ['potodds', 'implied', 'ev'], name: 'Equity realization',
    what: 'The share of your raw equity you actually collect, after betting on later streets.',
    why: 'Raw equity flatters hands that are out of position or hard to play; position and playability decide how much you really win.',
    formula: 'Share you collect = equity × realization',
    lies: 'Realization is not fixed: strong hands in position can collect more than 100 percent of their equity, and the numbers are estimates that change with the opponent.',
    fakes: ['Realization only matters all in.', 'Every hand realizes exactly its equity if you play it perfectly.'],
    spots: ['In the big blind you defend a weak offsuit hand that has the price but will be out of position for three streets.', 'You wonder why the solver folds a hand that has enough equity against the raise.'],
    gen: {
      what() {
        const e = pick([0.36, 0.4, 0.45, 0.5, 0.55, 0.6]), r = pick([0.7, 0.75, 0.8, 0.9, 1.1, 1.2]);
        const c = pctChoices(e * r, [e, Math.min(0.99, e * (2 - r)), r * 0.5]);
        return { q: `Your hand has ${pc(e)} percent equity and, from this position, realizes ${pc(r)} percent of it. What share of the pot do you collect on average?`, ...c,
          explain: `${pc(e)} percent × ${pc(r)} percent = ${c.shown}. ${r < 1 ? 'Out of position or hard to play: you collect less than your equity.' : 'In position with a strong, easy hand: you collect more.'}` };
      },
    },
  },
  {
    id: 'spr', near: ['implied', 'shape'], name: 'Stack-to-pot ratio (SPR)',
    what: 'The chips left behind divided by the pot: how many pot-sized bets remain.',
    why: 'It sets how strong a hand must be to get all in: low SPR commits one pair, high SPR needs much more.',
    formula: 'SPR = effective stack behind ÷ pot',
    lies: 'It is a rough guide: board texture and both ranges matter more than the number, and a low SPR does not make a weak pair good.',
    fakes: ['SPR is the bet size divided by the pot.', 'A high SPR means you should get all in with top pair.'],
    spots: ['You flop top pair in a 3-bet pot with little behind and wonder about getting all in.', 'Deep stacked, you weigh stacking off with one pair.'],
    gen: {
      what() {
        const P = pick([4, 5, 6, 8, 10, 12, 15, 20, 25]), S = pick([20, 30, 40, 60, 80, 90, 100]), v = Math.round(S / P * 10) / 10;
        const w = [Math.round(P / S * 100) / 100, Math.round((S + P) / P * 10) / 10, Math.round(S / (2 * P) * 10) / 10];
        const set = [v]; for (const x of w) if (x > 0 && !set.includes(x)) set.push(x);
        for (const d of [1, 2, 0.5]) { if (set.length >= 4) break; const x = Math.round((v + d) * 10) / 10; if (!set.includes(x)) set.push(x); }
        return { q: `${S} BB behind and a ${P} BB pot on the flop. What is the SPR?`, choices: shuffle(set.slice(0, 4)).map(x => ({ label: String(x), ok: x === v })),
          explain: `${S} ÷ ${P} = ${v}. ${v < 3 ? 'Low: one strong pair is often happy to get all in.' : v > 10 ? 'High: only very strong hands want to play for stacks.' : 'Middle: top pair plays one or two streets, rarely three.'}` };
      },
      use() {
        const low = Math.random() < 0.5, v = low ? pick([1.5, 2, 2.5]) : pick([12, 15, 20]);
        return { q: `SPR ${v} and you flop top pair, good kicker. What is the plan?`,
          choices: two('Happy to get all in', 'Keep the pot small', low),
          explain: low ? `At SPR ${v}, about one pot-sized bet gets the money in; top pair is strong enough to commit.` : `At SPR ${v} there are many bets left; getting all in with one pair usually means you are beaten.` };
      },
    },
  },
  {
    id: 'combos', near: ['blockers', 'rangeadv'], name: 'Ranges and combos',
    what: 'You play against every hand villain could hold, weighted by how many card combinations each one has.',
    why: 'You never see their cards, so the right play is the one that does best against the whole range; combos tell you how often each hand shows up.',
    formula: 'Pair 6 · suited 4 · offsuit 12 · any non-pair 16. With cards gone: pair n × (n − 1) ÷ 2, non-pair n1 × n2 (n = cards of that rank left)',
    lies: 'A range is your read of the player; if the read is wrong, every number built on it is wrong.',
    fakes: ['Pocket pairs and suited hands come up as often as offsuit hands.', 'Putting villain on one exact hand is more accurate than a range.'],
    spots: ['Villain could have sets or a big ace here, and you want to know which is more likely.', 'You try to name the one hand villain has and keep getting surprised.'],
    gen: {
      what() {
        const items = [
          ['a specific pocket pair, like 99', comb.pair(4), [4, 12, 16]],
          ['a suited hand, like KQ suited', 4, [6, 12, 16]],
          ['an offsuit hand, like KQ offsuit', 12, [6, 16, 4]],
          ['KQ, suited and offsuit together', comb.two(4, 4), [12, 8, 6]],
          ['99 when one 9 is on the board', comb.pair(3), [6, 1, 4]],
          ['KQ when one K is on the board', comb.two(3, 4), [16, 9, 8]],
        ];
        const [what, t, w] = pick(items), c = numChoices(t, w, (v) => `${v} combos`);
        return { q: `How many combos are there of ${what}?`, ...c, explain: `${what[0].toUpperCase() + what.slice(1)}: ${c.shown}. ${/board/.test(what) ? 'A card on the board leaves fewer of that rank to deal.' : 'Pairs 6, suited 4, offsuit 12.'}` };
      },
    },
  },
  {
    id: 'blockers', near: ['combos', 'alpha'], name: 'Blockers (card removal)',
    what: 'Cards in your hand that villain cannot hold, which removes combos from their range.',
    why: 'Holding a card their calling hands need makes your bluff work more often; holding a card of their folding hands makes it work less.',
    formula: 'Combos left: pair n × (n − 1) ÷ 2, non-pair n1 × n2 (n = cards of that rank you cannot see)',
    lies: 'Blocker effects are small next to the shape of the ranges. Against someone who never folds, no blocker makes a bluff good.',
    fakes: ['A blocker is a card on the board that stops a straight.', 'Blockers matter more than how often villain folds.'],
    spots: ['You choose between two bluffs on the river: one holds the ace of the flush suit.', 'You wonder whether holding an ace makes it less likely villain has AK.'],
    gen: {
      what() {
        const items = [
          ['AK, when you hold one ace', comb.two(3, 4), [16, 8, 9]],
          ['AK, when you hold AA', comb.two(2, 4), [12, 4, 16]],
          ['AA, when you hold one ace', comb.pair(3), [6, 1, 2]],
          ['AA, when you hold one ace and one is on the board', comb.pair(2), [3, 0, 6]],
          ['AK, when the board has an ace and you hold a king', comb.two(3, 3), [12, 16, 6]],
          ['KK, when you hold no king', comb.pair(4), [3, 4, 1]],
        ];
        const [what, t, w] = pick(items), c = numChoices(t, w, (v) => `${v} combos`);
        return { q: `How many combos can villain hold of ${what}?`, ...c, explain: `${c.shown}. Every card you can see removes the combos that would need it.` };
      },
    },
  },
  {
    id: 'rangeadv', near: ['shape', 'combos'], name: 'Range and nut advantage',
    what: 'Which player has more strong hands on this board: more equity overall (range advantage) and more of the very best hands (nut advantage).',
    why: 'The side with the advantage can bet often; the side with the nut advantage can bet big.',
    formula: 'No single formula: compare each side’s equity and its share of very strong hands on this board.',
    lies: 'It can flip on the turn or river, and having more good hands is not the same as having more of the nuts; which one matters depends on the bet size.',
    fakes: ['Whoever raised preflop always has the advantage on every flop.', 'Range advantage is about which single hand is ahead right now.'],
    spots: ['You raised from early position, the big blind called, and the flop comes 7-6-5.', 'Ace-high dry flop after you raised preflop: you wonder why the solver bets small and often.'],
    gen: {
      what() {
        const bank = [
          ['UTG raises, the big blind calls. Flop A♠ K♦ 7♣. Whose board is it?', 'The raiser', 'The raiser holds far more AA, KK, AK and big aces; the big blind would have 3-bet many of those.'],
          ['UTG raises, the big blind calls. Flop K♥ 7♦ 2♣. Whose board is it?', 'The raiser', 'High, dry board: the raiser has more strong kings and overpairs; the caller holds few.'],
          ['UTG raises, the big blind calls. Flop 6♥ 5♥ 4♦. Whose board is it?', 'The caller', 'Low, connected board: the big blind holds many more sets, straights and two pairs; UTG has few low cards.'],
          ['UTG raises, the big blind calls. Flop 7♠ 6♠ 5♦. Who has more of the very strongest hands?', 'The caller', 'Straights and sets of low cards sit mostly in the big blind’s wide defending range.'],
        ];
        const [q, ans, why] = pick(bank);
        return { q, choices: shuffle(['The raiser', 'The caller']).map(l => ({ label: l, ok: l === ans })), explain: why };
      },
    },
  },
  {
    id: 'shape', near: ['rangeadv', 'bluffshare', 'blockers'], name: 'Range shapes: polarized, merged, capped',
    what: 'Polarized means very strong hands plus bluffs with little in between; merged means mostly medium-strong hands; capped means the range cannot hold the strongest hands.',
    why: 'Shape picks the bet size: polarized ranges bet big, merged ranges bet small, and capped ranges can be attacked.',
    formula: 'Big bets go with polarized ranges; small bets with merged ranges.',
    lies: 'Real ranges sit between the labels, and a range that looks capped can still hold a few strong hands that punish over-aggression.',
    fakes: ['A polarized range should use small bets to get called more.', 'Capped means the player is short stacked.'],
    spots: ['Your river range is nuts or nothing and you choose between a small and a big bet.', 'Villain just called twice and can hardly have the nuts; you weigh an overbet.'],
    gen: {
      what() {
        const bank = [
          ['A river betting range made of very strong hands and bluffs, almost nothing in between. What shape is it?', 'Polarized', ['Polarized', 'Merged', 'Capped']],
          ['A betting range of many medium-strong hands betting for thin value, with few bluffs. What shape is it?', 'Merged', ['Polarized', 'Merged', 'Capped']],
          ['Villain flat-called preflop and on the flop where they would have raised their best hands. What shape is their range now?', 'Capped', ['Polarized', 'Merged', 'Capped']],
          ['Your range is polarized on the river. Which size fits it?', 'Big bet', ['Big bet', 'Small bet']],
          ['Your range is merged: lots of medium-strong hands. Which size fits it?', 'Small bet', ['Big bet', 'Small bet']],
        ];
        const [q, ans, opts] = pick(bank);
        return { q, choices: shuffle(opts).map(l => ({ label: l, ok: l === ans })), explain: `${ans}. ${q.includes('size') ? 'Polarized ranges want big bets (value gets paid, bluffs need folds); merged ranges want small bets so worse hands call.' : 'Shape describes where the range’s hands sit on the strength scale.'}` };
      },
    },
  },
  {
    id: 'mixed', near: ['ev', 'mdf', 'bluffshare'], name: 'Mixed strategies and indifference',
    what: 'When the solver plays a hand two ways (say call 40 percent, fold 60), both options earn about the same.',
    why: 'Picking either side of a mix is a tiny mistake at most; the mixing itself is what keeps a balanced opponent from exploiting you.',
    formula: 'At a mix: EV(option A) = EV(option B)',
    lies: 'Mixes assume a balanced opponent. Against a real player who over-bluffs or under-bluffs, one side of the mix is clearly better: pick it.',
    fakes: ['A mixed hand is a close call where one option is secretly much better.', 'You must copy the exact percentages every time or you lose a lot.'],
    spots: ['The coach shows call 50, fold 50 with your hand and you feel unsure which to pick.', 'You wonder why a solver would bluff a hand only some of the time.'],
    gen: {
      what() {
        const bank = [
          ['The solver calls a hand 50 percent and folds it 50 percent. What does that say about the two options?', 'They earn about the same', ['They earn about the same', 'Calling is much better', 'Folding is much better']],
          ['You fold a hand the solver calls 40 percent of the time. How big is the mistake against a balanced player?', 'Tiny or none', ['Tiny or none', 'Huge', 'About the pot size']],
          ['Why does the solver mix instead of always picking one option?', 'So no fixed rule can be exploited', ['So no fixed rule can be exploited', 'Because it is unsure', 'To confuse the bot']],
        ];
        const [q, ans, opts] = pick(bank);
        return { q, choices: shuffle(opts).map(l => ({ label: l, ok: l === ans })), explain: `${ans}. In a mix both options have the same EV against a balanced opponent; that equality is why the solver is willing to split.` };
      },
    },
  },
  {
    id: 'foldeq', near: ['alpha', 'ev', 'implied'], name: 'Fold equity (semi-bluff EV)',
    what: 'The value a bet gains from villain folding, on top of the equity your hand has when called.',
    why: 'A bet wins two ways, folds now or hitting later, which is why semi-bluffing a draw can beat calling or checking.',
    formula: 'EV of a bet = fold × pot + (1 − fold) × (equity × final pot − bet)',
    lies: 'The fold number is a guess; against a calling station fold equity is about zero, and the bet is just a draw paying too much.',
    fakes: ['Fold equity only matters for hands with no outs.', 'Fold equity grows when villain calls more.'],
    spots: ['You hold a flush draw on the turn and choose between checking and betting.', 'You consider raising a draw instead of calling.'],
    gen: {
      what() {
        const s = spot(0.5, 1), f = pick([0.3, 0.4, 0.5]), e = pick([0.2, 0.3, 0.35]);
        const ev = f * s.P + (1 - f) * (e * (s.P + 2 * s.B) - s.B);
        const c = bbChoices(ev, [f * s.P, f * s.P - (1 - f) * s.B, (1 - f) * (e * (s.P + 2 * s.B) - s.B)]);
        return { q: `You bet ${f1(s.B)} BB into ${f1(s.P)} BB with a draw. Villain folds ${pc(f)} percent; when called you win ${pc(e)} percent. EV of the bet?`, ...c,
          explain: `Folds: ${pc(f)} percent × ${f1(s.P)} = ${f1(f * s.P)}. Called: ${pc(1 - f)} percent × (${pc(e)} percent × ${f1(s.P + 2 * s.B)} − ${f1(s.B)}) = ${f1((1 - f) * (e * (s.P + 2 * s.B) - s.B))}. Total ${c.shown}.` };
      },
      use() {
        const s = spot(0.5, 1), f = pick([0.1, 0.2, 0.3, 0.45, 0.55]), e = pick([0.18, 0.25, 0.32]);
        const ev = f * s.P + (1 - f) * (e * (s.P + 2 * s.B) - s.B);
        return { q: `Semi-bluff: ${f1(s.B)} BB into ${f1(s.P)} BB, villain folds ${pc(f)} percent, your draw wins ${pc(e)} percent when called. Does the bet make money?`,
          choices: two('Makes money', 'Loses money', ev > 0),
          explain: `EV = ${pc(f)} percent × ${f1(s.P)} + ${pc(1 - f)} percent × (${pc(e)} percent × ${f1(s.P + 2 * s.B)} − ${f1(s.B)}) = ${bb(ev)}.` };
      },
    },
  },
  // ---------------- HEAL W2-CURRICULUM: the floor ideas (B-233, B-251, B-239, B-084) ----------------
  {
    id: 'equity', near: ['potodds', 'realize', 'outs'], name: 'Equity: your chance to win',
    what: 'Your chance to win the pot from here if the hand went to showdown, against the hands he could have.',
    why: 'It is the number you hold up against the price: more chance than the price asks, the call pays.',
    formula: 'Equity = hands you beat (ties count half) ÷ all the hands he could have, over the cards still to come',
    lies: 'It assumes the hand is played to the end with no more bets: a weak hand out of position wins less than its equity.',
    fakes: ['Equity is how good your hand looks by itself, whoever you play against.', 'Under 50 percent equity you should always fold.'],
    spots: ['You hold a flush draw and want to know how often it wins by the river.', 'You hold top pair and wonder how often it is still best against what he bets.'],
    gen: {
      what() {
        const n = pick([10, 20, 25, 40]), k = pick([2, 3, 4, 5, 6, 7, 8].filter(x => x < n)) * (n / 10);
        const c = pctChoices(k / n, [1 - k / n, k / (n + k)]);
        return { q: `On the river you beat ${f1(k)} of the ${n} hands he could have (no ties). What is your equity?`, ...c, explain: `${f1(k)} ÷ ${n} = ${c.shown}: your chance to win.` };
      },
    },
  },
  {
    id: 'outs', near: ['equity', 'potodds', 'implied'], name: 'Outs: x 2 and x 4',
    what: 'The cards that finish your hand. Outs x 2 is about your percent per card to come; outs x 4 when you see both cards with no more bets.',
    why: 'Outs turn a draw into a number you can hold up against the price in seconds.',
    formula: 'One card: outs x 2 percent. Two cards, all-in: outs x 4 percent. (Exact: outs ÷ unseen cards.)',
    lies: 'Some outs are dirty: the card that makes your flush can give him a full house or a bigger flush. And facing a bet on the flop you only buy one card: use x 2.',
    fakes: ['Outs x 4 is right whenever two cards are still to come, even if he bets again on the turn.', 'Every card that improves your hand is an out, even if it improves his more.'],
    spots: ['You hold four hearts after the flop and face a bet.', 'You hold 9-8 on 10-7-2 and wonder how often the straight comes.'],
    gen: {
      what() {
        const d = pick([['a flush draw', 9], ['an open-ended straight draw', 8], ['a gutshot straight draw', 4], ['a flush draw and an open-ended straight draw', 15], ['a flush draw and a gutshot', 12]]);
        const c = numChoices(d[1], [9, 8, 4, 15, 12].filter(x => x !== d[1]), (v) => `${v} outs`);
        return { q: `You hold ${d[0]}. How many outs?`, ...c, explain: `${cap1(d[0])}: ${d[1]} outs. One card to come: about ${2 * d[1]} percent.` };
      },
      use() {
        const o = pick([4, 8, 9, 12]), allIn = Math.random() < 0.5, t = allIn ? 4 * o : 2 * o;
        const c = numChoices(t, [allIn ? 2 * o : 4 * o, o], (v) => `${v} percent`);
        return { q: `${o} outs. ${allIn ? 'You are all-in on the flop and see both the turn and the river.' : 'One card to come.'} About how often do you hit?`, ...c, explain: `${allIn ? 'Both cards, no more bets: outs x 4' : 'One card: outs x 2'} = ${t} percent.` };
      },
    },
  },
  {
    id: 'position', near: ['playertypes', 'realize'], name: 'Position: who acts last',
    what: 'Acting after the other players. After the flop the small blind acts first and the button last, every street.',
    why: 'The last player sees what everyone did before choosing, so the same cards win more from late seats: play more hands there.',
    formula: 'After the flop: SB, BB, UTG, UTG+1, MP, HJ, CO, BTN. The first player still in acts first.',
    lies: 'Position does not make a weak hand strong. And the blinds act first after the flop, so they play fewer hands even though they already paid.',
    fakes: ['The player who raised before the flop always acts last after it.', 'The big blind acts last on every street because it paid the most.'],
    spots: ['Three players see the flop and you want to know who speaks last.', 'You choose how many hands to raise from the cutoff and from the first seat.'],
    gen: {
      what() {
        const ORDER = ['SB', 'BB', 'UTG', 'UTG+1', 'MP', 'HJ', 'CO', 'BTN'], seats = shuffle(ORDER).slice(0, 3);
        const last = seats.slice().sort((a, b) => ORDER.indexOf(b) - ORDER.indexOf(a))[0];
        return { q: `Three players see the flop: ${seats.join(', ')}. Who acts last after the flop?`, choices: shuffle(seats.map(s => ({ label: s, ok: s === last }))), explain: `After the flop the order is SB, BB, then around to the button. Of these, ${last} is closest to the button: last.` };
      },
    },
  },
  {
    id: 'playertypes', near: ['handaction', 'position'], name: 'Player types and how to adjust',
    what: 'Five kinds of players: calling station, big fish, casual player, maniac, regular. Each needs a different answer.',
    why: 'The best play depends on who you play: bet more for value against stations, call down maniacs, bluff only players who fold.',
    formula: 'How many hands he plays + whether he bets or calls = his type. About 4 in 10 sure or less: play him as the table average.',
    lies: 'A read from a few hands is a guess. A wrong read flips the answer: when unsure, play him as the table average (loose and passive).',
    fakes: ['Every loose player is a maniac.', 'Once you name a type you never need to change it.'],
    spots: ['He called three streets with second pair: what is he?', 'You must decide whether a bluff can work against this player.'],
    gen: {
      what() {
        const T = [['He plays many hands and calls bets, but rarely bets or raises.', 'Calling station'], ['He plays almost every hand and calls even big bets with weak hands.', 'Big fish'],
          ['He plays a lot of hands and bets and raises most of them.', 'Maniac'], ['He plays some hands, calls more than he bets, and bets mostly good hands.', 'Casual player'], ['He plays few or some hands, raises instead of calling, and folds when beaten.', 'Regular']];
        const t = pick(T);
        return { q: `${t[0]} What is he?`, choices: shuffle(T.map(x => ({ label: x[1], ok: x[1] === t[1] }))), explain: `${t[1]}: ${t[0].toLowerCase()}` };
      },
    },
  },
  {
    id: 'handaction', near: ['playertypes', 'multiway', 'combos'], name: 'Hand strength depends on the action',
    what: 'The same hand is strong or weak depending on who bets, how big, and how many players are in.',
    why: 'One pair is often best when checked to you heads-up, and often beaten when a passive player bets big or three players stay in.',
    formula: 'Strength = your hand against the hands that act this way: a big bet from a passive player, or more players, means stronger hands.',
    lies: 'Very strong hands (two pair of your own, a set, a straight) stay strong almost whatever the action; weak hands stay weak.',
    fakes: ['Top pair is always the best hand on the river.', 'The more players in the pot, the better one pair does.'],
    spots: ['You hold top pair, weak kicker, and a passive player bets big on the river.', 'You hold second pair and it is checked to you heads-up.'],
    gen: {
      what() {
        const h = pick(['top pair with a weak kicker', 'second pair', 'an overpair']);
        const opts = [['It is checked to you on the river, heads-up.', false], ['A passive player bets big on the river.', true], ['A maniac bets on the river.', false]];
        return { q: `You hold ${h}. In which spot is it most likely beaten?`, choices: shuffle(opts.map(([l, ok]) => ({ label: l, ok }))), explain: 'A passive player bets big with strong hands only, so one pair is behind most of his range. Checked to you, or against a maniac, it is often best.' };
      },
    },
  },
  {
    id: 'texture', near: ['rangeadv', 'shape'], name: 'Board texture: wet and dry',
    what: 'A wet board (suited, connected cards) gives many hands a draw; a dry board (different suits, far apart) gives few.',
    why: 'On wet boards strong hands bet bigger (draws pay) and bluffs work less; on dry boards a small bet does the job.',
    formula: 'Wet: two or three of a suit, or cards close in rank (J-10-8). Dry: rainbow and far apart (K-7-2).',
    lies: 'A draw that comes in changes everything: the river can turn a wet board into a dangerous one for your one pair.',
    fakes: ['A board with a pair on it is always wet.', 'On wet boards you should always check.'],
    spots: ['The flop is J♥ 10♥ 8♣ and you hold top pair.', 'The flop is K♠ 7♦ 2♣ and you raised before the flop.'],
    gen: {
      what() {
        const B = [['K♠ 7♦ 2♣', false], ['A♣ 8♦ 3♠', false], ['Q♠ 6♥ 2♦', false], ['K♦ 9♣ 4♥', false], ['J♥ 10♥ 8♣', true], ['9♠ 8♠ 6♦', true], ['Q♦ J♦ 9♣', true], ['8♥ 7♥ 5♥', true]];
        const [b, wet] = pick(B);
        return { q: `Flop ${b}. Wet or dry?`, choices: two('Wet', 'Dry', wet), explain: wet ? 'Suited or connected cards: many straight and flush draws. Wet.' : 'Different suits, far apart: few draws. Dry.' };
      },
    },
  },
  {
    id: 'multiway', near: ['alpha', 'foldeq'], name: 'Multiway: everyone must fold',
    what: 'A bluff into several players works only when all of them fold: multiply each one\'s fold chance.',
    why: 'Each extra player cuts your bluff\'s chance sharply, while value bets get paid more often. With more players, bluff less.',
    formula: 'All fold = fold chance x fold chance x ... (one per player). A bluff needs bet ÷ (pot before the bet + bet).',
    lies: 'Players do not fold independently: when one calls, the others often fold behind. A tiny bet can still take a pot nobody wants.',
    fakes: ['If each player folds half the time, three players fold half the time together.', 'More players means you should bluff more, because the pot is bigger.'],
    spots: ['You missed your draw on the river with three players left.', 'You hold nothing on the flop in a four-way pot.'],
    gen: {
      what() {
        const f = pick([0.4, 0.5, 0.6, 0.7]), n = pick([2, 3]), all = Math.pow(f, n);
        const c = pctChoices(all, [f, f * n > 1 ? 0.9 : f * n * 0.9, Math.pow(f, n - 1)]);
        return { q: `${n} players each fold ${pc(f)} percent of the time to your bet. How often do all ${n} fold?`, ...c, explain: `${Array(n).fill(pc(f) + ' percent').join(' x ')} = ${c.shown}.` };
      },
    },
  },
];
export const byId = Object.fromEntries(CONCEPTS.map(c => [c.id, c]));
// HEAL W2-WIRE: the Why's Concepts links. The Why stays free of solver words (run8-table PLAIN scan), so a card whose name carries
// one is linked by a plain question; the card page itself keeps its name.
const LINK_WORDS = { ev: 'Judging a play by its average result', potodds: 'The price of a call', mdf: 'How often to keep calling',
  spr: 'Stack size against the pot', combos: 'Counting the hands he can hold', rangeadv: 'Who has more strong hands on this board',
  shape: "How a bettor's hands are built", mixed: 'When two plays earn the same', foldeq: 'Winning when he folds',
  equity: 'Your chance to win', realize: 'Why you win less than your chance' };
setCardNames(Object.fromEntries(CONCEPTS.map(c => [c.id, LINK_WORDS[c.id] || c.name])));
// ---------- HEAL W2-CURRICULUM: how each idea is used at the table (B-253) ----------
// inputs: what he must know to use it (taught first); use: the step at the table; example: worked with real numbers; next: the
// next idea (a door, not a quiz). Stage and rule text come from the rules registry (data/rules.json, card.<id>).
export const GUIDE = {
  equity: { inputs: 'Which hands he could have here (his range) and the cards still to come.', use: 'Before you call, ask: out of all the hands he could have, how often do I win?', example: 'You hold a flush draw on the flop. It wins about 35 percent by the river against one pair: that is your equity.', next: 'outs' },
  outs: { inputs: 'Which cards finish your hand, and how many cards are still to come.', use: 'Count the cards that finish your hand, then x 2 for one card or x 4 when all-in on the flop.', example: 'Four hearts after the flop: 13 hearts minus your 4 = 9 outs. Facing a bet: 9 x 2 = about 18 percent for the turn.', next: 'potodds' },
  potodds: { inputs: 'The pot now (everything in the middle, his bet included) and what you must call.', use: 'Price = call ÷ (pot now + call). Call when your chance to win is above it.', example: 'Pot before his bet 20 BB, he bets 10 BB: the pot is now 30 BB. Price = 10 ÷ (30 + 10) = 25 percent. Your flush draw has about 18 percent for one card: fold, unless he pays you a lot when you hit.', next: 'ev' },
  ev: { inputs: 'Your chance to win, what you win when you win, and what you lose when you lose.', use: 'Compare your choices by what each earns on average, not by this one hand.', example: 'Pot now 30 BB, you call 10 BB and win 30 percent: 0.3 x 30 - 0.7 x 10 = 9 - 7 = +2 BB on average. Call, even though you lose this hand 7 times in 10.', next: 'position' },
  position: { inputs: 'The seat order: after the flop the small blind acts first and the button last.', use: 'Raise more hands from the button and the cutoff, fewer from the first seats and the blinds.', example: 'Everyone folds to you on the button with ace-8 suited: raise. The same hand in the first seat at 8 handed: fold (the Balanced solve).', next: 'playertypes' },
  playertypes: { inputs: 'How many hands he plays and whether he bets or calls.', use: 'Name the bettor\'s type before you choose; unsure (about 4 in 10 or less), play him as the table average.', example: 'He called flop, turn and river with second pair last orbit: a calling station. Do not bluff him; bet your good hands bigger.', next: 'handaction' },
  handaction: { inputs: 'Your hand class, who is betting, how big, and how many players are in.', use: 'Ask what hands bet like this, not only what you hold.', example: 'Top pair, weak kicker. A passive player bets the pot on the river: he holds two pair or better most of the time. Fold.', next: 'texture' },
  texture: { inputs: 'The suits and how close the board cards are.', use: 'Wet board: bet strong hands bigger, bluff less. Dry board: a small bet is enough.', example: 'J♥ 10♥ 8♣ with top pair: bet bigger, draws call. K♠ 7♦ 2♣ after you raised: a small bet takes it often.', next: 'multiway' },
  multiway: { inputs: 'How often each player folds, and the price of the bluff.', use: 'Multiply the fold chances; bluff only if all-fold beats bet ÷ (pot before the bet + bet).', example: 'Three players each fold half the time: 0.5 x 0.5 x 0.5 = about 13 percent. A half-pot bluff needs 33 percent: check.', next: 'alpha' },
  alpha: { inputs: 'The pot before the bet and the size of your bluff.', use: 'A bluff of B into pot P must work B ÷ (P + B) of the time.', example: 'Bluff 10 BB into 20 BB: 10 ÷ 30 = 33 percent. Against a station who folds 10 percent: do not.', next: 'foldeq' },
  foldeq: { inputs: 'How often he folds, your draw\'s chance when called, the pot and your bet.', use: 'A semi-bluff wins when he folds now or when you hit later: add both.', example: 'Pot 20, bet 10, he folds 40 percent, your draw wins 30 percent when called: 0.4 x 20 + 0.6 x (0.3 x 40 - 10) = 8 + 1.2 = +9.2 BB.', next: 'implied' },
  implied: { inputs: 'Your outs, the price, and how much more he pays when you hit.', use: 'Call a bit below the price when he pays you well after you hit (stations do).', example: 'You need 25 percent and have 18 percent. If a station pays 30 BB more when the flush comes, the call pays.', next: 'realize' },
  realize: { inputs: 'Your equity, your seat, and how many bets are still to come.', use: 'Out of position or with a weak hand, ask for more than the price.', example: 'Out of position with a weak draw you win less than your 30 percent: call only clear prices.', next: 'spr' },
  spr: { inputs: 'The smaller stack and the pot on the flop.', use: 'Low SPR: one strong pair can go all-in. High SPR: one pair keeps the pot small.', example: '100 BB stacks, 10 BB pot: SPR 10. Top pair keeps the pot small against a tight player.', next: 'mdf' },
  mdf: { inputs: 'The pot before the bet and the bet.', use: 'Against a balanced bettor, keep pot ÷ (pot + bet) of your hands. Against passive players, fold more.', example: 'Half-pot bet: keep 20 ÷ 30 = 67 percent against a balanced player; against a passive one, fold your one pair to his big river bets anyway.', next: 'bluffshare' },
  bluffshare: { inputs: 'The pot before the bet and the bet.', use: 'Know how many bluffs a balanced river bet holds; loose passive players hold far fewer.', example: 'Pot-sized bet: 1 ÷ 3 = 33 percent bluffs when balanced. A passive player\'s big bet holds almost none.', next: 'combos' },
  combos: { inputs: 'Which cards are on the board and in your hand.', use: 'Count his hands: pairs 6 ways, suited 4, offsuit 12, minus the cards you can see.', example: 'Board K-7-2 and you hold a king: kings left are 2, so K-K has 1 combo and A-K has 8.', next: 'blockers' },
  blockers: { inputs: 'The combos of his best hands and the cards you hold.', use: 'Prefer bluffs that hold a card his best hands need.', example: 'Holding the ace of hearts on a three-heart board, he cannot have the best flush.', next: 'rangeadv' },
  rangeadv: { inputs: 'Which hands each player brings to this flop.', use: 'Against thinking players, bet more often on boards that hit your hands. Against loose players, bet your hand strength.', example: 'You raised from the first seat, the big blind called: on A-K-7 you have far more strong hands, so you can bet often.', next: 'shape' },
  shape: { inputs: 'Which hands a range holds: only strong and weak (polarized), or many middling ones (merged).', use: 'Balanced: polarized ranges bet big, merged ones small. Against stations, size by your own hand.', example: 'On the river a range of nuts and bluffs bets big; a range of many one-pair hands bets small.', next: 'mixed' },
  mixed: { inputs: 'Two choices that earn the same amount.', use: 'In Balanced answers either choice is fine; against a weak player, pick the one that earns more.', example: 'The solve calls 50 percent with this hand: either is fine in balance; against a passive player, fold.', next: 'ev' },
};

// first contact in stage order (B-233): equity, outs and pot odds first; MDF, mixing and the range ideas at stage 3 and up.
// A card's stage is its rule's (card.<id>); ORDER breaks ties so "your chance to win" comes before the price.
export const ORDER = ['equity', 'outs', 'potodds', 'ev', 'position', 'playertypes', 'handaction', 'texture', 'alpha', 'foldeq', 'implied', 'multiway', 'realize', 'spr', 'mdf', 'bluffshare', 'combos', 'blockers', 'rangeadv', 'shape', 'mixed'];
export const stageOf = (cid) => { const r = rule('card.' + cid); return r && Number.isFinite(r.stage) ? r.stage : 2; };
export const ruleOf = (cid) => 'card.' + cid;
let STAGE = null; // set from W2-CLIMB js/stage.js on open; unknown -> the floor cap (stage 2)
export const setStage = (n) => { STAGE = Number.isFinite(n) ? n : null; };
export const stageCap = () => Math.max(2, STAGE ?? 2);
const rankOf = (cid) => stageOf(cid) * 100 + (ORDER.includes(cid) ? ORDER.indexOf(cid) : 99);
// cards he can meet now: at or under his stage cap, plus any he has already met
export const visible = (its = items()) => CONCEPTS.filter(c => stageOf(c.id) <= stageCap() || its[key(c.id, 'what')]).sort((a, b) => rankOf(a.id) - rankOf(b.id));
export const later = (its = items()) => CONCEPTS.filter(c => !visible(its).includes(c)).sort((a, b) => rankOf(a.id) - rankOf(b.id));
export const TYPES = ['what', 'why', 'lies', 'use'];
export const typesOf = (c) => TYPES.filter(t => t !== 'use' || c.gen.use);

// ---------- card builders ----------
// returns { q, choices: [{label, ok}], explain, type, cid }
export function buildCard(cid, type, H) {
  const c = byId[cid];
  let card;
  if (type === 'what') card = c.gen.what(H);
  else if (type === 'use') card = c.gen.use(H);
  else if (type === 'why') {
    if (Math.random() < 0.5) { // why -> what: a table moment, which idea decides it
      const others = shuffle(CONCEPTS.filter(o => o.id !== cid && !c.near.includes(o.id) && !o.near.includes(cid))).slice(0, 3);
      card = { q: `${pick(c.spots)} Which idea decides this?`, choices: shuffle([c, ...others]).map(o => ({ label: o.name, ok: o.id === cid })), explain: `${c.name}: ${c.what}` };
    } else { // what -> why
      const others = shuffle(CONCEPTS.filter(o => o.id !== cid)).slice(0, 2);
      card = { q: `${c.name}. Why does it matter at the table?`, choices: shuffle([c, ...others]).map(o => ({ label: o.why, ok: o.id === cid })), explain: `${c.name}: ${c.what}` };
    }
  } else { // lies
    card = { q: `${c.name}. Where does this rule of thumb mislead you?`, choices: shuffle([{ label: c.lies, ok: true }, ...c.fakes.map(l => ({ label: l, ok: false }))]), explain: `The real trap: ${c.lies}` };
  }
  return { ...card, type, cid };
}

// ---------- memory store ----------
function load() {
  try { const o = JSON.parse(localStorage.getItem(STORE)); if (o && o.items && typeof o.items === 'object') return o; } catch { /* fresh */ }
  return { v: 1, items: {}, swept: false };
}
function save(o) { try { localStorage.setItem(STORE, JSON.stringify(o)); } catch { /* full */ } }
export const key = (cid, type) => `${cid}:${type}`;
export function record(cid, type, ok, { sweep = false } = {}, today = dayOf()) {
  const o = load(), k = key(cid, type), e = o.items[k];
  let step;
  if (!ok) step = 0;
  else if (!e) step = sweep ? 2 : 1;          // quick check right: a week out; first right otherwise: 3 days
  else step = Math.min(e.step + 1, STEPS.length - 1);
  o.items[k] = { step, due: today + STEPS[step], last: today, ok: !!ok, n: (e?.n || 0) + 1, right: (e?.right || 0) + (ok ? 1 : 0) };
  save(o); refreshMenu();
  return o.items[k];
}
export function markSwept() { const o = load(); o.swept = true; save(o); refreshMenu(); }
// the home tile line, kept fresh while the panel covers the menu
export function refreshMenu() { try { const el = typeof document !== 'undefined' && document.getElementById('conceptSub'); if (el) el.textContent = menuLine(); } catch { /* no DOM */ } }
export const isSwept = () => load().swept || Object.keys(load().items).length > 0;
export const items = () => load().items;
// v12-diag: the result of each gap's hinge questions (js/diag.js), kept beside the memory items so Back up / Restore holds it. Never a
// memory item: answering a hinge card touches neither the schedule nor the meters.
export const diagStore = () => load().diag || {};
export function saveDiag(gap, rec) { const o = load(); o.diag = { ...(o.diag || {}), [gap]: rec }; save(o); }

// estimated recall: 90 percent on the due day (power curve); a missed card starts at 45 percent
export function recall(e, today = dayOf()) {
  if (!e) return null;
  const el = Math.max(0, today - e.last);
  if (!e.ok) return 0.45 / (1 + el / 9);
  const S = STEPS[e.step];
  return 1 / (1 + el / (9 * S));
}
export function meter(cid, today = dayOf(), its = items()) {
  const rs = typesOf(byId[cid]).map(t => recall(its[key(cid, t)], today)).filter(r => r != null);
  return rs.length ? rs.reduce((a, b) => a + b, 0) / rs.length : null;
}
export const level = (r) => r == null ? 'Not checked' : r >= 0.85 ? 'Strong' : r >= 0.6 ? 'Fading' : 'Weak';

// ---------- sessions ----------
export function dueCards(today = dayOf(), its = items()) {
  return Object.entries(its).filter(([, e]) => e.due <= today).sort((a, b) => a[1].due - b[1].due).map(([k]) => { const [cid, type] = k.split(':'); return { cid, type }; }).filter(x => byId[x.cid]);
}
export function newCards(today = dayOf(), its = items()) {
  const out = [];
  for (const c of CONCEPTS) {
    if (!its[key(c.id, 'what')]) continue; // not checked yet: the quick check introduces it
    const next = typesOf(c).find(t => !its[key(c.id, t)]);
    if (next) out.push({ cid: c.id, type: next });
  }
  return out;
}
// order so the same idea never shows twice in a row
export function interleave(cards) {
  const out = [], rest = cards.slice();
  while (rest.length) {
    const i = rest.findIndex(x => !out.length || x.cid !== out[out.length - 1].cid);
    out.push(rest.splice(i < 0 ? 0 : i, 1)[0]);
  }
  return out;
}
export const owed = (its = items()) => visible(its).filter(c => !its[key(c.id, 'what')]).map(c => c.id); // stage order
export function planSession({ size = 10, newCap = 4, today = dayOf(), practice = false } = {}) {
  const its = items(), ow = owed(its);
  // the quick check (or what is left of it after closing it early): one recall card per idea not yet checked
  if (ow.length) return { kind: 'learn', cards: ow.slice(0, newCap).map(cid => ({ cid, type: 'what', teach: true })) }; // B-084: taught, then asked
  let cards = dueCards(today, its).slice(0, size);
  if (cards.length < size) cards = cards.concat(shuffle(newCards(today, its)).slice(0, Math.min(newCap, size - cards.length)));
  if (!cards.length && practice) { // nothing due: practice the weakest ideas early
    const weak = CONCEPTS.map(c => [c, meter(c.id, today, its) ?? 0]).sort((a, b) => a[1] - b[1]).slice(0, 5);
    cards = weak.flatMap(([c]) => shuffle(typesOf(c).filter(t => its[key(c.id, t)])).slice(0, 2).map(t => ({ cid: c.id, type: t })));
    cards = cards.slice(0, size);
  }
  return { kind: practice ? 'practice' : 'review', cards: interleave(shuffle(cards)) };
}
export function menuLine(today = dayOf()) {
  const ow = owed().length;
  if (ow && !Object.keys(items()).length) return `Start: ${Math.min(ow, 4)} first ideas, about 5 minutes`;
  if (ow) return `${ow} new ideas to learn`;
  const d = dueCards(today).length, n = newCards(today).length;
  if (d) return `${d} to review${n ? ` · ${Math.min(n, 4)} new` : ''}`;
  if (n) return `${Math.min(n, 4)} new cards ready`;
  const ms = visible().map(c => meter(c.id, today)).filter(r => r != null), weak = ms.filter(r => r < 0.85).length;
  return weak ? `${weak} ideas fading` : 'All strong';
}
function nextDueText() {
  const ds = Object.values(items()).map(e => e.due); if (!ds.length) return '';
  const nd = Math.min(...ds), today = dayOf();
  if (nd <= today) return 'More due today.';
  const wd = new Date(nd * DAY).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
  return `Next review ${nd - today === 1 ? 'tomorrow' : wd}.`;
}

// ---------- rendering ----------
const meterHTML = (r) => {
  const lv = level(r), w = r == null ? 0 : Math.round(r * 100);
  return `<span class="cm-meter cm-${lv.split(' ')[0].toLowerCase()}" aria-label="${lv}"><i style="width:${w}%"></i></span><span class="cm-lv">${lv}</span>`;
};
const backHTML = (c, card) => `<div class="cc-back">
    <p class="cb-explain">${esc(card.explain)}</p>
    <div class="cc-sec"><span class="cc-k">Why it matters</span><p>${esc(c.why)}</p></div>
    <div class="cc-sec"><span class="cc-k">Where it comes from</span><p class="cc-formula">${esc(c.formula)}</p></div>
    ${GUIDE[c.id] ? `<div class="cc-sec" data-use="1"><span class="cc-k">Use it at the table</span><p>${esc(GUIDE[c.id].use)}</p></div>` : ''}
  </div>`;

// the back of a hinge card: the worked answer, the wrong rule his pick followed (when it followed one), why it matters
const hingeBackHTML = (card, i) => `<div class="cc-back"><p class="cb-explain">${esc(card.explain)}</p>${i >= 0 && !card.choices[i].ok && card.choices[i].note ? `<p data-diag-note>${esc(card.choices[i].note)}</p>` : ''}${card.why ? `<div class="cc-sec"><span class="cc-k">Why it matters</span><p>${esc(card.why)}</p></div>` : ''}</div>`;
// ctx: { openPanel, panelView, H, closePanel }
export async function openConcepts(ctx) {
  await loadRules().catch(() => null);
  try { setStage(getStage().stage); } catch { setStage(null); } // HEAL W2-WIRE: W2-CLIMB's stage.js (was a dynamic-import shim)
  home(ctx);
}
// HEAL W2-WIRE: one card straight from a link (the Why sheet), the same page the Concepts list opens
export async function openConceptCard(ctx, cid) {
  if (!byId[cid]) return;
  await loadRules().catch(() => null);
  try { setStage(getStage().stage); } catch { setStage(null); }
  page(ctx, cid);
}
const cardName = (id) => (byId[id] ? byId[id].name : null);
// the teach block (B-253): what, what you need first, use it at the table with a worked example, its rule, the next idea
function teachHTML(c, { door = true } = {}) {
  const g = GUIDE[c.id] || {};
  return `<div class="cc-teach" data-teach="${c.id}">
    <div class="cc-sec"><span class="cc-k">What it is</span><p>${esc(c.what)}</p></div>
    ${g.inputs ? `<div class="cc-sec" data-inputs="1"><span class="cc-k">What you need first</span><p>${esc(g.inputs)}</p></div>` : ''}
    ${g.use ? `<div class="cc-sec" data-use="1"><span class="cc-k">Use it at the table</span><p>${esc(g.use)}</p><p class="small" data-example="1"><b>Example:</b> ${esc(g.example)}</p></div>` : ''}
    ${ruleBoxHTML(ruleOf(c.id), { cardName })}
    ${door && g.next && byId[g.next] ? `<button class="btn ghost wide cc-next-door" type="button" data-door="${g.next}">Next idea: ${esc(byId[g.next].name)}</button>` : ''}</div>`;
}

function home(ctx) {
  const today = dayOf(), ow = owed().length, fresh0 = !Object.keys(items()).length;
  const due = dueCards(today).length, fresh = newCards(today).length;
  let top;
  if (ow && fresh0) top = `<div class="cc-top"><p class="cc-lead">Start with your chance to win and the price of a call.</p>
      <p class="small dim">Each new idea is taught first: what it is, how to use it at the table, an example. Then one question to lock it in.</p>
      <button class="btn primary wide cc-start" type="button" data-start="learn">Learn the first ideas</button></div>`;
  else if (ow) top = `<div class="cc-top"><p class="cc-lead">${ow} new ideas to learn${due ? ` · ${due} to review` : ''}.</p>
      <button class="btn primary wide cc-start" type="button" data-start="learn">Learn the next ideas</button>
      ${due ? '<button class="btn wide cc-start" type="button" data-start="review">Review first</button>' : ''}</div>`;
  else if (due || fresh) top = `<div class="cc-top"><p class="cc-lead">${due ? `${due} to review` : 'Nothing due'}${fresh ? ` · ${Math.min(fresh, 4)} new` : ''}</p>
      <button class="btn primary wide cc-start" type="button" data-start="review">Start review</button></div>`;
  else top = `<div class="cc-top"><p class="cc-lead">Nothing due. ${esc(nextDueText())}</p>
      <button class="btn wide cc-start" type="button" data-start="practice">Practice the weakest ideas</button></div>`;
  const rows = visible().map(c => `<button class="cc-row" type="button" data-cid="${c.id}" data-stage="${stageOf(c.id)}"><span class="cc-name">${esc(c.name)}</span>${meterHTML(meter(c.id, today))}</button>`).join('');
  const lat = later();
  ctx.openPanel('Concepts', `<div class="concepts">${top}
    <button class="btn wide cc-anchor" type="button" data-anchor="1">One bet, four numbers</button>
    <h4>Your ideas</h4><p class="small dim">In the order to learn them. Memory is estimated from your answers and fades with time.</p>
    <div class="cc-list">${rows}</div>
    ${lat.length ? `<h4>Later</h4><p class="small dim">These open as you climb: they matter against good players more than at a loose table.</p><div class="cc-list">${lat.map(c => `<div class="cc-row cc-row-static" data-later="${c.id}"><span class="cc-name">${esc(c.name)}</span></div>`).join('')}</div>` : ''}</div>`);
  const body = ctx.panelView();
  body.addEventListener('click', (e) => {
    const s = e.target.closest('[data-start]');
    if (s) { const kind = s.dataset.start; run(ctx, kind === 'learn' ? planSession() : kind === 'review' ? reviewPlan() : planSession({ practice: kind === 'practice' })); return; }
    const r = e.target.closest('[data-cid]'); if (r) { page(ctx, r.dataset.cid); return; }
    if (e.target.closest('[data-anchor]')) anchor(ctx);
  });
}
// review without the new-ideas step (due cards first)
function reviewPlan(today = dayOf()) { const its = items(); return { kind: 'review', cards: interleave(shuffle(dueCards(today, its).slice(0, 10))) }; }

// concept page: a card he has met: recall first, then reveal; a new one: taught first (B-084)
function page(ctx, cid) {
  const c = byId[cid], met = !!items()[key(cid, 'what')];
  ctx.openPanel(c.name, `<div class="concepts cc-page">
    ${met ? `<p class="cc-lead">Recall it first: what is it, and why does it matter?</p>
    <p class="small dim">Say it to yourself, then reveal.</p>
    <button class="btn primary wide reveal" type="button">Reveal</button>` : ''}
    <div class="cc-reveal"${met ? ' hidden' : ''}>
      ${teachHTML(c)}
      <div class="cc-sec"><span class="cc-k">Why it matters</span><p>${esc(c.why)}</p></div>
      <div class="cc-sec"><span class="cc-k">Where it comes from</span><p class="cc-formula">${esc(c.formula)}</p></div>
      <div class="cc-sec"><span class="cc-k">When it lies</span><p>${esc(c.lies)}</p></div>
      <button class="btn wide cc-practice" type="button">${met ? 'Practice this idea' : 'Ask me one question'}</button>
    </div></div>`);
  const body = ctx.panelView();
  body.querySelector('.reveal')?.addEventListener('click', (e) => { e.currentTarget.remove(); body.querySelector('.cc-reveal').hidden = false; });
  body.querySelector('[data-door]')?.addEventListener('click', (e) => page(ctx, e.currentTarget.dataset.door));
  body.querySelector('.cc-practice').addEventListener('click', () => {
    const its = items();
    const ts = typesOf(c).filter(t => its[key(cid, t)] || t === 'what');
    run(ctx, { kind: met ? 'practice' : 'learn', cards: met ? shuffle(ts).slice(0, 3).map(t => ({ cid, type: t })) : [{ cid, type: 'what' }] });
  });
}

// anchor table: tap a cell to reveal it (retrieval first), or show all
function anchor(ctx) {
  const cols = [['potOdds', 'Caller needs'], ['mdf', 'Must defend'], ['alpha', 'Bluff needs'], ['bluffShare', 'Bettor bluffs']];
  const rows = SIZES.map(([f, name]) => `<tr><th>${name}</th>${cols.map(([k]) => `<td><button class="cc-cell" type="button" data-v="${pc(M[k](1, f))}">?</button></td>`).join('')}</tr>`).join('');
  ctx.openPanel('One bet, four numbers', `<div class="concepts cc-anchor-page">
    <p class="small dim">Every number comes from the pot and the bet. Say each one, then tap it to check. Numbers are percent.</p>
    <table class="cc-table"><thead><tr><th>Bet</th>${cols.map(([, t]) => `<th>${t}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>
    <button class="btn wide cc-showall" type="button">Show all</button>
    <div class="cc-sec"><span class="cc-k">Patterns to remember</span>
      <p>What the caller needs equals the share of bluffs the bettor should have: the same number seen from the other seat.</p>
      <p>Must defend + bluff needs = 100 percent: the bettor’s bluff and the caller’s defense are two sides of one fact.</p></div>
    <div class="cc-sec"><span class="cc-k">Where they come from</span>
      <p class="cc-formula">Caller needs = bet ÷ (pot + 2 × bet)<br>Must defend = pot ÷ (pot + bet)<br>Bluff needs = bet ÷ (pot + bet)<br>Bettor bluffs = bet ÷ (pot + 2 × bet)</p></div></div>`);
  const body = ctx.panelView();
  body.addEventListener('click', (e) => {
    const cell = e.target.closest('.cc-cell'); if (cell) { cell.textContent = cell.dataset.v; cell.classList.add('on'); return; }
    if (e.target.closest('.cc-showall')) body.querySelectorAll('.cc-cell').forEach(x => { x.textContent = x.dataset.v; x.classList.add('on'); });
  });
}

// a run of cards; misses come back 3 cards later (once), then the summary
// v12-diag: a HINGE card is a Concepts card whose wrong choices each name one misunderstanding (Wiliam, hinge questions). plan.kind 'diag' =
// {cid, type:'hinge', card:{heading, q, choices:[{label, ok, m, note}], explain}} cards; the answers are collected in plan.picks and the run
// ends in plan.finish(ctx, picks) instead of the memory summary. A hinge answer is never recorded, requeued or scheduled.
export function run(ctx, plan) {
  const today = dayOf(), queue = plan.cards.slice(), touched = new Map(), back = new Set();
  let n = 0, right = 0, total = 0;
  const before = (cid) => { if (!touched.has(cid)) touched.set(cid, meter(cid, today)); };
  const next = () => {
    if (!queue.length) { if (plan.finish) return plan.finish(ctx, plan.picks); if (plan.kind === 'sweep' || plan.kind === 'learn') markSwept(); return summary(ctx, plan, touched, right, total); }
    const nx = queue.shift(), { cid, type } = nx, c = byId[cid];
    if (nx.teach) { // B-084: taught before it is asked
      ctx.openPanel('New idea', `<div class="concepts cc-card cc-learn" data-cid="${cid}" data-learn="1"><p class="cc-meta"><span class="cc-tag">New idea</span><span>${esc(c.name)}</span><span class="cc-count">${queue.length + 1} left</span></p>
        ${teachHTML(c, { door: false })}<div class="drill-next-bar"><button class="btn primary wide drill-next" type="button" data-ask-me="1">Now one question</button></div></div>`, { replace: true });
      ctx.panelView().querySelector('[data-ask-me]').addEventListener('click', () => { queue.unshift({ cid, type }); next(); });
      return;
    }
    const hinge = type === 'hinge', card = nx.card || buildCard(cid, type, ctx.H);
    before(cid); n++;
    const left = queue.length;
    const tag = { what: 'Recall', why: 'Why', lies: 'When it lies', use: 'Use it', hinge: 'Check' }[type];
    ctx.openPanel(plan.kind === 'learn' ? 'New ideas' : plan.kind === 'diag' ? 'Quick check' : 'Concepts', `<div class="concepts cc-card" data-cid="${cid}" data-type="${type}">
      <p class="cc-meta"><span class="cc-tag">${tag}</span><span>${esc(card.heading || c.name)}</span><span class="cc-count">${left} left</span></p>
      <p class="quiz-spot">${esc(card.q)}</p>
      <div class="quiz-acts cc-acts${card.choices.some(ch => ch.label.length > 22) ? ' cc-long' : ''}">${card.choices.map((ch, i) => `<button class="btn" type="button" data-i="${i}">${esc(ch.label)}</button>`).join('')}<button class="btn ghost cc-dunno" type="button" data-i="-1">${hinge ? 'Not sure' : 'Don’t remember'}</button></div>
      <div class="cc-out"></div></div>`, { replace: true });
    const body = ctx.panelView(), acts = body.querySelector('.cc-acts');
    acts.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-i]'); if (!b || acts.dataset.done) return;
      acts.dataset.done = '1';
      const i = +b.dataset.i, ok = i >= 0 && !!card.choices[i].ok;
      acts.querySelectorAll('button').forEach((x) => { x.disabled = true; const k = +x.dataset.i; if (k === i) { x.classList.add('chosen'); if (!ok) x.classList.add('chosen-wrong'); } if (k >= 0 && card.choices[k].ok) x.classList.add('rec', 'coach-pick'); });
      total++; if (ok) right++;
      if (hinge) plan.picks.push(i < 0 ? 'unsure' : ok ? 'ok' : card.choices[i].m);
      const isRetry = back.has(key(cid, type));
      if (!hinge && !isRetry && !(plan.kind === 'practice' && ok)) record(cid, type, ok, {}, today);
      // a wrong pick comes back once, a few cards later; "Don't remember" is shown the answer now and comes back tomorrow (B-235: not both)
      const requeue = !hinge && !ok && i >= 0 && !isRetry;
      if (requeue) { back.add(key(cid, type)); queue.splice(Math.min(3, queue.length), 0, { cid, type }); }
      body.querySelector('.cc-out').innerHTML = `<p><span class="grade ${ok ? 'qok' : 'qno'}">${ok ? 'Correct' : i < 0 ? (hinge ? 'Not sure' : 'Not remembered') : 'Not quite'}</span>${hinge ? '' : requeue ? ' <span class="small dim">It comes back in a few cards.</span>' : !ok ? ' <span class="small dim">It comes back tomorrow.</span>' : ''}</p>${hinge ? hingeBackHTML(card, i) : backHTML(c, card)}`;
      const nb = document.createElement('div'); nb.className = 'drill-next-bar';
      nb.innerHTML = `<button class="btn primary wide drill-next" type="button">${queue.length ? 'Next card' : 'Finish'}</button>`;
      body.appendChild(nb);
      nb.querySelector('.drill-next').addEventListener('click', (ev) => { ev.stopPropagation(); next(); });
    });
  };
  next();
}

function summary(ctx, plan, touched, right, total) {
  if (right > 0) notePractice(); /* earned streak: a day counts only with something right */
  const today = dayOf();
  const rows = [...touched.entries()].map(([cid, r0]) => ({ c: byId[cid], r0, r1: meter(cid, today) }));
  const back = rows.filter(x => level(x.r1) === 'Strong' && x.r0 != null && level(x.r0) !== 'Strong');
  const weak = rows.filter(x => level(x.r1) !== 'Strong');
  ctx.openPanel(plan.kind === 'learn' ? 'New ideas done' : 'Session done', `<div class="concepts cc-sum">
    ${total ? sessionTilesHTML({ right, n: total, scoreAttrs: 'class="cc-lead-n"' }) : `<p class="cc-lead">${right} of ${total} right.</p>`}
    ${back.length ? `<p class="cc-earned">Back to strong: ${back.map(x => esc(x.c.name)).join(', ')}.</p>` : ''}
    ${weak.length ? `<p class="small dim">Coming back soon: ${weak.map(x => esc(x.c.name)).join(', ')}.</p>` : ''}
    <div class="cc-list">${rows.map(x => `<div class="cc-row cc-row-static"><span class="cc-name">${esc(x.c.name)}</span>${meterHTML(x.r1)}</div>`).join('')}</div>
    <p class="small dim">${esc(nextDueText())}</p>
    <div class="drill-next-bar"><button class="btn primary wide drill-next" type="button">Back to Concepts</button></div></div>`, { replace: true });
  ctx.panelView().querySelector('.drill-next').addEventListener('click', () => { ctx.closePanel(); home(ctx); });
}
