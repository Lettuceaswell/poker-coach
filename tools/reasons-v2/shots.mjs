// Reasons v2 lane L2: the drill reveal on spots WITH facts, phone (390x844) and desktop (1366x900). The drills file is served with
// only the one spot (so Quick 2 minutes deals it), answered with --answer pick|wrong per spot, the reveal shot, then More opened.
// usage: KIT_ORIGIN=http://127.0.0.1:<port> node tools/reasons-v2/shots.mjs [--facts file] [--out dir]
import fs from 'fs'; import path from 'path';
import { openApp, sleep } from '../../tester-swarm/kit/kit.mjs';
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const out = arg('--out', 'shots/reasons-v2'), factsFile = arg('--facts', 'tools/reasons-v2/fixtures.json');
const D = JSON.parse(fs.readFileSync('data/postflop-club-drills.json', 'utf8')), FX = JSON.parse(fs.readFileSync(factsFile, 'utf8'));
const spots = (FX.spots || []).map(x => (x.opts ? x : { ...D.spots.find(s => s.id === x.id), facts: x.facts })).filter(s => s && s.opts).filter(s => !arg('--ids', '') || arg('--ids', '').split(',').map(Number).includes(s.id)).slice(0, +arg('--n', 6));
const log = [];
for (const [vw, size] of [['phone', { width: 390, height: 844 }], ['desk', { width: 1366, height: 900 }]]) {
  for (const [k, sp] of spots.entries()) {
    const wrong = k % 2 === 1; // every other spot answered with a different play, so the miss card is seen too
    const app = await openApp({ profile: 'fresh-club', viewport: size, insets: vw === 'phone' ? [47, 34] : [0, 0], shotDir: `${out}/${vw}` });
    await app.page.route('**/data/postflop-club-drills.json', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ...D, spots: [sp] }) }));
    await app.page.reload(); await sleep(900);
    await app.page.evaluate(() => document.getElementById('modeDrills').click());
    await app.page.waitForSelector('.drill-acts button[data-i]', { timeout: 15000 });
    const idx = await app.page.evaluate((w) => { const s = document.querySelector('[data-club-post]'); return { id: s && s.dataset.spotId }; }, wrong);
    const i = wrong ? sp.opts.findIndex(o => o.key.split(':')[0] !== sp.pick.split(':')[0]) : sp.opts.findIndex(o => o.key === sp.pick);
    await app.page.evaluate((n) => document.querySelector(`.drill-acts button[data-i="${n}"]`).click(), i);
    await sleep(900);
    await app.page.evaluate(() => { const v = document.querySelector('.drill-out'); if (v) v.scrollIntoView({ block: 'start' }); });
    const f1 = await app.shot(`${sp.id}-reveal`);
    const tall = await app.page.evaluate(() => { const c = document.querySelector('.drill-out .rv-card'); return c ? Math.round(c.getBoundingClientRect().height) : null; });
    await app.page.evaluate(() => { const m = document.querySelector('[data-rv-more]'); if (m) { m.open = true; m.scrollIntoView({ block: 'start' }); } });
    const f2 = await app.shot(`${sp.id}-more`);
    const text = await app.page.evaluate(() => (document.querySelector('.drill-out') || {}).innerText || '');
    log.push({ vw, id: sp.id, dealt: idx.id, answered: sp.opts[i].key, cardHeight: tall, shots: [f1, f2], errors: app.errors, text });
    await app.close();
  }
}
fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, 'reveals.json'), JSON.stringify(log, null, 1));
for (const l of log) console.log(l.vw, l.id, 'dealt', l.dealt, 'card', l.cardHeight, 'px', l.errors.length ? 'ERRORS ' + l.errors.join(' | ') : '');
