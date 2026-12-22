// Table Rating (PHASE-B.md W1-RATE, SPEC "The high score", 2026-12-14). Pure maths + one store; no DOM.
// Glicko-2 (Glickman, "Example of the Glicko-2 system", glicko.net/glicko/glicko2.pdf), one game per graded decision, the way
// Lichess rates puzzles: the player "plays" the spot; right = win (1), mistake = loss (0). The spot's rating is its difficulty,
// seeded offline from simulated learners (tools/rate-spots.js -> data/spot-ratings.json) and kept fixed on the phone (one player
// can't calibrate a spot). Two tracks, never mixed (CLAUDE.md): 'table' (vs this table) and 'balanced' (vs the solver).
// Only first-sight, unassisted decisions on trusted spots are fed in; the callers enforce that (rateDecision says why it skips).
export const START = { r: 1500, rd: 350, vol: 0.06 };
const SCALE = 173.7178, TAU = 0.5, EPS = 1e-6, RD_MAX = 350, RD_MIN = 45;
export const TRACKS = ['table', 'balanced'];

const g = (phi) => 1 / Math.sqrt(1 + 3 * phi * phi / (Math.PI * Math.PI));
const E = (mu, muj, phij) => 1 / (1 + Math.exp(-g(phij) * (mu - muj)));
// expected score of a player (r, rd) on a spot (rs, rds): the chance he gets it right
export function expect(p, s) { return E((p.r - 1500) / SCALE, (s.r - 1500) / SCALE, (s.rd || 0) / SCALE); }

// one rating period with games [{ r, rd, score }] -> new {r, rd, vol}
export function update(p, games) {
  const mu = (p.r - 1500) / SCALE, phi = p.rd / SCALE, sigma = p.vol;
  if (!games.length) { const ph = Math.min(Math.sqrt(phi * phi + sigma * sigma), RD_MAX / SCALE); return { r: p.r, rd: ph * SCALE, vol: sigma }; }
  let vInv = 0, dSum = 0;
  for (const o of games) {
    const muj = (o.r - 1500) / SCALE, phij = (o.rd || 0) / SCALE, gj = g(phij), e = E(mu, muj, phij);
    vInv += gj * gj * e * (1 - e); dSum += gj * (o.score - e);
  }
  const v = 1 / vInv, delta = v * dSum;
  // volatility: Illinois algorithm (step 5)
  const a = Math.log(sigma * sigma), d2 = delta * delta, ph2 = phi * phi;
  const f = (x) => { const ex = Math.exp(x); return ex * (d2 - ph2 - v - ex) / (2 * (ph2 + v + ex) ** 2) - (x - a) / (TAU * TAU); };
  let A = a, B;
  if (d2 > ph2 + v) B = Math.log(d2 - ph2 - v); else { let k = 1; while (f(a - k * TAU) < 0) k++; B = a - k * TAU; }
  let fA = f(A), fB = f(B);
  for (let i = 0; i < 100 && Math.abs(B - A) > EPS; i++) {
    const C = A + (A - B) * fA / (fB - fA), fC = f(C);
    if (fC * fB <= 0) { A = B; fA = fB; } else fA /= 2;
    B = C; fB = fC;
  }
  const sig2 = Math.exp(A / 2), phiStar = Math.sqrt(ph2 + sig2 * sig2);
  const phiNew = 1 / Math.sqrt(1 / (phiStar * phiStar) + 1 / v), muNew = mu + phiNew * phiNew * dSum;
  return { r: muNew * SCALE + 1500, rd: Math.max(RD_MIN, Math.min(RD_MAX, phiNew * SCALE)), vol: sig2 };
}
// one decision = one period of one game (Lichess puzzle style); RD also grows for idle days (one empty period per day away)
export function rateOne(p, spot, score, idleDays = 0) {
  let q = p; for (let i = 0; i < Math.min(idleDays, 60); i++) q = update(q, []);
  return update(q, [{ r: spot.r, rd: spot.rd, score }]);
}

// ---- the store: pc-rating-v1 { v, table: {r, rd, vol, day, n}, balanced: {...}, log: [{t, track, id, kind, ok, r0, r1, sr}] } ----
export const KEY = 'pc-rating-v1';
const LOG_MAX = 3000;
let mem = null;
const ls = () => (typeof localStorage !== 'undefined' ? localStorage : null);
export function load() {
  if (mem) return mem;
  try { const o = JSON.parse(ls()?.getItem(KEY)); if (o && o.v === 1) return (mem = o); } catch { /* fresh */ }
  return (mem = { v: 1, table: null, balanced: null, log: [] });
}
const save = () => { try { ls()?.setItem(KEY, JSON.stringify(load())); } catch { /* memory only */ } };
export function reset() { mem = null; }
export function get(track = 'table') { const o = load()[track]; return o ? { ...o } : null; }

// feed one graded decision. d = { track, id, spot: {r, rd}, ok, kind ('drill'|'today'|'warmup'|'checkup'|'placement'|'table'),
//   first, assisted, trusted, day, t }. -> { skipped: reason } | { before, after, delta }
export function rateDecision(d) {
  if (!TRACKS.includes(d.track)) return { skipped: 'no track' };
  if (d.assisted) return { skipped: 'assisted' };
  if (d.trusted === false) return { skipped: 'not trusted' };
  if (d.first === false) return { skipped: 'seen before' };
  if (!d.spot || !Number.isFinite(d.spot.r)) return { skipped: 'spot not rated' };
  const o = load(), cur = o[d.track] || { ...START, day: d.day, n: 0 };
  const idle = cur.day != null && d.day != null ? Math.max(0, d.day - cur.day) : 0;
  const nx = rateOne(cur, d.spot, d.ok ? 1 : 0, idle);
  o[d.track] = { ...nx, day: d.day ?? cur.day, n: (cur.n || 0) + 1 };
  o.log.push({ t: d.t ?? Date.now(), day: d.day, track: d.track, id: d.id, kind: d.kind, ok: !!d.ok, r0: +cur.r.toFixed(1), r1: +nx.r.toFixed(1), rd: +nx.rd.toFixed(1), sr: Math.round(d.spot.r) });
  if (o.log.length > LOG_MAX) o.log.splice(0, o.log.length - LOG_MAX);
  save();
  return { before: cur, after: o[d.track], delta: nx.r - cur.r };
}
// the set summary for a "rating moment" (SPEC #8): entries since index i0 -> {delta, biggest: log entry with the largest |move|}
export function since(i0, track = 'table') {
  const L = load().log.slice(i0).filter(x => x.track === track);
  if (!L.length) return null;
  const big = L.reduce((a, x) => (Math.abs(x.r1 - x.r0) > Math.abs(a.r1 - a.r0) ? x : a));
  return { n: L.length, delta: L[L.length - 1].r1 - L[0].r0, from: L[0].r0, to: L[L.length - 1].r1, biggest: big };
}
export const logLength = () => load().log.length;
// shown as "1240 ±80": RD as a ~95% band is 2 RD; Lichess shows the number as provisional while RD > 110
export const band = (p) => (p ? Math.round(2 * p.rd) : null);
// the best settled rating so far (never the 1500 seed or a placement swing); the road uses it so a passed rival stays unlocked
export function peak(track = 'table') { const p = get(track); return p ? load().log.reduce((a, x) => (x.track === track && x.rd <= 110 ? Math.max(a, x.r1) : a), p.r) : null; }
export const provisional = (p) => !p || p.rd > 110;
