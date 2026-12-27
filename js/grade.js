// THE grade scale (HEAL W1-GRADE, B-252). One scale, four words, the same on every surface:
//   Best        the pick, or an option worth the same (loss under ZERO_BB)
//   Fine        loses at most fineBar(pot) against the pick: never red
//   Mistake     loses more than that; always carries "-N BB" (one rounding, r1). "Mistake: size" when only the size differs
//   Not graded  always with why (too early, not trusted here yet, not solved, ...)
// Pure: no DOM, no storage, node-importable. Every surface (table chip, replay, review, drills, warm-up, Ladder judge,
// leak isMistake) goes through gradeLoss() (directly or via br-view.js gradeOptions/gradeBr, or recordGrade for stored records).
//
// The Fine bar (B-004 a, B-109 a, B-252): fineBar(pot) = clamp(10% of the pot, 1 BB, 1.5 BB).
//   - under 1 BB is never red (B-109 a): the floor.
//   - never Fine above ~1.5 BB (B-109 a): the ceiling.
//   - in between it follows the pot (10%), so 1.2 BB lost in a 12 BB pot is Fine, in a 6 BB pot a Mistake.
//   Band overlap no longer decides Fine vs Mistake (B-109: the tier follows BB and pot size). D24 (PROOF, 2026-12-18): a loss over
//   the bar whose pick range reaches the chosen option's range is 'close', "Too close to call" (amber, a cost range, never a miss).
//   The brief's "min(1 BB, 10% pot)" can't hold together with "under 1 BB never red" in pots under 10 BB; the floor wins
//   (an explicit rule), recorded in SPEC.md.

export const ZERO_BB = 0.05;           // under this a loss is no loss (B-167: never "Mistake -0.0 BB")
export const FINE_FLOOR_BB = 1, FINE_CEIL_BB = 1.5, FINE_POT_SHARE = 0.10;
export const CLOSE_MAX_BB = 3;        // D24 within Levi's B-004 (a): from 3 BB lost it is a Mistake however wide the ranges
export const MIX_MIN = 0.03;           // Balanced without option values: an action played under 3% of the time is outside the mix
export const MIX_MAIN = 0.15;          // ... 15% or more (or the top action) is a main line
export const PRICE_EXPLOIT = 1.0;      // a Balanced value is trusted at or below 1% of the pot exploitable (run6-price-test: worst miss 0.2 pot)
export const ERR_PER_EXPLOIT = 0.2;    // pot share of value error per percent exploitable (same fit, LOG.md run 6)
export const OFFTREE_TOL = 0.2;        // |log(his size / option size)| under this = the option he chose (about +-20%)

export const r1 = (x) => Math.round((+x || 0) * 10) / 10;
export const fineBar = (pot) => (pot > 0 ? Math.min(FINE_CEIL_BB, Math.max(FINE_FLOOR_BB, FINE_POT_SHARE * pot)) : FINE_FLOOR_BB);

export const WORDS = { best: 'Best', fine: 'Fine', mistake: 'Mistake', close: 'Too close to call', none: 'Not graded' };
export const CLS = { best: 'g', fine: 'g', mistake: 'r', close: 'y', none: 'n' }; // red only for Mistake (B-224); amber for Too close to call (D24)
// why a step is not graded (the chip's second line and the replay say this)
export const WHY = {
  early: 'too early',
  untrusted: 'not trusted here yet',
  unsolved: 'not solved for this spot',
  unreached: 'not reached with this hand',
  insane: 'the numbers failed a check',
  estimate: 'no table answer was ready',
  offmenu: 'your size is far off every size we price',
  rough: 'rough ranges: an estimate, not a solve',
};

const bbStr = (x) => `${r1(x).toFixed(1)} BB`;

