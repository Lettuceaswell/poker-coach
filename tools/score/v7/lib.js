// Gauge v7 shared helpers: ephemeral server, 3 viewports with safe-area rewrite, network guard, check collector, hand driver.
import fs from 'fs'; import path from 'path';
import { pathToFileURL, fileURLToPath } from 'url';
import { startServer, launch, sleep, seedScript, settingsScript } from '../v2/lib.js';
import { Checks, sec, tap, visCount, visText, isVis, waitVis } from '../v6/lib.js';
import { installNetworkGuard } from '../v6/vetoes.js';
export { startServer, launch, sleep, seedScript, settingsScript, Checks, sec, tap, visCount, visText, isVis, waitVis };
export const here = path.dirname(fileURLToPath(import.meta.url));
export const SIZES = [{ name: '430x932', width: 430, height: 932, dsf: 3, mobile: true, phone: true }, { name: '390x844', width: 390, height: 844, dsf: 1, mobile: true, phone: true }, { name: '1366x768', width: 1366, height: 768, dsf: 1, mobile: false, phone: false }];
export const SAT = 47, SAB = 34;
export const mulberry32 = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const importRoot = (root, rel) => import(pathToFileURL(path.join(root, rel)).href);
export const exists = (root, rel) => fs.existsSync(path.join(root, rel));

// o: {size (SIZES entry), seed, settings, sw (allow service workers), delay (regex source -> ms), noGoto}
export async function newPage(env, o = {}) {
  const sz = o.size || SIZES[0];
  const ctx = await env.browser.newContext({ viewport: { width: sz.width, height: sz.height }, deviceScaleFactor: sz.dsf, isMobile: sz.mobile, hasTouch: sz.mobile, serviceWorkers: o.sw ? 'allow' : 'block' });
  await installNetworkGuard(ctx, env.origin, env.sink);
  if (o.delay) await ctx.route(new RegExp(o.delay.re), async (r) => { await sleep(o.delay.ms); try { await r.continue(); } catch {} });
  await ctx.route('**/css/*.css', async (r) => { const res = await r.fetch(); let css = await res.text(); if (sz.phone) css = css.replaceAll('env(safe-area-inset-top)', SAT + 'px').replaceAll('env(safe-area-inset-bottom)', SAB + 'px'); r.fulfill({ response: res, body: css }); });
  await ctx.addInitScript(seedScript(o.seed ?? 12345));
  await ctx.addInitScript(settingsScript({ speed: 'fast', seats: 6, coach: 'after', orbitReview: false, ...(o.settings || {}) }));
  const p = await ctx.newPage(); p.setDefaultTimeout(o.timeout || +process.env.PAGE_MS || 6000);
  p.errs = []; p.on('pageerror', e => { p.errs.push(e.message); env.pageErrors.push(e.message); });
  p.__ctx = ctx; p.__size = sz;
  if (!o.noGoto) { await p.goto(env.origin + '/'); await p.waitForSelector('#modeCash'); }
  return p;
}
export const closePage = (p) => p.__ctx.close().catch(() => {});

// Select a table in the real Settings DOM. Returns {ok, bodyTable, seats}. Never throws.
export async function selectTable(p, table, seats) {
  const out = { ok: false };
  try {
    if (await p.$('#moreSheet') && await isVis(p, '#menuAllBtn')) { await tap(p, '#menuAllBtn'); await sleep(500); } // four doors: Settings is a tile in More
    if (await isVis(p, '#menuSettings')) await tap(p, '#menuSettings'); else await tap(p, '#gearBtn');
    await sleep(250);
    const sel = `[data-key="table"][data-v="${table}"]`;
    if (!(await p.$(sel))) { out.reason = 'no ' + sel + ' in Settings'; return out; }
    await p.click(sel); await sleep(150);
    if (seats && table === 'clubwpt') { const s = `[data-key="seats"][data-v="${seats}"]`; if (await p.$(s)) { await p.click(s).catch(() => {}); await sleep(120); } }
    await p.evaluate(() => document.getElementById('sheetBg')?.click()); await sleep(250);
    out.bodyTable = await p.evaluate(() => document.body.dataset.table || null);
    out.ok = table === '6max' ? true : out.bodyTable === 'clubwpt';
    if (!out.ok) out.reason = 'body[data-table] is ' + out.bodyTable;
  } catch (e) { out.reason = String(e.message).split('\n')[0]; }
  return out;
}
export async function startPlay(p) { await p.click('#modeCash'); }
export const heroTurn = (p) => p.evaluate(() => { const b = [...document.querySelectorAll('#actions button[data-a]')].filter(x => x.getBoundingClientRect().width > 1).map(x => x.dataset.a); return b.some(a => /^(fold|check|call)$/.test(a)) ? b : null; });
export const handOver = (p) => p.evaluate(() => !!document.querySelector('#actions button[data-a="next"]'));
export async function waitHero(p, ms = 12000) { const t = Date.now(); while (Date.now() - t < ms) { const b = await heroTurn(p); if (b) return b; if (await handOver(p)) return null; await sleep(60); } return null; }
// play one decision with policy fn(buttons)->data-a; returns the action or null
export async function act(p, pol) { const b = await waitHero(p); if (!b) return null; const a = pol(b); await p.click(`#actions button[data-a="${a}"]`, { timeout: 2500 }).catch(() => {}); await sleep(120); return a; }
export async function playHands(p, nHands, pol, o = {}) {
  let decisions = 0, hands = 0;
  for (let h = 0; h < nHands; h++) {
    if (!(await handOver(p)) && h === 0) await startPlay(p).catch(() => {});
    const t0 = Date.now();
    while (Date.now() - t0 < 30000) {
      if (await p.evaluate(() => document.getElementById('panel')?.classList.contains('on'))) { await p.click('#panelClose').catch(() => {}); await sleep(100); }
      if (await handOver(p)) break;
      const a = await act(p, pol); if (a) { decisions++; o.onDecision && await o.onDecision(p, decisions); }
    }
    hands++;
    if (await handOver(p)) { await p.click('#actions button[data-a="next"]').catch(() => {}); await sleep(150); }
  }
  return { decisions, hands };
}
export const callPolicy = (b) => b.includes('call') ? 'call' : b.includes('check') ? 'check' : 'fold';
export const mixedPolicy = (rng) => (b) => { const r = rng(); if (r < 0.15 && b.includes('fold')) return 'fold'; return callPolicy(b); };
export const readStore = (p, k) => p.evaluate((k) => localStorage.getItem(k), k);
export const readJSON = async (p, k) => { try { return JSON.parse(await readStore(p, k)); } catch { return null; } };
// wrap a category module absent/crashed -> zero rows
export const zeroRows = (cat, max, reason) => [{ id: cat + '.unavailable', category: cat, points: 0, max, reason }];
