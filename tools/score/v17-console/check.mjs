// Gauge v17-console checker (claims.md, frozen 2026-12-18 before the console build, ROADMAP F / SPEC "Taste-Team round 7").
//   node tools/score/v17-console/check.mjs --label <name> [--quick]
// Captures the desktop console (returning ClubWPT player, tools/score/v13-face/returning-store.json) at 1920x1080, 1440x900 and
// 1366x768 into tools/score/v17-console/runs/<label>/, writes the reviewer answer key (state.json) and scores the mechanical rows:
// C1 space, C4 taps, C5 green, C6 tracks, C7 phases, C8 ticker, guards G1-G9. --quick skips the two slow phone guards (G9a, G9b).
// Exit 0 only when every mechanical row passes. C2, C3 (reviewers) and L1 (Levi) are scored outside this file (claims.md).
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { execFileSync, spawnSync } from 'child_process';
import { startServer, launch, sleep, seedScript } from '../v2/lib.js';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../../..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const label = arg('--label', 'scratch'), quick = process.argv.includes('--quick');
const out = path.join(here, 'runs', label); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });

// ---- frozen constants (claims.md) ----
const SIZES = [[1920, 1080], [1440, 900], [1366, 768]];
const TZ = 'America/Chicago';
const BLOCK = 32, TOL = 10, BIG = 0.5;                       // C1: 32 px blocks; a block is empty when it matches the background reference (max channel difference 10) or is one flat colour (channel range <= 10); "background" elements cover >= 50% of the viewport
const GREEN_HUE = [85, 165], GREEN_S = 0.30, GREEN_L = [0.15, 0.85], GREEN_A = 0.15; // C5
const STAGE_IDS = ['club-post-fold-river', 'club-post-no-bluff-station', 'club-post-thin-value', 'club-post-mw-cbet', 'club-post-call-maniac', 'club-post-pot-control', 'club-post-light-call', 'club-post-over-fold'];
const UP_ID = 'club-post-light-call', UP_ADD = 30, DOWN_ID = 'club-post-over-fold', DOWN_SUB = 40; // C8 change between visits
const MIN_TEXT_PX = 11;                                     // G7
const H_BASE = 0;                                           // G9a: v13-face H-row fails on the v142 baseline (set once from the baseline run)
const TS_BASE = { '8p': 0, '8p-after': 3 };                 // G9b: table-shots 8-max breaks on the v142 baseline (8p-after: 3 x T11, the status line)

const store = JSON.parse(fs.readFileSync(path.join(root, 'tools/score/v13-face/returning-store.json'), 'utf8'));
{ const k = 'poker-coach-v1', d = JSON.parse(store[k] || '{}'); d.settings = { ...(d.settings || {}), table: 'clubwpt', seats: 8, coach: 'after', speed: 'fast', orbitReview: false, calibration: false, autoFold: false }; store[k] = JSON.stringify(d); }
// the last graded decision = the newest stored ClubWPT hand (2026-12-17 10:41 Chicago)
const T_LAST = Math.max(...JSON.parse(store['pc-club-v1']).hands.map(h => h.t || 0));
const T = {
  flag: T_LAST + 20 * 60e3,                           // within an hour after the last graded decision
  debrief: Date.parse('2026-12-18T13:00:00Z'),        // 07:00 Chicago the next morning, first open after 5 a.m.
  grid: Date.parse('2026-12-18T21:00:00Z'),           // 15:00 Chicago the same day, second open (before the next session)
  visit2: Date.parse('2026-12-19T21:00:00Z'),         // C8: the next day's visit, after the store changed
};

const srv = await startServer(root), browser = await launch();
const R = { label, date: new Date().toISOString(), rows: {}, notes: [], errs: [] };
const rows = []; const rec = (id, where, val, pass, note = '') => { rows.push({ id, where, val, pass, note }); console.log(`${pass === null ? 'n/a ' : pass ? 'ok  ' : 'FAIL'} ${id.padEnd(4)} ${where.padEnd(14)} ${typeof val === 'object' ? JSON.stringify(val) : val}${note ? '  ' + note : ''}`); };

