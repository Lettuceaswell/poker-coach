// ROADMAP F (Face) / SPEC "Taste-Team round 7": the desktop management console (I-683 Grid / Flag / Debrief, I-608 Ticker Tape).
// At >= 1000x600 the desktop Home is one fixed screen of tiles, no page scroll: the hustler's war room. The table is a mode launched
// from it (the docked coach and keys of js/desk.js are unchanged). The phone never sees any of this (css: display none below).
//
// Every number is read from the app's own stores and modules (ledger.js, club-post.js, rating.js, road.js, the Today plan); nothing
// here grades, prices or rates. One store of its own, pc-console-v1 (device only): the ticker's values per visit day (so each leak
// shows which way it moved since the last day he looked) and which session the morning debrief was already shown for.
//
// Phase (claims.md v17-console C7): the last graded decision = the newest finished hand.
//   FLAG    = within an hour after it (the session just played);
//   DEBRIEF = the first open after 5 a.m. since that session (it stays the hero for that morning visit, 3 h);
//   GRID    = otherwise (before the next session).
// Only the hero tile changes with the phase; every other tile keeps its cell. No "during" phase: while the table is up there is no console.
// Hooks (claims.md): [data-console] [data-tile] [data-track] [data-track-label] [data-hero] [data-phase-badge][data-phase]
// [data-ticker] > [data-leak][data-n][data-price] [data-next-step] [data-launch-table].
import * as LEDGER from './ledger.js';
import * as CP from './club-post.js';
import * as RT from './rating.js';
import * as ROAD from './road.js';
import * as AH from './all-hands.js';
import { STAGE_IDS, isMistake } from './club-post-leaks.js';

export const KEY = 'pc-console-v1';
const HOUR = 3600e3, DEBRIEF_HOLD = 3 * HOUR, FLAG_FOR = HOUR, MORNING = 5;
const TRACK = 'vs this table';
const esc = (x) => String(x ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const r1 = (x) => Math.round(x * 10) / 10;
const f1 = (x) => (Math.round(x * 10) / 10).toFixed(1);
const MINUS = '−';
const sgn = (x, d = 1) => `${x > 0 ? '+' : x < 0 ? MINUS : ''}${Math.abs(x).toFixed(d)}`;
const plural = (n, w, ws = w + 's') => `${n} ${n === 1 ? w : ws}`;
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

// the eight tape names (short, plain; the full sentence is the leak's own words, in the title)
export const TAPE_NAMES = {
  'club-post-fold-river': 'Big river bets',
  'club-post-no-bluff-station': 'Bluffing stations',
  'club-post-thin-value': 'One pair, no bet',
  'club-post-mw-cbet': 'Multiway flops',
  'club-post-call-maniac': 'Maniac bets',
  'club-post-pot-control': 'One pair multiway',
  'club-post-light-call': 'Calling too light',
  'club-post-over-fold': 'Folding too much',
};

// ---------------- store ----------------
function load() { try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && o.v === 1) return o; } catch { /* fresh */ } return { v: 1 }; }
function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* memory only */ } }
const dayStr = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

// ---------------- phase ----------------
export function lastSessionHands(scope = 'clubwpt') {
  const hs = AH.hands({ mode: scope, live: false }).slice().sort((a, b) => (a.t || 0) - (b.t || 0));
  if (!hs.length) return [];
  const last = hs.at(-1);
  if (last.sit) return hs.filter(h => h.sit === last.sit);
  const out = [last]; for (let i = hs.length - 2; i >= 0 && out[0].t - hs[i].t < HOUR; i--) out.unshift(hs[i]); // no sit tag: an hour's gap ends a session
  return out;
}
// the most recent 5 a.m. at or before now (local time)
const morningOf = (now) => { const d = new Date(now); d.setHours(MORNING, 0, 0, 0); if (d.getTime() > now) d.setDate(d.getDate() - 1); return d.getTime(); };
export function phaseOf(now, lastT, st) {
  if (!lastT) return 'grid';
  if (now - lastT >= 0 && now - lastT < FLAG_FOR) return 'flag';
  const m5 = morningOf(now);
  if (lastT < m5) {
    const d = st.debrief;
    if (!d || d.for !== lastT) { st.debrief = { for: lastT, at: now }; return 'debrief'; }
    if (now - d.at < DEBRIEF_HOLD && d.at >= m5) return 'debrief';
  }
  return 'grid';
}

