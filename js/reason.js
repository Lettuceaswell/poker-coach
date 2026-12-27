// reason.js: every reason, next-time and verdict line in the app, generated from the Decider (HEAL W2-DECIDER, PLAN R3/R4).
// Pure: no DOM, no network, node-importable. The curriculum builders call reasonFor() to bake drill and item reasons.
//
//   reasonFor(spotData, { chosen, tier, stage }) -> {
//     line      the reason line: his hand + the deciding factor (+ the read only when the read flips the answer) + the action,
//               then the edge in BB on average ("Folding is worth about 4.8 BB more than calling, on average.")  (B-228, B-208, B-203)
//     next      the next-time line, from the flip factor: "Next time: one decent pair facing a big river bet -> fold, unless ... (then call)." (B-244)
//     verdict   when chosen is given: names his move and the right one, with BB on average (B-207, B-208)
//     follow    which answer to follow (B-237)   prov: provenance in words (B-260)   rules: rule ids quoted (data/rules.json)
//     code, vs, gaps   kept for old readers (poolbr res.reason shape: vs = the option the BB is quoted against, gaps = pick minus each row)
//     decider   the Decider object (decider.js)
//   }
//   spotData: see decider.js (postflop: options/pick/hero/board/pot/toCall/reads/win/flips...; preflop: cls/pos/sit/mix/mixes).
//
// Also: diffLine (Balanced vs table, B-204), withheldNote (B-205), handRecap (B-257), worstStep (B-161), provWords (B-260),
// followLine (B-237), between (B-217), getStage (the stage number from W2-CLIMB's js/stage.js).
import { coachSay } from './say.js';
import { decide, actOf, famOf, sizeWord, sizeOfKey, fracWords, betWords, NAMES, PASSIVE, condOf, prettyCards } from './decider.js';
import { strengthLabel } from './handclass.js';
import { ruleBodyHTML, cardLinkHTML } from './rules.js';
import { moveBar, moveTags } from './move-bar.js';

// ---- stage: W2-CLIMB's js/stage.js registers itself here when it loads (HEAL W2-WIRE). A static import of stage.js from this
// file would close an import cycle (stage -> club-post-leaks -> ... -> br-view -> reason) and break club-post-leaks/ledger/
// club-post when one of them is the entry module. Node tools that load only reason.js keep the fallback 1.
let stageSource = () => 1;
export const getStage = () => { try { const v = +stageSource(); return Number.isFinite(v) ? v : 1; } catch { return 1; } };
export const setStageSource = (fn) => { if (typeof fn === 'function') stageSource = fn; };

const pc = (x) => Math.round(x * 100);
/* L4 (s41, E22): worse and better split the callers, so the two shares printed add to 100 */
const pcB = (V) => (V && V.worse != null && V.better != null && Math.abs(V.worse + V.better - 1) < 0.03 ? 100 - pc(V.worse) : pc(V.better));
const b1 = (x) => (Math.round(Math.abs(x) * 10) / 10).toFixed(1);
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const STREET_W = { flop: 'flop', turn: 'turn', river: 'river' };
export const PROV_WORDS = { solved: 'solved', early: 'early solve', model: 'table model', rule: 'rule of thumb', reply: 'solved', estimate: 'rough estimate' };
export const provWords = (p) => PROV_WORDS[p] || PROV_WORDS.model;
// B-217: an error band is "between X and Y", never a "range"
export const between = (lo, hi, unit = 'BB') => `between ${lo >= 0 ? '+' : '−'}${b1(lo)} and ${hi >= 0 ? '+' : '−'}${b1(hi)} ${unit}`;
export const ON_AVG = 'on average';
export const winWords = (w) => (w < 0.01 ? 'you almost never win' : w > 0.99 ? 'you almost always win' : `you win about ${pc(w)}%`);

// ---- hand words (B-196 / B-239: the one class list from handclass.js)
const CLASS_NOUN = { nothing: 'no pair', draw: 'a draw', weak: 'a weak pair', medium: 'one decent pair', strong: 'a strong hand', veryStrong: 'a very strong hand', monster: 'a monster' };
export const classNoun = (k) => CLASS_NOUN[k] || strengthLabel(k) || 'your hand';
const SUIT_W = { h: 'heart', d: 'diamond', c: 'club', s: 'spade' };
const RK = '23456789TJQKA';
// L4 (lead item 8, H12/H15/E21/E27): a made monster on a board that makes it weak names the danger, not "a monster"
export function dangerOf(D) {
  const b = D && D.board, h = D && D.hand; if (!Array.isArray(b) || !h || !(h.strength === 'monster' || h.strength === 'veryStrong')) return '';
  const F = D.facts || {}, share = D.facing ? D.win : F.vsCall ? F.vsCall.worse : null; if (share == null || share >= (h.strength === 'monster' ? 0.65 : 0.5)) return '';
  const cd = (c) => (typeof c === 'number' ? { r: RK[c >> 2], s: 'shdc'[c & 3] } : { r: String(c).slice(0, -1).replace('10', 'T'), s: String(c).slice(-1) });
  const bb = b.map(cd), n = String(h.name || '').toLowerCase(), sc = {}; for (const c of bb) sc[c.s] = (sc[c.s] || 0) + 1;
  const [su, cnt] = Object.entries(sc).sort((x, y) => y[1] - x[1])[0] || [];
  const rv = new Set(); for (const c of bb) { const r = RK.indexOf(c.r); rv.add(r + 1); if (r === 12) rv.add(0); } /* ace plays low too */
  let four = false; for (let lo = 0; lo <= 9; lo++) { let k = 0; for (let i = 0; i < 5; i++) if (rv.has(lo + i)) k++; if (k >= 4) four = true; }
  const paired = new Set(bb.map(c => c.r)).size < bb.length;
  // L4 (lead 4): every board danger that beats the hand, joined; straights name the ranks that make one
  const RW = (r) => (r === 12 || r === -1 ? 'ace' : ['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'jack', 'queen', 'king'][r]);
  const RS = (r) => (r === 12 || r === -1 ? 'A' : r === 8 ? '10' : RK[r]);
  const br = new Set(bb.map(c => RK.indexOf(c.r)));
  const str = (S) => { const v = new Set(); for (const r of S) { v.add(r); if (r === 12) v.add(-1); } for (let lo = -1; lo <= 8; lo++) { let k = 0; for (let q = lo; q < lo + 5; q++) if (v.has(q)) k++; if (k === 5) return true; } return false; };
  const one = []; for (let r = 0; r < 13; r++) if (!br.has(r) && str(new Set([...br, r]))) one.push(r);
  const two = []; if (!one.length) for (let a = 12; a >= 0; a--) for (let c = a - 1; c >= 0; c--) if (!br.has(a) && !br.has(c) && str(new Set([...br, a, c]))) two.push(`${RS(a)}-${RS(c)}`);
  const made = /flush|straight|full|quads|four of a kind/.test(n), D2 = [];
  /* L4 (s37, H11/H12/H15): the board rule in general words, then this spot's number */
  const mk = /full/.test(n) ? 'full house' : /flush/.test(n) ? 'flush' : /straight/.test(n) ? 'straight' : /set|three|trips/.test(n) ? 'three of a kind' : /two pair|both|, plus/.test(n) || h.made === 'two pair' ? 'two pair' : (h.made || 'hand');
  const NW = ['no', 'one', 'two', 'three', 'four', 'five'];
  if (/flush/.test(n) && cnt >= 4) D2.push(`${NW[cnt]} of one suit on the board: your flush loses to higher ones`);
  if (/flush|straight/.test(n) && paired) D2.push(`a paired board: full houses beat your ${mk}`);
  if (!/flush|full/.test(n) && cnt >= 3) D2.push(`${NW[cnt]} of one suit on the board: a flush beats your ${mk}`);
  if (/straight/.test(n) && four) D2.push('four to a straight on the board: a higher straight beats yours');
  if (!made && one.length) D2.push(`any ${one.map(RW).sort().filter((x, k, a) => a.indexOf(x) === k).join(' or ')} makes a straight, which beats your ${mk}`);
  else if (!made && two.length && two.length <= 4) D2.push(`${two.slice(0, 3).join(', ')} make${two.length === 1 ? 's' : ''} a straight, which beats your ${mk}`);
  if (D2.length) return `${D2.join('; ')}; here ${D.facing ? `you win only ${pc(share)}%` : `the hands that call beat it ${pc(1 - share)}%`}`; /* L4 (s29, H11/H12/H15): the board rule with this spot's own number */
  return `strong on most boards, but here the hands that call beat it ${Math.round((1 - share) * 100)}% of the time`;
}
export function handPhrase(h, D = null) {
  if (!h || !h.strength) return 'Your hand';
  { const dg = dangerOf(D); if (dg) return `${cap(String(h.name || '').replace(/\s*\([^)]*\)$/, ''))} (${dg})`; }
  const n = String(h.name || '');
  // a board pair he only kickers: his high card still counts, so never "the board plays" (that means none of his cards do)
  if (h.strength === 'nothing') { const hi = (/^(\w+ high)/i.exec(n) || [])[1]; return h.plays ? `No pair of your own (${hi ? hi.toLowerCase() + '; ' : ''}the pair is the board's)` : `No pair (${n.split(',')[0]})`; }
  if (h.strength === 'draw') { const d = (h.draws && h.draws.length ? h.draws.join(' + ') : 'a draw'); const w = /^(flush|nut|open|double|gutshot|combo)/.test(d) ? (/^[aeiou]/i.test(d) ? 'An ' : 'A ') + d : cap(d); return /draw|gutshot|ender/.test(w) ? w : `${w} (a draw)`; }
  const bp = /^a pair of (\w+), plus the (\w+) on the board/.exec(n);
  // a board-paired two pair is named as two pair, and the class says how it plays (the board's pair is everyone's)
  if (bp) return `Two pair: your ${bp[1]} and the board's ${bp[2]} (plays like ${classNoun(h.strength)})`;
  const base = cap(n.replace(/\s*\((?:two pair|a set|trips[^)]*)\)/, '').replace(/\s*\([^)]*\)$/, ''));
  return `${base} (${classNoun(h.strength)})`;
}

// ---- action words
export function actPhrase(D, o) {
  if (!o) return '';
  const a = o.act || actOf(o.key, D.facing);
  if (a === 'bet') { const f = D.potBB ? sizeOfKey(o.key, D.potBB) : null; return /all-in/i.test(o.label || '') ? 'go all-in' : f ? `bet ${fracWords(f)}` : 'bet'; }
  if (a === 'raise') { const m = /([\d.]+)/.exec(o.key || ''); return /all-in/i.test(o.label || '') ? 'go all-in' : m ? `raise to ${+m[1]} BB` : 'raise'; }
  return a;
}
const GER = { fold: 'folding', check: 'checking', call: 'calling', bet: 'betting', raise: 'raising', limp: 'limping', 're-raise': 're-raising' };
export function gerund(D, o) {
  if (!o) return '';
  const a = o.act || actOf(o.key, D.facing);
  if (a === 'bet' || a === 'raise') { const p = actPhrase(D, o); return p === 'go all-in' ? 'going all-in' : p.replace(/^bet/, 'betting').replace(/^raise/, 'raising'); }
  return GER[a] || a;
}
// B-272: the NEXT TIME size is the reason's own size (one scale, SIZE_BANDS), never a second "big / small" scale
const shortAct = (D, o) => { const a = o.act || actOf(o.key, D.facing); if (/all-in/i.test(o.label || '') && (a === 'bet' || a === 'raise')) return 'go all-in'; if (a === 'bet') { const f = D.potBB ? sizeOfKey(o.key, D.potBB) : null; return f ? `bet ${fracWords(f)}` : 'bet'; } return a; };

// ---- the reason line (postflop)
// B-271/B-272: the size is the share of the pot BEFORE the bet (later callers excluded), on the one scale. B-273: the seat named is
// the bettor the Decider uses (the engine's facts.bettor when stored)
function betDesc(D) {
  const st = STREET_W[D.street] || D.street, r = D.read;
  const bp = D.facts && D.facts.bettor && D.facts.bettor.pos;
  const who = bp ? `${bp}'s` : (D.readDecides || D.readShown) && r ? (r.noun ? `${r.noun}'s` : `${r.pos}'s`) : D.players >= 3 && r && r.isBettor ? `${r.pos}'s` : 'a';
  return `${who} ${betWords(D.faceFrac, st)}`.replace(/^a ([aeiou])/, 'an $1').replace(/\s+/g, ' ');
}
function readTail(D) { // the read in words, only when it flips the answer and the noun did not already carry it
  const r = D.read; if (!(D.readDecides || D.readShown) || !r) return '';
  if (r.noun && (D.facing || D.decidedBy === 'bluff')) return '';
  return ` (${r.pos} is ${r.words})`;
}
function clauseOf(D) {
  const w = D.win, n = D.need, st = D.street, r = D.read;
  switch (D.decidedBy) {
    case 'later': return D.facing && famOf(D.pick.key) === 'f'
      ? (Math.abs(w - n) < 0.05 ? 'which is about the price, and calling still loses a little' : st !== 'river' ? 'but more bets are coming and this hand rarely wins them' : 'but a raise behind or the rake takes the edge')
      : st !== 'river' ? 'but your hand wins more from his later bets' : 'and he pays you often enough';
    case 'draw': return famOf(D.pick.key) === 'r' ? 'and the bet can win the pot now or when you hit' : 'and your draw wins more when you hit';
    case 'value': return D.facing ? 'and worse hands still pay a raise'
      : /all-in/i.test(D.pick.label || '') ? 'and worse hands still call your last chips' : D.betFrac != null && D.betFrac >= 0.6 ? 'and worse hands still call a big bet' : 'so bet small and worse hands still call';
    case 'bluff': {
      const st8n = r && (r.arch === 'fish' || r.arch === 'bigfish');
      if (st8n) return `but the model has this player folding to a bet more than ${NAMES[r.arch]} usually does: bet only if you have seen him fold`; // B-238: the condition, and the read's own name (B-014)
      return `so the bet must make them fold ${pc(D.mustWork || 0.33)}% of the time, and ${r && r.noun && D.readDecides ? r.noun.replace(/^a /, 'this ') : 'they'} fold that often`;
    }
    case 'weak': return D.players >= 3 ? 'and with several players someone usually has you beat' : 'and worse hands rarely call a bet';
    case 'trap': return st === 'river' ? 'but worse hands rarely call a bet here' : 'and a bet folds out the worse hands that could pay you later'; // the river has no later street
    case 'players': return `but with ${D.players} players a bet gets called by stronger hands too`;
    default: return '';
  }
}
function postLine(D) {
  if (D.facts) return factsLine(D);
  const H = handPhrase(D.hand, D), st = STREET_W[D.street] || D.street;
  const ctx = D.facing ? `vs ${betDesc(D)}` : `with no bet to you on the ${st}`;
  const mw = D.players >= 3 ? `, ${D.players} players` : '';
  const nums = [];
  if (D.win != null) nums.push(winWords(D.win));
  if (D.facing && D.need != null) nums.push(`you need ${pc(D.need)}%`);
  let cl = clauseOf(D);
  if (cl && !nums.length) cl = cl.replace(/^(and|so|but) /, '');
  const act = actPhrase(D, D.pick);
  const mid = nums.length ? nums.join(', ') + (cl ? ', ' + cl : '') : cl;
  return `${H} ${ctx}${mw}${readTail(D)}: ${mid ? mid + ': ' : ''}${act}.`;
}
function edgeSentence(D) {
  if (D.edgeBB == null || !D.rival) return '';
  const P = cap(gerund(D, D.pick)), Rv = gerund(D, D.rival);
  if (D.edgeBB < 0.05) return D.edgeBB > -0.05 ? `${P} is worth about the same as ${Rv}, ${ON_AVG}.` : `${P} is worth about the same as ${Rv} on our read, and loses less if we read them wrong.`;
  return `${P} is worth about ${b1(D.edgeBB)} BB more than ${Rv}, ${ON_AVG}.`;
}