async function open(w, h, t0, { coach } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, timezoneId: TZ });
  await ctx.addInitScript(seedScript(20261218));
  const st = { ...store }; if (coach) { const d = JSON.parse(st['poker-coach-v1']); d.settings.coach = coach; st['poker-coach-v1'] = JSON.stringify(d); }
  await ctx.addInitScript((s) => { if (sessionStorage.getItem('v17')) return; localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); sessionStorage.setItem('v17', '1'); }, st);
  const p = await ctx.newPage(); p.setDefaultTimeout(6000); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.clock.install({ time: t0 });
  await p.goto(srv.origin + '/'); await settle(p);
  return { ctx, p };
}
async function settle(p) { await p.waitForLoadState('load'); await p.waitForFunction(() => document.querySelector('[data-console]') || document.querySelector('#menu.on') || document.querySelector('#modeCash'), null, { timeout: 20000 }).catch(() => {}); await sleep(2500); }
async function revisit(p, t, edit) { // leave the app (so nothing it holds in memory is written back), change the store, come back at time t
  await p.goto(srv.origin + '/manifest.webmanifest'); if (edit) await p.evaluate(edit.fn, edit.arg);
  await p.clock.setSystemTime(t); await p.goto(srv.origin + '/'); await settle(p);
}

// ---- in-page measurements ----
const VIS = `(e) => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) return false; for (let x = e; x; x = x.parentElement) { const s = getComputedStyle(x); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) return false; } return true; }`;
const facts = (p) => p.evaluate(({ VIS, G }) => {
  const vis = eval(VIS);
  const con = document.querySelector('[data-console]'), console_ = !!(con && vis(con));
  const scope = console_ ? con : document.body;
  // C5 green (computed colours on every visible element; card suits exempt)
  const rgbs = (s) => [...String(s).matchAll(/rgba?\(([^)]+)\)/g)].map(m => m[1].split(/[ ,/]+/).filter(Boolean).map(Number));
  const green = ([r, g, b, a = 1]) => { if (a < G.A) return false; r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; if (!d) return false; const s = d / (1 - Math.abs(2 * l - 1)); let hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hh = (hh * 60 + 360) % 360; return hh >= G.H[0] && hh <= G.H[1] && s >= G.S && l >= G.L[0] && l <= G.L[1]; };
  const greens = []; let txt = 0, okFont = 0, lav = 0, minPx = 99, minAt = ''; const badFont = [];
  const LAV = new Set(['rgb(94, 106, 210)', 'rgb(130, 143, 255)']);
  for (const e of document.querySelectorAll('body *')) {
    if (['SCRIPT', 'STYLE', 'TEMPLATE'].includes(e.tagName) || !vis(e)) continue;
    const s = getComputedStyle(e), own = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (!e.closest('.card, .ct, [data-card]')) {
      const cs = [];
      if (own) cs.push(['color', s.color]);
      cs.push(['background', s.backgroundColor]);
      for (const side of ['Top', 'Right', 'Bottom', 'Left']) if (parseFloat(s['border' + side + 'Width']) > 0) cs.push(['border', s['border' + side + 'Color']]);
      if (parseFloat(s.outlineWidth) > 0 && s.outlineStyle !== 'none') cs.push(['outline', s.outlineColor]);
      if (s.backgroundImage !== 'none') for (const c of rgbs(s.backgroundImage)) cs.push(['bg-image', `rgba(${c.join(',')})`]);
      if (s.boxShadow !== 'none') for (const c of rgbs(s.boxShadow)) cs.push(['shadow', `rgba(${c.join(',')})`]);
      if (e instanceof SVGElement) { cs.push(['fill', s.fill]); cs.push(['stroke', s.stroke]); }
      for (const [k, v] of cs) { const c = rgbs(v)[0]; if (c && green(c)) { greens.push(`${k} ${v} <${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : ''}> ${(e.innerText || '').trim().slice(0, 24)}`); break; } }
    }
    if ([s.color, s.backgroundColor].some(c => LAV.has(c)) || (parseFloat(s.borderTopWidth) > 0 && LAV.has(s.borderTopColor))) lav++;
    if (!own) continue;
    txt++; const f = s.fontFamily.split(',')[0].replace(/["']/g, '').trim();
    if (/^(Nunito|Lilita One)$/i.test(f)) okFont++; else if (badFont.length < 5) badFont.push(`${f}: ${e.textContent.trim().slice(0, 24)}`);
    if (e.tagName !== 'KBD' && parseFloat(s.fontSize) < minPx) { minPx = parseFloat(s.fontSize); minAt = e.textContent.trim().slice(0, 24); }
  }
  // G8 scroll
  const se = document.scrollingElement, pageScroll = se.scrollHeight - innerHeight;
  const clipped = console_ ? [...con.querySelectorAll('[data-tile]')].filter(t => vis(t) && (t.scrollHeight > t.clientHeight + 2 || t.scrollWidth > t.clientWidth + 2)).map(t => t.dataset.tile) : null;
  const scrollers = [...document.querySelectorAll('body *')].filter(e => vis(e) && e.scrollHeight > e.clientHeight + 4 && /(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.clientHeight > 80).map(e => '#' + (e.id || e.className.toString().split(' ')[0]) + ` ${e.scrollHeight}/${e.clientHeight}`);
  // C6 tracks
  let c6 = null;
  if (console_) {
    const NUM = [/[+−-]?\d[\d.,]*\s*BB\b/i, /\bBB\s*\/\s*100\b/i, /\b\d+\s+(right|wrong|mistakes?)\b/i, /\brating\b\D{0,20}\d{3,4}|\d{3,4}\D{0,6}\brating\b/i, /\bgrade[ds]?\b/i];
    const hasNum = (t) => NUM.some(re => re.test(t));
    const viol = [], labels = { table: new Set(), balanced: new Set() }; const tiles = [...con.querySelectorAll('[data-tile]')].filter(vis);
    for (const t of tiles) {
      const text = t.innerText; if (!hasNum(text)) continue;
      const tr = t.dataset.track, name = t.dataset.tile;
      if (!['table', 'balanced', 'results'].includes(tr)) { viol.push(`${name}: data-track "${tr ?? ''}"`); continue; }
      const inner = [...t.querySelectorAll('[data-track]')].filter(x => x !== t && x.closest('[data-tile]') === t && x.dataset.track !== tr); if (inner.length) viol.push(`${name}: mixes ${tr} with ${inner[0].dataset.track}`);
      if (tr === 'results') { if (/\b(right|wrong|mistakes?|leaks?|grade[ds]?|lost to|costs?)\b/i.test(text)) viol.push(`${name}: results tile shows grade words`); continue; }
      const lab = [...t.querySelectorAll('[data-track-label]')].filter(vis).map(x => x.innerText.trim()).filter(Boolean);
      if (!lab.length) viol.push(`${name}: no visible [data-track-label]`); else lab.forEach(l => labels[tr].add(l));
    }
    if (labels.table.size > 1 || labels.balanced.size > 1) viol.push(`labels not one per track: ${[...labels.table]} / ${[...labels.balanced]}`);
    for (const l of labels.table) if (labels.balanced.has(l)) viol.push(`same label on both tracks: ${l}`);
    for (const t of tiles) { const tr = t.dataset.track; if (tr !== 'table' && tr !== 'balanced') continue; const other = tr === 'table' ? labels.balanced : labels.table; for (const l of other) if (t.innerText.includes(l)) viol.push(`${t.dataset.tile} (${tr}) shows the other label "${l}"`); }
    // numbers on the console outside any tile
    const walker = document.createTreeWalker(con, NodeFilter.SHOW_TEXT); let n;
    while ((n = walker.nextNode())) { const el = n.parentElement; if (!el || el.closest('[data-tile]') || !vis(el)) continue; if (hasNum(n.textContent)) viol.push(`outside a tile: "${n.textContent.trim().slice(0, 30)}"`); }
    c6 = { tiles: tiles.length, viol };
  }
  // C7 phase + hero, the other tiles' cells
  const badge = document.querySelector('[data-phase-badge]'), hero = document.querySelector('[data-hero]');
  const heroTile = hero && vis(hero) ? hero.querySelector('[data-tile]') : null;
  const cells = console_ ? Object.fromEntries([...con.querySelectorAll('[data-tile]')].filter(t => vis(t) && !(hero && hero.contains(t))).map(t => { const r = t.getBoundingClientRect(); return [t.dataset.tile, [r.left, r.top, r.width, r.height].map(Math.round)]; })) : null;
  const ns = [...document.querySelectorAll('[data-next-step]')].filter(vis);
  return { console: console_, greens, fontShare: txt ? okFont / txt : 1, badFont, lav, minPx, minAt, pageScroll, clipped, scrollers, c6,
    phase: badge && vis(badge) ? { attr: badge.dataset.phase || '', text: badge.innerText.trim() } : null,
    hero: heroTile ? { tile: heroTile.dataset.tile || '', text: heroTile.innerText.replace(/\s+/g, ' ').trim().slice(0, 400) } : null, cells,
    nextSteps: ns.map(e => (e.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 60)) };
}, { VIS, G: { H: GREEN_HUE, S: GREEN_S, L: GREEN_L, A: GREEN_A } });

// C1 reference: everything hidden except elements covering >= BIG of the viewport (their own background; text made transparent)
async function bgReference(p, file) {
  await p.evaluate(({ BIG }) => {
    const st = document.createElement('style'); st.id = 'v17ref'; st.textContent = '*,*::before,*::after{visibility:hidden!important;animation:none!important;transition:none!important}'; document.head.append(st);
    const A = innerWidth * innerHeight;
    for (const e of [document.documentElement, document.body, ...document.querySelectorAll('body *')]) {
      const r = e.getBoundingClientRect(); const a = Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0)) * Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0));
      if (a >= BIG * A) { e.style.setProperty('visibility', 'visible', 'important'); e.style.setProperty('color', 'transparent', 'important'); e.style.setProperty('text-shadow', 'none', 'important'); e.dataset.v17big = '1'; }
    }
  }, { BIG });
  await sleep(300); await p.screenshot({ path: file });
}
const PY_SPACE = `import sys,json
import numpy as np
from PIL import Image
B=int(sys.argv[1]);TOL=int(sys.argv[2]);a=np.asarray(Image.open(sys.argv[3]).convert('RGB')).astype(int);b=np.asarray(Image.open(sys.argv[4]).convert('RGB')).astype(int)
H,W=a.shape[:2];d=np.abs(a-b).max(axis=2);empty=0
for y in range(0,H,B):
  for x in range(0,W,B):
    blk=d[y:y+B,x:x+B];px=a[y:y+B,x:x+B].reshape(-1,3)
    if blk.max()<=TOL or (px.max(0)-px.min(0)).max()<=TOL: empty+=blk.size
dark=float(((a<14).all(axis=2)).mean())
f=a/255.0;mx=f.max(axis=2);mn=f.min(axis=2);dd=mx-mn;r,g,bb=f[...,0],f[...,1],f[...,2]
hue=np.where(dd==0,-1,np.where(mx==r,((g-bb)/np.where(dd==0,1,dd))%6,np.where(mx==g,(bb-r)/np.where(dd==0,1,dd)+2,(r-g)/np.where(dd==0,1,dd)+4))*60)
sat=np.where(mx==0,0,dd/np.where(mx==0,1,mx))
gp=float(((hue>=85)&(hue<=165)&(sat>=0.45)&(mx>=0.45)).mean())
print(json.dumps({"empty":empty/(H*W),"dark":dark,"greenPx":gp}))`;
const space = (shot, ref) => JSON.parse(execFileSync('python3', ['-c', PY_SPACE, String(BLOCK), String(TOL), shot, ref]).toString());

