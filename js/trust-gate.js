// Trust gate (Levi, 2026-12-03: "I need to trust that this app will get my post-flop game where it needs to go").
// Run 8's table model agreed with only 3 of 8 sourced direction claims (tools/score/v8/claims.md). In the spot families whose
// claims still fail, the "vs this table" pick is shown only when it points the way the research says; otherwise it is withheld
// (labelled fallback, never graded as a table answer).
//
// HEAL/W1-POOL (B-098 a, B-238 a): the gate is now two-sided.
//   1. River facing a bet (C3 passive raise, C4 maniac call-down, C7 passive double barrel): a call or raise pick is withheld
//      (A-RIVER narrowed it: heads-up calls are shown, see below).
//   2. Three or more players, ANY street (C8 and the multiway model bias; was the turn only): a bet or raise pick is withheld.
//      (v10-mw: except a value bet with a very strong hand, see mwValueBet below.)
//   3. A bet or raise from a weak hand into a player read as a calling station ("care" answers; B-238): withheld until the B-096
//      retune is verified on real play. answer.bluffVsStation (poolbr) marks them; baked drills without the field are matched on the
//      old care sentence ("Our model has ... folding to a bet").
// HEAL/A-RIVER: the river claims C3, C4 and C7 (all heads-up, call vs fold) now pass (tools/heal/river-claims-test.js), so a heads-up
// river CALL pick is shown again: call and fold are both trusted there (two-sided). Still withheld: a river raise (no claim tests it)
// and a river call with three or more players (no claim covers multiway rivers).
// A withheld answer facing a bet on the turn or river is still graded, two-sided, on price: gradeWithheld() compares hero's chance to
// win against the hands that act this way (answer.price.eq) with the price (answer.price.need). A fold far above the price is a miss,
// exactly like a call far below it (a gate that can only say "right" for folding trains folding).
import { fineBar } from './grade.js';
export const PRICE_MARGIN = 0.10; // ten points either side of the price is "close" (not graded either way)

const kind = (pick) => String(pick || '').split(':')[0];
const CARE_RE = /^Our model has .* folding to a bet/;
// Gauge v10-mw (2026-12-15, tools/score/v10-mw/claims.md, tools/heal/mw-value-claims-test.js: M1-M6 pass): a multiway VALUE bet is
// shown and graded. That is a bet (no bet to face) with a very strong made hand: two pair using both cards, a set, trips with a good
// kicker, a straight or better (handclass.js veryStrong / monster = the 4-word class 'monster', passed as hclass). One pair and air
// (C5, C8), every multiway raise, and a bet with no hand class stay withheld. A tougher table is already covered by the engine's own
// softenPick (the shown pick moves when a tougher pool punishes it); the test reports what the bet gives up against that table.
export const mwValueBet = ({ toCall, pick, hclass }) => kind(pick) === 'bet' && !(toCall > 0) && hclass === 'monster';
// Gauge v11-mwr (tools/score/v11-mwr/claims.md, tools/heal/mw-raise-claims-test.js: R1-R5): a multiway RAISE of a bet on the flop or turn
// with a very strong hand (hclass 'monster') is shown. Every river raise, one pair, air and a raise with no hand class stay withheld;
// the river rules and the bluff-into-station rule are checked before this one in untrustedPick.
export const mwValueRaise = ({ street, toCall, pick, hclass }) => kind(pick) === 'raise' && toCall > 0 && (street === 'flop' || street === 'turn') && hclass === 'monster';
export function untrustedPick({ street, toCall, nPlayers, pick, answer = null, reason = null, hclass = null }) {
  const a = kind(pick);
  const aggressive = a === 'bet' || a === 'raise';
  const reasonText = typeof reason === 'string' ? reason : reason && reason.text;
  if (aggressive && ((answer && answer.bluffVsStation) || (reasonText && CARE_RE.test(reasonText)))) return 'betting or raising a weak hand into a player who calls too much';
  if (street === 'river' && toCall > 0 && a !== 'fold') {
    if (a === 'raise') return 'raising a river bet';
    if (nPlayers !== 2) return 'calling a river bet with three or more players'; // unknown player count stays withheld
  }
  if (nPlayers >= 3 && aggressive && !mwValueBet({ toCall, pick, hclass }) && !mwValueRaise({ street, toCall, pick, hclass })) return `${a === 'raise' && toCall > 0 ? 'raising' : 'betting'} the ${street} with three or more players`;
  return null;
}
// a baked spot (drills, items) carries the engine's flag as s.bluffVsStation and a build-time verdict as s.withheld (W1-WIRE)
export const keepSpot = (s) => !(s && s.withheld) && !untrustedPick({ ...s, answer: s && (s.answer || (s.bluffVsStation ? { bluffVsStation: true } : null)) });

