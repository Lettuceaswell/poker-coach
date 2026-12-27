// ClubWPT Ladder (run 8, rebuilt HEAL W2-CURRICULUM): the floor first, then the exploit rungs, then the upper rungs, in dependency
// order (B-247 a, B-232 a). A rung = one idea, a worked contrast pair, fading drills, and a checkpoint of 8 unassisted items (pass at
// 6) that opens the next rung (mastery learning, Bloom 1968; retrieval practice, Roediger & Karpicke 2006). Every set is built
// around contrast pairs: two near-identical spots with opposite answers that differ in one cue, and the reveal names the cue
// (contrasting cases, Schwartz & Bransford 1998; discrimination learning, Kang & Pashler 2012). No set can be passed with one
// button: the best constant answer scores at most half of any set (B-229 a+b, B-125 a).
// Items: data/club-post-items.json (table model + counted) and data/floor-items.json (tools/build-floor-items.js: handclass, the
// 8-handed Balanced solve, counted equity); mergeItems() joins them. Rules: data/rules.json
// (js/rules.js); every rung quotes rule ids that carry worksWhen / stopsWhen / nextLayer (R4).
// Pure module (no DOM). Progress lives in the store pc-club-ladder-v1 under the additive key `post`
// ({done:[{id,at,score,n,testOut?}], tries, best, drills:{id:{n,ok,help,days:{itemId:day}}}, sets:{id:n}, failSet:{id:n}, seen:{id:[itemId]}, pledge, checkins}).
import { load, save } from './club-lessons.js';
import { checkModel, STALE_WORDS } from './model.js';
import { gradeOptions } from './br-view.js';
import { keepSpot } from './trust-gate.js';
import { classify, STRENGTHS } from './handclass.js';
import { helpLevel, start as helpStart, add as helpAdd } from './help-level.js';
import { dayOf } from './schedule.js';
export const CP_N = 8, CP_PASS = 6, DRILL_MIN = 4, TO_N = 6, TO_PASS = 5;
// B-125 a: no constant answer may reach CP_PASS - 1 (a constant scores at most 4 of 8); for other sizes at most half
export const CONST_BAR = CP_PASS - 1;
export const constBar = (n) => Math.floor(n / 2) + 1;
// B-229 a: contrast-pair items make up at least this share of every set
export const PAIR_SHARE = 0.4;
export const POST_IDS = ['club-post-fold-river', 'club-post-no-bluff-station', 'club-post-thin-value', 'club-post-mw-cbet', 'club-post-call-maniac', 'club-post-pot-control'];
export const FLOOR_IDS = ['club-floor-hand-class', 'club-floor-position', 'club-floor-hands-to-play', 'club-floor-outs', 'club-floor-whos-who', 'club-post-light-call', 'club-floor-stop-loss'];
export const EXPLOIT_IDS = ['club-post-fold-river', 'club-post-no-bluff-station', 'club-post-thin-value', 'club-post-pot-control'];
export const UPPER_IDS = ['club-upper-sizing', 'club-upper-multiway'];
// every rung in dependency order; off-path rungs (OFF_PATH) are listed but never steps
export const ALL_IDS = [...FLOOR_IDS, ...EXPLOIT_IDS, ...UPPER_IDS, 'club-post-call-maniac', 'club-post-mw-cbet'];
export const TIER = Object.fromEntries([...FLOOR_IDS.map(id => [id, 'floor']), ...EXPLOIT_IDS.map(id => [id, 'exploit']), ...UPPER_IDS.map(id => [id, 'upper']), ['club-post-call-maniac', 'upper'], ['club-post-mw-cbet', 'exploit']]);
// the answer families an exploit rung teaches (fold | check | call | bet | raise); floor and upper rungs grade by key
export const RULE_FAMS = { 'club-post-fold-river': ['fold'], 'club-post-no-bluff-station': ['check'], 'club-post-thin-value': ['bet'], 'club-post-mw-cbet': ['check'], 'club-post-call-maniac': ['call', 'raise'], 'club-post-pot-control': ['call', 'fold'], 'club-post-light-call': ['call', 'fold'] };
const fam = (k) => String(k).split(':')[0];
const isRule = (id, it) => !RULE_FAMS[id] || RULE_FAMS[id].includes(fam(it.pick));
const actionRung = (id) => !!RULE_FAMS[id]; // B-036: the >= 30% bet/call/raise floor applies to the action rungs

