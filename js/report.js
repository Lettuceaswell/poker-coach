// Aggregated report on stored hands (data-feature="report"): mistakes and BB lost by position and street, both tables.
// Each section is one table and one kind of grade: vs this table (pool model) and Balanced (solver) never share a total.
import { shown } from './library.js';
import { decisionCost, demoDecisions } from './review.js';
import * as AH from './all-hands.js';

const SECTIONS = [
  { key: 'club-table', table: 'ClubWPT', kind: 'table', title: 'ClubWPT · vs this table' },
  { key: 'club-bal', table: 'ClubWPT', kind: 'balanced', title: 'ClubWPT · Balanced' },
  { key: 'six-bal', table: '6-max', kind: 'balanced', title: '6-max · Balanced' },
];
const costOfGrade = (d, gr, kind) => (kind === 'table' ? (d.br ? Math.max(0, d.br.lossBB || 0) : 0) : decisionCost(d).cost);

function aggregate(items) {
  const out = {};
  for (const { hand, d } of items) {
    const g = AH.gradeOf(d);
    for (const kind of ['table', 'balanced']) {
      const gr = g[kind]; if (!gr) continue;
      const sec = SECTIONS.find(s => s.table === AH.tableOf(hand) && s.kind === kind); if (!sec) continue;
      const S = out[sec.key] || (out[sec.key] = { n: 0, m: 0, bb: 0, rows: {} });
      const k = `${hand.pos || '?'} ${d.street}`, R = S.rows[k] || (S.rows[k] = { label: k, n: 0, m: 0, bb: 0 });
      S.n++; R.n++;
      if (gr.mistake) { S.m++; R.m++; const c = costOfGrade(d, gr, kind); S.bb += c; R.bb += c; }
    }
  }
  return out;
}

export async function openReport(ctx) {
  const { strategies, loadStrategy, openPanel } = ctx;
  const all = AH.decisions(), items = AH.decisions({ own: true });
  if (!all.length) { // no stored hands at either table: a sample, and it says why
    const n = ctx.seats || 6;
    if (!strategies[n] || strategies[n] === 'loading') { await loadStrategy(n); for (let i = 0; i < 80 && strategies[n] === 'loading'; i++) await new Promise(r => setTimeout(r, 100)); }
    const demo = demoDecisions(strategies[n], n);
    shown.kind = 'report'; shown.title = 'sample leak report'; shown.rows = demo.map(({ hand, d }) => ({ label: `Sample ${hand.pos} ${d.street}`, bb: 0 })); shown.total = 0;
    openPanel('Report', `<div class="feat" data-feature="report" data-sample><p class="f-lead">Sample: you have no stored hands at either table yet, so there is nothing of yours to report. Play hands and this fills with your own mistakes by position and street.</p>
      ${demo.map(({ hand, d }) => `<div class="f-line dim">Sample · ${hand.pos} ${d.street} · ${d.label}</div>`).join('')}</div>`);
    return;
  }
  if (!items.length) {
    shown.kind = null;
    openPanel('Report', `<div class="feat" data-feature="report"><p class="f-lead">All ${all.length} of your stored decisions were assisted (the coach's pick was on screen before you acted), so none count and there is no report yet. Turn the coach to "after I act" and play a few hands.</p></div>`);
    return;
  }
  const agg = aggregate(items);
  const exportRows = [], totals = [];
  const secHTML = SECTIONS.filter(s => agg[s.key]).map(s => {
    const S = agg[s.key], rows = Object.values(S.rows).sort((a, b) => b.bb - a.bb || b.m - a.m);
    const bad = rows.filter(r => r.m), max = Math.max(...bad.map(r => r.bb), 0) || 1, clean = rows.length - bad.length;
    bad.forEach(r => exportRows.push({ label: `${s.title} · ${r.label}`, bb: Math.round(r.bb * 10) / 10 }));
    totals.push(`${s.title} ${(Math.round(S.bb * 10) / 10).toFixed(1)} BB`);
    return `<div class="sec-h">${s.title}</div>
      <div class="f-line dim">${S.n} graded decisions, ${S.m} mistake${S.m === 1 ? '' : 's'}, ${(Math.round(1000 * S.bb / S.n) / 10).toFixed(1)} BB lost per 100 decisions</div>
      ${bad.map(r => `<div class="f-line rp-bar"><span>${r.label} · ${r.m} of ${r.n} wrong</span><b>${r.bb.toFixed(1)} BB</b><i style="width:${Math.max(4, 100 * r.bb / max).toFixed(0)}%"></i></div>`).join('')}
      ${clean ? `<div class="f-line dim">${clean} other spot${clean > 1 ? 's' : ''}: no mistake</div>` : ''}
      <div class="f-line f-total">Total ${S.bb.toFixed(1)} BB</div>`;
  }).join('');
  const ungraded = items.filter(x => AH.gradeOf(x.d).ungraded).length;
  shown.kind = 'report'; shown.title = 'leak report by table, position and street'; shown.rows = exportRows; shown.total = totals.join('; ');
  openPanel('Report', `<div class="feat" data-feature="report">
    <p class="f-lead">Your own decisions at both tables (${items.length}${all.length > items.length ? `; ${all.length - items.length} assisted left out` : ''}). vs this table and Balanced are separate records and are never added together.${ungraded ? ` ${ungraded} decision${ungraded > 1 ? 's were' : ' was'} not graded (estimate only).` : ''}</p>
    ${secHTML || '<p class="dim">None of your decisions has a grade yet (estimates only).</p>'}
    <button class="btn wide f-btn" data-go="export">Export this report</button></div>`);
  ctx.panelView().querySelector('[data-go="export"]').addEventListener('click', () => import('./library.js').then(m => m.openExport(ctx)));
}
