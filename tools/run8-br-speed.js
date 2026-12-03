#!/usr/bin/env node
// Worker-path + speed check for the pool BR engine (VAL-BR-007 measurement; owned by w-br-table, first version here).
// Runs js/postflop/poolbr-worker.js in Chromium at 4x CPU throttle on seeded ClubWPT decisions; prints p50/p95 and MET/MISSED.
// Exit 1 only if the worker path itself is broken (no result / wrong shape / hidden-info difference vs the sync call).
import { startServer, launch } from './score/v2/lib.js';
import { seededDecision, spotFromGame } from './run8-br-lib.js';
import { brAnswer } from '../js/postflop/poolbr.js';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const N = +(process.argv.find(a => a.startsWith('--n='))?.slice(4) || 24);
const spots = [];
for (let seed = 30000; spots.length < N && seed < 31500; seed++) {
  const street = ['flop', 'turn', 'river'][seed % 3];
  const r = seededDecision(seed, { seats: [2, 3, 6, 8][seed % 4], street });
  if (r) spots.push(spotFromGame(r.game, r.hero));
}
const srv = await startServer(root);
const browser = await launch();
const ctx = await browser.newContext();
const page = await ctx.newPage();
await page.goto(srv.origin + '/tools/run8-br-blank.html');
const cdp = await ctx.newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
await page.evaluate(() => {
  window.__w = new Worker('/js/postflop/poolbr-worker.js', { type: 'module' });
  window.__ask = (spot, opts) => new Promise((res, rej) => {
    const id = Math.random(); const t0 = performance.now(); let prog = 0;
    const h = (ev) => { const m = ev.data; if (m.id !== id) return; if (m.progress != null) prog++; else { window.__w.removeEventListener('message', h); m.error ? rej(new Error(m.error)) : res({ result: m.result, ms: performance.now() - t0, prog }); } };
    window.__w.addEventListener('message', h); window.__w.postMessage({ id, spot, opts });
  });
});
const times = [], rows = {}; let bad = 0, progressMsgs = 0, noProg = 0;
await page.evaluate(() => { window.__lt = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push(Math.round(e.duration)); }).observe({ entryTypes: ['longtask'] }); } catch (e) { /* none */ } });
await page.evaluate((s) => window.__ask(s, { seed: 1 }), spots[0]); // warm the worker (module load)
for (const sp of spots) {
  const r = await page.evaluate(([s]) => window.__ask(s, { seed: 5 }), [sp]);
  times.push(r.ms); progressMsgs += r.prog; if (!r.prog) noProg++;
  (rows[`${sp.street} ${sp.live.length <= 2 ? 'HU' : sp.live.length === 3 ? '3-way' : '4+-way'}`] ||= []).push(r.ms);
  const ok = r.result && Array.isArray(r.result.options) && r.result.pick && r.result.continuation && r.result.model;
  if (!ok) bad++;
}
// same result through the worker as through the sync call (samples fixed => deterministic)
const sp = spots[1];
const w = await page.evaluate(([s]) => window.__ask(s, { seed: 9, samples: 48, robust: false }), [sp]);
const local = brAnswer(sp, { seed: 9, samples: 48, robust: false });
// Math.exp/pow differ in the last digit between node's V8 and Chromium's, so compare numbers to 7 decimals
const strip = (r) => { const c = JSON.parse(JSON.stringify(r)); delete c.ms; return JSON.stringify(c, (k, v) => (typeof v === 'number' ? Math.round(v * 1e7) / 1e7 : v)); };
const same = strip(w.result) === strip(local);
if (!same) { const a = JSON.parse(strip(w.result)), b = JSON.parse(strip(local)); for (const k of Object.keys(a)) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) console.log('differs:', k, JSON.stringify(a[k]).slice(0, 300), '|', JSON.stringify(b[k]).slice(0, 300)); }
const longTasks = await page.evaluate(() => window.__lt);
await browser.close(); srv.close();
times.sort((a, b) => a - b);
const q = (p) => times[Math.min(times.length - 1, Math.floor(p * times.length))];
console.log(`worker answers: ${times.length}, malformed ${bad}, progress messages ${progressMsgs}, worker == sync result: ${same}`);
console.log(`4x CPU throttle: p50 ${q(0.5).toFixed(0)} ms (target <= 1500: ${q(0.5) <= 1500 ? 'MET' : 'MISSED'}), p95 ${q(0.95).toFixed(0)} ms (target <= 2500: ${q(0.95) <= 2500 ? 'MET' : 'MISSED'})`);
const qq = (a, p) => { const t = [...a].sort((x, y) => x - y); return t[Math.min(t.length - 1, Math.floor(p * t.length))]; };
console.log('| street / players | n | p50 ms | p95 ms | max ms |\n|---|---|---|---|---|');
for (const k of Object.keys(rows).sort()) console.log(`| ${k} | ${rows[k].length} | ${qq(rows[k], 0.5).toFixed(0)} | ${qq(rows[k], 0.95).toFixed(0)} | ${Math.max(...rows[k]).toFixed(0)} |`);
console.log(`answers with progress messages before the result: ${times.length - noProg}/${times.length}; main-thread long tasks (> 50 ms) on the page that hosts the worker: ${longTasks.length} (the engine runs in the worker)`);
process.exit(bad || !same ? 1 : 0);
