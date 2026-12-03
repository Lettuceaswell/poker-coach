// Run 7 (VAL-ANS-002/003/006): two labelled answers at the ClubWPT table, green rule, Why direction, fallback labels, 6-max unchanged.
// Usage: node tools/run7-answers-test.js [--hands 14] [--shots /tmp/r7ans]
//  Plays ClubWPT 8 seats (seeded rng), folds hand after hand, and at every preflop hero decision checks the status line and the Why panel.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { startServer, launch, sleep, seedScript } from './score/v2/lib.js';
import { whyDiff, diffDir, buckets } from '../js/answers.js';
const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const HANDS = +arg('--hands', 14), SHOTS = arg('--shots', '/tmp/r7ans');
fs.mkdirSync(SHOTS, { recursive: true });
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
const JARGON = /\b(GTO|EV|MDF|SPR|NashConv|regret|equilibrium|solver|node|combo|polarized|range advantage|frequencies|exploit|indifferent)\b/i;
const seedSettings = (s) => `try{localStorage.setItem('poker-coach-v1',JSON.stringify({settings:${JSON.stringify(s)}}))}catch(e){}`;

// in-page probe: rows, colours, text of the answer blocks inside a root selector
const probe = (root) => {
  const R = document.querySelector(root); if (!R) return { missing: true };
  const hsl = (c) => { const m = c.match(/[\d.]+/g).map(Number); const [r, g, b] = [m[0] / 255, m[1] / 255, m[2] / 255]; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0; if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return { h, s, l }; };
  const green = (el) => { const q = hsl(getComputedStyle(el).color); return q.h >= 90 && q.h <= 160 && q.s > 0.35; };
  const T = R.querySelector('[data-answer="table"]'), B = R.querySelector('[data-answer="balanced"]');
  const rows = (blk) => blk ? [...blk.querySelectorAll('.mixrow')].map(r => ({ label: r.querySelector('span').textContent.trim(), pct: parseInt(r.querySelector('em').textContent, 10) })) : [];
  const tPick = T ? [...T.querySelectorAll('.mixrow.pick span, b.picked')] : [];
  const bPick = B ? [...B.querySelectorAll('[data-pick]')] : [];
  const bGreen = B ? [...B.querySelectorAll('*')].filter(green).length : 0;
  const why = R.querySelector('[data-why-diff]');
  return { tText: T && T.textContent, bText: B && B.textContent, tRows: rows(T), bRows: rows(B), tPickGreen: tPick.length > 0 && tPick.every(green), tPickN: tPick.length,
    bPickWhite: bPick.length > 0 && bPick.every(e => { const q = hsl(getComputedStyle(e).color); return q.l >= 0.8 && q.s < 0.2; }), bGreen,
    tVisible: !!(T && T.getClientRects().length), bVisible: !!(B && B.getClientRects().length), why: why && { text: why.textContent.trim(), dir: why.dataset.dir } };
};
const bucketOf = (label) => (/^fold/i.test(label) ? 'fold' : /^(call|check)/i.test(label) ? 'call' : 'raise');
const sums = (rows) => { const o = { raise: 0, call: 0, fold: 0 }; for (const r of rows) o[bucketOf(r.label)] += r.pct; return o; };
function dirFromRows(t, b) { // the gauge's rule: biggest absolute gap >= 10 points
  const a = sums(t), c = sums(b); let best = null;
  for (const k of ['raise', 'call', 'fold']) { const d = a[k] - c[k]; if (Math.abs(d) >= 10 && (!best || Math.abs(d) > Math.abs(best.d))) best = { k, d }; }
  return best ? (best.d > 0 ? 'more-' : 'less-') + best.k : 'same';
}