// answer key for the C2 reviewers: every number from the app's own modules and stores, read in the page
const answerKey = (p) => p.evaluate(async () => {
  const L = await import('/js/ledger.js'), CP = await import('/js/club-post.js');
  const sum = L.summary({ scope: 'clubwpt', window: 'all' }), last = (() => { try { return L.summary({ scope: 'clubwpt', window: 'last', n: 43 }); } catch { return null; } })();
  const ranked = (CP.rankedLeaks() || []).slice(0, 5).map(l => ({ id: l.id, words: l.words, bbPer100Hands: l.bb, perSpot: l.perSpot, n: l.n, m: l.m, early: l.early }));
  const rt = JSON.parse(localStorage.getItem('pc-rating-v1') || '{}'), log = rt.log || [];
  const ck = JSON.parse(localStorage.getItem('pc-checkup-v1') || '{}');
  const checkups = Object.entries(ck.weeks || {}).map(([wk, w]) => ({ wk, n: (w.answers || []).length, ok: (w.answers || []).filter(a => a.ok).length, lossBB: Math.round((w.answers || []).reduce((x, a) => x + (a.lossBB || 0), 0) * 10) / 10 }));
  const days = JSON.parse(localStorage.getItem('pc-days-v1') || '{}').days || [];
  return { winning: { hands: sum.hands, net: sum.net, winrate: sum.winrate, graded: sum.n, right: sum.ok, mistakes: sum.m, bbLost: sum.bb, per100Hands: sum.per100Hands },
    topLeaks: ranked, nextTime: ranked.length ? `fix for the top leak: ${ranked[0].words}` : null,
    rating: { track: 'table (vs this table)', now: rt.table ? Math.round(rt.table.r) : null, band: rt.table ? Math.round(rt.table.rd) : null, entries: log.length, start: log[0] ? log[0].r0 : null, peak: log.length ? Math.round(Math.max(...log.map(x => x.r1))) : null, last5: log.slice(-5).map(x => Math.round(x.r1)), balanced: rt.balanced ? Math.round(rt.balanced.r) : null },
    checkups, daysPlayed: days, nextStepOnScreen: [...document.querySelectorAll('[data-next-step]')].map(e => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean) };
});

