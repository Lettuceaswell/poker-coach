// Gauge v11-leaks S4: the "How you play overall" block on the real ClubWPT leaks screen at 390x844, three stores:
// all flags firing, no flags, too few hands. Shots into tools/score/v11-leaks/shots/shape/ and the reading rules judged in the page.
// tools/text-shots.js itself drives the Why sheet's spot card (CHECK_CARD needs .sc[data-why-head]) and cannot be pointed at
// another block, so the same rules are applied here to this block:
//   T1 text >= 11 px everywhere, labels / values / flag sentences >= 15 px (text-rules C6)      T2 contrast >= 4.5 (C9)
//   T3 no row value over 3 lines, nothing wider than the screen (C4)                             T4 no figure printed twice in the flags (C8 / R10)
//   T5 every number row: a unit and a meaning of 5 to 10 words; under its floor no row, one card; the two results add up                       T6 at most 3 flags, sentences <= 15 words about "you", each with a next-time line <= 12 words
//   T7 no jargon (v8 clarity list + AF, WTSD, W$SD, VPIP, red line, aggression factor)            T8 no grade colour: values and flags wear the body
//   T9 a range appears only as "most winning players: X to Y" (or "X or more")                       colour, secondary text the dim colour, no fills
//   node tools/score/v11-leaks/shape-shots.js [--looks classic,paper]      exit 1 on any break
import path from 'path'; import fs from 'fs'; import { fileURLToPath } from 'url';
import { makeEnv, openPage, selectTable, sleep, JARGON, walkHands } from '../v8/ui-lib.js';
import { SIZES } from '../v7/lib.js';
import { shape, sawFlop } from '../../../js/shape.js';
import { baseHands, sizingPlayer, plainPlayer, hand, bet, call, times } from './shape-fixtures.js';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '../../..'), OUT = path.join(here, 'shots/shape');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const LOOKS = arg('--looks', 'classic,paper').split(',');
fs.mkdirSync(OUT, { recursive: true });

// all five flags: many showdowns lost, mostly calls, small wins and big losses, size follows the hand, small value bets vs callers
function allFlags() {
  const out = [];
  for (let i = 0; i < 150; i++) {
    const sd = i < 66, win = sd ? i < 24 : i < 136;
    out.push(hand(sd ? (win ? 4 : -14) : (win ? 3 : -5), sd ? 30 : 8, { showdown: sd, folded: !sd && !win, foldStreet: !sd && !win ? 'turn' : null, decisions: [call('flop')] }));
  }
  for (const h of sizingPlayer('planted', 100, 4100)) { if (h.folded) { h.folded = false; h.showdown = true; delete h.foldStreet; } out.push(h); }
  for (let i = 0; i < 24; i++) out.push(hand(5, 20, { cards: 'Kh Ac', decisions: [bet('flop', i < 16 ? 33 : 75, { size: i < 16 ? 4 : 9, cp: 1, strength: 'strong', br: { pick: 'bet:9', chosen: i < 16 ? 'bet:4' : 'bet:9', lossBB: i < 16 ? 1.4 : 0, live: [3], posterior: { 3: { fish: 0.5, bigfish: 0.2, reg: 0.3 } } } })] }));
  return out;
}
const CASES = [
  { name: 'all-flags', hands: allFlags(), flags: ['value-small', 'small-pots', 'calls-down-light'] }, // five fire; the top three show
  { name: 'folds-easily', hands: plainPlayer(4, { toSd: 0.12 }), flags: ['folds-easily'] },
  { name: 'size-tells', hands: [...plainPlayer(1), ...sizingPlayer('planted', 100, 4100).map(h => { if (h.folded) { h.folded = false; h.showdown = true; delete h.foldStreet; } return h; })], flags: ['size-tells'] },
  { name: 'low-aggression', hands: plainPlayer(2, { agg: 0.6 }), flags: ['low-aggression'] },
  { name: 'no-flags', hands: [...plainPlayer(1), ...sizingPlayer('random', 90, 4100)], flags: [] },
  { name: 'too-few', hands: baseHands().filter(h => h.mode), flags: [], few: true },
  { name: 'coach-on', hands: [...Array.from({ length: 40 }, () => hand(3, 8, { showdown: true, decisions: [bet('flop', 50, { assisted: true })] })), ...baseHands().filter(h => h.mode)], flags: [], few: true, helped: true }, // the coach was on for most hands
  { name: 'part', hands: times(() => baseHands().filter(h => h.mode), 3), flags: [], rows: ['avgWon'] }, // one number has met its floor
];
let breaks = 0; const bad = (c, m) => { console.log(`  BREAK ${c}: ${m}`); breaks++; };
for (const C of CASES) { const got = shape(C.hands).flags.map(f => f.id); if (got.join() !== C.flags.join()) bad(C.name, `fixture flags ${got} != ${C.flags}`); }

