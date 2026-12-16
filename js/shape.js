// shape.js: the shape of his whole game at the ClubWPT table (gauge v11-leaks, claims S1-S4). Pure: no DOM, no storage of its
// own. It is handed stored hands (club-store.js shape, written by history.js endHand) and returns numbers, flags and the sizing
// habit. Never drills. Numbers about his CHOICES never read an assisted, auto or withheld decision; numbers about how hands
// ENDED skip any hand that holds an assisted decision (the coach's pick was on screen, so the hand was not his own play).
// The two "per 100 hands" money numbers count every hand with a known result, so they add up to the ledger's win rate.
//
// What a stored hand gives exactly: net, bb, pot (final, BB), folded, showdown (the table showed cards), board, cards,
// foldStreet (new 2026-12-15: the street he folded on, written by history.js endHand), decisions[{street, chosen 'f'|'c'|'r',
// facing, sizePct, board, assisted, auto, withheld, br, cp}].
// Saw the flop: he was still in when the flop came. Exact when he never folded (board has 3+ cards), when foldStreet is stored,
// when he has a postflop decision, when the hand holds his preflop fold, or when no flop was dealt. Otherwise UNKNOWN (an old
// hand that reached a flop, folded, with the fold not in the record): left out and counted in `unknown`, never guessed.
//
// Every number is {value, n, enough, floor, need}: under its floor `enough` is false and the screen says "too few hands".
// Every flag has a floor of its own and is absent under it. Published ranges (research/leak-library-2026-12-15.md section 4;
// the sources disagree) are carried as `range` for secondary text only, never as a grade.
import { strengthOf, STRENGTH_KEYS } from './handclass.js';

export const FLOORS = {
  aggression: 50,   // his own postflop bets + raises + calls
  flops: 50,        // flops he saw (went to showdown %, won when saw the flop %)
  showdowns: 30,    // hands he played to the end (won at showdown %)
  played: 50,       // hands he did not fold before the flop (pots won %)
  pots: 10,         // hands won (average win) / hands lost (average loss)
  hands: 100,       // hands with a known result (BB per 100 with and without showdown)
  sizing: 40,       // his own postflop bets and raises with a pair or better (S2: nothing under 40)
  // flags
  flagAggression: 100, flagFlops: 100, flagShowdowns: 40, flagPlayed: 100, flagValue: 20,
};
// Showdown bars (wtsdHigh .32, wsdLow .46, wtsdEdgeLo .22), measured 2026-12-16 by gauge v12-shape (tools/score/v12-shape/claims.md,
// result.json) from the ClubWPT bot pool's own winners (reg, nit, casual: 800000 hands, 1000-hand stints): they show 33 / 45 / 22 at the
// 90th / 10th / 10th percentile, all within 2 points of these, so these stay. The source is the pool model, not the real site.
// flag thresholds (research rows 48-50); each flag also needs its bound clear of the winners' range, so noise alone cannot fire it
export const RULES = {
  aggLow: 1.5, aggEdge: 2,                       // row 48: bets + raises / calls under 1.5, and the 95% bound under 2
  wtsdHigh: 0.32, wtsdEdgeHi: 0.28, wsdLow: 0.46, // row 49: over 32% to showdown (bound over 28%) while winning under 46% there
  wtsdEdgeLo: 0.22,                              // row 49: the 95% bound of went-to-showdown under 22%
  potsWon: 0.5, lossRatio: 1.5,                  // row 50: wins half the pots or more, loses money, average loss >= 1.5 x average win
  sizeRho: 0.3, sizeP: 0.01, sizePerms: 1000,    // row 43: rank correlation size ~ hand class >= 0.3 and permutation p <= 0.01
  valueShare: 0.5, valueEdge: 1 / 3, station: 0.5, mistakeBB: 0.5, // row 38: half or more of his strong bets vs callers are too small
};

