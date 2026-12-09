// Aggregated report on stored hands (data-feature="report"): mistakes and BB lost by position and street, both tables.
// Each section is one table and one kind of grade: vs this table (pool model) and Balanced (solver) never share a total.
import { shown } from './library.js';
import { demoDecisions } from './review.js';
import * as AH from './all-hands.js';
import * as LEDGER from './ledger.js';

const SECTIONS = [
  { key: 'club-table', table: 'ClubWPT', kind: 'table', title: 'ClubWPT · vs this table' },
  { key: 'club-bal', table: 'ClubWPT', kind: 'balanced', title: 'ClubWPT · Balanced' },
  { key: 'six-bal', table: '6-max', kind: 'balanced', title: '6-max · Balanced' },
];

function aggregate(items) {
  const out = {};
  for (const { hand, d } of items) {
    const g = AH.gradeOf(d);
    for (const kind of ['table', 'balanced']) {
      const gr = g[kind]; if (!gr) continue;
      if (kind === 'table' && d.street !== 'preflop' && !d.cp) continue; // HEAL B-150: the counted record only (js/ledger.js rule), so Report = Stats = Progress
      const sec = SECTIONS.find(s => s.table === AH.tableOf(hand) && s.kind === kind); if (!sec) continue;
      const S = out[sec.key] || (out[sec.key] = { n: 0, m: 0, bb: 0, np: 0, rows: {} });
      const k = `${hand.pos || '?'} ${d.street}`, R = S.rows[k] || (S.rows[k] = { label: k, n: 0, m: 0, bb: 0, np: 0 });
      S.n++; R.n++;
      // B-046 c: BB only from real values (gr.bb); a mistake with none is counted as "no BB price", never priced
      if (gr.mistake) { S.m++; R.m++; if (gr.bb != null) { S.bb += gr.bb; R.bb += gr.bb; } else { S.np++; R.np++; } }
    }
  }
  return out;
}

// HEAL B-150: one reconciling line from the ledger (the same numbers as Analysis > Stats and Progress)
function recon() {
  const a = LEDGER.summary({ scope: 'clubwpt', window: 'last', n: 1e9 });
  return `<div class="f-line dim" data-reconcile data-post="${a.n}" data-pre="${a.pre.table.n}">Same count as Stats and Progress: ${a.n} postflop graded spots in your stored hands + ${a.pre.table.n} preflop decisions graded vs this table. Close counts as right.</div>`;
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
    const priced = S.m - S.np;
    bad.forEach(r => exportRows.push({ label: `${s.title} · ${r.label}`, bb: r.m > r.np ? Math.round(r.bb * 10) / 10 : 'no BB price' }));
    totals.push(`${s.title} ${priced ? (Math.round(S.bb * 10) / 10).toFixed(1) + ' BB' : 'no BB price'}`); // one total per section, never summed
    const cost = (r) => (r.m > r.np ? `${r.bb.toFixed(1)} BB${r.np ? ` + ${r.np} unpriced` : ''}` : 'no BB price');
    return `<div class="sec-h">${s.title}</div>
      ${s.key === 'club-table' ? recon() : ''}<div class="f-line dim">${S.n} graded decisions, ${S.m} mistake${S.m === 1 ? '' : 's'}${priced ? `; ${S.bb.toFixed(1)} big blinds lost on the ${priced} priced, ${(Math.round(1000 * S.bb / S.n) / 10).toFixed(1)} per 100 graded decisions` : ''}${S.np ? `; ${S.np} mistake${S.np > 1 ? 's have' : ' has'} no BB price` : ''}</div>
      ${bad.map(r => `<div class="f-line rp-bar"><span>${r.label} · ${r.m} of ${r.n} wrong</span><b class="${r.m > r.np ? '' : 'dim'}">${cost(r)}</b>${r.m > r.np ? `<i style="width:${Math.max(4, 100 * r.bb / max).toFixed(0)}%"></i>` : ''}</div>`).join('')}
      ${clean ? `<div class="f-line dim">${clean} other spot${clean > 1 ? 's' : ''}: no mistake</div>` : ''}
      <div class="f-line f-total">Total ${priced ? `${S.bb.toFixed(1)} BB` : 'no BB price'}</div>`;
  }).join('');
  const ungraded = items.filter(x => AH.gradeOf(x.d).ungraded).length, likely = items.filter(x => AH.likelyMistake(x.d)).length;
  shown.kind = 'report'; shown.title = 'leak report by table, position and street'; shown.rows = exportRows; shown.total = totals.join('; ');
  openPanel('Report', `<div class="feat" data-feature="report">
    <p class="f-lead">Your own decisions at both tables (${items.length}${all.length > items.length ? `; ${all.length - items.length} assisted left out` : ''}). vs this table and Balanced are separate records and are never added together.${ungraded ? ` ${ungraded} decision${ungraded > 1 ? 's were' : ' was'} not graded (estimate only).` : ''}</p>
    ${secHTML || '<p class="dim">None of your decisions has a grade yet (estimates only).</p>'}
    ${likely ? `<div class="sec-h">Not graded · likely mistakes vs price</div><div class="f-line" data-likely-count="${likely}">${likely} ungraded decision${likely > 1 ? 's' : ''} called or raised where Balanced folds 90% or more and your equity was under half the price. Likely mistakes; no BB price is claimed and they stay out of both records above.</div>` : ''}
    <button class="btn wide f-btn" data-go="export">Export this report</button></div>`);
  ctx.panelView().querySelector('[data-go="export"]').addEventListener('click', () => import('./library.js').then(m => m.openExport(ctx)));
}
