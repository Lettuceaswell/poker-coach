// decider.js: THE Decider (HEAL W2-DECIDER, PLAN R3; B-228). Pure: no DOM, no network, node-importable.
//
// Every graded decision (table, replay, drills, warm-up, ladder) is explained from ONE object computed here, never from the answer
// plus the opponent label. reason.js turns it into words; screens only render.
//
//   decide(spotData) -> Decider
//     kind        'post' | 'pre'
//     answer      'table' | 'balanced'
//     hand        handclass.classify(): { strength, name, short, draws, fragile, plays, ... } (+ preflop: { cls, name, group })
//     win         0..1 | null   his chance to win against the hands that act this way (the engine's posterior), cards to come included
//     need        0..1 | null   the price: facing a bet = call / (pot + call); for his own bet = bet / (pot + bet) ("how often it must work")
//     read        { seat, pos, arch, p, words, sure, group } | null   the player the claim is about: the BETTOR when he faces a bet (B-218)
//     players     players in the pot (him included)
//     pick, rival { key, act, label, bb }: the shown answer and the best option of another kind (fold / check-call / bet-raise)
//     edgeBB      pick minus rival, BB on average (B-208); null without option values
//     chosen      his option row when known, lossBB = pick minus his row (>= 0)
//     decidedBy   'price' | 'later' | 'draw' | 'value' | 'bluff' | 'weak' | 'trap' | 'players' | 'read' | 'seat'   (the deciding factor)
//     readDecides true when another read changes the answer (engine re-ask or read-sensitivity): only then does the reason name the read
//     flip        { cue: 'read'|'foldMore'|'foldLess'|'reg'|'price'|'hand'|'players'|'kicker'|'suited',
//                   when: plain words ("he is a maniac"), to: act word the answer becomes, toKey, source: 'engine' | 'rule', check }
//     provenance  'solved' | 'early' | 'model' | 'rule', readSensitive
//     rules       rule ids (data/rules.json) the reason and next-time line quote
//
// spotData (postflop): { street, hero|hand, board, pot (BB, the bet he faces included), toCall (BB), nPlayers, options|opts [{key,label,bb,lo,hi}],
//   pick, chosen?, answer?, reads?, bettor? (seat), _spot? (poolbr spot, gives the bettor), win? {eq}, price? {eq, need},
//   flips? (poolbr res.flips), readSensitive?, sensitivity?, robust?, provenance? }
// spotData (preflop): { street:'preflop', hero|hand (cards) or cls (169 index), pos, sit ('first in'|'vs open'|'vs limpers'|'vs 3-bet'|'vs 4-bet+'),
//   nSeats, answer, mix [{t,label,freq}] (the graded answer), mixes? (169 mixes of the same node, for the engine flip), chosen? 'f'|'c'|'r', toCall? }
import { classify, strengthLabel, preflopName, preflopNameOfClass, STRENGTH_KEYS } from './handclass.js';
import { rule } from './rules.js';

export const NAMES = { reg: 'a regular', casual: 'a casual player', fish: 'a calling station', bigfish: 'a big fish', maniac: 'a maniac', nit: 'a nit' };
export const TYPE_WORD = { reg: 'regular', casual: 'casual player', fish: 'calling station', bigfish: 'big fish', maniac: 'maniac', nit: 'nit' };
export const PASSIVE = new Set(['casual', 'fish', 'bigfish', 'nit']); // nit (2026-12-11): bets and raises only strong hands
export const READ_SURE = 0.6;

// ---- cards: ints (rank*4 + suit, suits s h d c) or strings "Qh" / "Q♥" / "10h"
const RK = '23456789TJQKA', SU = 'shdc', GL = '♠♥♦♣';
export function cardOf(c) {
  if (typeof c === 'number') return c;
  const s = String(c).trim().replace(/^10/, 'T');
  const r = RK.indexOf(s[0].toUpperCase()), u = SU.indexOf(s[1]) >= 0 ? SU.indexOf(s[1]) : GL.indexOf(s[1]);
  return r < 0 || u < 0 ? null : r * 4 + u;
}
const cardsOf = (x) => (Array.isArray(x) ? x : typeof x === 'string' ? x.split(/\s+/).filter(Boolean) : []).map(cardOf).filter(c => c != null);

export const famOf = (k) => { const t = String(k).split(':')[0]; return t === 'check' || t === 'call' ? 'c' : t === 'fold' ? 'f' : 'r'; };
// the act word of an option key, from his side of the table
export function actOf(key, facing) {
  const t = String(key).split(':')[0];
  if (t === 'fold') return 'fold';
  if (t === 'check') return 'check';
  if (t === 'call') return 'call';
  if (t === 'bet') return 'bet';
  if (t === 'raise') return facing ? 'raise' : 'bet';
  return t;
}
const r0 = (x) => Math.round(x * 100);

// ---- normalising the many shapes callers hold
export function normalize(sd) {
  const s = { ...sd };
  s.hero = cardsOf(sd.hero || sd.hand || sd.cards || []);
  s.board = cardsOf(sd.board || []);
  s.street = sd.street || (s.board.length === 0 ? 'preflop' : ['flop', 'turn', 'river'][s.board.length - 3]);
  s.options = (sd.options || sd.opts || []).map(o => ({ key: o.key || o.k, label: o.label || o.l || o.key || o.k, bb: +(o.bb ?? 0), lo: o.lo, hi: o.hi }));
  s.pot = +(sd.pot ?? sd.potBB ?? 0);
  s.toCall = +(sd.toCall ?? sd.toCallBB ?? 0);
  s.nPlayers = +(sd.nPlayers || sd.players || ((sd.reads && sd.reads.length) ? sd.reads.length + 1 : 2));
  s.answer = sd.answer || (s.street === 'preflop' && !sd.options ? (sd.tbl ? 'table' : 'balanced') : 'table');
  s.reads = Array.isArray(sd.reads) ? sd.reads : [];
  if (sd.facts && sd.facts.bettor && sd.facts.bettor.seat != null && sd.bettor == null) s.bettor = sd.facts.bettor.seat; // B-273: the engine's bettor
  else if (sd.bettor == null && sd._spot && Array.isArray(sd._spot.history)) { // the last raise on this street by someone else
    const H = sd._spot.history.filter(a => a.street === s.street && a.type === 'raise' && a.seat !== sd._spot.heroSeat);
    s.bettor = H.length ? H[H.length - 1].seat : null;
  } else s.bettor = sd.bettor ?? null;
  return s;
}

