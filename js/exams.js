// PHASE-B Wave 3 (#6): the three stage exams. Marks FROZEN 2026-12-25 (Levi: "You sure can" to harder exams), from the exam gauge v22
// (tools/score/v22-exams/climb.js, 12 weeks): a player who learns and errs cheaply passes S3 in 64% of runs, a strong one in 84-100%, a
// stagnant or one-button player never. The first marks (gauge v9, 6.5 / 5 BB) were read off learners who blunder far more than people do.
// Never change a mark without re-running the gauge and a new go.
// Each exam is read from finished weekly check-ups only (held-out spots, no hints), in order: S1 before S2 before S3.
import { gradeOptions } from './br-view.js';
export const EXAMS = [
  { n: 1, name: 'Beat every button', plain: 'On one weekly test, get more right than pressing the same button every time would.' },
  { n: 2, name: 'Steady', r: 1450, per100: 400, plain: 'Table Rating 1450 or more, and two weekly tests in a row losing 4 BB or less per decision.' },
  { n: 3, name: 'Sharp', r: 1575, band: 160, per100: 250, plain: 'A settled Table Rating of 1575 or more, and two weekly tests in a row losing 2.5 BB or less per decision.' },
];
// would pressing one button be graded right here? fold = check or fold, call = check or call, bet = the smallest bet or raise
export function buttonRight(sp, b) {
  const has = (k) => sp.opts.find(o => o.key === k), pk = has(sp.pick), agg = sp.opts.filter(o => /^(bet|raise)/.test(o.key)).sort((x, y) => parseFloat(x.key.split(':')[1]) - parseFloat(y.key.split(':')[1]));
  const ch = (b === 'bet' && agg[0]) || (b === 'fold' ? has('fold') || has('check') : null) || has('check') || has('call') || sp.opts[0];
  return !!pk && (ch.key === sp.pick || !gradeOptions(pk, ch, sp.pot, { street: sp.street, facts: sp.facts || null }).mistake);
}
// stamp a finished week: its score, his rating then, and the best one-button score on the same spots
export function stampWeek(w, spots, p) {
  const byId = new Map(spots.map(s => [s.id, s])), n = w.answers.length, k = w.answers.filter(a => a.ok).length;
  const btn = { fold: 0, call: 0, bet: 0 }; // graded by the same rule as his answers (v22: the button used to be judged stricter, so "always check or fold" beat itself)
  for (const a of w.answers) { const sp = byId.get(a.id); if (!sp) continue; for (const b in btn) btn[b] += buttonRight(sp, b) ? 1 : 0; }
  const per100 = Math.round(1000 * w.answers.reduce((x, a) => x + (a.lossBB || 0), 0) / Math.max(1, n)) / 10;
  return { t: Date.now(), k, n, per100, best: Math.max(...Object.values(btn)), beat: k > Math.max(...Object.values(btn)), r: p ? Math.round(p.r) : null, rd: p ? Math.round(p.rd) : null };
}
// settled: the band is tight, or even its low end clears the mark (a strong player meets few spots near his level, so his band never tightens: v22, he could never pass)
const settled = (s) => 2 * s.rd <= EXAMS[2].band || s.r - 2 * s.rd >= EXAMS[2].r;
// -> { 1: week, 2: week, 3: week } for the exams passed, in order
export function passed(weeks) {
  const W = Object.keys(weeks || {}).sort().map(wk => [wk, weeks[wk].stamp]).filter(([, s]) => s), at = {};
  for (let i = 0; i < W.length; i++) { const [wk, s] = W[i], p = i ? W[i - 1][1] : null;
    if (at[1] == null && s.beat) at[1] = wk;
    const two = (m) => p && s.beat && p.beat && s.per100 <= m && p.per100 <= m; // and each beats every button (v22)
    if (at[1] != null && at[1] !== wk && at[2] == null && two(EXAMS[1].per100) && s.r >= EXAMS[1].r) at[2] = wk;
    if (at[2] != null && at[2] !== wk && at[3] == null && two(EXAMS[2].per100) && s.r >= EXAMS[2].r && settled(s)) at[3] = wk; }
  return at;
}
export const nextExam = (at) => EXAMS.find(e => at[e.n] == null) || null;
export function examLineHTML(at, justNow = null) {
  const got = EXAMS.filter(e => at[e.n] != null).length, nx = nextExam(at);
  const won = justNow ? `<p class="ex-pass" data-exam-passed="${justNow.n}"><b>Exam ${justNow.n} passed: ${justNow.name}.</b></p>` : '';
  return `<div class="ex-line" data-exams="${got}">${won}${nx ? `<p class="small" data-exam-next="${nx.n}">Exam ${nx.n} of 3 next: ${nx.plain}</p>` : '<p class="small" data-exam-next="0">All 3 exams passed.</p>'}</div>`;
}
