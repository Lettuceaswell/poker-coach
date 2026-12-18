#!/usr/bin/env node
// What a whole-model re-price moved (DECISIONS D27 report): per baked file, how many graded answers flipped their pick, how many
// spots were dropped, the biggest BB moves (the old pick's value, and pick vs pick); lesson values before/after; E013 fragile counts.
//   node tools/reprice-diff.mjs <dir with the old copies> [out.json]
import fs from 'node:fs';
import path from 'node:path';
const [dir, outFile] = process.argv.slice(2);
const rd = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const fam = (k) => String(k).split(':')[0];
const out = { files: {}, lessons: {}, e013: {} };
for (const f of ['postflop-club-drills.json', 'checkup-spots.json', 'club-post-items.json']) {
  const A = rd(path.join(dir, f)), B = rd(path.join('data', f));
  const byB = new Map(B.spots.map(s => [s.id, s]));
  let both = 0, flips = 0, famFlips = 0, closeNow = 0; const moves = [], dropped = [];
  for (const a of A.spots) {
    if (a.src === 'equity') continue; // counted items: the same at every table
    const b = byB.get(a.id); if (!b) { dropped.push(a.id); continue; }
    both++;
    if (a.pick !== b.pick) { flips++; if (fam(a.pick) !== fam(b.pick)) famFlips++; }
    if (b.close) closeNow++;
    const ao = a.opts.find(o => o.key === a.pick), bo = b.opts.find(o => o.key === a.pick), bp = b.opts.find(o => o.key === b.pick);
    if (ao && bo) moves.push({ id: a.id, leak: a.leak || a.rung, street: a.street, oldPick: a.pick, newPick: b.pick, oldPickBB: ao.bb, oldPickNowBB: bo.bb, move: +(bo.bb - ao.bb).toFixed(2), regretNow: +((bp ? bp.bb : bo.bb) - bo.bb).toFixed(2) });
  }
  moves.sort((x, y) => Math.abs(y.move) - Math.abs(x.move));
  out.files[f] = { modelBefore: A.model, modelAfter: B.model, spotsBefore: A.spots.length, spotsAfter: B.spots.length, tableModelCompared: both, pickFlips: flips, kindFlips: famFlips,
    closeAfter: closeNow, dropped: dropped.length, droppedIds: dropped.slice(0, 40),
    meanAbsMoveBB: +(moves.reduce((s, m) => s + Math.abs(m.move), 0) / Math.max(1, moves.length)).toFixed(2),
    biggestMoves: moves.slice(0, 10), biggestRegret: [...moves].sort((x, y) => y.regretNow - x.regretNow).slice(0, 10) };
}
{ const A = rd(path.join(dir, 'club-post-lessons.json')), B = rd('data/club-post-lessons.json');
  for (const b of B.lessons) { const a = A.lessons.find(x => x.id === b.id); out.lessons[b.id] = { before: a ? [a.bbPer100Spots, a.ci95] : null, after: [b.bbPer100Spots, b.ci95], rankBefore: a ? a.rank : null, rankAfter: b.rank }; } }
{ const A = rd(path.join(dir, 'club-lessons.json')), B = rd('data/club-lessons.json');
  for (const b of B.lessons) { const a = A.lessons.find(x => x.id === b.id); out.lessons['club-lessons:' + b.id] = { before: a ? [a.bbPer100, a.ci95] : null, after: [b.bbPer100, b.ci95], rankBefore: a ? a.rank : null, rankAfter: b.rank }; } }
{ const E = 'research/optimal/experiments/e013-model-risk';
  const s0 = fs.existsSync(path.join(dir, 'e013-summary.json')) ? rd(path.join(dir, 'e013-summary.json')) : rd(path.join(E, 'summary.json'));
  const s1 = fs.existsSync(path.join(E, 'summary-v9.json')) ? rd(path.join(E, 'summary-v9.json')) : null;
  const pick = (s) => s && { fragile: (s.fragile_spots || []).length, sturdyPct: s.never_flip_one_at_a_time_pct, jointRegretBB: s.joint_mean_regret_bb, jointFlipPct: s.joint_flip_rate_pct, edgeBB: s.baseline_mean_edge_bb, topDriver: (s.drivers || [])[0] };
  out.e013 = { before: pick(s0), after: pick(s1) };
  if (s1) { const ids0 = new Set(s0.fragile_spots.map(x => x[0])), ids1 = new Set(s1.fragile_spots.map(x => x[0]));
    out.e013.newlyFragile = [...ids1].filter(x => !ids0.has(x)); out.e013.noLongerFragile = [...ids0].filter(x => !ids1.has(x)); } }
const txt = JSON.stringify(out, null, 1);
if (outFile) fs.writeFileSync(outFile, txt + '\n');
for (const [f, r] of Object.entries(out.files)) console.log(`${f}: ${r.tableModelCompared} table-model answers compared, ${r.pickFlips} picks flipped (${r.kindFlips} to another kind of play), ${r.dropped} dropped, mean |move| ${r.meanAbsMoveBB} BB`);
for (const [k, v] of Object.entries(out.lessons)) console.log(k.padEnd(34), v.before ? `${v.before[0]} ±${v.before[1]}` : '-', '->', `${v.after[0]} ±${v.after[1]}`);
console.log('E013', JSON.stringify(out.e013.before), '->', JSON.stringify(out.e013.after));
