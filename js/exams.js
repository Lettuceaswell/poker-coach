// PHASE-B Wave 3 (#6): the three stage exams. Marks FROZEN 2026-12-15 (Levi: "your call"), from the climb gauge v9
// (tools/score/v9/proposal.json): over 60 simulated days an improving learner passes S3 60% of runs, every gaming or
// stagnant learner 0%. Never change a mark without re-running the gauge and a new go.
// Each exam is read from finished weekly check-ups only (held-out spots, no hints), in order: S1 before S2 before S3.
import { itemPolicies } from './ledger.js';
export const EXAMS = [
  { n: 1, name: 'Beat every button', plain: 'On one check-up, get more right than pressing the same button every time would.' },
  { n: 2, name: 'Steady', r: 1450, per100: 650, plain: 'Table Rating 1450 or more, and two check-ups in a row losing 6.5 BB or less per decision.' },
  { n: 3, name: 'Sharp', r: 1575, band: 160, per100: 500, plain: 'Table Rating 1575 or more, band ±160 or tighter, and two check-ups in a row losing 5 BB or less per decision.' },
];
// stamp a finished week: its score, his rating then, and the best one-button score on the same spots
export function stampWeek(w, spots, p) {
  const byId = new Map(spots.map(s => [s.id, s])), n = w.answers.length, k = w.answers.filter(a => a.ok).length;
  const btn = { fold: 0, call: 0, bet: 0 };
  for (const a of w.answers) { const sp = byId.get(a.id); if (!sp) continue; const P = itemPolicies(sp); for (const b in btn) btn[b] += P[b] ? 1 : 0; }
  const per100 = Math.round(1000 * w.answers.reduce((x, a) => x + (a.lossBB || 0), 0) / Math.max(1, n)) / 10;
  return { t: Date.now(), k, n, per100, best: Math.max(...Object.values(btn)), beat: k > Math.max(...Object.values(btn)), r: p ? Math.round(p.r) : null, rd: p ? Math.round(p.rd) : null };
}
// -> { 1: week, 2: week, 3: week } for the exams passed, in order
export function passed(weeks) {
  const W = Object.keys(weeks || {}).sort().map(wk => [wk, weeks[wk].stamp]).filter(([, s]) => s), at = {};
  for (let i = 0; i < W.length; i++) { const [wk, s] = W[i], p = i ? W[i - 1][1] : null;
    if (at[1] == null && s.beat) at[1] = wk;
    const two = (m) => p && s.per100 <= m && p.per100 <= m;
    if (at[1] != null && at[1] !== wk && at[2] == null && two(EXAMS[1].per100) && s.r >= EXAMS[1].r) at[2] = wk;
    if (at[2] != null && at[2] !== wk && at[3] == null && two(EXAMS[2].per100) && s.r >= EXAMS[2].r && 2 * s.rd <= EXAMS[2].band) at[3] = wk; }
  return at;
}
export const nextExam = (at) => EXAMS.find(e => at[e.n] == null) || null;
export function examLineHTML(at, justNow = null) {
  const got = EXAMS.filter(e => at[e.n] != null).length, nx = nextExam(at);
  const won = justNow ? `<p class="ex-pass" data-exam-passed="${justNow.n}"><b>Exam ${justNow.n} passed: ${justNow.name}.</b></p>` : '';
  return `<div class="ex-line" data-exams="${got}">${won}${nx ? `<p class="small" data-exam-next="${nx.n}">Exam ${nx.n} of 3 next: ${nx.plain}</p>` : '<p class="small" data-exam-next="0">All 3 exams passed.</p>'}</div>`;
}
