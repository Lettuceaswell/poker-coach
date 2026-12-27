import { leakSentence } from './leak-words.js';
// Analysis panel (playtest note 7): one place for the analysis tools, in tabs.
// Range | History | Opponents | Board | Odds | Leaks | Stats | Tools.
// Anything that shows solver output (the solver range, opponent ranges, range equity, range-vs-range)
// is hidden behind a Show button while a decision is pending and the coach is not 'always';
// pressing it before he acts marks that decision assisted (js/history.js, VAL-PT-001).
//
// Considered from GTO Wizard / PioSolver / Flopzilla style analysis views:
//  built: range grid with hand marked + rank, solver range reveal, hand history with replay, opponent
//  ranges, board texture + draws + who it favors, pot odds + equity, leaks in BB, session stats.
//  not built tonight: an EV-per-action table (the Coach panel has NO such table: it shows the solver mix
//  per action in percent, where the hand sits in the range, and on postflop streets the mix by fifth of
//  the range; EV in BB appears only in drill review panels and hand review), a strategy-by-hand-category
//  breakdown, node-lock and multiway views (Tools links to Lab/Library).
import { handClass, className } from './coach.js';
import { EQ_VS_RANDOM } from './strength.js';
import { gridHTML } from './grid.js';
import { preflopDetail, boardTags, villainView, postflopDetail, draws } from './explain.js';
import { preflopRanges, toCombos, narrow, COMBOS, equityVsRanges } from './ranges.js';
import { describe } from './cards.js';
import { multiwayShares } from './multiway.js';
import * as AH from './all-hands.js';
import * as LEDGER from './ledger.js';

const COMBOS169 = (() => { const a = new Array(169).fill(0); COMBOS.forEach(([x, y, c]) => { a[c]++; }); return a; })();
const TABS = [['range', 'Range'], ['history', 'History'], ['opps', 'Opponents'], ['board', 'Board'], ['odds', 'Odds'], ['leaks', 'Leaks'], ['stats', 'Stats'], ['tools', 'Tools']];
const state = { tab: 'range', n: 25, show: 0, open: false, reveal: {}, key: '', res: 'all', grade: 'all', tbl: 'all', sort: 'new' };

// ---- pure helpers (also used by tools/pt-assist-test.js through window.__analysis) ----
// rank of a class among a set of classes (weights > 0), combo-weighted, strongest first: share of the set at least as strong
export function rankInSet(cls, weights) {
  const eq = EQ_VS_RANDOM;
  let above = 0, total = 0, mine = 0;
  for (let c = 0; c < 169; c++) {
    const w = (weights[c] || 0) * COMBOS169[c];
    if (w <= 0) continue;
    total += w;
    if (eq[c] > eq[cls]) above += w;
    else if (c === cls) mine = w;
  }
  if (!total) return null;
  return { top: (above + mine / 2) / total, in: (weights[cls] || 0) > 0, total };
}
// the hero's own preflop range from stored hands: classes he played (didn't fold) first time he acted in this seat
// list = the hands to read (default: the 6-max history); the Range tab passes the current table's store (B-009)
export function ownRange(H, pos, sit, list = H.history.hands) {
  const seen = new Array(169).fill(0), played = new Array(169).fill(0);
  let hands = 0;
  for (const h of list) {
    if (h.pos !== pos) continue;
    const d = (h.decisions || []).find(x => x.street === 'preflop' && x.cls != null);
    if (!d || (sit && d.sit !== sit)) continue;
    seen[d.cls]++; if (d.chosen !== 'f') played[d.cls]++; hands++;
  }
  const w = played.map((p, c) => (seen[c] ? p / seen[c] : 0));
  return { w, hands, seen };
}

const pct = (x) => `${Math.round(x * 100)}%`;
const liveDecision = (g) => !g.handOver && !g.players.find(p => p.isHero).folded && g.players.some(p => p.isHero);
const gated = (x) => liveDecision(x.game()) && x.settings.coach !== 'always';
const clubOf = (x) => x.settings && x.settings.table === 'clubwpt';
const modeOf = (x) => (clubOf(x) ? 'clubwpt' : 'six');

function showBtn(tab, what) {
  return `<div class="an-hide"><p class="small dim">${what} is the solver's work, so it is hidden while a decision is waiting.</p><button class="btn wide an-show" data-reveal="${tab}">Show ${what.toLowerCase()} (counts this decision as assisted)</button></div>`;
}

async function ensureStrat(x, n) {
  if (!x.strategies[n] || x.strategies[n] === 'loading') {
    await x.loadStrategy(n);
    for (let i = 0; i < 80 && x.strategies[n] === 'loading'; i++) await new Promise(r => setTimeout(r, 100));
  }
  const S = x.strategies[n];
  return S && S.strat ? S.strat : null;
}

