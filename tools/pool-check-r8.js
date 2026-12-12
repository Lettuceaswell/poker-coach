#!/usr/bin/env node
// Pool realism check for the shipped CLUB_PERSONAS: runs the v9-pool postflop-stats (was v8; real-card seat mix, 2026-12-11) measure (library import) and writes
// data/pool-check.json {hash, inBand, stats, seeds, hands}. hash = PERSONA_HASH from js/postflop/poolbr.js.
// Usage: node tools/pool-check-r8.js [--seeds 5100005,5100006] [--hands 20000] [--out data/pool-check.json]
// Default seeds are TUNING seeds (not the gauge's 8800001/2). `--frozen` uses the gauge seeds (only after R8-FREEZE).
import fs from 'node:fs'; import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { postflopStatsWorker } from './score/v9-pool/postflop-stats.js';
import * as C from './score/v9-pool/pool-config.js';
import { PERSONA_HASH } from '../js/postflop/poolbr.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const seeds = process.argv.includes('--frozen') ? C.POOL_SEEDS : String(arg('seeds', '5100005,5100006')).split(',').map(Number);
const hands = +arg('hands', C.POOL_HANDS);
const out = path.resolve(ROOT, arg('out', 'data/pool-check.json'));
const runs = await Promise.all(seeds.map(seed => postflopStatsWorker({ root: ROOT, seed, hands })));
const stats = {}; let inBand = true; const failing = [];
for (const k of Object.keys(runs[0].stats)) {
  const per = runs.map(r => r.stats[k]); const ok = per.every(s => s.inBand);
  stats[k] = { band: per[0].band, perSeed: per.map(s => ({ v: s.v == null ? null : +s.v.toFixed(2), n: s.n, inBand: s.inBand })), inBand: ok };
  if (!ok) { inBand = false; failing.push(k); }
}
if (!runs.every(r => r.mixInBand)) { inBand = false; failing.push('seatMix'); }
const res = { gauge: "v9-pool", hash: PERSONA_HASH, inBand, stats, seeds, hands, buckets: runs.map(r => r.buckets), mixInBand: runs.every(r => r.mixInBand), failing };
fs.writeFileSync(out, JSON.stringify(res, null, 1) + '\n');
for (const k of Object.keys(stats)) console.log(k.padEnd(22), stats[k].perSeed.map(s => s.v).join(' / '), 'band', stats[k].band.join('-'), stats[k].inBand ? 'IN' : 'OUT');
console.log('hash', PERSONA_HASH, 'inBand', inBand, failing.join(','));
process.exit(inBand ? 0 : 1);
