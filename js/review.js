// Hand-history review against the solver (data-feature="review").
// Each decision: the solver line (mix) and the BB cost of the action taken (0 when it is the top action).
import { strategyAt } from './coach.js';
import { scenarios, walk } from './drills.js';
import { classes } from './library.js';
import * as AH from './all-hands.js';

const NAME = { f: 'Fold', c: 'Call', r: 'Raise' };
export const mixLine = (mix) => mix.filter(m => m.freq >= 0.005).map(m => `${NAME[m.t] || m.t} ${Math.round(m.freq * 100)}%`).join('  ');

// cost in BB of the action taken, from the solution's option values when stored. Without values there is no BB price
// (B-046 c): cost is null and gap is the frequency gap (0-1), which is never shown as BB.
export function decisionCost(rec) {
  const by = {}; rec.mix.forEach(m => { by[m.t] = (by[m.t] || 0) + m.freq; });
  const top = Object.keys(by).reduce((a, b) => (by[b] > by[a] ? b : a));
  if (rec.chosen === top) return { cost: 0, top, approx: false };
  if (rec.values && rec.values.length) {
    const best = Math.max(...rec.values);
    const mine = rec.mix.map((m, i) => ({ m, v: rec.values[i] })).filter(x => x.m.t === rec.chosen).map(x => x.v);
    return { cost: Math.round(Math.max(0, best - (mine.length ? Math.max(...mine) : Math.min(...rec.values))) * 10) / 10, top, approx: false };
  }
  return { cost: null, top, approx: true, gap: Math.max(0, by[top] - (by[rec.chosen] || 0)) };
}

// both hand stores (6-max and ClubWPT, js/all-hands.js), oldest first; H is kept in the signature for old callers
export function storedDecisions(H, { own = false } = {}) { return AH.decisions({ own }); }

// Worked examples from the shipped solution when there are no stored hands yet.
export function demoDecisions(S, n) {
  if (!S || !S.strat) return [];
  const firsts = scenarios(n).filter(x => x.type === 'first');
  const out = [];
  [['AA', firsts[0]], ['72o', firsts[Math.min(3, firsts.length - 1)]]].forEach(([name, sc]) => {
    const node = walk(n, sc); if (!node) return;
    const p = strategyAt(S.strat, node, classes()[name]);
    const mix = node.acts.map((a, i) => ({ t: a.t, freq: p[i] }));
    const top = mix.reduce((a, b) => (b.freq > a.freq ? b : a));
    const worst = mix.reduce((a, b) => (b.freq < a.freq ? b : a));
    out.push({ hand: { no: 'sample', pos: sc.label.split(' ')[0] }, d: { street: 'preflop', mix, chosen: name === 'AA' ? top.t : worst.t, label: name } });
  });
  return out;
}

const tag = (hand) => (AH.isClubHand(hand) ? 'ClubWPT' : '6-max');
const head = (hand, d) => `<div class="rv-h"><b>Hand ${hand.no}</b><span>${tag(hand)} · ${hand.pos || ''} ${d.street} ${d.label || d.hand || ''}</span></div>`;
// one decision, its grades kept apart: vs this table (pool model) and Balanced (the solver's equilibrium)
function gradeLines(d) {
  const g = AH.gradeOf(d), out = [];
  if (g.table) out.push(`<div><em class="alab">vs this table</em> <span class="grade ${g.table.cls}">${g.table.word}</span> ${d.br ? `pick ${d.br.pickLabel || d.br.pick}, you ${d.br.chosenLabel || AH.actionText(d)}` : d.pool && d.pool.pick ? `pick ${d.pool.pick}` : ''}</div>`);
  if (g.balanced) out.push(`<div><em class="alab">Balanced</em> <span class="grade ${g.balanced.cls}">${g.balanced.word}</span> ${mixLine(d.mix)}</div>`);
  if (g.likely) out.push(`<div class="rv-flag">${AH.likelyHTML(d)} ${AH.likelyText(d)}</div>`);
  else if (g.ungraded) out.push(`<div class="dim"><em class="alab">Not graded</em> ${d.mode === 'clubwpt' && d.street !== 'preflop' ? 'no table answer was ready' : 'graded only against an estimate'}. Balanced estimate: ${mixLine(d.mix)}</div>`);
  return out.join('');
}

