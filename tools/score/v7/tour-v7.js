// Run 7 screenshot tour (ClubWPT 8-max). node tools/score/v7/tour-v7.js [--root .] --out tools/score/v7/tour
// 430x932, deviceScaleFactor 3, iOS safe-area insets emulated (47/34 px written into served CSS). Ephemeral port (never 8765/8774/8776).
// Writes NN-name.png plus INDEX.md listing every file and any screen it could not reach.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { startServer, launch, sleep, seedScript } from '../v2/lib.js';
const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const root = path.resolve(arg('--root', path.join(here, '../../..'))), out = path.resolve(arg('--out', path.join(here, 'tour')));
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const srv = await startServer(root), br = await launch();
const ctx = await br.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
await ctx.addInitScript(seedScript(20261203));
await ctx.addInitScript(() => { try { if (!localStorage.getItem('poker-coach-v1')) localStorage.setItem('poker-coach-v1', JSON.stringify({ version: 2, settings: { speed: 'fast', seats: 6, coach: 'always', orbitReview: false, readOrbits: 0.25 } })); } catch (e) {} });
await ctx.route('**/css/*.css', async (r) => { const res = await r.fetch(); const css = (await res.text()).replaceAll('env(safe-area-inset-top)', '47px').replaceAll('env(safe-area-inset-bottom)', '34px'); r.fulfill({ response: res, body: css }); });
const p = await ctx.newPage(); p.setDefaultTimeout(8000);
const errs = []; p.on('pageerror', e => errs.push(String(e)));
const files = [], missing = []; let n = 0;
const shot = async (name, what) => { await sleep(500); const f = `${String(++n).padStart(2, '0')}-${name}.png`; await p.screenshot({ path: path.join(out, f) }); files.push([f, what]); };
const miss = (what, why) => { missing.push([what, why]); console.log('MISSING', what, '-', why); };
const clickEval = (sel) => p.evaluate((s) => { const e = document.querySelector(s); if (e) e.click(); return !!e; }, sel);
const vis = () => p.evaluate(() => [...document.querySelectorAll('#actions button[data-a]')].filter(e => e.offsetParent).map(e => e.dataset.a));
const closePanel = async () => { for (let i = 0; i < 3; i++) { if (!await p.evaluate(() => document.getElementById('panel').classList.contains('on'))) break; await clickEval('#panelClose'); await sleep(300); } };
// one step: fold/check/call/next, preferring `prefer` when legal
async function step(prefer) {
  const v = await vis();
  const pick = (prefer && v.includes(prefer)) ? prefer : v.includes('next') ? 'next' : v.includes('check') ? 'check' : v.includes('fold') ? 'fold' : v.includes('call') ? 'call' : null;
  if (!pick) { await sleep(150); return null; }
  await clickEval(`#actions button[data-a="${pick}"]`); return pick;
}
try {
  await p.goto(srv.origin + '/index.html'); await p.waitForSelector('#modeCash'); await sleep(500);
  // 1. Settings table choice
  await clickEval('#gearBtn'); await sleep(500);
  if (await p.$('[data-key="table"][data-v="clubwpt"]')) {
    await p.evaluate(() => document.querySelector('#settingsSheet .set-row.set-stack')?.scrollIntoView({ block: 'center' })); await sleep(300);
    await shot('settings-table-choice', 'Settings, Game row: 6-max (default) or ClubWPT 8-max');
    await clickEval('[data-key="table"][data-v="clubwpt"]'); await sleep(400);
    await p.evaluate(() => document.querySelector('#settingsSheet .set-row.set-stack')?.scrollIntoView({ block: 'center' })); await sleep(300);
    await shot('settings-clubwpt-chosen', 'Settings after choosing ClubWPT 8-max (seat note shown)');
  } else miss('Settings table choice', 'no [data-key=table] control');
  await p.evaluate(() => (document.getElementById('sheetBg') || {}).click?.()); await sleep(400);
  await shot('home-clubwpt', 'Home with the ClubWPT preset on');
  // 2. play a ClubWPT hand
  await clickEval('#modeCash'); await sleep(1500);
  await p.waitForFunction(() => { const c = window.__poker.coach(); return c && !c.loading; }, null, { timeout: 120000 }).catch(() => {});
  let gotTbl = false, gotFirstIn = false, gotMid = false, gotPost = false, gotRead = false, guard = 0;
  while (guard++ < 400 && !(gotTbl && gotMid && gotPost && gotRead && gotFirstIn)) {
    if (await p.locator('[data-read-table]').first().isVisible().catch(() => false)) {
      if (!gotRead) {
        gotRead = true;
        await shot('read-the-table-question', 'Read the table: question after the orbit (7 tappable seats, confidence slider)');
        await p.locator('[data-read-seat]').nth(2).click().catch(() => {});
        await p.evaluate(() => { const s = document.querySelector('[data-read-conf]'); if (s) { s.value = 75; s.dispatchEvent(new Event('input', { bubbles: true })); } });
        await shot('read-the-table-answered', 'Read the table: seat and confidence chosen, before reveal');
        await clickEval('[data-read-submit]'); await sleep(500);
        if (await p.$('[data-read-reveal]')) await shot('read-the-table-reveal', 'Read the table: reveal of all 7 seats'); else miss('read-the-table reveal', 'no [data-read-reveal] after submit');
        await clickEval('[data-read-done]'); await sleep(400);
      } else await clickEval('[data-read-skip]');
      continue;
    }
    const st = await p.evaluate(() => { const g = window.__poker.game(); const c = window.__poker.coach(); const v = [...document.querySelectorAll('#actions button[data-a]')].filter(e => e.offsetParent).map(e => e.dataset.a); return { street: g.street, v, hero: v.includes('fold') || v.includes('check') || v.includes('call'), pos: c && c.pos, loading: !!(c && c.loading), off: !!(c && c.off), tbl: !!(c && c.tbl), fi: g.players.every(q => q.bet <= g.bb), hasStatus: !!document.querySelector('#status [data-answer]') }; });
    if (st.hero && st.street === 'preflop' && !st.loading && !st.off && st.hasStatus) {
      if (!gotMid) { gotMid = true; await shot('table-8seat-midhand', 'ClubWPT 8 seats, hero to act preflop, status line with both labelled answers'); }
      if (!gotFirstIn && st.fi && ['UTG', 'UTG1', 'MP', 'HJ', 'CO', 'BTN'].includes(st.pos)) { gotFirstIn = true; await shot('first-in-fallback', 'Unopened first-in spot, UTG..BTN (R7-D14): labelled Balanced fallback, no vs-this-table limp'); }
      if (!gotTbl && st.tbl) {
        gotTbl = true;
        await shot('table-facing-raise-both-answers', 'Facing a raise: vs this table (green pick) and Balanced (white pick) in the status line');
        if (await clickEval('#status .why-btn')) {
          await sleep(700);
          await shot('coach-panel-both-answers', 'Coach panel: both labelled answers');
          const sc = await p.evaluate(() => { const b = document.getElementById('panelBody'); b.scrollTop = b.scrollHeight; return b.scrollHeight > b.clientHeight; });
          if (await p.$('[data-why-diff]')) { await p.evaluate(() => document.querySelector('[data-why-diff]').scrollIntoView({ block: 'center' })); await shot('why-card', 'Why card: one plain sentence on how the table answer differs from Balanced'); } else miss('Why card', 'no [data-why-diff]');
          await closePanel();
        } else miss('coach panel', 'no .why-btn on the status line');
      }
    }
    if (st.hero && st.street !== 'preflop' && !gotPost) {
      await p.waitForFunction(() => { const c = window.__poker.coach(); return !c || !c.loading; }, null, { timeout: 20000 }).catch(() => {});
      gotPost = true; await shot('postflop-fallback', `ClubWPT postflop (${st.street}): labelled Balanced fallback block`);
    }
    // keep the hand alive until we have seen postflop; otherwise fold quickly
    await step(gotMid && !gotPost && st.street === 'preflop' ? 'call' : gotPost ? 'fold' : (gotTbl ? 'call' : 'fold'));
    await sleep(120);
  }
  if (!gotTbl) miss('facing-raise table answer / coach panel / Why card', 'no facing-raise spot with a table answer reached in 400 steps');
  if (!gotFirstIn) miss('first-in fallback', 'hero never at UTG first-in with coach ready');
  if (!gotMid) miss('8-seat table mid-hand', 'not reached');
  if (!gotPost) miss('ClubWPT postflop fallback', 'hero never reached a postflop decision');
  if (!gotRead) miss('read-the-table question and reveal', 'question never appeared');
  // 3. Progress
  await closePanel(); await sleep(300);
  if (await p.evaluate(() => { const m = document.getElementById('menuProgress'); if (!m) return false; m.click(); return true; })) {
    await sleep(500);
    if (!await p.$('[data-progress-reads]')) { await p.evaluate(() => document.querySelector('[data-progress-reads]')); }
    if (await p.$('[data-progress-reads]')) { await p.evaluate(() => document.querySelector('[data-progress-reads]').scrollIntoView({ block: 'center' })); await shot('progress-read-hit-rate', 'Progress with the read-the-table hit rate row'); } else { await shot('progress-no-read-row', 'Progress (read row not found)'); miss('Progress read hit rate row', 'no [data-progress-reads]'); }
    await closePanel();
  } else miss('Progress', 'no #menuProgress (menu not open)');
  // 4. exploit lessons
  await closePanel();
  if (await clickEval('#modeLadder')) {
    await p.waitForSelector('[data-rung-id^="club-"]', { timeout: 8000 }).catch(() => {});
    if (await p.$('[data-rung-id^="club-"]')) {
      await shot('exploit-lessons-list', 'ClubWPT exploit lessons, priced in BB/100');
      await clickEval('[data-rung-id^="club-"]'); await p.waitForSelector('[data-club-part=idea]').catch(() => {});
      await shot('exploit-lesson-idea', 'First exploit lesson: the idea');
      if (await clickEval('[data-club-start]')) {
        await p.waitForSelector('[data-club-item]').catch(() => {});
        await shot('exploit-drill-question', 'Exploit drill question');
        await clickEval('.drill-acts button[data-i="0"]'); await p.waitForSelector('.drill-out [data-answer=table]', { timeout: 6000 }).catch(() => {});
        if (await p.$('.drill-out [data-answer=table]')) await shot('exploit-drill-reveal', 'Exploit drill reveal: vs this table (green) and Balanced (white)'); else miss('drill reveal', 'no .drill-out [data-answer=table]');
      } else miss('exploit drill', 'no [data-club-start]');
    } else miss('exploit lesson list', 'no [data-rung-id^=club-] rungs');
  } else miss('exploit lessons', 'no #modeLadder');
} catch (e) { miss('tour aborted', e.message); }
const idx = ['# Run 7 screenshot tour', '', `Tree: ${root}. 430x932 CSS px, deviceScaleFactor 3, iOS safe-area insets emulated (47 px top, 34 px bottom), ClubWPT 8-max, seeded. Page errors: ${errs.length}${errs.length ? ' (' + errs.slice(0, 3).join(' | ').slice(0, 300) + ')' : ''}.`, '', '| File | Screen |', '|---|---|', ...files.map(([f, w]) => `| ${f} | ${w} |`), '', '## Missing screens', '', ...(missing.length ? missing.map(([w, y]) => `- ${w}: ${y}`) : ['None.'])];
fs.writeFileSync(path.join(out, 'INDEX.md'), idx.join('\n') + '\n');
await br.close(); srv.close(); console.log(`${files.length} shots, ${missing.length} missing`); process.exit(0);
