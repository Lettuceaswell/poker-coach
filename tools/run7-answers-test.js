// Run 7 (VAL-ANS-002/003/006): two labelled answers at the ClubWPT table, green rule, Why direction, fallback labels, 6-max unchanged.
// Usage: node tools/run7-answers-test.js [--hands 14] [--shots /tmp/r7ans]
//  Plays ClubWPT 8 seats (seeded rng), folds hand after hand, and at every preflop hero decision checks the status line and the Why panel.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { startServer, launch, sleep, seedScript } from './score/v2/lib.js';
import { whyDiff, diffDir, buckets } from '../js/answers.js';
import { Game } from '../js/engine.js';
import { loadPool, poolMixAt, balancedMixAt } from '../js/pool-answer.js';
const here = path.dirname(fileURLToPath(import.meta.url));
// HEAL A-SHIP2: the first-in seats js/app.js shows a table answer for again (POOL_FIRSTIN_OK, read from the source: app.js needs a DOM)
const FIRSTIN_OK = new Set(((/POOL_FIRSTIN_OK = new Set\(\[([^\]]*)\]/.exec(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '../js/app.js'), 'utf8')) || [])[1] || '').match(/'[A-Z0-9]+'/g)?.map(x => x.slice(1, -1)) || []);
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

// real-data sweep: 18 seeded preflop spots from the real pool + Balanced files; the sentence direction must equal the sign of (table - Balanced)
{
  await loadPool(8, async (f) => new Uint8Array(fs.readFileSync(path.join(here, '..', f))));
  const R = '23456789TJQKA';
  let seed = 20261203; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const SC = [['BTN', {}], ['CO', {}], ['HJ', {}], ['SB', {}], ['BTN', { UTG1: 'raise2.5' }], ['BB', { UTG: 'call', SB: 'call' }]];
  const mixOf = (res) => res.acts.map(a => ({ t: a.t, label: a.key, freq: a.f }));
  let n = 0, diff = 0, agree = 0, bad = 0;
  for (let k = 0; k < 18; k++) {
    const [hero, script] = SC[k % SC.length];
    let sd = 11 + k; const rng = () => { sd ^= sd << 13; sd >>>= 0; sd ^= sd >>> 17; sd ^= sd << 5; sd >>>= 0; return sd / 4294967296; };
    const g = new Game({ sb: 5, bb: 10, rng, rake: { pct: 0.05, capBB: 8 } });
    for (let i = 0; i < 8; i++) g.addPlayer({ name: 'p' + i, stack: 1000 });
    g.startHand();
    let guard = 0;
    while (g.positions()[g.toAct] !== hero && guard++ < 20) {
      const a = script[g.positions()[g.toAct]] || 'fold';
      if (a === 'fold') g.act(g.legal().canCheck ? 'check' : 'fold'); else if (a === 'call') g.act(g.legal().canCheck ? 'check' : 'call'); else g.act('raise', Math.round(+a.slice(5) * g.bb / 5) * 5);
    }
    const r1 = Math.floor(rnd() * 13), r2 = Math.floor(rnd() * 13), suited = rnd() < 0.4;
    g.players[g.toAct].cards = r1 === r2 ? [r1 * 4, r1 * 4 + 1] : suited ? [r1 * 4, r2 * 4] : [r1 * 4, r2 * 4 + 1];
    const t = poolMixAt(g, g.toAct), b = balancedMixAt(g, g.toAct);
    if (!t || !b) { console.log(`sweep ${k}: ${hero} no ${!t ? 'table' : 'Balanced'} answer, skipped`); continue; }
    const tm = mixOf(t), bm = mixOf(b), w = whyDiff(tm, bm);
    const A = buckets(tm), B = buckets(bm); let want = 'same', big = 0;
    for (const a of ['raise', 'call', 'fold']) { const d = (A[a] - B[a]) * 100; if (Math.abs(d) >= 10 && Math.abs(d) > big) { big = Math.abs(d); want = (d > 0 ? 'more-' : 'less-') + a; } }
    n++; if (want === 'same') agree++; else diff++;
    const good = w.dir === want && (want !== 'same' || /agree/i.test(w.text)) && !JARGON.test(w.text); if (!good) bad++;
    console.log(`sweep ${k} ${hero} ${R[r1 > r2 ? r1 : r2]}${R[r1 > r2 ? r2 : r1]}${r1 === r2 ? '' : suited ? 's' : 'o'}: table ${JSON.stringify(Object.fromEntries(Object.entries(A).map(([x, v]) => [x, Math.round(v * 100)])))} Balanced ${JSON.stringify(Object.fromEntries(Object.entries(B).map(([x, v]) => [x, Math.round(v * 100)])))} -> ${w.dir} (want ${want}) ${good ? 'ok' : 'WRONG'}: ${w.text}`);
  }
  ok(n >= 10 && bad === 0, `real-data sweep: ${n} spots (${diff} differing, ${agree} agreeing), every sentence direction matches the sign of (table - Balanced)`);
  ok(diff >= 3 && agree >= 1, 'sweep includes differing and agreeing spots');
}

