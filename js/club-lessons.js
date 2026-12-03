// ClubWPT exploit lessons (CLUBWPT §D5): six rungs priced in BB against the pool model (data/club-lessons.json, built by
// tools/club-lessons.js), each with one idea, one worked example and drills. Pure module (no DOM) so node tests import it.
// Every drill answer is "vs this table" (the lesson rule, a best response to the pool model); "Balanced" sits beside it
// where a balanced answer is stated (from general solver theory, NOT a computed 8-seat solve: marked "approximate").
// Progress store pc-club-ladder-v1 is separate from the 6-max ladder (pc-ladder-v1) and rides along in "Back up my play".
export const KEY = 'pc-club-ladder-v1';

// drill: {spot, hand, opts, table (index), balanced (index or null), balancedNote, why}
export const LESSONS = {
  'iso-raise': {
    name: 'Raise bigger against limpers',
    idea: 'Limpers call cheaply and often. Raise to 3 BB plus 1 BB for each limper when you act after them, and a bit more (4 BB plus 1 per limper) from the blinds, so you build a pot where you have the best hand and the best position.',
    example: { spot: 'You are on the button with A♠J♦. Two players limp.', answer: 'Raise to 5 BB (3 BB + 1 BB for each of the 2 limpers).', why: 'The limpers call too much to be pushed out, so a bigger raise makes the pot larger when you are ahead. A flat 2.5 BB raise gives them cheap odds to catch up.' },
    drills: [
      { spot: 'Button, A♠J♦. One player limps. How much do you raise to?', opts: ['Fold', 'Call 1 BB', 'Raise to 2.5 BB', 'Raise to 4 BB'], table: 3, balanced: 3, balancedNote: 'Close to the same size; sizes above 3 BB are used against limpers in solved limp trees', why: '3 BB plus 1 BB for the one limper is 4 BB.' },
      { spot: 'Cutoff, K♥Q♥. Three players limp. How much do you raise to?', opts: ['Call 1 BB', 'Raise to 3 BB', 'Raise to 6 BB', 'Raise to 12 BB'], table: 2, balanced: 2, balancedNote: 'Sizes grow with the number of limpers', why: '3 BB plus 3 limpers is 6 BB: big enough to play for, small enough that they still call.' },
      { spot: 'Big blind, Q♠Q♣. Two players limp and the small blind completes. You may raise. How much?', opts: ['Check', 'Raise to 4 BB', 'Raise to 7 BB', 'Raise to 20 BB'], table: 2, balanced: 2, balancedNote: 'Out-of-position raises are larger', why: 'From the blinds you are out of position after the flop, so go bigger: 4 BB plus 3 limpers is 7 BB.' },
      { spot: 'Hijack, 9♦8♦. Nobody has limped and it is folded to you. How much do you raise to?', opts: ['Fold', 'Raise to 2.5 BB', 'Raise to 5 BB', 'Raise to 8 BB'], table: 1, balanced: 1, balancedNote: 'A normal open', why: 'No limpers, so no extra: 3 BB (about 2.5 to 3 BB) is the normal open.' },
    ],
  },
  'value-3bet': {
    name: 'Re-raise strong hands against fish',
    idea: 'Weak players call raises with too many hands and then pay off. With a strong hand (tens or better, or ace-king) re-raise instead of calling: three times the raise in position, four times out of position. They call anyway, and you win a bigger pot.',
    example: { spot: 'A loose player opens to 3 BB. You are on the button with Q♠Q♦.', answer: 'Re-raise to 9 BB.', why: 'They call a re-raise with weak hands, so your queens earn more in a bigger pot. Just calling lets them see the flop cheaply and keeps the pot small.' },
    drills: [
      { spot: 'A loose player opens to 3 BB from the cutoff. You are on the button with K♠K♦.', opts: ['Fold', 'Call 3 BB', 'Raise to 9 BB'], table: 2, balanced: 2, balancedNote: 'Kings are nearly always a re-raise', why: 'Kings against a player who calls too much: build the pot now.' },
      { spot: 'A loose player opens to 3 BB. You are in the big blind with A♥K♣.', opts: ['Fold', 'Call 2 BB more', 'Raise to 12 BB'], table: 2, balanced: null, balancedNote: 'Balanced mixes call and re-raise with ace-king', why: 'Out of position you re-raise bigger (4 times): that keeps the pot yours and keeps weak hands paying.' },
      { spot: 'A loose player opens to 3 BB. You are on the button with 7♣7♦.', opts: ['Fold', 'Call 3 BB', 'Raise to 9 BB'], table: 1, balanced: 1, balancedNote: 'Sevens are a call or fold, not a value re-raise', why: 'Sevens are not strong enough to re-raise for value. Call and hope for a set; this rung is about the strong hands.' },
      { spot: 'A loose player opens to 4 BB. You are on the button with T♠T♦.', opts: ['Fold', 'Call 4 BB', 'Raise to 12 BB'], table: 2, balanced: 1, balancedNote: 'Balanced often just calls with tens', why: 'Against a loose opener tens are far ahead of the calling range, so re-raise.' },
    ],
  },
  'multiway-cbet': {
    name: 'Check more flops when several players are in',
    idea: 'When you raised before the flop and two or more players saw it, the chance that nobody has anything is small, and weak players call. Bet half pot only with a strong hand, and check the rest. A bet with nothing in a three-way pot mostly just loses chips.',
    example: { spot: 'You raised from the cutoff and two players called. The flop is 9♠5♦2♣ and you hold A♥Q♦.', answer: 'Check.', why: 'Two players call along, so one of them often has a nine or a pair. Your ace-high wins a showdown cheaply if you check, and loses a lot if you bet and get called.' },
    drills: [
      { spot: 'You raised and two players called. Flop 9♠5♦2♣, you hold A♥Q♦. Checked to you.', opts: ['Check', 'Bet half pot'], table: 0, balanced: 0, balancedNote: 'Balanced also checks most hands in multiway pots', why: 'Ace-high with two callers: a bet rarely folds out both.' },
      { spot: 'You raised and two players called. Flop K♠7♦2♣, you hold K♥J♦. Checked to you.', opts: ['Check', 'Bet half pot'], table: 1, balanced: 1, balancedNote: 'Top pair is a bet', why: 'Top pair is a strong hand against callers who pay off. Bet it.' },
      { spot: 'You raised and three players called. Flop J♥8♠3♦, you hold 6♠5♠. Checked to you.', opts: ['Check', 'Bet half pot'], table: 0, balanced: 0, balancedNote: 'Balanced checks this', why: 'A weak draw against three opponents: take the free card.' },
      { spot: 'You raised and two players called. Flop Q♦Q♣4♥, you hold A♣A♥. Checked to you.', opts: ['Check', 'Bet half pot'], table: 1, balanced: null, balancedNote: 'Balanced mixes betting and checking with the strongest hands on dry boards', why: 'A strong hand wants money from callers. Bet.' },
    ],
  },
  'thin-value': {
    name: 'Bet thin for value on the river',
    idea: 'Weak players call river bets with second pair and ace-high. A decent but not great made hand, heads-up on the river, should bet about a third to half pot instead of checking and hoping to win at showdown.',
    example: { spot: 'River, heads-up. Board K♠8♦4♣2♥6♠. You hold K♦9♦. Checked to you.', answer: 'Bet about 40% of the pot.', why: 'Worse kings and eights call a small bet from this kind of player. Checking wins the same pot but never gets the extra bet.' },
    drills: [
      { spot: 'River, heads-up. Board K♠8♦4♣2♥6♠. You hold K♦9♦. Checked to you.', opts: ['Check', 'Bet 40% pot'], table: 1, balanced: 1, balancedNote: 'Balanced bets a small amount with part of this range', why: 'Weaker kings and eights call. Bet small.' },
      { spot: 'River, heads-up. Board Q♥T♠5♦3♣2♠. You hold Q♣7♣. Checked to you.', opts: ['Check', 'Bet 40% pot'], table: 1, balanced: 0, balancedNote: 'Balanced checks this more often than not', why: 'Queens are good enough: tens and worse queens call a small bet from a weak player.' },
      { spot: 'River, heads-up. Board A♠9♦8♣4♥2♦. You hold 5♠5♦. Checked to you.', opts: ['Check', 'Bet 40% pot'], table: 0, balanced: 0, balancedNote: 'Pocket fives are a showdown hand', why: 'Fives only lose to better hands and beat only bluffs and nothing; nothing worse calls. Check.' },
      { spot: 'River, heads-up. Board J♣7♦4♠2♥9♣. You hold J♥8♥. Checked to you.', opts: ['Check', 'Bet 40% pot'], table: 1, balanced: 1, balancedNote: 'Top pair is a small bet', why: 'Top pair with a weaker kicker still beats what weak players call with. Bet small.' },
    ],
  },
  'fold-river': {
    name: 'Fold medium hands to passive big river bets',
    idea: 'A passive player who bets big on the river, or raises, almost always has a strong hand: they do not bluff. Your medium hand (one pair, even a good one) mostly loses here. Fold it. Calling "to keep them honest" costs you the whole bet again and again.',
    example: { spot: 'River. Board K♠8♦4♣2♥6♠. You hold K♦9♦. A very passive player bets 80% pot.', answer: 'Fold (this player does not bluff).', why: 'Against a player who rarely bluffs, a big river bet is two pair, a set or a better king. Your hand beats only the bluffs they almost never make.' },
    drills: [
      { spot: 'River. Board A♠8♦4♣2♥6♠. You hold A♦9♦. A passive player bets 80% pot.', opts: ['Fold', 'Call'], table: 0, balanced: 1, balancedNote: 'Balanced calls often enough that bluffs cannot profit, but this player does not bluff', why: 'Passive and big: they have you beat much more often than not.' },
      { spot: 'River. Board Q♥T♠5♦3♣2♠. You hold Q♣J♣. A passive player bets 90% pot.', opts: ['Fold', 'Call'], table: 0, balanced: 1, balancedNote: 'Balanced calls this some of the time', why: 'Top pair is a medium hand on the river against a big bet from a player who bets only when strong.' },
      { spot: 'River. Board 9♣9♦4♠2♥6♠. You hold A♠9♥. A passive player raises your bet to 3 times its size.', opts: ['Fold', 'Call'], table: 1, balanced: 1, balancedNote: 'Trip nines is strong', why: 'Three of a kind beats nearly all of what they raise with. This is a call, not a fold.' },
      { spot: 'River. Board K♠8♦4♣2♥6♠. You hold 8♥8♠. A very passive player raises you.', opts: ['Fold', 'Call'], table: 1, balanced: 1, balancedNote: 'A set is a call or a raise', why: 'A set of eights beats nearly everything but a few better hands. Call.' },
    ],
  },
  'fewer-bluffs': {
    name: 'Do not bluff stations',
    idea: 'A calling station does not fold. A bluff needs the other player to fold; here it just throws chips away. With nothing, check and give up, and keep the bluffs for players who fold. Take your value from them with real hands instead.',
    example: { spot: 'River, heads-up against a player who calls everything. You hold 7♠6♠ on K♦T♥2♣3♠9♦, no pair. Checked to you.', answer: 'Check.', why: 'They call with any pair or ace-high, so a bet loses its chips most of the time. A check keeps the chips.' },
    drills: [
      { spot: 'River, heads-up against a calling station. You have missed your draw: 7♠6♠ on K♦T♥2♣3♠9♦. Checked to you.', opts: ['Check', 'Bet 60% pot'], table: 0, balanced: 1, balancedNote: 'Balanced bluffs with some missed draws', why: 'Stations do not fold, so the bluff has no chance to work.' },
      { spot: 'River, heads-up against a tight player who folds a lot. You hold 7♠6♠ on K♦T♥2♣3♠9♦. Checked to you.', opts: ['Check', 'Bet 60% pot'], table: 1, balanced: 1, balancedNote: 'A normal bluff spot', why: 'This player folds. Bluffs are for players like this.' },
      { spot: 'River, heads-up against a calling station. You hold A♥A♠ on 9♦6♥3♣2♠J♦. Checked to you.', opts: ['Check', 'Bet 60% pot'], table: 1, balanced: 1, balancedNote: 'Aces are a value bet', why: 'Not a bluff: aces are the best hand and a station calls. Bet.' },
      { spot: 'River, heads-up against a calling station. You hold J♠T♠ on A♥8♦4♣2♠3♦. Checked to you.', opts: ['Check', 'Bet 60% pot'], table: 0, balanced: 1, balancedNote: 'Balanced bluffs with some of these hands', why: 'Jack-high does not beat a station\'s pair and a station does not fold. Check.' },
    ],
  },
};
export const IDS = Object.keys(LESSONS);
export const rungId = (id) => 'club-' + id;

