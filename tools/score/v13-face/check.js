// Gauge v13-face checker (claims.md, frozen 2026-12-17). node tools/score/v13-face/check.js [--root dir] [--shots dir]
// Scores Home (returning player + fresh install) and Settings at 390x844 and 430x932. Exit 0 when every mechanical claim passes.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { startServer, launch, sleep } from '../v2/lib.js';
const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const root = path.resolve(arg('--root', path.join(here, '../../..'))), shots = path.resolve(arg('--shots', '/tmp/v13-face'));
fs.mkdirSync(shots, { recursive: true });
const TERMS = ['Table Rating', 'rating', '±', 'stage', 'exam', 'check-up', 'checkup', 'leak', 'Balanced', 'vs this table', 'due', 'rung', 'one button', 'orbit', 'BB/100', 'placement', 'steadying', 'test-out'];
const LOOKS = ['classic', 'lounge', 'arcade', 'paper', 'tv'];
const SIZES = [{ name: '390', width: 390, height: 844 }, { name: '430', width: 430, height: 932 }];
const store = JSON.parse(fs.readFileSync(path.join(here, 'returning-store.json'), 'utf8'));
const rows = []; const rec = (id, who, val, pass, note = '') => { rows.push({ id, who, val, pass, note }); console.log(`${pass ? 'ok  ' : 'FAIL'} ${id.padEnd(3)} ${who.padEnd(18)} ${typeof val === 'object' ? JSON.stringify(val) : val}${note ? '  ' + note : ''}`); };
const srv = await startServer(root), browser = await launch();

async function open(size, kind, look = 'classic') {
  const ctx = await browser.newContext({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const init = kind === 'returning' ? { ...store } : {};
  const s = JSON.parse(init['poker-coach-v1'] || '{}'); s.settings = { ...(s.settings || {}), table: 'clubwpt', seats: 8, look, coach: 'after' }; init['poker-coach-v1'] = JSON.stringify(s);
  await ctx.addInitScript((st) => { if (sessionStorage.getItem('v13')) return; localStorage.clear(); for (const [k, v] of Object.entries(st)) localStorage.setItem(k, v); sessionStorage.setItem('v13', '1'); }, init);
  const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.goto(srv.origin + '/'); await p.waitForSelector('#menu.on', { timeout: 20000 }); await sleep(700); return p;
}
// everything H1-H7 reads from the DOM, in one pass
const homeFacts = (p, terms) => p.evaluate((terms) => {
  const m = document.getElementById('menu'); m.scrollTop = 0;
  const vis = (el) => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width >= 24 && r.height >= 24 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.05 && !el.closest('[hidden]'); };
  const starts = [...m.querySelectorAll('button, a')].filter(b => !b.disabled && vis(b) && !/settings/i.test(b.id + ' ' + (b.getAttribute('aria-label') || '')));
  const H = innerHeight, W = innerWidth, above = (el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= H && r.left >= 0 && r.right <= W; };
  const next = starts.filter(b => b.matches('[data-next-step]'));
  // visible text nodes, to find unexplained terms
  const walker = document.createTreeWalker(m, NodeFilter.SHOW_TEXT); const unexplained = []; let n;
  while ((n = walker.nextNode())) {
    const el = n.parentElement; if (!el || !n.textContent.trim()) continue;
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el); if (!r.width || !r.height || cs.visibility === 'hidden' || el.closest('[hidden]')) continue;
    if (el.closest('[data-meaning]')) continue;
    for (const t of terms) { const re = new RegExp(t === '±' ? '±' : `\\b${t.replace(/[.*+?^${}()|[\]\\/-]/g, '\\$&')}`, 'i'); if (re.test(n.textContent)) unexplained.push(t + ': ' + n.textContent.trim().slice(0, 40)); }
  }
  const text = m.innerText.replace(/\s+/g, ' ').trim();
  return { starts: starts.length, startIds: starts.map(b => b.id || b.className.split(' ')[0] || b.innerText.slice(0, 12)), next: next.length, nextAbove: next.length === 1 && above(next[0]),
    height: +(m.scrollHeight / m.clientHeight).toFixed(2), unexplained, counts: (text.match(/\b\d+ of \d+\b/g) || []), chars: text.length, text };
}, terms);

async function shootHome(p, slug) {
  const n = await p.evaluate(() => { const m = document.getElementById('menu'); return Math.max(1, Math.ceil(m.scrollHeight / m.clientHeight)); });
  for (let i = 0; i < Math.min(n, 4); i++) { await p.evaluate((i) => { const m = document.getElementById('menu'); m.scrollTop = i * m.clientHeight; }, i); await sleep(150); await p.screenshot({ path: path.join(shots, `${slug}-${i + 1}.png`) }); }
  await p.evaluate(() => { document.getElementById('menu').scrollTop = 0; });
}

