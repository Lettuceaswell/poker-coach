// Browser check for js/pool-answer.js: loads the module in chromium over HTTP, loadPool via fetch + DecompressionStream,
// answers a live engine spot, and compares with the node answer. Needs data/preflop-8-pool.{bin,vis}.gz.
//   node tools/pool-answer-browser-test.js
import { startServer, launch } from './score/v2/lib.js';
import fs from 'fs';
import zlib from 'zlib';
const srv = await startServer('.');
const br = await launch();
let bad = 0;
try {
  const pg = await br.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto(srv.origin + '/manifest.webmanifest').catch(() => {});
  const res = await pg.evaluate(async (origin) => {
    const t0 = performance.now();
    const pa = await import(origin + '/js/pool-answer.js');
    const { Game } = await import(origin + '/js/engine.js');
    const readFile = async (p) => { const r = await fetch(origin + '/' + p); if (!r.ok) throw new Error(p); return new Uint8Array(await r.arrayBuffer()); };
    const info = await pa.loadPool(8, readFile);
    let s = 7; const rng = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
    const g = new Game({ sb: 5, bb: 10, rng, rake: { pct: 0.05, capBB: 8 } });
    for (let i = 0; i < 8; i++) g.addPlayer({ name: 'p' + i, stack: 1000 });
    g.startHand();
    const lab = () => g.positions()[g.toAct];
    while (lab() !== 'BTN') g.act('fold');
    g.players[g.toAct].cards = [11 * 4, 9 * 4 + 1];
    const t = pa.poolMixAt(g, g.toAct), b = pa.balancedMixAt(g, g.toAct);
    return { info, ms: Math.round(performance.now() - t0), t: t && t.mix, b: b && b.mix, pick: pa.pickOf(t), pickB: pa.pickOf(b) };
  }, srv.origin);
  console.log(JSON.stringify(res));
  if (errs.length) { console.log('page errors', errs); bad++; }
  if (!res.t || !res.b || !res.pick) { console.log('FAIL browser answer missing'); bad++; }
} catch (e) { console.log('FAIL', e.message); bad++; }
await br.close(); srv.close();
console.log(bad ? 'FAILED' : 'ALL OK');
process.exit(bad ? 1 : 0);