// ---------- ranking ----------
// data: parsed data/club-lessons.json. Ranked by BB per 100 spots (highest first); lessons with no data go last in the
// built-in order. Returns [{id, name, bb, ci, n}]
export function rank(data) {
  const by = {}; for (const r of (data && data.lessons) || []) by[r.id] = r;
  return IDS.map((id, i) => ({ id, name: LESSONS[id].name, bb: by[id] ? by[id].bbPer100 : null, ci: by[id] ? by[id].ci95 : null, n: by[id] ? by[id].n : 0, i }))
    .sort((a, b) => (b.bb ?? -1e9) - (a.bb ?? -1e9) || a.i - b.i);
}

// ---------- leak -> lesson ----------
// a ClubWPT leak key "<where>|<dir>" (history.leakOf) -> the lesson that trains it, or null
export function lessonOfLeak(key) {
  const [where, dir] = String(key || '').split('|');
  let m;
  if (/ first in$/.test(where)) return 'iso-raise';
  if (/ vs open$/.test(where) || / vs 3-bet$/.test(where)) return 'value-3bet';
  if ((m = /^(flop|turn|river) (facing a bet|acting first|checked to|first to act)$/.exec(where))) {
    if (m[2] === 'facing a bet') return m[1] === 'river' ? 'fold-river' : null;
    if (m[1] === 'flop') return 'multiway-cbet';
    if (m[1] === 'river') return /less-raise|less-bet/.test(dir || '') ? 'fewer-bluffs' : 'thin-value';
  }
  return null;
}
// The lesson Today/Drills aim at: the top ClubWPT leak's lesson; with no leak (or an unmapped one), the best-paying lesson.
export function focusLesson(topLeakKey, data) {
  const l = lessonOfLeak(topLeakKey);
  return { id: l || rank(data)[0].id, fromLeak: !!l };
}
// Session plan: n items; round(share * n) from the focus lesson (share default 0.7), the rest interleaved from the
// others (round robin by rank). rng: () => [0,1) for the order of items inside the list.
export function planItems(focusId, n, data, rng = Math.random, share = 0.7) {
  const k = Math.max(Math.ceil(n * 0.5), Math.round(n * share)); // never fewer than half
  const others = rank(data).map(r => r.id).filter(id => id !== focusId);
  const ids = [];
  for (let i = 0; i < n; i++) ids.push(i < k ? focusId : others[(i - k) % others.length]);
  // shuffle, then make sure no two identical in a row where possible (interleaving)
  for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  const used = {};
  return ids.map(id => {
    const bank = LESSONS[id].drills;
    if (used[id] === undefined) used[id] = Math.floor(rng() * bank.length);
    const idx = used[id]++ % bank.length;
    return { lesson: id, drill: idx, focus: id === focusId };
  });
}

// ---------- store ----------
const mem = {};
const ls = () => { try { return globalThis.localStorage || null; } catch { return null; } };
export function load() {
  const s = ls(); let raw = null;
  try { raw = s ? JSON.parse(s.getItem(KEY)) : mem.v || null; } catch { raw = null; }
  const d = raw && typeof raw === 'object' && raw.v === 1 ? raw : { v: 1 };
  d.drills = d.drills && typeof d.drills === 'object' ? d.drills : {}; // id -> {n, ok}
  d.sessions = Array.isArray(d.sessions) ? d.sessions : [];
  return d;
}
export function save(d) { const s = ls(); if (s) { try { s.setItem(KEY, JSON.stringify(d)); } catch { /* full */ } } else mem.v = JSON.parse(JSON.stringify(d)); }
export function noteDrill(id, ok) { const d = load(), r = d.drills[id] || { n: 0, ok: 0 }; r.n++; if (ok) r.ok++; d.drills[id] = r; save(d); return r; }
export function noteSession(kind, items) { const d = load(); d.sessions.push({ at: Date.now(), kind, items }); d.sessions = d.sessions.slice(-30); save(d); }