for (const size of SIZES) for (const kind of ['returning', 'fresh']) {
  const who = `${kind}@${size.name}`, p = await open(size, kind);
  const f = await homeFacts(p, TERMS);
  rec('H1', who, f.starts, f.starts <= 5, f.startIds.join(','));
  rec('H2', who, { next: f.next, above: f.nextAbove }, f.next === 1 && f.nextAbove);
  rec('H3', who, f.height, f.height <= 1.15);
  rec('H5', who, f.unexplained.length, f.unexplained.length === 0, f.unexplained.slice(0, 6).join(' | '));
  rec('H6', who, f.counts.length, f.counts.length === 0, f.counts.slice(0, 4).join(', '));
  rec('H7', who, f.chars, f.chars <= 350);
  if (kind === 'returning' && size.name === '390') {
    await shootHome(p, 'home-390');
    const state = await p.evaluate(() => { const P = window.__poker; let st = null; try { st = P.stage.get(); } catch (e) {} return { stage: st, homeText: document.getElementById('menu').innerText.replace(/\s+/g, ' ').slice(0, 1500) }; });
    fs.writeFileSync(path.join(shots, 'state.json'), JSON.stringify(state, null, 1));
  }
  // H4: one tap on the next step reaches a decision
  let h4 = false, how = 'no [data-next-step]';
  if (f.next === 1) {
    await p.click('#menu [data-next-step]').catch(() => {});
    const t0 = Date.now();
    while (Date.now() - t0 < 6000 && !h4) { h4 = await p.evaluate(() => [...document.querySelectorAll('#actions button[data-a], [data-ans], .drill-acts button, .quiz-acts button')].some(b => { const r = b.getBoundingClientRect(); return r.width > 1 && r.height > 1 && !b.disabled; })); if (!h4) await sleep(150); }
    how = h4 ? `decision after ${Date.now() - t0} ms` : 'no decision within 6 s';
  }
  rec('H4', who, h4 ? 1 : 'none', h4, how);
  if (p.errs.length) console.log('  page errors:', p.errs.slice(0, 2).join(' | '));
  await p.context().close();
}

{ // H8: Home's face does not follow the table Look
  const faces = [];
  for (const look of LOOKS) { const p = await open(SIZES[0], 'returning', look); faces.push(await p.evaluate(() => { const c = getComputedStyle(document.getElementById('menu')); return [c.backgroundColor, c.color, c.fontFamily].join(' | '); })); await p.context().close(); }
  const same = faces.every(x => x === faces[0]);
  rec('H8', 'returning@390', same ? 'identical' : `${new Set(faces).size} faces`, same);
}

{ // S1-S4: Settings
  const p = await open(SIZES[0], 'returning');
  if (await p.$('#moreSheet')) { await p.click('#menuAllBtn'); await sleep(500); } // four doors (2026-12-22): Settings is a tile in More
  await p.click('#menuSettings').catch(() => p.click('#gearBtn')); await sleep(400);
  const s = await p.evaluate(() => {
    const sh = document.getElementById('settingsSheet');
    const groups = [...sh.querySelectorAll('[data-set-group]')].filter(g => !g.closest('[hidden]') && [...g.querySelectorAll('h2,h3,h4,.set-group-h')].some(h => h.offsetHeight));
    const sr = document.getElementById('stageRow');
    return { groups: groups.length, heights: groups.map(g => g.getBoundingClientRect().height), stageVisible: !!(sr && sr.offsetHeight && !sr.hidden), keys: [...new Set([...sh.querySelectorAll('[data-key]')].map(e => e.dataset.key))] };
  });
  const keyFile = path.join(here, 'v112-keys.json');
  if (!fs.existsSync(keyFile)) fs.writeFileSync(keyFile, JSON.stringify(s.keys)); // written once, on v112, never rewritten
  const v112 = JSON.parse(fs.readFileSync(keyFile, 'utf8')), lost = v112.filter(k => !s.keys.includes(k) && k !== 'look'); // look: removed on purpose (claims.md ruling 2026-12-17)
  rec('S1', 'returning@390', s.groups, s.groups >= 4);
  rec('S2', 'returning@390', s.heights.map(Math.round), s.groups > 0 && s.heights.every(h => h <= 844 - 47 - 34));
  rec('S3', 'returning@390', s.stageVisible ? 'visible' : 'hidden', !s.stageVisible);
  rec('S4', 'returning@390', lost.length ? lost : 'none lost', !lost.length);
  await p.screenshot({ path: path.join(shots, 'settings-390.png') });
  await p.context().close();
}
await browser.close(); srv.close?.();
const failed = rows.filter(r => !r.pass);
fs.writeFileSync(path.join(shots, 'result.json'), JSON.stringify({ rows, passed: rows.length - failed.length, of: rows.length }, null, 1));
console.log(`\nv13-face: ${rows.length - failed.length} of ${rows.length} rows pass. Persona P1 is scored separately (claims.md). Shots: ${shots}`);
process.exit(failed.length ? 1 : 0);