// ---- tabs ----
async function tabRange(x) {
  const g = x.game(), hero = g.players.find(p => p.isHero);
  if (!hero.cards.length) return '<p class="dim">Your range appears once cards are dealt.</p>';
  const heroI = g.players.indexOf(hero), pos = g.positions()[heroI], cls = handClass(hero.cards);
  const pre = g.street === 'preflop';
  const sit = pre && x.heroTurn() ? x.sitOf() : null;
  const own = ownRange(x.H, pos, sit, AH.hands({ mode: modeOf(x), live: false }));
  const r = rankInSet(cls, own.w);
  let html = `<section><h4>Your range from ${pos}${sit ? ' ' + sit : ''}</h4>`;
  if (own.hands < 3) html += `<p class="dim small">Only ${own.hands} of your hands so far from here. Play more and your own range fills in.</p>`;
  else html += gridHTML({ weights: own.w, mark: cls });
  html += `<p class="an-big">${className(cls)}: ${r ? (r.in ? `top ${Math.max(1, Math.round(r.top * 100))} percent of your range` : `outside your usual range (it would be top ${Math.max(1, Math.round(r.top * 100))} percent of it)`) : 'not enough hands to rank yet'}</p>
    <p class="dim small">Built from ${own.hands} ${clubOf(x) ? 'ClubWPT' : '6-max'} hands you played from ${pos}. Brighter cell = you play it more often.</p></section>`;
  const on = state.reveal.range;
  html += `<section><h4>Solver range for ${pos}</h4><label class="an-toggle"><input type="checkbox" id="anSolver" ${on ? 'checked' : ''}><span>Reveal the solver range</span></label>`;
  if (on) {
    const n = g.players.filter(p => !p.out).length;
    const strat = await ensureStrat(x, n);
    if (pre) {
      const d = strat ? preflopDetail(g, heroI, strat) : null;
      if (d) {
        const played = d.mixes.map((m, c) => (m && d.reach[c] >= 0.05 ? m.filter(y => y.t !== 'f').reduce((s, y) => s + y.freq, 0) : 0));
        const rs = rankInSet(cls, played);
        html += gridHTML({ mixes: d.mixes, mark: d.cls, reach: d.reach });
        if (rs) html += `<p class="an-big">${className(cls)}: ${rs.in ? `top ${Math.max(1, Math.round(rs.top * 100))} percent of the solver range` : 'outside the solver range here'}</p>`;
      } else html += '<p class="dim">No solution for this spot yet.</p>';
    } else if (strat) {
      const { ranges } = preflopRanges(g, strat);
      let w = toCombos(ranges.get(heroI), [...g.board]);
      w = narrow(g, heroI, w);
      const by = new Float32Array(169), cnt = new Float32Array(169);
      COMBOS.forEach(([a, b, c], i) => { cnt[c]++; by[c] += w[i]; });
      let mx = 0; for (let c = 0; c < 169; c++) { by[c] = cnt[c] ? by[c] / cnt[c] : 0; mx = Math.max(mx, by[c]); }
      for (let c = 0; c < 169; c++) by[c] /= mx || 1;
      html += gridHTML({ weights: by, mark: cls });
      html += '<p class="dim small">The solver range that reaches this street from your seat, narrowed by your actions.</p>';
    } else html += '<p class="dim">No solver data for this table size.</p>';
  } else html += '<p class="dim small">Off. Turn it on to compare your own range with the solver\'s.</p>';
  return html + '</section>';
}