// ---------------- the ticker (I-608): BB per 100 of that leak's decisions, vs the last visit day ----------------
export function tickerModel(now, st) {
  const ids = (CP.data().ids) || {};
  const items = STAGE_IDS.map(id => { const L = ids[id] || {}, n = L.n || 0, p = n ? CP.priceOf(id) : null; return { id, n, m: L.m || 0, price: p ? p.perSpot : null }; });
  const today = dayStr(now), vals = Object.fromEntries(items.filter(i => i.price != null).map(i => [i.id, i.price]));
  const tk = st.ticker || {};
  if (tk.cur && tk.cur.day !== today) { tk.prev = tk.cur; }
  tk.cur = { day: today, vals };
  st.ticker = tk;
  const prev = tk.prev && tk.prev.day !== today ? tk.prev : null;
  for (const it of items) {
    const was = prev ? prev.vals[it.id] : undefined;
    it.was = was; it.dir = it.price == null || was == null ? null : it.price > was + 0.05 ? 'up' : it.price < was - 0.05 ? 'down' : null;
  }
  return { items, prevDay: prev ? prev.day : null };
}

// ---------------- the session (FLAG / DEBRIEF) ----------------
// the next-best other choice at a spot he got right (what his right play beat)
function altOf(b) { const o = ((b && b.opts) || []).filter(x => x.k !== b.chosen); return o.length ? o.reduce((a, x) => (x.bb > a.bb ? x : a)) : null; }
export function sessionModel(hands) {
  const T = { hands: hands.length, net: 0, n: 0, ok: 0, m: 0, bb: 0, leaks: {} };
  const decs = []; let bestHand = null, worstHand = null; const track = []; let run = 0;
  for (const h of hands) {
    const t = LEDGER.handTally(h, 'clubwpt');
    T.net += t.net; T.n += t.n; T.ok += t.ok; T.m += t.m; T.bb += t.bb;
    for (const [id, v] of Object.entries(t.leaks)) { const L = T.leaks[id] || (T.leaks[id] = [0, 0, 0]); L[0] += v[0]; L[1] += v[1]; L[2] += v[2]; }
    const v = h.bb ? (h.net || 0) / h.bb : 0; run += v; track.push(run);
    if (!bestHand || v > bestHand.v) bestHand = { v, h }; if (!worstHand || v < worstHand.v) worstHand = { v, h };
    for (const d of h.decisions || []) {
      if (d.assisted || !LEDGER.isClubGraded(d)) continue;
      const bad = isMistake(d), b = d.br || {}, alt = bad ? null : altOf(b);
      decs.push({ d, h, bad, loss: bad ? Math.max(0, b.lossBB || 0) : 0, alt, gain: alt && b.chosenBB != null ? b.chosenBB - alt.bb : 0 });
    }
  }
  const worst = decs.filter(x => x.bad).sort((a, b) => b.loss - a.loss);
  const best = decs.filter(x => !x.bad && x.gain >= 0.5).sort((a, b) => b.gain - a.gain)[0] || null;
  const leakMost = Object.entries(T.leaks).filter(([, v]) => v[2] > 0).sort((a, b) => b[1][2] - a[1][2])[0] || null;
  return { ...T, net: r1(T.net), bb: r1(T.bb), worst, best, leakMost: leakMost ? { id: leakMost[0], n: leakMost[1][0], m: leakMost[1][1], loss: r1(leakMost[1][2]) } : null, bestHand, worstHand, track, t0: hands[0] ? hands[0].t : null, t1: hands.length ? hands.at(-1).t : null };
}

// ---------------- small drawings (SVG, no library) ----------------
// a line over values; zero line; gold above zero, red below (results); or one colour (rating)
function lineSVG(vals, { w = 300, h = 80, zero = false, mark = null, cls = '' } = {}) {
  if (!vals.length) return '';
  const pts = vals.length === 1 ? [vals[0], vals[0]] : vals;
  const lo = Math.min(...pts, zero ? 0 : Infinity, mark ?? Infinity), hi = Math.max(...pts, zero ? 0 : -Infinity, mark ?? -Infinity), span = (hi - lo) || 1;
  const X = (i) => 3 + (i * (w - 6)) / (pts.length - 1), Y = (v) => 4 + ((hi - v) * (h - 8)) / span;
  const line = pts.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
  const z = Y(0).toFixed(1);
  if (zero) {
    const area = `${X(0).toFixed(1)},${z} ${line} ${X(pts.length - 1).toFixed(1)},${z}`;
    return `<svg class="cn-svg ${cls}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
      <defs><clipPath id="cnUp${cls}"><rect x="0" y="0" width="${w}" height="${z}"/></clipPath><clipPath id="cnDn${cls}"><rect x="0" y="${z}" width="${w}" height="${h}"/></clipPath></defs>
      <polygon points="${area}" class="cn-a-up" clip-path="url(#cnUp${cls})"/><polygon points="${area}" class="cn-a-dn" clip-path="url(#cnDn${cls})"/>
      <line x1="0" x2="${w}" y1="${z}" y2="${z}" class="cn-zero"/>
      <polyline points="${line}" class="cn-l-up" clip-path="url(#cnUp${cls})"/><polyline points="${line}" class="cn-l-dn" clip-path="url(#cnDn${cls})"/></svg>`;
  }
  const mk = mark != null ? `<line x1="0" x2="${w}" y1="${Y(mark).toFixed(1)}" y2="${Y(mark).toFixed(1)}" class="cn-mark"/>` : '';
  const area = `${X(0).toFixed(1)},${h} ${line} ${X(pts.length - 1).toFixed(1)},${h}`;
  return `<svg class="cn-svg ${cls}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">${mk}<polygon points="${area}" class="cn-a"/><polyline points="${line}" class="cn-l"/></svg>`;
}