// ================= 1. the console home at the three sizes (GRID phase: debrief open at 07:00, then the 15:00 open) =================
const home = {};
for (const [w, h] of SIZES) {
  const tag = `${w}x${h}`, { ctx, p } = await open(w, h, T.debrief);
  await revisit(p, T.grid);
  const f = await facts(p); const shot = path.join(out, `console-${tag}.png`); await p.screenshot({ path: shot });
  if (w === 1440) { R.key = await answerKey(p); fs.writeFileSync(path.join(out, 'state.json'), JSON.stringify(R.key, null, 1)); }
  const ref = path.join(out, `ref-${tag}.png`); await bgReference(p, ref);
  const sp = space(shot, ref); if (!process.argv.includes('--keep-ref')) fs.rmSync(ref);
  home[tag] = { ...f, space: sp.empty, dark: sp.dark, greenPx: sp.greenPx }; R.errs.push(...p.errs.map(e => `${tag}: ${e}`)); await ctx.close();
}
const isConsole = Object.values(home).some(x => x.console);
R.notes.push(isConsole ? 'console present ([data-console])' : 'no [data-console]: measured the current desktop home');
for (const [tag, x] of Object.entries(home)) rec('C1', tag, `${(100 * x.space).toFixed(1)}% empty`, x.space <= 0.25);

