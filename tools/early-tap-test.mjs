/* His first tap after opening the app, made before the preflop chart has loaded, is still graded: node tools/early-tap-test.mjs [root]
   The chart files are held back; he acts at once. Before the fix the choice left no record at all.
   Second case: only the "vs this table" chart is late. Before the fix the choice was graded on the balanced chart instead. */
import path from 'path';
import { startServer, launch, sleep, seedScript, settingsScript } from './score/v2/lib.js';
const root = path.resolve(process.argv[2] || '.'), srv = await startServer(root), br = await launch(); let bad = 0;
const ok = (c, m, x = '') => { if (!c) bad++; console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c ? '' : ' ' + JSON.stringify(x)}`); };
for (const [name, late] of [['both charts late', /preflop-?8|preflop.*8.*\.(gz|bin|vis)/], ['table chart late', /preflop-8-pool/]]) {
const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
await ctx.addInitScript(seedScript(20261214)); await ctx.addInitScript(settingsScript({ speed: 'fast', seats: 8, table: 'clubwpt', coach: 'after', autoFold: false, orbitReview: false, calibration: false, readOrbits: 0 }));
const p = await ctx.newPage(), errs = []; p.setDefaultTimeout(60000); p.on('pageerror', e => errs.push(e.message));
let held = 0, open; const gate = new Promise(r => { open = r; });
await ctx.route(late, async (r) => { held++; await gate; await r.continue(); });
await p.goto(srv.origin + '/'); await p.waitForFunction(() => window.__poker?.go); await p.evaluate(() => document.getElementById('modeCash').click());
await p.waitForFunction((bal) => [...document.querySelectorAll('#actions button[data-a]')].some(b => b.dataset.a !== 'next') && (!bal || (window.__poker.coach() && !window.__poker.coach().loading)), name === 'table chart late');
ok(held > 0, name + ': the chart is still on its way when his turn starts', held);
const no = await p.evaluate(() => { const n = window.__poker.game().handNo, b = document.querySelector('#actions button[data-a=raise]'); b.click(); return n; });
await sleep(100); ok(await p.evaluate(() => ![...document.querySelectorAll('#actions button[data-a]')].some(b => b.dataset.a !== 'next')), name + ': his buttons go at once, the tap was taken'); open();
let rec = null; for (let k = 0; k < 900 && !rec; k++) {
  await p.evaluate(() => { const q = [...document.querySelectorAll('#actions button[data-a]')].map(b => b.dataset.a); if (q.length && !q.includes('next')) { const L = window.__poker.game().legal(); window.__poker.act(L.canCheck ? 'check' : 'fold'); } });
  rec = await p.evaluate(async (n) => { const H = await import('/js/history.js'), h = H.clubHands().find(x => x.no === n); return h ? h.decisions.filter(d => d.street === 'preflop').map(d => ({ c: d.chosen, g: d.grade, a: !!d.assisted, k: d.answerKind })) : null; }, no); await sleep(50); }
ok(rec && rec[0] && rec[0].c === 'r' && !rec[0].a, name + ': the raise he made then is in his record as his own', rec);
ok(rec && rec[0] && rec[0].k === 'table', name + ': graded vs this table, the answer he plays by', rec);
ok(!errs.length, name + ': no page errors', errs); await ctx.close(); }
await br.close(); srv.close(); console.log(bad ? `${bad} FAILED` : 'ALL PASS'); process.exit(bad ? 1 : 0);
