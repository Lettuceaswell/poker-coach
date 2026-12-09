// Progress screen: per-session aggregates, trend lines, earned-only personal bests.
// Reads history's db read-only; keeps its own localStorage key.
import { history as db } from './history.js';
import { progressRow as readsRow } from './reads.js';
import { bestGain } from './noise.js';
import * as AH from './all-hands.js';
import { dayOf } from './schedule.js';
import * as LEDGER from './ledger.js';

const KEY = 'poker-coach-progress-v1';
const MIN_DEC = 8; // a session counts toward a best only with this many decisions (the claim itself needs more, noise.js)
const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v?.sessions) ? v : { sessions: [] }; } catch { return { sessions: [] }; } };
const store = load();
const t0 = Date.now();
const base = { hands: db.hands.length, dn: db.drills.n, dg: db.drills.good, cn: db.calib.n, ch: db.calib.hits };
const cur = { t: t0 };

function snap() {
  let dec = 0, ok = 0, bb = 0, hands = 0;
  for (const h of db.hands) {
    if (h.t < t0 || h.mode === 'clubwpt') continue;
    hands++;
    for (const r of h.decisions || []) {
      if (r.assisted) continue; // solver pick was visible before he acted
      if (!LEDGER.isSixGraded(r)) continue; // HEAL: the ledger's one rule (graded spot; a red chip is never read as right, B-099)
      dec++; if (!LEDGER.isSixMistake(r)) ok++; else bb += (r.leak && r.leak.ev) || 0;
    }
  }
  Object.assign(cur, { dec, ok, bb, hands, dn: db.drills.n - base.dn, dg: db.drills.good - base.dg, cn: db.calib.n - base.cn, ch: db.calib.hits - base.ch });
  if (!(cur.dec || cur.dn || cur.cn)) return;
  const i = store.sessions.findIndex(s => s.t === t0);
  if (i < 0) store.sessions.push({ ...cur }); else store.sessions[i] = { ...cur };
  store.sessions = store.sessions.slice(-30);
  try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* full */ }
}
snap();
setInterval(snap, 2000);
addEventListener('pagehide', snap);

const pct = (a, b) => b ? 100 * a / b : null;
const metrics = [
  { k: 'acc', name: 'Decision accuracy', f: s => pct(s.ok, s.dec), fmt: v => `${v.toFixed(0)}%`, up: true, n: s => s.dec },
  { k: 'bb', name: 'BB lost per 100 hands played', f: s => s.hands ? 100 * s.bb / s.hands : null, fmt: v => v.toFixed(1), up: false, n: s => (s.hands ? s.dec : 0) }, // HEAL B-132: one unit
  { k: 'cal', name: 'Calibration hit rate (target 90%)', f: s => pct(s.ch, s.cn), fmt: v => `${v.toFixed(0)}%`, up: true, n: s => s.cn, target: 90 },
  { k: 'drl', name: 'Drill accuracy', f: s => pct(s.dg, s.dn), fmt: v => `${v.toFixed(0)}%`, up: true, n: s => s.dn },
];

// ns (optional): spots behind each point. HEAL B-102: a dot's size follows its spots, a thin point (under THIN spots) is hollow.
const THIN = 20;
function spark(vals, target, ns = null) {
  const W = 260, H = 44, pts = vals.filter(v => v != null);
  if (!pts.length) return '';
  const lo = Math.min(...pts, target ?? Infinity), hi = Math.max(...pts, target ?? -Infinity), span = (hi - lo) || 1;
  const x = i => vals.length < 2 ? W / 2 : 4 + i * (W - 8) / (vals.length - 1);
  const y = v => H - 4 - (v - lo) / span * (H - 8);
  const line = vals.map((v, i) => v == null ? null : `${x(i).toFixed(1)},${y(v).toFixed(1)}`).filter(Boolean).join(' ');
  const nmax = ns ? Math.max(1, ...ns) : 1;
  const dots = vals.map((v, i) => { if (v == null) return ''; const r = ns ? (1.8 + 3 * Math.sqrt(ns[i] / nmax)).toFixed(1) : '2.5', thin = ns && ns[i] < THIN; return `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="${r}" ${thin ? 'fill="none" stroke="currentColor"' : 'fill="currentColor"'}${ns ? ` data-n="${ns[i]}"` : ''}/>`; }).join('');
  const tl = target != null ? `<line x1="0" x2="${W}" y1="${y(target).toFixed(1)}" y2="${y(target).toFixed(1)}" stroke="#777" stroke-dasharray="3 3"/>` : '';
  return `<svg class="pg-spark" viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img">${tl}<polyline points="${line}" fill="none" stroke="currentColor" stroke-width="2"/>${dots}</svg>`;
}