export const RUNGS = {
  // ---------------- the floor (stages 0-2) ----------------
  'club-floor-hand-class': { name: 'Know what you have', kind: 'choice', needs: [], rules: ['rung.hand-class'],
    hint: 'What are your best five cards, and which of them are yours?', brief: 'Name the class first: your best five cards, made with your own cards.',
    bal: 'the same: what you hold does not depend on the table' },
  'club-floor-position': { name: 'Know who acts last', kind: 'choice', needs: [], rules: ['rung.position'],
    hint: 'Who sits between you and the button?', brief: 'After the flop: small blind first, button last.',
    bal: 'the same: seat order is a rule of the game' },
  'club-floor-hands-to-play': { name: 'Which hands to play, by seat', kind: 'choice', needs: ['club-floor-position'], rules: ['pre.seat', 'pre.cut'], chart: true,
    hint: 'How many players are still to act behind you?', brief: 'Folded to you: raise your seat\'s list, fold the rest, never limp.',
    bal: 'this list is the Balanced 8-handed solve' },
  'club-floor-outs': { name: 'Count your outs: x2 and x4', kind: 'choice', needs: ['club-floor-hand-class'], rules: ['rung.outs'],
    hint: 'Which cards finish your hand? One card to come or two?', brief: 'Outs x 2 for the next card, x 4 when all-in on the flop.',
    bal: 'the same arithmetic' },
  'club-floor-whos-who': { name: 'Who\'s who at the table', kind: 'choice', needs: [], rules: ['rung.whos-who', 'read.unsure'],
    hint: 'How many hands does he play? Does he bet, or call?', brief: 'Hands played + bets or calls = the type; unsure = table average.',
    bal: 'Balanced play ignores who he is; this rung is how you start to use it' },
  'club-post-light-call': { name: 'Price your flop and turn calls', kind: 'bb', needs: ['club-floor-outs', 'club-floor-whos-who'], rules: ['rung.light-call', 'price.call', 'price.fold'],
    hint: 'What does the call cost, against the pot after you call? How often are you best after the next card?', brief: 'Chance above the price: call. Below: fold.',
    bal: 'defends by the same price, against a wider betting range' },
  'club-floor-stop-loss': { name: 'Set a stop before you sit', kind: 'pledge', needs: [], rules: ['rung.stop-loss'],
    hint: '', brief: 'Set the stop before you sit; keep it.',
    bal: 'not a poker answer: a commitment you keep' },
  // ---------------- exploit rungs: loose games ----------------
  'club-post-fold-river': { name: 'Fold one pair to big river bets from passive players', kind: 'bb', needs: ['club-floor-hand-class', 'club-floor-whos-who'], rules: ['fold.passive-big-bet'],
    hint: 'Does this player bluff? What can they beat with a bet this size?', brief: 'Passive player, big river bet: fold one pair; call sets, real two pair, straights and flushes; raise the nuts.',
    bal: 'calls often enough that bluffs cannot profit, but this player rarely bluffs' },
  'club-post-no-bluff-station': { name: 'Do not bluff calling stations', kind: 'bb', needs: ['club-floor-hand-class', 'club-floor-whos-who'], rules: ['bluff.no-station'],
    hint: 'Has this player folded to you in this hand? What does a bet need from them?', brief: 'Station called twice: bet hands that win when called, check the rest.',
    bal: 'bluffs with some missed draws here, but a station does not fold enough for that to pay' },
  'club-post-thin-value': { name: 'Bet thin for value on the river', kind: 'bb', needs: ['club-floor-hand-class', 'club-floor-whos-who'], rules: ['value.loose-callers'],
    hint: 'What worse hands call this bet? Does checking win more?', brief: 'Checked to you, decent pair, heads-up: bet. Weak pair: check.',
    bal: 'bets a small amount with part of this range' },
  'club-post-pot-control': { name: 'One pair: call small bets, fold big ones', kind: 'bb', needs: ['club-post-light-call'], rules: ['price.call', 'price.fold', 'multiway.one-pair-small'],
    hint: 'How big is the bet, against the pot before it? What does this player bet that big with?', brief: 'One pair: call small, fold big, do not raise.',
    bal: 'raises very little with one pair in multiway pots' },
  // ---------------- upper rungs ----------------
  'club-upper-sizing': { name: 'Bet size by hand strength', kind: 'bb', needs: ['club-post-thin-value'], rules: ['size.by-strength'],
    hint: 'Which of his hands call a small bet? Which call a big one? Do you beat them?', brief: 'Strong: big. Thin: small. The size the worse hands still call.',
    bal: 'uses a few sizes for every hand, so the size does not give the hand away' },
  'club-upper-multiway': { name: 'With more players, bluff less', kind: 'choice', needs: ['club-post-no-bluff-station'], rules: ['rung.multiway-numbers', 'multiway.strong-only'],
    hint: 'How often do ALL of them fold? How often does this bet need?', brief: 'Multiply the folds; bluff only when all-fold beats the need.',
    bal: 'bluffs far less often in multiway pots too' },
  // ---------------- off the path ----------------
  'club-post-mw-cbet': { name: 'Check more flops when several players are in', kind: 'bb', needs: ['club-upper-multiway'], rules: ['multiway.strong-only'],
    hint: 'How many players can call? What do you beat if they all check back?', brief: 'Several callers: bet strong hands, check the rest.',
    bal: 'also checks most hands in multiway pots' },
  'club-post-call-maniac': { name: 'Against maniacs: call down, raise your strong hands', kind: 'bb', needs: ['club-floor-whos-who', 'club-post-light-call'], rules: ['call.maniac'],
    hint: 'Does a maniac bet with hands you beat? Is your hand strong enough to raise?', brief: 'Maniac bets are wide: call one decent pair, raise two pair or better.',
    bal: 'defends often enough that bets with weak hands cannot profit' },
};