// ---------------- tiles ----------------
const tile = (name, track, q, title, body, extra = '') => `<section class="cn-tile cn-${name}" data-tile="${name}"${track ? ` data-track="${track}"` : ''}${extra}>
  <header class="cn-h"><span class="cn-q">${esc(q)}</span>${track === 'table' ? `<em class="cn-lab" data-track-label>${TRACK}</em>` : track === 'results' ? '<em class="cn-lab cn-real">real chips</em>' : ''}</header>
  <h3 class="cn-t">${title}</h3>${body}</section>`;

function ratingTile(x) {
  const p = x.rating, log = x.log;
  if (!p) return tile('rating', 'table', 'Am I getting better?', 'Table Rating', '<p class="cn-empty">No number yet: the first 15 practice spots set it.</p>');
  const r = Math.round(p.r), start = log.length ? log[0].r0 : null, peak = log.length ? Math.round(Math.max(...log.map(e => e.r1))) : r;
  const vals = log.length ? [log[0].r0, ...log.map(e => e.r1)] : [r];
  const since = start != null ? r - Math.round(start) : 0;
  const ar = x.road.m.arena, toGo = x.road.m.toArena;
  const today = log.filter(e => e.day === log.at(-1).day), dToday = today.length ? Math.round(today.at(-1).r1 - today[0].r0) : 0;
  return tile('rating', 'table', 'Am I getting better?', 'Table Rating', `
    <div class="cn-big-row"><b class="cn-big" data-rating="${r}"${x.prev && x.prev.r != null && x.prev.r !== r ? ` data-count-from="${x.prev.r}"` : ''}>${r}</b><span class="cn-band">give or take ${Math.round(p.rd)}</span>
      <span class="cn-chg ${since >= 0 ? 'up' : 'dn'}">${since >= 0 ? '▲' : '▼'} ${Math.abs(since)} <small>since your start</small></span></div>
    <div class="cn-chart">${lineSVG(vals, { w: 320, h: 90, mark: ar.mark, cls: 'rt' })}<span class="cn-goal">Goal ${ar.mark}</span></div>
    <dl class="cn-kv cn-kv4"><div><dt>Start</dt><dd>${start != null ? Math.round(start) : '?'}</dd></div><div><dt>Best</dt><dd>${peak}</dd></div>${x.prev && x.prev.r != null ? `<div><dt>Last visit</dt><dd class="${r > x.prev.r ? 'up' : r < x.prev.r ? 'dn' : ''}">${sgn(r - x.prev.r, 0)}</dd></div>` : `<div><dt>Last day</dt><dd class="${dToday >= 0 ? 'up' : 'dn'}">${sgn(dToday, 0)}</dd></div>`}<div><dt>To ${ar.mark}</dt><dd>${toGo ?? '?'}</dd></div></dl>`);
}

function rivalsTile(x) {
  const m = x.road.m, r = m.r;
  const rows = [...ROAD.RIVALS].sort((a, b) => b.r - a.r).map(v => ({ ...v, you: false }));
  if (r != null) rows.push({ id: 'you', name: 'You', short: 'You', r, you: true, face: 'you', type: '' });
  rows.sort((a, b) => b.r - a.r);
  const nx = m.nextRival;
  const lo = Math.min(...rows.map(v => v.r)), hi = Math.max(...rows.map(v => v.r));
  const li = rows.map(v => {
    const locked = !v.you && v.r >= m.arena.mark && (r == null || v.r > r) && v !== nx && !(nx && v.id === nx.id);
    const face = v.you ? ROAD.faceHTML({ face: 'you', type: '' }, 34) : locked ? `<span class="rj-face cn-sil" style="--s:34px"><img src="img/faces/${v.face}-sil.webp" alt="" width="34" height="34"></span>` : ROAD.faceHTML(v, 34);
    const gap = r == null || v.you ? '' : v.r > r ? `<i class="cn-gap dn">${Math.round(v.r - r)} ahead</i>` : `<i class="cn-gap up">passed by ${Math.round(r - v.r)}</i>`;
    const isNext = nx && v.id === nx.id;
    return `<li class="cn-rv${v.you ? ' you' : ''}${isNext ? ' next' : ''}${locked ? ' locked' : ''}"${v.you ? '' : ` data-open-rival="${v.id}"`}>
      ${face}<span class="cn-rn"><b>${esc(v.you ? 'You' : v.name)}</b>${v.you ? '' : `<small>${esc(v.type)}${isNext ? ' · next' : ''}</small>`}</span>
      <span class="cn-rbar"><u style="width:${(8 + 92 * (v.r - lo) / Math.max(1, hi - lo)).toFixed(1)}%"></u></span><span class="cn-rr">${Math.round(v.r)}</span>${gap}</li>`;
  }).join('');
  const gapNow = nx && r != null ? Math.round(nx.r - r) : null, was = x.prev && x.prev.next === (nx && nx.id) ? x.prev.gap : null;
  const moved = gapNow != null && was != null ? (was > gapNow ? `<span class="cn-chg up">▼ ${was - gapNow} <small>closer since ${esc(x.prevDate)}</small></span>` : was < gapNow ? `<span class="cn-chg dn">▲ ${gapNow - was} <small>further since ${esc(x.prevDate)}</small></span>` : `<span class="cn-chg"><small>no change since ${esc(x.prevDate)}</small></span>`) : '';
  const head = gapNow != null ? `<b class="cn-big cn-big-s">${gapNow}</b> <span class="cn-band">points to pass ${esc(nx.short)}</span>${moved}` : r == null ? '<span class="cn-band">Your first score puts you on the ladder</span>' : '<span class="cn-band">Every rival passed</span>';
  return tile('rivals', 'table', 'Who do I pass next?', 'The rival ladder', `<div class="cn-big-row">${head}</div><ol class="cn-ladder">${li}</ol>
    <p class="cn-foot">${nx ? `Beat ${esc(nx.short)}: ${esc(nx.beat)} ` : ''}<span class="cn-more">Each rival is where one way of playing ends after 60 days.</span></p>`);
}