// THE grade. o = { same, lossBB, pot, sizeOnly, priced = true, est = false, none = null (a WHY key or text) }
// -> { tier, word, cls, bb, why, label, sizeOnly, est, priced }
//   bb: the one BB number for this step (rounded once, r1), null when not priced or not graded
//   label: what a chip prints ("Best" | "Fine" | "Mistake -2.3 BB" | "Mistake: size -2.3 BB" | "Not graded")
export function gradeLoss(o = {}) {
  if (o.none) {
    const why = WHY[o.none] || String(o.none);
    return { tier: 'none', word: WORDS.none, cls: CLS.none, bb: null, why, label: WORDS.none, sizeOnly: false, est: false, priced: false };
  }
  const priced = o.priced !== false;
  const loss = priced ? Math.max(0, +o.lossBB || 0) : null;
  const est = !!o.est;
  let tier;
  if (o.same) tier = 'best';
  else if (!priced) tier = o.unpricedTier || 'mistake';
  else if (loss < ZERO_BB) tier = 'best';
  else if (r1(loss) <= fineBar(o.pot)) tier = 'fine';
  else if (o.overlap && r1(loss) < CLOSE_MAX_BB) tier = 'close'; // D24: the pick's 95% range reaches the chosen one's, so the evidence can't call it wrong
  else tier = 'mistake';
  const sizeOnly = !!o.sizeOnly && tier === 'mistake';
  const bb = priced ? (tier === 'best' ? 0 : r1(loss)) : null;
  const word = tier === 'mistake' && sizeOnly ? 'Mistake: size' : WORDS[tier];
  const range = tier === 'close' ? closeRange(o, loss) : null;
  // D20: a flop/turn table answer plays his later streets by a heuristic, so its BB is a lower bound: "at least"
  const label = tier === 'mistake' ? (priced ? `${word} ${o.atLeast ? 'at least ' : ''}−${bbStr(bb)}` : `${word} · no BB price`) : tier === 'close' ? `${word} · ${range}` : word;
  return { tier, word, cls: CLS[tier], bb, why: tier === 'close' ? 'the two plays are too close for the numbers to split' : est ? 'estimate: your size is between two sizes we price' : null, label, sizeOnly, est, priced, ...(range ? { range } : {}) };
}
// ---- ROUGH: the one rule for "this answer is a guess, not a solve" (2026-12-22). A rough answer never prints the word Mistake (nor Best):
// the chip is the neutral "Rough guess: raise". Live spot: a preflop spot labelled estimate / approximate / thin (coverage.js), a postflop
// first estimate, a solve on guessed ranges or one that has not settled (D19). Stored record: the same facts as logged.
// Exception, plain(): a choice every chart we have rules out (each plays one other action at least PLAIN_FREQ of the time) is wrong by any answer.
export const PLAIN_FREQ = 0.99;
export function roughSpot(sp, street) {
  if (!sp || sp.unreached) return false;
  if (street === 'preflop') return !!(sp.estimateSpot || sp.rare || (sp.quality && sp.quality !== 'exact'));
  if (isRoughLive(sp.live) || (sp.estimate && !sp.solved) || sp.estimateSpot) return true;
  return !sp.three && !!sp.solved && !!sp.live && balancedProvenance(sp).kind === 'early';
}
export const roughRecord = (d) => !!d && !d.unreached && !d.br && !d.plain && !(d.mode === 'clubwpt' && d.street && d.street !== 'preflop')
  && (!!d.rough || d.estimate === true || d.quality === 'approx' || d.quality === 'estimate');
export function plainWrong(charts, t) {
  if (!charts || !charts.length || charts.some(c => !c)) return false;
  const tops = charts.map(c => { const k = topT(c); return freqOf(c, k) >= PLAIN_FREQ ? k : null; });
  return !!tops[0] && tops[0] !== t && tops.every(k => k === tops[0]);
}
const ROUGH_VERB = { f: 'fold', r: 'raise' };
export function roughGrade(mix, facing = true) {
  const t = topT(mix), w = ROUGH_VERB[t] || (facing ? 'call' : 'check');
  return { ...gradeLoss({ none: 'rough' }), word: 'Rough guess', label: `Rough guess: ${w === 'raise' && !facing ? 'bet' : w}`, why: 'a guess, not a solve' };
}
export const isMistakeTier = (t) => t === 'mistake';
export const atLeastStreet = (street) => street === 'flop' || street === 'turn'; // D20
// D24: what a Too-close-to-call step could cost, as a range ("0 to 23 BB"). o.lossLo / o.lossHi when the caller has the bands.
function closeRange(o, loss) {
  const lo = Math.max(0, r1(o.lossLo ?? 0)), hi = Math.max(r1(o.lossHi ?? loss), r1(loss));
  return `costs 0 to ${hi.toFixed(1)} BB`.replace('0 to', lo > 0 ? `${lo.toFixed(1)} to` : '0 to');
}

// Old stored words and tiers (before HEAL) -> the new tier, re-graded from the stored loss when there is one.
// 'good' -> fine/best, 'close' -> fine or mistake by loss, 'rare' (Balanced, in the mix) -> fine.
export function tierFromOld(tier, lossBB, pot) {
  if (tier === 'best' || tier === 'none') return tier;
  if (typeof lossBB === 'number') { const t = gradeLoss({ same: false, lossBB, pot, overlap: tier === 'close' }).tier; return t; }
  if (tier === 'good' || tier === 'rare' || tier === 'fine' || tier === 'close') return 'fine';
  return 'mistake';
}

