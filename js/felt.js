// The practice spot as a hand at a real table (Levi 2026-12-22: "these spots should feel like poker... press a back button to reverse
// through the key moments"). Pure: builds the hand from the stored spot (_spot.history), no DOM, no grading, no engine.
//   framesOf(sp)          -> [{ street, board, pot, bets, folded, acts, actor, text }]  one per key moment (folds and checks are grouped)
//   feltHTML(sp, i, o)    -> the table at moment i
//   streetsOf(sp, frames) -> [{ street, text, at }]  one short line per street (tap = jump there)
// Amounts in history are street totals in chips (10 = 1 BB). Reads are the ones the spot is priced on; showing them grades nothing.
import { faceStyle, NAMES as FACE_NAMES } from './faces.js';
import { RIVALS, FACE, TYPE_CLS } from './road.js';
import { readOne, unsureWords, UNSURE_AT } from './drill-reads.js';
const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SI = { s: 0, h: 1, d: 2, c: 3 }; /* card classes are s-0..s-3 everywhere: css/style.css colours suits by them */
const SG = { s: '♠', h: '♥', d: '♦', c: '♣' };
const POS8 = ['BTN', 'SB', 'BB', 'UTG', 'UTG+1', 'MP', 'HJ', 'CO'];
const POSN = { 2: ['BTN', 'BB'], 3: POS8.slice(0, 3), 4: ['BTN', 'SB', 'BB', 'CO'], 5: ['BTN', 'SB', 'BB', 'UTG', 'CO'], 6: ['BTN', 'SB', 'BB', 'UTG', 'MP', 'CO'], 7: ['BTN', 'SB', 'BB', 'UTG', 'MP', 'HJ', 'CO'], 8: POS8 };
const NB = { preflop: 0, flop: 3, turn: 4, river: 5 };
export const STREET_NAME = { preflop: 'Preflop', flop: 'Flop', turn: 'Turn', river: 'River' };
export const n1 = (x) => String(+(+x).toFixed(1));
export const hasHand = (sp) => !!(sp && sp._spot && Array.isArray(sp._spot.history) && sp._spot.history.length && sp._spot.nSeats);
export const posOf = (S, seat) => (POSN[S.nSeats] || POS8)[(seat - S.button + S.nSeats) % S.nSeats];
const WHO = (S, seat) => (seat === S.heroSeat ? 'You' : posOf(S, seat));
const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);

/* a size as % of the pot, the live table's rule (js/engine.js betPct): raise-by over the pot after calling */
export const sizePct = (to, cur, pot, toCall) => Math.round(100 * (to - cur) / Math.max(1e-9, pot + toCall));

export function framesOf(sp) {
  const S = sp._spot, bb = S.bb, n = S.nSeats, out = [];
  let street = 'preflop', dead = 0, cur = bb, bets = { [(S.button + 1) % n]: S.sb, [(S.button + 2) % n]: bb }, folded = [], acts = {}, pcts = {}, group = null;
  /* an opponent with nothing behind is all-in on his last chips-in move */
  const shove = {}; S.history.forEach((a, k) => { if (S.stacks && S.stacks[a.seat] === 0 && (a.type === 'call' || a.type === 'raise')) shove[a.seat] = k; });
  const sum = () => Object.values(bets).reduce((a, x) => a + x, 0);
  const push = (actor, text) => out.push({ street, nBoard: NB[street], pot: (dead + sum()) / bb, bets: Object.fromEntries(Object.entries(bets).map(([k, v]) => [k, v / bb])), folded: folded.slice(), acts: { ...acts }, pcts: { ...pcts }, actor, text });
  const flush = () => { if (!group) return; const g = group; group = null; const you = g.who.length === 1 && g.who[0] === 'You'; push(g.last, `${list(g.who)} ${g.type === 'check' ? (g.who.length > 1 || you ? 'check' : 'checks') : (g.who.length > 1 || you ? 'fold' : 'folds')}`); };
  const deal = (to) => { flush(); dead += sum(); bets = {}; acts = {}; pcts = {}; cur = 0; street = to; push(null, `${STREET_NAME[to]} dealt`); };
  push(null, 'Cards dealt');
  for (const [k, a] of S.history.entries()) {
    if (a.street !== street) deal(a.street);
    const who = WHO(S, a.seat);
    if (a.type === 'fold' || a.type === 'check') {
      if (group && group.type !== a.type) flush();
      if (a.type === 'fold') { folded.push(a.seat); acts[a.seat] = null; } else acts[a.seat] = 'Check';
      group = group || { type: a.type, who: [], last: a.seat }; group.who.push(who); group.last = a.seat; continue;
    }
    flush();
    const v = n1(a.amount / bb), me = who === 'You', all = shove[a.seat] === k, tail = all ? ', all-in' : '';
    if (a.type === 'call') { const limp = street === 'preflop' && cur === bb; acts[a.seat] = all ? 'All-in' : limp ? 'Limp' : 'Call'; pcts[a.seat] = null; bets[a.seat] = a.amount; push(a.seat, `${who} ${limp ? (me ? 'limp in' : 'limps in') : `${me ? 'call' : 'calls'} ${v}`}${tail}`); }
    else { const bet = cur === 0; acts[a.seat] = all ? 'All-in' : bet ? 'Bet' : 'Raise'; pcts[a.seat] = all ? null : sizePct(a.amount, cur, dead + sum(), cur - (bets[a.seat] || 0)); bets[a.seat] = a.amount; cur = a.amount; push(a.seat, `${who} ${bet ? `${me ? 'bet' : 'bets'} ${v}` : `${me ? 'raise' : 'raises'} to ${v}`}${tail}`); }
  }
  flush();
  if (street !== sp.street) deal(sp.street);
  return out;
}
// one line per street: what mattered there
export function streetsOf(sp, frames = framesOf(sp)) {
  const S = sp._spot, out = [];
  for (const st of ['preflop', 'flop', 'turn', 'river']) {
    const at = frames.map(f => f.street).lastIndexOf(st); if (at < 0) continue;
    const H = S.history.filter(a => a.street === st), ag = H.filter(a => a.type === 'raise').pop();
    const w = ag ? WHO(S, ag.seat) : '', me = w === 'You', first = ag && st !== 'preflop' && H.filter(a => a.type === 'raise').length === 1;
    const calls = ag ? H.slice(H.indexOf(ag) + 1).filter(a => a.type === 'call') : H.filter(a => a.type === 'call');
    const text = ag ? `${w} ${first ? (me ? 'bet' : 'bets') : (me ? 'raise' : 'raises')}` : st === 'preflop' ? `${calls.length} limp${calls.length === 1 ? 's' : ''}` : H.length ? 'Checked' : 'New card';
    out.push({ street: st, text, sub: ag ? `${n1(ag.amount / S.bb)} BB` : '', at });
  }
  return out;
}

