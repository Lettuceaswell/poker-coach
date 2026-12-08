// Read the table (ClubWPT only): after a few orbits, between hands, "Which seat is the <archetype>?" with a confidence.
// Store pc-reads-v1 = array of {t, seat, truth:[seats], hit, conf, archetype}; the pc- prefix puts it in "Back up my play".
// Scored like calibration (hit rate vs stated confidence, bucketed) plus a Brier score. Never used on 6-max.
export const KEY = 'pc-reads-v1';
export const NAMES = { reg: 'Regular', casual: 'Casual', fish: 'Calling station', bigfish: 'Big fish', maniac: 'Maniac' };
export const DEFAULT_ORBITS = 3;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function load(ls = globalThis.localStorage) {
  try { const a = JSON.parse(ls.getItem(KEY)); return Array.isArray(a) ? a : []; } catch { return []; }
}
export function add(entry, ls = globalThis.localStorage) {
  const a = load(ls); a.push(entry);
  try { ls.setItem(KEY, JSON.stringify(a.slice(-500))); } catch { /* no storage */ }
  return entry;
}
// Questions answered this page session ("archetype:seats"): the same lineup never gets the same question twice in one sitting.
const asked = new Set();
export const askedKey = (q) => `${q.archetype}:${q.truth.slice().sort((a, b) => a - b).join(',')}`;
export function markAsked(q, set = asked) { set.add(askedKey(q)); }
// players: game.players; returns {archetype, truth:[player idx], seats, base} or null. Prefers the calling station.
// base = the chance a blind tap is right (answer seats / opponent seats); it is the floor of the confidence slider.
export function pickQuestion(players, handNo = 0, seen = asked) {
  const by = {};
  let seats = 0;
  players.forEach((p, i) => { if (p.isHero) return; seats++; if (p.persona && NAMES[p.persona]) (by[p.persona] ||= []).push(i); });
  const keys = Object.keys(by).filter(k => !seen.has(askedKey({ archetype: k, truth: by[k] })));
  if (!keys.length) return null;
  const archetype = keys.includes('fish') ? 'fish' : keys[handNo % keys.length];
  return { archetype, truth: by[archetype], seats, base: by[archetype].length / Math.max(1, seats) };
}
// lowest confidence the slider offers: the blind-guess rate, rounded down to the 5-point step (never below 5)
export const confFloor = (q) => Math.max(5, Math.floor(100 * (q.base || 1 / 7) / 5) * 5);
export function makeEntry(q, seat, conf, now = Date.now()) {
  const e = { t: now, seat, truth: q.truth.slice(), hit: q.truth.includes(seat), conf: Math.max(1, Math.min(100, Math.round(conf))), archetype: q.archetype };
  if (q.base != null) { e.base = Math.round(q.base * 1000) / 1000; e.seats = q.seats; }
  return e;
}
const BUCKETS = [[1, 49], [50, 69], [70, 84], [85, 100]];
export function stats(reads) {
  const n = reads.length;
  if (!n) return { n: 0, hits: 0, hitRate: 0, avgConf: 0, gap: 0, brier: 0, buckets: [] };
  const hits = reads.filter(r => r.hit).length;
  const hitRate = hits / n, avgConf = reads.reduce((a, r) => a + r.conf, 0) / n / 100;
  const brier = reads.reduce((a, r) => a + (r.conf / 100 - (r.hit ? 1 : 0)) ** 2, 0) / n;
  const buckets = BUCKETS.map(([lo, hi]) => {
    const b = reads.filter(r => r.conf >= lo && r.conf <= hi);
    return { lo, hi, n: b.length, hits: b.filter(r => r.hit).length };
  }).filter(b => b.n);
  return { n, hits, hitRate, avgConf, gap: avgConf - hitRate, brier, buckets };
}
export function progressRow(reads = load()) {
  const s = stats(reads);
  if (!s.n) return '';
  const pc = (x) => Math.round(x * 100);
  const gapTxt = Math.abs(s.gap) < 0.05 ? 'close to what you got right' : s.gap > 0 ? `${pc(s.gap)} points more sure than you were right` : `${pc(-s.gap)} points less sure than you were right`;
  const bk = s.buckets.map(b => `${b.lo}-${b.hi}% sure: right ${b.hits} of ${b.n}`).join('; ');
  return `<p class="small" data-progress-reads data-n="${s.n}" data-hit-rate="${s.hitRate.toFixed(3)}" data-avg-conf="${s.avgConf.toFixed(3)}" data-brier="${s.brier.toFixed(3)}"><b>Reading the ClubWPT table:</b> you picked the right seat ${s.hits} of ${s.n} times; you felt ${pc(s.avgConf)}% sure on average, so you were ${gapTxt}. Brier score ${s.brier.toFixed(2)} (0 is perfect, lower is better). ${bk}.</p>`;
}
// seats: [{i, x, y, side}] in clockwise order from hero's left, x/y = the seat's spot on the real table (percent).
// Levi can't see the table between hands and position names rotate each hand, so the question is a mini table:
// tap where they sit relative to you. Hero sits at the bottom, like the real table.
function miniTable(seats, inner) {
  const spot = (x, y) => `left:${x}%;top:${8 + y * 0.95}%`;
  const opp = seats.map(s => inner(s, spot(s.x, s.y))).join('');
  return `<div class="read-mini" style="position:relative;width:100%;max-width:360px;aspect-ratio:1/1.05;margin:10px auto 18px">
    <div style="position:absolute;left:12%;right:12%;top:17%;bottom:17%;border-radius:50%/50%;background:#0d3b26;border:3px solid #2a5a40"></div>
    <ul style="list-style:none;margin:0;padding:0">${opp}</ul>
    <div class="read-you" style="position:absolute;${spot(50, 86)};transform:translate(-50%,-50%);width:58px;height:58px;border-radius:50%;background:#fff;color:#000;display:flex;align-items:center;justify-content:center;font-weight:700">You</div></div>`;
}
const CIRCLE = 'position:absolute;transform:translate(-50%,-50%);width:64px;height:64px;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0;font-size:12px;line-height:1.15;text-align:center';
export function questionHTML(q, seats) {
  const btns = miniTable(seats, (s, pos) => `<li style="display:contents"><button class="read-seat" data-read-seat="${s.i}" aria-label="${esc(s.side || 'Seat')}" style="${pos};${CIRCLE};background:#222;color:#fff;border:2px solid #666">${esc(s.side || '')}</button></li>`);
  const lo = confFloor(q);
  // no preset confidence: the thumb stays hidden and Lock in stays off until he touches the slider (calibration measures him, not a default)
  return `<div data-read-table><h4>Read the table</h4><p>Which seat is the ${NAMES[q.archetype]}? Tap where they sit, relative to you.</p>
    ${btns}
    <p class="small dim" style="margin-top:14px">How sure are you? <b data-read-confval>touch the slider</b></p>
    <input type="range" class="read-conf untouched" min="${lo}" max="100" value="${Math.round((lo + 100) / 10) * 5}" step="5" data-read-conf aria-label="Confidence">
    <p class="small dim read-ends"><span>${lo}% = a blind guess</span><span>100% = certain</span></p>
    <div class="read-btns"><button class="btn wide primary" data-read-submit disabled>Lock in my read</button>
    <button class="btn wide" data-read-skip>Skip</button></div></div>`;
}
export function revealHTML(entry, seats, personas) {
  const where = (s) => s.side ? `the seat on your ${s.side.toLowerCase()}` : 'that seat';
  const picked = seats.find(s => s.i === entry.seat) || {};
  const rows = miniTable(seats, (s, pos) => {
    const truth = entry.truth.includes(s.i), mine = s.i === entry.seat;
    return `<li style="${pos};${CIRCLE};background:${truth ? '#fff' : '#222'};color:${truth ? '#000' : '#ddd'};border:${mine ? '3px dashed #fff' : '2px solid #666'}">${esc(NAMES[personas[s.i]] || 'Unknown')}${mine ? '<small>your pick</small>' : ''}</li>`;
  });
  return `<div data-read-reveal><h4>${entry.hit ? 'Right' : 'Not this time'}</h4><p>You picked ${esc(where(picked))} at ${entry.conf}% sure. The ${NAMES[entry.archetype]} is the white seat.</p>${rows}<button class="btn wide primary" data-read-done>Back to the table</button></div>`;
}
