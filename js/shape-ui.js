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
  ['sdBB100', 'From hands played to the end', 'What those hands won or lost you overall.', v => `${sign(v)} BB`, 'hands', 'per 100 of all your hands'],
  ['nsdBB100', 'From hands that ended early', 'What hands won or lost without showing cards.', v => `${sign(v)} BB`, 'hands', 'per 100 of all your hands'],
  ['bb100', 'Together', 'The two lines above, added up.', v => `${sign(v)} BB`, 'hands', 'per 100 of all your hands'],
];
// the three money rows count every hand with a known result (the ledger's), so they never name the "you have N so far" card: it counts only the hands that count
const MONEY = new Set(['sdBB100', 'nsdBB100', 'bb100']);
const rangeText = (r) => (!r ? '' : r.hi == null ? `most winning players: ${r.lo}${r.unit} or more` : `most winning players: ${r.lo} to ${r.hi}${r.unit}`);

export function shapeBlockHTML(hands) {
  const S = shape(hands);
  if (!S.hands) return '';
  const flags = S.flags.map(f => `<div class="shp-flag" data-shape-flag="${f.id}"><b>${esc(f.text)}</b><span>${esc(f.detail)}</span><span class="shp-next" data-shape-next>Next time: ${esc(f.next)}</span></div>`).join('');
  // a number shows as a row once it has met its floor; the rest are one short card naming the nearest one, never a wall of rows
  const soon = [];
  const rows = ROWS.map(([k, label, mean, fmt, what, per]) => {
    const n = S.numbers[k], ok = n.enough && n.value != null;
    if (!ok) { if (!MONEY.has(k) && n.floor > n.n) soon.push({ k, n: n.n, floor: n.floor, what }); return ''; }
    const sub = rangeText(n.range);
    return `<div class="shp-row" data-shape-num="${k}" data-n="${n.n}"><div class="shp-k"><span>${label}</span><small>${mean}</small></div><div class="shp-v"><b>${fmt(n.value)}</b>${per ? `<small>${per}</small>` : ''}</div>${sub ? `<small class="shp-r" data-shape-range>${sub}</small>` : ''}</div>`;
  }).join('');
  soon.sort((a, b) => b.n / b.floor - a.n / a.floor);
  const nx = soon[0];
  const soonHTML = nx ? `<div class="shp-soon" data-shape-soon data-next-num="${nx.k}">${rows ? 'More numbers show' : 'Your numbers show here'} after ${nx.floor} ${nx.what}${rows ? '' : ' at the ClubWPT table'}. You have ${nx.n} so far.</div>` : '';
  const helped = S.counts.helped, unk = S.counts.unknown;
  // B2 (leaks3): hands played with the coach's pick on screen never count (same words as the Home notice, v63). When that is why
  // the numbers are short (the card above is showing), say so, so a player with the coach on always knows where his hands went.
  const helpedHTML = nx && helped ? `<p class="shp-helped" data-shape-helped>${helped} of your last ${S.hands} hands didn't count: the coach's pick was on screen.</p>` : '';
  const note = `Your last ${S.hands} ClubWPT hand${S.hands === 1 ? '' : 's'} · your own choices only${helped || unk ? ` · ${S.counts.counted} counted` : ''}${helped && !helpedHTML ? ` · ${helped} played with the coach on are left out` : ''}${unk ? ` · ${unk} older hand${unk === 1 ? '' : 's'} not counted (ending unknown)` : ''}`;
  return `<div class="shp" data-shape><div class="sec-h">How you play overall</div>${flags ? `<div class="shp-flags">${flags}</div>` : ''}${rows ? `<div class="shp-rows">${rows}</div>` : ''}${soonHTML}${helpedHTML}<p class="shp-note small dim">${note}</p></div>`;
}
