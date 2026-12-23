// "Am I winning?" (SPEC Phase B #9) + The Mimic (Taste-Team round 3, I-247). Gauge: tools/score/v16-winrate/claims.md (frozen first).
// data/winrate.json (tools/winrate/mimic.js, PC overnight): w0 = BB/100 hands for a steady regular at the ClubWPT 8-max table who
// plays the seven priced spots by the rule; cost[id] = BB/100 hands that always making that spot's mistake costs (paired seeds).
// His copy makes each mistake at his measured rate p (latest window of his own table decisions, pc-club-post-v1), so
//   estimate = w0 - sum p[id] * cost[id]
// with a 95% range from w0's and each cost's range and each p's (Wilson). A spot with under MIN_N chances counts as not measured:
// p = 0.5 with the whole 0-1 range. Pure: no DOM, no storage (node-importable). Never feeds the Table Rating or the Balanced record.
export const MIN_N = 10, MIN_HANDS = 1000000;
const Z = 1.96;
const r1 = (x) => Math.round(x * 10) / 10;
// Wilson 95% interval for k of n
export function wilson(k, n) {
  if (!n) return { p: 0.5, lo: 0, hi: 1 };
  const p = k / n, d = 1 + Z * Z / n, c = (p + Z * Z / (2 * n)) / d, h = (Z * Math.sqrt(p * (1 - p) / n + Z * Z / (4 * n * n))) / d;
  return { p, lo: Math.max(0, c - h), hi: Math.min(1, c + h) };
}
// misses in his latest window of one leak id: seq '1' right, '0' mistake (js/club-post.js)
export function rateOf(L) {
  if (!L || !L.n) return { n: 0, k: 0 };
  const s = L.seq ? (L.n <= (L.seq.l || '').length ? L.seq.l : (L.seq.f || '') + (L.seq.l || '')) : '';
  if (s.length) return { n: s.length, k: [...s].filter(c => c === '0').length };
  return { n: L.n, k: L.m || 0 };
}
// doc = data/winrate.json, ids = pc-club-post-v1 .ids, names = {id: plain spot name}
export function estimate(doc, ids = {}, names = (doc && doc.names) || {}) {
  if (!doc || !doc.w0 || !doc.cost || !(doc.hands >= MIN_HANDS)) return null; // a short run is noise (20k hands: ±35 BB/100)
  let est = doc.w0.bb100, v = (doc.w0.ci95 / Z) ** 2, measured = 0;
  const rows = [];
  for (const [id, c] of Object.entries(doc.cost)) {
    const { n, k } = rateOf(ids[id]), ok = n >= MIN_N;
    const w = ok ? wilson(k, n) : { p: 0.5, lo: 0, hi: 1 };
    const sp = ok ? (w.hi - w.lo) / (2 * Z) : Math.sqrt(1 / 12); // not measured: uniform on 0-1
    const sc = c.ci95 / Z;
    est -= w.p * c.bb100;
    v += (c.bb100 * sp) ** 2 + (w.p * sc) ** 2;
    if (ok) measured++;
    rows.push({ id, name: names[id] || id, n, measured: ok, miss: ok ? w.p : null, worth: r1(w.p * c.bb100), worthLo: r1(Math.max(0, w.lo * (c.bb100 - c.ci95))), worthHi: r1(w.hi * (c.bb100 + c.ci95)) });
  }
  const h = Z * Math.sqrt(v);
  rows.sort((a, b) => b.worth - a.worth);
  const fix = rows.find(r => r.measured && r.worth >= 0.5) || null; // his biggest measured fix, in BB per 100 hands
  return { est: r1(est), lo: r1(est - h), hi: r1(est + h), measured, spots: rows.length, rows, fix, hands: doc.hands, built: doc.built };
}
const sgn = (x) => (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x).toFixed(1);
// the Progress card. Levi's round-3 direction: the fix's worth comes before any raw BB per 100.
export function cardHTML(e, esc = (s) => String(s)) {
  if (!e) return '';
  const verdict = !e.measured ? 'Too early to say' /* 0 spots measured: the number is the regular's, not his */ : e.lo > 0 ? 'Winning' : e.hi < 0 ? 'Losing' : 'Too early to say';
  const fix = e.fix ? `<div class="pg-head" data-wr-fix="${e.fix.id}"><span>Your biggest fix</span><b>+${e.fix.worth.toFixed(1)} BB</b></div>
  <p class="small"><b>${esc(e.fix.name)}.</b> Getting it right every time is worth about +${e.fix.worth.toFixed(1)} BB per 100 hands.</p>`
    : `<div class="pg-head" data-wr-fix=""><span>Your biggest fix</span><b>soon</b></div><p class="small dim">After ${MIN_N} chances in a spot at the loose table, your copy learns how you play it.</p>`;
  return `<div class="pg pg-club" data-am-winning data-wr-est="${e.est}" data-wr-lo="${e.lo}" data-wr-hi="${e.hi}" data-wr-measured="${e.measured}">
  <h4 class="pg-sec">The answer, luck taken out · vs this table</h4>
  <div class="pg-row">${fix}
  <p class="small wr-line" data-wr-line><b>${verdict}.</b> Playing like you do now, a long run would come out near <b>${sgn(e.est)} BB</b> per 100 hands (could be anywhere from ${sgn(e.lo)} to ${sgn(e.hi)}).</p>
  <p class="dim small" data-wr-how>A model estimate, vs this table: a copy of you that plays like a steady regular, except in ${e.spots} spots we price, where it makes your mistakes as often as you do (${e.measured} of ${e.spots} measured so far). Never part of your Table Rating.</p></div>
</div>`;
}
