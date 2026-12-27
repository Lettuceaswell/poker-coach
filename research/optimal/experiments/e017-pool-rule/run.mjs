// node run.mjs <part> <parts>: the 114 Ladder spots under today's rule (two seeds: the noise floor), the reading rule, and everyone reading fully.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import * as G from './engine.gen.mjs'; import { brAnswerMulti } from './multi.gen.mjs'; import { CLUB_WEIGHTS } from '../../../../js/bots.js'; import { ITEMS, buildSpot } from '../../../../tools/build-club-post-items.js';
const H = path.dirname(fileURLToPath(import.meta.url)), M = JSON.parse(fs.readFileSync(path.join(H, 'models.json'), 'utf8')), [part, parts] = process.argv.slice(2).map(Number);
for (const k of ['read', 'full']) G.ALT_POOLS['e017-' + k] = { personas: M[k], weights: { ...CLUB_WEIGHTS }, reads: true };
const f = path.join(H, 'out', part + '.jsonl'); fs.writeFileSync(f, '');
ITEMS.forEach((it, i) => { if (i % parts !== part) return; const spot = buildSpot(it);
  for (const [model, pool, seed] of [['base', 'clubwpt', 7], ['base2', 'clubwpt', 90001], ['read', 'e017-read', 7], ['full', 'e017-full', 7]]) { const t0 = Date.now(); let row;
    try { const r = brAnswerMulti(spot, { seed, pool, robust: false, sensitivity: false, samples: 600 }); row = { pick: r.pick, opts: r.options.map(o => ({ key: o.key, bb: o.bb, lo: o.lo, hi: o.hi })) }; } catch (e) { row = { error: String(e.stack || e) }; }
    fs.appendFileSync(f, JSON.stringify({ i, id: it.id, rung: it.rung, street: spot.street, n: spot.live.length, potBB: spot.pot / spot.bb, model, sec: (Date.now() - t0) / 1000, ...row }) + '\n'); } });
