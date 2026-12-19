// Screenshots for the 2026-12-19 mockup round: every phone alone at 430x932 (deviceScaleFactor 2), one desktop shot (1366x768) of each
// note's pick, and one compare image per note. node research/mockups-2026-12-19/shoot.mjs [chase|bars|road]
import path from 'path'; import { fileURLToPath } from 'url';
import { startServer, launch, sleep } from '../../tools/score/v2/lib.js';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '../..'), out = path.join(here, 'phones');
const NOTES = { chase: 'compare-chase.png', bars: 'compare-bars.png', road: 'compare-road.png' };
const only = process.argv[2];
const srv = await startServer(root), browser = await launch();
const base = `${srv.origin}/research/mockups-2026-12-19`;
const ready = (p) => p.waitForSelector('body[data-ready="1"]').then(() => p.evaluate(() => document.fonts.ready)).then(() => sleep(400));
for (const note of Object.keys(NOTES)) {
  if (only && only !== note) continue;
  const cmp = await browser.newContext({ viewport: { width: 1900, height: 1000 }, deviceScaleFactor: 1 });
  const p = await cmp.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto(`${base}/${note}.html`); await ready(p);
  const ids = await p.evaluate(() => [...document.querySelectorAll('figure[data-opts]')].flatMap(f => f.dataset.opts.split(' ').map((id, i) => ({ id, pick: i === 0 && f.classList.contains('pick') }))));
  const ph = await browser.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const q = await ph.newPage(); q.on('pageerror', e => errs.push(e.message));
  for (const { id } of ids) { await q.goto(`${base}/${note}.html?only=${id}`); await ready(q); await q.screenshot({ path: path.join(out, `${note}-${id}.png`) }); }
  await ph.close();
  await p.goto(`${base}/${note}.html?img`); await ready(p);
  await p.screenshot({ path: path.join(here, NOTES[note]), fullPage: true });
  await cmp.close();
  const pick = ids.find(x => x.pick) || ids[ids.length - 1];
  const dk = await browser.newContext({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 });
  const d = await dk.newPage(); await d.goto(`${base}/${note}.html?desk=${pick.id}`); await ready(d);
  await d.screenshot({ path: path.join(out, `${note}-${pick.id}-desktop.png`) }); await dk.close();
  console.log(note, ids.length, 'phones', 'desktop:', pick.id, errs.length ? 'ERRORS ' + errs.join(' | ') : 'ok');
}
await browser.close(); srv.close();
