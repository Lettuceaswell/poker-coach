// How complete are the coach's answers? Plays ClubWPT hands with a scripted, varied hero (calls, folds, bets, some bad calls), fast
// (~0.3 s a decision) and at normal speed (~2.5 s), and tabulates every decision of his: graded / late graded / price only / rough /
// not graded with the reason, by street. Also asserts what the end-of-hand line may say:
//   - "the cards" only when every decision of his in the hand was graded
//   - no red MISTAKE from a rough source, no "NaN" anywhere, no late answer still pending 2 min after the last hand
//   node tools/completeness-test.mjs [--root dir] [--hands 80] [--seed 1] [--report] (report = print only, never fail) [--shots dir]
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { startServer, launch, sleep, seedScript, settingsScript } from './score/v2/lib.js';
import { mulberry32 } from './score/v7/lib.js';
const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const root = path.resolve(arg('--root', path.join(here, '..'))), HANDS = +arg('--hands', 80), SEED = +arg('--seed', 1), REPORT = process.argv.includes('--report'), shots = arg('--shots', null);
if (shots) fs.mkdirSync(shots, { recursive: true });
const BROWSERS = 4, PER = 2, lanes = BROWSERS * PER, each = Math.ceil(HANDS / lanes);

async function play(browser, origin, lane) {
  const fast = lane % 2 === 0, think = fast ? 300 : 2500, rng = mulberry32(SEED * 1000 + lane);
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  await ctx.addInitScript(seedScript(SEED * 7919 + lane)); await ctx.addInitScript(settingsScript({ speed: 'fast', table: 'clubwpt', seats: 8, coach: 'after', autoFold: false, orbitReview: false, calibration: false, sound: false }));
  const p = await ctx.newPage(); p.setDefaultTimeout(4000); p.setDefaultNavigationTimeout(45000); /* page load on a busy machine is not what this measures */ const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(origin + '/'); await p.waitForSelector('#modeCash'); await p.click('#modeCash');
  const acts = [], ends = []; let hands = 0, last = 0, seenEnd = 0; const t0 = Date.now(), CAP = 200000;
  while (hands < each && Date.now() - t0 < CAP) {
    const s = await p.evaluate(() => { const g = window.__poker.game(), as = [...document.querySelectorAll('#actions button[data-a]')].filter(b => b.getBoundingClientRect().width > 1).map(b => b.dataset.a); if (document.getElementById('panel').classList.contains('on')) document.getElementById('panelClose').click();
      const c = window.__poker.coach(); return { as, no: g ? g.handNo : 0, street: g && g.street, over: g && g.handOver, facing: g && !g.handOver && as.includes('call'), k: g ? g.history.length : 0, loading: !!(c && c.loading) }; });
    if (s.no > last) { if (last) hands++; last = s.no; if (hands >= each) break; }
    if (s.as.includes('next')) {
      if (seenEnd !== s.no) { seenEnd = s.no; const read = () => p.evaluate(() => { const r = document.querySelector('#status [data-recap]'); return { t: r ? r.textContent : '', long: r ? r.title : '', all: document.getElementById('status').innerText, over: (() => { const e = document.getElementById('status'); return e.scrollWidth > e.clientWidth + 1; })(), net: +((document.querySelector('.net-line') || { dataset: {} }).dataset.net || 0) }; });
        const at = await read(); if (shots && at.t) await p.screenshot({ path: path.join(shots, `${lane}-${s.no}-a.png`) }); await sleep(fast ? 700 : 2500); const end = await read(); if (shots && end.t && end.t !== at.t) await p.screenshot({ path: path.join(shots, `${lane}-${s.no}-b.png`) }); ends.push({ no: s.no, at, end }); }
      await p.click('#actions button[data-a="next"]').catch(() => {}); await sleep(80); continue;
    }
    if (!s.as.some(a => /^(fold|check|call)$/.test(a))) { await sleep(40); continue; }
    await sleep(think * (0.7 + 0.6 * rng()));
    const r = rng(), pre = s.street === 'preflop'; let a, to = null;
    if (s.facing) a = pre ? (r < 0.25 ? 'fold' : r < 0.88 ? 'call' : 'raise') : r < 0.25 ? 'fold' : r < 0.86 ? 'call' : 'raise'; else a = r < (pre ? 0.8 : 0.6) ? 'check' : 'raise';
    const ok = await p.evaluate(({ a, k, r }) => { const P = window.__poker, g = P.game(); if (g.handOver || g.history.length !== k) return null; const L = g.legal(); let to; if (a === 'raise') { if (!(L.maxTo > 0) || L.canRaise === false) a = L.toCall > 0 ? 'call' : 'check'; else to = Math.min(L.maxTo, Math.max(L.minTo || 0, Math.round(L.currentBet + (0.35 + 0.6 * ((r * 97) % 1)) * (g.totalPot + L.toCall)))); } const c = P.coach(); P.act(a, to); return { a, state: !c ? 'no coach' : c.loading ? 'loading' : c.off ? 'off: ' + c.why : c.brState || 'chart' }; }, { a, k: s.k, r }).catch(() => null);
    if (ok) acts.push({ no: s.no, street: s.street, ...ok });
    await sleep(60);
    const chip = await p.evaluate(() => { const g = document.querySelector('#status .grade'); return { chip: g ? g.className + '|' + g.textContent : '', txt: document.getElementById('status').innerText, body: /NaN/.test(document.body.innerText) }; }); if (ok) Object.assign(acts.at(-1), chip);
  }
  for (let i = 0; i < 480; i++) { if (!(await p.evaluate(() => window.__poker.br.lateBusy()))) break; await sleep(250); } await sleep(200);
  const recs = await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('pc-club-v1') || '{}'); return [...(s.hands || []), ...(s.live ? [s.live] : [])]; });
  const reviewed = await p.evaluate(async () => { const AH = await import('/js/all-hands.js'); let nan = 0; for (const h of AH.hands({ mode: 'clubwpt' })) for (const d of h.decisions || []) if (/NaN/.test(AH.likelyHTML(d) + AH.likelyText(d))) nan++; return { nan }; }).catch(() => ({ nan: 0 }));
  await ctx.close(); return { fast, acts, ends, recs, errs, reviewed };
}
// what the record says about one decision
function verdict(d) {
  if (!d) return 'no record';
  if (d.street === 'preflop') { if (d.unreached) return 'not graded: hand never gets here'; const g = d.pool || d; return g.gcls === 'n' ? 'rough guess' : d.estimate || (d.quality && d.quality !== 'exact') ? (g.gcls === 'r' && !d.plain ? 'ROUGH, RED' : 'rough guess') : 'graded'; }
  if (d.answerKind === 'table') return d.lateGraded ? 'late graded' : 'graded';
  if (d.side) return "price or bound only";
  if (d.lateDropped) return 'not graded: dropped, next decision came first';
  if (d.early && !d.lateWithheld && !d.lateFailed) return 'not graded: early, answer never landed';
  if (d.lateFailed) return 'not graded: solver failed';
  const w = d.gate || d.withheld || d.lateWithheld || d.insane; if (w) return 'not graded: ' + (/BB (is )?(below|above)|not 0|band|not a number/.test(w) ? 'numbers failed a check' : w.replace(/ the (flop|turn|river) /, ' '));
  return 'not graded: other (' + (d.answerKind || '') + ')';
}
const srv = await startServer(root), brs = await Promise.all(Array.from({ length: BROWSERS }, launch)), T0 = Date.now();
const R = await Promise.all(Array.from({ length: lanes }, (_, i) => play(brs[i % BROWSERS], srv.origin, i)));
await Promise.all(brs.map(b => b.close())); srv.close();
let fails = 0; const bad = (c, m) => { if (c) { fails++; console.log('FAIL', m); } };
const isGraded = (v) => v === 'graded' || v === 'late graded';
for (const fast of [true, false]) {
  const tab = {}, tot = {}; let nA = 0, nH = 0;
  for (const r of R.filter(x => x.fast === fast)) { nH += r.recs.length; const by = {}; for (const h of r.recs) by[h.no] = h.decisions.filter(d => !d.auto); const idx = {};
    for (const a of r.acts) { const i = idx[a.no] = (idx[a.no] ?? -1) + 1, ds = by[a.no] || []; let d = ds.shift(); if (d && d.street !== a.street) { ds.unshift(d); d = null; } const v = !d && a.state !== 'ready' ? `no record: ${a.state}` : verdict(d); a.v = v; nA++; const st = a.street; (tab[v] = tab[v] || {})[st] = (tab[v][st] || 0) + 1; tot[st] = (tot[st] || 0) + 1; } }
  const sts = ['preflop', 'flop', 'turn', 'river'];
  console.log(`\n${fast ? 'FAST (~0.3 s)' : 'NORMAL (~2.5 s)'}: ${nH} hands, ${nA} decisions`); console.log('  ' + ''.padEnd(72) + sts.map(s => s.padStart(8)).join(''));
  for (const k of Object.keys(tab).sort()) console.log('  ' + k.slice(0, 70).padEnd(72) + sts.map(s => String(tab[k][s] || '').padStart(8)).join('')); console.log('  ' + 'all'.padEnd(72) + sts.map(s => String(tot[s] || 0).padStart(8)).join(''));
  const post = (f) => sts.slice(1).reduce((a, s) => a + Object.entries(tab).filter(([k]) => f(k)).reduce((x, [, v]) => x + (v[s] || 0), 0), 0); const N = post(() => true), ng = post(k => !isGraded(k) && k !== "price or bound only");
  console.log(`  postflop with no answer of any kind: ${ng} of ${N} (${Math.round(100 * ng / Math.max(1, N))}%); price only ${post(k => k === "price or bound only")}`);
}
const lines = {}; let cards = 0, wrongCards = 0, roughRed = 0, nan = 0, wide = 0;
for (const r of R) { const vs = {}; for (const a of r.acts) (vs[a.no] = vs[a.no] || []).push(a);
  for (const e of r.ends) for (const x of [e.at, e.end]) { const k = x.t.replace(/−?[\d.]+/g, 'N'); if (x.t) lines[k] = (lines[k] || 0) + 1; if (/the cards/.test(x.t + x.long)) { cards++; if (x === e.end && (vs[e.no] || []).some(a => !isGraded(a.v))) wrongCards++; } if (x.over) wide++; if (/NaN/.test(x.all)) nan++; }
  for (const a of r.acts) { if (a.body) nan++; if (/grade r\|/.test(a.chip) && /rough/i.test(a.txt)) roughRed++; } nan += r.reviewed.nan; bad(r.errs.length && !REPORT, 'page errors ' + r.errs.slice(0, 2).join(' | ')); }
console.log('\nend-of-hand lines:'); for (const [k, n] of Object.entries(lines).sort((a, b) => b[1] - a[1])) console.log('  ' + String(n).padStart(4), k);
console.log(`\n"the cards" shown ${cards} times, ${wrongCards} hands with an ungraded decision; red MISTAKE from a rough source ${roughRed}; NaN ${nan}; status line too wide ${wide}; ${Math.round((Date.now() - T0) / 1000)} s`);
if (!REPORT) { bad(wrongCards, `"the cards" on ${wrongCards} hands with an ungraded decision`); bad(roughRed, `${roughRed} red MISTAKE chips from a rough source`); bad(nan, `${nan} NaN on screen`); bad(wide, `${wide} status lines wider than the phone`);
  bad(R.some(r => r.acts.some(a => /never landed/.test(a.v))), 'a late answer never reached the record'); }
if (process.argv.includes('--json')) fs.writeFileSync(arg('--json'), JSON.stringify(R));
console.log(fails ? `completeness-test: ${fails} FAIL` : 'completeness-test OK'); process.exit(fails ? 1 : 0);
