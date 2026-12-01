// Gauge v6 shared helpers: server, seeded phone/desktop contexts with page.clock, visibility helpers, check collector.
import fs from 'fs'; import path from 'path';
import { fileURLToPath } from 'url';
import { startServer, launch, sleep, seedScript, settingsScript } from '../v2/lib.js';
export { startServer, launch, sleep, seedScript, settingsScript };
export const here = path.dirname(fileURLToPath(import.meta.url));
export const DAY = 864e5;
export const T0 = Date.UTC(2026, 11, 1, 15, 0, 0); // 09:00 CST on "day 1" (fake clock)
export const PHONE = { width: 430, height: 932 }, DESKTOP = { width: 1366, height: 768 };
export const SAT = 47, SAB = 34;

export function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// optional modules owned by the vetoes worker; missing -> null ("not available")
export async function loadMods() {
  const m = {};
  for (const n of ['vetoes', 'tour']) { try { m[n] = await import('./' + n + '.js'); } catch { m[n] = null; } }
  return m;
}

// New context+page. o: {seed, desktop, settings, storage:{key:string}, time (ms), noGoto, sink(vetoes array), label}
// storage keys are written by an init script only when absent (so reloads keep the app's own writes).
export async function newPage(env, o = {}) {
  const ctx = await env.browser.newContext(o.desktop
    ? { viewport: DESKTOP, deviceScaleFactor: 1, serviceWorkers: 'block' }
    : { viewport: PHONE, deviceScaleFactor: 3, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  if (o.desktop) { /* serviceWorkers option set below */ }
  if (env.mods.vetoes?.installNetworkGuard) { try { await env.mods.vetoes.installNetworkGuard(ctx, env.origin, env.sink); } catch (e) { env.notes.push('networkGuard: ' + e.message); } }
  await ctx.route('**/css/*.css', async (r) => {
    const res = await r.fetch(); let css = await res.text();
    css = css.replaceAll('env(safe-area-inset-top)', SAT + 'px').replaceAll('env(safe-area-inset-bottom)', SAB + 'px');
    r.fulfill({ response: res, body: css });
  });
  await ctx.addInitScript(seedScript(o.seed ?? 12345));
  const settings = { speed: 'fast', seats: 6, coach: 'after', ...(o.settings || {}) };
  await ctx.addInitScript(settingsScript(settings));
  if (o.storage) await ctx.addInitScript(`(()=>{try{const s=${JSON.stringify(o.storage)};for(const k in s){if(localStorage.getItem(k)===null&&!sessionStorage.getItem('gz-'+k)){localStorage.setItem(k,s[k]);}sessionStorage.setItem('gz-'+k,'1');}}catch(e){}})();`);
  const p = await ctx.newPage(); p.setDefaultTimeout(o.timeout || 6000);
  p.errs = []; p.on('pageerror', e => { p.errs.push(e.message); env.pageErrors.push(e.message); });
  p.__ctx = ctx; p.__desktop = !!o.desktop;
  await p.clock.install({ time: o.time ?? T0 });
  if (!o.noGoto) { await p.goto(env.origin + '/'); await p.waitForSelector('#modeCash'); }
  return p;
}
export const closePage = (p) => p.__ctx.close().catch(() => {});

// visible element helpers (zero-size / hidden hook elements do not count)
const VIS = `(e)=>{if(!e)return false;const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>1&&r.height>1&&c.visibility!=='hidden'&&c.display!=='none'&&+c.opacity>0.05}`;
export const visCount = (p, sel) => p.evaluate(([sel, V]) => { const f = eval(V); return [...document.querySelectorAll(sel)].filter(f).length; }, [sel, VIS]);
export const isVis = async (p, sel) => (await visCount(p, sel)) > 0;
export const visText = (p, sel) => p.evaluate(([sel, V]) => { const f = eval(V); const e = [...document.querySelectorAll(sel)].find(f); return e ? (e.innerText || e.textContent || '').trim() : null; }, [sel, VIS]);
export const visAttr = (p, sel, a) => p.evaluate(([sel, a, V]) => { const f = eval(V); const e = [...document.querySelectorAll(sel)].find(f); return e ? e.getAttribute(a) : null; }, [sel, a, VIS]);
// click first visible match (tap on touch contexts); returns false when none
export async function tap(p, sel, timeout = 2500) {
  const h = await p.evaluateHandle(([sel, V]) => { const f = eval(V); return [...document.querySelectorAll(sel)].find(f) || null; }, [sel, VIS]);
  const el = h.asElement(); if (!el) return false;
  try { await el.scrollIntoViewIfNeeded({ timeout }).catch(() => {}); await el.click({ timeout }); return true; } catch { return false; }
}
export async function waitVis(p, sel, ms = 4000) { const t = Date.now(); while (Date.now() - t < ms) { if (await isVis(p, sel)) return true; await sleep(80); } return false; }
export async function reload(p) { await p.reload(); await p.waitForSelector('#modeCash'); await sleep(250); }
export const nextDay = async (p, t) => { await p.clock.setSystemTime(t); };

// check collector: defs = [[id, max], ...]; set(id, points, reason). finalize fills 0/'not reached'.
export function Checks(category, defs) {
  const m = new Map(defs.map(([id, max]) => [id, { id, category, points: 0, max, reason: 'not reached' }]));
  return {
    set(id, points, reason) { const c = m.get(id); if (!c) throw new Error('unknown check ' + id); c.points = Math.round(Math.max(0, Math.min(c.max, points)) * 100) / 100; c.reason = reason; },
    zero(ids, reason) { for (const id of ids) { const c = m.get(id); if (c && c.reason === 'not reached') { c.points = 0; c.reason = reason; } } },
    ids: () => [...m.keys()],
    list: () => [...m.values()],
  };
}
// run fn; on throw, zero the given ids with the error as reason (never crash the run)
export async function sec(cs, ids, fn) {
  try { await fn(); } catch (e) { cs.zero(ids, 'error: ' + String(e.message || e).split('\n')[0].slice(0, 160)); }
  cs.zero(ids, 'not reached');
}
export const scoreScreen = async (env, page, label) => {
  const v = env.mods.vetoes; if (!v) return;
  for (const [fn, kind] of [['checkClipping', 'clipping'], ['checkGreen', 'green']]) {
    try { const iss = await v[fn]?.(page, label); for (const i of iss || []) env.sink.push({ kind, label, ...(typeof i === 'string' ? { issue: i } : i) }); } catch (e) { env.notes.push(fn + ' ' + label + ': ' + e.message); }
  }
};
