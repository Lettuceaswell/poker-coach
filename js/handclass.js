// handclass.js: ONE source of truth for "what does he hold" (HEAL W1-HAND; B-196, B-110, B-141, B-145, B-168, B-206, B-227, B-239, B-226).
// Pure (no DOM, no network). Every hand label, Why bullet, leak tag, drill and lesson calls this module and nothing else to name a hand.
//
// classify(hero, board) classifies his hand WITH the board, from all 5-7 cards:
//   made     the best five-card hand's class (high card ... straight flush), cat 0-8 (cards.js category)
//   plays    true when his hole cards are not part of what makes the hand ("the board plays"): a board pair he only kickers,
//            a board flush / straight / full house he adds nothing to. A board flush where he adds nothing is NOT a flush for him (B-110).
//   pairRank overpair | top | second | third | bottom | under (pocket pair below the whole board) | set | trips | twopair | ...
//   kicker   good (ten or better) | medium (eight, nine) | weak, for top pair and trips
//   draws    flush draw, nut flush draw, open-ended / double gutshot / gutshot; combo = flush draw + straight draw; made hand + draw together (B-141)
//   strength ONE class list for the whole app (B-239), plain words in STRENGTHS[].label:
//     nothing     high card only, or the board makes the hand and he adds nothing
//     draw        no pair, but a flush or straight draw
//     weak        third pair or lower, a pocket pair under the board, bottom pair
//     medium      one decent pair: second pair, top pair with a weak/medium kicker, a pocket pair between board cards
//     strong      top pair with a good kicker, overpair, trips with a weak kicker
//     veryStrong  two pair using both his cards, a set, trips with a good kicker
//     monster     straight, flush, full house, quads, straight flush (made with at least one of his cards)
//   "medium" is reserved for hands (B-226): bet sizes say "half-pot", never "medium".
//   Two pair is never "medium": with a board pair it is "strong" and carries fragile=true when his pair is below the board's pair.
// legacyClass(strength) maps back to the old 4-word list ('air' | 'medium' | 'strong' | 'monster') of club-post-leaks.handClassOf,
// so leak tagging, drills and records can switch to this module without changing their thresholds.
//
// Names (lowercase-start, plain, never "83s" as the only name): name = the full phrase, name + (bracket) = the long form;
// shortPhrase(name, max) = the one-line form for the coach chip (<= 20) and hero box (<= 15), e.g. "pocket 4s", "two pair, K & 6".
import { rankOf, suitOf, rankLabel, evalHand, category, handName } from './cards.js';
import { EQ_VS_RANDOM } from './strength.js';

