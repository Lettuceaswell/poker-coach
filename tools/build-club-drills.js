#!/usr/bin/env node
// Builds data/postflop-club-drills.json: ClubWPT postflop drill spots harvested from seeded 8-handed ClubWPT-table hands
// (real engine + CLUB_PERSONAS bots), each priced by the pool best-response engine (js/postflop/poolbr.js) at 4x the live budget.
//   taskset -c 2-7,14-15 node tools/build-club-drills.js [--hands 1600] [--target 300] [--seed 9100000] [--workers 8] [--out data/postflop-club-drills.json]
// Seeds start at 9100000 (never gauge seeds). Hero plays a mix of bot-like and calling-station lines so rivers with bets come up.
// Phase A: harvest decisions + cheap pass -> leak per candidate. Phase B: stratified pick (street, multiway, leak), full-budget brAnswer,
// leak re-assigned from the full answer (js/club-post-leaks.js leakOfPost), spots whose leak changed to null are dropped.
// Reproduce one spot: `node tools/build-club-drills.js --check <id>` re-prices it and prints the interval overlap.
import { brAnswerMulti } from './multiseed-price.js';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs'; import path from 'node:path';
import { Game } from '../js/engine.js';
import { makeBot, decide } from '../js/bots.js';
import { spotFromGame, brAnswer, factsFor, MODEL, PERSONA_HASH } from '../js/postflop/poolbr.js';
import { leakOfPost, handClassOf, LEAK_IDS } from '../js/club-post-leaks.js';
import { untrustedPick } from '../js/trust-gate.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIVE_BUDGET_MS = 450, QUICK_MS = 90;
const SAMPLES = 600; // hands dealt per seed and option. A fixed count, never a clock: on a busy PC (2026-12-26) the 1.8 s budget dealt 320 hands where a quiet one dealt 3,600 (DECISIONS D33)
const SEATS = 8, RAKE = { pct: 0.05, capBB: 6 };
const POS = ['BTN', 'SB', 'BB', 'UTG', 'UTG+1', 'MP', 'HJ', 'CO'];
const SUIT = ['s', 'h', 'd', 'c'], RANK = '23456789TJQKA';
export const cardStr = (c) => RANK[c >> 2] + SUIT[c & 3];