// History filters (Levi, 2026-12-06): won/lost, mistakes/clean, which table, and sort by newest / pot / win / loss.
// The count (10/25/50/All) picks the most recent hands first, then the filters and sort apply to those.
const HF = { // B-032: short labels, one line each
  res: [['all', 'All'], ['won', 'Won'], ['lost', 'Lost']],
  grade: [['all', 'All'], ['mistake', 'Mistakes'], ['clean', 'Clean'], ['ungraded', 'Not graded']],
  tbl: [['all', 'Both'], ['club', 'ClubWPT'], ['six', '6-max']],
  sort: [['new', 'Newest'], ['pot', 'Pot'], ['win', 'Win'], ['loss', 'Loss'], ['cost', 'Cost']],
};
const HF_WORD = { res: { won: 'Won', lost: 'Lost' }, grade: { mistake: 'Mistakes', clean: 'Clean', ungraded: 'Not graded' }, tbl: { club: 'ClubWPT', six: '6-max' }, sort: { pot: 'Biggest pot', win: 'Biggest win', loss: 'Biggest loss', cost: 'Costliest mistake' } };
// B-019 / B-046: the Mistakes filter is the one rule in js/all-hands.js (graded mistakes of either kind plus the likely-mistake
// flag); a hand's cost is its costliest priced mistake (AH.byCost order: priced first by BB, then unpriced), never a sum of kinds.
// HEAL B-114 (data): a hand's cost is the SUM of its priced mistakes (ledger.handCost, with the count); unpriced-only hands next
function costRank(h) { const c = LEDGER.handCost(h); if (!c.n) return -2; return c.bb > 0 ? c.bb : -1; }
// HEAL B-149: Clean = at least one graded decision and no mistake (likely mistakes included); Not graded = nothing graded at all
const gradedAny = (h) => (h.decisions || []).some(d => { const g = AH.gradeOf(d); return !d.assisted && (g.table || g.balanced); });
function gradeIs(h, g) {
  const mis = AH.handMistake(h);
  if (g === 'mistake') return mis;
  if (g === 'clean') return !mis && gradedAny(h);
  if (g === 'ungraded') return !mis && !gradedAny(h);
  return true;
}
// B-038 (a): ONE hand list. The Hands panel (home) and Analysis > History render this same list from the same filter state,
// so there is no second list to drift. Newest with no result/grade filter keeps the orbit groups (orbit reviews open from
// their heads); any other filter or sort is a flat list.
// B-026: orbits per table. 6-max hands keep the 6-max orbit counter (closed when it moved on); ClubWPT hands were stamped
// with that same counter, so they are grouped in blocks of 8 hands by hand number (one 8-handed orbit), closed once the block
// is full or a later ClubWPT hand exists. Keys never collide: 's<orbit>' / 'c<block>'.
export const CLUB_ORBIT = 8;
export function orbitOf(h) { return h.mode === 'clubwpt' ? { key: 'c' + Math.ceil(h.no / CLUB_ORBIT), n: Math.ceil(h.no / CLUB_ORBIT), club: true } : { key: 's' + h.orbit, n: h.orbit, club: false }; }
export function orbitHands(H, key) {
  const club = String(key)[0] === 'c', n = +String(key).replace(/^[sco]/, '');
  if (String(key)[0] === 'o') return H.clubOrbit(n); /* loose-table orbits closed by his BB hand */
  return club ? H.clubHands().filter(h => Math.ceil(h.no / CLUB_ORBIT) === n) : H.history.hands.filter(h => h.orbit === n);
}
function orbitClosed(H, o) {
  if (!o.club) return o.n < H.history.orbit;
  const ch = H.clubHands(), last = ch.length ? ch[ch.length - 1].no : 0;
  return last > o.n * CLUB_ORBIT || ch.filter(h => Math.ceil(h.no / CLUB_ORBIT) === o.n).length >= CLUB_ORBIT;
}
function orbitGroupsHTML(x, hands) {
  const H = x.H, keys = [...new Set(hands.map(h => orbitOf(h).key))];
  return keys.map(k => {
    const shown = hands.filter(h => orbitOf(h).key === k), o = orbitOf(shown[0]), whole = orbitHands(H, k);
    const net = whole.reduce((s, h) => s + h.net / h.bb, 0);
    const closed = orbitClosed(H, o);
    const cnt = shown.length < whole.length ? `showing ${shown.length} of ${whole.length} hands` : `${whole.length} hand${whole.length > 1 ? 's' : ''}`;
    return `<div class="orbit-group"><button class="orbit-head" data-orbit="${k}" ${closed ? '' : 'disabled'}>
      <b>Orbit ${o.n}</b><span class="dim">${o.club ? 'ClubWPT' : '6-max'} · ${cnt}${closed ? ' · review' : ' · in progress'}</span>
      <span class="${net >= 0 ? 'up' : 'down'}">${net >= 0 ? '+' : ''}${net.toFixed(1)} BB</span></button>
      <div class="hrows">${x.handRows(shown)}</div></div>`;
  }).join('');
}
const TBL_WORD = { all: 'both tables', club: 'ClubWPT', six: '6-max' };
export function handListHTML(x) {
  const H = x.H, every = H.allHands(); // both tables, newest last
  const segOf = (key, opts) => `<div class="seg an-seg hf-seg" data-hf="${key}">${opts.map(([v, l]) => `<button data-hfv="${v}" class="${state[key] === v ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  const nSeg = `<div class="seg an-seg" data-key="n">${[10, 25, 50, 'all'].map(v => `<button data-n="${v}" class="${String(state.n) === String(v) ? 'on' : ''}">${v === 'all' ? 'All' : v}</button>`).join('')}</div>`;
  // B-032: the filters sit behind one chip (closed by default) so the hands come first; the chip names what is on
  const row = (k, label, seg) => `<div class="hf-row"><span class="hf-k">${label}</span>${seg}</div>`;
  const on = ['res', 'grade', 'tbl', 'sort'].map(k => HF_WORD[k][state[k]]).filter(Boolean);
  const chip = `<button class="hl-chip${on.length ? ' has' : ''}" data-hl-toggle aria-expanded="${state.open ? 'true' : 'false'}">Filters${on.length ? `: ${on.join(' · ')}` : ''}<i aria-hidden="true">${state.open ? '▴' : '▾'}</i></button>`;
  const filters = `<div class="hf"${state.open ? '' : ' hidden'}>${row('res', 'Result', segOf('res', HF.res))}${row('grade', 'Grade', segOf('grade', HF.grade))}${row('tbl', 'Table', segOf('tbl', HF.tbl))}${row('sort', 'Sort', segOf('sort', HF.sort))}${row('n', 'Page', nSeg)}</div>`;
  if (!every.length) return '<p class="dim">No hands yet.</p>';
  const all = every.filter(h => state.tbl === 'all' || (state.tbl === 'club') === (h.mode === 'clubwpt'));
  // B-026: filters and sort apply to every stored hand; the list shows a page (10/25/50/All) and "Show more" adds a page
  let hands = all.slice().reverse().filter(h => (state.res === 'all' || (state.res === 'won' ? h.net > 0 : h.net < 0)) && (state.grade === 'all' || gradeIs(h, state.grade)));
  if (state.sort === 'pot') hands.sort((a, b) => H.potOf(b) - H.potOf(a));
  else if (state.sort === 'win') hands.sort((a, b) => b.net / b.bb - a.net / a.bb);
  else if (state.sort === 'loss') hands.sort((a, b) => a.net / a.bb - b.net / b.bb);
  else if (state.sort === 'cost') hands.sort((a, b) => costRank(b) - costRank(a));
  const page = state.n === 'all' ? hands.length : state.n;
  const show = state.n === 'all' ? hands.length : Math.max(page, state.show || 0);
  const shown = hands.slice(0, show), left = hands.length - shown.length;
  const net = shown.reduce((s, h) => s + h.net / h.bb, 0);
  const filtered = hands.length !== all.length;
  // scope on every total: how many are shown, of how many matching, of how many stored, which tables
  const scope = `Showing ${shown.length} of ${hands.length}${filtered ? ` matching (${all.length} stored)` : ' stored'} hands · ${TBL_WORD[state.tbl]} · ${net >= 0 ? '+' : ''}${net.toFixed(1)} BB on these ${shown.length}.`;
  const grouped = state.sort === 'new' && state.res === 'all' && state.grade === 'all';
  const list = !hands.length ? '<p class="dim">No hands match these filters.</p>'
    : grouped ? `<div class="an-hands">${orbitGroupsHTML(x, shown)}</div>` : `<div class="hrows an-hands">${x.handRows(shown)}</div>`;
  const more = left > 0 ? `<button class="btn wide hl-more" data-hl-more>Show ${Math.min(page, left)} more · ${left} left</button>` : '';
  return `<div class="hl" data-hand-list>${chip}${filters}<p class="small dim an-count" data-scope>${scope} Tap a hand to replay it.</p>${list}${more}</div>`;
}
// one click handler for the list wherever it is shown (the host element is re-rendered in place)
export function mountHandList(x, host) {
  const paint = () => { host.innerHTML = handListHTML(x); };
  host.addEventListener('click', (e) => {
    const n = e.target.closest('[data-n]');
    if (n) { state.n = n.dataset.n === 'all' ? 'all' : +n.dataset.n; state.show = 0; return paint(); }
    const hv = e.target.closest('[data-hfv]');
    if (hv) { const k = hv.closest('[data-hf]').dataset.hf; state[k] = hv.dataset.hfv; state.show = 0; if (k === 'grade' && hv.dataset.hfv === 'mistake' && state.sort === 'new') state.sort = 'cost'; return paint(); }
    if (e.target.closest('[data-hl-toggle]')) { state.open = !state.open; return paint(); }
    if (e.target.closest('[data-hl-more]')) { const page = state.n === 'all' ? 0 : state.n; state.show = Math.max(page, state.show || 0) + page; return paint(); }
  });
  paint();
}
const tabHistory = () => '<div class="hl-host" data-hl-host></div>';

