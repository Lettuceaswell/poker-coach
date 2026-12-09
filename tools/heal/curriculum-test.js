#!/usr/bin/env node
// HEAL W2-CURRICULUM gate: the curriculum teaches the floor first, never lets one button pass, and never argues with itself.
//  1. dependency order: every Ladder rung's prerequisites sit above it on the path; the floor comes first
//  2. every rule a rung, lesson, card or item quotes has an id with a boundary (says, worksWhen, stopsWhen, nextLayer, proof)
//  3. best constant answer <= 4 of 8 (<= half for other sizes) in every checkpoint, drill set, test-out and leak set
//  4. contrast pairs make up >= 40% of each of those sets
//  5. no item (or spot) shared across rungs; a drill and a checkpoint never hold the same spot (B-146, B-160)
//  6. "pot" means one thing: everything in the middle, his bet included (headers, the pot-odds card, counted items, prompts)
//  7. no answer visible before he answers (the pre-answer screen holds no pick mark, cue or why; Concepts teach before they ask)
// Usage: node tools/heal/curriculum-test.js
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
process.chdir(ROOT);
const mem = {}; globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
const P = await import('../../js/club-post-ladder.js');
const RB = await import('../../js/rulebook.js');
const C = await import('../../js/concepts.js');
const CL = await import('../../js/club-lessons.js');
const UI = await import('../../js/club-post-ui.js');
const { keepSpot } = await import('../../js/trust-gate.js');
const { neutralPrompt } = await import('../../js/club-lessons-ui.js');
const J = (f) => JSON.parse(fs.readFileSync('data/' + f, 'utf8'));
const itm = P.mergeItems(J('club-post-items.json'), J('floor-items.json')), drRaw = J('postflop-club-drills.json');
const served = { ...itm, spots: itm.spots.filter(P.ladderKeep) }, drl = { ...drRaw, spots: drRaw.spots.filter(keepSpot) };
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL ' + m); } };
const GRADED = P.PATH_IDS.filter(id => P.RUNGS[id].kind !== 'pledge');
const fam = (k) => String(k).split(':')[0];

// 1. dependency order
const pos = Object.fromEntries(P.PATH_IDS.map((id, i) => [id, i]));
for (const id of P.PATH_IDS) for (const d of P.RUNGS[id].needs) ok(pos[d] != null && pos[d] < pos[id], `${id}: needs ${d}, which sits above it on the path`);
const firstNonFloor = P.PATH_IDS.findIndex(id => P.TIER[id] !== 'floor');
ok(P.PATH_IDS.slice(0, firstNonFloor).every(id => P.TIER[id] === 'floor') && P.PATH_IDS.slice(firstNonFloor).every(id => P.TIER[id] !== 'floor'), 'the floor rungs come first: ' + P.PATH_IDS.slice(0, firstNonFloor).map(x => x.slice(5)).join(', '));
ok(P.PATH_IDS.slice(firstNonFloor).findIndex(id => P.TIER[id] === 'upper') > P.PATH_IDS.slice(firstNonFloor).filter(id => P.TIER[id] === 'exploit').length - 1, 'then the loose-game rungs, then the upper rungs');
ok(['club-floor-hand-class', 'club-floor-hands-to-play', 'club-floor-position', 'club-floor-outs', 'club-floor-whos-who', 'club-post-light-call', 'club-floor-stop-loss'].every(id => P.TIER[id] === 'floor' && pos[id] != null), 'the seven floor rungs are on the path (hand classes, hands to play, position, outs, who\'s who, price your calls, stop-loss)');
{ // stage gating: from stage 3 the floor no longer blocks
  const les = J('club-post-lessons.json');
  const st = P.state(les, P.loadPost(), 3); ok(st.filter(r => r.tier === 'floor').every(r => r.state === 'optional') && st.find(r => r.tier !== 'floor').state === 'current', 'stage 3: the floor is optional, the first loose-game rung is open');
  const s0 = P.state(les, P.loadPost(), 1); ok(s0[0].state === 'current' && s0.slice(1).every(r => r.locked), 'stage 1: the first floor rung is open, the rest locked');
}

