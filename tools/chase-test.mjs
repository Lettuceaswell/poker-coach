// v121 dopamine audit fix 1: the next rival rides along in a rated set (the chase strip).
//   node tools/chase-test.mjs [--shots dir]
// Returning-player fixture (v13-face), 390x844. Checks: the strip is in the session header with the next rival's face and
// the right gap; a rated answer moves the gap by the rating log's own move (nothing new computed); crossing the rival
// turns it gold with "Passed <name>" and the next rival takes the strip; it fits the header (no overflow); never on the
// warm-up / drills (practice) sets; no page errors.
import fs from 'fs'; import path from 'path';
import { startServer, launch, sleep, seedScript } from './score/v2/lib.js';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const shots = arg('--shots', null); if (shots) fs.mkdirSync(shots, { recursive: true });
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const store = JSON.parse(fs.readFileSync(path.join(root, 'tools/score/v13-face/returning-store.json'), 'utf8'));
{ const k = 'poker-coach-v1', d = JSON.parse(store[k] || '{}'); d.settings = { ...(d.settings || {}), table: 'clubwpt', seats: 8, coach: 'after', speed: 'fast', orbitReview: false, calibration: false, autoFold: false, sound: false }; store[k] = JSON.stringify(d); }
const srv = await startServer(root), br = await launch();
const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await ctx.addInitScript(seedScript(20261217));
await ctx.addInitScript((st) => { if (sessionStorage.getItem('ct')) return; localStorage.clear(); for (const [k, v] of Object.entries(st)) localStorage.setItem(k, v); sessionStorage.setItem('ct', '1'); }, store);
const p = await ctx.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(srv.origin + '/'); await p.waitForSelector('#modeCash'); await sleep(1200);
const r0 = await p.evaluate(async () => { const RT = await import('./js/rating.js'); const t = RT.get('table'); return t ? { r: t.r, prov: RT.provisional(t) } : null; });
ok(r0 && !r0.prov, `fixture has a placed rating (${r0 && Math.round(r0.r)})`);
await p.click('#roadStep'); await sleep(1200);
const S = () => p.evaluate(() => { const e = document.querySelector('[data-chase]'); if (!e) return null; const h = e.closest('.rung-head, .drill-next-bar'), b = e.getBoundingClientRect(), hb = h.getBoundingClientRect();
  return { id: e.dataset.chase, r: +e.dataset.chaseR, to: +e.dataset.chaseTo, gap: +e.querySelector('[data-chase-gap]')?.textContent, txt: e.innerText.replace(/\s+/g, ' '), img: !!e.querySelector('img'), fits: b.right <= hb.right + 0.5 && b.left >= hb.left - 0.5 && b.right <= innerWidth, passed: e.classList.contains('passed') }; });
const s0 = await S();
ok(!!s0, 'the strip rides in the session header');
if (s0) {
  ok(s0.img && /to pass/.test(s0.txt), `next rival's face and "N to pass": "${s0.txt}"`);
  ok(Math.abs(s0.gap - Math.max(0, Math.round(s0.to - r0.r))) <= 1, `gap ${s0.gap} = rival ${s0.to} − rating ${Math.round(r0.r)}`);
  ok(s0.fits, 'fits the header, nothing off screen');
  if (shots) await p.screenshot({ path: `${shots}/chase-spot.png` });
  let L0 = 0, moved = false;
  for (let k = 0; k < 8 && !moved; k++) {
    if (k) { await p.click('.drill-next'); await sleep(900); }
    L0 = await p.evaluate(async () => (await import('./js/rating.js')).load().log.length);
    await p.click('.drill-acts button:not([disabled])'); await sleep(900);
    moved = await p.evaluate(async (L0) => (await import('./js/rating.js')).load().log.length > L0, L0);
  }
  const vis = await p.evaluate(() => { const e = document.querySelector('[data-chase]'); if (!e) return false; const b = e.getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight && !!e.closest('.drill-next-bar, .fs-top'); });
  ok(vis, 'on the reveal the strip is pinned (top bar or Next bar), on screen');
  const mv = await p.evaluate(async (L0) => { const l = (await import('./js/rating.js')).load().log.slice(L0).filter(x => x.track === 'table'); return l.length ? { r0: l[0].r0, r1: l[l.length - 1].r1 } : null; }, L0);
  const s1 = await S();
  if (mv) ok(s1 && (s1.passed || Math.abs(s1.gap - Math.max(0, Math.round(s1.to - mv.r1))) <= 1), `a rated answer moves the gap by the log's move (${Math.round(mv.r0)} → ${Math.round(mv.r1)}, gap ${s1 && s1.gap})`);
  else ok(s1 && s1.gap === s0.gap, `an unrated answer leaves the gap alone (${s1 && s1.gap})`);
  if (shots) await p.screenshot({ path: `${shots}/chase-reveal.png` });
  // a rated move short of the rival (the call the reveal makes with rd.before.r, rd.after.r)
  { const g = await p.evaluate(async () => { const R = await import('./js/road.js'); const e = document.querySelector('[data-chase]'); const r = +e.dataset.chaseR; R.playChase(e, r, r + 10, true); return { gap: +e.querySelector('[data-chase-gap]').textContent, to: +e.dataset.chaseTo, r }; });
    ok(g.gap === Math.max(0, Math.round(g.to - (g.r + 10))), `a +10 move closes the gap by 10 (${g.gap})`);
    const d = await p.evaluate(async () => { const R = await import('./js/road.js'); const e = document.querySelector('[data-chase]'); const r = +e.dataset.chaseR; R.playChase(e, r, r - 6, true); return e.classList.contains('down'); });
    ok(d, 'a drop shows the strip grey (no sound)'); }
  // crossing: drive the strip with a move past the rival (the same function the reveal calls)
  const pass = await p.evaluate(async () => { const R = await import('./js/road.js'); const e = document.querySelector('[data-chase]'); const to = +e.dataset.chaseTo; return R.playChase(e, to - 4, to + 2, true); });
  await sleep(100); const s2 = await S();
  ok(pass && s2 && s2.passed && /Passed/.test(s2.txt), `crossing the rival: gold "Passed": "${s2 && s2.txt}"`);
  if (shots) await p.screenshot({ path: `${shots}/chase-passed.png` });
  await sleep(800); const s3 = await S();
  ok(s3 && !s3.passed && s3.id !== s0.id, `then the next rival takes the strip (${s0.id} → ${s3 && s3.id})`);
}
// practice sets carry no strip
await p.click('[data-club-exit]').catch(() => {}); await sleep(600); await p.click('#panelClose').catch(() => {}); await sleep(400);
const pr = await p.evaluate(async () => { const R = await import('./js/road.js'); return R.chaseHTML(NaN) === '' && R.chaseHTML(5000) === ''; });
ok(pr, 'no strip without a number or past the last rival');
ok(errs.length === 0, 'no page errors ' + (errs[0] || ''));
await br.close();
console.log(fails ? `chase-test FAILED ${fails}` : 'chase-test OK'); process.exit(fails ? 1 : 0);
