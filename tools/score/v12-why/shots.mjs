// Gauge v12-why claim C: phone shots (390x844) of the top leak card showing each read, in two looks, judged in the page.
//   node tools/score/v12-why/shots.mjs [--looks classic,paper]     -> tools/score/v12-why/shots/<look>-<read>.png (untracked)   exit 1 on any break
// Profiles are planted players (lib.mjs, the real recorder): unknown <- knows-nothing, knows <- drills-only, tilt <- tilts, fade <- fades, fast <- rushes.
// Rules on the new block: T1 text >= 11 px, block text >= 15 px  T2 contrast >= 4.5  T3 nothing wider than the screen  T4 the words on screen are whyText's
import path from 'path'; import fs from 'fs';
import { ROOT, plant, dump, mods, TARGET } from './lib.mjs';
import { makeEnv, openPage, selectTable, sleep } from '../v8/ui-lib.js';
import { SIZES } from '../v7/lib.js';
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const LOOKS = arg('--looks', 'classic,paper').split(','), OUT = path.join(ROOT, 'tools/score/v12-why/shots');
fs.mkdirSync(OUT, { recursive: true });
const READS = [['unknown', 'knows-nothing'], ['knows', 'drills-only'], ['tilt', 'tilts'], ['fade', 'fades'], ['fast', 'rushes']];
const W = await import('../../../js/why.js'), m = await mods();
const profiles = [];
for (const [read, player] of READS) {
  let hs, w, top; // the card shows the top leak: the first seed where that is the planted leak
  for (let seed = 1; seed <= 5; seed++) { await plant(player, seed); hs = m.CLUB.hands(); w = W.whyFor(TARGET, hs); top = m.CP.topLeak(); if (top && top.id === TARGET) break; }
  const d = dump(); delete d['poker-coach-v1'];
  profiles.push({ read, player, store: d, why: w, top: top && top.id });
  console.log(`profile ${read} (${player}): top leak ${top && top.id}, why ${w ? w.kind + (w.when ? '/' + w.when.kind : '') : 'null'}`);
}
let breaks = 0; const bad = (c, msg) => { console.log(`  BREAK ${c}: ${msg}`); breaks++; };
for (const P of profiles) { const want = P.read === 'unknown' || P.read === 'knows' ? [P.read, ''] : ['knows', P.read]; if (!P.why || P.why.kind !== want[0] || (P.why.when ? P.why.when.kind : '') !== want[1] || P.top !== TARGET) bad(P.read, `profile reads ${P.why && P.why.kind}/${P.why && P.why.when && P.why.when.kind}, top leak ${P.top}`); }
const CHECK = () => {
  const B = [], push = (rule, why) => B.push({ rule, why });
  const blk = document.querySelector('#panelBody [data-why]'); if (!blk) return { breaks: [{ rule: 'T0', why: 'no [data-why] block on the leaks screen' }], facts: {} };
  const rgb = (c) => { const m2 = /rgba?\(([^)]+)\)/.exec(c); if (!m2) return null; const a = m2[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: a[0], g: a[1], b: a[2], a: a[3] == null ? 1 : a[3] }; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const bgOf = (e) => { for (let n = e; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c && c.a >= 0.99) return c; } return rgb(getComputedStyle(document.body).backgroundColor) || { r: 0, g: 0, b: 0 }; };
  for (const e of blk.querySelectorAll('p')) {
    const cs = getComputedStyle(e), fs2 = parseFloat(cs.fontSize), t = e.textContent.trim();
    if (fs2 < 11) push('T1', `${fs2}px "${t.slice(0, 30)}"`); else if (fs2 < 15) push('T1', `block text ${fs2}px "${t.slice(0, 30)}"`);
    const a = lum(rgb(cs.color)), b = lum(bgOf(e)), ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); if (ratio < 4.5) push('T2', `contrast ${ratio.toFixed(2)} on "${t.slice(0, 30)}"`);
    const r = e.getBoundingClientRect(); if (r.right > window.innerWidth + 0.5 || r.left < 0) push('T3', `off screen "${t.slice(0, 30)}"`);
  }
  if (document.documentElement.scrollWidth > window.innerWidth + 1) push('T3', 'the page scrolls sideways');
  return { breaks: B, facts: { kind: blk.dataset.why, when: blk.dataset.whyWhen, line: blk.querySelector('[data-why-line]').textContent, verdict: blk.querySelector('[data-why-verdict]').textContent, next: blk.querySelector('[data-why-next]').textContent, h: Math.round(blk.getBoundingClientRect().height) } };
};
const env = await makeEnv(ROOT), size = SIZES.find(s => s.name === '390x844'), seen = [], shots = [];
for (const look of LOOKS) for (const P of profiles) {
  const p = await openPage(env, { size, seed: 20261216, settings: { look, coach: 'after', orbitReview: false, calibration: false }, storage: P.store });
  await selectTable(p, 'clubwpt', 8);
  await p.evaluate(() => document.getElementById('menuLeaks').click()); await sleep(600);
  const chk = await p.evaluate(CHECK);
  for (const b of chk.breaks) bad(`${look}/${P.read}`, `${b.rule} ${b.why}`);
  const f = chk.facts, t = W.whyText(P.why || { kind: 'knows', drill: { k: 0, n: 0 }, table: { k: 0, n: 0 } });
  if (f.line && (f.line !== t.line || f.verdict !== t.verdict || f.next !== t.next)) bad(`${look}/${P.read}`, `T4 the words on screen are not whyText's: "${f.line}" / "${f.verdict}" / "${f.next}"`);
  if (f.kind) { const key = f.kind + '/' + f.when; seen.push(key); }
  await p.evaluate(() => { const b = document.querySelector('#panelBody [data-why]'); if (!b) return; b.scrollIntoView({ block: 'center' }); });
  await sleep(200); const file = path.join(OUT, `${look}-${P.read}.png`); await p.screenshot({ path: file }); shots.push(path.relative(ROOT, file));
  console.log(`  ${look}/${P.read}: ${f.kind || 'no block'}/${f.when || ''} ${f.h || 0}px | ${f.line || ''} | ${f.verdict || ''} | ${f.next || ''}`);
  await p.close().catch(() => {});
}
await env.close();
const want = new Set(['unknown/', 'knows/', 'knows/tilt', 'knows/fade', 'knows/fast']);
for (const k of want) if (!seen.includes(k)) bad('all', `no card showed ${k}`);
console.log(shots.join('\n')); console.log(breaks ? `${breaks} break(s)` : 'all shots pass the reading rules');
process.exit(breaks ? 1 : 0);
