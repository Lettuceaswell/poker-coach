#!/usr/bin/env node
// js/rating.js: Glicko-2 vs Glickman's worked example, the skip rules, idle-day RD growth, two tracks kept apart, rating moments.
import * as R from '../js/rating.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
const x = R.update({ r: 1500, rd: 200, vol: 0.06 }, [{ r: 1400, rd: 30, score: 1 }, { r: 1550, rd: 100, score: 0 }, { r: 1700, rd: 300, score: 0 }]);
ok(Math.abs(x.r - 1464.06) < 0.05 && Math.abs(x.rd - 151.52) < 0.05 && Math.abs(x.vol - 0.05999) < 1e-4, `Glickman example: r ${x.r.toFixed(2)} (1464.06) rd ${x.rd.toFixed(2)} (151.52) vol ${x.vol.toFixed(5)} (0.05999)`);
R.reset(); globalThis.localStorage = { s: {}, getItem(k) { return this.s[k] ?? null; }, setItem(k, v) { this.s[k] = v; } };
const sp = { r: 1500, rd: 60 };
ok(R.rateDecision({ track: 'table', spot: sp, ok: true, assisted: true }).skipped === 'assisted', 'assisted decisions never count');
ok(R.rateDecision({ track: 'table', spot: sp, ok: true, trusted: false }).skipped === 'not trusted', 'untrusted spots never count');
ok(R.rateDecision({ track: 'table', spot: sp, ok: true, first: false }).skipped === 'seen before', 'seen-before spots never count');
ok(R.rateDecision({ track: 'table', spot: { r: NaN }, ok: true }).skipped === 'spot not rated', 'unrated spots never count');
const a = R.rateDecision({ track: 'table', id: 1, spot: { r: 1700, rd: 60 }, ok: true, day: 100 }), b = R.rateDecision({ track: 'table', id: 2, spot: { r: 1300, rd: 60 }, ok: true, day: 100 });
ok(a.delta > b.delta && b.delta > 0, `a hard spot right moves more than an easy one (+${a.delta.toFixed(1)} vs +${b.delta.toFixed(1)})`);
const rd0 = R.get('table').rd; R.rateDecision({ track: 'table', id: 3, spot: { r: 1500, rd: 60 }, ok: false, day: 130 });
ok(R.get('balanced') === null, 'the balanced track stays empty when only table decisions come in');
let p = { ...R.START }; for (let i = 0; i < 200; i++) p = R.rateOne(p, { r: 1500, rd: 60 }, i % 4 === 0 ? 0 : 1);
ok(p.r > 1600 && p.r < 1800 && p.rd < 80, `75% right on 1500 spots settles near 1690 (${p.r.toFixed(0)} ±${R.band(p)})`);
let q = { ...R.START }; for (let i = 0; i < 200; i++) q = R.rateOne(q, { r: 1500, rd: 60 }, i % 2);
ok(Math.abs(q.r - 1500) < 60, `50% right on 1500 spots stays near 1500 (${q.r.toFixed(0)})`);
const z = R.rateOne(p, { r: 1500, rd: 60 }, 1, 30); ok(z.rd > p.rd + 5, `30 idle days widen the band (${p.rd.toFixed(0)} -> ${z.rd.toFixed(0)})`);
const s = R.since(0); ok(s && s.n === 3 && s.biggest && s.biggest.id === 1, `rating moment over a set: ${s && s.delta.toFixed(1)}, biggest move = spot ${s && s.biggest.id} (the first answer: a new player's band is wide)`);
ok(Math.abs(R.expect({ r: 1500, rd: 50 }, { r: 1500, rd: 0 }) - 0.5) < 1e-9 && R.expect({ r: 1900, rd: 50 }, { r: 1500, rd: 0 }) > 0.85, 'expected score: 0.5 at equal ratings, > 0.85 at +400');
console.log(bad ? `rating-test FAILED ${bad}` : 'rating-test OK'); process.exit(bad ? 1 : 0);