async function tabOpps(x) {
  const g = x.game();
  const opps = g.players.map((p, i) => ({ p, i })).filter(({ p }) => !p.isHero && !p.folded && !p.out);
  if (!opps.length || !liveDecision(g)) return '<p class="dim">Opponent ranges show while a hand is in progress.</p>';
  if (gated(x) && !state.reveal.opps) return showBtn('opps', 'Opponent ranges');
  const heroI = g.players.findIndex(p => p.isHero);
  const n = g.players.filter(p => !p.out).length;
  const strat = await ensureStrat(x, n);
  return opps.map(({ p, i }) => {
    const v = villainView(g, i, heroI, strat);
    return `<section><h4>${g.positions()[i]}</h4>${gridHTML({ weights: v.weights, legend: false })}<p class="small dim">Plays about ${pct(v.width)} of hands to get here${v.eq != null ? `; your hand wins ${pct(v.eq)} against it` : ''}.</p></section>`;
  }).join('');
}

async function tabBoard(x) {
  const g = x.game(), hero = g.players.find(p => p.isHero);
  if (!g.board || !g.board.length || !hero) return /* B-064: before the first deal the game has no board array */ '<p class="dim">No board yet. The board read starts on the flop.</p>';
  const tags = boardTags(g.board);
  const dr = hero.cards.length && !hero.folded ? draws(hero.cards, g.board) : [];
  let html = `<section><h4>Texture</h4><div class="tags">${tags.map(t => `<span>${t}</span>`).join('')}</div>
    <p class="small dim">${describe([...hero.cards, ...g.board])}${dr.length ? '; you have ' + dr.join(' and ') : ''}.</p></section>`;
  const heroI = g.players.indexOf(hero);
  if (gated(x) && !state.reveal.board) return html + `<section><h4>Who the board favors</h4>${showBtn('board', 'Range advantage')}</section>`;
  const n = g.players.filter(p => !p.out).length;
  const strat = await ensureStrat(x, n);
  if (!strat || hero.folded) return html;
  const d = postflopDetail(g, heroI, strat, null);
  if (d.read && d.read.equity != null) {
    html += `<section><h4>Who the board favors</h4><div class="vs"><span>You ${pct(d.read.equity)}</span><i><b style="width:${Math.round(d.read.equity * 100)}%"></b></i><span>${d.read.them} ${pct(1 - d.read.equity)}</span></div>
      <p class="small dim">Range against range. Strongest 10 percent of hands on this board: ${pct(d.read.nutsYou)} of your range, ${pct(d.read.nutsThem)} of theirs.</p></section>`;
  } else if (n > 2 && g.players.filter(q => !q.folded && !q.out).length > 2) {
    const m = multiwayShares(g, strat);
    if (m) {
      const rows = m.players.map(r => `<div class="vs"><span>${r.hero ? 'You, ' : ''}${r.pos}</span><i><b style="width:${Math.round(r.share * 100)}%"></b></i><span>${pct(r.share)}</span></div>`).join('');
      const verdict = m.favorite ? `The board favors ${m.favorite.hero ? 'your range' : m.favorite.pos + "'s range"} (${pct(m.favorite.share)} against a fair share of ${pct(1 / m.players.length)}).` : 'No single favorite: no range leads its fair share by enough to matter.';
      html += `<section><h4>Who the board favors</h4>${rows}<p class="an-big">${verdict}</p>
        <p class="small dim">Each player's range against the others, ties split. ${m.exactBoard ? 'The board is complete, so this is each range on exactly these five cards.' : 'Estimate: the cards still to come are dealt at random, so the numbers move a point or two between looks.'} It compares ranges, not your actual hand.</p></section>`;
    } else html += '<section><h4>Who the board favors</h4><p class="dim small">No range data for this pot.</p></section>';
  } else html += '<section><h4>Who the board favors</h4><p class="dim small">Shown for heads-up pots.</p></section>';
  return html;
}