function mulberry32(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// plain-text history of the hand so far, from hero's seat
export function lineOf(game, heroI) {
  const bb = game.bb, n = game.players.length, nm = (s) => (s === heroI ? 'you' : POS[(s - game.button + n) % n]) + (s === heroI ? ` (${POS[(s - game.button + n) % n]})` : '');
  const fmt = (x) => { const v = x / bb; return (Math.round(v * 10) / 10).toString(); };
  const out = [];
  for (const st of ['preflop', 'flop', 'turn', 'river']) {
    const hs = game.history.filter(h => h.street === st); if (!hs.length) continue;
    const parts = []; let folds = 0, lastBet = 0;
    for (const h of hs) {
      if (h.type === 'fold') { folds++; continue; }
      const who = nm(h.seat); let verb;
      if (h.type === 'raise') verb = st === 'preflop' ? `raised to ${fmt(h.amount)} BB` : (lastBet > 0 ? `raised to ${fmt(h.amount)} BB` : `bet ${fmt(h.amount)} BB`);
      else if (h.type === 'call') verb = h.amount <= bb && st === 'preflop' && lastBet <= bb ? 'limped' : 'called';
      else verb = 'checked';
      if (h.type === 'raise') lastBet = h.amount; if (st === 'preflop' && h.type === 'raise') lastBet = h.amount;
      parts.push(`${who} ${verb}`);
    }
    if (folds) parts.push(`${folds} folded`);
    out.push(`${st[0].toUpperCase() + st.slice(1)}: ${parts.join(', ')}.`);
  }
  return out.join(' ');
}

function recOf(spot, game, heroI, res) {
  const opp = spot.live.filter(s => s !== heroI);
  const ag = [...game.history].reverse().find(h => h.street === game.street && h.type === 'raise' && h.seat !== heroI);
  const toCall = spot.toCall;
  return { street: spot.street, facing: toCall > 0, need: toCall > 0 ? toCall / (spot.pot + toCall) : null, players: opp.length + 1, hero: spot.hero, board: spot.board, pot: spot.pot / spot.bb,
    br: { pick: res.pick, posterior: res.posterior, bettor: ag ? ag.seat : null, live: opp } };
}
const mwOf = (spot) => spot.live.length >= 3;
const NEW_SIDES = ['club-post-big-hand-check', 'club-post-river-call'];

// cheap, persona-aware pre-filter (the harvester may look at personas; the answer engine never does): can this spot be of leak `id`?
const VALUE = process.argv.includes('--value') || !!(workerData && workerData.value); // check-up pool only (2026-12-14): clear value bets, booked as 'club-post-other'
function maybeLeaks(g, spot, heroI) {
  const hc = handClassOf(spot.hero, spot.board), opp = spot.live.filter(s => s !== heroI), n = opp.length + 1, facing = spot.toCall > 0;
  const ag = [...g.history].reverse().find(h => h.street === g.street && h.type === 'raise' && h.seat !== heroI);
  const per = (s) => g.players[s].persona, bp = ag ? per(ag.seat) : null;
  const need = facing ? spot.toCall / (spot.pot + spot.toCall) : 0, out = [];
  if (!hc) return out;
  const one = hc === 'medium' || hc === 'strong';
  if (spot.street === 'river' && facing && need >= 1 / 3 && hc === 'medium') out.push('club-post-fold-river');
  if (facing && one && bp === 'maniac') out.push('club-post-call-maniac');
  if (!facing && n <= 2 && one) out.push('club-post-thin-value');
  if (hc === 'air' && opp.some(s => per(s) === 'fish' || per(s) === 'bigfish')) out.push('club-post-no-bluff-station');
  if (spot.street === 'flop' && !facing && n >= 3 && hc !== 'monster' && hc !== 'strong') out.push('club-post-mw-cbet');
  if (n >= 3 && one) out.push('club-post-pot-control');
  if (VALUE) return !facing && (hc === 'strong' || hc === 'monster') ? ['club-post-other'] : [];
  // gauge v12-drills: the two v11-leaks types. big-hand-check = a very strong hand with no bet to face (any street, any player count);
  // river-call = a river bet into one pair, heads-up only (multiway river calls are withheld by the trust gate). leakOfPost decides.
  if (!facing && hc === 'monster') out.push('club-post-big-hand-check');
  if (spot.street === 'river' && facing && one && n === 2) out.push('club-post-river-call');
  if ((spot.street === 'flop' || spot.street === 'turn') && facing) out.push('club-post-light-call', 'club-post-over-fold'); // leakOfPost: fold right -> light-call, else over-fold
  return out;
}

function harvest(seed0, hands, caps, forceRiver, minPlayers = 0) {
  const found = [], cnt = {};
  const full = () => (VALUE ? (cnt['club-post-other'] || 0) >= caps['club-post-other'] : LEAK_IDS.every(id => (cnt[id] || 0) >= caps[id]));
  for (let h = 0; h < hands && !full(); h++) {
    const seed = seed0 + h, rng = mulberry32(seed);
    const g = new Game({ sb: 5, bb: 10, rng, rake: RAKE });
    const taken = new Set();
    for (let i = 0; i < SEATS; i++) g.addPlayer({ ...makeBot(taken, rng, { pool: 'clubwpt' }), stack: 1000, isHero: i === 0 });
    g.startHand();
    const heroI = 0, station = rng() < 0.55, seen = new Set();
    let guard = 0;
    while (!g.handOver && guard++ < 250) {
      const s = g.toAct; let d;
      if (s === heroI) {
        if (g.street !== 'preflop' && !seen.has(g.street) && g.players.filter(p => g.inHand(p)).length >= 2) {
          seen.add(g.street);
          const spot = spotFromGame(g, heroI), mw = mwOf(spot);
          // --min-players N: top-up harvests of crowded spots only (v12-drills: the pool's multiway share)
          const want = minPlayers && spot.live.length < minPlayers ? [] : maybeLeaks(g, spot, heroI).filter(id => (cnt[id] || 0) < caps[id] && (cnt[id + g.street + mw] || 0) < Math.ceil(caps[id] * (mw ? 0.6 : 0.5)));
          if (want.length) {
            const q = brAnswer(spot, { seed: seed, timeBudgetMs: QUICK_MS, robust: false });
            const leak = VALUE ? (/^bet/.test(q.pick) && !q.close ? 'club-post-other' : null) : leakOfPost(recOf(spot, g, heroI, q));
            const sd = q.pick.split(':')[0]; // v12-drills: neither side of a new type may fill its cap alone (no one button wins, SPEC B-036)
            if (leak && want.includes(leak) && !(NEW_SIDES.includes(leak) && (cnt[leak + 's' + sd] || 0) >= Math.ceil(caps[leak] * 0.5))) { cnt[leak + 's' + sd] = (cnt[leak + 's' + sd] || 0) + 1; cnt[leak] = (cnt[leak] || 0) + 1; cnt[leak + g.street + mw] = (cnt[leak + g.street + mw] || 0) + 1; found.push({ seed, street: g.street, mw, leak, side: sd, hclass: handClassOf(spot.hero, spot.board), spot, line: lineOf(g, heroI) }); }
          }
        }
        const L = g.legal();
        if (station) d = L.canCheck ? { type: 'check' } : { type: g.street === 'preflop' && L.toCall > g.bb * 3 ? 'fold' : 'call' };
        else d = decide(g, s, rng);
      } else {
        d = decide(g, s, rng);
        // --force-river: the pool's bots rarely bet big rivers into a calling hero, so a passive or maniac bot that opens the river
        // betting is made to bet 70-110% of the pot. The line text records the bet like any other action.
        if (forceRiver && g.street === 'river' && !g.history.some(x => x.street === 'river') && g.players[s].persona !== 'reg' && g.legal().canRaise && rng() < 0.7) {
          const L = g.legal(), to = Math.max(L.minTo, Math.min(L.maxTo, Math.round(g.totalPot * (0.7 + rng() * 0.4) / g.sb) * g.sb));
          d = { type: 'raise', to };
        }
      }
      g.act(d.type, d.to);
    }
  }
  return found;
}

function price(c) {
  const res = brAnswerMulti(c.spot, { seed: c.seed, samples: SAMPLES }); // K seeds: the seed's pseudo hands move every world (multiseed-price.js)
  const g = { history: c.spot.history, street: c.spot.street };
  const opp = c.spot.live.filter(s => s !== c.spot.heroSeat);
  const ag = [...g.history].reverse().find(h => h.street === g.street && h.type === 'raise' && h.seat !== c.spot.heroSeat);
  const leak = leakOfPost({ street: c.spot.street, facing: c.spot.toCall > 0, need: c.spot.toCall > 0 ? c.spot.toCall / (c.spot.pot + c.spot.toCall) : null, players: opp.length + 1, hero: c.spot.hero, board: c.spot.board, pot: c.spot.pot / c.spot.bb, br: { pick: res.pick, posterior: res.posterior, bettor: ag ? ag.seat : null, live: opp } });
  // Reasons v2 (lane L1): the counterfactual facts behind the reveal, keyed to the stored (multi-seed) pick and option values
  const facts = factsFor(c.spot, { options: res.options, pick: res.pick, seed: c.seed });
  return { res, leak, facts };
}
// --facts / --merge: facts for a stored spot from its stored options and pick (no re-pricing)
const factsOfStored = (s) => factsFor(s._spot, { options: s.opts, pick: s.pick, seed: s.seed });

if (!isMainThread) {
  if (workerData.phase === 'A') parentPort.postMessage(harvest(workerData.seed0, workerData.hands, workerData.caps, workerData.forceRiver, workerData.minPlayers));
  else if (workerData.phase === 'F') parentPort.postMessage(workerData.items.map(s => ({ id: s.id, facts: factsOfStored(s) })));
  else parentPort.postMessage(workerData.items.map(c => { const { res, leak, facts } = price(c); return { key: c.key, res, leak, facts }; }));
} else {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
  const run = (workerDataObj) => new Promise((res, rej) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: workerDataObj }); w.on('message', res); w.on('error', rej); });
  const W = +arg('--workers', 8), hands = +arg('--hands', 1600), target = +arg('--target', 300), seed0 = +arg('--seed', 9100000);
  const out = path.resolve(ROOT, arg('--out', 'data/postflop-club-drills.json'));
  const checkId = arg('--check', null);
  if (checkId != null) {
    const d = JSON.parse(fs.readFileSync(out)); const s = d.spots.find(x => String(x.id) === checkId);
    const res = brAnswerMulti(s._spot, { seed: s.seed + 7, samples: SAMPLES });
    const bad = s.opts.filter(o => { const n = res.options.find(x => x.key === o.key); return !n || n.hi < o.lo || n.lo > o.hi; });
    console.log(JSON.stringify({ id: s.id, pickStored: s.pick, pickNow: res.pick, nonOverlapping: bad.map(o => o.key) })); process.exit(bad.length ? 1 : 0);
  }
  const t0 = Date.now();
  // facts for stored spots (no re-pricing): --facts fills every spot, --facts missing only spots without them; also run after --merge
  const fillFacts = async (spotsIn, all) => {
    const todo = spotsIn.filter(s => s._spot && s.opts && s.pick && (all || !s.facts));
    if (!todo.length) return 0;
    const per = Array.from({ length: W }, () => []); todo.forEach((s, i) => per[i % W].push({ id: s.id, _spot: s._spot, opts: s.opts, pick: s.pick, seed: s.seed }));
    const got = (await Promise.all(per.map(items => run({ phase: 'F', items })))).flat(), byId = new Map(got.map(x => [x.id, x.facts]));
    for (const s of todo) s.facts = byId.get(s.id);
    return todo.length;
  };
  const factsArg = process.argv.includes('--facts') ? (arg('--facts', 'all') === 'missing' ? 'missing' : 'all') : null;
  if (factsArg) {
    const d = JSON.parse(fs.readFileSync(out)), n = await fillFacts(d.spots, factsArg === 'all');
    fs.writeFileSync(out, JSON.stringify(d));
    console.error(`facts: ${n} of ${d.spots.length} spots in ${((Date.now() - t0) / 1000).toFixed(0)}s`); process.exit(0);
  }
  const SHARE0 = { 'club-post-fold-river': 0.22, 'club-post-thin-value': 0.18, 'club-post-no-bluff-station': 0.16, 'club-post-mw-cbet': 0.14, 'club-post-call-maniac': 0.16, 'club-post-pot-control': 0.14, 'club-post-light-call': 0.12, 'club-post-over-fold': 0.12, 'club-post-big-hand-check': 0.1, 'club-post-river-call': 0.1 };
  const reprice = process.argv.includes('--reprice'), only = arg('--only', null), forceRiver = process.argv.includes('--force-river'), mergeFrom = arg('--merge', null);
  const caps = Object.fromEntries(LEAK_IDS.map(id => [id, only && !only.split(',').includes(id) ? 0 : Math.max(4, Math.ceil(target * 1.5 * (only ? 1 / only.split(',').length : SHARE0[id]) / W))]));
  if (VALUE) caps['club-post-other'] = Math.ceil(target * 1.5 / W);
  const picked = [];
  if (reprice) {
    // --reprice: same harvested spots (same hands, lines, seeds), every price and leak re-derived by the current engine at the full budget
    // HEAL W1-WIRE: ids are kept (no renumbering), the hand class is re-read with handclass.js (via handClassOf), and the rake cap is
    // the app's default (6 BB, CLUBWPT.md); spots that no longer fit a drill leak, or whose pick is now a kind the trust gate
    // withholds (a bluff into a station, a multiway bet, a river call), are dropped and listed in data.dropped.
    const old = JSON.parse(fs.readFileSync(out)); old.spots.forEach((s, i) => { const sp = { ...s._spot, rake: s._spot.rake ? { ...s._spot.rake, capBB: RAKE.capBB } : s._spot.rake }; picked.push({ key: i, id: s.id, seed: s.seed, street: s.street, mw: s.nPlayers >= 3, hclass: handClassOf(sp.hero, sp.board), spot: sp, line: s.line }); });
  } else {
  const partsA = await Promise.all(Array.from({ length: W }, (_, w) => run({ phase: 'A', seed0: seed0 + w * hands, hands, caps, forceRiver, minPlayers: +arg('--min-players', 0), value: VALUE })));
  let cands = partsA.flat().map((c, i) => ({ ...c, key: i }));
  console.error(`phase A: ${cands.length} candidates from ${W * hands} hands in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  // ---- stratified selection (over-select 1.25x because the full pass can change a leak) ----
  const want = Math.round(target * 1.25);
  const SHARE = only ? Object.fromEntries(LEAK_IDS.map(i => [i, only.split(',').includes(i) ? 1 / only.split(',').length : 0])) : { 'club-post-fold-river': 0.22, 'club-post-thin-value': 0.18, 'club-post-no-bluff-station': 0.16, 'club-post-mw-cbet': 0.14, 'club-post-call-maniac': 0.16, 'club-post-pot-control': 0.14, 'club-post-light-call': 0.12, 'club-post-over-fold': 0.12, 'club-post-big-hand-check': 0.1, 'club-post-river-call': 0.1 };
  const byLeak = {}; for (const c of cands) (byLeak[c.leak] ||= []).push(c);
  const used = new Set(), cell = {};
  const take = (c) => { picked.push(c); used.add(c.key); const k = c.street + c.mw; cell[k] = (cell[k] || 0) + 1; };
  for (const id of LEAK_IDS) {
    const list = (byLeak[id] || []), k = Math.min(list.length, Math.round(want * SHARE[id])), local = {};
    for (let n = 0; n < k; n++) {
      let best = null, bs = 1e9;
      for (const c of list) {
        if (used.has(c.key) || [...used].length < 0) continue;
        const ck = c.street + c.mw, sc = (local[ck] || 0) * 10 + (cell[ck] || 0) + (c.mw ? 0 : 0.5) + (picked.some(p => p.seed === c.seed) ? 6 : 0) + (local['h' + c.hclass] || 0) * 0.5 + (NEW_SIDES.includes(id) ? (local['s' + c.side] || 0) * 3 : 0); // v12-drills: the quick pass's answer side is balanced so no one button wins
        if (sc < bs) { bs = sc; best = c; }
      }
      if (!best) break;
      local[best.street + best.mw] = (local[best.street + best.mw] || 0) + 1; local['h' + best.hclass] = (local['h' + best.hclass] || 0) + 1; local['s' + best.side] = (local['s' + best.side] || 0) + 1; take(best);
    }
  }
  if (VALUE) { picked.length = 0; for (const c of cands.slice(0, Math.round(target * 1.25))) picked.push(c); }
  console.error(`selected ${picked.length}: ` + LEAK_IDS.map(i => `${i.slice(10)}=${picked.filter(c => c.leak === i).length}/${(byLeak[i] || []).length}`).join(' '));
  }
  const per = Array.from({ length: W }, () => []); picked.forEach((c, i) => per[i % W].push(c));
  const priced = (await Promise.all(per.map(items => run({ phase: 'B', items, value: VALUE })))).flat();
  const byKey = Object.fromEntries(picked.map(c => [c.key, c]));
  let spots = []; const dropped = [];
  for (const p of priced) {
    const c = byKey[p.key];
    const r = p.res, sp = c.spot, pot = sp.pot / sp.bb;
    { // W1-WIRE: every build (re-price, fresh or merge) drops spots that fit no drill leak or whose pick the trust gate withholds
      const bestBB = Math.max(...r.options.map(o => o.bb)), pkO = r.options.find(o => o.key === r.pick);
      const why = pkO && bestBB - pkO.bb > 1 ? 'safer pick more than 1 BB under the best row (B-197)' : VALUE ? (/^bet/.test(r.pick) && !r.close ? null : 'not a clear value bet') : !p.leak ? 'no drill leak' : !LEAK_IDS.includes(p.leak) ? 'now ' + p.leak + ' (no drill content)' : untrustedPick({ street: sp.street, toCall: sp.toCall, nPlayers: sp.live.length, pick: r.pick, answer: r, reason: r.reason, hclass: c.hclass }); // v12-drills: hclass lets a multiway very-strong value bet through, as at serve time (keepSpot)
      if (why) { dropped.push({ id: c.id, seed: c.seed, pick: r.pick, why }); continue; }
    }
    spots.push({ street: sp.street, nPlayers: sp.live.length, board: sp.board.map(cardStr), hand: sp.hero.map(cardStr), pot: +pot.toFixed(1), toCall: +(sp.toCall / sp.bb).toFixed(1), line: c.line, leak: p.leak || (VALUE ? 'club-post-other' : p.leak),
      opts: r.options.map(o => ({ key: o.key, label: o.label, bb: +o.bb.toFixed(2), lo: +o.lo.toFixed(2), hi: +o.hi.toFixed(2), n: o.n })), pick: r.pick, close: !!r.close, ...(r.full ? { full: 1 } : {}),
      reason: r.reason.text, continuation: r.continuation, hclass: c.hclass, seed: c.seed, reads: r.reads, facts: p.facts, ...(r.robust && r.robust.softened ? { safer: { top: r.robust.top, note: r.robust.note } } : {}), ...(reprice ? { id: c.id } : {}), _spot: sp }); // safer: the labelled softened pick (B-197)
  }
  let prev = null; if (mergeFrom) { prev = JSON.parse(fs.readFileSync(path.resolve(ROOT, mergeFrom))); await fillFacts(prev.spots, false); spots = prev.spots.concat(spots); }
  spots.sort((a, b) => a.seed - b.seed || (a.street < b.street ? -1 : 1));
  // ids (W1-WIRE): --reprice keeps every surviving spot's id; --merge keeps the previous file's ids and numbers the new spots after
  // its highest id; a fresh build numbers from 0
  if (mergeFrom) { let next = Math.max(-1, ...prev.spots.map(x => x.id)) + 1; for (const x of spots) if (x.id == null) x.id = next++; }
  else if (!reprice) spots.forEach((s, i) => { s.id = i; });
  const n = spots.length, frac = (f) => +(100 * spots.filter(f).length / n).toFixed(1);
  const stats = { n, flop: frac(s => s.street === 'flop'), turn: frac(s => s.street === 'turn'), river: frac(s => s.street === 'river'), multiway: frac(s => s.nPlayers >= 3), close: frac(s => s.close),
    byLeak: Object.fromEntries(LEAK_IDS.map(i => [i, spots.filter(s => s.leak === i).length])) };
  const data = { v: 1, repriced: reprice ? new Date().toISOString().slice(0, 10) : undefined, model: MODEL, built: new Date().toISOString().slice(0, 10), command: [...(prev ? [prev.command + ' && '] : []), `node tools/build-club-drills.js${reprice ? ' --reprice' : ''} --hands ${hands} --workers ${W} --target ${target} --seed ${seed0}${only ? ' --only ' + only : ''}${forceRiver ? ' --force-river' : ''}${mergeFrom ? ' --merge <previous output>' : ''}`].join(''), samples: SAMPLES, liveBudgetMs: LIVE_BUDGET_MS, seeds: { start: prev ? prev.seeds.start : seed0, hands: (prev ? prev.seeds.hands : 0) + W * hands, also: prev ? [...(prev.seeds.also || []), { start: seed0, hands: W * hands, only: only || null, forceRiver }] : undefined }, stats, spots };
  data.rakeCapBB = RAKE.capBB; data.dropped = [...(prev && prev.dropped ? prev.dropped : []), ...dropped];
  if (mergeFrom && prev.repriced) data.repriced = prev.repriced;
  if (reprice) { const old = JSON.parse(fs.readFileSync(out)); data.command = old.command.replace(/ && node tools\/build-club-drills\.js --reprice$/, '') + ' && node tools/build-club-drills.js --reprice'; data.seeds = old.seeds; data.built = old.built; }
  fs.writeFileSync(out, JSON.stringify(data));
  console.error(JSON.stringify(stats), `${((Date.now() - t0) / 1000).toFixed(0)}s hash ${PERSONA_HASH}`);
}