// Two-sided grade of a withheld facing-bet answer. price = answer.price {eq, need}; chosen = 'fold' | 'call' | 'raise' (or a key).
// -> null when not gradable here, else { verdict: 'miss' | 'fine', eq, need, margin, side: 'over-fold' | 'over-call' | null, missBy }.
// The ledger (club-post-leaks.js) books 'miss' as a facing-bet mistake in the direction named by `side` (W1-LEDGER wires it).
export function gradeWithheld({ street, toCall, price, chosen }) {
  if (!(toCall > 0) || !price || !(street === 'turn' || street === 'river')) return null;
  const { eq, need } = price;
  if (!Number.isFinite(eq) || !Number.isFinite(need)) return null;
  const c = kind(chosen);
  const out = { eq, need, margin: PRICE_MARGIN, verdict: 'fine', side: null, missBy: 0 };
  if (c === 'fold' && eq >= need + PRICE_MARGIN) { out.verdict = 'miss'; out.side = 'over-fold'; out.missBy = +(eq - need).toFixed(3); }
  else if ((c === 'call' || c === 'raise') && eq <= need - PRICE_MARGIN) { out.verdict = 'miss'; out.side = 'over-call'; out.missBy = +(need - eq).toFixed(3); }
  return out;
}
// One object for a table answer's gate state (data only; screens word it): { withheld, priceGrade(chosen) }.
export function gateOf(answer, { street, toCall, nPlayers }) {
  const withheld = answer ? untrustedPick({ street, toCall, nPlayers, pick: answer.pick, answer, reason: answer.reason }) : null;
  return { withheld, twoSided: !!(withheld && toCall > 0 && (street === 'turn' || street === 'river') && answer && answer.price),
    price: answer ? answer.price || null : null };
}

// ---- The side judgement (2026-12-22): what can still be said honestly when the table answer is withheld, so the app does not let him off.
// Never a vs-this-table grade and never in the record: it is stored apart (rec.side) and labelled by its own kind.
//   kind 'price': a call or a fold against the price (answer.price), outside PRICE_MARGIN. On the flop and turn a call under the price is
//     only named when the engine's own call value is not a gain either (later streets can pay for a draw), and a flop fold over the price is
//     not named (his win chance there is before two more bets). Raises are never judged on price: folds are not in it.
//   kind 'bound': the withheld pick is a bet or raise the model is known to overrate (C5, C8, B-238), and passing gives up no more than the
//     Fine bar even on those kind numbers, so passing is fine; or he folded where the call alone, which the gate does trust, wins clearly.
// -> null | { kind, verdict: 'miss' | 'fine' | 'close', say: 'fold' | 'call' | null, alt: the withheld play, eq, need, bb }
export function sideJudge({ street, toCall, nPlayers, answer, chosen, pot, hclass = null }) {
  if (!answer || !answer.options) return null;
  const c = kind(chosen), P = answer.options.find(o => o.key === answer.pick), call = answer.options.find(o => o.key === 'call');
  const mine = answer.options.find(o => o.key === c);
  const why = untrustedPick({ street, toCall, nPlayers, pick: answer.pick, answer, reason: answer.reason, hclass });
  if (!why || !P || !(c === 'fold' || c === 'call' || c === 'check')) return null;
  const bar = fineBar(pot), callOk = !!call && !untrustedPick({ street, toCall, nPlayers, pick: 'call', answer: null });
  const p = answer.price, alt = kind(answer.pick); // the withheld play, which stays unjudged
  if (toCall > 0 && p && Number.isFinite(p.eq) && Number.isFinite(p.need)) {
    const out = { kind: 'price', eq: p.eq, need: p.need, bb: null }, under = p.eq <= p.need - PRICE_MARGIN, over = p.eq >= p.need + PRICE_MARGIN;
    if (under && c === 'call' && !(callOk && street !== 'river' && call.bb > 0)) return { ...out, verdict: 'miss', say: 'fold' };
    if (under && c === 'fold' && !(callOk && call.bb > bar)) return { ...out, verdict: 'fine', say: 'fold' };
    if (over && c === 'call' && !(callOk && call.bb < -bar)) return { ...out, verdict: 'fine', say: 'call', ...(alt === 'raise' ? { alt } : {}) };
    if (over && c === 'fold' && street !== 'flop') return { ...out, verdict: 'miss', say: 'call' };
    if (!under && !over && street === 'river') return { ...out, verdict: 'close', say: null };
  }
  if (callOk && c === 'fold' && call.bb > bar && call.lo > 0) return { kind: 'bound', verdict: 'miss', say: 'call', bb: +call.bb.toFixed(1) };
  const overrated = nPlayers >= 3 || /calls too much/.test(why);
  if (overrated && mine && /^(bet|raise)/.test(answer.pick) && P.bb - mine.bb <= bar) return { kind: 'bound', verdict: 'fine', say: null, alt, bb: +Math.max(0, P.bb - mine.bb).toFixed(1) };
  return null;
}
