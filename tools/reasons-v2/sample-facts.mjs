#!/usr/bin/env node
// Reasons v2 lane L1: the early 30-spot `facts` sample for lane L2 (research/reasons-v2/sample-facts.json).
// Stratified from data/postflop-club-drills.json: flop/turn/river x heads-up/multiway x facing/checked-to (2 per cell, one close and
// one clear where the cell has both), then topped up to at least 3 four-flush boards and 3 SPR <= 1.5 spots. Facts come from the
// stored options and pick (factsFor, no re-pricing); reads are re-read with B-276. Usage: node tools/reasons-v2/sample-facts.mjs [--n 30]
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { factsFor, reasonFromStored } from '../../js/postflop/poolbr.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const d = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/postflop-club-drills.json')));
const N = +(process.argv[process.argv.indexOf('--n') + 1] || 30) || 30;
const flush4 = (s) => { const sc = [0, 0, 0, 0]; s._spot.board.forEach(c => sc[c & 3]++); return sc.some(n => n >= 4); };
const spr = (s) => { const st = s._spot.stacks, me = +st[s._spot.heroSeat]; const opp = s._spot.live.filter(x => x !== s._spot.heroSeat).map(x => +st[x]); return Math.min(me, Math.max(...opp)) / s.pot; };
const spots = d.spots.slice().sort((a, b) => a.id - b.id), picked = [], has = (s) => picked.includes(s);
for (const st of ['flop', 'turn', 'river']) for (const mw of [false, true]) for (const fc of [true, false]) {
  const cell = spots.filter(s => s.street === st && (s.nPlayers >= 3) === mw && (s.toCall > 0) === fc);
  for (const cl of [true, false]) { const x = cell.find(s => s.close === cl && !has(s)) || cell.find(s => !has(s)); if (x) picked.push(x); }
}
for (const [f, k] of [[flush4, 3], [(s) => spr(s) <= 1.5, 3]]) { let n = picked.filter(f).length; for (const s of spots) { if (n >= k) break; if (f(s) && !has(s)) { picked.push(s); n++; } } }
for (const s of spots) { if (picked.length >= N) break; if (!has(s) && s.street !== 'flop' && s.nPlayers >= 3 && !has(s)) picked.push(s); }
const out = picked.slice(0, Math.max(N, picked.length)).map(s => {
  const t = Date.now(), facts = factsFor(s._spot, { options: s.opts, pick: s.pick, seed: s.seed });
  const reads = reasonFromStored(s._spot, s.opts, s.pick, s.close, { facts }).reads;
  process.stderr.write(`${s.id} ${s.street} ${s.nPlayers}p ${s.toCall > 0 ? 'facing' : 'checked'} ${Date.now() - t}ms tipped=${facts.tipped}\n`);
  return { ...s, reads, facts, strata: { fourFlush: flush4(s), spr: +spr(s).toFixed(2) } };
});
const stat = { n: out.length, flop: out.filter(s => s.street === 'flop').length, turn: out.filter(s => s.street === 'turn').length, river: out.filter(s => s.street === 'river').length,
  multiway: out.filter(s => s.nPlayers >= 3).length, facing: out.filter(s => s.toCall > 0).length, close: out.filter(s => s.facts.close).length,
  fourFlush: out.filter(s => s.strata.fourFlush).length, sprLE1_5: out.filter(s => s.strata.spr <= 1.5).length, tipped: out.filter(s => s.facts.tipped).length };
fs.writeFileSync(path.join(ROOT, 'research/reasons-v2/sample-facts.json'), JSON.stringify({ v: 1, note: 'Reasons v2 L1 sample: drill spots as stored plus `facts` (SPEC Data contract) and B-276 reads. Facts from stored options/pick (no re-pricing).', model: d.model, built: new Date().toISOString().slice(0, 10), stats: stat, spots: out }, null, 1) + '\n');
console.log(JSON.stringify(stat));
