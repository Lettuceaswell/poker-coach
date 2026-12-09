// ClubWPT postflop Ladder (run 8): six rungs for loose games, ranked by what each is worth in BB against the pool model
// (data/club-post-lessons.json, tools/club-post-lessons.js paired sim). A rung = one idea, a worked example from the pool
// best-response engine (numbers per option in BB, data/club-post-items.json), fading drills, and a checkpoint of 8 unassisted
// items (pass at 6) that opens the next rung (mastery learning, Bloom 1968; retrieval practice, Roediger & Karpicke 2006).
// Pure module (no DOM). Progress lives in the existing store pc-club-ladder-v1 under the additive key `post`
// ({done:[{id,at,score,n}], tries:{id:n}, best:{id:k}, drills:{id:{n,ok}}}); nothing existing changes meaning.
import { load, save } from './club-lessons.js';
import { gradeOptions } from './br-view.js';
import { untrustedPick, keepSpot } from './trust-gate.js';
export const CP_N = 8, CP_PASS = 6, DRILL_MIN = 4;
// B-125 a (HEAL W1-LADDER): no constant answer may reach CP_PASS - 1; compose swaps until every constant scores under CONST_BAR
export const CONST_BAR = CP_PASS - 1;
export const POST_IDS = ['club-post-fold-river', 'club-post-no-bluff-station', 'club-post-thin-value', 'club-post-mw-cbet', 'club-post-call-maniac', 'club-post-pot-control'];
// the answer families the rung teaches (fold | check | call | bet | raise)
export const RULE_FAMS = { 'club-post-fold-river': ['fold'], 'club-post-no-bluff-station': ['check'], 'club-post-thin-value': ['bet'], 'club-post-mw-cbet': ['check'], 'club-post-call-maniac': ['call', 'raise'], 'club-post-pot-control': ['call', 'fold'] };
const isRule = (id, it) => RULE_FAMS[id].includes(fam(it.pick));

