// Run 6 w-drill-target (VAL-PT-001/002): drills aim at the top leak by cost; every item names its leak or says why.
// Unit: 200 sessions of 10 planned slots per profile (focus share 50-85%, item 1 on focus, fresh too).
// Browser: first 10 items on seeded histories (river-unfaced top like Levi's, preflop top, fresh + postflop top), then 20 items DOM dump at 430x932.
// Usage: node tools/run6-drill-target-test.js [--root .]
import { homeAll } from './lib/home-all.mjs'; // ROADMAP F.2: reach the Everything view's buttons from Home
import fs from 'fs'; import path from 'path';
import { fileURLToPath } from 'url';
import { startServer, launch, sleep, seedScript, settingsScript } from './score/v2/lib.js';
import { planDrills, focusOf, createSession, nextItem, leakLine, FOCUS_MIN, FOCUS_MAX } from '../js/drill-plan.js';
const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const root = path.resolve(arg('--root', path.join(here, '..')));
let fails = 0; const bad = (m) => { fails++; console.log('FAIL', m); };
const ok = (m) => console.log('ok  ', m);

const leak = (key, ev, n = 12) => ({ key, label: key, n, cost: ev, ev, last: 1 });
const hist = (leaks, drillsN) => ({ hands: [], orbit: 1, orbitStart: 0, reviews: {}, calib: { n: 0, hits: 0, width: 0 }, evv: 2, chv: 1,
  leaks: Object.fromEntries(leaks.map(l => [l.key, l])), drills: { n: drillsN, good: Math.round(drillsN * 0.7), queue: [], recent: Array.from({ length: Math.min(drillsN, 20) }, (_, i) => (i % 4 ? 1 : 0)), types: {} } });