// ---------- the rung card (legibility, overseer 2026-12-09): ONE rule box, an intro of at most 2 sentences, an optional key of
// short definitions, "How to work it out" in at most 4 short steps, then the worked example. `short` is the rule in <= 8 words
// for the list row. `idea` (the hint coach's definition) is derived from intro + key, so the card and the coach never differ.
const cap1 = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const CARD = {
  'club-floor-hand-class': { rule: 'rung.hand-class', short: 'Name your hand with the board first.',
    intro: 'Before you choose anything, name your hand with the board. Only what your own cards make counts.',
    key: STRENGTHS.slice().reverse().map(x => [cap1(x.label), x.blurb]),
    steps: ['Find your best five cards: your two plus the board.', 'Check your own cards make the hand, not just the board.', 'Name the class from the list above.'] },
  'club-floor-position': { rule: 'rung.position', short: 'After the flop, the button acts last.',
    intro: 'After the flop the order is the same every street: small blind first, button last. Acting last is worth money: you see what everyone did first.',
    steps: ['Find the button.', 'Order after the flop: small blind, big blind, then around the table.', 'The player on the button (or nearest it) acts last.'] },
  'club-floor-hands-to-play': { rule: 'pre.seat', short: 'Folded to you: raise your seat\'s list.',
    intro: 'When everyone folds to you, raise the hands on your seat\'s list and fold the rest; never limp. The fewer players left behind you, the more hands you raise.',
    steps: ['Find your seat\'s list in the chart below (Balanced, 8 handed).', 'On the list: raise. Not on it: fold.', 'Weak kickers (ace-small, king-small offsuit) fold early.'] },
  'club-floor-outs': { rule: 'rung.outs', short: 'Outs x 2 per card to come.',
    intro: 'An out is a card that finishes your straight or flush. Count each card once.',
    key: [['Flush draw', '9 outs'], ['Open-ended straight draw', '8 outs'], ['Gutshot', '4 outs'], ['Flush draw + open-ended', '15 outs'], ['Flush draw + gutshot', '12 outs']],
    steps: ['Count your outs (list above).', 'One card to come: outs x 2 = your percent.', 'All-in on the flop, both cards to come: outs x 4.'] },
  'club-floor-whos-who': { rule: 'rung.whos-who', short: 'Hands played + bets or calls = type.',
    intro: 'Watch two things: how many hands he plays, and whether he bets or just calls. When you are 4 in 10 sure or less, play him as the table average: loose and passive.',
    key: [['Calling station', 'plays many hands (6 in 10 or more) and calls'], ['Big fish', 'plays almost every hand, calls even big bets'], ['Maniac', 'plays many hands, bets and raises them'], ['Casual player', 'plays some hands (3 to 5 in 10), calls more than he bets'], ['Regular', 'plays few or some hands, raises instead of calling']],
    steps: ['How many hands does he play?', 'When he is in, does he bet and raise, or call?', 'Name the type; 4 in 10 sure or less: table average.'] },
  'club-post-light-call': { rule: 'price.call', short: 'Call when you win more than the price.',
    intro: 'When someone bets, compare your chance with the price. Call when your chance is bigger; fold when it is smaller.',
    steps: ['Price: your call ÷ (pot + your call). The pot includes his bet.', 'Your chance with a draw: outs x 2.', 'Add 3 outs for each of your cards above the board.', 'Chance above the price: call. Below: fold.'] },
  'club-floor-stop-loss': { rule: 'rung.stop-loss', short: 'Set your stop before you sit.',
    intro: 'A stop is the line where you stand up: so many buy-ins down, or a tilt sign. It keeps one bad night from costing a month.',
    steps: ['Pick your stop: how many buy-ins down ends the session.', 'Pick the tilt signs you will watch for.', 'After the session, say whether you kept it.'] },
  'club-post-fold-river': { rule: 'fold.passive-big-bet', short: 'Passive player, big river bet: fold one pair.',
    intro: 'A loose, passive player who bets big on the river almost always has a real hand. Calling "to keep him honest" pays the whole bet again and again.',
    key: [['Fold', 'one pair, even top pair with a weak kicker; on a paired board, a pair that only makes two pair with the board'], ['Close (can call)', 'top pair with a good kicker'], ['Call', 'sets, two pair with both your cards, straights, flushes'], ['Raise', 'the best possible hand']],
    steps: ['Is the bettor passive, so a big bet means a real hand?', 'Find your hand in the list above.', 'Fold, call or raise as the list says.'] },
  'club-post-no-bluff-station': { rule: 'bluff.no-station', short: 'Never bluff a calling station.',
    intro: 'A bluff only works on a player who folds, and a calling station does not fold. With nothing, check and give up; bet the hands that win when he calls.',
    steps: ['Has he called your bets so far?', 'Does your hand win when he calls?', 'No: check. Yes: bet.'] },
  'club-post-thin-value': { rule: 'value.loose-callers', short: 'Checked to you: bet a decent pair.',
    intro: 'Loose players call river bets with second pair and ace-high. Checked to you heads-up, a decent pair bets; a weak pair that only beats a bluff checks.',
    steps: ['Checked to you on the river, heads-up?', 'Does your pair beat what a loose player calls with?', 'Yes: bet. Only beats bluffs: check.', 'How much: the rung "Bet size by hand strength".'] },
  'club-post-pot-control': { rule: 'rung.pot-control', short: 'One pair: call small, fold big.',
    intro: 'With one middling pair, keep the pot small. Raise only two pair or better.',
    steps: ['Is your hand one middling pair?', 'How big is the bet against the pot before it?', 'Small (about a third): call. Big from a passive player: fold.', 'Never raise one pair.'] },
  'club-upper-sizing': { rule: 'size.by-strength', short: 'Strong bets big, thin bets small.',
    intro: 'Against a calling station on the river, bet the size the worse hands still call. He calls a big bet with any pair, but only better hands call big when you are thin.',
    steps: ['Name your hand: strong, or thin (second pair)?', 'Strong: bet big.', 'Thin: bet small.'] },
  'club-upper-multiway': { rule: 'rung.multiway-numbers', short: 'More players: bluff less, value more.',
    intro: 'A bluff needs everyone to fold, so each extra player cuts your chance. Value goes the other way: more players, more callers.',
    key: [['Each folds half the time', 'one player 50%, two 25%, three about 13%'], ['A half-pot bluff needs', '33% folds']],
    steps: ['Multiply the fold chances: the chance all fold.', 'The bet needs: bet ÷ (pot + bet).', 'All-fold above the need: bluff. Below: check.'] },
  'club-post-mw-cbet': { rule: 'multiway.strong-only', short: 'Several callers: bet strong hands only.',
    intro: 'You raised and two or three players called: someone usually has a pair or a draw. Bet strong hands and strong draws; check the rest.',
    steps: ['Count the players: two or more behind means someone has something.', 'Is your hand strong, or a big draw?', 'Strong: bet. Ace-high, small pairs, weak draws: check.'] },
  'club-post-call-maniac': { rule: 'call.maniac', short: 'Maniac: call a pair, raise two pair.',
    intro: 'A maniac bets with almost anything, so his bet says little. Folding your medium hands hands him the pot.',
    steps: ['Is the bettor a maniac who bets weak hands too?', 'One decent pair or better: call.', 'Two pair or better: raise. No showdown value: fold.'] },
};
for (const [id, c] of Object.entries(CARD)) Object.assign(RUNGS[id], c, { rules: [c.rule, ...RUNGS[id].rules.filter(r => r !== c.rule)],
  idea: [c.intro, ...(c.key || []).map(([a, b]) => `${a}: ${b}.`)].join(' ') });
// every word the rung card shows (tests read this)
export const rungText = (id) => { const R = RUNGS[id]; return [R.intro, ...(R.key || []).map(([a, b]) => `${a}: ${b}.`), ...R.steps].join(' '); };
// every rule id a rung quotes: its declared rules plus every rule its items cite (B-127: text and items share the rule)
export function rungRules(id, items = null) {
  const s = new Set(RUNGS[id].rules); for (const it of itemsOf(items, id)) if (it.rule) s.add(it.rule); return [...s];
}

