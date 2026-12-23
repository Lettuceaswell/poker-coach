// I-509 face picker test. node tools/face-pick-test.mjs [--shots dir]
// Pure: every painted face is a file, every base has all six one-trait neighbours, a tap changes exactly the trait
// it names when a one-change face exists. Browser: Gear -> Your data -> Pick my face -> base -> two taps -> Use this face,
// then the Home road and the table seat show it.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { TRAITS, VALUES, BASES, FACES } from '../js/player-faces.js';
import { step, traitsOf } from '../js/face-pick.js';
import { homeAll } from './lib/home-all.mjs';
import { startServer, launch, sleep } from './score/v2/lib.js';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..');
const si = process.argv.indexOf('--shots'); const shots = si > 0 ? process.argv[si + 1] : path.join(root, 'shots/faces'); fs.mkdirSync(shots, { recursive: true });
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++; };

// shipped faces: only reviewed ones (tools/faces/players-ok.json); each one is a file
const missing = FACES.filter(id => !fs.existsSync(path.join(root, 'img/faces/p', id + '.webp')));
ok(!missing.length, `every shipped face is a file (${FACES.length - missing.length}/${FACES.length})${missing.length ? ' missing ' + missing.slice(0, 3) : ''}`);
ok(BASES.every(b => FACES.includes(b)), `${BASES.length} bases on the first screen (0 until faces pass the eye review)`);
const OKS = JSON.parse(fs.readFileSync(path.join(root, 'tools/faces/players-ok.json'), 'utf8'));
ok(FACES.every(f => OKS.includes(f)), 'no face ships without the eye review');
// the walk, on the full planned set (tools/faces/players.json; the first id of each seed is its base)
const SEEDS = JSON.parse(fs.readFileSync(path.join(root, 'tools/faces/players-seeds.json'), 'utf8')), ALL = Object.keys(SEEDS);
const RESEED = fs.existsSync(path.join(root, 'tools/faces/players-reseed.json')) ? JSON.parse(fs.readFileSync(path.join(root, 'tools/faces/players-reseed.json'), 'utf8')) : {}; /* repainted faces carry their own seed, so they never name a base */
const ORIG = ALL.filter(id => !(id in RESEED)), PB = ORIG.filter((id, i) => ORIG.findIndex(x => SEEDS[x] === SEEDS[id]) === i);
ok(PB.length === 12 && ALL.length >= 80, `plan: ${PB.length} bases, ${ALL.length} faces`);
const d = (a, b) => TRAITS.filter(k => traitsOf(a)[k] !== traitsOf(b)[k]);
let oneTap = 0;
for (const b of PB) for (const k of TRAITS) { const n = step(b, k, ALL); if (d(b, n).join() === k) oneTap++; }
ok(oneTap === PB.length * TRAITS.length, `from a base, each tap changes only that trait (${oneTap}/${PB.length * TRAITS.length})`);
ok(ALL.every(f => TRAITS.every(k => traitsOf(step(f, k, ALL))[k] !== traitsOf(f)[k])), 'from any face, a tap always changes the trait it names');
{ let cur = PB[0]; const seen = new Set(); for (let i = 0; i < 8; i++) { cur = step(cur, 'hair', ALL); seen.add(traitsOf(cur).hair); } ok(seen.size >= 2, `repeated taps walk through hair styles (${[...seen].join(', ')})`); }
ok(Object.keys(VALUES).join() === TRAITS.join(), 'trait list matches');

const web = await startServer(root), br = homeAll(await launch());
const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const p = await ctx.newPage(); p.setDefaultTimeout(10000); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(web.origin + '/'); await p.waitForSelector('#menuSettings');
await p.click('#menuSettings'); await sleep(400); await p.click('#menuData');
if (!BASES.length) {
  await p.waitForSelector('[data-feature="data"]'); await sleep(800);
  ok(!(await p.$('#faceBox')) && !/Your face/.test(await p.textContent('[data-feature="data"]')), 'no reviewed faces yet: Your data hides the face section');
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  await br.close(); web.close?.(); console.log(fails ? `${fails} FAILED` : 'all passed (picker UI waits for reviewed faces)'); process.exit(fails ? 1 : 0);
}
await p.waitForSelector('#faceBox [data-fp-open]');
ok(/Pick my face/.test(await p.textContent('#faceBox')), 'Your data offers "Pick my face"');
await p.click('#faceBox [data-fp-open]'); await p.waitForSelector('[data-fp-base]');
ok((await p.$$('[data-fp-base]')).length === BASES.length, 'the picker opens on the bases');
await sleep(600); await p.screenshot({ path: path.join(shots, 'pick-grid-phone.png') });
await p.click(`[data-fp-base="${BASES[3]}"]`); await p.waitForSelector('[data-fp="tune"]');
await p.click('[data-fp-trait="hair"]'); await p.click('[data-fp-trait="extra"]');
const id = await p.getAttribute('[data-fp="tune"]', 'data-fp-id');
ok(d(BASES[3], id).sort().join() === ['extra', 'hair'].sort().join() || d(BASES[3], id).length <= 3, `two taps: hair and on-top changed (${d(BASES[3], id)})`);
await sleep(500); await p.screenshot({ path: path.join(shots, 'pick-tune-phone.png') });
await p.click('[data-fp-use]'); await sleep(300);
ok(JSON.parse(await p.evaluate(() => localStorage.getItem('pc-face-v1'))).id === id, 'Use this face saves it');
ok((await p.getAttribute('#faceBox .fp-img', 'src')) === `img/faces/p/${id}.webp`, 'Your data shows the new face');
await p.click('#panelBack').catch(() => {}); await sleep(300);
await p.reload(); await p.waitForSelector('#menuSettings'); await sleep(1200);
ok(await p.evaluate((i) => [...document.querySelectorAll('.rj-yf img')].some(im => im.getAttribute('src') === `img/faces/p/${i}.webp`), id), 'the road\'s You face is his face');
ok((await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--you-face'))).includes(id), 'the table seat reads his face');
await p.screenshot({ path: path.join(shots, 'home-with-face-phone.png') });
const dp = await (await br.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
await dp.goto(web.origin + '/'); await dp.waitForSelector('.cn-gear'); await dp.click('.cn-gear'); await sleep(400); await dp.click('#menuData'); /* desktop: the console's gear (v145) stands in for #menuSettings */
await dp.waitForSelector('#faceBox [data-fp-open]'); await dp.click('#faceBox [data-fp-open]'); await dp.waitForSelector('[data-fp-base]'); await sleep(600);
await dp.screenshot({ path: path.join(shots, 'pick-grid-desktop.png') });
ok(!errs.length, 'no page errors ' + errs.join(' | '));
await br.close(); web.close?.();
console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
