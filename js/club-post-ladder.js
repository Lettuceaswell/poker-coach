// ClubWPT postflop Ladder (run 8): six rungs for loose games, ranked by what each is worth in BB against the pool model
// (data/club-post-lessons.json, tools/club-post-lessons.js paired sim). A rung = one idea, a worked example from the pool
// best-response engine (numbers per option in BB, data/club-post-items.json), fading drills, and a checkpoint of 8 unassisted
// items (pass at 6) that opens the next rung (mastery learning, Bloom 1968; retrieval practice, Roediger & Karpicke 2006).
// Pure module (no DOM). Progress lives in the existing store pc-club-ladder-v1 under the additive key `post`
// ({done:[{id,at,score,n}], tries:{id:n}, best:{id:k}, drills:{id:{n,ok}}}); nothing existing changes meaning.
import { load, save } from './club-lessons.js';
import { gradeOptions } from './br-view.js';
export const CP_N = 8, CP_PASS = 6, DRILL_MIN = 4;
export const POST_IDS = ['club-post-fold-river', 'club-post-no-bluff-station', 'club-post-thin-value', 'club-post-mw-cbet', 'club-post-call-maniac', 'club-post-pot-control'];
// the answer families the rung teaches (fold | check | call | bet | raise)
export const RULE_FAMS = { 'club-post-fold-river': ['fold'], 'club-post-no-bluff-station': ['check'], 'club-post-thin-value': ['bet'], 'club-post-mw-cbet': ['check'], 'club-post-call-maniac': ['call', 'raise'], 'club-post-pot-control': ['call', 'fold'] };
const isRule = (id, it) => RULE_FAMS[id].includes(fam(it.pick));

const fam = (k) => String(k).split(':')[0];
export const RUNGS = {
  'club-post-fold-river': { name: 'Fold medium hands to big river bets from passive players',
    idea: 'A loose, passive player who bets big on the river almost always has a real hand: they do not bluff. One pair that is not top pair, or ace-high, mostly loses here. Fold it. Calling "to keep them honest" pays the whole bet again and again.',
    hint: 'Does this player bluff? What can they beat with a bet this size?', steps: ['Is the bettor passive and loose, so a big bet means a real hand?', 'Is your hand one pair that is not near the top, or ace-high?', 'If both are yes, fold. Keep calling for sets, two pair and better.'], brief: 'Passive player, big river bet, medium hand: fold.',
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
  return { id: 'drill:' + sp.id, rung: sp.leak, street: sp.street, nPlayers: sp.nPlayers, board: prettyCards(sp.board), hand: prettyCards(sp.hand), pot: sp.pot, toCall: sp.toCall, line: sp.line,
    opts: opts.map(o => ({ key: o.key, label: o.label, bb: o.bb, lo: o.lo, hi: o.hi })), pick: sorted[0].key, close: gap <= 0.5, gap, fromDrills: true };
}
// worked example: a clear spot of the rung from data/postflop-club-drills.json when it has one that teaches the rung, else from the built items
export function exampleOf(items, id, drills = null) {
  if (drills && Array.isArray(drills.spots)) {
    const d = drills.spots.filter(x => x.leak === id && x.opts && x.opts.length >= 2).map(fromDrill).filter(x => !x.close && isRule(id, x));
    const pick = d.find(x => x.nPlayers === 2) || d[0];
    if (pick) return pick;
  }
  const all = itemsOf(items, id);
  return all.find(s => !s.close && isRule(id, s)) || all.find(s => isRule(id, s)) || all[0] || null;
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
// items usable in a checkpoint: a clear gap between the best and the next option (never "close", never flat)
export const checkpointPool = (items, id) => itemsOf(items, id).filter(s => !s.close && !isFlat(s));
// 8 items, deterministic per (rung, attempt): at least 3 whose answer is the rung's, and at least 2 contrast answers where available
export function checkpointItems(items, id, attempt = 0) {
  const pool = checkpointPool(items, id);
  const sh = (a) => a.map(x => [hash(attempt + ':' + x.id), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const yes = sh(pool.filter(s => isRule(id, s))), no = sh(pool.filter(s => !isRule(id, s)));
  const nNo = Math.min(no.length, Math.max(2, Math.round(CP_N * 0.4))), nYes = Math.min(yes.length, CP_N - nNo);
  const out = [...yes.slice(0, nYes), ...no.slice(0, CP_N - nYes)];
  return sh(out).slice(0, CP_N);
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
export function state(lessons, d = loadPost()) {
  const rk = rank(lessons), done = new Set(d.post.done.map(x => x.id));
  let open = true;
  return rk.map((r, i) => { const dn = done.has(r.id); const st = dn ? 'done' : open ? 'current' : 'locked'; if (!dn) open = false;
    return { ...r, index: i + 1, state: st, locked: st === 'locked', tries: d.post.tries[r.id] || 0, best: d.post.best[r.id] || 0, drills: d.post.drills[r.id] || { n: 0, ok: 0 } }; });
}
// drill hint fade level from this ladder's own drill record (same thresholds as js/drill-coach.js fadeLevel)
export function fadeOf(d = loadPost()) { let n = 0, ok = 0; for (const r of Object.values(d.post.drills)) { n += r.n; ok += r.ok; }
  const acc = n ? ok / n : null; if (acc == null) return 'full'; if (n >= 20 && acc >= 0.85) return 'min'; if (n >= 10 && acc >= 0.7) return 'mid'; return 'full'; }