async function tabOdds(x) {
  const g = x.game(), hero = g.players.find(p => p.isHero);
  if (!liveDecision(g) || !hero.cards.length) return '<p class="dim">Pot odds and equity show while you have a hand in progress.</p>';
  const pot = g.totalPot / g.bb;
  const L = x.heroTurn() ? g.legal() : null;
  let html = `<section><h4>Pot odds</h4><div class="f-line">Pot ${+pot.toFixed(1)} BB</div>`;
  if (L && L.toCall > 0) {
    const need = L.toCall / (g.totalPot + L.toCall);
    html += `<div class="f-line">To call ${+(L.toCall / g.bb).toFixed(1)} BB into ${+pot.toFixed(1)} BB</div><div class="f-line">You need ${pct(need)} equity to break even</div>`;
  } else if (L) html += '<div class="f-line">Nothing to call: checking is free</div>';
  else html += '<div class="f-line">Waiting for your turn</div>';
  html += '</section>';
  if (gated(x) && !state.reveal.odds) return html + `<section><h4>Your equity</h4>${showBtn('odds', 'Equity against their ranges')}</section>`;
  const heroI = g.players.indexOf(hero), n = g.players.filter(p => !p.out).length;
  const strat = await ensureStrat(x, n);
  const { ranges } = preflopRanges(g, strat);
  const dead = [...hero.cards, ...g.board];
  const vs = g.players.map((p, i) => ({ p, i })).filter(({ p, i }) => i !== heroI && !p.folded && !p.out).map(({ i }) => narrow(g, i, toCombos(ranges.get(i), dead)));
  const eq = vs.length ? equityVsRanges(hero.cards, g.board, vs, 600) : null;
  html += `<section><h4>Your equity</h4>${eq != null ? `<div class="vs"><span>${pct(eq)}</span><i><b style="width:${Math.round(eq * 100)}%"></b></i><span>${vs.length} opponent${vs.length > 1 ? 's' : ''}</span></div><p class="small dim">Simulated against what the solver says they hold here.</p>` : '<p class="dim small">Not enough information for an equity number.</p>'}</section>`;
  return html;
}