// ================= C4: taps from cold open to the first graded decision =================
{
  const { ctx, p } = await open(1440, 900, T.debrief); await revisit(p, T.grid);
  const f = await facts(p); let taps = '>1', note = '';
  if (f.nextSteps.length !== 1) note = `${f.nextSteps.length} visible [data-next-step]`;
  else {
    await p.click('[data-next-step]'); await sleep(2500);
    const prompt = await p.evaluate(({ VIS }) => { const vis = eval(VIS);
      const t = [...document.querySelectorAll('#actions button[data-a]')].filter(vis).map(b => b.dataset.a).filter(a => ['fold', 'check', 'call', 'bet', 'raise'].includes(a));
      const d = [...document.querySelectorAll('.drill-acts button')].filter(b => vis(b) && !b.disabled);
      return t.length ? 'table turn: ' + t.join('/') : d.length ? 'drill spot: ' + d.length + ' answers' : null; }, { VIS });
    if (prompt) { taps = 1; note = `${f.nextSteps[0]} -> ${prompt}`; } else note = `${f.nextSteps[0]} -> no decision on screen`;
    await p.screenshot({ path: path.join(out, 'c4-after-tap-1440x900.png') });
  }
  rec('C4', '1440x900', taps, taps === 1, note); R.errs.push(...p.errs.map(e => `C4: ${e}`)); await ctx.close();
}

// ================= C5 green, C6 tracks =================
for (const [tag, x] of Object.entries(home)) rec('C5', tag, x.greens.length, x.greens.length === 0, `green pixels ${(100 * x.greenPx).toFixed(2)}% (reported, images included)` + (x.greens.length ? '; ' + x.greens.slice(0, 3).join(' | ') : ''));
for (const [tag, x] of Object.entries(home)) (x.c6 || isConsole) ? (x.c6 ? rec('C6', tag, x.c6.viol.length, x.c6.viol.length === 0, `${x.c6.tiles} tiles; ${x.c6.viol.slice(0, 3).join(' | ')}`) : rec('C6', tag, 'no console here', false)) : rec('C6', tag, 'n/a', null, 'no console');

// ================= C7 phases (1440x900, one context: FLAG -> DEBRIEF next morning -> GRID that afternoon) =================
{
  const { ctx, p } = await open(1440, 900, T.flag); const ph = {};
  ph.flag = await facts(p); await p.screenshot({ path: path.join(out, 'phase-flag-1440x900.png') });
  await revisit(p, T.debrief); ph.debrief = await facts(p); await p.screenshot({ path: path.join(out, 'phase-debrief-1440x900.png') });
  await revisit(p, T.grid); ph.grid = await facts(p); await p.screenshot({ path: path.join(out, 'phase-grid-1440x900.png') });
  if (!isConsole) rec('C7', '1440x900', 'n/a', null, 'no console');
  else {
    const ok = Object.entries(ph).filter(([k, f]) => f.phase && f.phase.attr === k && f.phase.text && f.hero);
    const texts = new Set(Object.values(ph).map(f => f.phase ? f.phase.text : ''));
    const heroes = new Set(ok.map(([, f]) => f.hero.tile + '|' + f.hero.text));
    const tiles = new Set(ok.map(([, f]) => f.hero.tile));
    const moved = []; const base = ph.grid.cells || {};
    for (const k of ['flag', 'debrief']) for (const [t, r] of Object.entries(ph[k].cells || {})) if (base[t] && r.some((v, i) => Math.abs(v - base[t][i]) > 2)) moved.push(`${t}@${k}`);
    const n = Math.min(tiles.size, heroes.size, texts.size === 3 ? 3 : 0, ok.length);
    rec('C7', '1440x900', `${n} distinct`, n === 3 && !moved.length, `badges ${Object.entries(ph).map(([k, f]) => `${k}:${f.phase ? f.phase.attr + '"' + f.phase.text + '"' : '-'}`).join(' ')}; hero ${Object.entries(ph).map(([k, f]) => `${k}:${f.hero ? f.hero.tile : '-'}`).join(' ')}${moved.length ? '; tiles moved: ' + moved.join(',') : ''}`);
  }
  R.errs.push(...p.errs.map(e => `C7: ${e}`)); await ctx.close();
}

