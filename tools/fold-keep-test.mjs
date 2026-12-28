/* A fold he opened in the Why panel stays open when a late answer rebuilds the panel: node tools/fold-keep-test.mjs [root]
   Plays on until it has seen two rebuilds.
   Before v189 the "More" details shut by themselves about a second after he opened them, on 3 of 10 postflop decisions. */
import path from 'path';
import { clubPage, withEnv, walkHands, openWhy, sleep } from './score/v8/ui-lib.js';
const root = path.resolve(process.argv[2] || '.'); let n = 0, rebuilt = 0, shut = 0, bad = 0;
const ok = (c, m, x = '') => { if (!c) bad++; console.log(`${c ? 'ok  ' : 'FAIL'} ${m} ${JSON.stringify(x)}`); };
await withEnv(root, {}, async (env) => {
  const p = await clubPage(env, { size: { name: '430x932', width: 430, height: 932 }, seed: 20261203, throttle: 4 });
  await walkHands(p, { maxHands: 80, maxMs: 150000, wait: 6000, stop: () => rebuilt >= 2 || n >= 24, onDecision: async () => {
    if (!await openWhy(p)) return; n++;
    const tag = await p.evaluate(() => { const e = [...document.querySelectorAll('#panelBody details[data-more]')].pop(); if (!e) return false; e.__mine = 1; return e.open; });
    await sleep(1500);
    const now = await p.evaluate(() => { const e = [...document.querySelectorAll('#panelBody details[data-more]')].pop(); return e ? { same: !!e.__mine, open: e.open } : null; });
    if (tag && now) { if (!now.same) rebuilt++; if (!now.open) shut++; }
    await p.evaluate(() => document.querySelector('#panelClose')?.click()); await sleep(300);
  } });
});
ok(rebuilt > 0, 'the panel was rebuilt under an open fold at least once', { decisions: n, rebuilt });
ok(shut === 0, 'no fold he opened shut by itself', { shut });
console.log(bad ? `${bad} FAILED` : 'ALL PASS'); process.exit(bad ? 1 : 0);