// ---- Balanced (B-255): by EV loss where the solver gives values, frequency only as a tie-break.
// rec-like input: { mix: [{t, freq}], values: [EV per mix row] | null, chosen|t: 'f'|'c'|'r', exploit (% pot) | null, pot, risk }
// The BB cost of the chosen action against the solver's best, or null when it cannot be priced honestly
// (same rule history.priceOf has used since run 6: a measured exploit at or under 1% of pot, minus the measured error, capped).
export function riskOf(rec) {
  if (rec.risk != null) return rec.risk;
  if (rec.facing && rec.need != null && rec.need < 1) return rec.need * (rec.pot || 0) / (1 - rec.need);
  const amt = (rec.mix || []).map(m => +(/[\d.]+/.exec(m.label || '') || [0])[0]).filter(Number.isFinite);
  return amt.length ? Math.max(...amt) : 0;
}
export const priceBound = (rec) => (rec.pot || 0) + riskOf(rec);
export function balancedLoss(rec) {
  const t = rec.chosen ?? rec.t;
  if (!rec.values || !rec.values.length || !rec.mix || typeof rec.exploit !== 'number' || rec.exploit < 0 || rec.exploit > PRICE_EXPLOIT) return null;
  const best = Math.max(...rec.values);
  const mine = rec.mix.map((m, i) => ({ m, v: rec.values[i] })).filter(x => x.m.t === t && Number.isFinite(x.v)).map(x => x.v);
  if (!mine.length || !Number.isFinite(best)) return null;
  const raw = Math.max(0, best - Math.max(...mine));
  return Math.min(Math.max(0, raw - ERR_PER_EXPLOIT * rec.exploit * (rec.pot || 0)), priceBound(rec));
}
// preflop option values aligned to the mix (none ship today; kept so a later overnight solve can price preflop, B-093)
export function preflopLoss(rec) {
  const t = rec.chosen ?? rec.t;
  if (!rec.values || !rec.values.length || !rec.mix || rec.values.length !== rec.mix.length) return null;
  const best = Math.max(...rec.values);
  const mine = rec.mix.map((m, i) => ({ m, v: rec.values[i] })).filter(x => x.m.t === t && Number.isFinite(x.v)).map(x => x.v);
  if (!mine.length || !Number.isFinite(best)) return null;
  return Math.min(100, Math.max(0, best - Math.max(...mine)));
}
const freqOf = (mix, t) => (mix || []).reduce((a, m) => a + (m.t === t ? m.freq : 0), 0);
const topT = (mix) => { const by = {}; for (const m of mix || []) by[m.t] = (by[m.t] || 0) + m.freq; const ks = Object.keys(by); return ks.length ? ks.reduce((a, b) => (by[b] > by[a] ? b : a)) : null; };
// -> gradeLoss result. With values: loss -> Best/Fine/Mistake -N BB; an equal-value play the solver itself never makes is Fine
// (tie-break), never red. Without values: in the mix -> Best (main line) or Fine (a rarer equilibrium play, B-255: not "Rare"),
// outside it (< 3%) -> Mistake with no BB price (B-046: a frequency gap is never printed as BB).
export function balancedGrade(rec) {
  if (rec.unreached) return gradeLoss({ none: 'unreached' });
  const t = rec.chosen ?? rec.t, mix = rec.mix || [];
  const f = freqOf(mix, t), top = topT(mix) === t;
  const loss = rec.street === 'preflop' ? preflopLoss(rec) : balancedLoss(rec);
  if (loss != null) {
    const g = gradeLoss({ same: false, lossBB: loss, pot: rec.pot });
    if (g.tier === 'best' && !top && f < MIX_MIN) return { ...gradeLoss({ same: false, lossBB: Math.max(ZERO_BB, loss), pot: rec.pot }), tier: 'fine', word: WORDS.fine, label: WORDS.fine, cls: CLS.fine, bb: r1(loss) };
    return g;
  }
  if (top || f >= MIX_MAIN) return gradeLoss({ same: true });
  if (f >= MIX_MIN) return { ...gradeLoss({ same: false, priced: false, unpricedTier: 'fine' }) };
  return gradeLoss({ same: false, priced: false });
}
// B-255 for the leak lists: a Balanced decision is a leak only when it is a real cost. Priced: a Mistake on the scale.
// Unpriced: outside the mix (< 3%). A zero-cost mixed play (in the mix, or priced under the bar) is never a leak.
export const balancedIsMistake = (rec) => balancedGrade(rec).tier === 'mistake';