// unit: the sentence rule
{
  const T = [{ t: 'r', label: 'Raise 2.5', freq: 0.9 }, { t: 'f', label: 'Fold', freq: 0.1 }], Bm = [{ t: 'r', label: 'Raise 2.5', freq: 0.5 }, { t: 'f', label: 'Fold', freq: 0.5 }];
  ok(whyDiff(T, Bm).dir === 'more-raise' && whyDiff(Bm, T).dir === 'less-raise' && whyDiff(T, T).dir === 'same', 'whyDiff direction follows the sign of (table - Balanced)');
  ok(whyDiff(T, T).text === 'Both answers agree here.', 'agreeing answers say so');
  for (const d of ['more-raise', 'less-raise', 'more-call', 'less-call', 'more-fold', 'less-fold']) {
    const [a, b] = d.split('-'); const k = { raise: ['r', 'Raise 3'], call: ['c', 'Call'], fold: ['f', 'Fold'] }[b];
    const hi = [{ t: k[0], label: k[1], freq: 0.8 }, { t: 'x', label: 'x', freq: 0.2 }], lo = [{ t: k[0], label: k[1], freq: 0.3 }, { t: 'x', label: 'x', freq: 0.7 }];
    const w = a === 'more' ? whyDiff(hi, lo) : whyDiff(lo, hi);
    ok(w.dir === d && !JARGON.test(w.text), `sentence for ${d} has no jargon: "${w.text}"`);
  }
}

const srv = await startServer(path.join(here, '..'));
const browser = await launch();
async function run(vp, name, settings, hands, desk) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: !desk, hasTouch: !desk, serviceWorkers: 'block' });
  await ctx.addInitScript(seedScript(20261203)); await ctx.addInitScript(seedSettings(settings));
  const p = await ctx.newPage(); p.setDefaultTimeout(15000);
  await p.goto(srv.origin + '/'); await p.waitForSelector('#modeCash'); await p.click('#modeCash');
  const out = [];
  let waited = false;
  for (let h = 0; h < hands; h++) {
    await p.waitForFunction(() => document.querySelector('#actions button[data-a="fold"],#actions button[data-a="check"],#actions button[data-a="call"]'), null, { timeout: 60000 });
    if (!waited && settings.table === 'clubwpt') { await p.waitForFunction(() => { const c = window.__poker.coach(); return c && !c.loading && !!document.querySelector('#status [data-answer]'); }, null, { timeout: 120000 }).catch(() => {}); waited = true; }
    const pre = await p.evaluate(() => { const c = window.__poker.coach(); return c ? { street: window.__poker.street ? window.__poker.street() : null, hand: c.hand, pos: c.pos, off: !!c.off, loading: !!c.loading, estimate: !!c.estimateSpot, hasTbl: !!c.tbl } : null; });
    const st = await p.evaluate(probe, '#status');
    let panel = null;
    if (!settings.table || settings.table !== 'clubwpt') panel = null;
    else if (pre && !pre.off && !pre.loading) {
      await p.evaluate(() => document.querySelector('#status .why-btn') && document.querySelector('#status .why-btn').click()); await sleep(250);
      panel = await p.evaluate(probe, '#panelBody');
      if (h === 0) await p.screenshot({ path: path.join(SHOTS, `${name}-panel.png`) });
      await p.click('#panelClose'); await sleep(150);
    }
    if (h === 0) await p.screenshot({ path: path.join(SHOTS, `${name}-status.png`) });
    out.push({ pre, st, panel });
    const prev = await p.evaluate(() => document.getElementById('heroCards').textContent);
    await p.evaluate(() => { const f = document.querySelector('#actions button[data-a="fold"]'); if (f) f.click(); else window.__poker.act('fold'); });
    for (let k = 0; k < 40; k++) {
      await sleep(250);
      const st2 = await p.evaluate((pv) => ({ next: !!document.querySelector('#actions button[data-a="next"]'), changed: document.getElementById('heroCards').textContent !== pv }), prev);
      if (st2.next) { await p.evaluate(() => document.querySelector('#actions button[data-a="next"]').click()); }
      if (st2.changed) break;
    }
    await sleep(300);
  }
  const rec = await p.evaluate(() => { try { return JSON.parse(localStorage.getItem('poker-coach-history-v1') || '{}'); } catch (e) { return {}; } });
  const club = await p.evaluate(() => localStorage.getItem('pc-club-v1'));
  await ctx.close();
  return { out, rec, club };
}