// ================= C8 the ticker reconciles (1440x900; visit 1, then the store changes, visit 2 the next day) =================
{
  const { ctx, p } = await open(1440, 900, T.grid);
  const read = () => p.evaluate(({ VIS }) => { const vis = eval(VIS);
    const raw = JSON.parse(localStorage.getItem('pc-club-post-v1') || '{}').ids || {};
    const tk = document.querySelector('[data-ticker]');
    const items = tk && vis(tk) ? [...tk.querySelectorAll('[data-leak]')].filter(vis).map(e => {
      const arrows = [...e.querySelectorAll('*'), e].filter(x => [...x.childNodes].some(n => n.nodeType === 3 && /[▲▼]/.test(n.textContent)) && vis(x)).map(x => ({ dir: /▲/.test(x.textContent) ? 'up' : 'down', color: getComputedStyle(x).color }));
      return { id: e.dataset.leak, n: e.dataset.n, price: e.dataset.price, text: e.innerText.replace(/\s+/g, ' ').trim(), arrows };
    }) : null;
    return { items, raw: Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, { n: v.n || 0, loss: v.loss || 0 }])) };
  }, { VIS });
  const mod = () => p.evaluate(async (ids) => { const CP = await import('/js/club-post.js'); return Object.fromEntries(ids.map(id => { const x = CP.priceOf(id); return [id, x ? x.perSpot : null]; })); }, STAGE_IDS);
  const v1 = await read(), m1 = await mod();
  await revisit(p, T.visit2, { fn: ([u, ua, d, ds]) => { const s = JSON.parse(localStorage.getItem('pc-club-post-v1')); s.ids[u].loss += ua; s.ids[d].loss -= ds; localStorage.setItem('pc-club-post-v1', JSON.stringify(s)); }, arg: [UP_ID, UP_ADD, DOWN_ID, DOWN_SUB] });
  const v2 = await read(), m2 = await mod(); await p.screenshot({ path: path.join(out, 'c8-visit2-1440x900.png') });
  const r1 = (x) => Math.round(x * 10) / 10, truth = (raw, id) => (raw[id] && raw[id].n ? r1(100 * raw[id].loss / raw[id].n) : null);
  const modAgree = STAGE_IDS.every(id => m1[id] === truth(v1.raw, id) && m2[id] === truth(v2.raw, id));
  R.c8 = { v1, v2, m1, m2, modAgree };
  if (!v1.items) rec('C8', '1440x900', isConsole ? 'no ticker' : 'n/a', isConsole ? false : null, `no [data-ticker]; pricing module agrees with the raw store: ${modAgree}`);
  else {
    const bad = [];
    const hue = (c) => { const m = c.match(/\d+(\.\d+)?/g).map(Number); const [r, g, b] = m.map(x => x / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (!d) return -1; let hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return (hh * 60 + 360) % 360; };
    const isGold = (c) => { const x = hue(c); return x >= 35 && x <= 55; }, isRed = (c) => { const x = hue(c); return x >= 340 || (x >= 0 && x <= 15); };
    for (const [vn, V] of [['visit1', v1], ['visit2', v2]]) {
      const ids = V.items.map(i => i.id);
      for (const id of STAGE_IDS) if (!ids.includes(id)) bad.push(`${vn}: ${id} missing`);
      for (const it of V.items) {
        const n = (V.raw[it.id] || {}).n || 0, want = truth(V.raw, it.id);
        if (!STAGE_IDS.includes(it.id) && !/^club-post-/.test(it.id)) bad.push(`${vn}: unknown leak ${it.id}`);
        if (+it.n !== n) bad.push(`${vn}: ${it.id} n ${it.n} vs store ${n}`);
        if (want == null) { if (it.price != null && it.price !== '') bad.push(`${vn}: ${it.id} priced with no spots`); }
        else {
          if (it.price == null || Math.abs(+it.price - want) > 0.05) bad.push(`${vn}: ${it.id} data-price ${it.price} vs ${want}`);
          const nums = (it.text.match(/\d+(\.\d+)?/g) || []).map(Number); if (!nums.some(x => Math.abs(x - Math.abs(want)) <= 0.05)) bad.push(`${vn}: ${it.id} shows no ${want}`);
        }
        const exp = vn === 'visit1' ? null : it.id === UP_ID ? 'up' : it.id === DOWN_ID ? 'down' : null;
        if (!exp && it.arrows.length) bad.push(`${vn}: ${it.id} arrow with no change`);
        if (exp && (it.arrows.length !== 1 || it.arrows[0].dir !== exp)) bad.push(`${vn}: ${it.id} wants ${exp}, shows ${JSON.stringify(it.arrows.map(a => a.dir))}`);
        if (exp === 'up' && it.arrows[0] && !isRed(it.arrows[0].color)) bad.push(`${vn}: ${it.id} up arrow not red (${it.arrows[0].color})`);
        if (exp === 'down' && it.arrows[0] && !isGold(it.arrows[0].color)) bad.push(`${vn}: ${it.id} down arrow not gold (${it.arrows[0].color})`);
      }
    }
    rec('C8', '1440x900', bad.length, bad.length === 0, bad.slice(0, 4).join(' | ') + (modAgree ? '' : ' | pricing module disagrees with the raw store'));
  }
  R.errs.push(...p.errs.map(e => `C8: ${e}`)); await ctx.close();
}