// ---- provenance of a Balanced answer (B-211)
// solved: a measured exploitability at or under PRICE_EXPLOIT (1% of the pot; the same bar the BB price needs).
// early:  no measurement yet (every depth-limited flop) or above the bar. The label says so; numbers stay visible.
// reply:  his hand is outside the range the solve plays here, so the answer is the best reply for his exact hand (B-199).
// D22/D30/D29/D31/D5 (PROOF wording batch, 2026-12-18): the label says what kind of answer it is.
//   rough:  a live solve on guessed ranges (limper's Chen range, off-size raise, or carried from one) is an estimate, never graded
//   lib:    an overnight flop solve has no river betting (D7) -> "Balanced (no river betting)"; a limp/iso line is solved on the
//           table's preflop ranges for both players (D30) -> "Solved from the table's preflop ranges"
//   multi:  3+ players has no safe equilibrium (D5) -> "Self-play answer", never "unbeatable" or "GTO"
export const ROUGH_LABEL = 'Estimate (rough ranges)', LIB_LABEL = 'Balanced (no river betting)', LIB_LIMP_LABEL = "Solved from the table's preflop ranges", MULTI_LABEL = 'Self-play answer';
export const isLimpLine = (line) => /-(LMP|ISO)/.test(String(line || ''));
export const isRoughLive = (live) => !!live && !live.lib && (live.source === 'rough' || live.source === 'narrowed');
export function balancedProvenance(sp) {
  if (!sp) return { kind: 'none', label: 'Balanced' };
  const live = sp.live;
  if (isRoughLive(live)) return { kind: 'estimate', label: ROUGH_LABEL, iter: live.iter ?? null, exploit: live.exploit ?? null };
  if (live && live.lib) return { kind: 'solved', label: isLimpLine(sp.lib && sp.lib.line) ? LIB_LIMP_LABEL : LIB_LABEL, iter: live.iter ?? null, exploit: live.exploit ?? null, depthLimited: true };
  if (sp.three) return { kind: 'multi', label: MULTI_LABEL };
  if (live && live.reply) return { kind: 'reply', label: 'Balanced (best reply for your hand)', iter: live.iter ?? null, exploit: live.exploit ?? null };
  if (live && !live.pending && !live.error && live.iter != null) {
    const solved = typeof live.exploit === 'number' && live.exploit <= PRICE_EXPLOIT;
    return { kind: solved ? 'solved' : 'early', label: solved ? 'Balanced' : 'Balanced (early solve)', iter: live.iter, exploit: live.exploit ?? null, depthLimited: !!live.depthLimited };
  }
  if (live && live.error) return { kind: 'estimate', label: 'Balanced (estimate)' };
  if (live && live.pending) return { kind: 'early', label: 'Balanced (solving)', iter: 0, exploit: null };
  return { kind: 'solved', label: 'Balanced' };
}

// ---- B-215: the Balanced mix in words: sizes named, "how often the solver does it" (never bare "Bet 84% · Bet 16%")
const FRACS = [[0.25, '1/4 pot'], [0.33, '1/3 pot'], [0.5, '1/2 pot'], [0.66, '2/3 pot'], [0.75, '3/4 pot'], [1, 'pot'], [1.5, '1.5x pot'], [2, '2x pot'], [3, '3x pot']];
export function sizeWords(m, ctx = {}) {
  if (m.t === 'f') return 'Fold';
  if (m.t === 'c') return /^Call/.test(m.label || '') || (ctx.cur > 0) ? 'Call' : 'Check';
  if (/^All-in/.test(m.label || '')) return 'All-in';
  const to = +m.to;
  if (!(to > 0)) return String(m.label || 'Bet').replace(/ [\d.,]+$/, '');
  if (ctx.cur > 0) return `Raise to ${r1(to / ctx.cur)}x`;
  if (!(ctx.pot > 0)) return String(m.label || 'Bet');
  const f = to / ctx.pot;
  const near = FRACS.reduce((a, x) => (Math.abs(Math.log(x[0] / f)) < Math.abs(Math.log(a[0] / f)) ? x : a));
  return `Bet ${near[1]}`;
}
const often = (q) => (q >= 0.995 ? 'every time' : `${Math.round(q * 100)}% of the time`);
// "Bet 2/3 pot 84% of the time · Check 16%": the top action names how often, the second (if >= 15%) its share; sizes merged by words
export function mixWords(mix, ctx = {}) {
  const rows = new Map();
  for (const m of mix || []) { if (!(m.freq > 0)) continue; const w = sizeWords(m, ctx); rows.set(w, (rows.get(w) || 0) + m.freq); }
  const list = [...rows.entries()].sort((a, b) => b[1] - a[1]);
  if (!list.length) return '';
  const [w0, f0] = list[0];
  const second = list[1] && list[1][1] >= 0.15 ? ` · ${list[1][0]} ${Math.round(list[1][1] * 100)}%` : '';
  return `${w0} ${often(f0)}${second}`;
}