// ---------- data ----------
// one items object from several files ({spots}); later files never replace an id already present
export function mergeItems(...files) {
  const seen = new Set(), spots = [];
  for (const f of files) for (const s of ((f && f.spots) || [])) if (!seen.has(s.id)) { seen.add(s.id); spots.push(s); }
  const base = files.find(f => f && f.model) || files[0] || {};
  return { ...base, spots, chart: (files.find(f => f && f.chart) || {}).chart };
}
// lessons: data/club-post-lessons.json. Rows in dependency (path) order with the simulated value where a rung is priced.
// D16: lessons priced on another table model (js/model.js MODEL) give no values: rows unpriced and marked stale.
export function rank(lessons, ids = ALL_IDS) {
  const stale = !!lessons && !!lessons.lessons && !checkModel(lessons, 'Ladder values');
  const by = {}; if (!stale) for (const r of (lessons && lessons.lessons) || []) by[r.id] = r;
  return ids.map((id, i) => ({ id, name: RUNGS[id].name, tier: TIER[id], kind: RUNGS[id].kind, bb: by[id] ? by[id].bbPer100Spots : null, ci: by[id] ? by[id].ci95 : null, n: by[id] ? by[id].n : 0, hands: by[id] ? by[id].hands : 0, i, ...(stale ? { stale: true } : {}) }));
}
export const itemsOf = (items, id) => ((items && items.spots) || []).filter(s => s.rung === id);
export const pickFam = (it) => fam(it.pick);
const GL = { s: '♠', h: '♥', d: '♦', c: '♣' };
const prettyCards = (a) => a.map(c => (c[0] === 'T' ? '10' : c[0]) + GL[c[1]]).join(' ');
// a spot of data/postflop-club-drills.json (HOOKS shape) as a ladder item: best-paying size per family, pick = best family
export function fromDrill(sp) {
  const best = {}; for (const o of sp.opts) { const f = fam(o.key); if (!best[f] || o.bb > best[f].bb) best[f] = o; }
  const opts = ['fold', 'check', 'call', 'bet', 'raise'].filter(f => best[f]).map(f => best[f]);
  const sorted = opts.slice().sort((a, b) => b.bb - a.bb), gap = sorted.length > 1 ? sorted[0].bb - sorted[1].bb : 99;
  return { id: 'drill:' + sp.id, rung: sp.leak, street: sp.street, nPlayers: sp.nPlayers, board: prettyCards(sp.board), hand: prettyCards(sp.hand), pot: sp.pot, toCall: sp.toCall, line: sp.line, reads: sp.reads,
    opts: opts.map(o => ({ key: o.key, label: o.label, bb: o.bb, lo: o.lo, hi: o.hi })), pick: sorted[0].key, close: gap <= 0.5, gap, fromDrills: true };
}
// grade a chosen key against an item. bb items: the one shared rule (br-view.js gradeOptions, B-003), the CHOSEN option vs the pick.
// choice items (floor): right when the key is the pick. -> {ok, tier: 'best'|'good'|'close'|'mistake', mistake, close, lossBB}
// B-004: tier 'close' (overlaps but costs >= 1 BB) is amber, never green, so it is not ok and not a mistake either.
export function judge(it, chosenKey) {
  if (it.kind === 'choice') { const ok = it.opts.some(o => o.key === chosenKey) && chosenKey === it.pick; return { ok, tier: ok ? 'best' : 'mistake', mistake: !ok, close: false, lossBB: 0 }; }
  const pick = it.opts.find(o => o.key === it.pick), ch = it.opts.find(o => o.key === chosenKey) || it.opts.find(o => fam(o.key) === fam(chosenKey));
  if (!pick || !ch) return { ok: false, tier: null, mistake: false, close: false, lossBB: 0 };
  const g = gradeOptions(pick, ch);
  // E013: on a "depends on the table" item the play its read names (or the newer count's pick) is amber, never red: a read, not a firm answer
  const td = it.tableDep, rd = !!td && g.mistake && fam(ch.key) !== fam(pick.key) && (fam(ch.key) === td.alt || (!td.firm && fam(ch.key) === td.from));
  if (rd) return { ok: false, tier: 'close', mistake: false, close: true, lossBB: g.lossBB, tableDep: true };
  return { ok: g.tier === 'best' || g.tier === 'good', tier: g.tier, mistake: g.mistake, close: g.close, lossBB: g.lossBB };
}
const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); return (h ^ (h >>> 16)) >>> 0; };
// B-071: every option within half a BB teaches nothing, never in a drill set or a checkpoint (choice items are never flat)
export const isFlat = (it) => { if (it.kind === 'choice') return false; const b = (it.opts || []).map(o => o.bb); return b.length >= 2 && Math.max(...b) - Math.min(...b) <= 0.5; };
// B-030 b: the Ladder keeps an item when the trust gate keeps it, or when its pick does not come from the table model at all:
// counted items (src 'equity' / 'counted') and choice items (hand classes, seats, outs, types, arithmetic) are exact.
export const ladderKeep = (s) => s.kind === 'choice' || s.src === 'equity' || s.src === 'counted' || keepSpot(s);

// ---------- B-127: a served item must agree with its rung's text ----------
const RKS = '23456789TJQKA', SUS = 'shdc', GLI = { '♠': 's', '♥': 'h', '♦': 'd', '♣': 'c' };
const cardsOf = (str) => String(str || '').trim().split(/\s+/).filter(Boolean).map(t => { const r = t.slice(0, -1) === '10' ? 'T' : t.slice(0, -1), s = GLI[t.slice(-1)] || t.slice(-1); return RKS.indexOf(r) * 4 + SUS.indexOf(s); });
export function strengthOfItem(it) {
  if (it.strength) return it.strength;
  if (!it.board || !it.hand || /[a-z]{3}/.test(it.hand)) return null;
  try { const c = classify(cardsOf(it.hand), cardsOf(it.board)); return c && c.strength; } catch { return null; }
}
// the faced bet as a share of the pot before it (B-214: a bet is sized against the pot before the bet and before later callers)
export function betShare(it) {
  if (!it.toCall) return 0;
  if (it.priceBase) return it.toCall / it.priceBase;
  const m = [...String(it.line || '').matchAll(/bets (?:about )?(\d+)% of the pot/g)].pop(); if (m) return +m[1] / 100;
  return it.toCall / Math.max(1e-9, it.pot - it.toCall);
}
const BIG = new Set(['veryStrong', 'monster']), STRONG = new Set(['strong', 'veryStrong', 'monster']), LOW = new Set(['nothing', 'draw', 'weak']);
export const FITS = {
  // fold one pair up to top pair with a weak kicker; call / raise sets, real two pair, straights, flushes. Top pair with a good kicker
  // ('strong') is the close one the rule lets call (fold.passive-big-bet stopsWhen), so it is never graded either way here.
  'club-post-fold-river': (it, st, f) => f === 'fold' ? !STRONG.has(st) : BIG.has(st),
  // check what loses when called; bet what wins when called
  'club-post-no-bluff-station': (it, st, f) => f === 'check' ? LOW.has(st) : !LOW.has(st),
  // bet a decent pair or better; check a weak pair or less
  'club-post-thin-value': (it, st, f) => f === 'bet' ? !LOW.has(st) : LOW.has(st),
  // one pair: call small, fold big, never raise it; two pair or better may raise (multiway.one-pair-small)
  'club-post-pot-control': (it, st, f) => f === 'raise' ? BIG.has(st) : f === 'call' ? !BIG.has(st) && betShare(it) <= 0.6 : f === 'fold' ? !BIG.has(st) && !(st === 'strong' && betShare(it) < 0.5) && (betShare(it) >= 0.5 || st === 'nothing') : true,
};
export function fits(id, it) {
  const f = FITS[id]; if (!f || it.kind === 'choice') return true;
  const st = strengthOfItem(it); if (!st) return true;
  return f(it, st, fam(it.pick));
}

