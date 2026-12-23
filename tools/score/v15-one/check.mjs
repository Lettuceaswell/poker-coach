// Gauge v15-one checker (claims.md): captures the 15 screens at 390x844 and scores O1, O2, O3, B1, F1, K1. O4 is a reviewer row.
//   node tools/score/v15-one/check.mjs [--out dir]      exit 1 until every mechanical row passes
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { execFileSync } from 'child_process';
import { startServer, launch, sleep, seedScript } from '../v2/lib.js'; import { homeAll } from '../../lib/home-all.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../../..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const out = path.resolve(arg('--out', '/tmp/v15-one')); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const store = JSON.parse(fs.readFileSync(path.join(root, 'tools/score/v13-face/returning-store.json'), 'utf8'));
{ const k = 'poker-coach-v1', d = JSON.parse(store[k] || '{}'); d.settings = { ...(d.settings || {}), table: 'clubwpt', seats: 8, coach: 'after', speed: 'fast', orbitReview: false, calibration: false, autoFold: false }; store[k] = JSON.stringify(d); }
const srv = await startServer(root), browser = homeAll(await launch());
const SAT = 47, SAB = 34;
async function page() {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await ctx.addInitScript(seedScript(20261217));
  await ctx.addInitScript((st) => { if (sessionStorage.getItem('v15')) return; localStorage.clear(); for (const [k, v] of Object.entries(st)) localStorage.setItem(k, v); sessionStorage.setItem('v15', '1'); }, store);
  await ctx.route('**/css/*.css', async (r) => { const res = await r.fetch(); let css = await res.text(); css = css.replace(/env\(safe-area-inset-top(,[^)]*)?\)/g, SAT + 'px').replace(/env\(safe-area-inset-bottom(,[^)]*)?\)/g, SAB + 'px'); r.fulfill({ response: res, body: css }); });
  const p = await ctx.newPage(); p.setDefaultTimeout(6000); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.goto(srv.origin + '/'); await p.waitForSelector('#modeCash'); await sleep(1500);
  return { ctx, p };
}
// O1 + O3 (DOM), measured in the page
const DOM = () => {
  const LAV = new Set(['rgb(94, 106, 210)', 'rgb(130, 143, 255)']);
  let txt = 0, ok = 0, lav = 0; const bad = [];
  const vis = (e) => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return false; for (let x = e; x; x = x.parentElement) { const s = getComputedStyle(x); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) return false; } return true; };
  for (const e of document.querySelectorAll('body *')) {
    if (['SCRIPT', 'STYLE', 'svg', 'path'].includes(e.tagName) || !vis(e)) continue;
    const s = getComputedStyle(e);
    if ([s.color, s.backgroundColor, s.borderTopColor].some(c => LAV.has(c)) && (LAV.has(s.color) || LAV.has(s.backgroundColor) || (s.borderTopWidth !== '0px' && LAV.has(s.borderTopColor)))) lav++;
    if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    txt++; const f = s.fontFamily.split(',')[0].replace(/["']/g, '').trim();
    if (/^(Nunito|Lilita One)$/i.test(f)) ok++; else if (bad.length < 6) bad.push(`${f}: ${e.textContent.trim().slice(0, 30)}`);
  }
  return { o1: txt ? ok / txt : 1, o3: lav, bad, looks: [...document.querySelectorAll('link[rel=stylesheet]')].filter(l => /look-/.test(l.href) && !l.disabled).length };
};
// B1 + F1 on a table frame
const TABLE = () => {
  const g = window.__poker.game(), miss = [], noFace = [];
  for (const s of document.querySelectorAll('#seats .seat')) {
    if (!s.textContent.trim() && !s.querySelector('img')) continue;
    const f = s.querySelector('.seat-face'); const img = f && (f.tagName === 'IMG' ? f : f.querySelector('img'));
    const loaded = f && (img ? img.complete && img.naturalWidth > 0 : getComputedStyle(f).backgroundImage !== 'none');
    if (!loaded) noFace.push(s.id || s.className);
  }
  const hf = document.querySelector('#heroBox .hero-face'), himg = hf && (hf.tagName === 'IMG' ? hf : hf.querySelector('img'));
  if (!hf || !(himg ? himg.complete && himg.naturalWidth > 0 : getComputedStyle(hf).backgroundImage !== 'none')) noFace.push('hero');
  const seats = [...document.querySelectorAll('#seats .seat')];
  g.players.forEach((q, i) => {
    if (!q.bet || q.allIn) return;
    const chip = q.isHero ? document.getElementById('heroBet') : document.querySelector('#seat-' + i + ' .bet-chip');
    const t = chip ? chip.textContent.replace(/\s+/g, ' ').trim() : '';
    const hasBB = /\d/.test(t.replace(/\d+%/, '')), hasPct = /\d+%/.test(t);
    if (!hasBB || (q.betPct != null && !hasPct)) miss.push(`${q.name || i}: "${t}" (pct ${q.betPct})`);
  });
  return { miss, noFace };
};
const res = {}, errs = [];
async function grab(p, name) {
  await sleep(600); const f = path.join(out, name + '.png'); await p.screenshot({ path: f });
  res[name] = { ...(await p.evaluate(DOM)) };
}
// 1. Home, all tools, settings, panels
{
  const { ctx, p } = await page();
  await grab(p, 'home');
  await p.click('#menuSettings'); await sleep(500); await grab(p, 'settings'); await p.evaluate(() => document.getElementById('sheetBg')?.click()); await sleep(400);
  await p.click('#menuAllBtn'); await sleep(400); await grab(p, 'all-tools');
  for (const [id, name] of [['#menuLeaks', 'leaks'], ['#menuProgress', 'progress'], ['#modeLadder', 'ladder'], ['#menuHands', 'hands'], ['#modeConcepts', 'concepts'], ['#modeQuiz', 'quiz']]) {
    try { await p.click(id); await sleep(900); await grab(p, name); await p.click('#panelClose'); await sleep(400); if (!(await p.$('#menuAll:not([hidden])'))) { await p.click('#menuAllBtn').catch(() => {}); await sleep(300); } } catch (e) { errs.push(`${name}: ${e.message.split('\n')[0]}`); }
  }
  errs.push(...p.errs); await ctx.close();
}
// 2. the session: Chase -> spot -> reveal -> stop -> end
{
  const { ctx, p } = await page();
  try {
    await p.click('#roadStep'); await sleep(1200); await grab(p, 'session-spot');
    await p.click('.drill-acts button:not([disabled])'); await sleep(900); await grab(p, 'session-reveal');
    await p.locator('button:has-text("Stop")').first().click(); await sleep(2500); await grab(p, 'session-end');
  } catch (e) { errs.push('session: ' + e.message.split('\n')[0]); }
  errs.push(...p.errs); await ctx.close();
}
// 3. the table: preflop facing bets, postflop facing a bet, the end of a hand
{
  const { ctx, p } = await page(); const got = {}; res.tableRows = { miss: [], noFace: [] };
  await p.click('#modeCash'); await sleep(800);
  for (let k = 0; k < 2500 && !(got.pre && got.post && got.end); k++) {
    if (await p.evaluate(() => document.getElementById('panel')?.classList.contains('on'))) { await p.click('#panelClose').catch(() => {}); await sleep(200); continue; }
    const a = await p.evaluate(() => [...document.querySelectorAll('#actions button[data-a]')].map(b => b.dataset.a));
    if (!a.length) { await sleep(60); continue; }
    if (a.includes('next')) { await sleep(700); if (!got.end) { got.end = 1; await grab(p, 'table-end'); } await p.click('#actions [data-a="next"]').catch(() => {}); await sleep(300); continue; }
    await sleep(600);
    const st = await p.evaluate(() => { const g = window.__poker.game(); return { street: g.street, bets: g.players.filter(q => q.bet > 0 && !q.isHero).length, cur: g.currentBet, pct: g.players.some(q => q.betPct != null && q.bet) }; });
    const t = await p.evaluate(TABLE); res.tableRows.miss.push(...t.miss); res.tableRows.noFace.push(...t.noFace);
    if (!got.pre && st.street === 'preflop' && st.bets >= 3) { got.pre = 1; await grab(p, 'table-preflop'); }
    if (!got.post && st.street !== 'preflop' && st.cur > 0 && st.pct) { got.post = 1; await grab(p, 'table-postflop'); }
    const pick = a.includes('check') ? 'check' : a.includes('call') ? 'call' : 'fold';
    await p.click(`#actions [data-a="${pick}"]`).catch(() => {}); await sleep(80);
  }
  for (const k of ['pre', 'post', 'end']) if (!got[k]) errs.push('table: no ' + k + ' frame');
  errs.push(...p.errs); await ctx.close();
}
// O2 from the pixels
const py = `import sys,json\nfrom PIL import Image\no={}\nfor f in sys.argv[1:]:\n  im=Image.open(f).convert('RGB'); px=list(im.getdata()); n=len(px); b=sum(1 for r,g,bb in px if r<14 and g<14 and bb<14); o[f]=b/n\nprint(json.dumps(o))`;
const shots = Object.keys(res).filter(k => k !== 'tableRows').map(k => path.join(out, k + '.png'));
const dark = JSON.parse(execFileSync('python3', ['-c', py, ...shots]).toString());
let pass = true; const row = (ok, id, scr, v) => { if (!ok) pass = false; console.log(`${ok ? 'ok  ' : 'FAIL'} ${id.padEnd(3)} ${scr.padEnd(15)} ${v}`); };
const settingsSrc = fs.readFileSync(path.join(root, 'index.html'), 'utf8') + fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');
for (const [k, r] of Object.entries(res)) {
  if (k === 'tableRows') continue;
  row(r.o1 >= 0.95, 'O1', k, `${(100 * r.o1).toFixed(0)}%${r.o1 < 0.95 ? ' ' + r.bad.join(' | ') : ''}`);
  const d = dark[path.join(out, k + '.png')]; row(d <= 0.08, 'O2', k, `${(100 * d).toFixed(1)}% near-black`);
  row(r.o3 === 0, 'O3', k, r.o3);
}
const T = res.tableRows; row(T.miss.length === 0, 'B1', 'table', T.miss.length ? `${T.miss.length}: ${[...new Set(T.miss)].slice(0, 4).join(' | ')}` : 0);
row(T.noFace.length === 0, 'F1', 'table', T.noFace.length ? `${T.noFace.length}: ${[...new Set(T.noFace)].slice(0, 6).join(',')}` : 0);
const looksLoaded = Math.max(...Object.values(res).filter(r => r.looks != null).map(r => r.looks));
const k1 = !fs.readdirSync(path.join(root, 'css')).some(f => /^look-/.test(f)) && !/data-key="look"|data-key="felt"|settings\.look|settings\.felt/.test(settingsSrc) && looksLoaded === 0;
row(k1, 'K1', 'app', k1 ? 'one look' : 'Look/felt settings or look-*.css still present');
if (errs.length) { console.log('capture notes:', errs.slice(0, 10).join(' | ')); }
console.log(`v15-one: ${pass ? 'all mechanical rows pass' : 'not yet'}. Shots: ${out}`);
await browser.close(); srv.close(); process.exit(pass ? 0 : 1);
