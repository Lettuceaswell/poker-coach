// R1 lane review (B-009, B-019, B-041, B-046): the club-aware reader js/all-hands.js and the screens that use it.
//   node tools/r1-review-test.js   (exit 0/1, no browser)
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++; };
class Mem { constructor() { this.m = new Map(); } get length() { return this.m.size; } key(i) { return [...this.m.keys()][i] ?? null; } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } }
globalThis.localStorage = new Mem(); globalThis.addEventListener = () => {};
const DAY = 864e5, now = Date.now();
const mix = (f, c, r) => [{ t: 'f', label: 'Fold', freq: f }, { t: 'c', label: 'Call', freq: c }, { t: 'r', label: 'Bet', freq: r }];
const brMist = { street: 'turn', mode: 'clubwpt', answerKind: 'table', quality: 'table', chosen: 'c', facing: true, grade: 'Mistake', gcls: 'r', mix: mix(0.9, 0.1, 0), postLeak: 'club-post-fold-river', cp: 1 /* HEAL: counted in the vs-this-table record */, br: { pick: 'fold', chosen: 'call', lossBB: 6.2, close: false, pickLo: 1, chosenHi: 0, pickLabel: 'Fold', chosenLabel: 'Call' } };
const brSmall = { ...brMist, br: { ...brMist.br, lossBB: 2.1 } };
const brOk = { ...brMist, chosen: 'f', grade: 'Best', gcls: 'g', br: { ...brMist.br, chosen: 'fold', lossBB: 0 } };
const est = { street: 'river', mode: 'clubwpt', answerKind: 'estimate', quality: 'estimate', estimate: true, chosen: 'c', facing: true, grade: 'Estimate', gcls: 'n', mix: mix(0.96, 0.04, 0), need: 0.29, eq: 0.08 };
const pre = { street: 'preflop', mode: 'clubwpt', answerKind: 'table', quality: 'exact', chosen: 'r', grade: 'Mistake', gcls: 'r', mix: mix(1, 0, 0), pool: { grade: 'Good', gcls: 'g', pick: 'Raise' }, pos: 'BTN', sit: 'vs open' };
const six = { street: 'flop', quality: 'solved', chosen: 'c', facing: true, grade: 'Mistake', gcls: 'r', mix: mix(0.95, 0.05, 0), values: [0, -3, -1], exploit: 0.5, pot: 10, need: 0.3 };
const hand = (no, t, decisions, net, mode = 'clubwpt') => ({ no, t, ...(mode ? { mode } : {}), pos: 'BTN', cards: [1, 2], bb: 2, net, decisions });
localStorage.setItem('pc-club-v1', JSON.stringify({ v: 1, hands: [hand(1, now - 40 * DAY, [pre, brOk], 20), hand(2, now - 3600e3, [pre, brMist, est], -100), hand(3, now - 60e3, [{ ...brOk, assisted: true }, brSmall], -10)], leaks: {}, live: null }));
localStorage.setItem('poker-coach-history-v1', JSON.stringify({ hands: [hand(1, now - 2 * DAY, [six], -40, null)], leaks: {}, drills: { n: 4, good: 3, queue: [] }, calib: { n: 0, hits: 0 } }));
const AH = await import('../js/all-hands.js'), P = await import('../js/progress.js');

// B-009 reader
ok(AH.hands().length === 4 && AH.hands({ mode: 'clubwpt' }).length === 3 && AH.hands({ mode: 'six' }).length === 1, 'hands(): both stores, or one by mode');
ok(AH.hands().every((h, i, a) => !i || (a[i - 1].t || 0) <= (h.t || 0)), 'hands(): oldest first across stores');
const ac = AH.assistedCount({ mode: 'clubwpt' }), a6 = AH.assistedCount({ mode: 'six' });
ok(ac.assisted === 1 && ac.all === 7 && a6.assisted === 0 && a6.all === 1, 'assistedCount per table: ' + JSON.stringify(ac));
ok(AH.decisions({ own: true }).length === 7, 'decisions({own}) drops the assisted one');
const gB = AH.gradeOf(brMist), gP = AH.gradeOf(pre), g6 = AH.gradeOf(six), gE = AH.gradeOf(est);
ok(gB.table && gB.table.mistake && !gB.balanced, 'ClubWPT postflop: graded vs this table only');
ok(gP.balanced && gP.balanced.mistake && gP.table && !gP.table.mistake, 'ClubWPT preflop: Balanced and vs this table kept apart (Balanced Mistake, table Good)');
ok(g6.balanced && !g6.table, '6-max: Balanced only');
ok(AH.clubPostSpots().n === 3 && AH.clubPostSpots().ok === 1 && AH.clubPostSpots().bb === 8.3, 'clubPostSpots: 3 graded, 1 right, 8.3 BB (assisted left out)');
const cl = P.clubSessionHTML();
ok(/data-progress="clubwpt"/.test(cl) && /graded spot/.test(cl), 'Progress: ClubWPT postflop block appears');
ok(!/ClubWPT[^.<]*\d/.test(P.progressHTML()), 'Progress: the 6-max block carries no ClubWPT number (HEAL B-171: it may point to them)');