const fam = (k) => String(k).split(':')[0];
export const RUNGS = {
  'club-post-fold-river': { name: 'Fold medium hands to big river bets from passive players',
    idea: 'A loose, passive player who bets big on the river almost always has a real hand: they do not bluff. Fold one pair, even top pair with a weak kicker, or a pair that only makes two pair with the board. On a paired board, "two pair" that uses the board\'s pair is really one pair: fold it too. Calling "to keep them honest" pays the whole bet again and again. Sets and two pair made with both your cards still call, and the best possible hand raises.',
    hint: 'Does this player bluff? What can they beat with a bet this size?', steps: ['Is the bettor passive and loose, so a big bet means a real hand?', 'Is your hand one pair (even top pair with a weak kicker), or two pair only because the board is paired?', 'Then fold. Call with sets and two pair made with both your cards; raise the best possible hand.'], brief: 'Passive player, big river bet: fold one pair, call sets and real two pair, raise the nuts.',
    bal: 'calls often enough that bluffs cannot profit, but this player rarely bluffs' },
  'club-post-no-bluff-station': { name: 'Do not bluff calling stations',
    idea: 'A calling station who has already called your bets will not fold on the river. A bluff needs a fold. With nothing, check and give up; take their chips with real hands instead.',
    hint: 'Has this player folded to you in this hand? What does a bet need from them?', steps: ['Has the other player called your bets so far?', 'Do you hold nothing that wins a showdown?', 'Then check. Bet only hands that win when called.'], brief: 'Called twice and you have nothing: check, do not bluff.',
    bal: 'bluffs with some missed draws here, but a station does not fold enough for that to pay' },
  'club-post-thin-value': { name: 'Bet thin for value on the river',
    idea: 'Loose players call river bets with second pair and ace-high. A decent made hand, heads-up on the river after a checked-down hand, should bet instead of checking and hoping to win at showdown.',
    hint: 'What worse hands call this bet? Does checking win more?', steps: ['Is it checked to you on the river, heads-up?', 'Do you hold a pair that beats what a loose player calls with?', 'Then bet, and size up against players who call too much. Weak hands that cannot win when called should check.'], brief: 'Checked to you, decent pair, heads-up: bet; bigger against stations.',
    bal: 'bets a small amount with part of this range' },
  'club-post-mw-cbet': { name: 'Check more flops when several players are in',
    idea: 'You raised and two or three players called. Someone usually has a pair or a draw, and loose players do not fold. Bet when you have a strong hand or a strong draw; check the rest.',
    hint: 'How many players can call? What do you beat if they all check back?', steps: ['Count the players: two or more behind means someone has something.', 'Is your hand strong, or a big draw?', 'Strong: bet. Ace-high, small pairs and weak draws: check.'], brief: 'Several callers: bet strong hands, check the rest.',
    bal: 'also checks most hands in multiway pots' },
  'club-post-call-maniac': { name: 'Call down against maniacs',
    idea: 'A maniac bets with almost anything, so a bet from them says little. Folding your medium hands to every bet hands them the pot. Call with one pair and the better ace-highs; fold only the hands that cannot win.',
    hint: 'Does a maniac bet with hands you beat? Could your hand win a showdown?', steps: ['Is the bettor a maniac who bets with weak hands too?', 'Can your hand beat their weak bets, as a pair or ace-high with a good kicker?', 'Call. Fold hands with no showdown value.'], brief: 'Maniac bets are wide: call with showdown value.',
    bal: 'defends often enough that bets with weak hands cannot profit' },
  'club-post-pot-control': { name: 'Weak one pair, several players: call or fold, do not raise',
    idea: 'A weak one pair (second or third pair, a low pair) against two or three loose players is rarely the best hand once someone bets. Do not bet it big and do not raise it: that folds out the hands you beat and keeps the ones that beat you. Check or call small, and fold to a big bet. Top pair with a good kicker or an overpair is different: against loose callers it is worth a raise.',
    hint: 'Who calls a raise with a worse hand? Who raises back?', steps: ['Count the players: more players means a stronger hand behind the bet.', 'Is your pair top pair with a good kicker or better, or weaker?', 'Weak pair: check, call a small bet, fold to a big one. Strong pair: raise for value.'], brief: 'Weak pair, several players: call or fold, do not raise.',
    bal: 'raises very little with one pair in multiway pots' },
};

