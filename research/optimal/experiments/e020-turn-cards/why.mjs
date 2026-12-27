// Which shared draw moves a flop answer? Spread over 8 seeds: today / every turn card / 400 stand-in hands / both. node why.mjs <id>
import { variant, ALL, HANDS } from './lib.mjs'; import { ITEMS, buildSpot } from '../../../../tools/build-club-post-items.js';
const id = process.argv[2], s = buildSpot(ITEMS.find(x => x.id.endsWith(':' + id)));
for (const [n, e] of [['today', []], ['all turn cards', [ALL]], ['400 hands', [HANDS]]]) { const P = await variant(n.replace(/\W/g, '') + id, e), v = [], t0 = Date.now(); let hw = 0;
  for (let k = 0; k < 8; k++) { const r = P.brAnswer(s, { seed: 1000 + k * 7919, robust: false, sensitivity: false, samples: 400 }), c = r.options.find(o => o.key === 'call' || o.key === 'check'); v.push(c.bb); hw += (c.hi - c.lo) / 2 / 8; }
  const m = v.reduce((a, b) => a + b) / 8, sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / 7);
  console.log(`${id} ${n.padEnd(15)} mean ${m.toFixed(1)}  seed spread (SD) ${sd.toFixed(2)}  said (SD) ${(hw / 1.96).toFixed(2)}  ${((Date.now() - t0) / 8000).toFixed(1)} s`); }