const RW = ['twos', 'threes', 'fours', 'fives', 'sixes', 'sevens', 'eights', 'nines', 'tens', 'jacks', 'queens', 'kings', 'aces'];
const SW = ['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'jack', 'queen', 'king', 'ace'];
const LET = '23456789TJQKA';
const ORD = ['top', 'second', 'third', 'fourth', 'fifth'];

export const STRENGTHS = [
  { key: 'nothing', label: 'nothing yet', blurb: 'High card only, or the board makes the hand and your cards add nothing.' },
  { key: 'draw', label: 'a draw', blurb: 'No pair yet, but one more card can complete the draw.' },
  { key: 'weak', label: 'a weak pair', blurb: 'Third pair or lower, or a pocket pair under the board.' },
  { key: 'medium', label: 'one decent pair', blurb: 'Second pair, or top pair with a so-so kicker.' },
  { key: 'strong', label: 'a strong hand', blurb: 'Top pair with a good kicker, an overpair, or trips with a weak kicker.' },
  { key: 'veryStrong', label: 'a very strong hand', blurb: 'Two pair using both your cards, a set, or trips with a good kicker.' },
  { key: 'monster', label: 'a monster', blurb: 'Straight, flush, full house or better, made with your cards.' },
];
export const STRENGTH_KEYS = STRENGTHS.map(s => s.key);
export const strengthLabel = (k) => (STRENGTHS.find(s => s.key === k) || {}).label || '';
export function legacyClass(k) {
  return k === 'nothing' || k === 'draw' ? 'air' : k === 'weak' || k === 'medium' ? 'medium' : k === 'strong' ? 'strong' : k === 'veryStrong' || k === 'monster' ? 'monster' : null;
}

const kclass = (r) => (r >= 8 ? 'good' : r >= 6 ? 'medium' : 'weak');

function combos(arr, k) {
  const out = [], cur = [];
  (function go(i) {
    if (cur.length === k) { out.push(cur.slice()); return; }
    for (let j = i; j < arr.length; j++) { cur.push(arr[j]); go(j + 1); cur.pop(); }
  })(0);
  return out;
}

// the best five of up to 7 cards; among equal-scoring fives the one using the FEWEST of his cards (so "the board plays" is detectable)
function bestFive(hero, board) {
  const all = [...hero.map(c => ({ c, h: 1 })), ...board.map(c => ({ c, h: 0 }))];
  let best = null;
  for (const f of combos(all, 5)) {
    const s = evalHand(f.map(x => x.c)), hn = f.reduce((t, x) => t + x.h, 0);
    if (!best || s > best.score || (s === best.score && hn < best.hn)) best = { five: f, score: s, hn };
  }
  return best;
}

function straightHigh(mask) { // 13-bit rank mask -> top rank of a straight or -1 (ace plays low too)
  const m = (mask << 1) | ((mask >> 12) & 1);
  for (let t = 13; t >= 4; t--) if (((m >> (t - 4)) & 31) === 31) return t - 1;
  return -1;
}

// draws on the flop and turn that need at least one of his hole cards
function drawsOf(hero, board) {
  if (board.length >= 5) return { list: [], flush: null, straight: null, outs: 0 };
  const all = [...hero, ...board], seen = new Set(all);
  const out = { list: [], flush: null, straight: null, outs: 0 };
  const improve = new Set();
  const sc = [0, 0, 0, 0], hs = [0, 0, 0, 0];
  for (const c of all) sc[suitOf(c)]++;
  for (const c of hero) hs[suitOf(c)]++;
  for (let s = 0; s < 4; s++) {
    if (sc[s] === 4 && hs[s] >= 1) {
      let nut = false;
      for (let r = 12; r >= 0; r--) { const c = r * 4 + s; if (board.includes(c)) continue; nut = hero.includes(c); break; }
      out.flush = nut ? 'nut flush draw' : 'flush draw';
      for (let r = 0; r < 13; r++) if (!seen.has(r * 4 + s)) improve.add(r * 4 + s);
    }
  }
  let am = 0, bm = 0;
  for (const c of all) am |= 1 << rankOf(c);
  for (const c of board) bm |= 1 << rankOf(c);
  if (straightHigh(am) < 0) {
    const need = [];
    for (let r = 0; r < 13; r++) {
      if (am & (1 << r)) continue;
      if (straightHigh(am | (1 << r)) >= 0 && straightHigh(bm | (1 << r)) < 0) need.push(r);
    }
    if (need.length === 1) out.straight = 'gutshot';
    else if (need.length >= 2) out.straight = (need.length === 2 && Math.abs(need[0] - need[1]) === 5) || need.length > 2 ? 'open-ended straight draw' : 'double gutshot';
    for (const r of need) for (let s = 0; s < 4; s++) if (!seen.has(r * 4 + s)) improve.add(r * 4 + s);
  }
  out.list = [out.flush, out.straight].filter(Boolean);
  out.outs = improve.size;
  return out;
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export function classify(hero, board) {
  if (!hero || hero.length < 2) return null;
  board = board || [];
  if (board.length < 3) return { street: 'preflop', made: null, plays: false, strength: null, name: preflopName(hero), short: preflopName(hero), draws: [] };
  const hr = hero.map(rankOf), br = board.map(rankOf), top = Math.max(...br);
  const bd = [...new Set(br)].sort((a, b) => b - a);
  const bf = bestFive(hero, board), cat = category(bf.score);
  const five = bf.five;
  const rc = {}; for (const x of five) { const r = rankOf(x.c); rc[r] = (rc[r] || 0) + 1; }
  const groups = (n) => Object.keys(rc).map(Number).filter(r => rc[r] >= n).sort((a, b) => b - a);
  const made = cat >= 4 && cat !== 7 && cat !== 6 ? five.map(x => rankOf(x.c)) : cat === 7 ? groups(4) : cat === 6 ? groups(2) : cat === 3 ? groups(3) : cat >= 1 ? groups(2) : [];
  const inMade = (x) => (cat === 4 || cat === 5 || cat === 8) ? true : made.includes(rankOf(x.c));
  const holeMade = five.filter(x => x.h && inMade(x)).length;
  const hi = Math.max(...hr);
  const dr = drawsOf(hero, board);
  const o = { street: ['flop', 'turn', 'river'][board.length - 3], cat, made: CATW[cat], plays: false, holeUsed: bf.hn, holeMade, pairRank: null, kicker: null, fragile: false, boardPair: false,
    draws: dr.list, flushDraw: dr.flush, straightDraw: dr.straight, combo: !!(dr.flush && dr.straight), outs: dr.outs, strength: 'nothing', name: '', boardCat: category(evalHand(board)) };
  let name;

  if (cat === 0 || holeMade === 0) { // nothing of his own: name his high card and what the board does
    o.plays = cat >= 1;
    const note = cat === 0 ? (hi < top ? `${SW[top]}-high board` : '') : cat >= 4 ? 'playing the board' : ({ 1: 'board paired', 2: 'two pair on the board', 3: 'trips on the board' })[cat] || '';
    o.boardPair = cat >= 1 && cat <= 3;
    name = `${SW[hi]} high${note && !dr.list.length ? ', ' + note : ''}`;
    o.strength = dr.list.length ? 'draw' : 'nothing';
    if (cat >= 1 && dr.list.length && note) name = `${SW[hi]} high, ${note}`;
  } else if (cat === 1) {
    const pr = made[0], hip = hr.filter(r => r === pr).length, above = bd.filter(r => r > pr).length;
    if (hip === 2) {
      if (above === 0) { o.pairRank = 'overpair'; o.strength = 'strong'; name = `overpair (${RW[pr]})`; }
      else if (pr < bd[bd.length - 1]) { o.pairRank = 'under'; o.strength = 'weak'; name = `pocket ${RW[pr]} under the board`; }
      else { o.pairRank = ORD[above]; o.strength = above === 1 ? 'medium' : 'weak'; name = `pocket ${RW[pr]} (${ORD[above]} pair)`; }
    } else {
      const kick = hr[0] === pr ? hr[1] : hr[0];
      if (above === 0) {
        o.pairRank = 'top'; o.kicker = kclass(kick); o.strength = o.kicker === 'good' ? 'strong' : 'medium';
        name = `top pair, ${o.kicker} kicker (${rankLabel(kick)})`;
      } else if (above === 1) { o.pairRank = 'second'; o.strength = 'medium'; name = 'second pair'; }
      else if (pr === bd[bd.length - 1] && bd.length >= 3) { o.pairRank = 'bottom'; o.strength = 'weak'; name = 'bottom pair'; }
      else { o.pairRank = 'third'; o.strength = 'weak'; name = 'third pair'; }
    }
  } else if (cat === 2) {
    const [p1, p2] = made;
    const onBoard = made.filter(r => !hr.includes(r));
    o.boardPair = onBoard.length > 0; o.pairRank = 'twopair';
    if (!onBoard.length) { o.strength = 'veryStrong'; name = `two pair, ${RW[p1]} and ${RW[p2]}`; }
    else {
      // the board's pair is shared by everyone: rate HIS pair among the unpaired board cards (HEAL review: 6s2h on K K Q 9 6 is bottom pair)
      const own = Math.max(...made.filter(r => hr.includes(r)));
      const bc = {}; for (const r of br) bc[r] = (bc[r] || 0) + 1;
      const unp = bd.filter(r => bc[r] === 1), above = unp.filter(r => r > own).length;
      if (hr[0] === hr[1]) o.strength = above === 0 ? 'strong' : unp.length && own < Math.min(...unp) ? 'weak' : above === 1 ? 'medium' : 'weak';
      else if (above === 0) { const kick = hr[0] === own ? hr[1] : hr[0]; o.kicker = kclass(kick); o.strength = o.kicker === 'good' ? 'strong' : 'medium'; }
      else o.strength = above === 1 ? 'medium' : 'weak';
      o.fragile = onBoard[0] > own;
      name = `a pair of ${RW[own]}, plus the ${RW[onBoard[0]]} on the board (two pair)`;
    }
  } else if (cat === 3) {
    const t = made[0], hip = hr.filter(r => r === t).length;
    if (hip === 2) { o.pairRank = 'set'; o.strength = 'veryStrong'; name = `three ${RW[t]} (a set)`; }
    else { const kick = hr[0] === t ? hr[1] : hr[0]; o.pairRank = 'trips'; o.kicker = kclass(kick); o.strength = o.kicker === 'good' ? 'veryStrong' : 'strong'; name = `three ${RW[t]} (trips, ${o.kicker} kicker)`; }
  } else { // straight or better, made with at least one of his cards
    o.strength = 'monster';
    name = handName(bf.score).toLowerCase();
  }
  if (dr.list.length && cat < 4) {
    const dn = dr.list.join(' + ');
    name = `${name} + ${dn}`;
  }
  o.name = name;
  o.short = shortPhrase(name, 20);
  o.box = shortPhrase(name, 15);
  return o;
}
const CATW = ['high card', 'one pair', 'two pair', 'three of a kind', 'straight', 'flush', 'full house', 'four of a kind', 'straight flush'];

// the full phrase for the table ("top pair, good kicker (K)", "two pair, kings and sixes (the kings are on the board)"), or null preflop
export function handWords(hero, board) {
  if (!hero || hero.length < 2 || !board || board.length < 3) return null;
  return classify(hero, board).name;
}
export const strengthOf = (hero, board) => { const c = classify(hero, board); return c && c.strength; };
// the old 4-word list, from cards (drop-in for club-post-leaks.handClassOf)
export const legacyClassOf = (hero, board) => { const c = classify(hero, board); return c && c.strength ? legacyClass(c.strength) : null; };

// one-line forms (B-227): the coach chip fits ~20 characters ("SB · pocket 4s"), the hero box 15. The bracket is the long form.
const rankWordShort = (w) => { const r = RW.indexOf(w); return r < 0 ? w : r < 8 ? `${rankLabel(r)}s` : w; };
export function shortPhrase(t, max = 20) {
  if (!t) return t;
  let s = String(t).replace(/\s*\([^)]*\)/g, '');
  if (s !== s.toLowerCase()) return s.replace(/ under the board$/, ', under'); // card-name words ("Two Pair, Kings & Fives"): app.js shortHand owns those
  s = s.replace(/^pocket (\w+)( under the board)?/, (m, w) => `pocket ${rankWordShort(w)}`);
  const bp = /^a pair of (\w+), plus the \w+ on the board/.exec(s); // two pair that uses the board's pair: lead with HIS part (the shared pair is not his)
  if (bp) { const w = rankWordShort(bp[1]); s = `${w} + board pair`; if (s.length > max) s = `pair of ${w}`; return s; }
  const pf = /^(\w+)-(\w+) (suited|offsuit)$/.exec(s); // preflop name too long for the box: "queen-jack offsuit" -> "Q-J offsuit" (W1-WIRE)
  if (pf && s.length > max) { const L1 = (w) => (SW.includes(w) ? LET[SW.indexOf(w)] : w); return `${L1(pf[1])}-${L1(pf[2])} ${pf[3]}`; }
  const tp = /^two pair, (\w+) and (\w+)/.exec(s);
  if (tp && s.length > max) s = s.replace(tp[0], `two pair, ${LET[RW.indexOf(tp[1])]} & ${LET[RW.indexOf(tp[2])]}`);
  if (s.length > max && s.includes(' + ')) {
    const [m, ...d] = s.split(' + ');
    s = [m.includes(', ') ? m.split(', ')[0] : m, ...d].join(' + ');
    if (s.length > max) s = s.replace(/^second pair/, '2nd pair').replace(/^third pair/, '3rd pair');
    if (s.length > max) s = s.replace('open-ended straight draw', 'open-ender');
    if (s.length > max) s = s.replace(/(?:nut )?flush draw \+ (?:open-ender|gutshot|double gutshot)$/, 'combo draw');
    if (s.length > max && / high$/.test(s.split(' + ')[0])) s = s.split(' + ').slice(1).join(' + '); // "ace high + nut flush draw" -> the draw is the news
    if (s.length > max && max <= 15) s = s.split(' + ').slice(1).join(' + ');
  } else if (s.length > max && s.includes(', ')) s = s.split(', ')[0];
  return s;
}

// ---- preflop names in words (B-206): never "83s" as the only name
const rw = (r) => (r >= 8 ? SW[r] : String(r + 2));
export function preflopName(hero) {
  const [a, b] = hero.map(rankOf).sort((x, y) => y - x);
  if (a === b) return a >= 8 ? `pocket ${RW[a]}` : `pocket ${a + 2}s`;
  return `${rw(a)}-${rw(b)} ${suitOf(hero[0]) === suitOf(hero[1]) ? 'suited' : 'offsuit'}`;
}
// the same from the 169-class index used by the solver (pairs r*13+r, suited hi*13+lo, offsuit lo*13+hi)
export function preflopNameOfClass(cls) {
  const r = Math.floor(cls / 13), c = cls % 13;
  if (r === c) return r >= 8 ? `pocket ${RW[r]}` : `pocket ${r + 2}s`;
  return r > c ? `${rw(r)}-${rw(c)} suited` : `${rw(c)}-${rw(r)} offsuit`;
}
// B-168: 1 = best of the 169 starting hands (by equity against a random hand)
export function startRank(cls) { return EQ_VS_RANDOM.filter(e => e > EQ_VS_RANDOM[cls]).length + 1; }
const ordn = (n) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' })[n % 10] || 'th'}`;
// "KK is near the top of that range (top 18%...)" read as if kings were a top-18% hand. k = where it sits among the hands that PLAY
// here (0..1, small = strongest). Returns the sentence the preflop Why should show instead.
export function rangeStrengthWords(cls, shareOfPlayedHands, name) {
  const nm = cap(name || preflopNameOfClass(cls)), rk = startRank(cls);
  if (rk <= 10) return `${nm} is the ${rk === 1 ? 'best' : ordn(rk) + '-best'} of all 169 starting hands.`;
  const p = Math.max(1, Math.round(shareOfPlayedHands * 100));
  return `${nm} is among the strongest ${p}% of the hands that play here.`;
}
