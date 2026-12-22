// Merge two or more `solve pool` runs (visit-weighted per node) -> data/preflop-8-pool.{bin,vis}[.gz], .log and .stamp.json.
//   node tools/pfreal/pool-finish.mjs <value table.json> <minutes per run> <seed>:<prefix> [<seed>:<prefix> ...]
import fs from 'fs'; import os from 'os'; import zlib from 'zlib'; import crypto from 'crypto'; import { execFileSync } from 'child_process';
import { mergeSeeds } from '../merge-seeds.js'; import { buildPoolTree } from '../../js/preflop-pool.js'; import { PERSONA_HASH } from '../pool-lock.js';
const [table, minutes, ...runs] = process.argv.slice(2), sha = b => crypto.createHash('sha256').update(b).digest('hex'), rd = f => fs.readFileSync(f);
const L = buildPoolTree(8), off = new Int32Array(L.tree.nodes.length).fill(-1); let size = 0; for (const n of L.tree.nodes) if (!n.term) { off[n.id] = size; size += 169 * n.acts.length; }
const seeds = runs.map(r => +r.split(':')[0]), files = runs.map(r => r.slice(r.indexOf(':') + 1));
const m = mergeSeeds({ tree: L.tree, off, size, count: L.tree.nodes.length }, files.map(f => ({ bin: rd(f + '.bin'), vis: rd(f + '.vis') })));
for (const e of ['bin', 'vis']) { fs.writeFileSync(`data/preflop-8-pool.${e}`, m[e]); fs.writeFileSync(`data/preflop-8-pool.${e}.gz`, zlib.gzipSync(m[e], { level: 9 })); }
const src = ['tools/pfreal/solve.c', 'tools/pfreal/export.mjs', 'tools/pfreal/fit.mjs', 'tools/pool-lock.js', 'tools/limp-lock.js', 'js/preflop-pool.js', 'js/preflop-limp.js', 'js/preflop-tree.js', 'js/bots.js'], git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim();
const dec = L.tree.nodes.filter(n => !n.term), stamp = { v: 1, kind: 'preflop-8-pool', method: 'tools/pfreal: heads-up flops scored with values measured from our own flop solves; 3+ way pots use the old flat guess',
  specSha: sha(rd('SOLVE-SPEC.md')), commit: git('rev-parse', 'HEAD'), dirty: git('status', '--porcelain', '--', ...src) !== '',
  inputs: { 'data/eq169.bin': sha(rd('data/eq169.bin')), base: { file: 'data/preflop-8.bin', sha256: sha(rd('data/preflop-8.bin')) }, valueTable: sha(rd(table)), personaHash: PERSONA_HASH, solveFiles: Object.fromEntries(src.map(f => [f, sha(rd(f))])) },
  rake: { pct: .05, capBB: 6, stake: '0.05/0.10', where: 'showdown terminals only (no flop, no drop)' }, limpLock: 1, p: .9, prior: 10, seeds, minutes: seeds.map(() => +minutes),
  quality: { decisionNodesReached: dec.filter(n => m.vis[n.id] > 0).length, decisionNodes: dec.length }, outputs: { 'preflop-8-pool.bin': sha(m.bin), 'preflop-8-pool.vis': sha(m.vis) }, host: os.hostname(), built: new Date().toISOString() };
fs.writeFileSync('data/preflop-8-pool.stamp.json', JSON.stringify(stamp, null, 1) + '\n'); fs.writeFileSync('data/preflop-8-pool.log', `vs-this-table preflop file, built by tools/pfreal/pool-finish.mjs; details in preflop-8-pool.stamp.json\nseeds ${seeds.join(', ')}, ${minutes} min each on 13 threads\n`);
console.log(JSON.stringify(stamp.quality), 'thin', m.thin);
