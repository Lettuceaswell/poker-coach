// v18-reasons shared helpers (frozen with the gauge; see README.md). Paths, the browser, the ONE capture function used by both the
// exporter and the real-UI capture (so "byte for byte" compares like with like), the answer chosen per variant, and small pure
// helpers (cards, seeded rng). No app internals are imported here.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execFileSync } from 'child_process';

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(HERE, '../../..');
export const MAIN = '/home/lettuceaswell/Projects/poker-coach'; // the main checkout: node_modules and the kit live there
export const DATA = path.join(ROOT, 'data/postflop-club-drills.json');
export const VIEWPORT = { width: 390, height: 844 };

export async function chromium() {
  const local = path.join(ROOT, 'node_modules/playwright-core/index.mjs');
  const mod = await import(fs.existsSync(local) ? local : path.join(MAIN, 'node_modules/playwright-core/index.mjs'));
  return mod.chromium;
}
export const sleep = (ms) => new Promise(r => setTimeout(r, ms));
export function gitSha() { try { return execFileSync('git', ['-C', ROOT, 'rev-parse', '--short=8', 'HEAD'], { encoding: 'utf8' }).trim(); } catch { return 'nogit'; } }
export function dirty() { try { return execFileSync('git', ['-C', ROOT, 'status', '--porcelain', '--', 'js', 'data', 'css', 'index.html'], { encoding: 'utf8' }).trim().length > 0; } catch { return false; } }
export const loadData = () => JSON.parse(fs.readFileSync(DATA, 'utf8'));

// ---- action families: f = fold, c = check / call, r = bet / raise / all-in
export const fam = (k) => (/^fold/.test(k) ? 'f' : /^(check|call)/.test(k) ? 'c' : 'r');
// the answer clicked per variant. pick: the coach's pick. miss: the best option of another action family (the "rival" a player
// who got it wrong most likely chose); with no other family, the best other option.
export function answerKey(sp, variant) {
  if (variant === 'pick') return sp.pick;
  const opts = (sp.opts || []).filter(o => o.key !== sp.pick).sort((a, b) => b.bb - a.bb);
  const pf = fam(sp.pick);
  return (opts.find(o => fam(o.key) !== pf) || opts[0] || { key: sp.pick }).key;
}
export const VARIANTS = ['pick', 'miss'];

// ---- the capture (evaluated in the page, the same string in export.mjs and capture.mjs). It opens every <details> in the
// drill (what a player sees after tapping More), then reads the visible text of the drill screen and every element that carries
// a data-* hook. Keyed on visible text and data-* hooks only, so it survives a rewrite of the reveal code.
export const GRAB = `(() => {
  const views = [...document.querySelectorAll('#panelBody > .pview')].filter(e => !e.hidden);
  const v = views.pop() || document.getElementById('panelBody');
  const root = v.querySelector('.drill') || v;
  root.querySelectorAll('details').forEach(d => { d.open = true; });
  const vis = (e) => !!(e.offsetParent || e.getClientRects().length);
  const hooks = [];
  for (const el of root.querySelectorAll('*')) {
    const k = Object.keys(el.dataset); if (!k.length) continue;
    const on = vis(el);
    hooks.push({ tag: el.tagName.toLowerCase(), data: { ...el.dataset }, vis: on, text: on ? el.innerText.replace(/\\s+/g, ' ').trim() : '' });
  }
  const out = root.querySelector('.drill-out');
  const spot = v.querySelector('[data-spot-id]');
  return { spotId: spot ? spot.dataset.spotId : null, text: root.innerText, reveal: out ? out.innerText : '', hooks };
})()`;
// waits until the reveal has rendered and its text stopped changing (count-ups, late inserts)
export async function grabStable(page) {
  await page.waitForFunction(() => { const o = [...document.querySelectorAll('#panelBody .drill-out')].pop(); return o && o.innerText.trim().length > 0; }, null, { timeout: 8000 });
  let prev = null;
  for (let k = 0; k < 20; k++) { const g = await page.evaluate(GRAB); if (prev && g.text === prev.text && JSON.stringify(g.hooks) === JSON.stringify(prev.hooks)) return g; prev = g; await sleep(150); }
  return prev;
}
// clicks the answer button for option `key` the way a player taps it (the button whose label is that option's label, in order)
export async function clickAnswer(page, sp, key) {
  const i = sp.opts.findIndex(o => o.key === key);
  const ok = await page.evaluate((i) => { const v = [...document.querySelectorAll('#panelBody > .pview')].filter(e => !e.hidden).pop() || document; const b = v.querySelector(`.drill-acts button[data-i="${i}"]`); if (!b) return false; b.click(); return true; }, i);
  if (!ok) throw new Error(`no answer button ${i} (${key}) for spot ${sp.id}`);
}

// plays one drill spot through the real app, as a player: the app is loaded with its drill file narrowed to that one spot (the
// caller's route), storage cleared (then the 'fresh-club' settings), Drills opened from the home screen (All tools, Drills), any
// preflop item before it answered and passed, then the answer for `key` tapped. Returns the GRAB of the reveal.
export const SEED = { 'poker-coach-v1': JSON.stringify({ settings: { table: 'clubwpt', seats: 8 } }) }; // kit profile 'fresh-club'
export async function playSpot(page, sp, key, { reload = true } = {}) {
  if (reload) {
    await page.evaluate((s) => { localStorage.clear(); sessionStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); localStorage.setItem('__swarm_seeded', '1'); }, SEED);
    await page.reload();
  }
  await page.waitForSelector('#modeCash', { state: 'attached' });
  await page.evaluate(() => { const a = document.getElementById('menuAllBtn'); if (a && a.offsetParent) a.click(); });
  await sleep(150);
  await page.evaluate(() => (window.__poker.go ? window.__poker.go('drills') : document.getElementById('modeDrills').click()));
  const top = () => page.evaluate(() => { const v = [...document.querySelectorAll('#panelBody > .pview')].filter(e => !e.hidden).pop(); const s = v && v.querySelector('[data-spot-id]'); return { id: s ? s.dataset.spotId : null, acts: !!(v && v.querySelector('.drill-acts button')) }; });
  for (let step = 0; step < 20; step++) {
    // a spot the app does not serve (Drills leaves out flat spots: every option within 0.5 BB) ends the set without it
    await page.waitForSelector('#panelBody .drill-acts button, #panelBody [data-club-part="done"]', { timeout: 10000 });
    if (await page.evaluate(() => !!document.querySelector('#panelBody [data-club-part="done"]'))) throw new Error('the set ended without the spot (not served)');
    const h = await top();
    if (h.id === String(sp.id)) break;
    if (step === 19) throw new Error('the spot never came up');
    await page.evaluate(() => { const v = [...document.querySelectorAll('#panelBody > .pview')].filter(e => !e.hidden).pop(); v.querySelector('.drill-acts button').click(); });
    await page.waitForSelector('[data-club-next]'); await page.evaluate(() => document.querySelector('[data-club-next]').click()); await sleep(100);
  }
  await clickAnswer(page, sp, key);
  return grabStable(page);
}

// ---- seeded rng (mulberry32) for the frozen samples
export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---- cards (stored data only)
export const RANKS = '23456789TJQKA';
export const rankOf = (c) => RANKS.indexOf(c[0]) + 2;
export function sha256File(f) { return execFileSync('sha256sum', [f], { encoding: 'utf8' }).split(/\s+/)[0]; }
export function writeJSON(f, o) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(o, null, 1) + '\n'); }