// ---- the read: the player the claim is about. Facing a bet: the bettor (B-218). Checked to: the one opponent, or the loosest one.
export function readWords(r) {
  if (!r) return '';
  const n10 = Math.max(1, Math.round((r.p || 0) * 10));
  if (r.p >= READ_SURE) return `${NAMES[r.arch]}, about ${n10} in 10`;
  if (r.group && r.group.p >= READ_SURE) return `most likely ${r.group.name === 'loose and passive' ? 'a loose, passive player' : 'a passive player'}, about ${Math.round(r.group.p * 10)} in 10`;
  return `most likely ${NAMES[r.arch]}, about ${n10} in 10`;
}
// the plain group the claim may name: the type when sure, else the group when the group is sure, else null (then the reason names the seat)
export function readNoun(r) {
  if (!r) return null;
  if (r.p >= READ_SURE) return NAMES[r.arch];
  if (r.group && r.group.p >= READ_SURE) return r.group.name === 'loose and passive' ? 'a loose, passive player' : 'a passive player';
  return null;
}
export function focusRead(s) { return pickRead({ reads: s.reads || [], bettor: s.bettor ?? null, toCall: s.toCall || 0 }); }
function pickRead(s) {
  const R = s.reads;
  if (!R.length) return null;
  let r = null;
  if (s.bettor != null) r = R.find(x => x.seat === s.bettor) || null;
  if (!r && s.toCall > 0 && R.length === 1) r = R[0];
  if (!r && R.length === 1) r = R[0];
  if (!r) { // checked to him multiway: the loosest player (the one a value bet is aimed at)
    const loose = (x) => (PASSIVE.has(x.arch) ? x.p : 0) + (x.group ? x.group.p * 0.5 : 0);
    r = R.reduce((a, x) => (loose(x) > loose(a) ? x : a), R[0]);
  }
  return { ...r, isBettor: s.bettor != null && r.seat === s.bettor, words: readWords(r), noun: readNoun(r), sure: r.p >= READ_SURE };
}

// the opposite read the engine is re-asked with (poolbr flips.read uses the same map)
export const ALT_READ = { fish: 'maniac', bigfish: 'maniac', casual: 'maniac', maniac: 'fish', reg: 'fish', nit: 'maniac' };

// ---- bet size words (B-226: "medium" is for hands only). B-272 (Reasons v2): ONE scale for every screen (the question before he
// answers, the reason, the rule, the NEXT TIME line, his own bets): a share of the pot BEFORE the bet, named by SIZE_BANDS.
export const SIZE_BANDS = [[0.14, 'a tenth of the pot'], [0.2, 'a fifth of the pot'], [0.3, 'a quarter of the pot'], [0.42, 'a third of the pot'], [0.58, 'half the pot'], [0.71, 'two thirds of the pot'], [0.85, 'three quarters of the pot'], [1.1, 'the pot'], [1.35, 'a bit over the pot'], [1.6, 'one and a half pots'], [Infinity, 'twice the pot']];
export function fracWords(f) { for (const [c, w] of SIZE_BANDS) if (f <= c) return w; return SIZE_BANDS[SIZE_BANDS.length - 1][1]; }
export function sizeWord(frac) { return frac > 0 ? fracWords(frac) : ''; } // kept for old callers: the same scale
// a faced bet on the one scale, as a noun phrase: "river bet of half the pot", "pot-size river bet" (street optional)
export function betWords(frac, street = '') { const w = frac > 0 ? fracWords(frac) : '', st = street ? `${street} ` : ''; return !w ? `${st}bet` : w === 'the pot' ? `pot-size ${st}bet` : `${st}bet of ${w}`; }
// B-271: the pot before the bet he faces. Callers AFTER the bet are not pot before it (a 6.5 BB bet into 8.5 with one caller is
// three quarters of the pot, not "half" of 15). Read from the spot's own history when it is there (amounts are street totals in
// chips), else from the action line, else pot - toCall (true only when nobody called after the bet).
export function potBeforeBet(sd) {
  const pot = +(sd.pot ?? sd.potBB ?? 0), toCall = +(sd.toCall ?? sd.toCallBB ?? 0);
  if (!(toCall > 0)) return null;
  const sp = sd._spot, nBoard = Array.isArray(sd.board) ? sd.board.length : typeof sd.board === 'string' ? sd.board.split(/\s+/).filter(Boolean).length : 0;
  const street = sd.street || ['flop', 'turn', 'river'][nBoard - 3];
  if (sp && Array.isArray(sp.history) && sp.bb > 0 && street) {
    const H = sp.history.filter(a => a.street === street);
    let li = -1; H.forEach((a, i) => { if (a.type === 'raise' && a.seat !== sp.heroSeat) li = i; });
    if (li >= 0) {
      const put = {}; for (let i = 0; i < li; i++) put[H[i].seat] = Math.max(put[H[i].seat] || 0, +H[i].amount || 0);
      let inc = 0; for (let i = li; i < H.length; i++) { const a = H[i]; if (a.type === 'fold') continue; const to = +a.amount || 0; inc += Math.max(0, to - (put[a.seat] || 0)); put[a.seat] = Math.max(put[a.seat] || 0, to); }
      const before = pot - inc / sp.bb; if (before > 0.25) return before;
    }
  }
  const line = String(sd.line || ''), last = line.split(/(?:Preflop|Flop|Turn|River):/).pop();
  const pct = [...last.matchAll(/bets (?:about )?(\d+)% of the pot/g)].pop(); if (pct) return toCall / (+pct[1] / 100);
  const b = last.match(/\bbets? (\d+(?:\.\d+)?) BB/);
  if (b && !/raised|raises/.test(last)) { const n = (last.slice(b.index).match(/\bcall(?:s|ed)\b/g) || []).length, before = pot - +b[1] * (1 + n); if (before > 0.25) return before; }
  return Math.max(0.5, pot - toCall);
}
export function sizeOfKey(key, potBB) { // a bet option's share of the pot
  const m = /^(?:bet|raise):([\d.]+)$/.exec(key); if (!m || !(potBB > 0)) return null;
  return +m[1] / potBB;
}
const nextStronger = { nothing: 'weak', draw: 'weak', weak: 'medium', medium: 'strong', strong: 'veryStrong', veryStrong: 'monster', monster: null };
const nextWeaker = { monster: 'veryStrong', veryStrong: 'strong', strong: 'medium', medium: 'weak', weak: 'nothing', draw: 'nothing', nothing: null };
export const CLASS_FLOOR_WORDS = { weak: 'a pair or stronger', medium: 'one decent pair or stronger', strong: 'top pair with a good kicker or stronger', veryStrong: 'two pair or stronger', monster: 'a straight or stronger' };
export const CLASS_CEIL_WORDS = { veryStrong: 'two pair or weaker', strong: 'top pair or weaker', medium: 'one decent pair or weaker', weak: 'a weak pair or weaker', nothing: 'nothing' };