// Leaks, both tables (B-009): ClubWPT postflop (vs this table), ClubWPT preflop (vs this table; Balanced apart, B-198) and 6-max
// (Balanced). HEAL W1-LEDGER: every list and count from js/ledger.js, ranked the same way as the home card (B-177); ClubWPT
// postflop rows priced in BB per 100 hands played with n and an early-read flag (B-132 / B-120); closed leaks listed apart (B-136).
const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const preCost = (l) => (l.ev ? `−${l.ev.toFixed(1)} BB · ${l.n}×` : `${l.n}×, no BB price`);
const leakRows = (leaks) => `<div class="leaks">${leaks.map((l, k) => `<div class="leak" data-pre-leak="${esc(l.key)}" data-kind="${l.kind}"><b>${k + 1}</b><span>${leakSentence(l)}</span><em>${preCost(l)}</em></div>`).join('')}</div>`;
function tabLeaks(x) {
  const club = AH.clubPostLeaks(), open = club.filter(l => !l.closed && !l.strong && !l.other), firm = club.filter(l => l.strong), shut = club.filter(l => l.closed), other = club.filter(l => l.other);
  const preT = LEDGER.preLeaks('clubwpt', { kind: 'table' }).slice(0, 12), preB = LEDGER.preLeaks('clubwpt', { kind: 'balanced' }).slice(0, 12), six = LEDGER.preLeaks('six').slice(0, 12);
  const row = (l, k) => `<div class="leak${l.closed ? ' leak-done' : ''}" data-club-leak="${l.id}" data-per100h="${l.per100}"><b>${l.closed ? '&#10003;' : l.other ? '·' : k + 1}</b><span>${esc(l.words)}</span><em style="text-align:right">−${l.per100.toFixed(1)} BB<br><small>per 100 hands<br>${l.n} spot${l.n === 1 ? '' : 's'}${l.early ? ', early' : ''}</small></em></div>`;
  const sec = {
    clubPost: club.length ? `<h4 class="an-sec">ClubWPT postflop · vs this table</h4><div class="leaks">${open.map(row).join('')}</div>${other.length ? `<div class="leaks">${other.map(row).join('')}</div>` : ''}${firm.length ? `<div class="sec-h">Strong now, not closed yet</div><div class="leaks">${firm.map(row).join('')}</div>` : ''}${shut.length ? `<div class="sec-h">Closed</div><div class="leaks">${shut.map(row).join('')}</div>` : ''}<p class="small dim">BB lost per 100 hands you played at ClubWPT (all time), against the table answer; biggest first, the same number and order as the home card. With few spots a leak's cost is steadied toward your average, so one big hand cannot put it on top. "Early read" = under 10 spots, listed last.</p>` : '',
    clubPre: preT.length ? `<h4 class="an-sec">ClubWPT preflop · vs this table</h4>${leakRows(preT)}` : '',
    clubPreBal: preB.length ? `<h4 class="an-sec">ClubWPT preflop · Balanced (no table answer; kept apart)</h4>${leakRows(preB)}` : '',
    six: six.length ? `<h4 class="an-sec">6-max · Balanced</h4>${leakRows(six)}` : '',
  };
  const order = clubOf(x) ? ['clubPost', 'clubPre', 'clubPreBal', 'six'] : ['six', 'clubPost', 'clubPre', 'clubPreBal'];
  const body = order.map(k => sec[k]).join('');
  const c = LEDGER.decisionCounts({ scope: modeOf(x) });
  return `${body || '<p class="dim">No leaks yet at either table. Decisions made with the solver pick on screen are not counted.</p>'}
    <p class="small dim" data-counted>At the ${clubOf(x) ? 'ClubWPT' : '6-max'} table (all stored hands): ${c.graded} of ${c.all} decisions graded and counted (${c.ungraded} not graded, ${c.assisted} assisted).</p>`;
}