const CHECK = ({ jargon }) => {
  const B = [], push = (rule, why) => B.push({ rule, why });
  const blk = document.querySelector('#panelBody [data-shape]'); if (!blk) return { breaks: [{ rule: 'T0', why: 'no block on the leaks screen' }], facts: {} };
  const rgb = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c); if (!m) return null; const a = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: a[0], g: a[1], b: a[2], a: a[3] == null ? 1 : a[3] }; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const bgOf = (e) => { for (let n = e; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c && c.a >= 0.99) return c; } return rgb(getComputedStyle(document.body).backgroundColor) || { r: 0, g: 0, b: 0 }; };
  const words = (s) => s.trim().split(/\s+/).filter(Boolean).length;
  const colours = new Set(), tw = document.createTreeWalker(blk, NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) {
    const t = n.textContent.trim(), e = n.parentElement; if (!t) continue;
    const cs = getComputedStyle(e), fs = parseFloat(cs.fontSize);
    if (fs < 11) push('T1', `${fs}px "${t.slice(0, 30)}"`);
    if (e.closest('.shp-k > span, .shp-v > b, .shp-flag > b, .shp-flag > span, .shp-soon') && fs < 15) push('T1', `body text ${fs}px "${t.slice(0, 30)}"`);
    const f = rgb(cs.color), bg = bgOf(e), a = lum(f), b = lum(bg), ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    if (ratio < 4.5) push('T2', `contrast ${ratio.toFixed(2)} on "${t.slice(0, 30)}"`);
    if (!e.closest('.sec-h')) colours.add(cs.color); // the section heading wears the look's own heading colour, as every .sec-h does
    const r = e.getBoundingClientRect(); if (r.right > window.innerWidth + 0.5 || r.left < 0) push('T3', `off screen "${t.slice(0, 30)}"`);
  }
  for (const v of blk.querySelectorAll('.shp-v b, .shp-k span')) { const lh = parseFloat(getComputedStyle(v).lineHeight) || 21, lines = Math.round(v.getBoundingClientRect().height / lh); if (lines > 3) push('T3', `"${v.textContent.slice(0, 30)}" is ${lines} lines`); }
  const flags = [...blk.querySelectorAll('[data-shape-flag]')];
  const figs = (flags.map(f => f.innerText).join(' ').match(/\d+(?:\.\d+)?(?: BB|%)/g) || []); const dup = figs.find((x, i) => figs.indexOf(x) !== i); if (dup) push('T4', `"${dup}" printed twice in the flags`);
  const rows = [...blk.querySelectorAll('[data-shape-num]')];
  const soon = blk.querySelector('[data-shape-soon]');
  if (rows.length > 10) push('T5', `${rows.length} number rows`);
  if (rows.length < 9 && !soon) push('T5', 'numbers are missing and no card says when they show');
  if (/too few/i.test(blk.innerText)) push('T5', 'a "too few hands" row is listed');
  if (soon) { if (!/after \d+ [a-z, ]+(?: at the ClubWPT table)?\. You have \d+ so far\.$/.test(soon.textContent)) push('T5', `the "soon" card reads "${soon.textContent}"`); for (const x of soon.textContent.split(/(?<=\.)\s+/)) if (words(x) > 15) push('T5', `soon card sentence of ${words(x)} words`); }
  const val = {};
  for (const r of rows) {
    const mean = r.querySelector('.shp-k small').textContent, v = r.querySelector('.shp-v b').textContent, k = r.dataset.shapeNum;
    const w = words(mean); if (w < 5 || w > 10) push('T5', `${k}: meaning is ${w} words`);
    if (!/(%|BB|per call)/.test(v)) push('T5', `${k}: "${v}" has no unit`);
    if (/bb100/i.test(k)) { val[k] = parseFloat(v.replace('−', '-')); if ((r.querySelector('.shp-v small') || {}).textContent !== 'per 100 of all your hands') push('T5', `${k}: does not say "per 100 of all your hands"`); }
    const rg = r.querySelector('[data-shape-range]'); if (rg && !/^most winning players: [\d.]+(?:%)? (?:to [\d.]+%?|or more)$/.test(rg.textContent)) push('T9', `${k}: range reads "${rg.textContent}"`);
  }
  if ('sdBB100' in val && Math.abs(val.sdBB100 + val.nsdBB100 - val.bb100) > 0.051) push('T5', `the two results (${val.sdBB100}, ${val.nsdBB100}) do not add up to Together (${val.bb100})`);
  if (flags.length > 3) push('T6', `${flags.length} flags shown (at most 3)`);
  for (const f of flags) {
    for (const s of f.innerText.split(/(?<=[.?!])\s+/).filter(x => x.trim())) { if (words(s) > 15) push('T6', `${words(s)} words: "${s.slice(0, 50)}"`); }
    const nx = f.querySelector('[data-shape-next]'), nt = nx ? nx.textContent : '';
    if (!/^Next time: /.test(nt) || words(nt.replace(/^Next time: /, '')) > 12) push('T6', `next-time line missing or over 12 words: "${nt}"`);
    if (!/\b[Yy]ou(r)?\b/.test(f.querySelector('b').textContent)) push('T6', `flag is not about what he does: "${f.querySelector('b').textContent}"`);
  }
  for (const e of blk.querySelectorAll('.shp-flag > span *, .shp-k > span *')) if (getComputedStyle(e).display === 'block') push('T3', `a word broken onto its own line: "${e.textContent}"`);
  const J = new RegExp(jargon, 'i'), J2 = /\b(AF|WTSD|W\$SD|WWSF|VPIP|PFR|red line|blue line|aggression factor|showdown value)\b/i, txt = blk.innerText;
  for (const re of [J, J2]) { const m = re.exec(txt); if (m) push('T7', `jargon "${m[0]}"`); }
  if (/\bshowdown\b/i.test(txt) && !/played to the end/i.test(txt)) push('T7', '"showdown" without its meaning');
  const body = getComputedStyle(blk).color, dim = getComputedStyle(blk.querySelector('.shp-k > small') || blk.querySelector('.shp-note')).color, note = getComputedStyle(blk.querySelector('.shp-note')).color;
  for (const c of colours) if (c !== body && c !== dim && c !== note) push('T8', `a text colour that is not body or dim: ${c}`);
  for (const e of blk.querySelectorAll('.shp-v > b, .shp-flag > b')) if (getComputedStyle(e).color !== body) push('T8', `a value or flag is coloured: "${e.textContent.slice(0, 30)}"`);
  for (const e of blk.querySelectorAll('.shp-r, .shp-v > small')) if (getComputedStyle(e).color !== dim) push('T8', `secondary text is coloured: "${e.textContent.slice(0, 30)}"`);
  for (const e of blk.querySelectorAll('*')) { const c = rgb(getComputedStyle(e).backgroundColor); if (c && c.a > 0) push('T8', `filled background on .${e.className}`); }
  if (/\b(good|bad|healthy|too high|too low|target|should be)\b/i.test(rows.map(r => r.innerText).join(' '))) push('T9', 'a number row grades the number');
  return { breaks: B, facts: { flags: flags.map(f => f.dataset.shapeFlag), flagText: flags.map(f => f.innerText), soon: soon ? soon.textContent : null, keys: rows.map(r => r.dataset.shapeNum), rows: rows.map(r => r.innerText.replace(/\s+/g, ' ')), height: Math.round(blk.getBoundingClientRect().height), text: txt } };
};