// Reward only on measured improvement: noise.js bestGain (real sample + Wilson bar against the pooled earlier
// sessions, VAL-PT-007). Counts per metric: decision accuracy, drill accuracy and calibration are binomial;
// BB lost per 100 is claimed only when decision accuracy itself cleared the bar, so a lucky cheap session cannot claim it.
const counts = { acc: s => ({ k: s.ok, n: s.dec }), cal: s => ({ k: s.ch, n: s.cn }), drl: s => ({ k: s.dg, n: s.dn }) };
function earned(m, sessions) {
  const c = counts[m.k] || counts.acc;
  const g = bestGain(sessions.map(c));
  if (!g) return '';
  let d = 100 * g.d;
  if (m.k === 'bb') {
    const last = sessions.at(-1), prev = sessions.slice(0, -1).filter(s => s.dec >= MIN_DEC && m.f(s) != null);
    if (!prev.length) return '';
    const bestPrev = prev.reduce((b, s) => Math.min(b, m.f(s)), Infinity);
    d = bestPrev - m.f(last);
    if (d < 1) return '';
  }
  const v = m.f(sessions.at(-1));
  return `<div class="pg-best" data-earned="personal-best">Personal best: ${m.fmt(v)}, ${m.k === 'bb' ? '-' : '+'}${d.toFixed(1)}${m.k === 'bb' ? ' BB/100' : ' pts'} on your previous best</div>`;
}

export function progressHTML() {
  snap();
  const S = store.sessions;
  if (!S.length) return (AH.hands({ mode: 'clubwpt', live: false }).length ? '<p class="dim" data-six-empty="club">6-max only: you have no 6-max sessions yet. Your ClubWPT numbers are above.</p>' : '<p class="dim">No sessions yet. Play hands, drills or an orbit review and your trends appear here.</p>') + readsRow();
  const rows = metrics.map(m => {
    const vals = S.map(s => m.n(s) ? m.f(s) : null);
    const latest = vals.filter(v => v != null).at(-1);
    const n = S.reduce((a, s) => a + m.n(s), 0);
    return `<div class="pg-row"><div class="pg-head"><span>${m.name}</span><b>${latest == null ? 'no data' : m.fmt(latest)}</b></div>
      ${spark(vals, m.target)}<div class="small dim">${S.length} session${S.length > 1 ? 's' : ''}, ${n} samples${m.target ? ', dashed line = 90%' : ''}</div>${earned(m, S)}</div>`;
  }).join('');
  const tot = db.calib.n ? `<p class="small dim">All time calibration: ${db.calib.hits} of ${db.calib.n} intervals caught the truth (${Math.round(100 * db.calib.hits / db.calib.n)}%). A calibrated 90% interval catches it 9 times in 10.</p>` : '';
  return `<div class="pg">${rows}${tot}${readsRow()}<p class="small dim">Accuracy counts decisions on solved spots where your action was in the solver's mix. Bests are shown only when a session beats your earlier best by a measured margin.</p></div>`;
}

// Compact menu trend: accuracy per session (decisions, else drills) with latest value.
export function progressMini() {
  snap();
  const pick = [metrics[0], metrics[3]].find(m => store.sessions.filter(s => m.n(s) > 0).length >= 1);
  if (!pick) return '';
  const S = store.sessions.filter(s => pick.n(s) > 0), vals = S.map(pick.f);
  return `<div class="pg-head"><span>${pick.name} per session</span><b>${pick.fmt(vals.at(-1))}</b></div>${spark(vals)}`;
}

