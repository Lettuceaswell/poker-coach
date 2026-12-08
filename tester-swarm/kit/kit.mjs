// Tester Swarm drive kit (Round 02+). Lives in the project so it survives context clears.
//   import { openApp, sleep, ORIGIN } from '/home/lettuceaswell/Projects/poker-coach/tester-swarm/kit/kit.mjs';
//   const app = await openApp({ profile: 'veteran', shotDir: '<work>/shots' });
//   await app.page.click('#modeCash'); await app.act('call');   // waits for the coach's answer first, like a human
//   await app.travel(3);                                         // move the phone's clock 3 days forward, then reload
// Server: http://127.0.0.1:8765 serving the project root. Start it once per swarm with
//   python3 -m http.server 8765 --bind 127.0.0.1   (from the project root, in the background)
// profile: 'fresh' = true first launch, NOTHING pre-written (the app's own defaults apply);
//          'fresh-club' = first launch with only the ClubWPT table chosen;
//          'veteran' = kit/profiles/veteran.json (graded ClubWPT history, a postflop leak near closing; build with build-profile.mjs).
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { chromium } from '/home/lettuceaswell/Projects/poker-coach/node_modules/playwright-core/index.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
export const ORIGIN = process.env.KIT_ORIGIN || 'http://127.0.0.1:8765'; // a lane worktree serves its own copy: KIT_ORIGIN=http://127.0.0.1:<port>
export const DAY = 86400000;
export const sleep = (ms) => new Promise(r => setTimeout(r, ms));
export async function openApp({ profile = 'fresh', viewport = { width: 390, height: 844 }, insets = [47, 34], shotDir = null, offline = false, slowNet = false, startDays = 0 } = {}) {
  const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  let seed = {};
  if (profile === 'veteran') seed = JSON.parse(fs.readFileSync(path.join(here, 'profiles/veteran.json'), 'utf8'));
  else if (profile === 'fresh-club') seed = { 'poker-coach-v1': JSON.stringify({ settings: { table: 'clubwpt', seats: 8 } }) };
  else if (profile !== 'fresh') seed = JSON.parse(fs.readFileSync(profile, 'utf8')); // a path to any saved profile
  await ctx.addInitScript((s) => { try { if (!localStorage.getItem('__swarm_seeded')) { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); localStorage.setItem('__swarm_seeded', '1'); } } catch (e) {} }, seed);
  await ctx.route('**/css/*.css', async (r) => { const res = await r.fetch(); let css = await res.text(); css = css.replaceAll('env(safe-area-inset-top)', insets[0] + 'px').replaceAll('env(safe-area-inset-bottom)', insets[1] + 'px'); r.fulfill({ response: res, body: css }); });
  if (slowNet) await ctx.route('**/*', async (r) => { await sleep(400); r.continue(); });
  const page = await ctx.newPage(); page.setDefaultTimeout(8000);
  let now = Date.now() + startDays * DAY;
  await page.clock.install({ time: now });
  await page.clock.resume();
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(ORIGIN + '/'); await page.waitForSelector('#modeCash').catch(() => {});
  if (offline) await ctx.setOffline(true);
  let n = 0; if (shotDir) fs.mkdirSync(shotDir, { recursive: true });
  const shot = async (name, full = false) => { if (!shotDir) return null; await sleep(300); const f = `${shotDir}/${String(++n).padStart(2, '0')}-${name}.png`; await page.screenshot({ path: f, fullPage: full }); return f; };
  const seen = () => page.evaluate(() => { const p = document.getElementById('panel'); return (p && p.classList.contains('on') ? p : document.body).innerText.slice(0, 4000); });
  // Wait like a person who looks at the spot: until the coach's "vs this table" answer for this decision is ready (or gives up).
  // Returns { state: 'ready'|'estimate'|'working'|'none', ms }. Preflop has no table job: returns 'none' at once.
  const waitAnswer = async (maxMs = 15000) => { const t = Date.now(); for (;;) { const s = await page.evaluate(() => { const g = window.__poker.game(); if (!g || g.street === 'preflop') return 'none'; return window.__poker.br.job()?.state || 'none'; }); if (s !== 'working' || Date.now() - t > maxMs) return { state: s, ms: Date.now() - t }; await sleep(100); } };
  // Act as the hero: 'fold' (= swipe up) | 'check' | 'call' | 'raise' (to = chips, default = the Raise button's size). Waits for the answer unless fast:true.
  const act = async (type, { to, fast = false, maxMs } = {}) => { const w = fast ? { state: 'skipped', ms: 0 } : await waitAnswer(maxMs); await page.evaluate(([t, to]) => { const b = document.querySelector('#actions [data-a="raise"]'); window.__poker.act(t, t === 'raise' ? (to ?? (b ? +b.dataset.to : undefined)) : undefined); }, [type, to]); await sleep(150); return w; };
  const fold = () => act('fold', { fast: true });
  // Move the phone's clock forward by `days` and reload (spaced reviews, due counts, leak-closed over days).
  const travel = async (days) => { now += days * DAY; await page.clock.setSystemTime(now); await page.reload(); await page.waitForSelector('#modeCash').catch(() => {}); };
  return { browser, ctx, page, shot, seen, act, fold, waitAnswer, travel, errors, close: () => browser.close() };
}