// "most winning players: X to Y" text under the numbers. Secondary text, never a grade. ONE source with the flags (leaks3, 2026-12-16):
// went to showdown and won at showdown show the very bars the calls-down-light and folds-easily flags use (measured by gauge v12-shape from
// the ClubWPT bot pool's winners), so a number outside the shown range is the flag's first condition, and the flag's noise test and
// its second condition (calls-down-light also needs won-at-showdown under its bar) are what keep a small sample quiet.
// Bets per call and won after the flop keep the published ranges (research/leak-library-2026-12-15.md section 4; no pool measurement).
const pc = (x) => Math.round(x * 100);
export const RANGES = { aggression: { lo: 2, hi: 3.5, unit: '' }, wtsd: { lo: pc(RULES.wtsdEdgeLo), hi: pc(RULES.wtsdHigh), unit: '%' }, wsd: { lo: pc(RULES.wsdLow), hi: null, unit: '%' }, wwsf: { lo: 44, hi: 48, unit: '%' } };

// Which flags he sees when several fire: money-backed first. value-small is graded in BB; small-pots and the showdown pair are
// read from his results; the last two are habits with no price of their own.
export const FLAG_ORDER = ['value-small', 'small-pots', 'calls-down-light', 'folds-easily', 'size-tells', 'low-aggression'];
export const FLAG_MAX = 3;

const r1 = (x) => Math.round(x * 10) / 10;
const r2 = (x) => Math.round(x * 100) / 100;
const pct1 = (k, n) => (n ? r1(100 * k / n) : null);
// Wilson 95% interval for k of n
export function wilson(k, n, z = 1.96) {
  if (!n) return { lo: 0, hi: 1 };
  const p = k / n, d = 1 + z * z / n, c = p + z * z / (2 * n), w = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n));
  return { lo: (c - w) / d, hi: (c + w) / d };
}
const num = (value, n, floor, extra = {}) => ({ value: n >= floor ? value : null, raw: value, n, floor, enough: n >= floor, need: Math.max(0, floor - n), ...extra });
function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---- one hand: what is exact, what is unknown ----
const postflop = (d) => !!(d && d.street && d.street !== 'preflop');
export const ownChoice = (d) => !!d && !d.assisted && !d.auto && !d.withheld; // B2: his own, unassisted, not withheld
export const ownHand = (h) => !(h.decisions || []).some(d => d.assisted);       // no decision made with the pick on screen
export const known = (h) => !!h && typeof h.net === 'number' && h.bb > 0;
// true | false | null (unknown)
export function sawFlop(h) {
  const flop = Array.isArray(h.board) ? h.board.length >= 3 : null, ds = h.decisions || [];
  if (ds.some(postflop)) return true;
  if (typeof h.folded !== 'boolean' || flop === null) return null;
  if (!flop) return false;
  if (!h.folded) return true;
  if (h.foldStreet) return h.foldStreet !== 'preflop';
  if (ds.some(d => d.street === 'preflop' && d.chosen === 'f')) return false;
  return null;
}
// played = he did not fold before the flop (a hand that ended before the flop without his fold counts: he won it)
export function played(h) {
  if (typeof h.folded !== 'boolean') return null;
  if (!h.folded) return true;
  return sawFlop(h);
}
// he played the hand to the end and cards were shown: true | false | null
export const atShowdown = (h) => (typeof h.showdown !== 'boolean' || typeof h.folded !== 'boolean' ? null : h.showdown && !h.folded);