// 2. rules with boundaries
const quoted = new Map(); const q = (id, who) => { if (!quoted.has(id)) quoted.set(id, []); quoted.get(id).push(who); };
for (const id of P.ALL_IDS) for (const r of P.rungRules(id, itm)) q(r, 'rung ' + id);
// legibility (overseer send-back 2026-12-09): one rule box per rung, an intro of at most 2 sentences, at most 4 short steps, a list line of <= 8 words
{ const sentences = (t) => t.split(/(?<=[.!?])\s+(?=[A-Z"])/).filter(Boolean).length;
  for (const id of P.ALL_IDS) { const R = P.RUNGS[id];
    ok(typeof R.rule === 'string' && !!RB.rule(R.rule) && R.rules[0] === R.rule, `${id}: one rule box (${R.rule})`);
    ok(sentences(R.intro) <= 2, `${id}: intro is at most 2 sentences (${sentences(R.intro)})`);
    ok(R.steps.length >= 1 && R.steps.length <= 4 && R.steps.every(x => x.length <= 70), `${id}: "How to work it out" is at most 4 short steps (${R.steps.length}, longest ${Math.max(...R.steps.map(x => x.length))})`);
    ok(R.short && R.short.split(/\s+/).length <= 8, `${id}: the list line is the rule in <= 8 words ("${R.short}")`);
    ok(!R.key || R.key.every(([a, b]) => a.length <= 30 && b.length <= 110), `${id}: key lines are short`); }
  const ui = fs.readFileSync('js/club-post-ui.js', 'utf8');
  ok(!/slice\(0, 2\)\.join/.test(ui) && (ui.match(/ruleBoxHTML\(/g) || []).length === 1, 'the rung card renders exactly one rule box (cardBodyHTML)');
  ok(!/every rung above it needs it/.test(ui + P.valueWords({ tier: 'floor', bb: null })), 'the floor note is said once, in the section header'); }
for (const [id, L] of Object.entries(CL.LESSONS)) { ok(!!L.rule, `lesson ${id} quotes a rule`); if (L.rule) q(L.rule, 'lesson ' + id); }
for (const c of C.CONCEPTS) q(C.ruleOf(c.id), 'card ' + c.id);
for (const s of itm.spots) if (s.rule) q(s.rule, 'item ' + s.id);
for (const id of GRADED) ok(P.itemsOf(itm, id).filter(s => !s.fromDrills).every(s => s.rule || /^club-post-/.test(id)), `${id}: every floor item names its rule`);
for (const [id, who] of quoted) { const r = RB.rule(id); ok(RB.hasBoundary(r), `rule ${id} (quoted by ${who.length}: ${who[0]}) has says / worksWhen / stopsWhen / nextLayer / proof`); }
for (const r of RB.allRules().filter(r => r.owner === 'W2-CURRICULUM')) {
  const nx = r.nextLayer; ok(nx.startsWith('card:') ? !!C.byId[nx.slice(5)] : !!RB.rule(nx), `${r.id}: next layer ${nx} resolves`);
  ok(Number.isFinite(r.stage), `${r.id}: has a stage`);
}

// 3 + 4. constants and pair share, every set
const constOf = (set) => Math.max(0, ...Object.values(P.constantScores(set)));
for (const id of GRADED) {
  let cw = 0, dw = 0, tw = 0, lw = 0, cps = 1, dps = 1, tps = 1, lps = 1, ln = 0;
  for (let a = 0; a < 30; a++) {
    const c = P.checkpointItems(served, id, a, drl), d = P.drillItems(served, id, drl, a), t = P.testOutItems(served, id, a, drl), l = P.leakSet(served, drl, id, a);
    cw = Math.max(cw, constOf(c)); dw = Math.max(dw, constOf(d)); tw = Math.max(tw, constOf(t) / t.length);
    cps = Math.min(cps, P.pairShare(c)); dps = Math.min(dps, P.pairShare(d)); tps = Math.min(tps, P.pairShare(t));
    if (l.length) { ln++; lw = Math.max(lw, constOf(l) / l.length); lps = Math.min(lps, P.pairShare(l)); }
  }
  ok(cw <= 4 && dw <= 4 && tw <= 0.5 && (!ln || lw <= 0.5), `${id}: best constant <= 4 of 8 (checkpoint ${cw}, drills ${dw}), test-out ${Math.round(tw * 6)} of 6, leak sets ${Math.round(lw * 8)} of 8`);
  ok(cps >= P.PAIR_SHARE && dps >= P.PAIR_SHARE && tps >= P.PAIR_SHARE && (!ln || lps >= P.PAIR_SHARE), `${id}: contrast pairs >= 40% of every set (checkpoint ${Math.round(cps * 100)}%, drills ${Math.round(dps * 100)}%, test-out ${Math.round(tps * 100)}%, leak sets ${ln ? Math.round(lps * 100) + '%' : 'none'})`);
  const pairs = P.itemsOf(served, id).filter(s => s.pair);
  ok(pairs.every(s => s.pairCue && s.pairCue.length > 15), `${id}: every pair half carries the cue that flips the answer`);
  ok(pairs.every(s => { const o = pairs.find(x => x.pair === s.pair && x !== s); return !o || fam(o.pick) !== fam(s.pick); }), `${id}: the two halves of a pair have opposite answers`);
}
// B-138 a: a retry swaps in unseen siblings where the pool allows
for (const id of GRADED) {
  const c0 = P.checkpointItems(served, id, 0, drl), c1 = P.checkpointItems(served, id, 1, drl, c0.map(x => x.id)), pool = P.checkpointPool(served, id, drl);
  const fresh = c1.filter(x => !c0.some(y => y.id === x.id)).length;
  ok(fresh >= Math.min(4, pool.length - 8) && (id !== 'club-upper-sizing' || fresh >= 4), `${id}: a retry brings ${fresh} unseen spots (checkpoint pool ${pool.length})`);
}

// 5. no sharing
{ const ids = itm.spots.map(s => s.id); ok(new Set(ids).size === ids.length, 'item ids unique across files');
  const keyRung = new Map(); let shared = 0;
  for (const id of GRADED) { const pl = P.pools(served, id, drl); for (const s of [...pl.cp, ...pl.drill]) { const k = P.spotKey(s); if (keyRung.has(k) && keyRung.get(k) !== id) shared++; keyRung.set(k, id); } }
  ok(shared === 0, `no spot is served by two rungs (B-146): ${shared}`);
  for (const id of GRADED) { const pl = P.pools(served, id, drl), ck = new Set(pl.cp.map(P.spotKey)); ok(!pl.drill.some(s => ck.has(P.spotKey(s))) && !pl.cp.some(s => pl.drill.some(d => d.id === s.id)), `${id}: drill and checkpoint never hold the same spot (B-160)`); }
  for (const id of GRADED) ok(P.itemsOf(served, id).every(s => P.fits(id, s) || !P.pools(served, id, drl).cp.concat(P.pools(served, id, drl).drill).includes(s)), `${id}: every served item agrees with the rung text (B-127)`);
}

// 6. pot
{ const pr = RB.rule('card.potodds'); ok(/his bet included/.test(pr.worksWhen + pr.says), 'card.potodds states the pot: everything in the middle, his bet included');
  ok(/his bet included/.test(C.byId.potodds.formula), 'the pot-odds card formula says the pot includes his bet');
  const src = fs.readFileSync('js/club-post-ui.js', 'utf8'); ok(/\(his bet included\)/.test(src) && /measured against the pot before it/.test(src), 'the Ladder drill header says "his bet included" and how a bet size is measured');
  const cnt = itm.spots.filter(s => s.priceBase != null); ok(cnt.length > 0 && cnt.every(s => Math.abs(s.pot - (s.priceBase + s.toCall)) < 0.11), `counted items: pot = pot before the bet + his bet (${cnt.length})`);
  const fr = drRaw.spots.filter(s => s.toCall > 0 && /bet (\d+(?:\.\d+)?) BB, \w+[+\d]* called\.$/.test(s.line || ''));
  ok(fr.every(s => /before the bet|BB bet to you/.test(neutralPrompt(s))), `Drills prompt sizes a bet against the pot before it (B-133), ${fr.length} spots with a caller after the bet`);
  const ex = drRaw.spots.find(s => /Flop: SB bet 6\.5 BB, UTG called\.$/.test(s.line || '') && s.pot === 21.5);
  ok(!ex || /76% of the pot before the bet/.test(neutralPrompt(ex)), 'B-133 example: 6.5 into 8.5 then a call reads 76%, not 43%'); }

// 7. no answer before he answers
{ let leak = 0;
  for (const id of GRADED) for (const s of [...P.checkpointItems(served, id, 0, drl), ...P.drillItems(served, id, drl, 0)]) {
    for (const mode of ['drill', 'cp']) { const h = UI.preAnswerHTML(s, mode, P.RUNGS[id], 'full');
      if (/coach-pick|mixrow[^"]*pick|data-pair-cue|data-why|data-equity-why/.test(h) || (s.pairCue && h.includes(s.pairCue.slice(0, 30))) || ((s.why || s.reason) && h.includes(String(s.why || s.reason).slice(0, 40)))) leak++; } }
  ok(leak === 0, `pre-answer screens show no answer, cue or why (B-108): ${leak} leaks`);
  for (const id of GRADED) { const ex = new Set(P.examplePair(served, id, drl).map(x => x.id)); let seen = 0; for (let a = 0; a < 30; a++) seen += P.drillItems(served, id, drl, a).filter(x => ex.has(x.id)).length; ok(seen === 0, `${id}: the worked example (answer shown) never comes back as a drill`); }
  for (const k of Object.keys(mem)) delete mem[k];
  const pl = C.planSession(); ok(pl.cards.every(c => c.teach), 'Concepts: a new idea is taught before it is asked (B-084)');
  const v = C.visible({}).map(c => c.id); ok(v[0] === 'equity' && v.indexOf('potodds') < 4 && !v.includes('mdf') && !v.includes('mixed'), 'Concepts: equity, outs and pot odds first; MDF and mixing later (B-233)');
}
console.log(`${bad ? 'FAIL' : 'PASS'} curriculum-test: ${n - bad}/${n} checks, ${GRADED.length} graded rungs + the stop-loss pledge`);
process.exit(bad ? 1 : 0);