export async function openReview(ctx) {
  const { strategies, loadStrategy, openPanel } = ctx;
  const all = AH.decisions(), own = AH.decisions({ own: true });
  if (!all.length) { // no stored decision in either table: say so, then two worked samples from the solution
    const n = ctx.seats || 6;
    if (!strategies[n] || strategies[n] === 'loading') { await loadStrategy(n); for (let i = 0; i < 80 && strategies[n] === 'loading'; i++) await new Promise(r => setTimeout(r, 100)); }
    const items = demoDecisions(strategies[n], n).map(x => ({ ...x, c: decisionCost(x.d) }));
    const card = ({ d, c }) => `<div class="f-card rv-miss"><div class="rv-h"><b>Sample</b><span>${d.street} ${d.label}</span></div><div>You chose ${NAME[d.chosen]}. Solver: ${mixLine(d.mix)}</div><div class="f-cost">${c.cost === 0 ? 'Matches the top action' : `The solver's top action is ${NAME[c.top]}; it plays yours ${Math.round(100 * d.mix.filter(m => m.t === d.chosen).reduce((x, m) => x + m.freq, 0))}% of the time (no BB price)`}</div></div>`;
    return openPanel('Hand review', `<div class="feat" data-feature="review" data-sample><p class="f-lead">Sample: you have no stored hands at either table yet, so these are two worked decisions from the solution. Play hands and your own decisions replace them.</p>${items.map(card).join('')}</div>`);
  }
  if (!own.length) return openPanel('Hand review', `<div class="feat" data-feature="review"><p class="f-lead">All ${all.length} of your stored decisions were assisted (the coach's pick was on screen before you acted), so there is nothing of your own to review yet. Turn the coach to "after I act" and play a few hands.</p></div>`);
  const items = own.slice(-30).reverse().map(x => ({ ...x, g: AH.gradeOf(x.d) }));
  // B-046 c: the price only where a real BB value exists (table answer lossBB, solver option values), "no BB price" otherwise
  const card = ({ hand, d }) => { const c = AH.costOf(d), g = AH.gradeOf(d);
    // READING R2/R5: a table-graded miss reads like the spot card: verdict + cost first, then his move beside the right one
    if (d.br && g.table && c.bb != null) {
      const big = c.bb >= 3, low = (x) => String(x || '').toLowerCase();
      return `<div class="f-card rv-miss rv-sc">${head(hand, d)}<div class="rv-verd"><span class="grade ${g.table.cls}">${big ? '✗✗ Big mistake' : `✗ ${g.table.word}`}</span><span class="f-cost">Cost ${AH.bbText(c.bb)}</span><em class="alab">vs this table</em></div>`
        + `<div class="sc-vs rv-vs" data-vs><span>You <strong>${low(d.br.chosenLabel || AH.actionText(d))}</strong></span><span><span class="sc-arrow" aria-hidden="true">→</span> Best <strong class="kw-pick">${low(d.br.pickLabel || d.br.pick)}</strong></span></div></div>`;
    }
    return `<div class="f-card rv-miss">${head(hand, d)}<div>You chose ${AH.actionText(d)}.</div>${gradeLines(d)}
      <div class="f-cost">${c.bb != null ? `Cost ${AH.bbText(c.bb)} (${c.kind === 'table' ? 'vs this table' : 'Balanced'})` : d && AH.likelyMistake(d) ? 'No BB price: not graded' : 'No BB price for this spot'}</div></div>`; };
  const line = ({ hand, d, g }) => `<div class="f-line rv-ok"><b>Hand ${hand.no}</b> ${tag(hand)} · ${hand.pos || ''} ${d.street} · ${AH.actionText(d)} · ${g.ungraded ? 'not graded' : 'fine'}</div>`;
  // B-019: an ungraded estimate flagged "likely mistake vs price" counts with the mistakes (no BB price, so it sorts after the priced ones)
  const miss = items.filter(x => x.g.table?.mistake || x.g.balanced?.mistake || x.g.likely).sort(AH.byCost), ok = items.filter(x => !miss.includes(x));
  const rows = (miss.length ? `<div class="sec-h">Mistakes in these ${items.length}, costliest first · ${miss.length}</div>${miss.map(card).join('')}` : '')
    + (ok.length ? `<details class="rv-oks"${miss.length ? '' : ' open'}><summary>No mistake: ${ok.length}</summary>${ok.map(line).join('')}</details>` : '');
  const asst = all.length - own.length;
  openPanel('Hand review', `<div class="feat" data-feature="review">
    <p class="f-lead">Your last ${items.length} decisions at both tables, newest first.${asst ? ` ${asst} assisted decision${asst > 1 ? 's are' : ' is'} left out.` : ''}</p>${rows}</div>`);
}
