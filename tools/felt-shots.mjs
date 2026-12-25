// Shots + layout rules of the practice table on a phone and on desktop. node tools/felt-shots.mjs [--n 6] [--out dir] [--view 390x844] [--scale 1] [--cloth green] [--deck2]
// Rules (every item, no scrolling allowed): every answer button whole and tappable above the home bar, no chip on another seat, the board or the pot,
// the coach card and Next whole after the answer, and stepping back then "Now" returns to the same picture.
import fs from 'fs'; import path from 'path';
import { startServer, launch, sleep, seedScript } from './score/v2/lib.js';
// Settings reach it (v175): suits in the chosen deck's colours, the cloth the same as the live table's, every bet and raise with its % of the pot.
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const N = +arg('--n', 6), out = arg('--out', ''), [W, H] = arg('--view', '390x844').split('x').map(Number), phone = W < 700, SAT = phone && H > 700 ? 47 : 0, SAB = phone && H > 700 ? 34 : 0; if (out) fs.mkdirSync(out, { recursive: true });
let fails = 0; const bad = (m) => { fails++; console.log('FAIL ' + m); };
const store = JSON.parse(fs.readFileSync(root + '/tools/score/v13-face/returning-store.json', 'utf8'));
{ const k = 'poker-coach-v1', d = JSON.parse(store[k] || '{}'); d.settings = { ...(d.settings || {}), table: 'clubwpt', seats: 8, coach: 'after', fourColor: !process.argv.includes('--deck2'), felt: arg('--cloth', 'green'), orbitReview: false, sound: false }; store[k] = JSON.stringify(d); }
const srv = await startServer(root), br = await launch(), ctx = await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: +arg('--scale', 1), isMobile: phone, hasTouch: phone, serviceWorkers: 'block' });
await ctx.addInitScript(seedScript(+arg('--seed', 20261222))); await ctx.addInitScript((st) => { if (sessionStorage.ct) return; localStorage.clear(); for (const [k, v] of Object.entries(st)) localStorage.setItem(k, v); sessionStorage.ct = 1; }, store);
await ctx.route('**/css/*.css', async (r) => { const q = await r.fetch(); r.fulfill({ response: q, body: (await q.text()).replaceAll('env(safe-area-inset-top)', SAT + 'px').replaceAll('env(safe-area-inset-bottom)', SAB + 'px') }); });
const p = await ctx.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => bad('page error ' + e.message));
await p.goto(srv.origin + '/'); await sleep(1200); if (phone) await p.evaluate(() => document.documentElement.classList.add('ios-pwa')); await p.evaluate(() => (document.querySelector('#roadStep') || document.querySelector('[data-next-step]') || document.querySelector('.cs-go')).click()); await sleep(1100);
const SUIT = process.argv.includes('--deck2') ? { '♠': 'k', '♥': 'r', '♦': 'r', '♣': 'k' } : { '♠': 'k', '♥': 'r', '♦': 'b', '♣': 'g' };
const looks = () => p.evaluate((SUIT) => { const out = [], hue = (c) => { const [r, g, b] = c.match(/\d+/g).map(Number), m = Math.max(r, g, b); return m < 60 || m - Math.min(r, g, b) < 40 ? 'k' : m === r ? 'r' : m === g ? 'g' : 'b'; };
  for (const c of document.querySelectorAll('.fs-table .card:not(.back)')) { const s = c.querySelector('.st').textContent, h = hue(getComputedStyle(c).color); if (h !== SUIT[s]) out.push(`${c.innerText.replace(/\s+/g, '')} drawn ${h}, want ${SUIT[s]}`); }
  for (const c of document.querySelectorAll('.fs-chip')) if (c.classList.contains('agg') && !/^All-in/.test(c.textContent) && !/\d+%/.test(c.innerText)) out.push('no % on chip ' + c.innerText);
  for (const b of document.querySelectorAll('.fs-acts:not([data-done]) .btn')) if (/^(Bet|Raise|All-in)/.test(b.innerText) && !/\d+% pot/.test(b.innerText)) out.push('no % on button ' + b.innerText);
  const bg = (e) => getComputedStyle(e, '::before').backgroundImage.match(/rgb\([^)]*\)/g).join(), live = document.querySelector('#seats'); if (bg(document.querySelector('.fs-table')) !== bg(live)) out.push('cloth differs from the live table');
  if (document.querySelector('.fs-table .gl-term')) out.push('dotted glossary word on the table'); return out; }, SUIT);
