// Phone table in every look, iPhone 17e size (390x844, notch 47, home bar 34), with the layout rules of tools/table-rules.js.
// Plays seeded hands (hero calls/checks), and per look saves: 8-max preflop facing bets, 8-max postflop facing a bet,
// the raise sheet (with a simulated iPhone keyboard when the sheet has a text box), 6-max preflop. Every polled frame is judged.
// The end-of-hand frame is judged too, and each look also plays ClubWPT with the coach on "After I act" (the default).
//   node tools/table-shots.js [--out before] [--looks one] [--hands 14] [--dsf 2] [--root .]
// Exit 1 when any rule breaks on a frame where nothing is animating.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { startServer, launch, sleep, seedScript, settingsScript } from './score/v2/lib.js';
import { RULES, SHEET_RULES, QUICK_RULES } from './table-rules.js';
const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const root = path.resolve(arg('--root', path.join(here, '..'))), out = path.join(here, '../shots/table', arg('--out', 'after'));
const LOOKS = arg('--looks', 'one').split(','), HANDS = +arg('--hands', 14), DSF = +arg('--dsf', 2), MINH = +arg('--min-hands', 5);
const VW = +arg('--w', 390), VH = +arg('--h', 844), SAT = 47, SAB = 34, KB = 336; // iOS keyboard with the suggestion bar, CSS px
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const srv = await startServer(root), browser = await launch();
const report = {};