// ---------------------------------------------------------------- postflop
function decidePost(s) {
  const hand = classify(s.hero, s.board) || { strength: null, name: 'your hand', short: 'your hand', draws: [] };
  const facing = s.toCall > 0;
  const O = s.options;
  const pk = O.find(o => o.key === s.pick) || O[0] || { key: s.pick || 'check', label: s.pick || 'Check', bb: 0 };
  const pickAct = actOf(pk.key, facing);
  const others = O.filter(o => o.key !== pk.key && famOf(o.key) !== famOf(pk.key));
  const rival = (others.length ? others : O.filter(o => o.key !== pk.key)).reduce((a, x) => (!a || x.bb > a.bb ? x : a), null);
  const ch = s.chosen ? O.find(o => o.key === s.chosen) || (s.chosenRow && s.chosenRow.key === s.chosen ? { ...s.chosenRow, bb: +s.chosenRow.bb } : null) : null;
  const win = s.win && Number.isFinite(s.win.eq) ? s.win.eq : s.price && Number.isFinite(s.price.eq) ? s.price.eq : Number.isFinite(s.eq) ? s.eq : null;
  const need = facing ? s.toCall / (s.pot + s.toCall) : null;
  const before = facing ? potBeforeBet(s) : null; // the pot before the bet he faces (B-271: later callers are not pot before it)
  const faceFrac = facing ? s.toCall / before : null;
  const betFrac = !facing && famOf(pk.key) === 'r' ? sizeOfKey(pk.key, s.pot) : null;
  const mustWork = betFrac ? betFrac / (1 + betFrac) : null; // a pure bluff's break-even fold share
  const read = pickRead(s);
  const fl = s.flips || {};
  const readFlip = fl.read && fl.read.flips ? fl.read : null;
  const sensFlip = fl.fold && fl.fold.flips ? fl.fold : null;
  const readDecides = !!(readFlip || s.readSensitive || sensFlip);
  const strength = hand.strength;
  const si = STRENGTH_KEYS.indexOf(strength);
  const D = { kind: 'post', answer: s.answer || 'table', street: s.street, board: Array.isArray(s.board) ? s.board : null, hand, win, need, faceFrac, toCall: facing ? s.toCall : null, betFrac, mustWork, read, players: s.nPlayers, facing,
    pick: { key: pk.key, act: pickAct, label: pk.label, bb: pk.bb },
    rival: rival ? { key: rival.key, act: actOf(rival.key, facing), label: rival.label, bb: rival.bb } : null,
    edgeBB: rival ? pk.bb - rival.bb : null, // unrounded: one rounding, at the words
    potBB: Number.isFinite(+s.pot) ? +s.pot : null, heroStack: s._spot && s._spot.stacks && Number.isFinite(+s._spot.stacks[s._spot.heroSeat]) ? +s._spot.stacks[s._spot.heroSeat] : null, /* L4 (E06/E09): the ledger says what a swing compares and whose stack caps it */
    chosen: ch ? { key: ch.key, act: actOf(ch.key, facing), label: ch.label, bb: ch.bb } : (s.chosen ? { key: s.chosen, act: actOf(s.chosen, facing), label: s.chosen, bb: null } : null),
    lossBB: s.lossBB != null && ch ? +s.lossBB : ch && ch.bb != null ? pk.bb - ch.bb : null, // unrounded (one rounding, at the words); negative = his row pays more on our read; s.lossBB = the chip's own number
    readDecides, provenance: s.provenance || (s.answer === 'balanced' ? 'solved' : 'model'), readSensitive: !!s.readSensitive, rules: [] };

  // ---- the deciding factor
  const f = famOf(pk.key);
  let by;
  if (facing) {
    if (f === 'f') by = win == null || win < need ? 'price' : 'later';
    else if (f === 'c') by = win == null || win >= need ? 'price' : hand.draws && hand.draws.length ? 'draw' : 'later';
    else by = win != null ? (win < 0.5 ? (hand.draws && hand.draws.length ? 'draw' : 'bluff') : 'value') : si >= 4 ? 'value' : strength === 'draw' ? 'draw' : 'bluff';
  } else if (f === 'r') {
    // a pair or better that wins about 35%+ and bets is thin value (worse hands call), not a bluff (B-200 / B-238: 'bluff' is for hands that need folds)
    by = win != null ? (win >= 0.5 || (si >= 3 && win >= 0.35) ? 'value' : hand.draws && hand.draws.length ? 'draw' : 'bluff') : si >= 3 ? 'value' : strength === 'draw' ? 'draw' : 'bluff';
  } else {
    by = (win != null ? win >= 0.55 : si >= 4) ? (s.nPlayers >= 3 ? 'players' : 'trap') : 'weak';
  }
  D.decidedBy = by;
  // no pair betting or raising for value: the read is why (ace high is ahead of a bluffer), so the read is shown and carried into the rule
  D.readShown = !!(read && (readDecides || (by === 'value' && (strength === 'nothing' || strength === 'draw'))));
  const R = D.rules;
  if (by === 'price') R.push(f === 'f' ? 'price.fold' : 'price.call');
  if (by === 'later' || by === 'draw') R.push('price.later');
  if (by === 'draw') R.push('draw.semi-bluff');
  if (by === 'value') R.push(facing ? 'raise.value' : s.nPlayers >= 3 ? 'multiway.strong-only' : 'size.by-strength');
  if (by === 'bluff') R.push(read && PASSIVE.has(read.arch) && read.arch !== 'casual' ? 'bluff.no-station' : 'bluff.folders');
  if (by === 'weak') R.push(s.nPlayers >= 3 ? 'multiway.strong-only' : 'check.weak');
  if (by === 'trap' || by === 'players') R.push(s.nPlayers >= 3 ? 'multiway.strong-only' : 'check.weak');
  if (facing && f === 'f' && read && PASSIVE.has(read.arch) && s.street === 'river' && faceFrac >= 0.5 && (strength === 'weak' || strength === 'medium')) R.push('fold.passive-big-bet');
  if (facing && f !== 'f' && read && read.arch === 'maniac' && read.sure) R.push('call.maniac');
  if (readDecides) R.push('read.flips');
  // B-270: the unsure rule's default ("play him like the table average: loose and passive") is quoted only over a read that IS
  // a loose, passive type; over a maniac, a regular or a nit it argued with the read on screen
  if (read && !read.sure && !(read.group && read.group.p >= READ_SURE) && PASSIVE.has(read.arch) && read.arch !== 'nit') R.push('read.unsure');

  // ---- the flip factor: the one cue that would change the answer. Engine re-asks first (poolbr res.flips), then rule thresholds.
  D.flip = pickFlip(s, D, { readFlip, sensFlip, need, win, faceFrac, f, strength, before });
  if (s.facts && s.facts.v) applyFacts(s, D);
  return D;
}

