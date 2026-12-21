// v18-reasons: facts about a SPOT, from its stored data only (never from a reason or the Decider).
//   spotTruth(s, classify): frozen at freeze time into spot-truth.json (the classifier is taken as of the freeze).
//   priceTruth(s): from the spot's current option table (re-computed every run, so a logged re-price moves it honestly).
import { fam, rankOf } from './lib.mjs';

export const CLASS_ORDER = ['nothing', 'draw', 'weak', 'medium', 'strong', 'veryStrong', 'monster'];
const POS_RE = /\b(UTG\+\d|UTG|LJ|MP|HJ|CO|BTN|SB|BB)\b/;

export function spotTruth(s, classify) {
  const sp = s._spot || {}, H = (sp.history || []).filter(a => a.street === s.street);
  const c = classify(sp.hero, sp.board) || {}; // the stored card ints (classify takes ints, as the Decider passes them)
  // the bet faced: the last raise on this street by another seat (as stored), its true size against the pot before it
  let bettorSeat = null, trueFrac = null, callersAfter = 0;
  if (s.toCall > 0) {
    let idx = -1; H.forEach((a, i) => { if (a.type === 'raise' && a.seat !== sp.heroSeat) idx = i; });
    if (idx >= 0) {
      bettorSeat = H[idx].seat; const amt = H[idx].amount, after = H.slice(idx + 1);
      callersAfter = after.filter(a => a.type === 'call').length;
      const before = sp.pot - amt - after.reduce((t, a) => t + a.amount, 0);
      trueFrac = before > 0 ? amt / before : null;
    }
  }
  // the bettor's position, from the stored action line (the current street's segment)
  const seg = String(s.line || '').split(/(?:Preflop|Flop|Turn|River):/).pop();
  const aggs = [...seg.matchAll(/\b(UTG\+\d|UTG|LJ|MP|HJ|CO|BTN|SB|BB)\b (?:bet|bets|raised|raises|went all-in)\b/g)];
  const bettorPos = s.toCall > 0 && aggs.length ? aggs[aggs.length - 1][1] : null;
  // effective stack to pot (stacks are stored in BB)
  const live = (sp.live || []).map(String), st = Object.entries(sp.stacks || {}).filter(([k]) => live.includes(k));
  const hero = (sp.stacks || {})[sp.heroSeat], opp = st.filter(([k]) => +k !== sp.heroSeat).map(([, v]) => v);
  const eff = hero != null && opp.length ? Math.min(hero, Math.max(...opp)) : null;
  const spr = eff != null && s.pot > 0 ? +(eff / s.pot).toFixed(2) : null;
  // board texture: a suit with 3+ cards on board that hero holds none of; 4 to a flush; 4 ranks inside a 5-rank window
  const suits = {}; for (const b of s.board) suits[b[1]] = (suits[b[1]] || 0) + 1;
  const [topSuit, topN] = Object.entries(suits).sort((a, b) => b[1] - a[1])[0] || [null, 0];
  const heroHas = s.hand.some(h => h[1] === topSuit);
  const rs = new Set(s.board.map(rankOf)); if (rs.has(14)) rs.add(1);
  let four = false; for (let lo = 1; lo <= 10; lo++) { let n = 0; for (let r = lo; r < lo + 5; r++) if (rs.has(r)) n++; if (n >= 4) four = true; }
  return {
    street: s.street, n: s.nPlayers, facing: s.toCall > 0, cls: c.strength || null, draws: c.draws || [], made: c.made || null,
    bettorSeat, bettorPos, trueFrac: trueFrac == null ? null : +trueFrac.toFixed(4), callersAfter, spr,
    flushy: topN >= 3 && !heroHas, fourFlush: topN >= 4 && !heroHas, fourStraight: four,
    reads: (s.reads || []).map(r => ({ seat: r.seat, pos: r.pos, arch: r.arch, p: r.p })),
  };
}

// from the option table (live): the pick's family, the rival (best option of another family), edge, the SPEC "close" rule, the price
export function priceTruth(s) {
  const opts = s.opts || [], pk = opts.find(o => o.key === s.pick) || null, pf = fam(s.pick);
  const rv = opts.filter(o => fam(o.key) !== pf).sort((a, b) => b.bb - a.bb)[0] || null;
  const edge = pk && rv ? +(pk.bb - rv.bb).toFixed(3) : null;
  const overlap = !!(pk && rv && rv.hi != null && pk.lo != null && rv.hi >= pk.lo);
  const close = edge != null && (edge < 1 || (overlap && edge < 2));
  const m = /^(?:bet|raise):([\d.]+)$/.exec(s.pick || '');
  return { pickFam: pf, rival: rv ? rv.key : null, edge, overlap, close, need: s.toCall > 0 ? s.toCall / (s.pot + s.toCall) : null, pickFrac: m && s.pot > 0 ? +m[1] / s.pot : null };
}
export const posRe = POS_RE;