const env = await makeEnv(root), size = SIZES.find(s => s.name === '390x844');
const report = [];
for (const look of LOOKS) for (const C of CASES) {
  const store = { v: 1, hands: C.hands, leaks: {}, live: null };
  const p = await openPage(env, { size, seed: 20261215, settings: { look, coach: 'after', orbitReview: false, calibration: false }, storage: { 'pc-club-v1': JSON.stringify(store) } });
  await selectTable(p, 'clubwpt', 8);
  await p.evaluate(() => document.getElementById('menuLeaks').click()); await sleep(500);
  const title = await p.evaluate(() => (document.getElementById('panelTitle') || {}).textContent || '');
  const chk = await p.evaluate(CHECK, { jargon: JARGON.source });
  if (!/losing|fix first/.test(title)) bad(`${look}/${C.name}`, `leaks screen did not open (title "${title}")`);
  for (const b of chk.breaks) bad(`${look}/${C.name}`, `${b.rule} ${b.why}`);
  if ((chk.facts.flags || []).join() !== C.flags.join()) bad(`${look}/${C.name}`, `flags on screen ${chk.facts.flags} != ${C.flags}`);
  if (C.few && ((chk.facts.rows || []).length || !chk.facts.soon)) bad(`${look}/${C.name}`, 'too few hands: want no rows and one card');
  if (C.helped && !/\d+ of your last \d+ hands didn't count: the coach's pick was on screen\./.test(chk.facts.text || '')) bad(`${look}/${C.name}`, 'the card does not say the coach was on');
  if (C.rows && (chk.facts.keys || []).join() !== C.rows.join()) bad(`${look}/${C.name}`, `rows shown ${chk.facts.keys} != ${C.rows}`);
  // shots: the block from its top, then each further screen of it
  const H = chk.facts.height || 0, n = Math.max(1, Math.ceil(H / 700));
  for (let i = 0; i < n; i++) {
    await p.evaluate((dy) => { const b = document.querySelector('#panelBody [data-shape]'); if (!b) return; b.scrollIntoView({ block: 'start' }); const s = document.getElementById('panelBody'); s.scrollTop += dy - 8; }, i * 700);
    await sleep(150); await p.screenshot({ path: path.join(OUT, `${look}-${C.name}${n > 1 ? '-' + (i + 1) : ''}.png`) });
  }
  if (p.errs.length) bad(`${look}/${C.name}`, `page errors ${p.errs.slice(0, 2).join(' | ')}`);
  report.push({ look, name: C.name, flags: chk.facts.flags, flagText: chk.facts.flagText, soon: chk.facts.soon, rows: chk.facts.rows, text: chk.facts.text });
  console.log(`${look} ${C.name}: ${chk.breaks.length ? 'BREAKS' : 'ok'} · flags ${(chk.facts.flags || []).length} · block ${H}px`);
  await p.__ctx?.close?.().catch(() => {});
}
// LIVE: real hands through the real table and recorder (he folds some before the flop, some after, calls the rest). Every saved
// hand must have a known ending (nothing unknown going forward), a folded hand carries foldStreet, and the old-hand derivation
// (the same hand without foldStreet) never contradicts it: it says the same or "unknown".
if (!process.argv.includes('--no-live')) {
  const p = await openPage(env, { size, seed: 20261215, settings: { look: 'classic', coach: 'after', orbitReview: false, calibration: false } });
  await selectTable(p, 'clubwpt', 8);
  let k = 0;
  const w = await walkHands(p, { maxHands: 45, maxMs: 6 * 60000, wait: 1500, policy: (d) => { k++; return d.state === 'preflop' ? (k % 3 === 0 ? 'fold' : 'call') : (k % 4 === 0 ? 'fold' : 'call'); } });
  const hs = await p.evaluate(() => JSON.parse(localStorage.getItem('pc-club-v1') || '{"hands":[]}').hands);
  const S = shape(hs); let fs0 = 0, agree = 0, unk = 0, wrong = 0;
  for (const h of hs) {
    if (h.folded && !h.foldStreet) bad('live', `hand ${h.no} folded without foldStreet`);
    if (h.folded) fs0++;
    const now = sawFlop(h), old = sawFlop({ ...h, foldStreet: undefined });
    if (old === null) unk++; else if (old === now) agree++; else { wrong++; bad('live', `hand ${h.no}: derived ${old}, stored ${now}`); }
  }
  if (hs.length < 30) bad('live', `only ${hs.length} hands saved`);
  if (S.counts.unknown) bad('live', `${S.counts.unknown} new hands with an unknown ending`);
  if (!S.counts.flops) bad('live', 'no flop seen in the live walk');
  console.log(`live: ${hs.length} hands saved (${w.hands} walked), ${fs0} folded all with foldStreet, flops seen ${S.counts.flops}, played ${S.counts.played}, unknown ${S.counts.unknown}; old-hand derivation: ${agree} agree, ${unk} unknown, ${wrong} wrong; page errors ${p.errs.length}`);
  if (p.errs.length) bad('live', p.errs.slice(0, 2).join(' | '));
  await p.__ctx?.close?.().catch(() => {});
}
fs.writeFileSync(path.join(OUT, 'blocks.json'), JSON.stringify(report, null, 1));
console.log(`shape-shots: ${report.length} screens, ${breaks} breaks`);
await env.close();
process.exit(breaks ? 1 : 0);