// ---------- pools: checkpoint items held out of the drills ----------
// Per rung, every served candidate (trust gate kept, not flat, fits the rung text): the rung's own items plus its harvested spots
// from data/postflop-club-drills.json (fromDrill). Contrast pairs (both halves served) stay together: a pair goes to the pool its
// item says ('cp' | 'drill'), else by a fixed hash of the pair id; a pair goes to the checkpoint only when both halves are clear
// and have one right answer. Singles split by a fixed hash (about half of the clear ones, capped) like Wave 1. No item is in both
// pools, no spot (board + hand + pot + to call) sits in both (B-160), and no item belongs to two rungs (B-146: no borrowing).
const CP_RULE = 7, CP_NO = 6;
export const CONTRAST_FROM = {}; // W2-CURRICULUM: borrowing retired (B-146); every rung has its own contrast pairs
const ACT = new Set(['bet', 'call', 'raise']);
const isAct = (it) => ACT.has(fam(it.pick));
const libOf = (drills, id) => drills && Array.isArray(drills.spots)
  ? drills.spots.filter(x => x.leak === id && x.opts && x.opts.length >= 2 && keepSpot(x)).map(fromDrill).filter(x => !isFlat(x)) : [];
export const spotKey = (s) => s.kind === 'choice' ? `q:${s.q}|${s.board || ''}|${s.hand || ''}` : `${s.board}|${s.hand}|${s.pot}|${s.toCall}`;
const nRight = (s) => s.opts.filter(o => judge(s, o.key).ok).length;
const one = (s) => nRight(s) === 1;
const pairsIn = (arr) => { const by = new Map(); for (const s of arr) if (s.pair) { if (!by.has(s.pair)) by.set(s.pair, []); by.get(s.pair).push(s); }
  return [...by.entries()].filter(([, v]) => v.length === 2).map(([k, v]) => ({ id: k, items: v.sort((a, b) => (a.id < b.id ? -1 : 1)) })); };