// ---------- data ----------
// lessons: data/club-post-lessons.json; items: data/club-post-items.json
export function rank(lessons) {
  const by = {}; for (const r of (lessons && lessons.lessons) || []) by[r.id] = r;
  return POST_IDS.map((id, i) => ({ id, name: RUNGS[id].name, bb: by[id] ? by[id].bbPer100Spots : null, ci: by[id] ? by[id].ci95 : null, n: by[id] ? by[id].n : 0, hands: by[id] ? by[id].hands : 0, i }))
    .sort((a, b) => (b.bb ?? -1e9) - (a.bb ?? -1e9) || a.i - b.i);
}
export const itemsOf = (items, id) => ((items && items.spots) || []).filter(s => s.rung === id);
// the pick's family key: 'fold' | 'check' | 'call' | 'bet' | 'raise'
export const pickFam = (it) => fam(it.pick);
const GL = { s: '\u2660', h: '\u2665', d: '\u2666', c: '\u2663' };
const prettyCards = (a) => a.map(c => (c[0] === 'T' ? '10' : c[0]) + GL[c[1]]).join(' ');
// a spot of data/postflop-club-drills.json (HOOKS shape) as a ladder item: best-paying size per family, pick = best family
export function fromDrill(sp) {
  const best = {}; for (const o of sp.opts) { const f = fam(o.key); if (!best[f] || o.bb > best[f].bb) best[f] = o; }
  const opts = ['fold', 'check', 'call', 'bet', 'raise'].filter(f => best[f]).map(f => best[f]);
  const sorted = opts.slice().sort((a, b) => b.bb - a.bb), gap = sorted.length > 1 ? sorted[0].bb - sorted[1].bb : 99;
  return { id: 'drill:' + sp.id, rung: sp.leak, street: sp.street, nPlayers: sp.nPlayers, board: prettyCards(sp.board), hand: prettyCards(sp.hand), pot: sp.pot, toCall: sp.toCall, line: sp.line, reads: sp.reads,
    opts: opts.map(o => ({ key: o.key, label: o.label, bb: o.bb, lo: o.lo, hi: o.hi })), pick: sorted[0].key, close: gap <= 0.5, gap, fromDrills: true };
}
// worked example: a clear spot of the rung's DRILL side (never a checkpoint item): a heads-up library spot from
// data/postflop-club-drills.json when it has one that teaches the rung, else a built drill-side item
export function exampleOf(items, id, drills = null) {
  const d = pools(items, id, drills).drill.filter(x => !x.close && isRule(id, x));
  return d.find(x => x.fromDrills && x.nPlayers === 2) || d.find(x => x.fromDrills) || d[0] || pools(items, id, drills).drill[0] || null;
}
// grade a chosen family key against an item with the one shared rule (br-view.js gradeOptions, B-003): the CHOSEN option vs the pick.
// -> {ok: right (green: the pick, or a 'good' option), tier: 'best'|'good'|'close'|'mistake', mistake, close: chosen overlaps the pick, lossBB}
// B-004: tier 'close' (overlaps but costs >= 1 BB) is amber, never green, so it is not ok (not "Right") and not a mistake either.
export function judge(it, chosenKey) {
  const pick = it.opts.find(o => o.key === it.pick), ch = it.opts.find(o => o.key === chosenKey) || it.opts.find(o => fam(o.key) === fam(chosenKey));
  if (!pick || !ch) return { ok: false, tier: null, mistake: false, close: false, lossBB: 0 };
  const g = gradeOptions(pick, ch);
  return { ok: g.tier === 'best' || g.tier === 'good', tier: g.tier, mistake: g.mistake, close: g.close, lossBB: g.lossBB };
}
const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); return (h ^ (h >>> 16)) >>> 0; };
// B-071: every option within half a BB: teaches nothing, never in a drill set or a checkpoint
export const isFlat = (it) => { const b = (it.opts || []).map(o => o.bb); return b.length >= 2 && Math.max(...b) - Math.min(...b) <= 0.5; };
// B-030 b: the Ladder keeps an item when the trust gate keeps it, or when its pick does not come from the table model at all:
// src 'equity' items are priced by counting the bettor's hands (tools/build-club-post-items.js runEquityItem), so the gate's
// reason (the model's call/raise claims failed the research check) does not apply to them.
export const ladderKeep = (s) => s.src === 'equity' || keepSpot(s); // trust-gate.js keepSpot: also the baked withheld / bluffVsStation marks (W1-WIRE)
// B-030 b / HEAL W1-LADDER: checkpoint items are held out of the drills. Per rung, every served candidate (trust gate kept, not flat):
//   the built items, the rung's harvested spots from data/postflop-club-drills.json (fromDrill) and the contrast answers borrowed
//   from a neighbour rung of the same shape (CONTRAST_FROM). The clear ones split by a fixed hash: about half of the rule answers
//   (at most CP_RULE) and half of the contrast answers (at most CP_NO) go to the checkpoint pool, the rest to the drill pool.
//   Equity items keep their own pool ('cp' | 'drill'); close items only ever drill. No item is in both pools.
const CP_RULE = 7, CP_NO = 6;
// contrast answers a rung may borrow from a neighbour rung of the same spot shape (heads-up river checked to you: value bet vs give
// up; multiway flop: check vs bet), where its own items have too few (thin value had one clear Check, so always-Bet passed)
export const CONTRAST_FROM = { 'club-post-thin-value': { from: ['club-post-no-bluff-station'], fams: ['check'] }, 'club-post-no-bluff-station': { from: ['club-post-thin-value'], fams: ['bet'] }, 'club-post-mw-cbet': { from: ['club-post-pot-control'], fams: ['bet'] } };
const borrowOk = (id, s) => !!CONTRAST_FROM[id] && CONTRAST_FROM[id].fams.includes(fam(s.pick));
const ACT = new Set(['bet', 'call', 'raise']);
const isAct = (it) => ACT.has(fam(it.pick));
const libOf = (drills, id) => drills && Array.isArray(drills.spots)
  ? drills.spots.filter(x => x.leak === id && x.opts && x.opts.length >= 2 && keepSpot(x)).map(fromDrill).filter(x => !isFlat(x)) : [];
