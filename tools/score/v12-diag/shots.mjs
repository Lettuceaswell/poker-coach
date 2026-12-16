// Gauge v12-diag claim U (and the whole-set half of X): phone shots (390x844) of the leaks-screen block, a question and a diagnosed
// result, in two looks, judged in the page.   node tools/score/v12-diag/shots.mjs [--looks classic,paper]
//   -> tools/score/v12-diag/shots/<look>-<block|question|answered|result>.png (untracked)   exit 1 on any break
// The store is planted through the real recorder (lib.mjs plantLeaks: mistakes on light-call and over-fold), so the leaks screen serves
// the `price` gap. The run: tap the block's button, answer 5 questions (the first right, the other four by the rule price-left-out), read the
// result, open the Concept card from it, go Back twice to the leaks screen.
// Rules: T1 text >= 11 px (question and result body >= 15 px)  T2 contrast >= 4.5  T3 nothing wider than the screen  T4 all answer buttons
// visible without scrolling  T5 after an answer exactly one button is green, the right one  T6 the memory items are untouched  T7 the words
// on screen are resultText's.
import path from 'path'; import fs from 'fs';
import { ROOT, plantLeaks, dump } from './lib.mjs';
import { makeEnv, openPage, selectTable, sleep } from '../v8/ui-lib.js';
import { SIZES } from '../v7/lib.js';
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const LOOKS = arg('--looks', 'classic,paper').split(','), OUT = path.join(ROOT, 'tools/score/v12-diag/shots');
fs.mkdirSync(OUT, { recursive: true });
let breaks = 0; const bad = (c, msg) => { console.log(`  BREAK ${c}: ${msg}`); breaks++; };
const m = await plantLeaks(['club-post-light-call', 'club-post-over-fold'], { per: 45, seed: 1 });
const ids = m.CP.rankedLeaks().map(l => l.id);
if (!ids.includes('club-post-light-call') || !ids.includes('club-post-over-fold')) bad('setup', `the planted store does not open both leaks (${ids.join(', ')})`);
const store = dump(); delete store['poker-coach-v1'];
const Dm = await import('../../../js/diag.js');
const CHECK = ([sel, bodySel]) => {
  const B = [], push = (rule, why) => B.push({ rule, why });
  const rgb = (c) => { const m2 = /rgba?\(([^)]+)\)/.exec(c); if (!m2) return null; const a = m2[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: a[0], g: a[1], b: a[2], a: a[3] == null ? 1 : a[3] }; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const bgOf = (e) => { for (let n = e; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c && c.a >= 0.99) return c; } return rgb(getComputedStyle(document.body).backgroundColor) || { r: 0, g: 0, b: 0 }; };
  const els = [...document.querySelectorAll(sel)];
  if (!els.length) push('T0', `nothing matches ${sel}`);
  for (const e of els) {
    const cs = getComputedStyle(e), fs2 = parseFloat(cs.fontSize), t = e.textContent.trim().slice(0, 30), body = bodySel && e.matches(bodySel);
    if (fs2 < 11) push('T1', `${fs2}px "${t}"`); else if (body && fs2 < 15) push('T1', `body text ${fs2}px "${t}"`);
    const a = lum(rgb(cs.color)), b = lum(bgOf(e)), ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); if (ratio < 4.5) push('T2', `contrast ${ratio.toFixed(2)} on "${t}"`);
    const r = e.getBoundingClientRect(); if (r.right > window.innerWidth + 0.5 || r.left < -0.5) push('T3', `off screen "${t}"`);
  }
  if (document.documentElement.scrollWidth > window.innerWidth + 1) push('T3', 'the page scrolls sideways');
  return B;
};
const BTNS = () => [...document.querySelectorAll('.cc-card .cc-acts button')].map(b => { const r = b.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, h: innerHeight, t: b.textContent.trim().slice(0, 20) }; });
const GREEN = () => [...document.querySelectorAll('.cc-card .cc-acts button')].map(b => { const cs = getComputedStyle(b), c = /rgba?\((\d+)[ ,]+(\d+)[ ,]+(\d+)/.exec(cs.borderTopColor) || /rgba?\((\d+)[ ,]+(\d+)[ ,]+(\d+)/.exec(cs.color) || [0, 0, 0, 0]; return { t: b.textContent.trim().slice(0, 20), pick: b.classList.contains('coach-pick'), green: +c[2] > +c[1] + 25 && +c[2] > +c[3] + 25, chosen: b.classList.contains('chosen') }; });
const env = await makeEnv(ROOT), size = SIZES.find(s => s.name === '390x844'), shots = [];
for (const look of LOOKS) {
  const p = await openPage(env, { size, seed: 20261216, settings: { look, coach: 'after', orbitReview: false, calibration: false }, storage: store });
  await selectTable(p, 'clubwpt', 8);
  await p.evaluate(() => document.getElementById('menuLeaks').click()); await sleep(700);
  const shot = async (name) => { await sleep(250); const file = path.join(OUT, `${look}-${name}.png`); await p.screenshot({ path: file }); shots.push(path.relative(ROOT, file)); };
  // the block on the leaks screen
  const blk = await p.evaluate(() => { const b = document.querySelector('#panelBody [data-diag]'), s = b && b.querySelector('[data-diag-start]'); return b ? { gap: s && s.dataset.diagStart, n: document.querySelectorAll('#panelBody [data-diag-start]').length, text: b.textContent.trim().replace(/\s+/g, ' ') } : null; });
  if (!blk || blk.gap !== 'price' || blk.n !== 1) { bad(`${look}/block`, `the leaks screen shows ${JSON.stringify(blk)}, want one block for price`); await p.close().catch(() => {}); continue; }
  for (const b of await p.evaluate(CHECK, ['#panelBody [data-diag] p, #panelBody [data-diag] button', null])) bad(`${look}/block`, `${b.rule} ${b.why}`);
  await p.evaluate(() => document.querySelector('#panelBody [data-diag]').scrollIntoView({ block: 'center' })); await shot('block');
  const items0 = await p.evaluate(() => JSON.stringify((JSON.parse(localStorage.getItem('pc-concepts-v1') || '{"items":{}}')).items || {}));
  await p.evaluate(() => document.querySelector('#panelBody [data-diag-start]').click()); await sleep(500);
  // an intro may stand before the first question: tap through it
  for (let i = 0; i < 2; i++) { const has = await p.evaluate(() => !!document.querySelector('.cc-card[data-type="hinge"]')); if (has) break; const go = await p.$('[data-diag-go]'); if (go) { await go.click(); await sleep(400); } }
  const ask = (want) => p.evaluate(async (w) => {
    const D = await import('/js/diag.js'), bank = D.bank(), qt = document.querySelector('.cc-card .quiz-spot').textContent.trim();
    const q = Object.values(bank.gaps).flat().find(x => x.q === qt); if (!q) return { err: 'question not in the bank: ' + qt };
    const btns = [...document.querySelectorAll('.cc-card .cc-acts button[data-i]')].filter(b => !b.classList.contains('cc-dunno'));
    const i = btns.findIndex(b => { const c = q.choices.find(x => x.label === b.textContent.trim()); return c && (w === 'ok' ? c.ok : c.m === w); });
    if (i < 0) return { err: 'no option for ' + w }; btns[i].click(); return { i, id: q.id };
  }, want);
  let seenQ = 0;
  for (let k = 0; k < 5; k++) {
    const has = await p.evaluate(() => !!document.querySelector('.cc-card[data-type="hinge"]'));
    if (!has) { bad(`${look}/question ${k + 1}`, 'no hinge card on screen'); break; }
    seenQ++;
    if (k === 0) {
      for (const b of await p.evaluate(CHECK, ['.cc-card .quiz-spot, .cc-card .cc-acts button, .cc-card .cc-meta', '.cc-card .quiz-spot'])) bad(`${look}/question`, `${b.rule} ${b.why}`);
      for (const r of await p.evaluate(BTNS)) if (r.top < 0 || r.bottom > r.h) bad(`${look}/question`, `T4 button "${r.t}" is off screen (${Math.round(r.top)}..${Math.round(r.bottom)} of ${r.h})`);
      await shot('question');
    }
    const a = await ask(k === 0 ? 'ok' : 'price-left-out'); if (a.err) { bad(`${look}/question ${k + 1}`, a.err); break; }
    await sleep(300);
    const g = await p.evaluate(GREEN), greens = g.filter(x => x.pick);
    if (greens.length !== 1 || !greens[0].green || g.filter(x => x.green && !x.pick).length) bad(`${look}/question ${k + 1}`, `T5 green buttons: ${JSON.stringify(g)}`);
    if (k === 0) {
      for (const b of await p.evaluate(CHECK, ['.cc-card .cb-explain, .cc-card .cc-sec p, .cc-card .cc-out p', '.cc-card .cb-explain, .cc-card .cc-sec p'])) bad(`${look}/answered`, `${b.rule} ${b.why}`);
      await p.evaluate(() => document.querySelector('.cc-card .cc-out').scrollIntoView({ block: 'start' })); await shot('answered');
    }
    await p.evaluate(() => document.querySelector('.drill-next').click()); await sleep(400);
  }
  if (seenQ !== 5) bad(`${look}/run`, `${seenQ} questions asked, want 5`);
  // the result
  const res = await p.evaluate(() => { const r = document.querySelector('[data-diag-result]'); return r ? { kind: r.dataset.diagResult, line: (r.querySelector('[data-diag-line]') || {}).textContent, says: (r.querySelector('[data-diag-says]') || {}).textContent, next: (r.querySelector('[data-diag-next]') || {}).textContent, link: (r.querySelector('[data-concept]') || {}).dataset && r.querySelector('[data-concept]').dataset.concept } : null; });
  if (!res) bad(`${look}/result`, 'no [data-diag-result] after the fifth question');
  else {
    const want = Dm.resultText('price', { kind: 'gap', m: 'price-left-out', right: 1 });
    if (res.kind !== 'gap' || res.line !== want.line || res.says !== want.says || res.next !== want.next) bad(`${look}/result`, `T7 the words on screen are not resultText's: ${JSON.stringify(res)}`);
    if (res.link !== 'potodds') bad(`${look}/result`, `the Concept link is ${res.link}, want potodds`);
    for (const b of await p.evaluate(CHECK, ['[data-diag-result] p, [data-diag-result] button', '[data-diag-result] p'])) bad(`${look}/result`, `${b.rule} ${b.why}`);
    await shot('result');
    const items1 = await p.evaluate(() => JSON.stringify((JSON.parse(localStorage.getItem('pc-concepts-v1') || '{"items":{}}')).items || {})), diag = await p.evaluate(() => (JSON.parse(localStorage.getItem('pc-concepts-v1') || '{}').diag || {}).price || null);
    if (items1 !== items0) bad(`${look}/store`, `T6 the memory items changed: ${items0} -> ${items1}`);
    if (!diag || diag.m !== 'price-left-out' || diag.kind !== 'gap') bad(`${look}/store`, `the result is not stored: ${JSON.stringify(diag)}`);
    await p.evaluate(() => document.querySelector('[data-diag-result] [data-concept]').click()); await sleep(600);
    const card = await p.evaluate(() => !!document.querySelector('.cc-page'));
    if (!card) bad(`${look}/link`, 'the Concept button did not open the card page');
    await p.evaluate(() => document.getElementById('panelBack').click()); await sleep(400);
    const back1 = await p.evaluate(() => !!document.querySelector('[data-diag-result]') && document.querySelector('[data-diag-result]').offsetParent !== null);
    if (!back1) bad(`${look}/link`, 'Back from the card did not return to the result');
    await p.evaluate(() => document.getElementById('panelBack').click()); await sleep(500);
    const back2 = await p.evaluate(() => { const e = document.querySelector('[data-club-top-leak]'); return !!e && e.offsetParent !== null; });
    if (!back2) bad(`${look}/back`, 'Back from the result did not return to the leaks screen');
  }
  await p.close().catch(() => {});
}
await env.close();
console.log(shots.join('\n')); console.log(breaks ? `${breaks} break(s)` : 'all shots pass the reading rules');
process.exit(breaks ? 1 : 0);