const club = { table: 'clubwpt', seats: 8, coach: 'always', speed: 'fast', orbitReview: false };
const A = await run({ width: 430, height: 932 }, 'club430', club, HANDS);
let both = 0, tableSpots = 0, agree = 0, dirOk = 0, fallbackSpots = 0, panels = 0;
for (const [i, { pre, st, panel }] of A.out.entries()) {
  if (!pre || pre.loading || pre.off) { console.log(`spot ${i}: coach ${pre ? (pre.off ? 'off-tree' : 'loading') : 'none'}`); continue; }
  const bothBlocks = st.tVisible && st.bVisible && /vs this table/i.test(st.tText) && /Balanced/.test(st.bText);
  if (bothBlocks) both++; else console.log('FAIL spot', i, 'status blocks', JSON.stringify({ t: st.tText, b: st.bText }));
  ok(bothBlocks && !st.missing, `spot ${i} ${pre.pos} ${pre.hand}: status line shows both labelled answers`);
  if (pre.hasTbl) {
    tableSpots++;
    ok(st.tPickGreen, `spot ${i}: table pick green (computed colour)`);
    ok(st.bGreen === 0, `spot ${i}: no green inside Balanced`);
    ok(st.bPickWhite, `spot ${i}: Balanced pick near-white`);
  } else { fallbackSpots++; ok(/no table answer here yet/i.test(st.bText), `spot ${i}: fallback label: "${(st.bText || '').trim().slice(0, 60)}"`); }
  if (panel && !panel.missing && panel.why) {
    panels++;
    ok(panel.tVisible && panel.bVisible, `spot ${i}: panel shows both answer blocks`);
    ok(!JARGON.test(panel.why.text), `spot ${i}: Why sentence has no jargon: "${panel.why.text}"`);
    if (pre.hasTbl) {
      const want = dirFromRows(panel.tRows, panel.bRows);
      const same = panel.why.dir === want; if (same) dirOk++;
      if (want === 'same') { agree++; ok(/agree/i.test(panel.why.text), `spot ${i}: agreeing spot says so`); }
      ok(same, `spot ${i}: Why direction ${panel.why.dir} matches the mixes (${want}); table ${JSON.stringify(panel.tRows.map(r => r.label + ' ' + r.pct))} Balanced ${JSON.stringify(panel.bRows.map(r => r.label + ' ' + r.pct))}`);
    }
  }
}
ok(both >= 10, `>= 10 ClubWPT spots with both answers (${both}); table answers ${tableSpots}, fallback ${fallbackSpots}, panels ${panels}, agreeing ${agree}`);
console.log(`direction check: ${dirOk} table spots matched, ${tableSpots - agree} of them differing`);
ok(tableSpots >= 1, 'at least one spot has a real vs-this-table answer');
// records
const cj = A.club ? JSON.parse(A.club) : {};
const hands = (cj.hands || []).concat(cj.live ? [cj.live] : []);
const decs = hands.flatMap(h => h.decisions || []);
console.log('record answerKinds:', JSON.stringify(decs.map(d => d.answerKind)));
console.log('club store present:', !!A.club, 'club store decisions with mode clubwpt:', decs.filter(d => d.mode === 'clubwpt').length);
ok(decs.every(d => d.mode !== 'clubwpt' || ['table', 'balanced-fallback', 'estimate'].includes(d.answerKind)), 'every ClubWPT record stores an answerKind');
ok(decs.length >= 5, `club store holds the graded decisions (${decs.length})`);
ok(decs.filter(d => d.answerKind === 'table').every(d => d.pool && d.pool.grade), 'table-graded records carry pool.grade');
// desk pane (1366x768)
const D = await run({ width: 1366, height: 768 }, 'club1366', club, 3, true);
const dd = D.out[0];
ok(dd && dd.st && dd.st.tVisible !== undefined, 'desktop run reached a hero decision');
const deskProbe = D.out.find(o => o.pre && !o.pre.loading);
console.log('desk 1366 first spot:', JSON.stringify(deskProbe && deskProbe.pre));
// 6-max unchanged
const S = await run({ width: 430, height: 932 }, 'six430', { seats: 6, coach: 'always', speed: 'fast', orbitReview: false }, 4);
ok(S.out.every(o => !o.st || o.st.missing || (!o.st.tText && !o.st.bText)), '6-max: no answer blocks');
ok(S.out.every(o => !o.panel), '6-max: no club panel');
const sdec = (S.rec.hands || []).flatMap(h => h.decisions || []);
ok(sdec.every(d => !d.mode && !d.answerKind && !d.pool && !d.tmix), '6-max records carry no club fields');
await browser.close(); srv.close && srv.close();
console.log(fails ? `${fails} FAIL` : 'ALL OK'); process.exit(fails ? 1 : 0);