const geo = () => p.evaluate((lim) => { const R = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; }, hit = (a, b, m = 0) => a.l < b.r - m && a.r > b.l + m && a.t < b.b - m && a.b > b.t + m, out = [];
  const btn = [...document.querySelectorAll('.fs-acts:not([data-done]) .btn, .drill-next')]; for (const b of btn) { const q = R(b), el = document.elementFromPoint((q.l + q.r) / 2, (q.t + q.b) / 2); if (q.b > lim || q.t < 0 || !(el && (el === b || b.contains(el)))) out.push(`button "${b.innerText.replace(/\s+/g, ' ')}" bottom ${Math.round(q.b)}`); if (b.scrollWidth > b.clientWidth + 1) out.push(`button text cut "${b.innerText}"`); }
  for (const b of document.querySelectorAll('.fs-st b')) if (b.scrollWidth > b.clientWidth + 1) out.push(`street label cut "${b.innerText}"`);
  const blocks = [['board', document.querySelector('.fs-board')], ['pot', document.querySelector('.fs-pot')], ['hero', document.querySelector('.fs-cards')], ['me', document.querySelector('.fs-me')], ...[...document.querySelectorAll('.fs-seat:not(.out)')].map(s => ['seat ' + s.dataset.seat, s.querySelector('.fs-face')])].filter(x => x[1]);
  const chips = [...document.querySelectorAll('.fs-chip')]; chips.forEach((c, i) => { const q = R(c); for (const [n, e] of blocks) if (hit(q, R(e), 1)) out.push(`chip "${c.innerText.replace(/\s+/g, ' ')}" on ${n}`); chips.slice(i + 1).forEach(d => { if (hit(q, R(d), 1)) out.push('chip on chip: '+c.innerText+' | '+d.innerText+' '+JSON.stringify([q,R(d)].map(z=>[z.l,z.r,z.t,z.b].map(Math.round)))); }); if (q.l < 0 || q.r > innerWidth) out.push('chip off screen'); });
  for (let i = 0; i < blocks.length; i++) for (let j = i + 1; j < blocks.length; j++) if (hit(R(blocks[i][1]), R(blocks[j][1]), 1)) out.push(`${blocks[i][0]} on ${blocks[j][0]}`);
  const o = document.querySelector('.drill-out'); if (o && o.children.length) { const s = o.querySelector('[data-say]'); if (!s) out.push('no coach card'); else if (R(s).b > R(o).b + 1) out.push('coach card cut'); } return out; }, H - SAB);
let k = 0; for (let tries = 0; k < N && tries < N * 3; tries++) {
  if (!await p.$('.fs-acts:not([data-done])')) { const o = await p.$('.drill-acts:not([data-done]) .btn'); if (o) { await o.click(); await sleep(500); } const nx = await p.$('.drill-next'); if (!nx) break; await nx.click(); await sleep(600); continue; }
  k++; await sleep(350); const id = await p.getAttribute('.club-item', 'data-spot-id'); for (const m of [...await geo(), ...await looks()]) bad(`spot ${id}: ${m}`); if (out) await p.screenshot({ path: `${out}/${k}a.png` });
  const h0 = await p.$eval('.fs-table', e => e.innerText); for (let j = 0; j < 30 && await p.$('[data-step="-1"]:not([disabled])'); j++) { await p.click('[data-step="-1"]'); if (j === 1) { await sleep(350); if (out && k < 3) await p.screenshot({ path: `${out}/${k}b.png` }); } for (const m of [...await geo(), ...await looks()]) if (!/me on|coach/.test(m)) bad(`spot ${id} back ${j + 1}: ${m}`); }
  await p.click('.fs-now'); if (await p.$eval('.fs-table', e => e.innerText) !== h0) bad(`spot ${id}: Now differs`);
  const bs = await p.$$('.fs-acts .btn'); await bs[k % bs.length].click(); await sleep(900); for (const m of await geo()) bad(`spot ${id} after: ${m}`); if (out) await p.screenshot({ path: `${out}/${k}c.png` });
  await p.click('.drill-next'); await sleep(600);
}
if (k < N) bad(`only ${k} table items`); await br.close(); srv.close?.(); console.log(`${k} items at ${W}x${H}`, fails ? `${fails} FAIL` : 'all ok'); process.exit(fails ? 1 : 0);