// ---- off-tree sizes (B-101): price a bet/raise between the sizes we priced instead of snapping it to the nearest one.
// points: [{to (BB raise-to), bb (value)}] sorted by `to`, the check/call as the to = anchor point. Linear in `to` between the two
// neighbours; above the largest priced size it takes the largest (never extrapolates past all-in). -> {bb, lo, hi, exact}
export function interpolateValue(points, to) {
  const ps = points.filter(p => Number.isFinite(p.to) && Number.isFinite(p.bb)).sort((a, b) => a.to - b.to);
  if (!ps.length) return null;
  for (const p of ps) if (p.to > 0 && to > 0 && Math.abs(Math.log(to / p.to)) < OFFTREE_TOL) return { bb: p.bb, lo: p, hi: p, exact: true };
  if (to <= ps[0].to) return { bb: ps[0].bb, lo: ps[0], hi: ps[0], exact: false };
  const last = ps[ps.length - 1];
  if (to >= last.to) return { bb: last.bb, lo: last, hi: last, exact: false };
  let i = 0; while (ps[i + 1].to < to) i++;
  const a = ps[i], b = ps[i + 1], w = (to - a.to) / (b.to - a.to);
  return { bb: a.bb + w * (b.bb - a.bb), lo: a, hi: b, exact: false };
}

// ---- stored records (replay, review, hand list): the new scale re-derived from what the record carries.
// -> { table: G | null, balanced: G | null }. Old records keep their stored loss; their old words are never shown.
// D21 on his own hands (regrade.js): the model calls it a mistake, but at a table a bit tighter or looser his play is as good
export const DEP_WORD = 'Depends on the table';
export const depNote = (pool) => `If your players ${pool === 'tight' ? 'fold' : 'call'} more than most, your play is just as good.`;
export function recordGrade(d) {
  if (!d) return { table: null, balanced: null };
  let table = null, balanced = null;
  if (d.br && typeof d.br.lossBB === 'number' && d.br.chosen != null) {
    const sizeOnly = /^(bet|raise):/.test(d.br.pick) && /^(bet|raise):/.test(d.br.chosen) && d.br.chosen !== d.br.pick;
    table = gradeLoss({ same: d.br.chosen === d.br.pick, lossBB: d.br.lossBB, pot: d.br.pot ?? d.pot, sizeOnly, est: !!d.br.est, overlap: !!d.br.close, lossLo: d.br.costLo, lossHi: d.br.costHi, atLeast: !d.br.full && atLeastStreet(d.street) });
  }
  if (table && d.br.dep) table = { ...table, tier: 'close', word: DEP_WORD, label: DEP_WORD, cls: CLS.close, sizeOnly: false, note: depNote(d.br.dep) }; // D21
  if (d.unreached) balanced = gradeLoss({ none: 'unreached' });
  else if (d.street === 'preflop' && roughRecord(d) && d.mix && d.mix.length) balanced = roughGrade(d.mix);
  else if (d.rough || (roughRecord(d) && d.gcls === 'r')) balanced = gradeLoss({ none: 'rough' }); // D29/D31
  else if (d.gcls === 'n' && !d.br) balanced = gradeLoss({ none: d.early ? 'early' : d.lateWithheld ? 'untrusted' : 'estimate' });
  else if (d.mix && d.mix.length && d.chosen) balanced = balancedGrade(d);
  return { table, balanced };
}

// a stored word/class pair (any age) on the new scale: red -> Mistake, grey -> Not graded, "Best" -> Best, anything else green/amber -> Fine
export function wordFromStored(word, cls) {
  const t = cls === 'r' ? 'mistake' : cls === 'n' || /^(not graded|estimate)$/i.test(word || '') ? 'none' : /^best$/i.test(word || '') ? 'best' : 'fine';
  return [WORDS[t], CLS[t]];
}