// ---- the sizing habit (S2) ----
function ranks(a) { // average ranks for ties
  const ix = a.map((v, i) => [v, i]).sort((x, y) => x[0] - y[0]), out = new Array(a.length);
  for (let i = 0; i < ix.length;) { let j = i; while (j + 1 < ix.length && ix[j + 1][0] === ix[i][0]) j++; const r = (i + j) / 2 + 1; for (let k = i; k <= j; k++) out[ix[k][1]] = r; i = j + 1; }
  return out;
}
function pearson(x, y) {
  const n = x.length; let sx = 0, sy = 0; for (let i = 0; i < n; i++) { sx += x[i]; sy += y[i]; }
  const mx = sx / n, my = sy / n; let a = 0, b = 0, c = 0;
  for (let i = 0; i < n; i++) { const dx = x[i] - mx, dy = y[i] - my; a += dx * dy; b += dx * dx; c += dy * dy; }
  return b > 0 && c > 0 ? a / Math.sqrt(b * c) : 0;
}
const median = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
// his own postflop bets and raises: [{cls 0..6 (handclass STRENGTH_KEYS), pct (size as % of the pot)}]
export function ownBets(hands) {
  const out = [];
  for (const h of hands || []) for (const d of h.decisions || []) {
    if (!postflop(d) || !ownChoice(d) || d.chosen !== 'r' || !Number.isFinite(d.sizePct)) continue;
    const cards = d.hero || h.cards, board = d.board;
    const s = d.strength || (cards && board && board.length >= 3 ? strengthOf(cards, board) : null);
    const cls = STRENGTH_KEYS.indexOf(s); if (cls < 0) continue;
    out.push({ cls, pct: d.sizePct, d, h });
  }
  return out;
}
// Does his size follow his hand? Spearman rank correlation between hand class and size, over bets made with a pair or better
// (no-pair bets are bluffs and draws: big there says nothing about "big = strong"). Noise test: a one-sided permutation test
// (sizes shuffled against classes, seeded so the answer never changes between two looks at the same hands).
export function sizing(hands, { seed = 20261215 } = {}) {
  const made = ownBets(hands).filter(b => b.cls >= 2), n = made.length;
  const out = { n, floor: FLOORS.sizing, enough: n >= FLOORS.sizing, need: Math.max(0, FLOORS.sizing - n), flagged: false, rho: null, p: null, strongPct: null, pairPct: null };
  if (!out.enough) return out;
  const rx = ranks(made.map(b => b.cls)), ry = ranks(made.map(b => b.pct)), rho = pearson(rx, ry);
  const rnd = mulberry32(seed), sh = ry.slice(); let ge = 0;
  for (let k = 0; k < RULES.sizePerms; k++) {
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)), t = sh[i]; sh[i] = sh[j]; sh[j] = t; }
    if (pearson(rx, sh) >= rho) ge++;
  }
  out.rho = r2(rho); out.p = +((ge + 1) / (RULES.sizePerms + 1)).toFixed(4);
  out.strongPct = median(made.filter(b => b.cls >= 4).map(b => b.pct)); out.pairPct = median(made.filter(b => b.cls <= 3).map(b => b.pct));
  out.flagged = rho >= RULES.sizeRho && out.p <= RULES.sizeP;
  return out;
}
// Row 38: value bets too small against players who call too much. Only where the stored record supports it: a graded
// vs-this-table decision (rec.cp, written by club-post.js; never assisted, estimated or withheld), his hand strong or better,
// a likely calling station still in the hand (the answer's own read: fish + bigfish weight >= 0.5), and the table answer was
// also a bet or raise. Counted "too small" when his size was under the answer's size and it cost over 0.5 BB.
const optSize = (k) => { const [f, s] = String(k || '').split(':'); if (f !== 'bet' && f !== 'raise') return null; if (/all/i.test(s || '')) return Infinity; const v = parseFloat(s); return Number.isFinite(v) ? v : null; };
export function valueSizing(hands) {
  let n = 0, small = 0;
  for (const b of ownBets(hands)) {
    const d = b.d, br = d.br;
    if (!d.cp || !br || b.cls < 4 || d.estimate === true) continue;
    const pick = optSize(br.pick), mine = Number.isFinite(d.size) ? d.size : optSize(br.chosen);
    if (pick == null || mine == null) continue;
    const post = br.posterior || {}, seats = br.live && br.live.length ? br.live : Object.keys(post);
    if (!seats.some(s => post[s] && ((post[s].fish || 0) + (post[s].bigfish || 0)) >= RULES.station)) continue;
    n++; if (mine < pick && (br.lossBB || 0) > RULES.mistakeBB) small++;
  }
  const enough = n >= FLOORS.flagValue, w = wilson(small, n);
  return { n, small, floor: FLOORS.flagValue, enough, share: n ? r2(small / n) : null, flagged: enough && small / n >= RULES.valueShare && w.lo > RULES.valueEdge };
}

