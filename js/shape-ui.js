// shape-ui.js: the "How you play overall" block on the ClubWPT leaks screen (gauge v11-leaks S4). Pure strings from shape.js.
// Flags first (only those that fire), then the numbers: each with a unit and a short plain meaning; a published range shows
// only as small secondary text ("most winning players: X to Y"), never as a grade and never coloured.
import { shape } from './shape.js';

const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sign = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v);
// key, label, meaning (5 to 10 words), value -> text with its unit, what the floor counts
export const ROWS = [
  ['wtsd', 'Went to showdown', 'Flops you saw and then played to the end.', v => `${v}%`, 'flops seen'],
  ['wsd', 'Won at showdown', 'Hands you played to the end and won.', v => `${v}%`, 'hands played to the end'],
  ['wwsf', 'Won after the flop', 'Flops you saw where you won the pot.', v => `${v}%`, 'flops seen'],
  ['potsWon', 'Pots won', 'Hands you did not fold early, and won.', v => `${v}%`, 'hands played'],
  ['avgWon', 'Average win', 'What you gain in a hand you win.', v => `+${v} BB`, 'hands won'],
  ['avgLost', 'Average loss', 'What you lose in a hand you lose.', v => `−${v} BB`, 'hands lost'],
  ['aggression', 'Bets and raises per call', 'After the flop. Higher means more betting, less calling.', v => `${v} per call`, 'bets, raises and calls'],
  ['sdBB100', 'Result when cards were shown', 'Money won or lost in hands played to the end.', v => `${sign(v)} BB`, 'hands', 'per 100 hands'],
  ['nsdBB100', 'Result when someone folded', 'Money won or lost in hands that ended early.', v => `${sign(v)} BB`, 'hands', 'per 100 hands'],
];
const rangeText = (r) => (!r ? '' : r.hi == null ? `most winning players: ${r.lo}${r.unit} or more` : `most winning players: ${r.lo} to ${r.hi}${r.unit}`);

export function shapeBlockHTML(hands) {
  const S = shape(hands);
  if (!S.hands) return '';
  const flags = S.flags.map(f => `<div class="shp-flag" data-shape-flag="${f.id}"><b>${esc(f.text)}</b><span>${esc(f.detail)}</span></div>`).join('');
  const rows = ROWS.map(([k, label, mean, fmt, what, per]) => {
    const n = S.numbers[k], ok = n.enough && n.value != null;
    const val = ok ? fmt(n.value) : 'too few hands';
    const sub = ok ? rangeText(n.range) : `${n.n} of ${n.floor} ${what} so far`;
    return `<div class="shp-row" data-shape-num="${k}" data-n="${n.n}" data-enough="${ok ? 1 : 0}"><div class="shp-k"><span>${label}</span><small>${mean}</small></div><div class="shp-v"><b>${val}</b>${ok && per ? `<small>${per}</small>` : ''}</div>${sub ? `<small class="shp-r"${ok ? ' data-shape-range' : ' data-shape-floor'}>${sub}</small>` : ''}</div>`;
  }).join('');
  const helped = S.counts.helped, unk = S.counts.unknown;
  const note = `Your last ${S.hands} ClubWPT hand${S.hands === 1 ? '' : 's'} · your own choices only${helped ? ` · ${helped} played with the coach on are left out` : ''}${unk ? ` · ${unk} older hand${unk === 1 ? '' : 's'} not counted (ending unknown)` : ''}`;
  return `<div class="shp" data-shape><div class="sec-h">How you play overall</div>${flags ? `<div class="shp-flags">${flags}</div>` : ''}<div class="shp-rows">${rows}</div><p class="shp-note small dim">${note}</p></div>`;
}