export function pools(items, id, drills = null) {
  const sh = (a) => a.map(x => [hash('split:' + x.id), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const own = itemsOf(items, id).filter(s => ladderKeep(s) && !isFlat(s));
  const eqCp = own.filter(s => s.src === 'equity' && s.pool === 'cp'), eqDr = own.filter(s => s.src === 'equity' && s.pool !== 'cp');
  const mine = [...own.filter(s => s.src !== 'equity'), ...libOf(drills, id)];
  const from = (CONTRAST_FROM[id] || {}).from || [];
  const borrowed = [...from.flatMap(o => itemsOf(items, o)).filter(s => ladderKeep(s) && !isFlat(s) && s.src !== 'equity'), ...from.flatMap(o => libOf(drills, o))]
    .filter(s => !s.close && borrowOk(id, s));
  // B-125 a: a checkpoint item has ONE right family (an item where two families grade Right counts for two constant answers)
  const one = (s) => s.opts.filter(o => judge(s, o.key).ok).length === 1;
  const yes = sh(mine.filter(s => !s.close && one(s) && isRule(id, s))), no = sh([...mine.filter(s => !s.close && one(s) && !isRule(id, s)), ...borrowed.filter(one)]);
  const take = (a, have, cap) => a.slice(0, Math.max(0, Math.min(cap - have, Math.ceil(a.length / 2))));
  const cpYes = take(yes, eqCp.filter(s => isRule(id, s)).length, CP_RULE), cpNo = take(no, eqCp.filter(s => !isRule(id, s)).length, CP_NO);
  const cp = [...eqCp, ...cpYes, ...cpNo], inCp = new Set(cp.map(s => s.id));
  const seen = new Set(), drill = [];
  for (const s of [...mine, ...eqDr, ...borrowed]) if (!inCp.has(s.id) && !seen.has(s.id)) { seen.add(s.id); drill.push(s); }
  return { cp, drill };
}
// HEAL W1-LADDER (B-116 / B-243 a): a rung that cannot get enough honest items from the current model leaves the path: it is not
// listed as a step, not counted in "every rung", and never graded. tools/heal/ladder-constant-test.js proves each one still fails
// the checkpoint rules, so it comes back (delete its line here) as soon as more spots are priced.
// mw-cbet: the trust gate withholds every multiway flop bet, so its contrast answer ("bet your strong hands") is never graded and
// "always check" would pass any checkpoint.
// call-maniac (B-243 a, overseer 2026-12-09): its simulated value does not clear 0 (-524 +-586 BB per 100 spots after the W1 re-price).
export const OFF_PATH = { 'club-post-mw-cbet': 'Coming back after more spots are priced. Betting with several players in is not graded yet, so a checkpoint here would pass by always checking.',
  'club-post-call-maniac': 'Coming back after more spots are priced. Our simulation cannot yet show that calling down maniacs wins, so it is not taught or graded for now.' };
// why each rung is off: 'items' = too few honest items (the test proves it still fails the checkpoint rules); 'value' = sim value does not clear 0
export const OFF_WHY = { 'club-post-mw-cbet': 'items', 'club-post-call-maniac': 'value' };
// an on-path rung whose 95% range still reaches 0 or below is shown as unproven (B-243: never sold as a proven win)
export const unproven = (r) => r && r.bb != null && r.ci != null && r.bb - r.ci <= 0;
export const UNPROVEN_WORDS = "Unproven: our simulation can't yet show it wins.";
export const PATH_IDS = POST_IDS.filter(id => !OFF_PATH[id]);
// items usable in a checkpoint: clear and held out of the drills
export const checkpointPool = (items, id, drills = null) => pools(items, id, drills).cp.filter(s => !s.close);
// Ladder drill items for a rung: never a checkpoint item; the rung's library spots and borrowed contrast join (clear, not flat)
export const drillPool = (items, id, drills = null) => pools(items, id, drills).drill;
// what a constant policy (always the same family) scores on a set: {fam: k}. Families the items offer only.
export function constantScores(set) {
  const fams = new Set(); for (const it of set) for (const o of it.opts) fams.add(fam(o.key));
  const out = {}; for (const f of fams) out[f] = set.filter(it => judge(it, f).ok).length;
  return out;
}
// n items, deterministic per (rung, seed): at least 3 whose answer is the rung's and nNo contrast answers where available, then
// no constant policy (always Fold, always Call ...) may reach `bar`: a rule item that policy gets right is swapped for a contrast item
function compose(pool, id, seed, n, nNo0, bar, actMin = 0) {
  const sh = (a) => a.map(x => [hash(seed + ':' + x.id), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const nRight = (s) => s.opts.filter(o => judge(s, o.key).ok).length, oneFirst = (a) => [...a.filter(s => nRight(s) === 1), ...a.filter(s => nRight(s) !== 1)]; // B-125 a
  const yes = oneFirst(sh(pool.filter(s => isRule(id, s)))), no0 = oneFirst(sh(pool.filter(s => !isRule(id, s)))), no = [...no0.filter(isAct), ...no0.filter(s => !isAct(s))];
  const nNo = Math.min(no.length, nNo0), nYes = Math.min(yes.length, n - nNo);
  const out = [...yes.slice(0, nYes), ...no.slice(0, n - nYes)];
  const spareNo = no.filter(s => !out.includes(s)), spareYes = yes.filter(s => !out.includes(s));
  const capConst = () => { for (let guard = 0; guard < 2 * n; guard++) {
    const sc = constantScores(out), hi = Object.entries(sc).find(([, k]) => k >= bar); if (!hi) break;
    const f = hi[0], i0 = out.findIndex(it => judge(it, f).ok && nRight(it) > 1), i = i0 >= 0 ? i0 : out.findIndex(it => judge(it, f).ok && isRule(id, it)), j = out.findIndex(it => judge(it, f).ok);
    const swapIn = spareNo.find(s => !judge(s, f).ok && nRight(s) === 1) || spareYes.find(s => !judge(s, f).ok && nRight(s) === 1) || spareNo.find(s => !judge(s, f).ok) || spareYes.find(s => !judge(s, f).ok);
    const at = i >= 0 ? i : j; if (at < 0 || !swapIn) break;
    out[at] = swapIn; if (spareNo.includes(swapIn)) spareNo.splice(spareNo.indexOf(swapIn), 1); if (spareYes.includes(swapIn)) spareYes.splice(spareYes.indexOf(swapIn), 1);
  } };
  capConst();
  // B-036: at least actMin bet/call/raise answers where the pool has them (a passive item beyond the first 3 rule items gives way)
  const need = Math.ceil(actMin * Math.min(n, out.length));
  for (let guard = 0; guard < n && out.filter(isAct).length < need; guard++) {
    const inn = [...spareYes, ...spareNo].find(isAct); if (!inn) break;
    const ruleN = out.filter(s => isRule(id, s)).length;
    const at = out.findIndex(s => !isAct(s) && (!isRule(id, s) || ruleN > 3)); if (at < 0) break;
    out[at] = inn; for (const a of [spareYes, spareNo]) if (a.includes(inn)) a.splice(a.indexOf(inn), 1);
  }
  capConst(); // the act swaps may raise a constant again
  return sh(out).slice(0, n);
}
// 8 items, deterministic per (rung, attempt): at least 3 whose answer is the rung's, at least 2 contrast answers where available,
// and no constant answer passes (B-030: tapping Fold every time no longer clears rung 1)
export function checkpointItems(items, id, attempt = 0, drills = null) {
  return compose(checkpointPool(items, id, drills), id, attempt, CP_N, Math.max(2, Math.round(CP_N * 0.4)), CONST_BAR); // B-125 a: best constant <= bar - 2
}
// one Ladder drill set of up to 8: rule items plus 3 contrast where the pool has them (B-036: >= 30% bet/call/raise on the passive rungs)
export function drillItems(items, id, drills = null, tries = 0) {
  return compose(drillPool(items, id, drills), id, 'd' + tries, 8, 3, CONST_BAR, 0.3); // W1-LADDER: no constant answer at 6 of 8 in a drill set either
}
export function judgeCheckpoint(results) {
  const k = results.filter(Boolean).length, n = results.length, pass = n >= CP_N && k >= CP_PASS;
  return { pass, k, n, need: CP_PASS, reason: pass ? `You got ${k} of ${n} right, over the bar of ${CP_PASS}.` : `You got ${k} of ${n} right. The bar is ${CP_PASS} of ${CP_N}. Go back to the drills for this spot, then try the checkpoint again.` };
}

// ---------- store (additive key `post` inside pc-club-ladder-v1) ----------
export function loadPost() { const d = load(); const p = d.post && typeof d.post === 'object' ? d.post : {};
  p.done = Array.isArray(p.done) ? p.done : []; p.tries = p.tries || {}; p.best = p.best || {}; p.drills = p.drills || {}; d.post = p; return d; }
export function noteDrill(id, ok) { const d = loadPost(), r = d.post.drills[id] || { n: 0, ok: 0 }; r.n++; if (ok) r.ok++; d.post.drills[id] = r; save(d); return r; }
export function recordCheckpoint(id, results, now = Date.now()) {
  const d = loadPost(), j = judgeCheckpoint(results), p = d.post;
  p.tries[id] = (p.tries[id] || 0) + 1; p.best[id] = Math.max(p.best[id] || 0, j.k);
  if (j.pass && !p.done.some(x => x.id === id)) p.done.push({ id, at: now, score: j.k, n: j.n });
  save(d); return j;
}
// rows in BB order: state done | current | locked (a rung opens when the one above it is passed)
// Off-path rungs (OFF_PATH) are not rows here: they gate nothing and do not count toward "every rung" (offPathRows lists them).
export function state(lessons, d = loadPost()) {
  const rk = rank(lessons).filter(r => !OFF_PATH[r.id]), done = new Set(d.post.done.map(x => x.id));
  let open = true;
  return rk.map((r, i) => { const dn = done.has(r.id); const st = dn ? 'done' : open ? 'current' : 'locked'; if (!dn) open = false;
    return { ...r, index: i + 1, state: st, locked: st === 'locked', tries: d.post.tries[r.id] || 0, best: d.post.best[r.id] || 0, drills: d.post.drills[r.id] || { n: 0, ok: 0 } }; });
}
export const offPathRows = (lessons) => rank(lessons).filter(r => OFF_PATH[r.id]).map(r => ({ ...r, off: OFF_PATH[r.id] }));
// drill hint fade level from this ladder's own drill record (same thresholds as js/drill-coach.js fadeLevel)
export function fadeOf(d = loadPost()) { let n = 0, ok = 0; for (const r of Object.values(d.post.drills)) { n += r.n; ok += r.ok; }
  const acc = n ? ok / n : null; if (acc == null) return 'full'; if (n >= 20 && acc >= 0.85) return 'min'; if (n >= 10 && acc >= 0.7) return 'mid'; return 'full'; }