// ---- Reasons v2: every sentence from this spot's stored facts (research/reasons-v2/SPEC.md "What fixed means" 1-6)
export const INPUT_NOUN = { players: 'who else is in', board: 'the board', stack: 'the stack sizes', size: 'the bet size', read: 'the read', fold: 'how often players here fold', hand: 'your hand', street: 'the street', reg: 'the kind of players at the table' };
const inputNoun = (D, id) => (id === 'read' && D.read && D.read.pos ? `the read on ${D.read.pos}` : INPUT_NOUN[id] || id);
const noDot = (t) => String(t || '').trim().replace(/\.$/, '');
// L4 (lead's screenshot review): each input in table words, from the stored row's own now / cf strings (no new numbers).
// nowW: the input as it is now; cfW: the change, with no brackets (it sits inside "unless ... (then call)"); lead: the change as the
// start of "..., calling wins"; why: what the input does to the hand in plain poker words, only where the direction is the textbook one.
const AGGR = { f: 0, c: 1, r: 2 }, NUMW = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];
const TRAIT = { maniac: 'bets and raises lots of worse hands', fish: 'calls with worse hands and seldom bluffs', bigfish: 'plays too many hands and calls too much', nit: 'bets and raises only strong hands', reg: 'plays close to balanced', casual: 'plays a simple, honest game' };
// a read flip's reason by its direction: [0] the change makes the play more aggressive, [1] more passive (lead's F note: opposite read
// flips on look-alike spots must each say why, so they never read as a contradiction)
const READ_WHY = {
  maniac: ['bets and bluffs with lots of worse hands, so you get paid by them', 'raises a lot, so the pot gets too big for your hand'],
  fish: ['calls with worse hands, so betting gets paid', 'seldom bluffs, so his bets are strong and he never folds to yours'],
  bigfish: ['calls with almost anything, so betting gets paid', 'never folds, so a bluff into him loses'],
  nit: ['folds everything but strong hands, so a bet takes the pot', 'only continues with strong hands, so you are behind when he does'],
  reg: ['folds more than this table, so a bet works more often', 'bets and calls with stronger hands than this table'],
  casual: ['calls with fair hands, so betting gets paid', 'mostly bets when he has it'],
};
const BET_NOW = { fish: 'bets big mostly with strong hands', bigfish: 'bets big mostly with strong hands', casual: 'bets mostly when he has it', nit: 'bets only strong hands', reg: 'bets for value more often than he bluffs', maniac: 'bets and bluffs a lot' };
const READ_WHY_RAISE = { maniac: 'keeps betting and calls a raise with lots of worse hands, so raising gets paid', fish: 'calls a raise with worse hands, so raising gets paid', bigfish: 'calls a raise with almost anything, so raising gets paid' }; // L4 (E24): facing a bet, the raise is paid by his calls
const READ_WHY_BET = { maniac: 'calls and raises with lots of worse hands, so a bet gets paid', fish: 'calls with worse hands, so a bet gets paid', bigfish: 'calls with almost anything, so a bet gets paid' }; // L4 (E23): no bet to you, so his calls pay, not his bluffs
// L4 (lead F, H17): the other input pushing hardest toward the pick right now, named beside a hand-class verdict
function otherPush(D, x, skip = []) {
  const F = D.facts; if (!F || !Array.isArray(F.inputs)) return '';
  const o = F.inputs.filter(r => r !== x && r.dir === 'pick' && r.swingBB != null && !['hand', 'street', 'fold', 'read', ...skip].includes(r.id)).sort((a, b) => Math.abs(b.swingBB) - Math.abs(a.swingBB))[0];
  if (!o || Math.abs(o.swingBB) < 0.3) return '';
  const w = rowWords(D, o).nowW.replace(/\s*\([^)]*\)$/, ''); /* one short phrase: "93.5 BB deep" */
  return o.id === 'reg' ? 'this loose table' : w;
}
const TYPE_OF = Object.fromEntries(Object.entries(NAMES).map(([k, v]) => [v, k]));
export function rowWords(D, x) {
  const now = noDot(x.now), cf = noDot(x.cf), pc2 = prettyCards;
  const toA = x.pickCF ? actOf(x.pickCF, D.facing) : null, ger = toA ? GER[toA] || toA : '';
  const up = x.pickCF ? AGGR[famOf(x.pickCF)] > AGGR[famOf(D.pick.key)] : false; // the change makes the play more aggressive
  let m, nowW = pc2(now), cfW = pc2(cf), lead = cap(pc2(cf)), why = '';
  switch (x.id) {
    case 'players': {
      const n = (/^(\d+) players/.exec(now) || [])[1], v = (/^heads-up vs (\S+) alone/.exec(cf) || [])[1];
      nowW = n ? `${n} players in` : nowW; if (v) { cfW = `it were heads-up vs ${v} alone`; lead = `Heads-up vs ${v} alone`; }
      if (up && n) why = `${n}-way, someone more often has you beat.`;
      break;
    }
    case 'board': {
      if ((m = /^the (flop|turn|river) is (\S+)$/.exec(now)) && /^the \w+ is \S+ instead \(.*\)$/.test(cf)) { /* L4 (lead A): a runout row */
        const [, st, c0] = m, c2 = /^the \w+ is (\S+) instead \((.*)\)$/.exec(cf);
        nowW = `the ${st} is ${pc2(c0)}`; cfW = `the ${st} were ${pc2(c2[1])}, ${c2[2]}`; lead = `If the ${st} were ${pc2(c2[1])} (${c2[2]})`;
        const who = D.facing ? 'the hands that bet like this' : 'the hands that call'; why = up ? `${cap(c2[2])}: fewer of ${who} beat you.` : `${cap(c2[2])}: more of ${who} beat you.`; /* L4 (s21): facing a bet it is his betting hands */
      } else if ((m = /^the (flop|turn|river) (\S+) makes (\d) (\w+?)s on the board \(you hold one\)$/.exec(now))) { /* L4 (H12/H15): his one-card flush on a four-flush board */
        const [, st, , n, suit] = m, c2 = /^the \w+ is (\S+) instead \((\d) \w+\)$/.exec(cf);
        nowW = `${NUMW[+n] || n} ${suit}s on the board, one in your hand`;
        if (c2) { cfW = `the ${st} were ${pc2(c2[1])}, only ${NUMW[+c2[2]] || c2[2]} ${suit}s`; lead = `With only ${NUMW[+c2[2]] || c2[2]} ${suit}s (${pc2(c2[1])} on the ${st})`; }
        why = `${cap(NUMW[+n] || n)} ${suit}s: any ${suit.replace(/s$/, '')} makes a flush, and higher ones beat yours.`;
      } else if ((m = /^the (flop|turn|river) (\S+) makes (\d) (\w+?)s on the board \(you hold none\)$/.exec(now))) {
        const [, st, , n, suit] = m, c2 = /^the \w+ is (\S+) instead \((\d) \w+\)$/.exec(cf);
        nowW = `${NUMW[+n] || n} ${suit}s on the board, none in your hand`;
        if (c2) { cfW = `the ${st} were ${pc2(c2[1])}, only ${NUMW[+c2[2]] || c2[2]} ${suit}s`; lead = `With only ${NUMW[+c2[2]] || c2[2]} ${suit}s (${pc2(c2[1])} on the ${st})`; }
        why = up ? `${cap(NUMW[+n] || n)} ${suit}s, none yours: a flush beats you.` : `${cap(NUMW[+n] || n)} ${suit}s on board, none yours.`;
      } else if ((m = /^the (flop|turn|river) (\S+) puts four to a straight on the board$/.exec(now))) {
        const c2 = /^the \w+ is (\S+) instead/.exec(cf);
        nowW = 'four to a straight on the board';
        if (c2) { cfW = `the ${m[1]} were ${pc2(c2[1])}, no four to a straight`; lead = `With ${pc2(c2[1])} on the ${m[1]} (no four to a straight)`; }
        why = up ? 'Four to a straight on board: a straight beats you.' : 'Four to a straight on board.';
      }
      break;
    }
    case 'stack': {
      const a = /^effective stack ([\d.]+) BB \(([\d.]+) times the pot\)$/.exec(now), b = /^effective stack ([\d.]+) BB \(([\d.]+) times the pot\)$/.exec(cf);
      const pots = (n) => `${n} pot${+n === 1 ? '' : 's'}`;
      if (a) nowW = D.facing ? `${a[1]} BB still behind after this bet (${pots(a[2])})` : `${a[1]} BB deep (${pots(a[2])})`; /* L4 (s19, E09/E19): the effective stack is what is left behind, not the call */
      if (b) { cfW = `the stacks were ${b[1]} BB, ${pots(b[2])} deep`; lead = `At ${b[1]} BB deep (${pots(b[2])})`; }
      break;
    }
    case 'size': {
      const a = /^(\S+)'s bet: ([\d.]+) BB to call/.exec(now), b = /^(\S+) bets ([\d.]+) BB to call instead/.exec(cf);
      if (a) nowW = `${a[2]} BB to call`;
      if (b) { const q = a ? +b[2] / +a[2] : 0, much = Math.abs(q - 0.5) < 0.08 ? 'half as much' : Math.abs(q - 1.5) < 0.12 ? 'half again as much' : q && q < 1 ? 'less' : 'more'; cfW = `${b[1]} bet ${much}, ${b[2]} BB to call`; lead = `If ${b[1]} bets ${much} (${b[2]} BB to call)`; }
      if (a && b) { const smaller = +b[2] < +a[2]; why = smaller && up ? 'The bet is too much for your hand.' : !smaller && !up ? 'Your hand can pay this bet, not a bigger one.' : ''; }
      break;
    }
    case 'read': {
      const a = /^(\S+)(?: \(the bettor\))? read as (an? [\w ]+?) \((\d+) in 10\)$/.exec(now), b = /^(\S+) as (an? [\w ]+)$/.exec(cf);
      if (a) nowW = `${a[1]} read as ${a[2]} (${a[3]} in 10)`;
      if (b) { cfW = `${b[1]} were ${b[2]}`; lead = `If ${b[1]} is ${b[2]}`; const ty = TYPE_OF[b[2]], t = READ_WHY[ty]; if (t && toA) { const w2 = otherPush(D, x, ['reg']); why = `${cap(b[2])} ${up && !D.facing && READ_WHY_BET[ty] ? READ_WHY_BET[ty] : up && D.facing && toA === 'raise' && READ_WHY_RAISE[ty] ? READ_WHY_RAISE[ty] : t[up ? 0 : 1]}${w2 ? `; here, ${w2}` : ''}.`; } /* L4 (lead item 10): the same read can flip opposite ways on look-alike spots; name what else is pushing here */ }
      break;
    }
    case 'fold': {
      const b = /^everyone facing a bet folds (\d+) in 100 (more|less) often$/.exec(cf);
      nowW = 'folds as we read them';
      if (b) { cfW = `everyone folded ${b[1]} in 100 ${b[2]} often`; lead = `If everyone folds ${b[1]} in 100 ${b[2]} often`;
        why = up && b[2] === 'more' ? 'More folds mean a bet takes the pot more often.' : up ? 'Fewer folds mean more worse hands pay a bet.' : ''; }
      break;
    }
    case 'hand': {
      const cls = (/:\s*([^:]+)$/.exec(now) || [])[1], c = /^((?:[2-9TJQKA][shdc]){2}):\s*(.*?)(?:,\s*(?:one class|\w+ classes) (?:up|down))?$/.exec(cf);
      const bad = cls && dangerOf(D) && /monster|very strong/.test(cls); /* L4 (s35, lead C): the board beats it here, so the class word is qualified */
      if (cls) nowW = `you hold ${cls}${bad ? ' on most boards, but not on this one' : ''}`;
      if (c) { const parts = c[2].split(/:\s*/), k = parts[parts.length - 1], nm0 = parts.slice(0, -1).join(', ').replace(/\s*\([^)]*\)/g, '').trim(), dr = nm0.split(' + ')[1], mk = nm0.split(' + ')[0], art = (w) => (/^[aeiou]/.test(w) ? 'an ' : 'a ') + w, nm = dr ? (/high\b/.test(mk) ? dr : mk) : /high\b/.test(nm0) ? '' : nm0; /* no article on a draw: "a flush" would read as a made flush */ /* L4 (E02): K-J with a gutshot is top pair first */ cfW = `you hold ${k} like ${pc2(c[1])}${nm ? ` for ${nm}` : ''}`; /* L4 (E7): the example says what it makes (7♠K♥ here is three kings) */ lead = `With ${k} (like ${pc2(c[1])})`; }
      { const stronger = /class(?:es)? up$/.test(cf), pA = actOf(D.pick.key, D.facing); // the textbook direction only: a stronger hand plays bigger, a weaker one smaller
        const C = bad ? 'Your hand' : cap(cls ? cls.replace(/^nothing( yet)?$/, 'no pair') : ''), big = /strong|monster/.test(cls || ''), w2 = otherPush(D, x);
        const pf0 = famOf(D.pick.key);
        const cush = D.facing && /weak|nothing|no pair|draw/.test(cls || '') && D.win != null && D.need != null && D.win > D.need ? ` (${D.players >= 3 ? `${D.players}-way` : 'heads-up'} on the ${STREET_W[D.street] || D.street}, ${pc(D.win)}% against the ${pc(D.need)}% asked)` : ''; /* L4 (s36, H01): what lets this weak hand call */
        if (cls && toA && stronger && up && D.facing && pf0 === 'c') why = `${C} is strong enough to call here${cush}, not to raise${w2 && !cush ? `, with ${w2}` : ''}.`; /* L4 (lead E): facing a bet the question is call or fold */
        else if (cls && toA && stronger && up && D.facing && pf0 === 'f') why = D.win != null && D.need != null && D.win >= D.need && laterWords(D) ? `${C} is too weak to call: ${laterWords(D).replace(/^but /, '')}.` : `${C} is too weak to call at this price${w2 ? `, with ${w2}` : ''}.`; /* L4 (lead s21-2, E24): win over need, so the price is not why */
        else if (cls && toA && stronger && up) why = `${C} is ${big ? 'not enough' : 'too weak'} to ${toA} here${w2 ? `, with ${w2}` : ''}.`;
        else if (cls && toA && /class(?:es)? down$/.test(cf) && !up) why = `${C} is strong enough to ${pA} here${w2 ? `, with ${w2}` : ''}.`; }
      break;
    }
    case 'reg': {
      nowW = 'this loose table'; cfW = 'it were a table of regulars'; lead = 'Against a table of regulars';
      why = up && x.foldReg != null && x.foldNow != null && x.foldReg > x.foldNow ? `Regulars fold to ${D.facing ? 'a raise' : 'a bet'} ${pc(x.foldReg)}% of the time; loose players here fold ${pc(x.foldNow)}%.` /* L4 (s41, E13/E14): the stored fold rates */
        : D.facing && up ? 'Regulars fold to a raise more often; loose players here call it.' /* L4 (s19, E13/E14) */
        : famOf(D.pick.key) !== 'r' && up ? (D.facts && D.facts.vsCall && D.facts.vsCall.worse < 0.5 ? 'Regulars fold to a bet more often; loose players here call it, mostly with hands that beat you.' : 'Loose players here call too often for a bet to work; regulars fold more.')
        : !up && famOf(D.pick.key) === 'r' ? 'Loose players here pay your bet with worse hands; regulars do not.'
          : !up && D.facing ? 'Loose players here bet worse hands; regulars bet strong ones.' : '';
      break;
    }
    default: break;
  }
  return { nowW, cfW, lead, why, then: toA ? `${lead}, ${ger} wins.` : '' };
}
// the numbers that matter (1): facing a bet, his win chance vs the price; checked to him, who calls a bet (or his win chance)
// L4 (E item 1): the price alone ignores what happens after the call. When the price and the pick disagree (or tie), say why from the
// stored later-street effect (facts.later: the engine's call value minus the one-street pot-odds value). '' when they agree.
export function laterWords(D) {
  const L = D.facts && D.facts.later; if (!D.facing || !L || D.win == null || D.need == null) return '';
  const pf = famOf(D.pick.key), tie = pc(D.win) === pc(D.need), priceCall = D.win >= D.need;
  if (pf === 'c' && (tie || !priceCall) && L.laterBB > 0) return D.street === 'river' ? 'but the pot pays more than the bare price shows' : 'but the money you win on later streets makes the call worth it';
  if (pf === 'f' && (tie || priceCall) && L.laterBB < 0) return D.street === 'river' ? (D.players >= 3 ? 'but raises behind you cost more than you win' : 'but counted against the hands that bet like this, calling still loses on average') : D.players >= 3 ? 'but players behind you and later bets cost you more than you win' : 'but later bets cost you more than you win';
  return '';
}
export function numbersWords(D) {
  const F = D.facts || {};
  if (D.facing && D.win != null && D.need != null) { // the meter's own numbers: a tie in whole percents shows one decimal; never "almost never" without the number
    const tie = pc(D.win) === pc(D.need) && Math.abs(D.win - D.need) >= 0.0005; // whole percents (the gauge's and the meter's words); a tie says which side
    const lw = laterWords(D);
    return `${D.win < 0.005 ? 'you win 0% (under 1 in 100)' : `you win about ${pc(D.win)}%`}, you need ${pc(D.need)}%${tie ? (D.win < D.need ? ' (just short)' : ' (just over)') : ''}${lw ? `, ${lw}` : ''}`;
  }
  if (D.facing && D.need != null) return `you need ${pc(D.need)}%`;
  if (F.vsCall) { const bw = betWhy(D); return `of the hands that call a bet, you beat ${pc(F.vsCall.worse)}% and lose to ${pcB(F.vsCall)}%${bw ? `, ${bw}` : ''}`; }
  return D.win != null ? winWords(D.win) : '';
}
// L4 (lead E item 2): a check while beating most callers says what the bet runs into, from the stored shares (engine vsCallInfo):
// the worse hands fold to it, or the hands that beat you raise it
const in10 = (x) => Math.max(1, Math.min(9, Math.round(x * 10)));
export function betWhy(D) {
  const V = D.facts && D.facts.vsCall; if (!V || D.facing || famOf(D.pick.key) !== 'c' || !(V.worse >= 0.5)) return '';
  if (V.worseFold != null && V.worseFold >= 0.5 && !(D.read && (D.read.arch === 'fish' || D.read.arch === 'bigfish'))) return `but ${in10(V.worseFold)} in 10 of the hands you beat fold to a bet`;
  if (V.betterRaise != null && V.betterRaise >= 0.25) return `but the hands that beat you raise ${in10(V.betterRaise)} times in 10`;
  return '';
}
// L4 (lead E1): a bet pick says why its size beats the next smaller one, from the stored shares of both sizes
export function sizeWhy(D) {
  const V = D.facts && D.facts.vsCall, sm = V && V.smaller; if (!sm || D.facing || famOf(D.pick.key) !== 'r' || V.bet !== D.pick.key) return '';
  const g = gerund(D, { key: sm.key, label: '' });
  return V.worse >= sm.worse - 0.05 ? `Bigger than ${g}: about as many worse hands still call (${pc(V.worse)}% vs ${pc(sm.worse)}%), so each call pays more`
    : `Bigger than ${g}: fewer worse hands call (${pc(V.worse)}% vs ${pc(sm.worse)}%), but the ones that do pay enough more`;
}
// L4 (lead H04): what a weaker hand does here, from the stored hand row (a real flip to fold one or more classes down)
function weakerFolds(D) {
  const h = D.facts && (D.facts.inputs || []).find(r => r.id === 'hand' && r.real && r.pickCF && famOf(r.pickCF) === 'f' && /class(?:es)? down$/.test(String(r.cf)));
  if (!h) return '';
  const k = String(h.cf).replace(/,\s*(?:one class|\w+ classes) down$/, '').split(/:\s*/).pop().replace(/^nothing( yet)?$/, 'no pair');
  return `; with ${k} it would fold`;
}
// L4 (lead E09/E19): the stack row says when his own stack is bigger than what can still go in (the all-in button shows his stack)
function stackNote(D, x) {
  if (x.id !== 'stack' || !(D.heroStack > 0)) return '';
  return ''; /* L4 (s19): dropped: it contradicted the call and all-in amounts on the buttons */
}
// L4 (lead C): why the runner-up is nearly as good, from the stored numbers
// L4 (s28, H16/L17/E05/E22): facing a bet, raise vs call from what the raise runs into (stored vsRaise) and the stored values
function raiseWords(D, bb = true) {
  const V = D.facts && D.facts.vsRaise; if (!D.facing || !V || V.gapBB == null) return '';
  const pf = famOf(D.pick.key);
  const pl = pf === 'c' && D.hand && /plays like/.test(handPhrase(D.hand, D) || '') ? `your two pair uses the board's pair, so it plays like ${classNoun(D.hand.strength)} and the hands that call a raise beat it more often; ` : ''; /* L4 (s41, H16): name what drags the share down */
  if (pf === 'c') return `${pl}a raise pays only when well over half of the hands that call it are worse; here ${pc(V.worse)}% are worse and ${pcB(V)}% beat you${V.worseFold != null ? `, and it folds out ${pc(V.worseFold)}% of the worse ones` : ''}, so it is worth ${bb ? `about ${b1(Math.max(0, V.gapBB))} BB ` : ''}less than calling`; /* L4 (s36, H16): the threshold in words */
  if (pf === 'r') return `a raise pays when well over half of the hands that call it are worse; here ${pc(V.worse)}% are, so it gets paid${bb ? `: about ${b1(Math.max(0, -V.gapBB))} BB more than calling` : ''}`;
  return '';
}
// L4 (s30, E08/E10): a check where a bet would be a bluff: the fold rate the bet needs, the fold rate it gets (stored vsCall.foldAll),
// and what checking already keeps (the pick's stored value against the pot)
function bluffWords(D) {
  const V = D.facts && D.facts.vsCall; if (D.facing || !V || V.foldAll == null || famOf(D.pick.key) !== 'c' || !(V.worse < 0.35)) return '';
  const B = +(String(V.bet || '').split(':')[1]), P = D.potBB; if (!(B > 0) || !(P > 0)) return '';
  const need = B / (P + B), keep = D.pick.bb != null ? D.pick.bb / P : null;
  return `as a bluff, a bet of ${fracWords(B / P)} needs everyone to fold ${pc(need)}% of the time; here they fold ${pc(V.foldAll)}%${V.foldAll >= need && keep != null && keep > 0.3 ? `, but checking already keeps about ${pc(keep)}% of the pot on average, and the hands that call beat you ${pcB(V)}%` : V.foldAll < need ? ', so the bluff loses' : ''}`;
}
function closeWhy(D, Rv) {
  const F = D.facts || {}, V = F.vsCall;
  if (!D.facing && V) { const fo = V.worseFold != null && famOf(D.pick.key) === 'c' ? '' : ''; void fo;
    { const bw = bluffWords(D); if (bw) return bw; }
    return famOf(D.pick.key) === 'c' ? `a bet would win the pot sometimes, but the hands that call beat you ${pcB(V)}% of the time, so it gains about nothing` : `checking gives up little: you beat ${pc(V.worse)}% of the hands that call, so a bet gains only a little`; }
  if (D.facing && D.win != null && D.need != null) {
    const pf = famOf(D.pick.key), rf = D.rival ? famOf(D.rival.key) : null;
    if (rf === 'f' || pf === 'f') { const e = F.edgeBB != null ? F.edgeBB : D.edgeBB, L = F.later; /* L4 (lead s21-2): the words match the edge */
      const lw = laterWords(D); void e; void L;
      return `you win ${pc(D.win)}% and the price asks ${pc(D.need)}%${lw ? `, ${lw}` : ''}, so ${GER[actOf(D.pick.key, D.facing)] || 'the pick'} comes out only a little ahead`; }
    { const rw = raiseWords(D, false); if (rw && famOf(D.pick.key) === 'c') return `you win ${pc(D.win)}% for a price of ${pc(D.need)}%: calling already wins; ${rw}`; }
    return `you win ${pc(D.win)}% for a price of ${pc(D.need)}%: calling already wins, and a raise adds about as much as it risks`;
  }
  return `${Rv} is about as good here`;
}
// L4 (lead E2): on a call pick the first question is call vs fold: what makes the call worth it, and what would make it a fold
function callVsFold(D, t) {
  const F = D.facts; if (!D.facing || famOf(D.pick.key) !== 'c' || D.win == null || D.need == null || !t || famOf(t.pickCF) !== 'r') return '';
  const fr = (F.inputs || []).find(r => r.real && r.id !== t.id && r.pickCF && famOf(r.pickCF) === 'f');
  const lw = laterWords(D);
  const L = F.later, nf = !fr && lw && L && L.laterBB > 0 && L.potOddsBB < 0.05 ? (L.potOddsBB <= -0.05 ? ` With no money to come later it would be a fold: the price alone loses about ${b1(-L.potOddsBB)} BB.` : ' With no money to come later it would no longer be a call: the price alone only breaks even.') : ''; /* L4 (lead s21-3): what makes it a fold, from the stored price split */
  return `Call, not fold: you win ${pc(D.win)}%, the price asks ${pc(D.need)}%${lw ? `, ${lw}` : ''}.${fr ? ` It would be a fold if ${rowWords(D, fr).cfW}.` : nf} Raise or call:`;
}
// L4 (lead s22): a clear spot where nothing flips names the single card that came closest (stored facts.nearest, every seed), only
// when it brings the margin under half the edge; nothing is printed when the search found nothing close
function nearWords(D) {
  const F = D.facts || {}, N = F.nearest, e = F.edgeBB != null ? F.edgeBB : D.edgeBB; if (!N || N.cfMargin == null || e == null || !(N.cfMargin < e)) return ''; /* any change that narrows the lead */
  const w = rowWords(D, { id: N.id || 'board', now: N.now, cf: N.cf, pickCF: N.pickCF }), P = GER[actOf(D.pick.key, D.facing)] || actOf(D.pick.key, D.facing);
  /* L4 (s39, lead D): the nearest change of any kind (card, read, stacks, bet size) with its number */
  return N.cfMargin >= 0.3 ? `The closest: if ${w.cfW}, ${P} still leads, by only ${b1(N.cfMargin)} BB.` : `The closest: if ${w.cfW}, it is about even (${P} ahead on some re-solves, not on others).`;
}
// L4 (s40, lead ruling): the decider stays the first flip in the frozen order; when another input also flips the pick with a bigger
// shrink of its lead (weight = lead now - lead there, as in weightsOf), it is named after the decider with its number
const wFlip = (D, r, lead) => { const w = r.cfMargin != null ? lead - r.cfMargin : r.swingBB; return w == null ? null : Math.max(w, lead); };
export function alsoFlips(D) {
  const F = D && D.facts, t = F && F.tipped; if (!F || !F.real || !t || !Array.isArray(F.inputs)) return null;
  const lead = F.edgeBB != null ? F.edgeBB : D.edgeBB; if (lead == null) return null;
  const ok = (r) => r.id !== 'street' && r.real !== false && r.flips && r.pickCF && famOf(r.pickCF) !== famOf(D.pick.key) && wFlip(D, r, lead) != null && !(D.potBB && wFlip(D, r, lead) > D.potBB);
  const tr = F.inputs.find(r => r.id === t.id) || t, wt = wFlip(D, tr, lead);
  const b = F.inputs.filter(r => r.id !== t.id && ok(r) && wFlip(D, r, lead) > (wt == null ? -Infinity : wt) + 0.05).sort((x, y) => wFlip(D, y, lead) - wFlip(D, x, lead))[0];
  return b ? { id: b.id, cfW: rowWords(D, b).cfW, w: wFlip(D, b, lead) } : null;
}
export function alsoWords(D) { const a = alsoFlips(D); return a ? ` (also flips: if ${a.cfW}, by ${b1(a.w)} BB)` : ''; }
// what tipped it (2), the close words (4), or "nothing nearby" (3). kind: 'close' | 'decides' | 'none'
// a close spot names its two plays: "either is fine" beside a mistake on a third play read as a contradiction (swarm R5)
const closePair = (D) => `${gerund(D, D.pick)} and ${D.rival ? gerund(D, D.rival) : 'the next play'}`;
export function decidesShort(D, dc = decidesOf(D)) {
  const F = D.facts || {};
  if (dc.kind === 'close') { const e = F.edgeBB != null ? F.edgeBB : D.edgeBB, tip = closeTip(D).replace(/\s*\([^)]*\)\.$/, '.'); return `${cap(closePair(D))} are about even${e != null ? ` (${b1(e)} BB)` : ''}.${tip && tip !== 'Nothing nearby tips it either way.' ? ` ${tip}` : ''}`; }
  if (dc.kind === 'none') return 'Nothing nearby changes this.';
  const t = F.tipped; if (!t || !t.pickCF) return dc.card;
  return `Flips if ${rowWords(D, t).cfW}: ${actOf(t.pickCF, D.facing)}${alsoWords(D)}.`; /* L4 (s40): the decides line says flips if */
}
export function decidesOf(D) {
  const F = D.facts; if (!F) return null;
  const P = gerund(D, D.pick), Rv = D.rival ? gerund(D, D.rival) : 'the other play';
  if (F.close) { const e = F.edgeBB != null ? F.edgeBB : D.edgeBB, tip = closeTip(D); return { kind: 'close', head: 'Close', text: `${cap(closePair(D))} are about even${e != null ? ` (${b1(e)} BB)` : ''}: ${closeWhy(D, Rv)}.${tip && tip !== 'Nothing nearby tips it either way.' ? ` ${tip}` : ''}` }; } /* L4: with a tip the header already names both plays; one line less */
  const t = F.tipped;
  if (t && !F.real && t.flips && t.pickCF && famOf(t.pickCF) !== famOf(D.pick.key) && t.id === 'hand') // B-274: the engine's hand flip argues with the hand held as a rule; name it, no boundary
    return { kind: 'decides', head: 'Decides it', id: t.id, noun: cap(inputNoun(D, t.id)), card: 'A different hand changes the play; see More for the hands we tried.', text: `${cap(inputNoun(D, t.id))}. Now ${prettyCards(noDot(t.now))}; a different hand changes the play.` };
  if (t && F.real) {
    const sw = t.swingBB != null && Math.abs(t.swingBB) >= 0.05 ? ` (a ${b1(t.swingBB)} BB swing)` : '';
    const w = rowWords(D, t), nums = numbersWords(D), pA0 = actOf(D.pick.key, D.facing);
    const bn = t.id === 'read' && D.facing && D.read && BET_NOW[D.read.arch] ? `, who ${BET_NOW[D.read.arch]}` : ''; /* L4 (lead F): what his bet means for the type he is now */
    const here0 = nums ? `${cap(w.nowW)}${bn}: ${nums}, so ${pA0}.` : `Now ${w.nowW}${bn}, so ${pA0}.`; /* L4 (s19, E13/E14/E26): first why the pick wins against this player here */
    /* L4 (s25, E14): Decides names the input that flips the pick (the price never does); the price numbers lead its line */
    const rw0 = famOf(D.pick.key) === 'r' ? raiseWords(D) : '', here = rw0 ? `${here0} ${cap(rw0)}.` : here0; /* L4 (s28, L17): why the raise beats calling, in numbers */
    const card = !w.why ? here : (['read', 'reg', 'fold'].includes(t.id) || (t.id === 'board' && / instead \(/.test(String(t.cf)) && /^the \w+ is \S+$/.test(noDot(t.now)))) ? `${here} If ${w.cfW}: ${(t.id === 'board' ? w.why.replace(/^[^:]*:\s*/, '') : w.why).replace(/^./, (c) => c.toLowerCase())}` : `${here} ${w.why}`; /* read/table/fold whys describe the change; the others describe this spot */
    void sw; /* the swing's BB lives in the ledger (one BB number per line) */
    const cvf = callVsFold(D, t);
    const rw = raiseWords(D), rwS = rw ? ` ${cap(rw)}.` : '';
    const lw0 = laterWords(D), mwOn = D.facing && D.players >= 3 && D.win != null && D.need != null && famOf(D.pick.key) !== 'r';
    const mw = mwOn && !lw0 && (D.win >= D.need) === (famOf(D.pick.key) === 'c') ? ` ${D.players}-way, call only when you win more often than the price asks.`
      : mwOn && lw0 && famOf(D.pick.key) === 'c' ? ` ${D.players}-way, call ${pc(D.win) === pc(D.need) ? 'at even odds' : 'below the price'} only because the later bets pay you.` : ''; /* L4 (s34, E04): the price rule only where the price decides */ /* L4 (s29, H04): the multiway price rule, from this spot's numbers */
    return { kind: 'decides', head: 'Decides it', id: t.id, noun: cap(inputNoun(D, t.id)), card: cvf ? `${cvf} ${rw ? cap(rw) + '.' : w.why || ''}`.trim() + mw : card + mw, text: `${cap(inputNoun(D, t.id))}. ${w.why ? w.why + ' ' : `Now ${w.nowW}. `}${w.then}` };
  }
  const f = famOf(D.pick.key);
  const why = D.facing && f === 'f' && D.win != null && D.need != null && D.win < D.need ? 'your hand wins too rarely for the price'
    : D.facing && f === 'c' && D.win != null && D.need != null && D.win >= D.need && D.rival && famOf(D.rival.key) === 'r' ? `you win more often than the price asks${raiseWords(D, false) ? `; ${raiseWords(D, false)}` : `, and no change we tried makes ${GER[actOf(D.rival.key, D.facing)] || 'raising'} beat calling`}` /* L4 (E8): a call names its look-alike */
    : D.facing && f !== 'f' && D.win != null && D.need != null && D.win >= D.need ? `${D.players >= 3 ? `${D.players}-way, ${classNoun(D.hand.strength)} still wins` : 'you win'} more often than the price asks${weakerFolds(D)}`
      : !D.facing && F.vsCall && f === 'c' ? (bluffWords(D) || `a bet gets called by hands that beat you ${pcB(F.vsCall)}% of the time`) /* L4 (F note b): name what separates it from a look-alike */
        : !D.facing && F.vsCall && f === 'r' ? `you beat ${pc(F.vsCall.worse)}% of the hands that call your bet`
          : `every change we tried kept ${P} on top`;
  const lean = t && t.now ? ` It leans most on ${inputNoun(D, t.id)} (${prettyCards(noDot(t.now))}).` : '';
  const ev = nearWords(D), tail = ev ? ` ${ev}` : ''; /* L4 (lead s22): the wide search's nearest card, not the hand ladder's 'even as a bluff' */
  return { kind: 'none', head: 'Why', card: `No single change we tried flips it: ${why}.${tail}`, text: `Nothing nearby changes this: ${why}.`, lean }; /* L4 (s39): the nearest change waits in More, never under 'nothing nearby' */
}
function factsLine(D) {
  const H = handPhrase(D.hand, D), st = STREET_W[D.street] || D.street;
  const ctx = D.facing ? `vs ${betDesc(D)}` : `with no bet to you on the ${st}`;
  const mw = D.players >= 3 ? `, ${D.players} players` : '';
  const nums = numbersWords(D), dc = decidesOf(D);
  const tw = dc.kind === 'decides' && D.facts.tipped && D.facts.tipped.pickCF ? rowWords(D, D.facts.tipped) : null; /* L4 (s40): flips if <tipped>, never 'turns on'; the also-flips note stays on the card and in More (one BB number per line) */
  const dw = dc.kind === 'decides' ? (tw && tw.cfW ? ` It flips if ${tw.cfW.replace(/^the stacks were [\d.]+ BB, (.*) deep$/, 'the stacks were $1 deep')}: then ${GER[actOf(D.facts.tipped.pickCF, D.facing)] || actOf(D.facts.tipped.pickCF, D.facing)} wins.${tw.why ? ' ' + tw.why : ''}` : ` ${dc.text}`) : ` ${dc.kind === 'close' ? `Close: ${dc.text.replace(/^./, (c) => c.toLowerCase())}` : dc.text}`;
  return `${H} ${ctx}${mw}: ${nums ? nums + ': ' : ''}${actPhrase(D, D.pick)}.${dw}`;
}
// the next-time / rule line with facts: close spots carry no DO rule and no BUT IF (4)
// L4 (lead E5 / F silent misses): a close spot still says what would tip it, from its own stored flip (the first real one in the
// SPEC's input order), in plain words and with no rule form (SPEC 4: no DO, no BUT IF on a close spot)
export function closeTip(D) {
  const F = D.facts; if (!F || !F.close) return '';
  const order = ['players', 'board', 'stack', 'size', 'read', 'fold', 'hand', 'reg'];
  const x = order.map(id => F.inputs.find(r => r.id === id && r.real)).find(Boolean); if (!x) return 'Nothing nearby tips it either way.';
  const w = rowWords(D, x), toA = actOf(x.pickCF, D.facing), cfW = w.cfW.replace(/^the stacks were ([\d.]+) BB, .* deep$/, 'the stacks were $1 BB deep'); /* one BB number per line */
  const why = x.id === 'hand' || (x.id === 'board' && !/:/.test(w.why || '')) ? '' : w.why; /* the hand example names what it makes; no repeat */ /* a board fact with no reason in it restates the board */
  return `It tips to ${toA} if ${cfW}${why ? ` (${why.replace(/\.$/, '').replace(/^./, (c) => c.toLowerCase())})` : ''}.`;
}
function factsNext(D) {
  if (D.facts.close) return `Close: ${closePair(D)} are about even here.`; /* the Close row above already says what tips it */
  return postNext(D);
}
// the read in words with facts (B-270): an unsure read shows its split and whether the answer holds or flips on it
export function readFactsWords(D) {
  const r = D.read; if (!r || !D.facts) return '';
  const row = D.readRow, n10 = (p) => Math.max(1, Math.min(9, Math.round((p || 0) * 10)));
  const type = (a) => String(NAMES[a] || 'a player').replace(/^an? /, '');
  const sure = r.p >= 0.6;
  const who = sure ? `${r.pos} is ${NAMES[r.arch]}, about ${n10(r.p)} in 10` : `Not sure about ${r.pos}: ${type(r.arch)} ${n10(r.p)} in 10${r.arch2 ? `, ${type(r.arch2)} ${n10(r.p2)} in 10` : ''}`;
  if (!row) return sure && D.readDecides ? who : '';
  const fam = famOf(D.pick.key);
  const cfw = String(row.cf || 'a different type'), cfType = cfw.startsWith(r.pos + ' ') ? cfw.slice(r.pos.length + 1).replace(/^(is|as|read as)\s+/, '') : cfw;
  const tail = row.flips && row.pickCF && famOf(row.pickCF) !== fam ? `the answer flips to ${actOf(row.pickCF, D.facing)} if ${cfw.startsWith(r.pos + ' ') ? `${r.pos} is ${cfType}` : cfType}` : 'the answer holds either way';
  return `${who}; ${tail}`;
}
// L4 (s31, lead 7): the top movers in one line, from the stored re-asks' swings ("pushes toward fold by 9.9 BB"); the inputs whose
// re-ask moved nothing are named once ("none of these move it") instead of each repeating the same margin
export function weightsLine(D) {
  const W = weightsOf(D); if (!W) return '';
  const P = GER[actOf(D.pick.key, D.facing)] || actOf(D.pick.key, D.facing);
  const parts = W.top.map(x => `if ${x.cfW}, it ${x.w > 0 ? 'shrinks' : 'grows'} by ${b1(Math.abs(x.w))} BB${x.flips ? `, and ${GER[actOf(x.pickCF, D.facing)] || 'the other play'} leads instead` : x.after < 0.3 ? ', to about even' : ''}`);
  const none = W.flat.length >= 2 ? `None of these move it: ${W.flat.join(', ')}.` : '';
  return `${parts.length ? `${cap(P)} leads the next best play by ${b1(W.lead)} BB. ${cap(parts.join('; '))}.` : ''}${parts.length && none ? ' ' : ''}${none}`;
}
// L4 (s38, lead A): an input's weight is how much the pick's lead over the next best play changes when that input moves to its
// nearest real neighbour (the stored re-ask, mean over seeds): swingBB = lead now - lead there, so > 0 shrinks the lead. Weights
// bigger than the pot are never shown; the top three by size are
export function weightsOf(D) {
  const F = D.facts; if (!F || !Array.isArray(F.inputs)) return null;
  const lead = F.edgeBB != null ? F.edgeBB : D.edgeBB; if (lead == null) return null;
  const rv = D.rival ? famOf(D.rival.key) : null;
  const rows = F.inputs.filter(r => r.id !== 'street' && r.cf && r.swingBB != null && !(r.flips && r.real === false) && !(!r.flips && rv && r.cfRival && famOf(r.cfRival) !== rv)); /* L4 (s41, E09): a lead measured against a different next-best play can't be checked; skipped */
  const fits = rows.filter(r => !(D.potBB && Math.abs(r.swingBB) > D.potBB));
  const wOf = (r) => (r.cfMargin != null ? lead - r.cfMargin : r.swingBB); /* the lead now minus the lead there, on the same scale as the lead shown */
  const top = fits.filter(r => Math.abs(wOf(r)) >= 0.3 && !(D.potBB && Math.abs(wOf(r)) > D.potBB)).map(r => ({ id: r.id, w: r.flips ? Math.max(wOf(r), lead) : Math.min(wOf(r), lead), after: r.flips ? r.cfMargin : Math.max(0, r.cfMargin != null ? r.cfMargin : lead - r.swingBB), cfW: rowWords(D, r).cfW, flips: !!r.flips, pickCF: r.pickCF })).sort((a, b) => Math.abs(b.w) - Math.abs(a.w)).slice(0, 3); /* a flip shrinks it past zero; a non-flip at most to zero */ /* L4 (s40): sorted by the weight shown, largest first */
  const flat = rows.filter(r => Math.abs(r.swingBB) < 0.05).map(r => inputNoun(D, r.id));
  return { lead, top, flat };
}
// the ledger behind More (5): every input checked, its arrow and BB swing, the decider marked
export function ledgerHTML(r) {
  const D = r && r.decider; if (!D || !D.facts || !D.facts.inputs.length) return '';
  const F = D.facts, pickA = actOf(D.pick.key, D.facing), otherA = D.rival ? actOf(D.rival.key, D.facing) : 'the other play';
  const dec = F.real && F.tipped ? F.tipped.id : null;
  // one plain line per input (lead's review): its name, the arrow and BB, then now -> the change -> the play. A real flip on a spot
  // that is not close reads "unless ... (then call)" (the engine's flip, hooked as a BUT IF); on a close spot a flip is only reported
  const li = (x) => {
    // L4 (E4): the hook shows the direction only; the line says what the change does in plain words ("still fold, by about 3 BB" /
    // "calling then wins by about 6 BB"), from the stored edge minus the swing. swingBB stays in the data
    const flipRow = !!(x.pickCF && famOf(x.pickCF) !== famOf(D.pick.key) && x.flips);
    const arrow = !x.cf || (flipRow && x.real === false) ? '· a fact' : flipRow && x.real !== false ? `→ ${escH(actOf(x.pickCF, D.facing))}` : '· holds'; /* L4 (lead E2): no direction arrow on a row that does not flip (an arrow toward check beside "still bet" read as a contradiction) */
    const flip = !!(x.pickCF && famOf(x.pickCF) !== famOf(D.pick.key) && x.flips), real = flip && x.real !== false;
    const w = rowWords(D, x), toA = escH(actOf(x.pickCF || D.pick.key, D.facing));
    // L4 (lead E3): the pick's margin inside the changed spot (engine cfMargin, mean over seeds); no number when it is bigger than the pot
    const left00 = x.cfMargin != null ? x.cfMargin : null, left0 = left00, left1 = left0 != null && D.potBB && Math.abs(left0) > D.potBB ? null : left0;
    // L4 (s24, E08): a different player type changes what both plays are worth; a gap bigger than this spot's pot minus the pick's value
    // (the most a bet could add here) would read as impossible, so it is not printed and the line says why
    const wide = false; /* L4 (s41, E08/E23): the gap is printed whenever it fits the pot (the weights line shows it too); no 'no BB gap is shown' beside a stated gap */
    const left = wide ? null : left1;
    const by = (v) => (v != null && v >= 0.3 ? `, by about ${b1(v)} BB` : '');
    const whyF = real && w.why ? ` ${escH(w.why)}` : '';
    const line = !x.cf ? `${escH(cap(w.nowW))}: a fact, not re-solved.`
      : real && !F.close ? `<span data-but-if data-input="${escH(x.id)}">${escH(cap(w.nowW))}: ${escH(pickA)}, unless ${escH(w.cfW)} (then <b>${toA}</b>).</span>${whyF}${left != null && -left >= 0.3 ? ` ${escH(cap(GER[actOf(x.pickCF, D.facing)] || toA))} then wins${by(-left)} over ${escH(GER[pickA] || pickA)}.` : ''}${stackNote(D, x)}`
        : flip && !real ? `${escH(cap(w.nowW))}.` /* L4 (lead s21-1): a flip the filters reject names only the fact, no change and no verdict (the gauge's ledger keeps one row per input) */
        : flip ? `${escH(cap(w.nowW))}; if ${escH(w.cfW)}: <b>${toA}</b> (the answer flips${by(left != null ? -left : null)}).${whyF}`
          : left != null && left < 0.3 ? `${escH(cap(w.nowW))}; if ${escH(w.cfW)}: about even.`
            : `${escH(cap(w.nowW))}; if ${escH(w.cfW)}: still ${escH(pickA)}${left != null && left >= 0.3 && x.id !== 'size' && !(x.swingBB != null && Math.abs(x.swingBB) < 0.05) ? `, by about ${b1(left)} BB over ${escH((x.cfRival ? GER[actOf(x.cfRival, D.facing)] : null) || GER[otherA] || otherA)}` : ''}.${stackNote(D, x)}`;
    const dg = x.id === 'hand' ? dangerOf(D) : ''; /* L4 (s19, H15): the hand row says the board danger that drives his share */
    const k = `${x.id === dec ? '★ ' : ''}${escH(cap(inputNoun(D, x.id)))}`;
    return `<div class="sc-row lg-row${x.id === dec ? ' lg-dec' : ''}" data-input="${escH(x.id)}" data-dir="${escH(x.dir || 'none')}"${x.id === dec ? ' data-decider' : ''}><span class="sc-k">${k}</span><span class="sc-v"><strong class="lg-dir" data-ledger-row data-input="${escH(x.id)}">${arrow}</strong> <span class="dim">${line}${dg ? ` ${escH(cap(dg))}.` : ''}</span></span></div>`;
  };
  const rw = readFactsWords(D), wl = weightsLine(D);
  const dcf = decidesOf(D), full = dcf.kind === 'decides' ? `${dcf.noun}. ${decidesShort(D, dcf)} ${dcf.card}` : dcf.kind === 'none' ? dcf.card : dcf.text;
  return `<div class="sc-why sc-ledger" data-ledger><p class="small" data-decides-full><b>Why, in full:</b> ${escH(full)}</p>${wl ? `<p class="small" data-weights>${escH(wl)}</p>` : ''}<p class="small"><b>What we changed, one thing at a time</b>${dec ? ' (★ the change that flips the answer)' : ''}</p>${rw ? `<p class="small kw-read" data-ledger-read>${escH(rw)}.</p>` : ''}${sizeWhy(D) ? `<p class="small" data-size-why>${escH(sizeWhy(D))}.</p>` : ''}${F.inputs.map(li).join('')}</div>`;
}

// ---- the next-time line (B-244)
function postNext(D) {
  const st = STREET_W[D.street] || D.street, r = D.read;
  const rn = r && (r.noun || (D.readShown ? `${r.pos} (${r.words})` : null));
  const who = (D.readDecides || D.readShown) && rn ? (D.facing ? ` from ${rn}` : ` against ${rn}`) : '';
  const sit = D.facing ? `facing a ${betWords(D.faceFrac, st)}${who}` : `with no bet to you on the ${st}${who}`;
  const mw = D.players >= 3 ? `, ${D.players} players` : ', heads-up'; // the player count is part of the rule (multiway plays tighter)
  const f = D.flip;
  // no pair: name the high card ("no pair, ace high"), so "bet ace high heads-up" is never read as "bet any nothing"
  // (also when the board is paired: "no pair of your own, ace high," never reads as "raise any no-pair hand")
  const hi = D.hand.strength === 'nothing' ? (/^(\w+ high)/i.exec(String(D.hand.name || '')) || [])[1] : null;
  const noun = hi ? `no pair${D.hand.plays ? ' of your own' : ''}, ${hi.toLowerCase()},` : classNoun(D.hand.strength);
  if (D.decidedBy === 'bluff' && r && (r.arch === 'fish' || r.arch === 'bigfish')) // B-238: a bluff into a station carries its condition
    return `Next time: ${noun} ${sit}${mw} → ${shortAct(D, D.pick)} only if you have seen him fold, else check.`;
  return `Next time: ${noun} ${sit}${mw} → ${shortAct(D, D.pick)}${f ? `, unless ${f.when} (then ${f.to})` : ''}.`;
}

// ---- preflop (B-245): hand group + seat + table
const SIT_W = { 'first in': '', 'vs open': ' against a raise', 'vs limpers': ' behind limpers', 'vs 3-bet': ' against a re-raise', 'vs 4-bet+': ' against a 4-bet' };
function preLine(D) {
  const name = cap(D.hand.name), grp = D.hand.group, sit = SIT_W[D.sit] ?? '';
  const tbl = D.answer === 'table' ? ` at a loose ${D.players}-handed table` : ' in Balanced play';
  const mixed = D.freq != null && D.freq < 0.85 ? ` (mostly; it is close, so the other play is about as good)` : '';
  // B-035: the price, and when it points the other way, why the pick still stands (never "you win 36%, you need 23%" over a bare fold)
  let price = '';
  if (D.win != null && D.need != null && D.sit !== 'first in') {
    const tail = preTail(D);
    price = ` You win about ${pc(D.win)}% against the raiser's hands, you need ${pc(D.need)}%${tail ? ': ' + tail : ''}.`;
  }
  return `${name} is ${grp}: from ${D.seat}${sit}${tbl}, ${D.pick.act || 'fold'}${mixed}.${price}`;
}
// B-035: when the price points the other way, why the pick still stands
function preTail(D) {
  if (D.win == null || D.need == null || D.sit === 'first in') return '';
  const a = D.pick.act, over = D.win >= D.need;
  return a === 'fold' && over ? 'more than the price, but this hand wins less than that after the flop (it is often beaten by a better hand of the same kind, and players behind can still raise), so fold'
    : (a === 'call' || a === 're-raise') && !over ? `less than the price, but you see the flop and win bigger pots when you hit, so ${a}` : '';
}
function preNext(D) {
  const f = D.flip, sit = SIT_W[D.sit] ?? '';
  const px = D.need != null && D.sit !== 'first in' ? ` (you need ${pc(D.need)}%)` : ''; // the price narrows the rule: a bigger raise asks for more
  return `Next time: ${D.hand.group} from ${D.seat}${sit}${px} → ${D.pick.act || 'fold'}${f ? `, unless ${f.when} (then ${f.to})` : ''}.`;
}

// ---- the verdict on his own choice (B-207 names the move, B-208 right answers carry their edge, B-203 "on average")
export function verdictLine(D, tier) {
  if (!D || !D.chosen) return '';
  if (D.kind === 'pre') {
    const same = D.chosen.t === D.pick.t;
    if (same) return `Right: ${D.pick.act} is the play with ${D.hand.name} here.`;
    if (tier === 'fine' || tier === 'best') return `Fine: the main play is ${D.pick.act}, but ${D.chosen.act} is close enough with ${D.hand.name} here.`;
    return `The play here is ${D.pick.act}, not ${D.chosen.act}, with ${D.hand.name}.`;
  }
  const P = D.pick, C = D.chosen, same = C.key === P.key;
  const t = tier || (same ? 'best' : D.lossBB != null && D.lossBB < 1 ? 'fine' : 'mistake');
  if (t === 'best') {
    if (!same) return `Right: ${gerund(D, C)} is worth the same as ${gerund(D, P)} here, ${ON_AVG}.`;
    return D.edgeBB != null && D.rival && D.edgeBB >= 0.05 ? `Right: ${gerund(D, P)} was worth about ${b1(D.edgeBB)} BB more than ${gerund(D, D.rival)}, ${ON_AVG}.` : `Right: ${gerund(D, P)} was the play.`;
  }
  const sizeOnly = famOf(P.key) === 'r' && famOf(C.key) === 'r';
  const loss = D.lossBB != null ? b1(D.lossBB) : null;
  if (D.lossBB != null && D.lossBB < -0.05) return `Fine: ${gerund(D, C)} is worth about ${b1(-D.lossBB)} BB more than ${gerund(D, P)} on our read; ${gerund(D, P)} is the safer pick if we read them wrong.`;
  if (D.lossBB != null && D.lossBB < 0.05) return `Fine: ${gerund(D, C)} is worth about the same as ${gerund(D, P)} here, ${ON_AVG}.`;
  if (t === 'fine') return `Fine: ${gerund(D, C)} was within about ${loss} BB of ${gerund(D, P)}, ${ON_AVG}.`;
  if (sizeOnly) return `${cap(gerund(D, P))} was worth about ${loss} BB more than your size (${gerund(D, C)}), ${ON_AVG}.`;
  return loss != null ? `${cap(gerund(D, P))} was worth about ${loss} BB more than ${gerund(D, C)}, ${ON_AVG}.` : `The play here was ${actPhrase(D, P)}, not ${C.act}.`;
}

// ---- B-237: which answer to follow, in one line
export const FOLLOW = "Which answer to follow: 'vs this table' at your ClubWPT games (it is a model of loose players, not your exact table); Balanced against unknown or tough players.";
export const followLine = () => FOLLOW;

// ---- the whole thing
export function reasonFor(spotData, opts = {}) {
  const sd = { ...spotData };
  if (opts.chosen != null) sd.chosen = opts.chosen;
  const D = decide(sd);
  D.potBB = +(sd.pot ?? sd.potBB ?? 0);
  if (D.kind === 'pre') {
    const line = preLine(D), next = preNext(D);
    return { decider: D, line, next, verdict: opts.chosen != null || D.chosen ? verdictLine(D, opts.tier) : '', follow: FOLLOW, prov: provWords(D.provenance), rules: D.rules.slice(), code: `pre-${D.pick.act}`, text: line };
  }
  const line1 = postLine(D), edge = D.facts && D.facts.close ? '' : edgeSentence(D); // a close spot says its BB once, in the close words
  const line = edge ? `${line1} ${edge}` : line1;
  const next = D.facts ? factsNext(D) : postNext(D);
  const gaps = {}; for (const o of (spotData.options || spotData.opts || [])) gaps[o.key || o.k] = +(D.pick.bb - (+o.bb || 0)).toFixed(2);
  return { decider: D, line, text: line, next, verdict: D.chosen ? verdictLine(D, opts.tier) : '', follow: FOLLOW, prov: provWords(D.provenance), rules: D.rules.slice(),
    code: `${D.pick.act}-${D.decidedBy}`, vs: D.rival ? D.rival.key : null, gaps };
}

// ---- B-204: the line under the two answers. "Both answers agree" only when the action AND the size agree; a difference is stated,
// not blamed on the pool by default. tbl / bal: mixes [{t, label, freq, to?}] (one-hot table picks are fine).
const verbOf = (t, facing) => (t === 'f' ? 'folds' : t === 'c' ? (facing ? 'calls' : 'checks') : facing ? 'raises' : 'bets');
const topOf = (mix) => (mix || []).filter(m => m.freq > 0).reduce((a, m) => (!a || m.freq > a.freq ? m : a), null);
const sizeKey = (m) => { if (!m || m.t !== 'r') return null; if (m.to != null) return +(+m.to).toFixed(1); const x = /([\d.]+)/.exec(m.label || ''); return x ? +x[1] : String(m.label || '').toLowerCase(); };
export function diffLine(tbl, bal, { facing = null } = {}) {
  const T = topOf(tbl), B = topOf(bal);
  if (!T || !B) return { same: true, text: 'No second answer here, so there is nothing to compare.' };
  const fc = facing != null ? facing : (tbl || []).concat(bal || []).some(m => m.t === 'f');
  const bShare = (bal || []).filter(m => m.t === B.t).reduce((a, m) => a + m.freq, 0);
  if (T.t !== B.t) return { same: false, dir: 'action', text: `The two answers differ: the table answer ${verbOf(T.t, fc)} (${T.label}), Balanced mostly ${verbOf(B.t, fc).replace(/s$/, '')}s (${B.label}). The table answer is built for loose players; Balanced is built for anyone.` };
  const ts = sizeKey(T), bs = sizeKey(B);
  if (T.t === 'r' && ts != null && bs != null && ts !== bs) {
    const bigger = typeof ts === 'number' && typeof bs === 'number' ? (ts > bs ? 'bigger' : 'smaller') : 'a different size';
    return { same: false, dir: 'size', text: `The answers agree on the action but not the size: both ${verbOf('r', fc).replace(/s$/, '')}, and the table answer goes ${bigger} (${T.label}) than Balanced (${B.label}).` };
  }
  if (bShare < 0.85) {
    const other = (bal || []).filter(m => m.t !== B.t && m.freq >= 0.05).sort((a, b) => b.freq - a.freq)[0];
    return { same: false, dir: 'mix', text: `The answers agree on the main play (both mostly ${verbOf(T.t, fc).replace(/s$/, '')}); Balanced also mixes in ${other ? `${other.label} ${pc(other.freq)}% of the time` : 'other plays'}.` };
  }
  return { same: true, dir: 'same', text: 'Both answers agree here.' };
}

// ---- B-205: a withheld table answer says what to do instead, and never shows a bet when he faces a bet
export const PRICE_MARGIN = 0.10;
export function withheldNote({ toCall = 0, price = null, nPlayers = 2, why = '' } = {}) {
  const w = why ? ` (the model's answer, ${why}, is not trusted yet)` : '';
  if (toCall > 0) {
    if (price && Number.isFinite(price.eq) && Number.isFinite(price.need)) {
      const e = price.eq, n = price.need;
      const act = e < n - PRICE_MARGIN ? 'fold' : e > n + PRICE_MARGIN ? 'call' : 'close';
      return { act, text: `No table answer here${w}. By the price: you win about ${pc(e)}%, you need ${pc(n)}%: ${act === 'close' ? 'that is close to the price, so calling and folding are both fine' : act}.` };
    }
    return { act: 'price', text: `No table answer here${w}. Use the price: call only if you win more often than the price asks.` };
  }
  return { act: 'check', text: `No table answer here${w}. With no bet to you${nPlayers >= 3 ? ' and several players in' : ''}, check unless you hold a strong hand.` };
}

// ---- B-257: "You lost 100 BB" says which choices cost it. steps = his own (unassisted) choices this hand:
//   [{street, act, state, tier, lossBB, side}]  state: 'graded' | 'pending' (the answer is still being worked out) | 'none' (no trusted answer);
//   without a state a step is graded when it has a tier. side = trust-gate.js sideJudge (a withheld answer judged on the price or a bound).
// One rule for every place that shows it: "the cards" is said ONLY when every choice was graded and none was a mistake.
const pcE = (x) => (x > 0 && x < 0.01 ? 'under 1' : String(pc(x))) + '%';
export const sideLabel = (j) => (j.verdict === 'miss' ? (j.kind === 'price' ? `By the price: ${j.say}` : `${cap(j.say)} was better`) : j.verdict === 'close' ? 'By the price: close' : j.kind === 'price' ? 'By the price: fine' : 'Looks fine');
export function sideLine(j) {
  if (j.kind === 'price') { const n = `you win ${pcE(j.eq)}, you need ${pcE(j.need)}`; return j.verdict === 'miss' ? `${cap(j.say)} there: ${n}.` : j.verdict === 'close' ? `Close: ${n}.` : j.say === 'call' && j.alt === 'raise' ? `Calling beat folding: ${n}. We can't say if a raise was better.` : `Right by the price: ${n}.`; }
  return j.verdict === 'miss' ? `Call there: folding gave up about ${b1(j.bb)} BB ${ON_AVG}.` : `${j.alt === 'raise' ? 'Raising' : 'Betting'} would add little here, even on our most generous numbers.`;
}
export function handRecap(steps, netBB) {
  const all = (steps || []).filter(Boolean), lost = netBB < 0;
  const stateOf = (s) => s.state || (s.tier ? 'graded' : 'none'), name = (s) => `${s.street} ${s.act}`;
  const list = (ys) => { const xs = [...new Set(ys)]; return (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`); };
  const bad = all.filter(s => stateOf(s) === 'graded' && s.tier === 'mistake');
  const miss = bad.filter(s => s.lossBB > 0.05), unpriced = bad.filter(s => !(s.lossBB > 0.05));
  const open = all.filter(s => stateOf(s) !== 'graded'), pend = open.filter(s => stateOf(s) === 'pending');
  const side = open.filter(s => stateOf(s) === 'none' && s.side), sMiss = side.filter(s => s.side.verdict === 'miss'), sOk = side.filter(s => s.side.verdict !== 'miss');
  const none = open.filter(s => stateOf(s) === 'none' && !s.side);
  const pick = (xs) => [...xs].reverse().find(s => s.act !== 'check') || xs.at(-1); // the latest choice that put money in or gave up, else the latest
  const sideLong = (s) => `${cap(name(s))}: ${sideLine(s.side)}`;
  const tail = [ // what is not known, in plain words
    ...sMiss.map(sideLong), pend.length ? `Still checking your ${list(pend.map(name))}.` : '', none.length ? `We can't judge your ${list(none.map(name))}: no answer we trust there.` : '',
    ...sOk.map(sideLong), side.length ? 'A judgement like that does not count in your record.' : ''].filter(Boolean).join(' ');
  if (bad.length) {
    const first = miss[0] || unpriced[0], tot = miss.reduce((a, s) => a + s.lossBB, 0), more = bad.length + sMiss.length - 1;
    const plain = unpriced.length ? `${miss.length ? 'Also a mistake, with no BB price' : `Mistake${unpriced.length > 1 ? 's' : ''} with no BB price`}: ${list(unpriced.map(name))}.` : '';
    return {
      miss: true,
      short: miss.length ? `Mistake: ${name(first)} −${b1(first.lossBB)} BB avg${more ? ` +${more}` : ''}` : `Mistake: ${name(first)}${more ? ` +${more}` : ', no BB price'}`,
      long: [miss.length ? `The choices that cost you: ${miss.map(s => `${name(s)} (about ${b1(s.lossBB)} BB ${ON_AVG})`).join(', ')}.${miss.length > 1 ? ` The first mistake was the ${name(first)}.` : ''} Together about ${b1(tot)} BB ${ON_AVG}${open.length || unpriced.length || !lost ? '.' : '; the rest was the cards.'}` : '', plain, tail].filter(Boolean).join(' '),
    };
  }
  if (sMiss.length) {
    const s = pick(sMiss), j = s.side, more = sMiss.length > 1 ? ` +${sMiss.length - 1}` : '';
    return { miss: true, short: j.kind === 'price' ? `${cap(j.say)} ${s.street}: you win ${pcE(j.eq)}, need ${pcE(j.need)}${more}` : `${cap(s.street)} ${s.act}: calling was better${more}`, long: tail };
  }
  // GD-19/GD-21 (2026-12-25): a hand he won is judged like one he lost: every choice graded and none a mistake = right. `right` (the loud
  // line and the sound) needs a choice after the flop: folding junk before it is not worth a cheer
  const right = all.some(s => s.street !== 'preflop');
  if (!lost && all.length && !open.length) return { short: 'Played it right', long: 'Every choice you made this hand was graded, and none was a mistake.', right };
  if (pend.length) return { short: `Still checking your ${name(pick(pend))}`, long: tail }; // on a won hand too: the pot must not speak first
  if (!lost || !all.length) return { short: '', long: '' };
  if (none.length) return { short: `Can't judge your ${name(pick(none))}`, long: tail };
  if (sOk.length) return { short: `${cap(name(pick(sOk)))}: ${pick(sOk).side.kind === 'price' ? (pick(sOk).side.verdict === 'close' ? 'close to the price' : 'fine by the price') : 'looks fine'}`, long: tail };
  return { short: 'Played it right. The cards lost it', long: 'Every choice you made this hand was graded, and none was a mistake: the loss was the cards, not your play.', right };
}
// ---- B-161: the orbit's worst priced decision. records: [{h, d, i}] -> the one with the biggest BB loss on the one scale
export function worstStep(items, lossOf) {
  let best = null;
  for (const it of items || []) { const l = lossOf(it.d); if (l != null && l > 0.05 && (!best || l > best.loss)) best = { ...it, loss: l }; }
  return best;
}
// one line for a stored record (replay, orbit review): the reason and next-time from what the record kept (rec.rs, see app.js brRecord)
export function recordReason(rec, hero) {
  if (!rec) return null;
  if (!rec.br || !rec.br.opts) return rec.rs && rec.rs.line ? rec.rs : null; // READING: rebuild when the options were kept, so replays get the full card
  const sd = { street: rec.street, hero, board: rec.board, pot: rec.pot, toCall: rec.toCallBB || 0, nPlayers: (rec.vs ? rec.vs.length : 1) + 1,
    options: rec.br.opts.map(o => ({ key: o.k, label: o.l, bb: o.bb })), pick: rec.br.pick, chosen: rec.br.chosen, eq: rec.weq };
  const r = reasonFor(sd, { tier: rec.br.tier === 'good' ? 'fine' : rec.br.tier });
  return { line: r.line, next: r.next, verdict: r.verdict, rules: r.rules, decider: r.decider, prov: r.prov };
}
export { NAMES, PASSIVE };

// ---- the Why sheet's top (B-234): verdict and BB -> reason line -> next-time line (tap: the rule's boundary) -> which answer to follow.
// r = reasonFor(...); g = { label, cls } grade chip for his choice (null before he acts); state = the record state line (B-140).
// Everything below it (rows, bands, facts) goes under moreHTML(), collapsed at stage <= 2.
const escH = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// READING.md Wave 1: the spot card. Same slots in the same place every time (R1): verdict bar -> you vs best -> why rows (+ the
// win/need meter) -> the IF / DO / UNLESS rule -> the grade state and "which answer to follow", folded. Built from the Decider when
// r.decider is there; a stored record (recordReason, no decider) falls back to its sentences in the same slots.
// Hooks kept for the gauges: [data-why-head] [data-verdict] [data-reason] (its text names the pick's action) [data-prov]
// [data-rule-tap] [data-next] [data-why-state] [data-follow].
const BIG_MISTAKE_BB = 3; // display only (R4): the record's tiers don't change
const TIER = {
  right: { icon: '✓', word: 'Right' }, fine: { icon: '≈', word: 'Fine' }, close: { icon: '≈', word: 'Close enough' },
  mistake: { icon: '✗', word: 'Mistake' }, big: { icon: '✗✗', word: 'Big mistake' },
  none: { icon: '–', word: 'Not graded' }, pick: { icon: '➜', word: "Coach's pick" },
};
export function tierOf(g, D) {
  if (!g) return 'pick';
  const c = g.cls;
  if (c === 'g') return /^fine/i.test(String(g.label || '')) ? 'fine' : 'right'; // grade.js: Best and Fine are both green chips
  if (c === 'y') return 'close';
  if (c === 'r') return D && D.lossBB != null && D.lossBB >= BIG_MISTAKE_BB ? 'big' : 'mistake';
  return 'none';
}
const sgn = (x) => `${x >= 0 ? '+' : '−'}${b1(x)}`;
const actOfRow = (D, o) => (!o ? '' : D.kind === 'pre' ? (o.act || '') : actPhrase(D, o));
const movedOther = (D) => !!(D && D.chosen && (D.kind === 'pre' ? D.chosen.t !== D.pick.t : D.chosen.key !== D.pick.key));
function costText(D, tier) {
  if (!D) return '';
  if ((tier === 'right' || tier === 'fine') && movedOther(D)) return D.lossBB != null && D.lossBB >= 0.05 ? `within ${b1(D.lossBB)} BB` : 'same value';
  if (tier === 'right' || tier === 'pick') return D.edgeBB != null && D.rival && D.edgeBB >= 0.05 ? `${sgn(D.edgeBB)} BB vs ${gerund(D, D.rival)}` : '';
  if (D.lossBB == null) return '';
  if (D.lossBB < -0.05) return `${sgn(-D.lossBB)} BB on our read`;
  if (D.lossBB < 0.05) return 'same value';
  return `${sgn(-D.lossBB)} BB`;
}
// You vs best as two bars, best = the full bar (js/move-bar.js). loss > 0: his move gave up that much; loss < 0: the other move gives up
// -loss (his move is the better one). quiet: a verdict that shows no cost (too close, depends on the table) puts none on the bars either.
function vsBarsHTML(D, { you, other, loss, tier, attr, otherPick, quiet }) {
  // no priced loss (a preflop row the table never priced): words only, or a Mistake would show two full bars
  const known = loss != null, bad = tier === 'mistake' || tier === 'big', lo = loss || 0;
  const row = (word, cost, o, lead = '') => `<div class="vb-row${o.best ? ' vb-pick' : ''}"><span class="vb-k">${lead}<strong${o.best ? ' class="kw-pick"' : ''}>${escH(cap(word))}</strong> ${moveTags(o)}</span>${known ? moveBar(cost, { ...o, quiet }) : ''}</div>`;
  return `<div class="sc-vs sc-vsbars" data-no-gl ${attr}>${row(you, lo, { mine: true, best: !otherPick, bad })}${row(other, -lo, { best: otherPick }, otherPick ? '' : '<span class="dim">Next best</span> ')}</div>`;
}
// the rule split into its parts (R8). Works on any next/rule string, so stored records get the card too.
export function ruleParts(next) {
  const t = String(next || '').replace(/^(Next time|The rule here):\s*/, '').replace(/\.$/, '');
  const m = /^(.*?) → (.*?)(?:, unless (.*) \(then (.*)\))?$/.exec(t);
  if (!m) return null;
  return { cond: m[1].replace(/,$/, ''), act: m[2], unless: m[3] || '', then: m[4] || '' };
}
function meterHTML(win, need, needWord = 'Need') {
  if (win == null) return '';
  // when the rounded numbers tie, one decimal shows which side wins (a 19.6 vs 20.4 must not read 20 = 20)
  const tie = need != null && pc(win) === pc(need) && Math.abs(win - need) >= 0.0005;
  const fx = (x) => tie ? Math.max(0, Math.min(100, Math.round(x * 1000) / 10)) : Math.max(0, Math.min(100, pc(x)));
  const w = fx(win), n = need != null ? fx(need) : null;
  const lbl = n != null ? `you win about ${w}%, you need ${n}%` : `you win about ${w}%`;
  return `<div class="sc-meter" role="img" aria-label="${lbl}" data-meter data-win="${w}"${n != null ? ` data-need="${n}"` : ''}>`
    // the need label sits on its tick (Mayer spatial contiguity); anchored inward near the edges
    + (n != null ? `<div class="sc-need-t"><span class="${w >= n ? 'ok' : 'short'}${n < 18 ? ' a-l' : n > 82 ? ' a-r' : ''}" style="left:${n}%">${escH(needWord)} <strong>${n}%</strong></span></div>` : '')
    + `<div class="sc-bar"><i style="width:${w}%"></i>${n != null ? `<b style="left:${n}%"></b>` : ''}</div>`
    + `<div class="sc-meter-t"><span>Win <strong>${w === 0 && win > 0 ? '&lt;1' : w}%</strong></span></div></div>`; // v101: a live hand never reads 0%
}
// one line instead of the two-line meter (L4: the first screen stays within ~60px of before): the meter's own numbers and tie rule
function oddsLine(win, need) {
  const tie = pc(win) === pc(need) && Math.abs(win - need) >= 0.0005;
  const fx = (x) => tie ? Math.max(0, Math.min(100, Math.round(x * 1000) / 10)) : Math.max(0, Math.min(100, pc(x)));
  const w = fx(win), n = fx(need);
  return `<span class="sc-odds" data-meter data-win="${w}" data-need="${n}">Win <strong class="${w >= n ? 'kw-ok' : 'kw-short'}">${w === 0 && win > 0 ? '&lt;1' : w}%</strong> · need <strong>${n}%</strong></span>`;
}
const row = (k, v, cls = '') => `<div class="sc-row${cls ? ' ' + cls : ''}"><span class="sc-k">${k}</span><span class="sc-v">${v}</span></div>`;
// READING-GAUGE A: his cards on the card (Chess.com keeps the board beside the verdict). cards = { hand: ['Ks','8h'], board: [...] }
const SUIT = { s: '♠', h: '♥', d: '♦', c: '♣' };
function cardsInline(cards) {
  if (!cards || !cards.hand || !cards.hand.length) return '';
  const one = (c) => { const k = String(c); const su = k[1]; return `<span class="mc${su === 'h' || su === 'd' ? ' mc-red' : ''}">${k[0] === 'T' ? '10' : escH(k[0])}${SUIT[su] || escH(su || '')}</span>`; };
  return `<span class="sc-cards" data-no-gl><span class="mc-grp">${cards.hand.map(one).join('')}</span>${cards.board && cards.board.length ? `<span class="mc-grp"><span class="mc-on dim">on</span>${cards.board.map(one).join('')}</span>` : ''}</span>`; /* v124 (Levi 2026-12-17): the board never splits across lines; it wraps whole, under the hand */
}
// swing 4: a price-decided spot gets its Because in words too (the meter shows the numbers; every reveal keeps the same rows)
function priceBecause(D) {
  if (D.decidedBy !== 'price' || !D.facing || D.win == null || D.need == null) return '';
  const f = famOf(D.pick.key);
  const raised = D.chosen && famOf(D.chosen.key) === 'r';
  // swing 9: this hand's own gap in points, and the later bets when the price alone is close (57: 1 point short, -5.1 BB)
  const gap = Math.abs(pc(D.need) - pc(D.win)), close = gap <= 5 && D.street !== 'river'; // v101: the gap from the numbers on the bar (26 - 5 reads 21, never 22)
  if (f === 'f') {
    // v101 (62): the win is over the price yet the coach folds; say what the bar leaves out
    if (pc(D.win) >= pc(D.need)) return `the price alone says call${gap ? ` (${gap} point${gap === 1 ? '' : 's'} over)` : ''}, but more bets are coming that this hand rarely wins, so the call loses chips`;
    const short = `${gap} point${gap === 1 ? '' : 's'} short of the price`;
    if (raised) return `${short}, and your raise put in even more chips`;
    return close ? `${short} now, and more bets are coming that this hand rarely wins` : `${short}: calling loses chips over time`;
  }
  if (f === 'c') return raised ? 'you win often enough to call, but a raise folds the worse hands and keeps the better ones' : `${gap} point${gap === 1 ? '' : 's'} over the price: the call earns chips over time`;
  return '';
}
function whyRows(D, r, cards = null) {
  const out = [];
  const cc = cardsInline(cards);
  if (D.kind === 'pre') {
    out.push(row('Hand', `${cc}<span class="kw-hand">${escH(cap(D.hand.name))}</span> <span class="dim">(${escH(D.hand.group)})</span>`));
    const tbl = D.answer === 'table' ? `loose ${D.players}-handed table` : 'Balanced play';
    out.push(row('Spot', `${escH(cap(D.seat))}${escH(SIT_W[D.sit] ?? '')} · ${escH(tbl)}`));
    if (D.win != null && D.need != null && D.sit !== 'first in') out.push(row('Odds', meterHTML(D.win, D.need)));
    const tail = preTail(D); if (tail) out.push(row('Because', escH(cap(tail.replace(/, so \w[\w-]*$/, '')))));
    if (D.freq != null && D.freq < 0.85) out.push(row('Close', 'the other play is about as good'));
  } else {
    out.push(row('Hand', `${cc}<span class="kw-hand">${escH(handPhrase(D.hand, D))}</span>`));
    const st = STREET_W[D.street] || D.street;
    const spot = D.facing ? cap(betDesc(D)) : `No bet to you on the ${st}`;
    // the call's size in BB, so a big cost on a "half-pot" bet adds up (a pot grown by callers makes half-pot a lot of chips)
    const toCall = D.facing && D.toCall >= 1 ? ` · ${+(+D.toCall).toFixed(1)} to call` : ''; // the answers list's own number (Call 6.5)
    out.push(row('Spot', `${escH(spot)} · ${D.players >= 3 ? `${D.players} players` : 'heads-up'}${toCall}`));
    if (D.facts) { factsRows(D, out); return out.join(''); }
    const rt = readTail(D).replace(/^ \(|\)$/g, ''); if (rt) out.push(row('Read', `<span class="kw-read">${escH(cap(rt))}</span>`));
    if (D.facing && D.need != null && D.win == null) out.push(row('Price', `you need to win <strong>${pc(D.need)}%</strong>`));
    else if (D.facing && D.need != null) out.push(row('Odds', meterHTML(D.win, D.need)));
    else if (D.win != null) out.push(row('Odds', meterHTML(D.win, null)));
    const cl = clauseOf(D).replace(/^(and|so|but) /, '').replace(/^which is about the price/, 'your win chance is about the price')
      .replace(/^the model has this player folding to a bet more than (.+?) usually does: bet only if you have seen him fold$/, 'he folds more than $1 usually does; bet only if you have seen it') || priceBecause(D); if (cl) out.push(row('Because', escH(cap(cl))));
  }
  // the BB edge lives in the verdict bar only (R10: say it once). Swing 3: the DO line of the rule card already says the
  // play, so the So row stays only when the rule has no DO slot (Best / So / DO said it three times)
  if (!ruleParts(r.next)) out.push(row('So', `<strong class="kw-pick">${escH(D.kind === 'pre' ? cap(D.pick.act || 'fold') : cap(actPhrase(D, D.pick)))}</strong> <em class="prov-tag" data-prov>${escH(r.prov)}</em>`, 'sc-so'));
  return out.join('');
}
// Reasons v2 why rows: Read (only when it matters or is unsure), the numbers (1), and one Decides / Close / Nothing nearby row (2-4).
// The DO and BUT IF live on the rule card under it; close spots have none.
function factsRows(D, out) {
  // the read on the card only when it flips the answer and is not already the Decides row; else it waits behind More (ledger)
  const rr = D.readRow, tid = D.facts.real && D.facts.tipped ? D.facts.tipped.id : null;
  void rr; void tid; // L4 (first screen within ~60px of before): the read waits behind More (ledger) unless it is the Decides row
  const F = D.facts;
  if (D.facing && D.need != null && D.win != null) { const lw = laterWords(D); out.push(row('Odds', oddsLine(D.win, D.need) + (lw ? `<br><span class="sc-later" data-later>${escH(cap(lw.replace(/^but /, '')))}${D.facts.later && Math.abs(D.facts.later.laterBB) >= 0.1 ? ` (about ${b1(Math.abs(D.facts.later.laterBB))} BB ${D.facts.later.laterBB > 0 ? 'more' : 'less'} than the bare price)` : ''}.</span>` : ''))); }
  else if (D.facing && D.need != null) out.push(row('Price', `you need to win <strong>${pc(D.need)}%</strong>`));
  else if (F.vsCall) out.push(row('If you bet', `you beat <strong>${pc(F.vsCall.worse)}%</strong> of callers${betWhy(D) ? `<br><span class="sc-later" data-bet-why>${escH(cap(betWhy(D).replace(/^but /, '').replace(/ times in 10$/, ' in 10').replace(/ of the hands you beat fold to a bet$/, ' worse hands fold')))}.</span>` : ''}`));
  else if (D.win != null) out.push(row('Odds', meterHTML(D.win, null)));
  const dc = decidesOf(D);
  const sh = decidesShort(D, dc); /* L4 (s32, lead 8): one line on the first screen; the full card waits behind More (ledger top) */
  const dv = dc.kind === 'decides' ? `<strong>${escH(dc.noun)}.</strong>${D.flip ? '' : ` ${escH(sh)}`}` : escH(sh); /* the BUT IF under it carries the change */
  if (dc.kind === 'decides' && D.flip && D.facts.real) return; /* L4 (s32): the rule card's BUT IF is the deciding change (hooked as the tipped line there) */
  out.push(row(dc.head, dv, `sc-decides sc-${dc.kind}`).replace('class="sc-row', `data-decides="${dc.kind}"${dc.kind === 'decides' ? ` data-tipped data-input="${escH(dc.id)}"` : ''} class="sc-row`));
}
const ruleCtx = (r) => { const D = r && r.decider; return D && D.street ? { street: D.street, draw: !!(D.hand && D.hand.draws && D.hand.draws.length), win: D.win, need: D.need, pick: D.pick ? famOf(D.pick.key) : null } : null; };
// L4 (lead F8): a learner sees the rule before he answers, so the card teaches up to two neighbours from different inputs he can see
// (board, players, read, hand, bet size): the Decides flip above, and the next real one here (backed by its stored flip)
function secondFlipHTML(D) {
  const F = D && D.facts; if (!F || F.close || !F.real || !F.tipped) return '';
  const order = ['board', 'players', 'read', 'hand', 'size'];
  const x = order.map(id => F.inputs.find(r => r.id === id && r.real && r.id !== F.tipped.id)).find(Boolean); if (!x) return '';
  return `<span class="sc-unless" data-but-if data-input="${escH(x.id)}"><b>OR IF</b><span>${escH(condOf(x))} <span class="dim">→ ${escH(actOf(x.pickCF, D.facing))}</span></span></span>`;
}
function ruleCardHTML(r, acted, prov = '') {
  const P = ruleParts(r.next), head = acted ? 'Next time' : 'The rule';
  const RD = r.decider, tp = RD && RD.facts && RD.facts.real && RD.facts.tipped && RD.flip ? RD.facts.tipped.id : null;
  const fx = tp ? ` data-tipped data-input="${escH(tp)}"${RD.flip.fact ? ' data-but-if' : ''}` : RD && RD.flip && RD.flip.fact ? ` data-but-if data-input="${escH(RD.flip.cue)}"` : ''; /* L4 (s32): the BUT IF is the tipped line */
  const label = `<span class="sc-rule-h">${head}</span>`;
  if (!P) return `<details class="rule-tap sc-rule" data-rule-tap data-rules="${escH(r.rules.join(','))}"><summary class="why-next" data-next>${label}<span class="sc-rule-txt">${escH(r.next.replace(/^(Next time|The rule here):\s*/, ''))}</span></summary>${ruleBodyHTML(r.rules, ruleCtx(r))}</details>`;
  return `<details class="rule-tap sc-rule" data-rule-tap data-rules="${escH(r.rules.join(','))}"><summary class="why-next" data-next>${label}`
    // v101: after he acts the IF only repeated the Hand and Spot rows right above it (all 3 reviewers); the full rule stays one tap away
    + (acted ? '' : `<span class="sc-if"><b>IF</b><span>${escH(P.cond)}</span></span>`)
    + `<span class="sc-do"><b>DO</b><span><strong class="kw-pick">${escH(P.act.toUpperCase())}</strong>${prov ? ` <em class="prov-tag" data-prov>${escH(prov)}</em>` : ''}</span></span>`
    + (P.unless ? `<span class="sc-unless"${fx}><b>${acted ? 'BUT IF' : /^you hold /.test(P.unless) ? 'OR IF' : 'UNLESS'}</b><span>${escH(P.unless)} <span class="dim">→ ${escH(P.then)}</span></span></span>` : '')
    + `</summary>${P.unless ? secondFlipHTML(r.decider) : ''}${ruleBodyHTML(r.rules, ruleCtx(r))}</details>`; /* L4 (s32): the OR IF opens with the rule in full (first screen within 24 px of main) */
}
// the number big, its "vs ..." small under it, so a long comparison never overflows the bar
const costHTML = (cost) => { const m = /^(\S+ BB|within \S+ BB)\s*(.*)$/.exec(cost); return m && m[2] ? `<span class="sc-cost">${escH(m[1])}<small>${escH(m[2])}</small></span>` : `<span class="sc-cost">${escH(cost)}</span>`; };
const NORMAL_STATE = /^Graded and counted/;
// swing 6: the run and today's count ride inside the verdict bar (a row of their own pushed the rule card under Next)
export const streakChip = (n) => `<small class="sc-streak" data-streak="${n}"><span aria-hidden="true">🔥</span> ${n} right in a row</small>`;
// the coach's one sentence at the live table and in hand review: the same voice as the drills (js/say.js), from the numbers this spot has
function sayLive(D, tier) {
  const F = D.facts || { win: D.win, need: D.facing ? D.need : null }, loss = D.lossBB != null ? D.lossBB : 0;
  const t = tier === 'big' || tier === 'mistake' ? 'mistake' : D.chosen.key === D.pick.key ? 'best' : 'good';
  if (t === 'good' && loss < -0.05) return null; // his play paid more on our read: the old note says it
  const s = coachSay({ F, facing: D.facing, street: D.street, pickKey: D.pick.key, chosenKey: D.chosen.key, tier: t, loss, pot: D.potBB || null });
  return { why: s.why, by: s.by, lead: t === 'mistake' ? s.title : '' };
}
export function headHTML(r, { g = null, state = '', acted = !!g, follow = true, whyAttrs = '', cards = null, streak = null } = {}) {
  if (!r) return '';
  const D = r.decider || null;
  const tier = acted ? tierOf(g, D) : 'pick'; /* L4 (s22): the header follows the grade; the grade follows the stored margin (br-view gradeOptions facts) */
  const cost0 = costText(D, tier);
  // slot 1: the verdict bar (R2, R3, R4). Before he acts it names the coach's pick instead.
  const pickWord = D ? (D.kind === 'pre' ? cap(D.pick.act || 'fold') : cap(actPhrase(D, D.pick))) : '';
  // swing 3 (Chess.com's "Great move"): the right play that beats the next best by a big-mistake margin gets its own word
  const great = tier === 'right' && D && !movedOther(D) && D.edgeBB != null && D.edgeBB >= BIG_MISTAKE_BB && D.kind === 'post' && famOf(D.pick.key) !== 'f' && !/assisted/i.test(state); // the coach helped: right, but no Great
  const toss = tier === 'close' && /^Too close to call/.test(String((g && g.label) || '')); // D24: the numbers can't split the two plays
  const dep = tier === 'close' && /^Depends on the table/.test(String((g && g.label) || '')); // D21: a read, not a firm answer
  const T = great ? { icon: '!!', word: `Great ${(pickWord.split(' ')[0] || 'play').toLowerCase()}` } : toss ? { icon: '≈', word: 'Too close to call' } : dep ? { icon: '≈', word: 'Depends on the table' } : TIER[tier];
  const cost = toss || dep ? '' : (tier === 'mistake' || tier === 'big') && cost0 && /at least/.test(String((g && g.label) || '')) ? `at least ${cost0}` : cost0; // D20
  // the grade chip's classes ride on the bar: every gauge and test finds a verdict by .grade.g / .grade.r
  const gradeCls = acted && g && g.cls ? ` grade ${escH(g.cls)}` : '';
  const bar = `<div class="sc-verdict t-${tier}${great ? ' t-great' : ''}${gradeCls}" data-no-gl data-verdict data-tier="${tier}"><span class="sc-icon" aria-hidden="true">${T.icon}</span>`
    + `<span class="sc-tier">__TIER__</span>${cost ? costHTML(cost) : ''}</div>`
    + (dep ? `<p class="sc-note" data-table-dep>${D && D.facts ? `Not a miss: ${escH(g.note || 'the read decides this one')}.` : `Not a miss: this one depends on how your table plays.${g.note ? ' ' + escH(g.note) : ''}`}</p>` : '')
    + (!dep && !toss && g && g.choice ? `<p class="sc-note" data-choice>${escH(g.choice)}</p>` : '')
    + (toss ? `<p class="sc-note" data-toss>Not a miss: the best play might be worth more (it ${escH(String(g.label).split('· ')[1] || 'costs a little')}), but the numbers can't prove it.</p>` : '');
  // slot 2: his answer beside the right one (R5), only when they differ
  let vs = '';
  if (acted && movedOther(D)) { // a different move worth about the same still shows the coach's pick: two bars about as full
    vs = vsBarsHTML(D, { you: actOfRow(D, D.chosen), other: actOfRow(D, D.pick), loss: D.lossBB, tier, attr: 'data-vs', otherPick: true, quiet: toss || dep || tier === 'close' });
  } else if (acted && D && (tier === 'right' || tier === 'fine') && D.rival && D.edgeBB != null && D.edgeBB >= 0.05) {
    // right: his move beside the next best one, so "right" has a picture (Chess.com's best-move line)
    vs = vsBarsHTML(D, { you: actOfRow(D, D.pick), other: actOfRow(D, D.rival), loss: -D.edgeBB, tier, attr: 'data-vs-rival', otherPick: false });
  }
  // a verdict with nuance the bar can't carry (his row pays more on our read) keeps its sentence; a stored record keeps it too
  const nuance = acted && r.verdict && (!D || (D.lossBB != null && D.lossBB < -0.05)) ? `<p class="sc-note" data-verdict-line>${escH(r.verdict)}</p>` : '';
  // slot 3: the why rows (R6, R7)
  const said = acted && D && D.kind === 'post' && D.chosen && !toss && !dep && ['right', 'fine', 'mistake', 'big'].includes(tier) ? sayLive(D, tier) : null;
  const why = D ? `<div class="sc-why why-reason" data-reason ${whyAttrs}>${whyRows(D, r, cards)}</div>`
    : `<p class="why-reason" data-reason>${escH(r.line)} <em class="prov-tag" data-prov>${escH(r.prov)}</em></p>`;
  // slot 5: the rest, one tap away (R11). A state that isn't the normal one is news, so it stays visible.
  const odd = state && !NORMAL_STATE.test(state);
  const extra = (state && !odd ? `<p class="dim small" data-why-state>${escH(state)}</p>` : '') + (follow ? `<p class="dim small" data-follow>${escH(FOLLOW)}</p>` : '');
  // the coach shown before he acts: say here that it won't count (the table's toast would sit on top of this panel)
  const assisted = tier === 'pick' && D ? `<p class="sc-note" data-assisted-note>Coach on: this decision won't count toward your record.</p>` : '';
  // swing 3 (Duolingo's "N in a row"): a run of right answers is named beside the verdict. streak = null: drill-coach landReveal counts
  const run = acted && streak != null && streak >= 2 && (tier === 'right' || tier === 'fine') ? streakChip(streak) : '';
  const tierHTML = `${T.word}${tier === 'pick' && pickWord ? `: <strong>${escH(pickWord)}</strong>` : ''}${run}`;
  return `<section class="why-head sc" data-why-head data-tier="${tier}"${streak != null ? ' data-streak-own' : ''}>` + bar.replace('__TIER__', tierHTML) + assisted + (said ? '' : vs) + (said ? '' : nuance)
    + (odd ? `<p class="sc-state" data-why-state>${escH(state)}</p>` : '')
    + (said ? `<p class="say-w" data-say-why data-by="${said.by}">${said.lead ? `<b>${escH(said.lead)}.</b> ` : ''}${escH(said.why)}</p>` : '')
    + (said ? `<details class="sc-extra" data-sc-numbers><summary>See the numbers</summary>${vs}${why}${ruleCardHTML(r, acted, D ? r.prov : '')}${extra}</details>` : why + ruleCardHTML(r, acted, D ? r.prov : ''))
    + (extra && !said ? `<details class="sc-extra" data-sc-extra><summary>How this is graded</summary>${extra}</details>` : '')
    + `</section>`;
}
// cards: Concepts card ids for the ideas the details use (HEAL W2-WIRE: rangeadv, shape, combos), one tap away at the bottom
export function moreHTML(inner, stage = getStage(), cards = []) {
  const links = cards.map(cardLinkHTML).filter(Boolean);
  return `<details class="why-more" data-more${stage > 2 ? ' open' : ''}><summary>More: every option in BB, and the details</summary>${inner}${links.length ? `<p class="small why-learn" data-learn>Learn the ideas: ${links.join(' ')}</p>` : ''}</details>`;
}
// one short line for the table chip (B-244 on the chip, B-245 preflop): the next-time rule without its "unless" part
// action first ("Next time fold: no pair, king high, facing a big turn bet, heads-up"), so a narrow screen's ellipsis cuts the spot, never the act
export const chipNext = (r) => {
  if (!r || !r.next) return '';
  const t = r.next.replace(/^Next time: /, '').replace(/^no pair of your own,/, 'no pair,').replace(/, unless .*$/, '').replace(/\.$/, '');
  const m = /^(.*) → (.+)$/.exec(t);
  return m ? `Next time ${m[2]}: ${m[1]}` : t;
};
// the preflop chip line (B-245), one short line under the grade chip, action first: "Fold: a weak offsuit ace, button, vs a raise"
const SIT_SHORT = { 'first in': 'first in', 'vs open': 'vs a raise', 'vs limpers': 'vs limpers', 'vs 3-bet': 'vs a re-raise', 'vs 4-bet+': 'vs a 4-bet' };
export const chipPre = (r, tier = '') => { const D = r && r.decider; if (!D || D.kind !== 'pre') return chipNext(r);
  // B-287: the chip above it already graded his play, so this line never names a different play beside a green grade
  const spot = `${D.hand.group}, ${String(D.seat).replace(/^the /, '')}, ${SIT_SHORT[D.sit] || D.sit}`, moved = D.chosen && D.chosen.t !== D.pick.t;
  if (moved && (tier === 'best' || tier === 'fine')) return `${cap(D.chosen.act || 'fold')} or ${D.pick.act || 'fold'}, both good: ${spot}`;
  if (D.chosen && !moved && tier === 'mistake') return cap(spot); // two sources disagree: no advice line
  return `${cap(D.pick.act || 'fold')}: ${spot}`; };


// READING.md Wave 3: before he acts, the coach picks what to look at (Levi 2026-12-15: "I don't know what to look at"). Two facts he
// has to work out himself as a beginner: what his hand is, and (facing a bet) the price. Never the answer or the deciding factor.
// Shown on hint-allowed screens only; placement and check-ups stay bare (they measure him).
export function lookAtHTML(sp) {
  let D = null;
  try { D = reasonFor({ ...sp, answer: 'table' }).decider; } catch (e) { return ''; }
  if (!D || D.kind !== 'post') return '';
  const chips = [];
  const hi = D.hand.strength === 'nothing' ? (/^(\w+ high)/i.exec(String(D.hand.name || '')) || [])[1] : null;
  const hw = hi ? `no pair (${hi.toLowerCase()})` : D.hand.strength === 'draw' ? handPhrase(D.hand, D).toLowerCase() : classNoun(D.hand.strength); /* L4 (lead s23): the plain class before he answers; the board danger (engine-derived) waits for the reveal */
  chips.push(`<span class="la-chip" data-la="hand"><small>You have</small> <b class="kw-hand">${escH(hw)}</b></span>`);
  if (D.facing && D.need != null) chips.push(`<span class="la-chip" data-la="price"><small>To call you need</small> <b>${pc(D.need)}%</b></span>`);
  // B-275: the count only. "someone often has it" argued against every bet pick multiway; what the count does here is in the reveal
  if (D.players >= 3) chips.push(`<span class="la-chip" data-la="players"><b>${D.players}</b> <small>players in the pot</small></span>`);
  return `<div class="look-at" data-look-at><span class="la-h">Look at</span>${chips.join('')}</div>`;
}
// the rule card without its tap (replay steps, orbit review): stored records keep only the next-time string, so it is parsed
export function ruleMiniHTML(next, head = 'Next time', acted = false) { // acted: v103 used it here without declaring it (replay and orbit review threw); the mini card has no Hand/Spot rows above it, so the IF stays
  const P = ruleParts(next);
  if (!P) return `<p class="why-next" data-next>${escH(next || '')}</p>`;
  return `<div class="sc-rule sc-rule-mini why-next" data-next><span class="sc-rule-h">${escH(head)}</span>`
    // v101: after he acts the IF only repeated the Hand and Spot rows right above it (all 3 reviewers); the full rule stays one tap away
    + (acted ? '' : `<span class="sc-if"><b>IF</b><span>${escH(P.cond)}</span></span>`)
    + `<span class="sc-do"><b>DO</b><strong class="kw-pick">${escH(P.act.toUpperCase())}</strong></span>`
    + (P.unless ? `<span class="sc-unless"><b>${acted ? 'BUT IF' : /^you hold /.test(P.unless) ? 'OR IF' : 'UNLESS'}</b><span>${escH(P.unless)} <span class="dim">→ ${escH(P.then)}</span></span></span>` : '') + `</div>`;
}
// READING.md Wave 3b: the action so far as a street timeline (one row per street, his own actions bold, the last action marked),
// not a paragraph. line: "Preflop: UTG raised to 2.5 BB, you (BTN) called, 5 folded. Flop: SB bet 6.5 BB, UTG called."
// Anything that doesn't parse stays the plain line. The container keeps .drill-line so old readers still find the text.
export function timelineHTML(line, cls = 'drill-line') {
  const t = String(line || '');
  const parts = t.split(/(?:^|\s)(Preflop|Flop|Turn|River):\s*/).filter((x, i) => i > 0);
  if (parts.length < 2 || parts.length % 2) return `<p class="${cls}">${escH(t)}</p>`;
  const rows = [];
  for (let i = 0; i < parts.length; i += 2) rows.push({ st: parts[i], acts: parts[i + 1].replace(/\.\s*$/, '').split(/,\s*/) });
  // mark the action he answers: the last bet or raise on the last street (else its last action)
  const last = rows[rows.length - 1], AGG = /\b(bet|raised|went all-in|all-in)\b/i;
  let mark = -1; last.acts.forEach((a, k) => { if (AGG.test(a) && !/\byou\b/i.test(a)) mark = k; }); if (mark < 0) mark = last.acts.length - 1;
  const act = (a, isLast) => { const you = /\byou\b/i.test(a), big = /\b(bet|raised|went all-in|all-in)\b/i.test(a);
    return `<span class="tl-a${you ? ' tl-you' : ''}${isLast ? ' tl-last' : ''}${big && !you ? ' tl-agg' : ''}">${escH(a)}</span>`; };
  return `<div class="${cls} tl" data-timeline>${rows.map(r => `<div class="tl-row"><span class="tl-st">${escH(r.st)}</span><span class="tl-v">${r.acts.map((a, k) => act(a, r === last && k === mark)).join('<span class="tl-sep">, </span>')}</span></div>`).join('')}</div>`;
}

// Skip to the flop (I-041): how he got to this flop, in one line. history = engine history, pos = seat labels, hero = his seat index.
export function skipStory({ history, pos, hero, bb, live, skipped = 0, first = false }) {
  const pre = history.filter(h => h.street === 'preflop'), raises = pre.filter(h => h.type === 'raise'), last = raises[raises.length - 1];
  const who = (i) => (i === hero ? 'You' : pos[i] || 'A player');
  const fold = new Set(pre.filter(h => h.type === 'fold').map(h => h.seat)), after = last ? pre.slice(pre.lastIndexOf(last) + 1) : pre;
  const callers = [...new Set(after.filter(h => h.type === 'call' && !fold.has(h.seat)).map(h => h.seat))];
  const verb = raises.length > 2 ? 're-raised' : raises.length === 2 ? '3-bet' : 'raised';
  let head;
  if (last) {
    head = `${who(last.seat)} ${verb} to ${+(last.amount / bb).toFixed(1)} BB`;
    if (last.seat !== hero) head += ', you called';
    const more = callers.filter(i => i !== hero && i !== last.seat).map(i => pos[i]);
    if (more.length && last.seat === hero) head += `, ${more.length > 2 ? `${more.length} players` : more.join(' and ')} called`; // the line below counts the rest
  } else head = callers.includes(hero) ? 'Nobody raised: you limped in' : 'Nobody raised: you checked';
  const foot = first ? 'The coach played before the flop. Your turn from here.' : [`${live} players see the flop`, skipped ? `${skipped} hand${skipped === 1 ? '' : 's'} skipped` : ''].filter(Boolean).join(' · ');
  return `<span class="coach skip-story" data-skip-story="${skipped}"><b>${head}</b><br><span class="dim">${foot}</span></span>`;
}
