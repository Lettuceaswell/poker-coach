// Gauge v16-winrate W2-W6 (tools/score/v16-winrate/claims.md) + js/winrate.js unit checks. W1 lives in tools/score/v16-winrate/check.mjs.
// Usage: node tools/winrate-test.mjs
import fs from 'fs';
import * as WR from '../js/winrate.js';
let bad = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const shipped = JSON.parse(fs.readFileSync(new URL('../data/winrate.json', import.meta.url)));
ok(shipped.pending ? WR.estimate(shipped, {}) === null : shipped.hands >= WR.MIN_HANDS, 'a pending or short model file shows no card');
// fixture for the text checks: the shipped file once it is full, else the 20k-hand smoke doc scaled up (shape only, numbers not used)
const doc = shipped.pending ? { ...JSON.parse(fs.readFileSync(new URL('./score/v16-winrate/fixture-doc.json', import.meta.url))), hands: WR.MIN_HANDS } : shipped;
const final = !shipped.pending && shipped.hands >= WR.MIN_HANDS;
// W2: precision of the baseline (only on the full run)
if (final) ok(doc.w0.ci95 <= 2.5, `W2: w0 95% half-width ${doc.w0.ci95} <= 2.5 BB/100`);
// W3: every proven rung's cost excludes 0 (js/rung-value.js unproven = range reaches 0)
if (final) {
  const RV = await import('../js/rung-value.js');
  const rows = Object.values(RV).find(v => v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).some(x => x && x.bb != null)) || {};
  for (const [id, r] of Object.entries(rows)) if (doc.cost[id] && r.bb - r.ci > 0) ok(doc.cost[id].bb100 - doc.cost[id].ci95 > 0, `W3: ${id} cost range excludes 0 (${doc.cost[id].bb100} ± ${doc.cost[id].ci95})`);
}
// W6: no chances anywhere -> wide range, says 0 of 7 measured
const e0 = WR.estimate(doc, {});
ok(e0.hi - e0.lo > 10, `W6: unmeasured range is wide (${e0.lo} to ${e0.hi})`);
ok(e0.measured === 0 && /0 of 7 measured/.test(WR.cardHTML(e0)), 'W6: card says 0 of 7 measured');
// linear + monotone: a player who misses more is estimated lower
const seq = (k, len) => ({ n: len, m: k, seq: { f: '', l: '0'.repeat(k) + '1'.repeat(len - k) } });
const ids = Object.keys(doc.cost);
const good = WR.estimate(doc, Object.fromEntries(ids.map(id => [id, seq(2, 40)]))), poor = WR.estimate(doc, Object.fromEntries(ids.map(id => [id, seq(30, 40)])));
ok(good.est > poor.est, `monotone: 2/40 misses (${good.est}) beats 30/40 (${poor.est})`);
ok(good.measured === 7 && good.hi - good.lo < e0.hi - e0.lo, 'measured spots narrow the range');
// W4: words
const html = WR.cardHTML(poor);
ok(/model estimate/.test(html) && /vs this table/.test(html) && /steady regular/.test(html) && /anywhere from/.test(html), 'W4: model estimate, vs this table, steady regular, range');
ok(/Never part of your Table Rating/.test(html), 'W4: says it never feeds the rating');
const src = fs.readFileSync(new URL('../js/winrate.js', import.meta.url), 'utf8');
ok(!/rating\.js|rateDecision|ledger/.test(src.replace(/\/\/.*$/gm, '')), 'W4: winrate.js imports nothing that writes the rating or a record');
// W5: the fix's worth comes before the BB per 100 line
ok(html.indexOf('data-wr-fix') >= 0 && html.indexOf('data-wr-fix') < html.indexOf('data-wr-line'), 'W5: fix before the raw BB per 100');
ok(poor.fix && poor.fix.worth >= poor.rows.filter(r => r.measured).reduce((a, r) => Math.max(a, r.worth), 0) - 1e-9, 'the named fix is the biggest measured one');
// Wilson
const w = WR.wilson(5, 20); ok(w.lo < 0.25 && w.hi > 0.25 && w.lo > 0, 'Wilson 5/20 brackets 0.25');
console.log(bad ? `winrate-test: ${bad}/${n} FAIL` : `winrate-test: ${n}/${n} passed${final ? '' : ' (W2/W3 wait for the full run)'}`);
process.exit(bad ? 1 : 0);