const PROFILES = {
  'postflop-top (river unfaced)': hist([leak('river first to act|too passive', 9.1), leak('BB vs open|too tight', 3), leak('flop facing a bet|too loose', 2)], 60),
  'postflop-top new key (river checked to)': hist([leak('river checked to|too passive', 9.1), leak('BB vs open|too tight', 3)], 60),
  'preflop-top': hist([leak('BB vs open|too tight', 7), leak('river first to act|too passive', 3), leak('UTG first in|too loose', 2)], 60),
  'fresh + postflop-top': hist([leak('river first to act|too passive', 9.1), leak('BB vs open|too tight', 3)], 0),
  'fresh + preflop-top': hist([leak('SB first in|too loose', 5)], 3),
};
// ---- unit: planner share over 200 draws
const SPOTS = [{ street: 'river', facing: 0 }, { street: 'river', facing: 2 }, { street: 'flop', facing: 0 }, { street: 'flop', facing: 3 }, { street: 'turn', facing: 0 }, { street: 'turn', facing: 2 }];
for (const [name, h] of Object.entries(PROFILES)) {
  const H = { history: h }; let lo = 1, hi = 0, tot = 0, first = 0;
  for (let d = 0; d < 200; d++) { const p = planDrills(H, { n: 10, spots: SPOTS }); lo = Math.min(lo, p.focusShare); hi = Math.max(hi, p.focusShare); tot += p.focusShare; if (p.items[0].focus) first++; }
  const f = focusOf(H, SPOTS), mean = tot / 200;
  const post = /^(flop|turn|river)/.test(f.key);
  const kindOk = planDrills(H, { n: 10, spots: SPOTS }).items.filter(x => x.focus).every(x => x.kind === (post ? 'post' : 'pre'));
  console.log(`unit ${name}: focus=${f.key} share min ${lo.toFixed(2)} mean ${mean.toFixed(2)} max ${hi.toFixed(2)}; item1 focus ${first}/200`);
  if (lo < FOCUS_MIN || hi > FOCUS_MAX || first !== 200 || !kindOk) bad(`unit ${name}`); else ok(`unit ${name}`);
}
{ // no leaks: no focus, still a plan, no focus items
  const p = planDrills({ history: hist([], 0) }, { n: 10 }); if (p.focus || p.items.some(x => x.focus)) bad('no-leak plan has focus'); else ok('no-leak plan has no focus');
  const H = { history: hist([leak('river first to act|too passive', 9)], 0) };
  if (leakLine(H, { focus: false, kind: 'pre', leak: null }).why !== 'New spot to find your level') bad('fresh reason'); else ok('fresh reason line');
  if (leakLine({ history: hist([leak('river first to act|too passive', 9)], 40) }, { focus: false, kind: 'pre', leak: null }).why !== 'Mixing in a preflop spot') bad('mix reason'); else ok('mix reason line');
}
// ---- browser
const srv = await startServer(root), browser = await launch(); homeAll(browser);
const KEY = 'poker-coach-history-v1';
async function session(name, h, count, size = { width: 430, height: 932 }) {
  const ctx = await browser.newContext({ viewport: size, deviceScaleFactor: 3, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  await ctx.route('**/css/*.css', async (r) => { const res = await r.fetch(); let css = await res.text(); css = css.replaceAll('env(safe-area-inset-top)', '47px').replaceAll('env(safe-area-inset-bottom)', '34px'); r.fulfill({ response: res, body: css }); });
  await ctx.addInitScript(seedScript(20261201)); await ctx.addInitScript(settingsScript({ speed: 'fast', seats: 6, table: '6max', coach: 'after' }));
  await ctx.addInitScript(`try{if(!localStorage.getItem('${KEY}'))localStorage.setItem('${KEY}',${JSON.stringify(JSON.stringify(h))})}catch(e){}`);
  const p = await ctx.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(srv.origin + '/'); await p.waitForSelector('#modeDrills'); await p.click('#modeDrills'); await p.waitForSelector('.drill-acts .btn');
  const items = [];
  for (let i = 0; i < count; i++) {
    await p.waitForSelector('.drill-acts .btn:not([disabled])'); await sleep(40);
    const it = await p.evaluate(() => { const d = document.querySelector('[data-judgment^="drill"]'), l = d.querySelector('.drill-leak'), r = l.getBoundingClientRect();
      return { j: d.dataset.judgment, leak: d.dataset.leak, why: d.dataset.why, text: l.textContent.trim(), vis: r.width > 1 && r.height > 1, spot: d.querySelector('.drill-spot').textContent.trim(), lines: Math.round(r.height / parseFloat(getComputedStyle(l).lineHeight || 20)) }; });
    items.push(it);
    await p.click('.drill-acts .btn:nth-child(1)'); await p.waitForSelector('.drill-next'); await p.click('.drill-next');
  }
  await ctx.close(); return { items, errs };
}
const streetOf = (spot) => (/^(Flop|Turn|River)/.exec(spot) || [])[1]?.toLowerCase() || 'preflop';
const facingOf = (spot) => /facing/.test(spot);
for (const [name, h] of Object.entries(PROFILES)) {
  const { items, errs } = await session(name, h, 20);
  const f = focusOf({ history: h }), post = /^(flop|turn|river)/.test(f.key), street = f.key.split(' ')[0], facing = /facing a bet/.test(f.key.split('|')[0]);
  const on = (x) => x.leak === f.key && (post ? streetOf(x.spot) === street && facingOf(x.spot) === facing : x.j === 'drill-preflop' && x.spot.startsWith(f.key.split('|')[0].split(' ')[0]));
  const first10 = items.slice(0, 10), n10 = first10.filter(x => on(x) && !x.why).length; // aimed items; a repeat of a missed spot (it says so) comes on top
  console.log(`\n== ${name} (focus ${f.key}) first 10: ${n10}/10 on focus`);
  first10.forEach((x, i) => console.log(`  ${i + 1} ${x.j.replace('drill-', '')} | ${x.spot} | data-leak="${x.leak}" data-why="${x.why}" | line: ${x.text}`));
  if (n10 < 5 || n10 > 8.5) bad(`${name}: ${n10}/10 on focus`); if (!on(items[0])) bad(`${name}: item 1 not on focus`);
  for (const [i, x] of items.entries()) {
    if (!x.vis || !x.text) bad(`${name} item ${i + 1}: no visible line`);
    if (!x.leak && !x.why) bad(`${name} item ${i + 1}: neither data-leak nor data-why`);
    if (!x.why && x.leak !== f.key) bad(`${name} item ${i + 1}: no reason but off focus`);
    if (x.lines > 1) bad(`${name} item ${i + 1}: line wraps (${x.lines})`);
  }
  if (errs.length) bad(`${name}: pageerrors ${errs.slice(0, 2)}`);
  if (name === 'postflop-top (river unfaced)') { console.log('\n-- DOM dump, 20 consecutive items at 430x932'); items.forEach((x, i) => console.log(`${String(i + 1).padStart(2)} <${x.j} data-leak="${x.leak}" data-why="${x.why}"> .drill-leak="${x.text}"`)); }
}
await browser.close(); srv.close?.();
console.log(fails ? `\n${fails} FAIL` : '\nALL PASS'); process.exit(fails ? 1 : 0);