function resultsTile(x) {
  const s = x.life, w = s.winrate;
  if (!s.hands) return tile('results', 'results', 'Am I winning?', 'Results', '<p class="cn-empty">No hands yet. Your chips won and given up show here after your first table.</p>');
  const sess = x.session;
  const range = w ? (w.n >= 30 ? `All in BB. Per 100 hands could be ${sgn(w.lo, 0)} to ${sgn(w.hi, 0)}: too few hands to be sure.` : 'All in BB. Under 30 hands: too few to say how sure.') : '';
  return tile('results', 'results', 'Am I winning?', 'Results', `
    <div class="cn-big-row"><b class="cn-big ${s.net >= 0 ? 'up' : 'dn'}">${sgn(s.net)}</b><span class="cn-band">BB over ${plural(s.hands, 'hand')}</span></div>
    <div class="cn-chart">${lineSVG(x.lifeTrack, { w: 320, h: 80, zero: true, cls: 'res' })}</div>
    <dl class="cn-kv cn-kv3">${w ? `<div><dt>Per 100 hands</dt><dd class="${w.per100 >= 0 ? 'up' : 'dn'}">${sgn(w.per100)}</dd></div>` : ''}
      ${sess.bestHand ? `<div><dt>Best hand</dt><dd class="up">${sgn(sess.bestHand.v)}</dd></div><div><dt>Worst hand</dt><dd class="dn">${sgn(sess.worstHand.v)}</dd></div>` : ''}</dl>
    <p class="cn-foot">${esc(range)}</p>`);
}

function recordTile(x) {
  const s = x.life;
  if (!s.n) return tile('record', 'table', 'What did I do wrong?', 'Your decisions', '<p class="cn-empty">No graded decisions yet. Play a table without the coach: every flop, turn and river choice gets graded.</p>');
  const dots = x.lifeDecs.slice(-60).map(d => `<i class="${d.bad ? 'dn' : 'up'}"></i>`).join('');
  const pre = s.pre.table;
  return tile('record', 'table', 'What did I do wrong?', 'Your decisions', `
    <div class="cn-big-row"><b class="cn-big cn-big-s up"${x.prev && x.prev.ok != null && x.prev.ok < s.ok ? ` data-count-from="${x.prev.ok}"` : ''}>${s.ok}</b><span class="cn-band">right</span><b class="cn-big cn-big-s dn">${s.m}</b><span class="cn-band">mistakes</span><b class="cn-big cn-big-s dn">${MINUS}${f1(s.bb)}</b><span class="cn-band">BB given up</span></div>
    <div class="cn-dots" aria-hidden="true">${dots}</div>
    <p class="cn-foot">${plural(s.n, 'graded decision')} after the flop${pre.n ? ` · before it: ${pre.n - pre.m} right, ${pre.m} mistakes` : ''}.</p>`);
}