// B-046 c: price only from real values
ok(AH.costOf(brMist).bb === 6.2 && AH.costOf(brMist).kind === 'table', 'cost: table answer lossBB');
ok(AH.costOf(pre).bb === null, 'cost: preflop without option values = no BB price');
ok(AH.costOf(six).bb != null && AH.costOf(six).kind === 'balanced', 'cost: 6-max with option values and a measured exploit is priced (Balanced)');
ok(AH.costOf({ ...six, exploit: 5 }).bb === null, 'cost: unconverged solve = no BB price');
const sorted = [pre, brSmall, brMist].map(d => ({ d })).sort(AH.byCost).map(x => x.d);
ok(sorted[0] === brMist && sorted[1] === brSmall && sorted[2] === pre, 'Mistakes sort: costliest first, unpriced last');
ok(/no BB price/.test(AH.costLineHTML(pre)) && /cost 6\.2 BB/.test(AH.costLineHTML(brMist)), 'cost line text');

// B-019 flag
ok(gE.ungraded && gE.likely, 'likely mistake: estimate, Balanced fold 96%, equity 8% vs price 29%');
ok(!AH.likelyMistake({ ...est, eq: 0.16 }), 'not flagged when equity is at least half the price');
ok(!AH.likelyMistake({ ...est, mix: mix(0.85, 0.15, 0) }), 'not flagged when Balanced fold is under 90%');
ok(!AH.likelyMistake({ ...est, chosen: 'f' }), 'not flagged when he folded');
ok(!AH.likelyMistake({ ...brMist, eq: 0.01, need: 0.3 }), 'never on a graded decision');
ok(AH.costOf(est).bb === null, 'flagged decision claims no BB');
ok(AH.handMistake(hand(9, 0, [brOk, est], -5)) && AH.handDot(hand(9, 0, [brOk, est], -5)) === 'r', 'flag counts as a mistake hand (red dot)');
ok(AH.handDot(hand(9, 0, [{ ...est, eq: 0.5 }], -5)) === 'n', 'only ungraded estimates = grey dot');
ok(!JSON.parse(localStorage.getItem('pc-club-v1')).leaks || Object.keys(JSON.parse(localStorage.getItem('pc-club-v1')).leaks).length === 0, 'the flag writes nothing to any leak store');

// B-041 long run
const n = AH.netSummary('clubwpt'), n30 = AH.netSummary('clubwpt', { days: 30 });
ok(n.hands === 3 && n.net === -45 && n30.hands === 2 && n30.net === -55, 'net: all stored hands and last 30 days');
ok(n.tablePer100 === Math.round(10 * 100 * 8.3 / 3) / 10 && n.balancedPer100 === null && n.balancedUnpriced === 2 && n.tableUnpriced === 0, 'mistakes per 100 hands kept by kind; unpriced Balanced mistakes counted, not priced: ' + JSON.stringify(n));
ok(AH.netSummary('six').balancedPer100 != null && AH.netSummary('six').tablePer100 === null, '6-max: Balanced only');

// screens (HTML captured through a fake openPanel)
const R = await import('../js/review.js'), RP = await import('../js/report.js');
let html = ''; const ctx = { strategies: {}, loadStrategy: async () => {}, seats: 8, openPanel: (t, h) => { html = h; }, panelView: () => ({ querySelector: () => ({ addEventListener() {} }) }) };
await R.openReview(ctx);
ok(!/data-sample/.test(html) && /ClubWPT/.test(html) && /6-max/.test(html), 'Review: real decisions from both tables, no sample');
ok(html.indexOf('Cost 6.2 BB') < html.indexOf('Cost 2.1 BB') && /Likely mistake vs price/.test(html), 'Review: costliest first, flag listed');
await RP.openReport(ctx);
ok(!/data-sample/.test(html) && /ClubWPT · vs this table/.test(html) && /6-max · Balanced/.test(html) && /no BB price/.test(html), 'Report: sections per table and kind, unpriced said plainly');
ok(/data-likely-count="1"/.test(html), 'Report: flagged decisions counted outside both records');
console.log(fails ? `FAILED ${fails}` : 'ALL PASS');
process.exit(fails ? 1 : 0);