// BB lost per 100 decisions, one point per session: the trend on the "Why you're losing" screen.
export function bbTrend() {
  snap();
  const m = metrics[1], S = store.sessions.filter(s => m.n(s) > 0);
  if (!S.length) return '';
  const vals = S.map(m.f);
  return `<div class="pg-row wl-trend"><div class="pg-head"><span>BB lost per 100 hands played, per session</span><b>${m.fmt(vals.at(-1))}</b></div>${spark(vals)}<div class="small dim">Lower is better. ${S.length} session${S.length > 1 ? 's' : ''}.</div></div>`;
}

// ---- ClubWPT postflop (vs this table), B-009; HEAL W1-LEDGER ----
// Every number from js/ledger.js (one ledger for every screen). B-102: the bold number is ALL his graded spots (n printed, the
// window named); today is its own smaller line; the trend weights each day by its spots and hides under 3 days. B-126: retired
// days (hands past the 400-hand store) stay in. B-132: BB lost is per 100 hands played. B-246: the win rate with a "how sure"
// range, in BB and buy-ins. B-230: his score beside the best one-button score on the same spots. B-099: every graded table
// mistake counts (the "other spots" bucket), so the numbers never read clean on a night with a Mistake chip.
export function clubDays() { return LEDGER.days('clubwpt').filter(d => d.n); }
const sgn = (v) => `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(1)}`;
export function winRateHTML(s) {
  const w = s.winrate; if (!w) return '';
  const range = w.n >= 30 ? ` (could be anywhere from ${sgn(w.lo)} to ${sgn(w.hi)})` : ' (too few hands to say how sure: under 30)';
  return `<p class="small" data-winrate data-per100="${w.per100}" data-n="${w.n}">Results: <b>${sgn(w.per100)} BB per 100 hands</b> over ${w.n} hands${range}. That is ${w.buyins >= 0 ? '+' : '−'}${Math.abs(w.buyins).toFixed(2)} buy-ins (100 BB) per 100 hands. Results swing a lot; the decision score below is the steadier number.</p>`;
}
export function skillHTML(sk, what = 'graded spots') {
  if (!sk || !sk.base || !sk.you.n) return '';
  const d = sk.you.k - sk.base.k;
  return `<p class="small" data-skill data-you="${sk.you.k}" data-base="${sk.base.k}" data-n="${sk.you.n}">You: ${sk.you.k} of ${sk.you.n} ${what} right · one button (always ${LEDGER.polWord(sk.base.policy)}): ${sk.base.k} of ${sk.base.n}. ${d > 0 ? `You beat pressing one button by ${d}.` : 'Pressing one button would have done as well: no skill shown here yet.'}</p>`;
}
export function clubSessionHTML() {
  const all = LEDGER.summary({ scope: 'clubwpt', window: 'all' }), td = LEDGER.summary({ scope: 'clubwpt', window: 'day' });
  const days = clubDays(), dr = AH.drillStats('clubwpt');
  if (!all.hands && !dr.n) return '';
  const head = `<h4 class="pg-sec" data-progress="clubwpt">ClubWPT postflop · vs this table</h4>`;
  const lostTxt = (s) => `${s.bb.toFixed(1)} BB lost to mistakes${s.hands ? `, ${s.per100Hands.toFixed(1)} per 100 hands played` : ''}`;
  const lead = all.n ? `<div class="pg-row" data-club-headline data-n="${all.n}" data-ok="${all.ok}"><div class="pg-head"><span>${esc(all.label)}: graded spots right</span><b>${all.pct}%</b></div><div class="small dim">${all.ok} of ${all.n} graded spots right · ${lostTxt(all)} (${all.perSpot.toFixed(1)} per 100 spots).${all.legacy ? ` Includes ${all.legacy.n} spots from hands no longer stored.` : ''}</div></div>` : '';
  const todayTxt = td.n ? `Today: ${td.n} graded spot${td.n > 1 ? 's' : ''}, ${td.pct}% right, ${lostTxt(td)}.` : td.hands ? `Today: ${td.hands} hand${td.hands > 1 ? 's' : ''}, no postflop spot graded vs this table yet${td.ungraded ? ` (${td.ungraded} not graded)` : ''}.` : '';
  const today = todayTxt ? `<p class="small" data-today data-n="${td.n}">${todayTxt}${td.pre.table.m ? ` Plus ${td.pre.table.m} preflop mistake${td.pre.table.m > 1 ? 's' : ''} vs this table.` : ''}</p>` : '';
  const trend = days.length >= 3 ? [
    { name: 'Graded spots right, per day', f: d => 100 * d.ok / d.n, fmt: v => `${v.toFixed(0)}%` },
    { name: 'BB lost per 100 hands played, per day', f: d => 100 * d.bb / Math.max(1, d.hands), fmt: v => v.toFixed(1) },
  ].map(m => { const vals = days.map(m.f); return `<div class="pg-row" data-trend><div class="pg-head"><span>${m.name}</span><b>${m.fmt(vals.at(-1))} <small class="dim">latest day</small></b></div>${spark(vals, null, days.map(d => d.n))}<div class="small dim">${days.length} days, ${days.reduce((a, d) => a + d.n, 0)} graded spots. Bigger dot = more spots; hollow = under ${THIN}.</div></div>`; }).join('')
    : days.length ? '<p class="small dim" data-trend-wait>A trend shows after 3 days of graded play.</p>' : `<p class="dim small">No graded ClubWPT postflop spots yet in ${all.hands} hand${all.hands === 1 ? '' : 's'}. A spot is graded when the table answer was ready before you acted and the coach's pick was not on screen.</p>`;
  const g = days.length >= 2 && LEDGER.beatsBaseline(all.skill) ? bestGain(days.map(d => ({ k: d.ok, n: d.n }))) : null;
  const best = g ? `<div class="pg-best" data-earned="personal-best">Personal best: ${Math.round(100 * g.v)}% right, +${(100 * g.d).toFixed(1)} pts on your previous best day</div>` : '';
  const drl = dr.n ? `<p class="small dim">ClubWPT warm-up and drills, all time: ${dr.ok} of ${dr.n} postflop answers without a mistake (${Math.round(100 * dr.ok / dr.n)}%; Close counts, preflop items not included).</p>` : '';
  const note = all.n ? `<p class="small dim">A graded spot is any postflop decision you made without the coach's pick on screen, graded against the table answer that was ready before you acted (the same count as your ClubWPT leaks, plus "other spots"). Close counts as right. ${all.ungraded} decision${all.ungraded === 1 ? ' was' : 's were'} not graded. ${all.balancedPost.why}</p>` : '';
  return `<div class="pg pg-club">${head}${winRateHTML(all)}${lead}${skillHTML(all.skill)}${today}${trend}${best}${drl}${note}</div>`;
}
const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// BB lost per 100 hands played, one point per day (weighted dots): the trend on the ClubWPT "Why you're losing" screen
export function clubBbTrend() {
  const days = clubDays();
  if (days.length < 3) return '';
  const vals = days.map(d => 100 * d.bb / Math.max(1, d.hands));
  return `<div class="pg-row wl-trend"><div class="pg-head"><span>BB lost to postflop mistakes per 100 hands played (vs this table), per day</span><b>${vals.at(-1).toFixed(1)}</b></div>${spark(vals, null, days.map(d => d.n))}<div class="small dim">Lower is better. ${days.length} days. Bigger dot = more graded spots.</div></div>`;
}
// The Progress panel: ClubWPT first (his real game), then the 6-max sessions under their own heading
export function progressPanelHTML() {
  const club = clubSessionHTML();
  return club ? `${club}<h4 class="pg-sec">6-max table, drills and calibration · Balanced</h4>${progressHTML()}` : progressHTML();
}