function practiceTile(x) {
  const log = x.log, right = log.filter(e => e.ok).length;
  const dots = log.slice(-40).map(e => `<i class="${e.ok ? 'up' : 'dn'}"></i>`).join('');
  const wk = x.week, streak = x.streak;
  let inRow = 0; for (let i = log.length - 1; i >= 0 && log[i].ok; i--) inRow++;
  const half = Math.floor(log.length / 2), a = log.slice(0, half), b = log.slice(half);
  const trend = log.length >= 10 ? `First ${a.length} rated spots: ${a.filter(e => e.ok).length} right. Latest ${b.length}: ${b.filter(e => e.ok).length} right. ` : '';
  return tile('practice', 'table', 'Am I getting better?', 'Practice', `
    <div class="cn-big-row"><b class="cn-big up"${x.prev && x.prev.prac != null && x.prev.prac < right ? ` data-count-from="${x.prev.prac}"` : ''}>${right}</b><span class="cn-band">right in rated practice</span><span class="cn-streak${x.lit ? ' lit' : ''}${streak ? '' : ' off'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 3.5 5 5.6 5 10.2A5.1 5.1 0 0 1 12 17.5 5.1 5.1 0 0 1 7 12.2c0-2 1-3.4 2.1-4.4.2 1.7 1 2.8 2.2 3.2C11 7.8 11.3 4.6 12 2z"/></svg>${streak ? `${plural(streak, 'day')} in a row` : 'start a streak today'}</span></div>
    <div class="cn-dots" aria-hidden="true">${dots}</div>
    <p class="cn-foot">${trend}${wk ? `This week's test: ${wk.ok} right${wk.n < 20 ? ` so far, ${20 - wk.n} to go` : ''}.` : 'Weekly test not started.'}${inRow > 1 ? ` ${inRow} right in a row now.` : ''}</p>`);
}

function moveTile(x) {
  const st = x.step, nx = x.road.m.nextRival, top = x.top;
  const plan = x.today && x.today.plan ? x.today.plan : null;
  const what = st.kind === 'placement' ? 'Find your starting score: 15 spots, about 4 min'
    : st.kind === 'checkup' ? 'This week\'s test: 20 spots, no hints'
    : top ? `Drill: ${esc(cap(ROAD.plainLabel(x.goalName(top.id, top.words))))}${plan ? `: ${plan.n || plan.drills || ''} spots, about ${plan.min} min` : ''}` : 'Mixed spots to find your level';
  const label = nx && ['today', 'resume', 'more'].includes(st.kind) ? `Chase ${esc(nx.short)}` : esc(ROAD.stepText(st).t);
  return tile('move', 'table', 'What should I do today?', 'Today\'s move', `
    <div class="cn-mv">
      <button class="cn-go" type="button" data-next-step="${esc(st.kind)}">${nx ? ROAD.faceHTML(nx, 46) : ''}<span class="cn-gt"><b>${label}</b><small>${what}</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.6-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg></button>
      <div class="cn-play-slot"></div>
    </div>
    <p class="cn-foot">${top ? `Next time at the table: ${esc(fixOf(top.words))}` : 'Play without peeking at the coach: only your own decisions count.'}</p>`);
}
// the "do this instead" half of a leak sentence (its second sentence when it has one)
const fixOf = (w) => { const p = String(w || '').split(/(?<=\.)\s+/); return p.length > 1 ? p.slice(1).join(' ') : p[0]; };

function tickerTile(tk) {
  const li = tk.items.map(it => {
    const has = it.price != null, nm = TAPE_NAMES[it.id] || it.id;
    const arrow = it.dir === 'up' ? `<i class="cn-ar dn">▲ ${f1(it.price - it.was)}</i>` : it.dir === 'down' ? `<i class="cn-ar up">▼ ${f1(it.was - it.price)}</i>` : '';
    const val = has ? `<b class="cn-px">${f1(Math.abs(it.price))}</b>` : '<b class="cn-px cn-none">no spots</b>';
    const sub = !has ? 'not played yet' : it.price === 0 ? `nothing lost · ${plural(it.n, 'spot')}` : `${it.price < 0 ? 'won ' : ''}${f1(Math.abs(it.price) / 100)} a spot · ${plural(it.n, 'spot')}`;
    return `<li class="cn-tk${it.dir ? ' ' + it.dir : ''}${has && it.price > 0 ? '' : ' calm'}" data-leak="${it.id}" data-n="${it.n}"${has ? ` data-price="${it.price}"` : ''} title="${esc(CP.wordsOf(it.id))}">
      <span class="cn-tn">${esc(nm)}</span><span class="cn-tv">${val}${arrow}</span><span class="cn-ts">${sub}</span></li>`;
  }).join('');
  const since = tk.prevDay ? `Moves since ${new Date(tk.prevDay + 'T12:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}` : 'Moves start next visit';
  return `<section class="cn-tile cn-tape" data-tile="ticker" data-track="table"><header class="cn-tape-h"><span class="cn-q">Money leaks</span><b>BB lost per 100 spots</b><em class="cn-lab" data-track-label>${TRACK}</em><small>${esc(since)}</small></header>
    <ol class="cn-tape-l" data-ticker>${li}</ol></section>`;
}

// ---------------- heroes ----------------
const actWords = (l) => { const t = String(l || '').toLowerCase(); return /^all-in/.test(t) ? `went ${t}` : t; }; /* "you went all-in 153", "you call 34.5" */
const spotLine = (x) => { const d = x.d, b = d.br || {}; return `${cap(d.street)}, ${esc(d.hand || '')}: you ${esc(actWords(b.chosenLabel || d.chosen))}, the table answer is ${esc(String(b.pickLabel || d.pick || '').toLowerCase())}`; };
const nextLine = (x) => { const n = x.d.rs && x.d.rs.next; return n ? esc(n.replace(/^Next time:\s*/i, '')) : ''; };

function heroGrid(x) {
  const ranked = x.ranked.slice(0, 5), top = x.top, nx = x.road.m.nextRival, r = x.road.m.r;
  const mx = Math.max(1, ...ranked.map(l => l.bb || 0));
  const bars = ranked.map((l, i) => `<li${i === 0 ? ' class="top"' : ''}><span>${esc(cap(ROAD.plainLabel(x.goalName(l.id, l.words))))}</span><u><i style="width:${(100 * (l.bb || 0) / mx).toFixed(1)}%"></i></u><b>${f1(l.bb || 0)}</b><small>${l.early ? 'early read' : `${l.m} of ${l.n}`}</small></li>`).join('');
  const steps = [
    top ? `<li><em>1</em><div><b>Fix the priciest leak first</b><p>${esc(top.words)}</p><p class="cn-cost">About <strong>${f1(top.bb)} BB</strong> every 100 hands you play.</p></div></li>` : '<li><em>1</em><div><b>Find your first leak</b><p>Play a table without the coach. Your priciest mistake shows here.</p></div></li>',
    nx && r != null ? `<li><em>2</em><div><b>Chase ${esc(nx.short)}: ${Math.round(nx.r - r)} points ahead</b><p>${esc(nx.line)} ${esc(nx.beat)}</p></div>${ROAD.faceHTML(nx, 56)}</li>` : '',
    `<li><em>${nx ? 3 : 2}</em><div><b>Then sit down at the loose table</b><p>${x.plan ? `Today's practice: ${plural(x.plan.n || 0, 'spot')}, about ${x.plan.min} min. ` : ''}Bring the fix to the felt: ${esc(top ? fixOf(top.words) : 'play your own decisions.')}</p></div></li>`,
  ].join('');
  return tile('plan', 'table', 'What should I do today?', 'Today\'s game plan', `
    <div class="cn-hero-in"><ol class="cn-steps">${steps}</ol>
      <div class="cn-money"><p class="cn-sub">Where your money goes <small>BB per 100 hands you play</small></p>${bars ? `<ol class="cn-bars">${bars}</ol>` : '<p class="cn-empty">No priced leaks yet.</p>'}</div></div>`);
}

function heroFlag(x) {
  const s = x.session, w = s.worst[0], lk = s.leakMost;
  const mins = s.t1 && x.now ? Math.max(1, Math.round((x.now - s.t1) / 60000)) : null;
  return tile('session', 'table', 'Am I winning?', `The session you just played${mins ? ` <small>${mins} min ago</small>` : ''}`, `
    <div class="cn-hero-in cn-flag">
      <div class="cn-flag-top">
        <div class="cn-stat"><b class="cn-big ${s.net >= 0 ? 'up' : 'dn'}">${sgn(s.net)}</b><span>BB at the table · ${plural(s.hands, 'hand')}</span></div>
        <div class="cn-stat"><b class="cn-big up">${s.ok}</b><span>right decisions</span></div>
        <div class="cn-stat"><b class="cn-big dn">${s.m}</b><span>mistakes · ${MINUS}${f1(s.bb)} BB given up</span></div>
      </div>
      <div class="cn-chart cn-chart-l">${lineSVG(s.track, { w: 640, h: 90, zero: true, cls: 'fl' })}</div>
      <div class="cn-two">
        <div class="cn-card dn"><p class="cn-sub">Worst spot</p>${w ? `<b>${MINUS}${f1(w.loss)} BB</b><p>${spotLine(w)}.</p>${nextLine(w) ? `<p class="cn-next">Next time: ${nextLine(w)}</p>` : ''}` : '<p>No mistakes graded this session.</p>'}</div>
        <div class="cn-card up"><p class="cn-sub">Best play</p>${s.best ? `<b>+${f1(s.best.gain)} BB</b><p>${cap(s.best.d.street)}, ${esc(s.best.d.hand || '')}: you ${esc(String((s.best.d.br || {}).chosenLabel || '').toLowerCase())}: ${f1(s.best.gain)} BB more than the next-best choice (${esc(String(s.best.alt.l || '').toLowerCase())}).</p>` : '<p>No standout right play this session.</p>'}
          ${lk ? `<p class="cn-sub">Leak that cost the most</p><p><b class="cn-inl">${MINUS}${f1(lk.loss)} BB</b> ${esc(ROAD.plainLabel(x.goalName(lk.id, CP.wordsOf(lk.id))))} (${lk.m} of ${lk.n} spots)</p>` : ''}</div>
      </div></div>`);
}

function heroDebrief(x) {
  const s = x.session, top3 = s.worst.slice(0, 3), when = s.t1 ? new Date(s.t1).toLocaleDateString(undefined, { weekday: 'long' }) : '';
  const lk = s.leakMost, top = x.top, drill = top ? ROAD.plainLabel(x.goalName(top.id, top.words)) : null, lkName = lk ? ROAD.plainLabel(x.goalName(lk.id, CP.wordsOf(lk.id))) : '';
  const lkSame = lk && top && lk.id === top.id, lkEarly = lk && lk.n < CP.PRICED_MIN;
  const rows = top3.map((w, i) => `<li><em>${i + 1}</em><div><p>${spotLine(w)}.</p>${nextLine(w) ? `<p class="cn-next">Next time: ${nextLine(w)}</p>` : ''}</div><b>${MINUS}${f1(w.loss)} BB</b></li>`).join('');
  return tile('review', 'table', 'What did I do wrong?', `Morning review${when ? ` <small>${esc(when)}'s session</small>` : ''}`, `
    <div class="cn-hero-in cn-deb">
      <div class="cn-flag-top">
        <div class="cn-stat"><b class="cn-big dn">${MINUS}${f1(s.bb)}</b><span>BB given up in ${plural(s.m, 'mistake')}</span></div>
        <div class="cn-stat"><b class="cn-big up">${s.ok}</b><span>right of ${plural(s.n, 'graded decision')}</span></div>
        <div class="cn-stat"><b class="cn-big ${s.net >= 0 ? 'up' : 'dn'}">${sgn(s.net)}</b><span>BB at the table · ${plural(s.hands, 'hand')}</span></div>
      </div>
      <p class="cn-sub">Your priciest mistakes, and what to do next time</p>
      ${rows ? `<ol class="cn-miss">${rows}</ol>` : '<p class="cn-empty">No mistakes graded in that session.</p>'}
      ${drill ? `<p class="cn-fix"><b>The drill that fixes it:</b> ${esc(cap(drill))}, your priciest proven leak; the gold button starts it.${lk && !lkSame ? ` ${esc(cap(lkName))} cost the most in that session (${MINUS}${f1(lk.loss)} BB${lkEarly ? `, only ${plural(lk.n, 'spot')} so far: an early read` : ''}).` : ''}</p>` : ''}</div>`);
}

// ---------------- the console ----------------
export function installConsole(ctx) {
  const mq = matchMedia('(min-width: 1000px) and (min-height: 600px)');
  const root = document.createElement('div'); root.id = 'console'; root.className = 'cn'; root.setAttribute('data-console', ''); root.setAttribute('data-no-gl', '');
  document.body.prepend(root); /* first in the DOM: its [data-next-step] is the first match; below 1000x600 it stays empty */
  let painted = false, step = null;
  const on = () => mq.matches && document.getElementById('menu').classList.contains('on') && !document.body.classList.contains('desk-drill');
  function toggle() { const v = on(); document.body.classList.toggle('console-on', v); if (v && !painted) paint(); }
  function paint() {
    if (!mq.matches) return;
    const now = ctx.now(), st = load();
    const hs = AH.hands({ mode: 'clubwpt', live: false }).slice().sort((a, b) => (a.t || 0) - (b.t || 0));
    const sessHands = lastSessionHands('clubwpt'), lastT = hs.length ? hs.at(-1).t : null;
    const phase = phaseOf(now, lastT, st);
    const tk = tickerModel(now, st);
    const road = ctx.road(); step = ctx.step(road.p, road.ck);
    const rl = RT.load(), log = (rl.log || []).filter(e => e.track === 'table');
    const life = LEDGER.summary({ scope: 'clubwpt' }), rp = RT.get('table'), nx0 = road.m.nextRival;
    const seen = st.seen || {}, today = dayStr(now); /* last visit day's numbers: the count-ups and "closer since" (real moves only) */
    if (seen.cur && seen.cur.day !== today) seen.prev = seen.cur;
    seen.cur = { day: today, r: rp ? Math.round(rp.r) : null, ok: life.ok, prac: log.filter(e => e.ok).length, next: nx0 ? nx0.id : null, gap: nx0 && road.m.r != null ? Math.round(nx0.r - road.m.r) : null };
    st.seen = seen;
    const prev = seen.prev && seen.prev.day !== today ? seen.prev : null;
    save(st);
    let run = 0; const lifeTrack = hs.map(h => (run += h.bb ? (h.net || 0) / h.bb : 0));
    const lifeDecs = []; for (const h of hs) for (const d of h.decisions || []) if (!d.assisted && LEDGER.isClubGraded(d)) lifeDecs.push({ bad: isMistake(d) });
    const ck = road.ck || { weeks: {} }, wk = ck.weeks && ck.weeks[ctx.isoWeek(now)];
    const top = CP.topLeak();
    const x = {
      now, phase, rating: rp, log, road, step, top, ranked: CP.rankedLeaks(), goalName: ctx.goalName, prev, prevDate: prev ? new Date(prev.day + 'T12:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '',
      life, lifeTrack, lifeDecs, session: sessionModel(sessHands),
      week: wk ? { n: (wk.answers || []).length, ok: (wk.answers || []).filter(a => a.ok).length } : null,
      streak: ctx.streak(), lit: ctx.lit(), today: ctx.today(), plan: (ctx.today() || {}).plan, tableName: ctx.tableName(),
    };
    const hero = phase === 'flag' ? heroFlag(x) : phase === 'debrief' ? heroDebrief(x) : heroGrid(x);
    const BADGE = { grid: ['Before you play', 'Plan the session'], flag: ['Just played', 'The session, scored'], debrief: ['Morning after', 'Review, then fix'] }[phase];
    const date = new Date(now).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
    const TOOLS = [['Drills', 'modeDrills'], ['Quiz', 'modeQuiz'], ['Concepts', 'modeConcepts'], ['Hands', 'menuHands'], ['Progress', 'menuProgress'], ['Analysis', 'menuAnalysis'], ['Review', 'menuReview'], ['Report', 'menuReport'], ['Library', 'menuLibrary'], ['Lab', 'menuLab'], ['Export', 'menuExport']];
    root.dataset.phase = phase;
    cashHome();
    root.innerHTML = `<header class="cn-top">
        <div class="cn-brand"><b>Poker Coach</b><span>${esc(x.tableName)} · your operation</span></div>
        <div class="cn-phase" data-phase-badge data-phase="${phase}"><i class="cn-dot"></i><b>${BADGE[0]}</b><span>${BADGE[1]}</span></div>
        <span class="cn-date">${esc(date)}</span>
        <nav class="cn-tools">${TOOLS.map(([t, id]) => `<button type="button" data-click="${id}">${t}</button>`).join('')}<button type="button" class="cn-gear" data-click="menuSettings" aria-label="Settings"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg></button></nav>
      </header>
      ${tickerTile(tk)}
      <div class="cn-grid">
        <div class="cn-cell" style="grid-area:rating">${ratingTile(x)}</div>
        <div class="cn-cell cn-hero" style="grid-area:hero" data-hero>${hero}</div>
        <div class="cn-cell" style="grid-area:rivals">${rivalsTile(x)}</div>
        <div class="cn-cell" style="grid-area:results">${resultsTile(x)}</div>
        <div class="cn-cell" style="grid-area:record">${recordTile(x)}</div>
        <div class="cn-cell" style="grid-area:move">${moveTile(x)}</div>
        <div class="cn-cell" style="grid-area:practice">${practiceTile(x)}</div>
      </div>`;
    painted = true;
    cashDock();
    countUp();
  }
  // the numbers that moved since his last visit day count up from where he last saw them (reduced motion: the end state at once)
  function countUp() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    root.querySelectorAll('[data-count-from]').forEach(el => {
      const a = +el.dataset.countFrom, b = +el.textContent, t0 = performance.now();
      if (!Number.isFinite(a) || !Number.isFinite(b)) return;
      el.classList.add('cn-counting');
      const tick = (t) => { const k = Math.min(1, (t - t0) / 1100); el.textContent = Math.round(a + (b - a) * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(tick); else el.classList.remove('cn-counting'); };
      requestAnimationFrame(tick);
    });
  }
  // the home's own Play button (#modeCash: its listener, its key P / Enter, the tests that press it) is the console's table launcher;
  // it moves into the move tile while the console is painted and back to the phone home below 1000x600 (or before a repaint)
  function cashDock() { const b = document.getElementById('modeCash'), slot = root.querySelector('.cn-play-slot'); if (b && slot) { b.setAttribute('data-launch-table', ''); slot.replaceWith(b); } }
  function cashHome() { const b = document.getElementById('modeCash'), row = document.querySelector('#homeFace .rd-row'); if (b && row && root.contains(b)) row.prepend(b); }
  root.addEventListener('click', (e) => {
    if (e.target.closest('[data-next-step]')) { step && ctx.go(step); return; }
    const c = e.target.closest('[data-click]'); if (c) { document.getElementById(c.dataset.click)?.click(); return; }
    const rv = e.target.closest('[data-open-rival]'); if (rv) { ctx.openRival(rv.dataset.openRival); return; }
    if (e.target.closest('.cn-rating, .cn-practice')) { ctx.openProgress(); return; }
    if (e.target.closest('.cn-tape, .cn-record')) { ctx.openLeaks(); return; }
  });
  const obs = () => toggle();
  new MutationObserver(obs).observe(document.getElementById('menu'), { attributes: true, attributeFilter: ['class'] });
  new MutationObserver(obs).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  mq.addEventListener?.('change', () => { painted = false; if (!mq.matches) { cashHome(); root.innerHTML = ''; } toggle(); });
  return { paint() { painted = false; toggle(); if (on()) paint(); }, toggle };
}