// seats: k = 1..n-1 clockwise from his left; [x %, y %] of the table box, and which way the chip sits
const L = 'r', R = 'l';
const SPOTS = { 1: [[50, 11, 'b']], 2: [[27, 12, 'b'], [73, 12, 'b']], 3: [[10, 38, L], [50, 11, 'b'], [90, 38, R]], 4: [[10, 73, L], [30, 12, 'b'], [70, 12, 'b'], [90, 73, R]],
  5: [[10, 73, L], [10, 37, L], [50, 11, 'b'], [90, 37, R], [90, 73, R]], 6: [[10, 73, L], [10, 37, L], [35, 11, 'b'], [65, 11, 'b'], [90, 37, R], [90, 73, R]],
  7: [[10, 73, L], [10, 37, L], [28, 11, 'b'], [50, 11, 'b'], [72, 11, 'b'], [90, 37, R], [90, 73, R]] };
const TYPE_OF = { maniac: 'bea', fish: 'al', bigfish: 'al', casual: 'sam', nit: 'carl', reg: 'kim' };
const TYPE_SHORT = { maniac: 'Maniac', fish: 'Station', bigfish: 'Station', casual: 'Casual', nit: 'Nit', reg: 'Regular' };
// who sits where: the first player of each type is that type's rival (his face says how he plays); the rest get a regular's face
export function castOf(sp) {
  const S = sp._spot, used = new Set(), cast = {}, pool = FACE_NAMES.filter(n => !n.startsWith('_g'));
  for (let k = 1; k < S.nSeats; k++) {
    const seat = (S.heroSeat + k) % S.nSeats, r = (sp.reads || []).find(x => x.seat === seat), id = r && TYPE_OF[r.arch], rv = id && !used.has(id) ? RIVALS.find(x => x.id === id) : null;
    if (rv) used.add(id);
    cast[seat] = { seat, read: r || null, rival: rv, face: pool[((Number(sp.id) || 0) * 7 + seat * 13) % pool.length], type: r ? TYPE_SHORT[r.arch] : '', cls: r ? TYPE_CLS[TYPE_SHORT[r.arch]] : '', sure: !!(r && r.p >= UNSURE_AT) };
  }
  return cast;
}
export function readText(sp, seat) {
  const r = (sp.reads || []).find(x => x.seat === seat); if (!r) return '';
  return r.p < UNSURE_AT ? unsureWords(r) : `${readOne({ ...r, why: null })}.`;
}
const card = (c, cls = '') => (c ? `<div class="card s-${SI[c[1]]} ${cls}"><span class="rk">${c[0] === 'T' ? '10' : c[0]}</span><span class="st">${SG[c[1]]}</span></div>` : '<div class="card back slot"></div>');
export function feltHTML(sp, i, { frames = framesOf(sp), cast = castOf(sp), handWord = '', now = false } = {}) {
  const S = sp._spot, f = frames[i], prev = frames[i - 1], n = S.nSeats, spots = SPOTS[n - 1] || SPOTS[7];
  const chip = (seat) => { const a = f.acts[seat], b = f.bets[seat], pc = f.pcts[seat]; if (!a && !b) return ''; const hot = seat === f.actor || now;
    return `<span class="fs-chip${a === 'Bet' || a === 'Raise' || a === 'All-in' ? ' agg' : a === 'Check' ? ' chk' : ''}${pc != null ? ' pct' : ''}${hot ? ' pop' : ''}">${a ? `<small>${a}</small>` : ''}${b ? `<b>${n1(b)}</b>` : ''}${pc != null ? `<i>${pc}%</i>` : ''}</span>`; };
  const seats = Array.from({ length: n - 1 }, (_, k) => { const seat = (S.heroSeat + k + 1) % n, c = cast[seat], out = f.folded.includes(seat), [x, y, d] = spots[k], pos = posOf(S, seat);
    const face = c.rival && !out ? `<img src="${FACE(c.rival)}" alt="" decoding="async">` : `<i style="${faceStyle(c.face)}"></i>`;
    return `<button type="button" class="fs-seat d-${d}${y > 60 ? ' low' : ''}${out ? ' out' : ''}${seat === f.actor ? ' act' : ''}${c.cls && !out ? ` rj-${c.cls}` : ''}" style="left:${x}%;top:${y}%" data-seat="${seat}"${out ? ' disabled' : ''} aria-label="${esc(pos)}${out ? ', folded' : c.type ? `, looks like a ${c.type.toLowerCase()}` : ''}">
      <span class="fs-face">${face}<em class="${pos === 'BTN' ? 'dlr' : ''}">${esc(pos)}</em></span>${out || !c.type ? '' : `<span class="fs-type">${c.type}${c.sure ? '' : '?'}</span>`}${out ? '' : chip(seat)}</button>`; }).join('');
  const nb = f.nBoard, was = now ? 0 : prev ? prev.nBoard : 0;
  const board = [0, 1, 2, 3, 4].map(k => (k < nb ? card(sp.board[k], k >= was ? 'deal' : '') : card(null))).join('');
  const stack = S.stacks && S.stacks[S.heroSeat] != null ? n1(S.stacks[S.heroSeat]) : '';
  return `<div class="fs-table" data-felt data-no-gl data-frame="${i}" data-frames="${frames.length}" data-pot="${n1(f.pot)}">
    ${seats}<div class="fs-mid"><span class="fs-pot">Pot <b>${n1(f.pot)}</b> <small>BB</small></span><div class="fs-board">${board}</div></div>
    <div class="fs-hero"><div class="fs-hchip">${chip(S.heroSeat)}</div><div class="fs-cards" data-hero-cards>${sp.hand.map(c => card(c)).join('')}</div>
      <div class="fs-me">${handWord ? `<span>${esc(handWord)}</span>` : ''}<p><b class="${posOf(S, S.heroSeat) === 'BTN' ? 'dlr' : ''}">${posOf(S, S.heroSeat)}</b>${stack ? `<small>${stack} BB left</small>` : ''}</p></div></div></div>`;
}
export function ribbonHTML(sp, i, frames, streets) {
  const last = i === frames.length - 1, f = frames[i];
  return `<div class="fs-rib" data-ribbon><button type="button" class="fs-step" data-step="-1" aria-label="Back one move"${i === 0 ? ' disabled' : ''}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
    ${last ? `<div class="fs-sts">${streets.map(s => `<button type="button" class="fs-st${s.street === sp.street ? ' on' : ''}" data-jump="${s.at}"><small>${STREET_NAME[s.street]}</small><b>${esc(s.text)}</b>${s.sub ? `<i>${esc(s.sub)}</i>` : ''}</button>`).join('')}</div>`
      : `<div class="fs-say" aria-live="polite"><small>${STREET_NAME[f.street]}</small><b>${esc(f.text)}</b></div><button type="button" class="fs-now" data-jump="${frames.length - 1}">Now</button>`}
    ${last ? '' : `<button type="button" class="fs-step" data-step="1" aria-label="Forward one move"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>`}</div>`;
}
// short answer buttons, like the table's: the word, then the amount
export function optHTML(o, need = null, sp = null) {
  const [k, v] = String(o.key).split(':'), word = { fold: 'Fold', check: 'Check', call: 'Call', bet: 'Bet', raise: 'Raise' }[k];
  if (!word) return esc(o.label);
  const amt = v != null ? n1(v) : k === 'call' ? ((/([\d.]+)/.exec(o.label) || [])[1] || '') : '';
  const cur = sp && sp._spot ? sp._spot.currentBet / sp._spot.bb : null, pct = v != null && cur != null && (k === 'bet' || k === 'raise') ? sizePct(+v, cur, sp.pot, sp.toCall || 0) : null;
  return `<span class="fo-w">${/all.?in/i.test(o.label) ? 'All-in' : word}${amt ? ` <b>${amt}</b>` : ''}</span>${k === 'call' && need != null ? `<small>need ${need}%</small>` : pct != null ? `<small>${pct}% pot</small>` : ''}`;
}