const srv = await startServer(path.join(here, '..'));
const browser = await launch();
async function run(vp, name, settings, hands, desk) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: !desk, hasTouch: !desk, serviceWorkers: 'block' });
  await ctx.addInitScript(seedScript(20261203)); await ctx.addInitScript(seedSettings(settings));
  const p = await ctx.newPage(); p.setDefaultTimeout(15000);
  await p.goto(srv.origin + '/'); await p.waitForSelector('#modeCash'); await p.click('#modeCash');
  const out = [];
  let waited = false, aaDone = false;
  for (let h = 0; h < hands; h++) {
    try { await p.waitForFunction(() => document.querySelector('#actions button[data-a="fold"],#actions button[data-a="check"],#actions button[data-a="call"]'), null, { timeout: 30000 }); } catch (e) { console.log('no hero turn after hand', h, '(stopping this run)'); break; }
    if (!waited && settings.table === 'clubwpt') { await p.waitForFunction(() => { const c = window.__poker.coach(); return c && !c.loading && !!document.querySelector('#status [data-answer]'); }, null, { timeout: 120000 }).catch(() => {}); waited = true; }
    if (settings.table === 'clubwpt' && !aaDone) { // R7-D14: AA at UTG first-in must show the labelled fallback, never a green limp
      let r = await p.evaluate(() => { const g = window.__poker.game(); if (g.positions()[g.toAct] !== 'UTG') return null; const me = g.players[g.toAct]; me.cards = [48, 49]; const c = window.__poker.reread(); return c ? { hand: c.hand, pos: c.pos, hasTbl: !!c.tbl, tblRaise: c.tbl ? c.tbl.filter(x => x.t === 'r').reduce((a, x) => a + x.freq, 0) : null, tblLimp: c.tbl ? c.tbl.filter(x => x.t === 'c').reduce((a, x) => a + x.freq, 0) : null, tbl: c.tbl ? c.tbl.map(x => [x.t, x.to, +x.freq.toFixed(3)]) : null, mix: c.mix ? c.mix.map(x => [x.t, x.to, +x.freq.toFixed(3)]) : null, loading: !!c.loading, off: !!c.off } : null; });
      // HEAL A-SHIP2: the 8-max solve files load lazily; until they do, both blocks read a flat placeholder (fold 50 / raise 50 for AA).
      // Re-read until the Balanced row is real (AA raises) before judging the table block (up to 60 s).
      for (let t = 0; r && !r.off && t < 40 && (r.loading || (r.mix && r.mix.some(x => x[0] === 'f' && x[2] > 0.3))); t++) {
        await sleep(1500);
        r = await p.evaluate(() => { const c = window.__poker.reread(); return c ? { hand: c.hand, pos: c.pos, hasTbl: !!c.tbl, tblRaise: c.tbl ? c.tbl.filter(x => x.t === 'r').reduce((a, x) => a + x.freq, 0) : null, tblLimp: c.tbl ? c.tbl.filter(x => x.t === 'c').reduce((a, x) => a + x.freq, 0) : null, tbl: c.tbl ? c.tbl.map(x => [x.t, x.to, +x.freq.toFixed(3)]) : null, mix: c.mix ? c.mix.map(x => [x.t, x.to, +x.freq.toFixed(3)]) : null, loading: !!c.loading, off: !!c.off } : null; });
      }
      if (r && !r.loading && !r.off) {
        aaDone = true; await sleep(200);
        const sa = await p.evaluate(probe, '#status');
        if (FIRSTIN_OK.has('UTG')) { // HEAL A-SHIP2: the re-solved pool file passes the first-in gate at UTG: the table answer is back, and it raises AA
          // the page's rows can still be the staged (flat) ones here; the file itself is judged by tools/heal/poolsolve-firstin-test.js
          // (AA raises 100% at UTG..SB). This checks what the page shows: no limp, and at least as much raising as the Balanced block.
          const balRaise = (r.mix || []).filter(x => x[0] === 'r').reduce((a, x) => a + x[2], 0);
          ok(r.hand === 'AA' && r.pos === 'UTG' && r.hasTbl && r.tblLimp <= 0.05 && r.tblRaise >= balRaise - 0.01, `AA at UTG first-in: table answer never limps, raises at least as often as Balanced (${JSON.stringify(r)})`);
          ok(/Balanced/i.test(sa.bText || ''), 'AA at UTG first-in: Balanced block labelled');
          ok(!/none yet/i.test(sa.tText || ''), 'AA at UTG first-in: table block shows the table answer');
        } else {
          ok(r.hand === 'AA' && r.pos === 'UTG' && !r.hasTbl, `AA at UTG first-in: no table answer (${JSON.stringify(r)})`);
          ok(/Balanced/i.test(sa.bText || ''), 'AA at UTG first-in: Balanced block labelled');
          ok(/none yet/i.test(sa.tText || ''), 'AA at UTG first-in: table block says none yet (no vs-this-table limp)');
        }
      }
    }
    const pre = await p.evaluate(() => { const c = window.__poker.coach(); return c ? { street: window.__poker.street ? window.__poker.street() : null, fi: window.__poker.game().players.every(q => q.bet <= window.__poker.game().bb), hand: c.hand, pos: c.pos, off: !!c.off, loading: !!c.loading, estimate: !!c.estimateSpot, hasTbl: !!c.tbl } : null; });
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
  } else { fallbackSpots++; ok(/Balanced/i.test(st.bText), `spot ${i}: fallback label: "${(st.bText || '').trim().slice(0, 60)}"`); }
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
if (HANDS >= 10) ok(A.out.some(o => o.pre && o.pre.pos === 'UTG'), 'R7-D14: sample reached UTG (AA check ran)');
const FIRSTIN = ['UTG', 'UTG1', 'MP', 'HJ', 'CO', 'BTN', 'SB'];
const okSpots = A.out.filter(o => o.pre && !o.pre.loading && !o.pre.off);
ok(okSpots.filter(o => FIRSTIN.includes(o.pre.pos) && !FIRSTIN_OK.has(o.pre.pos) && o.pre.fi).every(o => !o.pre.hasTbl), `R7-D14: no table answer at unopened first-in spots outside the passing seats (${[...FIRSTIN_OK].join(' ') || 'none pass'})`);
{ const fiOk = okSpots.filter(o => FIRSTIN_OK.has(o.pre.pos) && o.pre.fi); // HEAL A-SHIP2: first-in seats that pass the gate show the table answer again
  if (fiOk.length) ok(fiOk.some(o => o.pre.hasTbl), `A-SHIP2: a first-in spot at a passing seat shows the table answer (${fiOk.filter(o => o.pre.hasTbl).length} of ${fiOk.length})`); }
ok(okSpots.some(o => !o.pre.fi && o.pre.hasTbl), 'R7-D14: a facing-raise spot still shows a table answer');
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