async function run(look, table, seats, want, coach = 'always') {
  const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: DSF, isMobile: true, hasTouch: true });
  await ctx.addInitScript(seedScript(20261206 + seats));
  await ctx.addInitScript(settingsScript({ speed: 'fast', seats, table, look, coach, orbitReview: false, calibration: false, autoFold: false, skipFlop: process.argv.includes('--skip'), readOrbits: 0 }));
  await ctx.route('**/css/*.css', async (r) => { const res = await r.fetch(); let css = await res.text(); css = css.replaceAll('env(safe-area-inset-top)', SAT + 'px').replaceAll('env(safe-area-inset-bottom)', SAB + 'px'); r.fulfill({ response: res, body: css }); });
  const p = await ctx.newPage(); p.setDefaultTimeout(5000);
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(srv.origin + '/'); await p.waitForSelector('#modeCash');
  if (!process.argv.includes('--tab')) await p.evaluate(() => document.documentElement.classList.add('ios-pwa')); // his iPhone home-screen app (top blur band); --tab = a browser tab
  await p.click('#modeCash'); await sleep(700);
  const sfx = coach === 'always' ? '' : '-' + coach, tag = `${look}-${seats}p${sfx}`, got = {}, viol = [];
  const shot = async (name) => { const f = `${look}-${seats}p${sfx}-${name}.png`; await p.screenshot({ path: path.join(out, f) }); return f; };
  const panelOn = () => p.evaluate(() => document.getElementById('panel')?.classList.contains('on'));
  let hands = 0, frames = 0;
  for (let k = 0; k < 3000 && hands < HANDS && (want.some(w => !got[w]) || hands < MINH); k++) {
    if (await panelOn()) { await p.click('#panelClose').catch(() => {}); await sleep(200); continue; }
    const a = await p.evaluate(() => [...document.querySelectorAll('#actions button[data-a]')].map(b => b.dataset.a));
    if (!a.length) { await sleep(60); continue; }
    if (a.includes('next')) { // end of hand: judge the result frame too (shown cards on screen, hand name clear of the position circle; R1 B-048)
      await sleep(700); frames++;
      for (const x of await p.evaluate('(' + RULES + ')()')) viol.push({ hand: hands, end: true, ...x });
      if (!got.showdown && await p.evaluate(() => !!document.querySelector('#seats .mini .card'))) got.showdown = await shot('showdown');
      hands++; await p.click('#actions [data-a="next"]').catch(() => {}); await sleep(300); continue; }
    // wide text: his real stacks read 354.1 or 683.9, not 100: once per hand, bots get extra chips with a decimal (bigger stacks only)
    await p.evaluate((h) => { const g = window.__poker.game(); if (g.__wideHand === g.handNo) return; g.__wideHand = g.handNo; g.players.forEach((q, i) => { if (!q.isHero && !q.out && q.stack < 3000) q.stack += 10 * ((i * 977 + h * 131) % 560) + 1 + (i % 9); }); window.__poker.render(); }, hands);
    await sleep(650); // let chips pop in and placement settle
    frames++;
    const v = await p.evaluate('(' + RULES + ')()');
    for (const x of v) viol.push({ hand: hands, ...x });
    const st = await p.evaluate(() => { const g = window.__poker.game(); return { street: g.street, bets: g.players.filter(q => q.bet > 0 && !q.isHero).length, cur: g.currentBet }; });
    if (st.street === 'preflop' && st.bets >= 3 && want.includes('preflop') && !got.preflop) got.preflop = await shot('preflop');
    if (st.street !== 'preflop' && st.cur > 0 && want.includes('postflop') && !got.postflop) got.postflop = await shot('postflop-' + st.street);
    if (a.includes('raise')) { const q = await p.evaluate('(' + QUICK_RULES + ')()'); for (const x of q) viol.push({ hand: hands, seat: 'quick', ...x }); }
    if (want.includes('raise') && !got.raise && a.includes('more')) {
      if (!got.quick) got.quick = await shot('quick-row');
      await p.click('#actions [data-a="more"]'); await sleep(500);
      const kb = await p.evaluate(() => !!document.getElementById('raiseInput'));
      if (kb) { // Chromium has no on-screen keyboard: lift the sheet through the app's own function and draw the keyboard where iOS puts it
        await p.evaluate((k) => { window.__poker.liftSheets?.(k); const d = document.createElement('div'); d.id = 'fakeKb'; d.style.cssText = `position:fixed;left:0;right:0;bottom:0;height:${k}px;background:#d1d3d9;z-index:9999;display:grid;place-items:center;color:#555;font:600 15px system-ui`; d.textContent = 'iPhone keyboard (simulated, 336 px)'; document.body.appendChild(d); }, KB);
        await sleep(350);
        for (const x of await p.evaluate('(' + SHEET_RULES + ')(' + KB + ')')) viol.push({ hand: hands, seat: 'sheet', ...x });
      }
      got.raise = await shot('raise-sheet');
      if (kb) {
        await p.type('#raiseInput', '7.5'); await sleep(250); got.raiseTyped = await shot('raise-typed');
        await p.fill('#raiseInput', '0.5'); await sleep(200); got.raiseLow = await shot('raise-below-min');
        await p.click('#raiseSlider', { position: { x: 120, y: 10 } }).catch(() => {}); await sleep(200); got.raiseSlider = await shot('raise-slider');
        await p.evaluate(() => { window.__poker.liftSheets?.(0); document.getElementById('fakeKb')?.remove(); });
      }
      await p.evaluate(() => document.getElementById('sheetBg').click()); await sleep(400);
    }
    if (seats === 8 && hands >= 3 && !got.profile) { // tap a seat: its profile (stack, VPIP, PFR)
      const id = await p.evaluate(() => document.querySelector('#seats .seat:not(.folded)')?.id || document.querySelector('#seats .seat')?.id);
      if (id) { await p.click('#' + id + ' .pos').catch(() => {}); await sleep(500); if (await panelOn()) { got.profile = await shot('profile'); await p.click('#panelClose').catch(() => {}); await sleep(300); } }
    }
    const pick = a.includes('check') ? 'check' : a.includes('call') ? 'call' : 'fold';
    await p.click(`#actions [data-a="${pick}"]`).catch(() => {}); await sleep(80);
  }
  const byRule = {}; for (const x of viol) byRule[x.rule] = (byRule[x.rule] || 0) + 1;
  report[tag] = { frames, hands, violations: viol.length, byRule, sample: [...new Set(viol.map(x => `${x.rule} ${x.seat}: ${x.what}`))].slice(0, 12), shots: got, errs };
  await ctx.close();
}
for (const look of LOOKS) {
  await run(look, 'clubwpt', 8, ['preflop', 'postflop', 'raise']);
  await run(look, '6max', 6, ['preflop', 'postflop']);
  await run(look, 'clubwpt', 8, ['postflop'], 'after'); // the default coach mode (R1 B-013): the last grade sits beside the size row
}
await browser.close(); srv.close();
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 1));
let total = 0; for (const [k, r] of Object.entries(report)) { total += r.violations; console.log(`${k}: frames ${r.frames} hands ${r.hands} broken ${r.violations} ${JSON.stringify(r.byRule)}${r.errs.length ? ' ERR ' + r.errs[0] : ''}`); for (const s of r.sample.slice(0, 5)) console.log('   ' + s); }
console.log('TOTAL broken rules', total, '->', out);
process.exit(total ? 1 : 0);