// ================= guards =================
// G1 one look on the console (v15-one rules): font share, near-black, lavender
for (const [tag, x] of Object.entries(home)) rec('G1', tag, { font: +(100 * x.fontShare).toFixed(1), dark: +(100 * x.dark).toFixed(1), lav: x.lav }, x.fontShare >= 0.95 && x.dark <= 0.08 && x.lav === 0, x.badFont.slice(0, 2).join(' | '));
// G2 page errors on every console load
rec('G2', 'all', R.errs.length, R.errs.length === 0, R.errs.slice(0, 2).join(' | '));
// G3 + G4: desktop table mode (1440x900, coach Always, the flop turn): the docked coach and the keys; no console tile while it's up
{
  const { ctx, p } = await open(1440, 900, T.grid, { coach: 'always' });
  const launcher = (await p.$('[data-launch-table]')) ? '[data-launch-table]' : '#modeCash';
  let reached = false;
  try {
    await p.click(launcher); await sleep(800);
    const turn = '#actions button[data-a="call"], #actions button[data-a="check"]';
    for (let k = 0; k < 300 && !reached; k++) {
      const st = await p.evaluate(() => { const g = window.__poker && window.__poker.game(); return [g ? g.street : '', !!document.querySelector('#actions [data-a="next"]')]; });
      if (st[1]) { await p.click('#actions [data-a="next"]').catch(() => {}); await sleep(200); continue; }
      if (await p.$(turn)) { if (st[0] === 'flop') { reached = true; break; } await p.click(turn).catch(() => {}); }
      await sleep(150);
    }
  } catch (e) { R.notes.push('G3: ' + e.message.split('\n')[0]); }
  await sleep(2500); await p.screenshot({ path: path.join(out, 'table-1440x900-flop-always.png') });
  const t = await p.evaluate(({ VIS }) => { const vis = eval(VIS);
    const coach = [...document.querySelectorAll('body *')].filter(e => vis(e) && [...e.childNodes].some(n => n.nodeType === 3 && /coach'?s? picks?\b/i.test(n.textContent))).map(e => { let x = e; while (x.parentElement && x.parentElement.getBoundingClientRect().width < 520 && x.parentElement !== document.body) x = x.parentElement; const r = x.getBoundingClientRect(); return { left: r.left, width: r.width }; });
    const btn = [...document.querySelectorAll('#actions button[data-a="check"], #actions button[data-a="call"]')].find(vis);
    const hint = btn ? [btn, ...btn.querySelectorAll('*')].flatMap(x => [getComputedStyle(x, '::after').content, getComputedStyle(x, '::before').content, x.matches('kbd, .key') ? x.textContent : '']).map(c => String(c || '').replace(/^["']|["']$/g, '').trim()).find(c => /^(space|[a-z])$/i.test(c)) || null : null;
    const tiles = [...document.querySelectorAll('[data-tile]')].filter(vis).map(x => x.dataset.tile);
    const con = document.querySelector('[data-console]'), conH = con && vis(con) ? con.getBoundingClientRect().height : 0;
    const strip = document.querySelector('[data-console-strip]'), stripH = strip && vis(strip) ? strip.getBoundingClientRect().height : 0;
    return { coach, hint, tiles, conH, stripH, sig: JSON.stringify([window.__poker.game().street, window.__poker.game().pot, [...document.querySelectorAll('#actions button[data-a]')].map(b => b.dataset.a)]) };
  }, { VIS });
  const docked = t.coach.some(c => c.left >= 0.6 * 1440 && c.width >= 280);
  let keyWorks = false;
  if (t.hint) { await p.keyboard.press(t.hint.toLowerCase() === 'space' ? 'Space' : t.hint.toLowerCase()); await sleep(1500); const s2 = await p.evaluate(() => JSON.stringify([window.__poker.game().street, window.__poker.game().pot, [...document.querySelectorAll('#actions button[data-a]')].map(b => b.dataset.a)])); keyWorks = s2 !== t.sig; }
  rec('G3', '1440x900', { flop: reached, dockedCoach: docked, key: t.hint, keyWorks }, reached && docked && !!t.hint && keyWorks);
  const consoleUp = t.tiles.length || (t.conH > 64) || (t.stripH > 64);
  rec('G4', '1440x900', { tiles: t.tiles.length, consoleH: Math.round(t.conH), stripH: Math.round(t.stripH) }, !consoleUp, t.tiles.slice(0, 4).join(','));
  await ctx.close();
}
// G5 no page scroll, G6 no clipped tile, G7 smallest text
for (const [tag, x] of Object.entries(home)) rec('G5', tag, x.pageScroll, x.pageScroll <= 1, x.scrollers.slice(0, 3).join(' '));
for (const [tag, x] of Object.entries(home)) x.clipped ? rec('G6', tag, x.clipped.length, x.clipped.length === 0, x.clipped.slice(0, 4).join(',')) : rec('G6', tag, isConsole ? 'no console here' : 'n/a', isConsole ? false : null, 'no console');
for (const [tag, x] of Object.entries(home)) rec('G7', tag, `${x.minPx}px`, x.minPx >= MIN_TEXT_PX, x.minPx < MIN_TEXT_PX ? `"${x.minAt}"` : '');
// G8 the phone keeps the phone: no console at 390x844
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, timezoneId: TZ });
  await ctx.addInitScript((s) => { if (sessionStorage.getItem('v17')) return; localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); sessionStorage.setItem('v17', '1'); }, store);
  const p = await ctx.newPage(); await p.clock.install({ time: T.grid }); await p.goto(srv.origin + '/'); await settle(p);
  const c = await p.evaluate(({ VIS }) => { const vis = eval(VIS); return [...document.querySelectorAll('[data-console], [data-tile]')].filter(vis).length; }, { VIS });
  await p.screenshot({ path: path.join(out, 'phone-390x844-home.png') });
  rec('G8', '390x844', c, c === 0); await ctx.close();
}
await browser.close(); srv.close();
// G9 phone guards (slow): v13-face H rows, table-shots 8-max
if (!quick) {
  const v13 = spawnSync('node', ['tools/score/v13-face/check.js', '--shots', path.join(out, 'phone-v13')], { cwd: root, encoding: 'utf8', timeout: 600e3 });
  const hf = (v13.stdout || '').split('\n').filter(l => /^FAIL H\d/.test(l));
  rec('G9a', 'v13-face H', `${hf.length} H fails`, hf.length <= H_BASE, hf.map(l => l.split(/\s+/).slice(1, 3).join(' ')).join(', ') + ` (bar: <= ${H_BASE}, the v142 baseline)`);
  const ts = spawnSync('node', ['tools/table-shots.js', '--out', 'v17-' + label], { cwd: root, encoding: 'utf8', timeout: 900e3 });
  let rep = {}; try { rep = JSON.parse(fs.readFileSync(path.join(root, 'shots/table/v17-' + label, 'report.json'), 'utf8')); } catch { /* none */ }
  const b8 = (rep['one-8p'] || {}).violations, b8a = (rep['one-8p-after'] || {}).violations, b6 = (rep['one-6p'] || {}).violations;
  rec('G9b', 'table-shots', { '8p': b8, '8p-after': b8a, '6p': b6 }, b8 <= TS_BASE['8p'] && b8a <= TS_BASE['8p-after'], `bar 8p <= ${TS_BASE['8p']}, 8p-after <= ${TS_BASE['8p-after']}; load ${fs.readFileSync('/proc/loadavg', 'utf8').split(' ')[0]}`);
}
const mech = rows.filter(r => r.pass !== null);
const failed = mech.filter(r => !r.pass);
fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify({ ...R, rows, home: Object.fromEntries(Object.entries(home).map(([k, v]) => [k, { ...v, greens: v.greens.slice(0, 20) }])) }, null, 1));
console.log(`\nv17-console ${label}: ${mech.length - failed.length} of ${mech.length} mechanical rows pass (n/a rows: ${rows.filter(r => r.pass === null).length}). ${R.notes.join('; ')}. Shots: ${out}`);
process.exit(failed.length ? 1 : 0);