// ---- Reasons v2 (research/reasons-v2/SPEC.md): the engine's stored facts for this spot replace every guessed part. With facts:
// win / need are the engine's; the BUT IF is ONLY the decisive input's real flip (any input), none when nothing flips or when it is
// close; the read is named only when it decides; the rule ids keep only the price arithmetic. Without facts nothing here runs.
const num = (x) => (Number.isFinite(+x) && x !== null && x !== '' ? +x : null);
// a hand row's class, from its plain words (L1 may also store cls): used only to refuse a boundary that argues with the hand held
export function classOfWords(t) {
  const w = String(t || '').toLowerCase();
  if (/\b(straight|flush|full house|quads|four of a kind|monster)\b/.test(w) && !/draw/.test(w)) return 'monster';
  if (/\b(two pair|a set|set of|trips|very strong)\b/.test(w)) return 'veryStrong';
  if (/top pair with a good kicker|top pair, good kicker|overpair|strong hand/.test(w)) return 'strong';
  if (/decent pair|top pair|middle pair|second pair/.test(w)) return 'medium';
  if (/weak pair|bottom pair|small pair|underpair|a pair\b/.test(w)) return 'weak';
  if (/draw|gutshot|open-ended/.test(w)) return 'draw';
  if (/no pair|nothing|\w+ high\b/.test(w)) return 'nothing';
  return null;
}
// a fact row's change as an IF phrase (the BUT IF and "What decides it"): "SB is a calling station", "you hold a weak pair (like 5♠5♣)"
const SUITS = { s: '♠', h: '♥', d: '♦', c: '♣' };
export const prettyCards = (t) => String(t || '').replace(/\b(?:[2-9TJQKA][shdc])+\b/g, (m) => m.match(/../g).map(c => `${c[0] === 'T' ? '10' : c[0]}${SUITS[c[1]]}`).join(''));
export function condOf(row, readPos = null) {
  if (!row) return '';
  let t = String(row.cf || '').trim().replace(/\.$/, '');
  if (row.id === 'hand') {
    const m = /^((?:[2-9TJQKA][shdc]){2}):\s*(.*?)(?:,\s*(?:one class|\w+ classes) (?:up|down))?$/.exec(t);
    if (m) { const parts = m[2].split(/:\s*/), cls = parts[parts.length - 1], desc = parts.slice(0, -1).join(', ').replace(/\s*\([^)]*\)/g, ''); return `you hold ${cls} (like ${prettyCards(m[1])}${desc ? `: ${desc}` : ''})`; }
    return /^you /.test(t) ? t : `you hold ${t}`;
  }
  if (row.id === 'read') { const m = /^(\S+) (?:as|is|read as) (.*)$/.exec(t); if (m) return `${m[1]} is ${m[2]}`; }
  if (row.id === 'board') t = t.replace(/ instead \((\d) (\w+)\)$/, ', only $1 $2').replace(/ instead \(no four to a straight\)$/, ', no four to a straight').replace(/ instead \(([^)]*)\)$/, ', $1'); /* L4 (lead A): runout rows */ // L4: no bracket inside "unless ... (then X)"
  if (row.id === 'players') t = t.replace(/\s*\([^)]*\)/, '').trim(); // L4: "heads-up vs MP alone" (who drops out is in More)
  if (row.id === 'stack') t = t.replace(/^effective stack(s?) /, 'the stacks are ');
  if (row.id === 'size') t = t.replace(/\s*\(\d+% of the pot before it\)/, '').replace(/ BB to call instead$/, ' BB instead'); // L4: one line on the phone // the share named is this bet's, not the changed one's (one scale on screen)
  if (row.id === 'reg' && /^a table of /.test(t)) t = `it is ${t}`;
  return prettyCards(t);
}
export const FACT_INPUTS = ['players', 'board', 'stack', 'size', 'read', 'fold', 'hand', 'street', 'reg'];
function applyFacts(s, D) {
  const F = s.facts, fam = famOf(D.pick.key);
  const rows = (Array.isArray(F.inputs) ? F.inputs : []).filter(r => r && FACT_INPUTS.includes(r.id)).map(r => ({ ...r, swingBB: num(r.swingBB), cls: r.cls || (r.id === 'hand' ? classOfWords(String(r.cf || '').replace(/,\s*(?:one class|\w+ classes) (?:up|down)$/, '').split(/:\s*/).pop()) || classOfWords(r.cf) : null) })); /* L4: the class label after the last colon, not the hand's name */
  const real = (r) => !!(r && r.flips && r.pickCF && famOf(r.pickCF) !== fam && r.id !== 'street'
    && !(r.id === 'hand' && r.cls && handBackwards({ cls: r.cls, toKey: r.pickCF }, D))
    && !(r.id === 'hand' && /\b(nothing|no pair)\b/.test(String(r.cf)) && hasDraw(D.hand))); // B-274 on the engine's own rows too
  for (const r of rows) r.real = real(r); // L4: the ledger names a row's flip as a BUT IF only when it passes the same filters
  const tipped = F.tipped ? rows.find(r => r.id === F.tipped) || null : null;
  const close = !!F.close;
  D.facts = { v: F.v, win: num(F.win), need: num(F.need), vsCall: F.vsCall && Number.isFinite(+F.vsCall.worse) ? { worse: +F.vsCall.worse, better: +F.vsCall.better, worseFold: num(F.vsCall.worseFold), betterRaise: num(F.vsCall.betterRaise), foldAll: num(F.vsCall.foldAll), bet: F.vsCall.bet || null, smaller: F.vsCall.smaller && Number.isFinite(+F.vsCall.smaller.worse) ? { key: F.vsCall.smaller.key, worse: +F.vsCall.smaller.worse } : null } : null,
    edgeBB: num(F.edgeBB), close, later: F.later || null, inputs: rows, tipped: close ? null : tipped, real: !close && real(tipped), bettor: F.bettor || null, nearest: F.nearest || null, vsRaise: F.vsRaise || null }; /* L4 (s22): the wide search's nearest card */
  if (D.facts.win != null) D.win = D.facts.win;
  if (D.facing && D.facts.need != null) D.need = D.facts.need;
  D.close = close;
  const fr = D.facts.real ? tipped : null;
  D.flip = fr ? { cue: fr.id, when: condOf(fr), to: actOf(fr.pickCF, D.facing), toKey: fr.pickCF, source: 'engine', swingBB: fr.swingBB, fact: true, ...(fr.cls ? { cls: fr.cls } : {}) } : null;
  D.flipRejected = []; D.flipFiltered = false;
  D.readDecides = !!(fr && fr.id === 'read');
  D.readShown = D.readDecides;
  D.readRow = rows.find(r => r.id === 'read') || null;
  D.rules = D.rules.filter(id => /^price\./.test(id)); // the only rule tags that are arithmetic on this spot's numbers
  // L4 (lead E3): the habit card agrees with the numbers line: the plain price rule only when the price alone gives the pick;
  // when later streets decide (win and need on the other side, or a tie in whole percents), the later-streets rule
  if (D.facing && D.win != null && D.need != null && D.rules.length) {
    const pw = Math.round(D.win * 100), pn = Math.round(D.need * 100), pf = famOf(D.pick.key);
    const plain = pf === 'f' ? pw < pn : pf === 'c' ? pw > pn : true;
    const lb = D.facts.later && D.facts.later.laterBB; /* L4 (lead D): the later-streets card by the sign of the stored effect */
    if (pf !== 'r') D.rules = [plain ? (pf === 'f' ? 'price.fold' : 'price.call') : lb > 0 ? 'price.later-pays' : lb < 0 ? 'price.later-costs' : 'price.later'];
  }
}