// HEAL B-120 / B-126 / B-150 / B-210 / B-246: "This table" holds only this table's numbers; lifetime numbers live in the long-run
// block; every count says what it counts and of how many; one accuracy rule (Fine counts as right) shared with Progress and Report.
function tabStats(x) {
  const s = x.session, mode = modeOf(x), h = x.H.history;
  const t = s.t0 ? LEDGER.summary({ scope: mode, window: 'session', since: s.t0 }) : null;
  const net = s.net / x.bb;
  const rows = [
    ['Hands this table', s.hands], ['Net this table', `${net >= 0 ? '+' : ''}${net.toFixed(1)} BB`],
    [`Preflop accuracy this table (${clubOf(x) ? 'chip grade' : 'Balanced'}, unassisted)`, s.pfN ? `${Math.round(100 * s.pfGood / s.pfN)}% of ${s.pfN}` : 'no data'],
  ];
  if (t) {
    if (clubOf(x)) rows.push(['Postflop graded spots this table (vs this table)', t.n ? `${t.pct}% right of ${t.n}` : 'none yet']);
    rows.push(['Decisions this table', `${t.decisions - t.assisted - t.ungraded} graded of ${t.decisions} (${t.ungraded} not graded, ${t.assisted} assisted)`]);
  }
  const line = ([k, v]) => `<div class="f-line an-stat"><span>${k}</span><b>${v}</b></div>`;
  const order = clubOf(x) ? ['clubwpt', 'six'] : ['six', 'clubwpt'];
  const long = order.map((m, i) => longRun(m, i === 0, x)).join('');
  return `<section><h4 class="an-sec">This table</h4>${rows.map(line).join('')}</section>${long}`;
}
// B-041 / HEAL: the long run, from js/ledger.js (stored hands + hands past the 400-hand store); a new table never resets it.
// vs this table and Balanced stay on separate lines; at ClubWPT there is no Balanced postflop grade, said so (B-210).
function longRun(mode, always, x) {
  const all = LEDGER.summary({ scope: mode, window: 'all' }), d30 = LEDGER.summary({ scope: mode, window: 'days', days: 30 });
  if (!all.hands && !always) return '';
  const name = mode === 'clubwpt' ? 'ClubWPT' : '6-max';
  const sign = (v) => `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(1)} BB`;
  if (!all.hands) return `<section data-long-run="${mode}"><h4 class="an-sec">${name} · long run</h4><p class="dim small">No ${name} hands stored yet.</p></section>`;
  const w = all.winrate, dr = AH.drillStats(mode), c = LEDGER.decisionCounts({ scope: mode });
  const rows = [
    [`${all.label}`, `${sign(all.net)}${all.legacyHands ? ` (results of ${all.hands - all.legacyHands} hands)` : ''}`],
    ['Win rate per 100 hands', w ? `${sign(w.per100)}${w.n >= 30 ? ` (${sign(w.lo)} to ${sign(w.hi)})` : ' (under 30 hands: not sure yet)'}` : 'no data'],
    [`${d30.label} (${d30.hands} hand${d30.hands === 1 ? '' : 's'})`, d30.hands ? sign(d30.net) : 'no hands'],
  ];
  if (mode === 'clubwpt') {
    rows.push(['Postflop graded spots (vs this table)', all.n ? `${all.pct}% right of ${all.n} (Fine counts as right)` : 'none yet']);
    rows.push(['BB lost to postflop mistakes per 100 hands, vs this table', all.n ? all.per100Hands.toFixed(1) : 'no graded spot']);
    rows.push(['Preflop graded vs this table', all.pre.table.n ? `${all.pre.table.n - all.pre.table.m} right of ${all.pre.table.n}` : 'none yet']);
    rows.push(['Preflop graded Balanced (no table answer)', all.pre.balanced.n ? `${all.pre.balanced.n - all.pre.balanced.m} right of ${all.pre.balanced.n}` : 'none']);
    rows.push(['Balanced postflop', 'not measured at this table']);
  } else {
    rows.push(['Graded spots (Balanced)', all.n ? `${all.pct}% right of ${all.n}` : 'none yet']);
    rows.push(['BB lost to mistakes per 100 hands, Balanced', all.n && all.m > all.unpriced ? all.per100Hands.toFixed(1) : 'no priced mistake']);
  }
  rows.push(['Decisions counted', `${c.graded} graded of ${c.all} stored (${c.ungraded} not graded, ${c.assisted} assisted)`]);
  rows.push([mode === 'clubwpt' ? 'Warm-up and drill postflop answers without a mistake' : 'Drills answered right', `${dr.ok} of ${dr.n}`]);
  if (mode === 'six') rows.push(['Calibration', x.H.history.calib.n ? `${x.H.history.calib.hits} of ${x.H.history.calib.n} caught` : 'no data']);
  const note = mode === 'clubwpt' ? all.balancedPost.why : `Mistake BB counts only mistakes with a real BB price${all.unpriced ? `; ${all.unpriced} mistake${all.unpriced > 1 ? 's have' : ' has'} no BB price and ${all.unpriced > 1 ? 'are' : 'is'} counted, not priced` : ''}.`;
  return `<section data-long-run="${mode}"><h4 class="an-sec">${name} · long run</h4>${rows.map(([k, v]) => `<div class="f-line an-stat"><span>${k}</span><b>${v}</b></div>`).join('')}
    <p class="small dim">Unaffected by starting a new table; hands past the 400 the app keeps still count here. ${note} Assisted decisions are left out.</p></section>`;
}

