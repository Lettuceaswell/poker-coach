// E013: does the "vs this table" pick survive a wrong pool model?
//   node run.mjs models            -> prints the model list (JSON)
//   node run.mjs run <from> <to>   -> prices every Ladder spot under models[from..to), appends rows to out/<from>.jsonl
// A model changes the bots' postflop numbers only (never the preflop ones, which the 72 real cards constrain).
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { ALT_POOLS, ARCH } from '../../../../js/postflop/poolbr.js';
import { brAnswerMulti } from '../../../../tools/multiseed-price.js';
import { CLUB_PERSONAS, CLUB_WEIGHTS } from '../../../../js/bots.js';
import { ITEMS, buildSpot } from '../../../../tools/build-club-post-items.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const GROUPS = { aggr: ['aggr'], bluff: ['bluff', 'bluffR', 'bluffRR'], stick: ['stick'], foldbar: ['fcut', 'fcutL', 'fcutR'], rraise: ['rraise'], noise: ['noise'], mwk: ['mwk'] };
const CAP = { aggr: 0.95, bluff: 0.95, bluffR: 0.95, bluffRR: 0.95, rraise: 0.98 };
const ALL = Object.values(GROUPS).flat();
let seed = 20261217;
const rnd = () => { seed ^= seed << 13; seed >>>= 0; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed / 4294967296; };

function personas(factorOf) { /* factorOf(arch, key) -> multiplier */
  const out = {};
  for (const a of ARCH) {
    const P = { ...CLUB_PERSONAS[a] };
    for (const k of ALL) if (P[k] != null) { P[k] *= factorOf(a, k); if (CAP[k]) P[k] = Math.min(CAP[k], P[k]); }
    out[a] = P;
  }
  return out;
}
const models = [{ name: 'base', kind: 'base', personas: personas(() => 1) }];
for (const [g, keys] of Object.entries(GROUPS)) for (const f of [0.7, 1.3])
  models.push({ name: `${g} x${f}`, kind: 'one', group: g, f, personas: personas((a, k) => (keys.includes(k) ? f : 1)) });
for (let j = 0; j < 24; j++) {
  const draw = {};
  models.push({ name: `joint-${j}`, kind: 'joint', personas: personas((a, k) => (draw[a + k] ??= Math.exp((rnd() * 2 - 1) * Math.log(1 / 0.7)))) });
}

if (process.argv[2] === 'models') { console.log(JSON.stringify(models.map(m => ({ name: m.name, kind: m.kind, group: m.group, f: m.f })))); process.exit(0); }

const from = +process.argv[3], to = Math.min(+process.argv[4], models.length);
fs.mkdirSync(path.join(HERE, 'out'), { recursive: true });
const file = path.join(HERE, 'out', `${from}.jsonl`);
fs.writeFileSync(file, '');
for (let m = from; m < to; m++) {
  const M = models[m], pool = 'e013-' + m;
  /* reads: true (run 2, 2026-12-17): run 1 dropped every spot's seat reads, so its 'base' was not the app's model (DECISIONS D33) */
  ALT_POOLS[pool] = { personas: M.personas, weights: { ...CLUB_WEIGHTS }, reads: true };
  const t0 = Date.now();
  ITEMS.forEach((it, i) => {
    let row;
    try {
      const spot = buildSpot(it);
      /* fixed seed: the same sampled worlds for every model where the engine samples; larger sample than the app's default */
      const r = brAnswerMulti(spot, { seed: 7, pool, robust: false, sensitivity: false, samples: 600, timeBudgetMs: 4000 }); /* run 2: 5 seeds, as the item build */
      row = { m, model: M.name, i, rung: it.rung, id: it.id, street: spot.street, n: spot.live.length, potBB: spot.pot / spot.bb,
        opts: r.options.map(o => ({ key: o.key, bb: o.bb, lo: o.lo, hi: o.hi })), pick: r.pick };
    } catch (e) { row = { m, model: M.name, i, id: it.id, error: String(e.message || e) }; }
    fs.appendFileSync(file, JSON.stringify(row) + '\n');
  });
  console.log(`model ${m} ${M.name}: ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