function flipCandidates(s, D, x) { // every boundary in order of preference; pickFlip keeps the first teachable one
  const C = [];
  const facing = D.facing, fl = s.flips || {};
  const toWord = (key) => actOf(key, facing);
  const fam = (key) => famOf(key);
  // 1. the read, re-asked by the engine with his type swapped (B-228: "if he were a maniac -> call")
  // a read flip that runs against what the type means is not taught (the model's corner, not a rule): tighter vs a maniac
  // (call -> fold), or a bluff into a calling station / big fish with a weak hand
  const weakHand = ['nothing', 'weak', 'draw'].includes(x.strength);
  const againstType = x.readFlip && x.readFlip.pick && ((x.readFlip.to === 'maniac' && x.f !== 'f' && fam(x.readFlip.pick) === 'f')
    || ((x.readFlip.to === 'fish' || x.readFlip.to === 'bigfish') && fam(x.readFlip.pick) === 'r' && weakHand));
  if (x.readFlip && x.readFlip.pick && fam(x.readFlip.pick) !== x.f && !againstType) {
    const who = D.players >= 3 && D.read && D.read.pos ? D.read.pos : 'he';
    C.push({ cue: 'read', when: `${who} is ${NAMES[x.readFlip.to] || 'a different type'}`, to: toWord(x.readFlip.pick), toKey: x.readFlip.pick, source: 'engine', seat: x.readFlip.seat, arch: x.readFlip.to });
  }
  // 2. read sensitivity, re-asked by the engine with folds shifted (B-256)
  if (x.sensFlip && x.sensFlip.pick && fam(x.sensFlip.pick) !== x.f) {
    C.push({ cue: x.sensFlip.dir, when: x.sensFlip.dir === 'foldMore' ? 'they fold more often than most players here' : 'they call more often than most players here', to: toWord(x.sensFlip.pick), toKey: x.sensFlip.pick, source: 'engine' });
  }
  // 3. a whole table of regulars (the robustness re-ask, every seat a thinking player)
  if (fl.reg && fl.reg.pick && fam(fl.reg.pick) !== x.f) {
    C.push({ cue: 'reg', when: D.players >= 3 ? 'the others are thinking regulars' : 'he is a thinking regular', to: toWord(fl.reg.pick), toKey: fl.reg.pick, source: 'engine' });
  }
  // 4. the price (facing a bet): pot odds on the engine's win chance. Rule threshold.
  if (facing && x.win != null) {
    if (x.f === 'f' && x.win > 0.04 && x.win < 0.5) {
      const fStar = x.win / (1 - 2 * x.win); // bet / pot-before at which the call breaks even
      if (fStar >= 0.15 && fStar < x.faceFrac) C.push({ cue: 'price', when: fracWords(fStar) === fracWords(x.faceFrac) ? 'the bet is any smaller than this one' : `the bet is ${fracWords(fStar)} or smaller`, to: 'call', toKey: 'call', source: 'rule', frac: +fStar.toFixed(2) });
    }
    if (x.f === 'c' && x.win < 0.5) {
      const fStar = x.win / (1 - 2 * x.win);
      if (fStar > x.faceFrac && fStar <= 2.5) C.push({ cue: 'price', when: fracWords(fStar) === fracWords(x.faceFrac) ? 'the bet is any bigger than this one' : `the bet is bigger than ${fracWords(fStar)}`, to: 'fold', toKey: 'fold', source: 'rule', frac: +fStar.toFixed(2) });
    }
  }
  // 5. his hand one class stronger or weaker (rule threshold on the one class list)
  const st = x.strength;
  if (st) {
    // facing a bet: the class where calling starts, by street and bet size (the pool rule: passive players' big river bets are strong;
    // rules fold.passive-big-bet / price.call), so "fold no pair unless you hold a pair" never teaches calling big river bets with any pair
    const big = x.faceFrac > 0.75, halfPot = x.faceFrac > 0.4 && !big; // B-272: numeric bands (the words come from SIZE_BANDS)
    // the weakest hand that calls this bet. Multiway, a big flop or turn bet asks one class more, a huge one two (capped at top pair: someone else may hold a hand too)
    const floor0 = D.street === 'river' ? (big ? 'strong' : halfPot ? 'medium' : 'weak') : D.street === 'turn' ? (big ? 'medium' : 'weak') : 'weak';
    const up1 = (k) => (k === 'strong' || k === 'veryStrong' ? 'strong' : nextStronger[k]), huge = x.faceFrac > 1.1;
    const callFloor = D.street !== 'river' && big && D.players >= 3 ? (huge ? up1(up1(floor0)) : up1(floor0)) : floor0;
    const SI = (k) => STRENGTH_KEYS.indexOf(k);
    if (x.f === 'f' && facing && st !== 'draw') { const up = SI(st) < SI(callFloor) ? callFloor : nextStronger[st]; if (up) C.push({ cue: 'hand', when: `you hold ${CLASS_FLOOR_WORDS[up]}`, to: 'call', toKey: 'call', source: 'rule', cls: up }); }
    if (x.f === 'c' && facing && st !== 'draw' && SI(st) >= SI(callFloor)) { const dn = nextWeaker[callFloor]; if (dn && CLASS_CEIL_WORDS[dn]) C.push({ cue: 'hand', when: dn === 'nothing' ? 'you hold nothing' : `you hold ${CLASS_CEIL_WORDS[dn]}`, to: 'fold', toKey: 'fold', source: 'rule', cls: dn }); }
    if (x.f === 'f' && facing) { const up = nextStronger[st]; if (up) C.push({ cue: 'hand', when: `you hold ${CLASS_FLOOR_WORDS[up]}`, to: 'call', toKey: 'call', source: 'rule', cls: up }); }
    if (x.f === 'c' && facing) { const dn = nextWeaker[st]; if (dn && CLASS_CEIL_WORDS[dn]) C.push({ cue: 'hand', when: dn === 'nothing' ? 'you hold nothing' : `you hold ${CLASS_CEIL_WORDS[dn]}`, to: 'fold', toKey: 'fold', source: 'rule', cls: dn }); }
    // checked to him: the class where betting starts. Multiway that is a strong hand (rule multiway.strong-only), never "one decent pair"
    if (x.f === 'c' && !facing) { const SI = (k) => STRENGTH_KEYS.indexOf(k); const up = D.players >= 3 && SI(st) < SI('strong') ? 'strong' : nextStronger[st]; if (up) C.push({ cue: 'hand', when: `you hold ${CLASS_FLOOR_WORDS[up]}`, to: 'bet', toKey: 'bet', source: 'rule', cls: up }); }
    if (x.f === 'r' && !facing) {
      if (D.players < 3 && STRENGTH_KEYS.indexOf(st) >= 4) C.push({ cue: 'players', when: 'two or more other players are in', to: 'check', toKey: 'check', source: 'rule' });
      // the floor of a value bet: heads-up a hand a little ahead still bets small (size.by-strength), so the check starts at a weak
      // pair; multiway it starts at one decent pair (multiway.strong-only). Never "top pair or weaker (then check)" heads-up.
      const vf = D.players >= 3 ? 'medium' : 'weak';
      const dn = SI(st) > SI(vf) ? vf : nextWeaker[st]; if (dn) C.push({ cue: 'hand', when: dn === 'nothing' ? 'you hold nothing' : `you hold only ${CLASS_CEIL_WORDS[dn]}`, to: 'check', toKey: 'check', source: 'rule', cls: dn });
    }
    if (x.f === 'r' && facing) { const dn = nextWeaker[st]; if (dn) C.push({ cue: 'hand', when: `you hold only ${CLASS_CEIL_WORDS[dn] || 'nothing'}`, to: 'call', toKey: 'call', source: 'rule', cls: dn }); }
  }
  return C;
}
// ---- teachableFlip (HEAL W2-DECIDER, overseer 2026-12-09): a boundary is part of the rule, so it must be TRUE as a rule for a
// stage-1 player, not only a corner of the model. One place decides; a rejected boundary falls to the next candidate, then to the
// quoted rule's own boundary in data/rules.json (`unless`). Rejected:
//   1. no pair and no real draw (gutshot / backdoors only) told to bet or raise with 3+ players (a bluff into several players);
//   2. a very strong hand (two pair, a set or better) that bets or raises, told to check or just call instead;
//   3. a strong hand or better told to check because 3+ players are in (contradicts multiway.strong-only: multiway, bet strong hands);
//   4. a player type the read did not seriously consider (not his top type, nor the second type at 25%+; for "the others are
//      thinking regulars", no opponent's read has a regular as a real chance), unless the change is what that type is known for (typeTrue);
//   5. a draw boundary on the river (nothing is left to draw to).
const SI_ = (k) => STRENGTH_KEYS.indexOf(k);
export const realDraw = (h) => !!(h && (h.flushDraw || h.combo || /open-ended|double gutshot/.test(String(h.straightDraw || '') + ' ' + (h.draws || []).join(' '))));
export function flipFault(f, D, s) { // 0 = teachable, else the number of the case above that rejects it
  if (!f) return -1;
  const toFam = famOf(f.toKey || f.to), aggressive = toFam === 'r' || /^(bet|raise)/.test(f.to);
  const cls = f.cls || D.hand.strength; // the hand the boundary talks about: its own class for a hand cue, else his hand
  const players = f.cue === 'players' ? 3 : D.players;
  if (aggressive && players >= 3 && (cls === 'nothing' || (cls === 'draw' && !(f.cls ? false : realDraw(D.hand))))) return 1;
  if (famOf(D.pick.key) === 'r' && (f.to === 'check' || f.to === 'call') && (cls === 'veryStrong' || cls === 'monster')) return 2;
  if (f.to === 'check' && players >= 3 && SI_(cls) >= SI_('strong')) return 3;
  const considered = (r, a) => !!r && (r.arch === a || (r.arch2 === a && (r.p2 || 0) >= 0.25));
  if (f.cue === 'read' && !considered(D.read, f.arch) && !typeTrue(f, D)) return 4;
  if (f.cue === 'reg' && !(s.reads || []).some(r => considered(r, 'reg'))) return 4;
  if (D.street === 'river' && /draw/.test(f.when)) return 5;
  if (handBackwards(f, D)) return 6;
  if (/\byou hold nothing\b/.test(String(f.when || '')) && hasDraw(D.hand)) return 7;
  return 0;
}
// B-274 (Reasons v2): a hand boundary must point the right way from the hand he holds. "Unless you hold X or stronger (then bet)"
// needs X above his class (a flush is never told "unless you hold top pair or stronger"); "unless you hold only X (then check)" needs
// X below it. Case 7: "you hold nothing" is never the boundary of a hand with a draw (a draw is not nothing).
const AGG = { f: 0, c: 1, r: 2 };
export const hasDraw = (h) => !!(h && (h.strength === 'draw' || (h.draws && h.draws.length)));
export function handBackwards(f, D) {
  if (!f || !f.cls || !D || !D.hand || !D.hand.strength) return false;
  const held = SI_(D.hand.strength), at = SI_(f.cls), toA = AGG[famOf(f.toKey || f.to)], pA = AGG[famOf(D.pick.key)];
  if (held < 0 || at < 0 || toA == null || pA == null || toA === pA) return false;
  return toA > pA ? at <= held : at >= held;
}
export const teachableFlip = (f, D, s) => flipFault(f, D, s) === 0;
// case 4, loosened (overseer 2026-12-10, heal/W2-DECIDER/dropped-sample.md): a type the read did not consider is still taught when the
// change is what that type is known for, so the boundary is true poker wherever the read lands:
//   a maniac (bets and raises a lot, bluffs included): check instead of betting (let him bet), call instead of raising, call instead
//     of folding with a pair or a real draw, raise his bet only with two pair or better (rule call.maniac);
//   a calling station / big fish (calls a lot, rarely bluffs): fold instead of calling his bet, call instead of raising (his bet means
//     a hand), stop a bluff raise, bet one decent pair or better for value, raise his bet with top pair or better.
// Not taught: bluffing a maniac, betting into a maniac where a check was right, anything "vs regulars" (no one direction is true).
export function typeTrue(f, D) {
  const pf = famOf(D.pick.key), tf = famOf(f.toKey || f.to), cls = D.hand.strength, si = SI_(cls);
  const pair = si >= SI_('weak') && cls !== 'draw';
  if (f.arch === 'maniac') {
    if (pf === 'r') return tf === 'c'; // bet -> check, raise -> call
    if (pf === 'f') return tf === 'c' && (pair || realDraw(D.hand));
    if (pf === 'c' && D.facing) return tf === 'r' && si >= SI_('veryStrong');
    return false;
  }
  if (f.arch === 'fish' || f.arch === 'bigfish') {
    if (pf === 'c' && D.facing) return tf === 'f' || (tf === 'r' && si >= SI_('strong'));
    if (pf === 'r' && D.facing) return tf === 'c' || (tf === 'f' && !pair);
    if (pf === 'c') return tf === 'r' && si >= SI_('medium');
    return false;
  }
  return false;
}
// the quoted rule's own boundary (data/rules.json `unless`, keyed by the pick's family; 'rf' = raising a bet), when every candidate fails
function ruleFlip(D, s) {
  const f = famOf(D.pick.key), key = f === 'r' && D.facing ? 'rf' : f;
  for (const id of D.rules) { const r = rule(id), u = r && r.unless && r.unless[key]; const c = u && { cue: 'rule', when: u.when, to: u.to, toKey: u.to.split(' ')[0], source: 'rule', rule: id, ...(u.cls ? { cls: u.cls } : {}) }; if (c && teachableFlip(c, D, s)) return c; }
  // registry not loaded yet (first spots of a session): the same boundary in plain words. B-274: it passes the same filter, else
  // no BUT IF at all (a boundary that argues with his own hand is worse than none)
  const c = f === 'r' ? { cue: 'rule', when: 'a scary card lands (a flush or straight completes)', to: D.facing ? 'call' : 'check', toKey: D.facing ? 'call' : 'check', source: 'rule' }
    : f === 'c' && !D.facing ? { cue: 'rule', when: 'you hold top pair with a good kicker or stronger', to: 'bet', toKey: 'bet', source: 'rule', cls: 'strong' }
    : f === 'c' ? { cue: 'rule', when: 'you win less often than the price asks', to: 'fold', toKey: 'fold', source: 'rule' }
    : { cue: 'rule', when: 'you win more often than the price asks', to: 'call', toKey: 'call', source: 'rule' };
  return teachableFlip(c, D, s) ? c : null;
}
function pickFlip(s, D, x) {
  const C = flipCandidates(s, D, x);
  const faults = C.map(c => flipFault(c, D, s)), ok = C[faults.indexOf(0)];
  D.flipRejected = C.map((c, i) => ({ ...c, fault: faults[i] })).filter(c => c.fault); // for the audit (heal/W2-DECIDER/dropped-sample.md)
  D.flipFiltered = C.length ? C[0] !== ok : true; // the boundary differs from the old first-candidate one (or there was none)
  return ok || ruleFlip(D, s);
}

