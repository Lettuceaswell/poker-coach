// Run 8 screenshot tour (ClubWPT postflop). node tools/score/v8/tour-v8.js [--root .] --out <dir> [--stub]
// 430x932 CSS px, deviceScaleFactor 3, iOS safe-area insets (47/34 px written into served CSS), ClubWPT 8-max, seeded, ephemeral port.
// Shots: multiway flop answer, river answer with close, postflop drill reveal, postflop rung, ClubWPT home. INDEX.md lists files and anything not reached.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { makeEnv, clubPage, decide, doAct, nextHand, openWhy, closePanel, startPlay, tap, isVis, sleep, SIZES, STUB_COVERAGE, STUB_LEARNING, openPage } from './ui-lib.js';
const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : d; };
if (!arg('--out')) { console.error('tour-v8: --out <dir> is required (frozen-tour rule: never write into the default dir)'); process.exit(2); }
const root = path.resolve(arg('--root', path.join(here, '../../..'))), out = path.resolve(arg('--out'));
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const env = await makeEnv(root);
const p = await clubPage(env, { size: { ...SIZES[0], dsf: 3 }, seed: 20261203, stub: process.argv.includes('--stub') ? STUB_COVERAGE + '\n' + STUB_LEARNING({}) : undefined });
const files = [], missing = []; let n = 0;
const shot = async (name, what) => { await sleep(500); const f = `${String(++n).padStart(2, '0')}-${name}.png`; await p.screenshot({ path: path.join(out, f) }); files.push([f, what]); };
const miss = (what, why) => { missing.push([what, why]); console.log('MISSING', what, '-', why); };
try {
  if (!p.__sel.ok) throw new Error('ClubWPT not selectable: ' + p.__sel.reason);
  await startPlay(p); const T = Date.now(); let gotMw = false, gotRiver = false;
  for (let h = 0; h < 120 && !(gotMw && gotRiver) && Date.now() - T < 8 * 60000; h++) {
    for (let g = 0; g < 30; g++) {
      await closePanel(p); const d = await decide(p, 8000).catch(() => ({ over: true })); if (d.over) break;
      if (d.state !== 'preflop') {
        if (!gotMw && d.street === 'flop' && d.live >= 3 && d.state === 'ready') { gotMw = true; if (await openWhy(p)) { await shot('multiway-flop-answer', `Flop, ${d.live}-way: vs this table answer (our model of the pool) and "Balanced: not solved for ${d.live} players"`); await closePanel(p); } else await shot('multiway-flop-answer', 'Flop multiway answer (status line only: no Why panel button found)'); }
        if (!gotRiver && d.street === 'river' && d.state === 'ready' && d.br?.close) { gotRiver = true; if (await openWhy(p)) { await shot('river-answer-close', 'River answer where the top options are close: the word "close", no claim of a clear best'); await closePanel(p); } else await shot('river-answer-close', 'River answer with close (status line only)'); }
      }
      await doAct(p, d.acts);
    }
    await nextHand(p);
  }
  if (!gotMw) miss('multiway flop answer', 'no ready 3+-way flop decision with a table answer in 8 min');
  if (!gotRiver) miss('river answer with close', 'no ready river decision with close in 8 min');
  await closePanel(p); await p.click('#backBtn').catch(() => {}); await sleep(300);
  // postflop drill reveal
  let drill = false;
  for (const entry of ['#modeToday', '#modeDrills', '#clubHomeStart']) {
    if (drill) break; if (!(await isVis(p, entry))) { await p.click('#backBtn').catch(() => {}); await sleep(250); if (!(await isVis(p, entry))) continue; }
    await tap(p, entry); await sleep(700);
    for (let i = 0; i < 14 && !(await p.$('[data-club-post]')); i++) { await tap(p, '[data-today-start], [data-today-next], .drill-next-bar .btn'); await sleep(350); }
    const b = await p.$('[data-club-post] .drill-acts .btn, [data-club-post] button[data-i]');
    if (b) { await b.click().catch(() => {}); await p.waitForSelector('[data-club-post] [data-answer=table]', { timeout: 5000 }).catch(() => {}); await shot('postflop-drill-reveal', 'ClubWPT postflop drill after answering: vs this table (green pick) and Balanced (white)'); drill = true; }
    await p.click('#backBtn').catch(() => {}); await sleep(300);
  }
  if (!drill) miss('postflop drill reveal', 'no [data-club-post] item reachable from Today/Drills');
  // rung
  await closePanel(p); let rung = false;
  if (await isVis(p, '#modeLadder') || (await p.click('#backBtn').then(() => true, () => false), await isVis(p, '#modeLadder'))) {
    await tap(p, '#modeLadder'); await p.waitForSelector('[data-rung-id^="club-post-"]', { timeout: 6000 }).catch(() => {});
    const r = await p.$('[data-rung-id^="club-post-"]');
    if (r) { await r.click().catch(() => {}); await sleep(500); const ex = await p.$('[data-rung-example]'); if (ex) { await ex.scrollIntoViewIfNeeded().catch(() => {}); await shot('postflop-rung', 'Postflop rung: idea, worked example (vs this table + Balanced), drills, checkpoint'); rung = true; } }
    await p.click('#backBtn').catch(() => {}); await sleep(300);
  }
  if (!rung) miss('postflop rung', 'no [data-rung-id^=club-post-] rung with [data-rung-example]');
  // home
  for (let i = 0; i < 3 && !(await isVis(p, '#modeCash')); i++) { await p.click('#backBtn').catch(() => {}); await sleep(300); }
  if (await p.$('#clubHome')) { await shot('clubwpt-home', 'ClubWPT home: top leak with BB cost, before/now proof, start button'); } else { miss('ClubWPT home', 'no #clubHome'); await shot('home-no-clubhome', 'Home (no #clubHome card found)'); }
} catch (e) { miss('tour aborted', e.message); }
const idx = ['# Run 8 screenshot tour', '', `Tree: ${root}. 430x932 CSS px, deviceScaleFactor 3, iOS safe-area insets emulated (47 px top, 34 px bottom), ClubWPT 8-max, seeded. Page errors: ${p.errs.length}${p.errs.length ? ' (' + p.errs.slice(0, 3).join(' | ').slice(0, 300) + ')' : ''}.`, '', '| File | Screen |', '|---|---|', ...files.map(([f, w]) => `| ${f} | ${w} |`), '', '## Missing screens', '', ...(missing.length ? missing.map(([w, y]) => `- ${w}: ${y}`) : ['None.'])];
fs.writeFileSync(path.join(out, 'INDEX.md'), idx.join('\n') + '\n');
await env.close(); console.log(`${files.length} shots, ${missing.length} missing`); process.exit(0);
