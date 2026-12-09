// Two labelled answers at the ClubWPT table (run 7, VAL-ANS-002/003/006). Pure: no DOM reads, node-importable.
//   "vs this table" = best answer against the table's regulars, callers and fish (green pick)
//   "Balanced"      = the equilibrium answer (white pick)
// A mix is an array of { t: 'f'|'c'|'r', label, freq }.
import { diffLine } from './reason.js';

export const NO_TABLE = 'Balanced — no table answer here yet';
export const AGREE_PTS = 10; // the biggest gap between the two answers must reach this many points to count as a difference

const sumBy = (mix, t) => mix.filter(m => m.t === t).reduce((a, m) => a + m.freq, 0);
export const buckets = (mix) => ({ raise: sumBy(mix, 'r'), call: sumBy(mix, 'c'), fold: sumBy(mix, 'f') });

// The action that changes most from Balanced to this table, and which way. null = the two agree.
export function diffDir(tbl, bal) {
  const a = buckets(tbl), b = buckets(bal);
  let best = null;
  for (const k of ['raise', 'call', 'fold']) {
    const d = (a[k] - b[k]) * 100;
    if (Math.abs(d) >= AGREE_PTS && (!best || Math.abs(d) > Math.abs(best.pts))) best = { act: k, pts: d };
  }
  return best ? { dir: (best.pts > 0 ? 'more-' : 'less-') + best.act, act: best.act, pts: best.pts } : null;
}

// HEAL W2-DECIDER B-204: the line states the difference; it is not blamed on the pool by default (the preflop panel's exploitReason
// adds the measured cause when it has one). "Both answers agree here." only when the action AND the size agree (reason.js diffLine).
const VERB = { raise: 'raises or bets', call: 'calls or checks', fold: 'folds' };
export function whyDiff(tbl, bal) {
  const d = diffDir(tbl, bal);
  if (!d) { const L = diffLine(tbl, bal); return { dir: 'same', text: L.text, sub: L.dir }; }
  const a = Math.round(buckets(tbl)[d.act] * 100), b = Math.round(buckets(bal)[d.act] * 100);
  return { dir: d.dir, text: `The two answers differ: the table answer ${VERB[d.act]} ${d.pts > 0 ? 'more' : 'less'} often than Balanced (${a}% vs ${b}% of the time). The table answer is built for loose players; Balanced is built for anyone.` };
}
export const whyDiffHTML = (tbl, bal) => { const w = whyDiff(tbl, bal); return `<p class="why-diff" data-why-diff data-dir="${w.dir}">${w.text}</p>`; };

const BAR = { r: '#b48cff', c: '#6aa8ff', f: '#8a8a92' }; // HEAL W2-DECIDER B-224: red only for Mistake
const topOf = (mix) => mix.reduce((a, m) => (m.freq > a.freq ? m : a), mix[0]);
const rowsHTML = (mix, pickLabel, isTable) => `<div class="mixrows">${mix.filter(m => m.freq >= 0.005).sort((a, b) => b.freq - a.freq).map(m => {
  const isPick = pickLabel && m.label === pickLabel;
  const cls = isTable && isPick ? ' pick' : '';
  return `<div class="mixrow${cls}"><span${!isTable && isPick ? ' data-pick' : ''}>${m.label}</span><i><b style="width:${Math.round(m.freq * 100)}%;background:${BAR[m.t]}"></b></i><em>${Math.round(m.freq * 100)}%</em></div>`;
}).join('')}</div>`;

// The two blocks. sp = { mix (the answer he is graded on: table when tbl), tbl (table mix | null), bal (Balanced mix),
// estimateSpot }. When no table answer exists the table block says so and the Balanced block carries the label.
export function answerBlocksHTML(sp, opts = {}) {
  const bal = sp.bal || sp.mix;
  const balPick = topOf(bal).label;
  const est = sp.estimateSpot ? ' <em data-estimate>estimate</em>' : '';
  if (sp.tbl) {
    const pickLabel = sp.pick ? sp.pick.label : topOf(sp.tbl).label;
    return `<div data-answer="table" class="ans-block"><h5 class="ans-lab">vs this table${est}</h5>${rowsHTML(sp.tbl, pickLabel, true)}</div>`
      + `<div data-answer="balanced" class="ans-block"><h5 class="ans-lab">Balanced</h5>${rowsHTML(bal, balPick, false)}</div>`
      + (opts.why === false ? '' : whyDiffHTML(sp.tbl, bal));
  }
  const pick = sp.pick ? sp.pick.label : topOf(sp.mix || bal).label;
  return `<div data-answer="table" class="ans-block" data-fallback><h5 class="ans-lab">${sp.n === 7 ? 'vs this table: not solved for 7 players yet, showing Balanced' : 'vs this table: none yet, showing Balanced'}</h5>${rowsHTML(sp.mix || bal, pick, true)}</div>`
    + `<div data-answer="balanced" class="ans-block"><h5 class="ans-lab">Balanced${est}</h5>${rowsHTML(bal, balPick, false)}</div>`
    + (opts.why === false ? '' : '<p class="why-diff" data-why-diff data-dir="same">No table answer here yet, so there is nothing to compare.</p>');
}

export const answerKindOf = (sp) => (sp.tbl ? 'table' : sp.estimate || sp.estimateSpot ? 'estimate' : 'balanced-fallback');