const memo = new WeakMap();
export function pools(items, id, drills = null) {
  const key = id + '|' + (drills ? 'd' : '-'), m = memo.get(items) || {}; if (m[key]) return m[key];
  const own = itemsOf(items, id).filter(s => ladderKeep(s) && !isFlat(s) && fits(id, s));
  const pairs = pairsIn(own).filter(p => p.items.every(x => !x.close));
  const inPair = new Set(pairs.flatMap(p => p.items.map(x => x.id)));
  const singles = [...own.filter(s => !inPair.has(s.id)).map(s => (s.pair ? { ...s, pair: undefined, pairCue: undefined } : s)), ...libOf(drills, id).filter(s => fits(id, s))];
  const cp = [], drill = [];
  // pairs in a fixed hash order alternate drill, checkpoint, drill ... so both pools get half (the builders' `pool` marks are defaults)
  // E013: a pair holding a "depends on the table" item (tableDep) is practice only, never a checkpoint
  const firm = (p) => p.items.every(x => !x.tableDep);
  pairs.filter(p => !firm(p)).forEach(p => drill.push(...p.items));
  pairs.filter(firm).sort((a, b) => hash('pool:' + a.id) - hash('pool:' + b.id)).forEach((p, i) => ((i % 2) && p.items.every(one) ? cp : drill).push(...p.items));
  const sh = (a) => a.map(x => [hash('split:' + x.id), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const eqCp = singles.filter(s => (s.src === 'equity' || s.src === 'counted') && s.pool === 'cp' && !s.close && one(s)), rest = singles.filter(s => !eqCp.includes(s));
  const yes = sh(rest.filter(s => !s.close && !s.tableDep && one(s) && isRule(id, s) && !(s.src === 'equity' && s.pool === 'drill'))), no = sh(rest.filter(s => !s.close && !s.tableDep && one(s) && !isRule(id, s) && !(s.src === 'equity' && s.pool === 'drill')));
  const take = (a, have, cap) => a.slice(0, Math.max(0, Math.min(cap - have, Math.ceil(a.length / 2))));
  const cpYes = take(yes, eqCp.filter(s => isRule(id, s)).length, CP_RULE), cpNo = take(no, eqCp.filter(s => !isRule(id, s)).length, CP_NO);
  cp.push(...eqCp, ...cpYes, ...cpNo);
  const inCp = new Set(cp.map(s => s.id)), cpKeys = new Set(cp.map(spotKey)), seen = new Set();
  for (const s of rest) if (!inCp.has(s.id) && !seen.has(s.id)) { seen.add(s.id); drill.push(s); }
  // B-160: a drill item never repeats a checkpoint spot (the same board, hand, pot and price)
  const out = { cp, drill: drill.filter(s => !cpKeys.has(spotKey(s))) };
  m[key] = out; memo.set(items, m); return out;
}

// ---------- the path ----------
// HEAL W1-LADDER (B-116 / B-243 a): a rung that cannot get enough honest items from the current model leaves the path.
// mw-cbet: the trust gate withholds every multiway flop bet, so its contrast answer is never graded.
// call-maniac was off (B-243 a: -524 +-586 BB per 100 spots) and came back 2026-12-25: re-priced on pool v9 it clears 0 (+644.8 +-339.2).
export const OFF_PATH = { 'club-post-mw-cbet': 'Coming back after more spots are priced. Betting with several players in is not graded yet, so a checkpoint here would pass by always checking.' };
export const OFF_WHY = { 'club-post-mw-cbet': 'items' };
export const PATH_IDS = ALL_IDS.filter(id => !OFF_PATH[id]);
// an on-path rung whose 95% range still reaches 0 or below is shown as unproven (B-243: never sold as a proven win)
export const unproven = (r) => r && r.bb != null && r.ci != null && r.bb - r.ci <= 0;
export const UNPROVEN_WORDS = "Unproven: our simulation can't yet show it wins.";
export const STALE_VALUE_WORDS = `No value shown: ${STALE_WORDS}.`; // D16
// B-221: the value in plain words; the statistics go under "More"
export function valueWords(r) {
  if (!r) return '';
  if (r.bb == null && r.stale && r.tier !== 'floor') return STALE_VALUE_WORDS; // D16
  if (r.bb == null) return r.tier === 'floor' ? '' : 'Not priced yet.'; // floor: said once in the section header
  if (unproven(r)) return UNPROVEN_WORDS;
  return `Wins about ${(r.bb / 100).toFixed(1)} BB each time it comes up, in our simulation.`;
}
export const valueMore = (r) => r && r.bb != null ? `${r.bb >= 0 ? '+' : ''}${r.bb} BB per 100 spots (95% range ±${r.ci}), ${r.n} spots in ${Math.round(r.hands / 1000)}k simulated hands against our model of the pool (vs this table).` : '';
// stage gating (W2-CLIMB js/stage.js, set by the screens): the floor is for stages 0-2; from stage 3 on a floor rung no longer blocks the path.
// Unknown stage (stage.js not loaded): no gating.
let STAGE = null;
export const setStage = (n) => { STAGE = Number.isFinite(n) ? n : null; };
export const stageNow = () => STAGE;
export const getStageSeen = () => STAGE;
export const floorFree = (stage = STAGE) => stage != null && stage >= 3;

// ---------- composing a set ----------
// constant answers a set offers: {key: right count}
export function constantScores(set) {
  const fams = new Set(); for (const it of set) for (const o of it.opts) fams.add(it.kind === 'choice' ? o.key : fam(o.key));
  const out = {}; for (const f of fams) out[f] = set.filter(it => judge(it, f).ok).length;
  return out;
}
export const pairShare = (set) => { const ids = new Set(set.map(x => x.id)); return set.length ? set.filter(x => x.pair && set.some(y => y !== x && y.pair === x.pair)).length / set.length : 0; };
// n items, deterministic per (rung, seed). Whole contrast pairs first (at least PAIR_SHARE of the set, about half where singles exist),
// then singles; items in `avoid` (seen before) go last (B-138: a retry swaps in unseen siblings). Then: action rungs hold >= 3 rule
// answers; no constant answer reaches constBar(n); drill sets on action rungs hold >= actMin bet/call/raise. Swaps keep pairs whole.
export function compose(pool, id, seed, n, { avoid = null, actMin = 0, bar = constBar(n) } = {}) {
  const av = avoid ? new Set(avoid) : new Set();
  const seenX = (x) => (x.items ? x.items.some(i => av.has(i.id)) : av.has(x.id));
  const order = (a, key) => a.map(x => [(seenX(x) ? 2 ** 32 : 0) + hash(seed + ':' + key(x)), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const prs = order(pairsIn(pool), p => p.id), singles0 = order(pool.filter(s => !s.pair || !prs.some(p => p.id === s.pair)), s => s.id);
  const singles = [...singles0.filter(one), ...singles0.filter(s => !one(s))];
  const minPairItems = 2 * Math.ceil(Math.ceil(PAIR_SHARE * n) / 2), half = 2 * Math.ceil(n / 4);
  let kp = Math.min(prs.length, Math.max(minPairItems, n - singles.length, half) / 2 | 0);
  if (2 * kp > n) kp = n >> 1;
  let usedP = prs.slice(0, kp), out = [...usedP.flatMap(p => p.items), ...singles.slice(0, n - 2 * kp)];
  for (let k = kp; out.length < n && k < prs.length; k++) { if (out.length + 2 <= n) { usedP.push(prs[k]); out.push(...prs[k].items); } else break; }
  // one slot left and no single to fill it: a spare pair replaces a single (the set stays n long where the pool allows)
  if (out.length === n - 1) { const sp = prs.find(p => !usedP.includes(p)), at = out.findIndex(x => !usedP.some(p => p.items.includes(x)));
    if (sp && at >= 0) { out.splice(at, 1); usedP.push(sp); out.push(...sp.items); } }
  const spareS = () => singles.filter(s => !out.includes(s)), spareP = () => prs.filter(p => !usedP.includes(p));
  const swapSingle = (at, inn) => { out[at] = inn; };
  const swapPair = (pOut, pIn) => { const i = usedP.indexOf(pOut); usedP[i] = pIn; out = out.map(x => (x === pOut.items[0] ? pIn.items[0] : x === pOut.items[1] ? pIn.items[1] : x)); };
  const isSingle = (x) => !usedP.some(p => p.items.includes(x));
  // action rungs: at least 3 answers of the rung's own family where the pool has them
  if (RULE_FAMS[id]) for (let g = 0; g < n && out.filter(s => isRule(id, s)).length < Math.min(3, n); g++) {
    const inn = spareS().find(s => isRule(id, s)), at = out.findIndex(s => isSingle(s) && !isRule(id, s)); if (!inn || at < 0) break; swapSingle(at, inn);
  }
  const capConst = () => { for (let guard = 0; guard < 3 * n; guard++) {
    const sc = constantScores(out), hi = Object.entries(sc).sort((a, b) => b[1] - a[1]).find(([, k]) => k >= bar); if (!hi) break;
    const f = hi[0], okF = (s) => judge(s, f).ok;
    const ruleN = out.filter(s => isRule(id, s)).length;
    const at = [out.findIndex(s => isSingle(s) && okF(s) && nRight(s) > 1), out.findIndex(s => isSingle(s) && okF(s) && (!RULE_FAMS[id] || !isRule(id, s) || ruleN > 3)), out.findIndex(s => isSingle(s) && okF(s))].find(i => i >= 0);
    const inn = spareS().find(s => !okF(s) && one(s) && !seenX(s)) || spareS().find(s => !okF(s) && one(s)) || spareS().find(s => !okF(s));
    if (at != null && at >= 0 && inn) { swapSingle(at, inn); continue; }
    const pOut = usedP.slice().sort((a, b) => b.items.filter(okF).length - a.items.filter(okF).length)[0], pIn = spareP().sort((a, b) => a.items.filter(okF).length - b.items.filter(okF).length)[0];
    if (pOut && pIn && pIn.items.filter(okF).length < pOut.items.filter(okF).length) { swapPair(pOut, pIn); continue; }
    // two singles carrying f out for a spare pair that carries f at most once (raises the pair share)
    const sAt = out.map((s, i) => [s, i]).filter(([s]) => isSingle(s) && okF(s)).map(([, i]) => i), pp = spareP().find(p => p.items.filter(okF).length <= 1);
    if (sAt.length >= 2 && pp) { const keep = out.filter((_, i) => i !== sAt[0] && i !== sAt[1]); out = [...keep, ...pp.items]; usedP.push(pp); continue; }
    break;
  } };
  capConst();
  if (actMin && actionRung(id)) {
    const need = Math.ceil(actMin * Math.min(n, out.length));
    for (let g = 0; g < n && out.filter(isAct).length < need; g++) {
      const inn = spareS().find(isAct); if (!inn) break;
      const ruleN = out.filter(s => isRule(id, s)).length;
      const at = out.findIndex(s => isSingle(s) && !isAct(s) && (!isRule(id, s) || ruleN > 3)); if (at < 0) break; swapSingle(at, inn);
    }
    capConst();
  }
  return order(out, s => s.id).slice(0, n);
}
// the worked example (B-108: the one item whose answer he sees before answering never comes back in a set): the first clear
// contrast pair of the drill pool, shown side by side with its cue; for rungs without one, a clear drill item
export function examplePair(items, id, drills = null) {
  const d = pools(items, id, drills).drill.filter(x => !x.tableDep), prs = pairsIn(d.filter(x => !x.close));
  const p = prs.sort((a, b) => hash('ex:' + a.id) - hash('ex:' + b.id))[0];
  if (p) { const rule = p.items.find(x => isRule(id, x)) || p.items[0]; return [rule, p.items.find(x => x !== rule)]; }
  const one1 = d.find(x => !x.close && isRule(id, x)) || d[0]; return one1 ? [one1] : [];
}
export const exampleOf = (items, id, drills = null) => examplePair(items, id, drills)[0] || null;
const exIds = (items, id, drills) => new Set(examplePair(items, id, drills).map(x => x.id));
// items usable in a checkpoint: clear and held out of the drills
export const checkpointPool = (items, id, drills = null) => pools(items, id, drills).cp.filter(s => !s.close && !s.tableDep);
// Ladder drill items: never a checkpoint item, never the worked example
export const drillPool = (items, id, drills = null) => { const ex = exIds(items, id, drills); return pools(items, id, drills).drill.filter(s => !ex.has(s.id)); };
// 8 items, deterministic per (rung, attempt); `seen` (item ids from earlier checkpoints) go last so a retry swaps in unseen siblings
export function checkpointItems(items, id, attempt = 0, drills = null, seen = null) {
  return compose(checkpointPool(items, id, drills), id, attempt, CP_N, { avoid: seen, bar: CONST_BAR });
}
// one Ladder drill set of up to 8 (B-036: >= 30% bet/call/raise on the action rungs)
export function drillItems(items, id, drills = null, tries = 0) {
  return compose(drillPool(items, id, drills), id, 'd' + tries, 8, { actMin: 0.3, bar: CONST_BAR });
}
// B-241: a short test-out (6 items, pass at 5) from the checkpoint pool for a rung he already plays well or a floor rung he knows
export function testOutItems(items, id, attempt = 0, drills = null) {
  return compose(checkpointPool(items, id, drills), id, 'to' + attempt, TO_N, { bar: constBar(TO_N) });
}
export function judgeCheckpoint(results, n = CP_N, need = CP_PASS) {
  const k = results.filter(Boolean).length, m = results.length, pass = m >= n && k >= need;
  return { pass, k, n: m, need, reason: pass ? `You got ${k} of ${m} right, over the bar of ${need}.` : `You got ${k} of ${m} right. The bar is ${need} of ${n}.` };
}

// ---------- store (additive key `post` inside pc-club-ladder-v1) ----------
export function loadPost() { const d = load(); const p = d.post && typeof d.post === 'object' ? d.post : {};
  p.done = Array.isArray(p.done) ? p.done : []; p.tries = p.tries || {}; p.best = p.best || {}; p.drills = p.drills || {}; p.sets = p.sets || {}; p.failSet = p.failSet || {}; p.seen = p.seen || {};
  p.checkins = Array.isArray(p.checkins) ? p.checkins : []; d.post = p; return d; }
// GD-66: his record on this rung (help-level.js). An old store has no `help`: start() reads the counts it has. A checkpoint or test-out
// answer had no help and counts too. days = when each item was last on his screen (newest DAYS_KEEP): a spot seen this week is a repeat.
const DAYS_KEEP = 120, REPEAT_DAYS = 7;
const helpRec = (r) => (r ? r.help || helpStart(r) : null);
function noteHelp(r, ok, { helped = false, item = null, day = dayOf() } = {}) {
  const ds = r.days || (r.days = {}), was = item == null ? null : ds[item];
  r.help = helpAdd(helpRec(r), { ok, helped, repeat: was != null && day - was < REPEAT_DAYS });
  if (item != null) { ds[item] = day; const ks = Object.keys(ds); if (ks.length > DAYS_KEEP) ks.sort((a, b) => ds[a] - ds[b]).slice(0, ks.length - DAYS_KEEP).forEach(k => delete ds[k]); }
}
// opts: helped (the worked method was on screen), item (its id), day, proves (false: too close to call, or it depends on the table)
export function noteDrill(id, ok, { proves = true, ...o } = {}) { const d = loadPost(), r = d.post.drills[id] || { n: 0, ok: 0 }; if (proves) noteHelp(r, ok, o); r.n++; if (ok) r.ok++; d.post.drills[id] = r; save(d); return r; }
const noteTest = (p, id, results, items) => { const r = p.drills[id] || (p.drills[id] = { n: 0, ok: 0 }); results.forEach((ok, i) => noteHelp(r, !!ok, { item: items ? items[i] : null })); };
export function noteDrillSet(id) { const d = loadPost(); d.post.sets[id] = (d.post.sets[id] || 0) + 1; save(d); return d.post.sets[id]; }
// B-138 a: after a failed checkpoint the retry waits for a finished new drill set
export function cpReady(id, d = loadPost()) {
  const p = d.post, n = (p.drills[id] || { n: 0 }).n, sets = p.sets[id] || 0;
  if (p.failSet[id] != null) return { ready: sets > p.failSet[id], why: sets > p.failSet[id] ? '' : 'Finish a new drill set first: the retry uses spots you have not seen.' };
  return { ready: n >= DRILL_MIN || sets > 0, why: n >= DRILL_MIN || sets > 0 ? '' : `After ${DRILL_MIN} drills.` };
}
export function recordCheckpoint(id, results, now = Date.now(), itemIds = null) {
  const d = loadPost(), j = judgeCheckpoint(results), p = d.post;
  p.tries[id] = (p.tries[id] || 0) + 1; p.best[id] = Math.max(p.best[id] || 0, j.k); noteTest(p, id, results, itemIds);
  if (itemIds) p.seen[id] = [...new Set([...(p.seen[id] || []), ...itemIds])].slice(-64);
  if (j.pass) { delete p.failSet[id]; if (!p.done.some(x => x.id === id)) p.done.push({ id, at: now, score: j.k, n: j.n }); }
  else p.failSet[id] = p.sets[id] || 0;
  save(d); return { ...j, reason: j.pass ? j.reason : j.reason + ' Do a new drill set for this spot, then try the checkpoint again: it swaps in spots you have not seen.' };
}
export function recordTestOut(id, results, now = Date.now(), itemIds = null) {
  const d = loadPost(), j = judgeCheckpoint(results, TO_N, TO_PASS), p = d.post; noteTest(p, id, results, itemIds);
  if (j.pass && !p.done.some(x => x.id === id)) p.done.push({ id, at: now, score: j.k, n: j.n, testOut: true });
  save(d); return { ...j, reason: j.pass ? `You got ${j.k} of ${j.n}: tested out. The rung counts as passed.` : `You got ${j.k} of ${j.n}; testing out needs ${TO_PASS}. Learn this rung the usual way.` };
}
// stop-loss: a commitment and a check-in, never graded
export const PLEDGE_SIGNS = ['I call to "see it" after losing a big pot', 'I play hands I would fold when calm', 'I want my money back tonight', 'I play faster or angrier'];
export function savePledge({ buyins, signs }, now = Date.now()) {
  const d = loadPost(), p = d.post; p.pledge = { buyins: Math.max(1, Math.min(5, +buyins || 2)), signs: (signs || []).filter(s => PLEDGE_SIGNS.includes(s)), at: now };
  if (!p.done.some(x => x.id === 'club-floor-stop-loss')) p.done.push({ id: 'club-floor-stop-loss', at: now, score: 0, n: 0, pledge: true });
  save(d); return p.pledge;
}
export function checkIn(kept, now = Date.now()) { const d = loadPost(); d.post.checkins.push({ at: now, kept: !!kept }); d.post.checkins = d.post.checkins.slice(-50); save(d); return d.post.checkins; }
export const pledgeOf = (d = loadPost()) => d.post.pledge || null;
// B-241: placement from his own table record. chancesFn(id) -> club-post.js chances(id) ({state: 'closed'|'strong'|'fine'|'open', n}).
// A rung his record says he already plays well (closed, or fine over 10+ chances) is offered a short test-out.
export function playsWell(id, chancesFn) { if (!chancesFn) return false; let c = null; try { c = chancesFn(id); } catch { return false; } return !!c && (c.state === 'closed' || c.state === 'strong' || (c.state === 'fine' && c.n >= 10)); }
export const canTestOut = (row, chancesFn = null) => !!row && row.state !== 'done' && row.kind !== 'pledge' && (row.tier === 'floor' || playsWell(row.id, chancesFn));
// rows in path order: state done | current | locked | optional (a floor rung from stage 3 on). A rung opens when every rung above
// it on the path is passed (or optional).
export function state(lessons, d = loadPost(), stage = STAGE) {
  const rk = rank(lessons, PATH_IDS), done = new Set(d.post.done.map(x => x.id)), free = floorFree(stage);
  let open = true;
  return rk.map((r, i) => { const dn = done.has(r.id), opt = !dn && free && r.tier === 'floor';
    const st = dn ? 'done' : opt ? 'optional' : open ? 'current' : 'locked'; if (!dn && !opt) open = false;
    const rec = d.post.done.find(x => x.id === r.id);
    return { ...r, index: i + 1, state: st, locked: st === 'locked', testedOut: !!(rec && rec.testOut), tries: d.post.tries[r.id] || 0, best: d.post.best[r.id] || 0, drills: d.post.drills[r.id] || { n: 0, ok: 0 }, needs: RUNGS[r.id].needs }; });
}
export const offPathRows = (lessons) => rank(lessons).filter(r => OFF_PATH[r.id]).map(r => ({ ...r, off: OFF_PATH[r.id] }));
// the help he sees before he answers a drill on this rung ('full' | 'mid' | 'min'); also: his Drills / Today record on the same leak
export const helpRecOf = (id, d = loadPost()) => helpRec(d.post.drills[id]);
export const fadeOf = (id, ...also) => helpLevel(helpRecOf(id), ...also);
// A leak set for the Drills/Today flow (W2-SESSIONS js/club-post-drills.js planSession composes those; hand-off): the same
// composer over the leak's Ladder drill pool, so a leak set holds contrast pairs (>= 40%) and no constant answer reaches 5 of 8.
// Off-path leaks (mw-cbet) have no honest set yet: [] (the caller falls back to its own plan).
export function leakSet(items, drills, leakId, seed = 0, n = 8) {
  if (!RUNGS[leakId] || OFF_PATH[leakId]) return [];
  return compose(drillPool(items, leakId, drills), leakId, 'leak:' + seed, n, { actMin: 0.3, bar: CONST_BAR });
}