// ---------------------------------------------------------------- preflop (B-245)
const RW = ['2', '3', '4', '5', '6', '7', '8', '9', 'ten', 'jack', 'queen', 'king', 'ace'];
const RWP = ['twos', 'threes', 'fours', 'fives', 'sixes', 'sevens', 'eights', 'nines', 'tens', 'jacks', 'queens', 'kings', 'aces'];
// 169 index: pairs r*13+r, suited hi*13+lo (r > c), offsuit lo*13+hi (r < c)
export function clsOfCards(cards) {
  const [a, b] = cards.map(c => c >> 2).sort((x, y) => y - x), suited = (cards[0] & 3) === (cards[1] & 3);
  return a === b ? a * 13 + a : suited ? a * 13 + b : b * 13 + a;
}
export function clsParts(cls) { const r = Math.floor(cls / 13), c = cls % 13; return r === c ? { hi: r, lo: r, pair: true, suited: false } : r > c ? { hi: r, lo: c, pair: false, suited: true } : { hi: c, lo: r, pair: false, suited: false }; }
const clsOf = (hi, lo, suited) => (hi === lo ? hi * 13 + hi : suited ? hi * 13 + lo : lo * 13 + hi);
export function preflopGroup(cls) {
  const { hi, lo, pair, suited } = clsParts(cls);
  if (pair) return hi >= 10 ? 'a big pair' : hi >= 6 ? 'a medium pair' : 'a small pair';
  if (hi === 12) return suited ? 'a suited ace' : lo >= 8 ? 'a big ace' : 'a weak offsuit ace';
  if (lo >= 8) return suited ? 'two suited big cards' : 'two big cards';
  if (suited) return hi - lo <= 2 && hi <= 9 ? 'a suited connector' : 'a suited hand';
  const hw = ['', '', '', '', '', '', '', '', '', 'jack', 'queen', 'king'][hi];
  return hw ? `a weak offsuit ${hw}` : 'a weak offsuit hand';
}
export const SEAT_WORDS = { UTG: 'early seat', UTG1: 'early seat', 'UTG+1': 'early seat', MP: 'middle seat', HJ: 'middle seat', CO: 'late seat', BTN: 'the button', SB: 'the small blind', BB: 'the big blind' };
const topT = (mix) => { if (!mix || !mix.length) return null; const b = {}; for (const m of mix) b[m.t] = (b[m.t] || 0) + (m.freq || 0); return Object.keys(b).reduce((a, k) => (b[k] > b[a] ? k : a)); };
const PRE_ACT = (t, sit, toCall) => (t === 'f' ? 'fold' : t === 'r' ? (sit === 'first in' || sit === 'vs limpers' ? 'raise' : 're-raise') : sit === 'first in' ? (toCall > 0 ? 'limp' : 'check') : 'call');
function decidePre(s) {
  const cls = s.cls != null ? s.cls : s.hero.length === 2 ? clsOfCards(s.hero) : null;
  const name = cls != null ? preflopNameOfClass(cls) : s.hero.length === 2 ? preflopName(s.hero) : 'this hand';
  const t = topT(s.mix);
  const sit = s.sit || 'first in';
  const D = { kind: 'pre', answer: s.answer || 'balanced', street: 'preflop', hand: { cls, name, group: cls != null ? preflopGroup(cls) : 'a hand', strength: null },
    pos: s.pos || '', seat: SEAT_WORDS[s.pos] || (s.pos ? s.pos : 'this seat'), sit, players: s.nSeats || s.n || 8,
    pick: { t, act: PRE_ACT(t, sit, s.toCall) }, chosen: s.chosen ? { t: s.chosen, act: PRE_ACT(s.chosen, sit, s.toCall) } : null,
    freq: s.mix && t ? s.mix.filter(m => m.t === t).reduce((a, m) => a + m.freq, 0) : null,
    win: Number.isFinite(s.eq) ? s.eq : null, need: Number.isFinite(s.need) ? s.need : null,
    decidedBy: 'seat', readDecides: false, provenance: s.provenance || 'solved', readSensitive: false, rules: ['pre.cut'] };
  if (s.pos && /UTG|MP|HJ/.test(s.pos)) D.rules.push('pre.seat');
  if (D.hand.group.startsWith('a weak offsuit') && sit !== 'first in') D.rules.push('pre.weak-offsuit');
  if (sit !== 'first in' && D.win != null && D.need != null) D.decidedBy = 'price';
  D.flip = cls != null && s.mixes ? preFlip(cls, t, s.mixes, sit, s.toCall) : null;
  return D;
}
// the engine flip for preflop: the nearest hand of the same family (same top card and suitedness, or pairs) whose answer differs,
// read from the same solved node (s.mixes = 169 mixes). "unless it's K-T offsuit or stronger (then call)".
export function preFlip(cls, t, mixes, sit, toCall) {
  const P = clsParts(cls), top = (c) => topT(mixes[c]);
  if (!t) return null;
  const nm = (c) => shortPre(c);
  if (P.pair) {
    if (t === 'f') { for (let r = P.hi + 1; r <= 12; r++) { const c = clsOf(r, r); const u = top(c); if (u && u !== 'f') return { cue: 'kicker', when: `it's ${nm(c)} or stronger`, to: PRE_ACT(u, sit, toCall), toT: u, source: 'engine', cls: c }; } }
    else { for (let r = P.hi - 1; r >= 0; r--) { const c = clsOf(r, r); const u = top(c); if (u && u !== t) return { cue: 'kicker', when: `it's ${nm(c)} or weaker`, to: PRE_ACT(u, sit, toCall), toT: u, source: 'engine', cls: c }; } }
    return null;
  }
  if (t === 'f') {
    for (let lo = P.lo + 1; lo < P.hi; lo++) { const c = clsOf(P.hi, lo, P.suited); const u = top(c); if (u && u !== 'f') return { cue: 'kicker', when: `it's ${nm(c)} or stronger`, to: PRE_ACT(u, sit, toCall), toT: u, source: 'engine', cls: c }; }
    if (!P.suited) { const c = clsOf(P.hi, P.lo, true); const u = top(c); if (u && u !== 'f') return { cue: 'suited', when: 'it were suited', to: PRE_ACT(u, sit, toCall), toT: u, source: 'engine', cls: c }; }
  } else {
    for (let lo = P.lo - 1; lo >= 0; lo--) { const c = clsOf(P.hi, lo, P.suited); const u = top(c); if (u && u !== t) return { cue: 'kicker', when: `it's ${nm(c)} or weaker`, to: PRE_ACT(u, sit, toCall), toT: u, source: 'engine', cls: c }; }
    if (P.suited) { const c = clsOf(P.hi, P.lo, false); const u = top(c); if (u && u !== t) return { cue: 'suited', when: 'it were offsuit', to: PRE_ACT(u, sit, toCall), toT: u, source: 'engine', cls: c }; }
  }
  return null;
}
const LETTER = '23456789TJQKA';
export function shortPre(cls) { const P = clsParts(cls); return P.pair ? `pocket ${RWP[P.hi]}` : `${LETTER[P.hi]}-${LETTER[P.lo]} ${P.suited ? 'suited' : 'offsuit'}`; }

// ---------------------------------------------------------------- entry
export function decide(spotData) {
  const s = normalize(spotData || {});
  return s.street === 'preflop' ? decidePre(s) : decidePost(s);
}
export { strengthLabel };