function tabTools(x) {
  const btn = (id, t, sub) => `<button class="btn wide an-tool" data-tool="${id}"><span>${t}</span><small class="dim">${sub}</small></button>`;
  const coachOk = x.heroTurn() && x.cs();
  return `<div class="an-tools">
    ${btn('coach', 'Why? / Coach', coachOk ? 'Shows the solver pick; counts as assisted' : 'Available on your turn')}
    ${btn('hands', 'Hands by orbit', 'Orbit reviews')}${btn('leaks', 'Leaks', 'Ranked by BB lost')}
    ${btn('progress', 'Progress', 'Trends per session')}${btn('library', 'Library', 'Solved spots')}${btn('lab', 'Lab', 'Solve a spot yourself')}
    ${btn('review', 'Review', 'Your decisions vs the solver')}${btn('report', 'Report', 'BB lost by position')}${btn('export', 'Export', 'Take your data out')}</div>`;
}

export const _tabs = { leaks: (x) => tabLeaks(x), stats: (x) => tabStats(x) }; // node tests (tools/heal/ledger-test.js)
const RENDER = { range: tabRange, history: tabHistory, opps: tabOpps, board: tabBoard, odds: tabOdds, leaks: tabLeaks, stats: tabStats, tools: tabTools };

// B-055: Range, Opponents, Board and Odds read the hand in play. With no hand live (home screen, between hands, folded) Analysis
// opens on History and those tabs are greyed (still tappable: each says what it needs). A live hand brings Range back.
const LIVE_TABS = new Set(['range', 'opps', 'board', 'odds']);
const handLive = (x) => { const g = x.game(); return !!(g && g.players && liveDecision(g)) && !(typeof document !== 'undefined' && document.getElementById('menu')?.classList.contains('on')); };
export function openAnalysis(x) {
  const g = x.game(), live = handLive(x);
  if (!live && LIVE_TABS.has(state.tab)) { state.tab = 'history'; state.autoHist = true; }
  else if (live && state.autoHist && state.tab === 'history') { state.tab = 'range'; state.autoHist = false; }
  const key = `${g.handNo}:${g.street}:${x.heroTurn()}`;
  if (state.key !== key) state.reveal = {}; // a reveal covers one decision only: the next street or turn hides it again and counts again
  state.key = key;
  const shell = `<div class="an" data-feature-tab="analysis"><div class="an-tabs" role="tablist">${TABS.map(([k, t]) => `<button role="tab" data-tab="${k}" class="${state.tab === k ? 'on' : ''}${!live && LIVE_TABS.has(k) ? ' an-off' : ''}"${!live && LIVE_TABS.has(k) ? ' title="Shows during a hand"' : ''}>${t}</button>`).join('')}</div><div class="an-body"></div></div>`;
  x.openPanel('Analysis', shell);
  const root = x.panelView().querySelector('.an');
  const body = root.querySelector('.an-body');
  // B-064: the body only ever shows the tab that is lit. It clears at once (a slow tab shows "Loading" instead of the last
  // tab's text), a result from an older draw is dropped (token), and a tab that throws says so instead of leaving stale text.
  let tok = 0;
  const draw = async () => {
    root.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === state.tab));
    const tab = state.tab, my = ++tok;
    body.dataset.anTab = tab; body.innerHTML = '<p class="dim small an-wait">Loading…</p>';
    let html;
    try { html = await RENDER[tab](x); } catch (e) { html = `<p class="dim">This tab could not load right now (${String(e && e.message || e).replace(/[<>&]/g, '')}).</p>`; }
    if (my !== tok || state.tab !== tab) return;
    body.innerHTML = html;
    const host = body.querySelector('[data-hl-host]'); if (host) mountHandList(x, host);
  };
  root.addEventListener('click', async (e) => {
    const t = e.target.closest('[data-tab]');
    if (t) { state.tab = t.dataset.tab; state.autoHist = false; return draw(); }
    const rv = e.target.closest('[data-reveal]');
    if (rv) { state.reveal[rv.dataset.reveal] = true; x.markAssisted(); return draw(); }
    const tool = e.target.closest('[data-tool]');
    if (tool) x.tools[tool.dataset.tool]?.();
  });
  root.addEventListener('change', (e) => {
    if (e.target.id !== 'anSolver') return;
    state.reveal.range = e.target.checked;
    if (e.target.checked) x.markAssisted();
    draw();
  });
  draw();
}
export const analysisState = state;