// ---- everything ----
export function shape(hands, opts = {}) {
  const hs = (hands || []).filter(h => h && h.mode === 'clubwpt');
  // his choices: postflop bets + raises / calls
  let br = 0, calls = 0;
  for (const h of hs) for (const d of h.decisions || []) {
    if (!postflop(d) || !ownChoice(d)) continue;
    if (d.chosen === 'r') br++; else if (d.chosen === 'c' && (d.facing || d.toCallBB > 0)) calls++;
  }
  // how hands ended (his own hands only)
  const C = { counted: 0, flops: 0, sd: 0, sdWon: 0, flopWon: 0, played: 0, won: 0, lost: 0, wonBB: 0, lostBB: 0, wonPot: 0, lostPot: 0, playedNet: 0, unknown: 0, helped: 0 };
  for (const h of hs) {
    if (!known(h)) continue;
    if (!ownHand(h)) { C.helped++; continue; }
    const f = sawFlop(h), p = played(h), s = atShowdown(h), v = h.net / h.bb;
    if (f === null || p === null || s === null) { C.unknown++; continue; }
    C.counted++;
    if (f) { C.flops++; if (v > 0) C.flopWon++; if (s) { C.sd++; if (v > 0) C.sdWon++; } }
    if (p) {
      C.played++; C.playedNet += v;
      const pot = typeof h.pot === 'number' ? h.pot : null;
      if (v > 0) { C.won++; C.wonBB += v; C.wonPot += pot || 0; } else if (v < 0) { C.lost++; C.lostBB += -v; C.lostPot += pot || 0; }
    }
  }
  // money per 100 hands, with and without showdown: every hand with a known result and a known ending
  let N = 0, sdNet = 0, nsdNet = 0, noEnd = 0;
  for (const h of hs) {
    if (!known(h)) continue;
    const s = atShowdown(h); if (s === null) { noEnd++; continue; }
    N++; if (s) sdNet += h.net / h.bb; else nsdNet += h.net / h.bb;
  }
  const F = FLOORS;
  const numbers = {
    aggression: num(calls ? r2(br / calls) : null, br + calls, F.aggression, { bets: br, calls, range: RANGES.aggression }),
    wtsd: num(pct1(C.sd, C.flops), C.flops, F.flops, { k: C.sd, range: RANGES.wtsd }),
    wsd: num(pct1(C.sdWon, C.sd), C.sd, F.showdowns, { k: C.sdWon, range: RANGES.wsd }),
    wwsf: num(pct1(C.flopWon, C.flops), C.flops, F.flops, { k: C.flopWon, range: RANGES.wwsf }),
    potsWon: num(pct1(C.won, C.played), C.played, F.played, { k: C.won }),
    avgWon: num(C.won ? r1(C.wonBB / C.won) : null, C.won, F.pots, { pot: C.won ? r1(C.wonPot / C.won) : null }),
    avgLost: num(C.lost ? r1(C.lostBB / C.lost) : null, C.lost, F.pots, { pot: C.lost ? r1(C.lostPot / C.lost) : null }),
    sdBB100: num(N ? r1(100 * sdNet / N) : null, N, F.hands),
    nsdBB100: num(N ? r1(100 * nsdNet / N) : null, N, F.hands),
  };
  // the two parts are each per 100 of ALL his hands, so they add up; the total is the sum of the two shown figures
  numbers.bb100 = num(N ? r1(numbers.sdBB100.raw + numbers.nsdBB100.raw) : null, N, F.hands);
  const size = sizing(hs, opts), value = valueSizing(hs);

  // ---- flags: only those that fire, each over its own floor ----
  const flags = [];
  const aw = C.won ? C.wonBB / C.won : 0, al = C.lost ? C.lostBB / C.lost : 0;
  if (C.played >= F.flagPlayed && C.won / C.played >= RULES.potsWon && C.playedNet < 0 && al >= RULES.lossRatio * aw)
    flags.push({ id: 'small-pots', n: C.played, text: 'You win small pots and lose the big ones.', next: 'With one pair, fold to big bets from players who rarely bluff.', detail: `You won ${Math.round(100 * C.won / C.played)}% of the pots you played, but lost money. Your average loss is ${r1(al)} BB. Your average win is ${r1(aw)} BB.` });
  if (br + calls >= F.flagAggression && calls > 0 && br / calls < RULES.aggLow && wilson(br, br + calls).hi < RULES.aggEdge / (1 + RULES.aggEdge))
    flags.push({ id: 'low-aggression', n: br + calls, text: br / calls < 0.5 ? 'You call much more than you bet or raise.' : br < calls ? 'You call more than you bet or raise.' : 'You call almost as often as you bet or raise.', next: 'Bet your strong hands yourself instead of waiting to call.', detail: `After the flop you called ${calls} times and bet or raised ${br} times. Calling can only win by having the best hand.` });
  { const w = wilson(C.sd, C.flops);
    if (C.flops >= F.flagFlops && C.sd >= F.flagShowdowns && C.sd / C.flops > RULES.wtsdHigh && w.lo > RULES.wtsdEdgeHi && C.sdWon / C.sd < RULES.wsdLow)
      flags.push({ id: 'calls-down-light', n: C.flops, text: 'You call down with hands that are too weak.', next: 'Fold weak pairs when the bets keep coming.', detail: `You played ${Math.round(100 * C.sd / C.flops)}% of your flops to the end and won ${Math.round(100 * C.sdWon / C.sd)}% of those.` });
    else if (C.flops >= F.flagFlops && w.hi < RULES.wtsdEdgeLo)
      flags.push({ id: 'folds-easily', n: C.flops, text: 'You fold too easily after the flop.', next: 'Call more with a pair when the bet is small.', detail: `You played only ${Math.round(100 * C.sd / C.flops)}% of your flops to the end. Some of those folds were probably too early.` }); }
  if (size.flagged)
    flags.push({ id: 'size-tells', n: size.n, text: 'Your bet size gives your hand away.', next: 'Bet about the same size with strong and weak hands.', detail: size.strongPct != null && size.pairPct != null ? `With a strong hand you bet about ${Math.round(size.strongPct)}% of the pot. With one pair, about ${Math.round(size.pairPct)}%. Players who watch can read that.` : 'You bet bigger when your hand is stronger. Players who watch can read that.' });
  if (value.flagged)
    flags.push({ id: 'value-small', n: value.n, text: 'You bet too small with strong hands against callers.', next: 'Bet bigger with strong hands against players who call a lot.', detail: `A bigger bet earned more in ${value.small} of ${value.n} such bets. Graded vs this table (our model).` });

  // at most FLAG_MAX are shown, in a fixed order: the ones backed by money first (FLAG_ORDER)
  flags.sort((a, b) => FLAG_ORDER.indexOf(a.id) - FLAG_ORDER.indexOf(b.id));
  const flagsAll = flags.slice();
  flags.length = Math.min(flags.length, FLAG_MAX);
  return { hands: hs.length, flagsAll, counts: { ...C, hands: N, noEnd, bets: br, calls }, numbers, sizing: size, value, flags };
}
