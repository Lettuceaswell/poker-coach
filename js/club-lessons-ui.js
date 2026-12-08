// ClubWPT lessons UI: Ladder rungs, Drills, Today and the warm-up when the table preset is ClubWPT (js/club-lessons.js
import { keepSpot } from './trust-gate.js';
// holds the logic). Before or after a session only: nothing here is reachable from a hand in progress.
// Answers are "vs this table" (green: the coach's pick) with Balanced beside it in white where one exists.
// Learning design as the 6-max ladder: one idea, a worked example, then retrieval practice with immediate feedback
// (Roediger & Karpicke 2006); items interleave the focus leak's lesson with the others (Rohrer & Taylor 2007).
import * as CL from './club-lessons.js';
import { installPostLadder } from './club-post-ui.js';
import * as CP from './club-post.js';
import * as PD from './club-post-drills.js';
import { LEAK_WORDS } from './club-post-leaks.js';
import { tablePanelHTML, balancedPanelHTML, gradeOptions } from './br-view.js';
import { DEF_SEC_DRILL } from './today.js';

const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let DATA = null, loading = null;
function loadData() {
  if (loading) return loading;
  loading = (async () => { try { DATA = await (await fetch(new URL('../data/club-lessons.json', import.meta.url))).json(); } catch { DATA = null; } })();
  return loading;
}
let POST = null, postLoading = null;
function loadPost() {
  if (postLoading) return postLoading;
  postLoading = (async () => { try { const d = await (await fetch(new URL('../data/postflop-club-drills.json', import.meta.url))).json(); if (d && Array.isArray(d.spots)) d.spots = d.spots.filter(keepSpot); POST = d && Array.isArray(d.spots) && d.spots.length ? d : null; } catch { POST = null; } })();
  return postLoading;
}
const SG = { s: '\u2660', h: '\u2665', d: '\u2666', c: '\u2663' }, SI = { s: 0, h: 1, d: 2, c: 3 };
const cardH = (c) => `<div class="card s-${SI[c[1]]}"><span class="rk">${c[0] === 'T' ? '10' : c[0]}</span><span class="st">${SG[c[1]]}</span></div>`;
const median = (a) => { const t = [...a].sort((x, y) => x - y), m = t.length >> 1; return t.length % 2 ? t[m] : (t[m - 1] + t[m]) / 2; };
// measured seconds per item from his recent club sessions (>= 5 items each); the default until there is a measurement
export function paceSec() {
  const xs = CL.load().sessions.filter(x => x.items && x.items.n >= 5 && x.items.secs > 0).slice(-5).map(x => x.items.secs / x.items.n);
  return xs.length ? Math.max(10, median(xs)) : DEF_SEC_DRILL; // nobody reads and decides a postflop spot in under 10 s: a faster median is a skipped session
}
export const TODAY_SEC = 300;
const bbText = (r) => r.bb == null ? 'not priced yet' : `${r.bb >= 0 ? '+' : ''}${(r.bb / 100).toFixed(2)} BB per spot`;
const SEC_PER_ITEM = 24;

export function installClubLessons(ctx) {
  const { H } = ctx;
  const topKey = () => { const l = H.topLeaks(1, 'clubwpt')[0]; return l ? l.key : ''; };
  const view = () => ctx.panelView();
  const PU = installPostLadder(ctx);

  // ---------- ladder ----------
  function listHTML() {
    const SUPERSEDED = new Set(['fold-river', 'fewer-bluffs', 'thin-value', 'multiway-cbet']); // now the club-post-* rungs
    const rows = CL.rank(DATA).filter(r => !SUPERSEDED.has(r.id)).map((r, i) => `<button class="rung" data-rung-id="${CL.rungId(r.id)}" data-bb="${r.bb ?? ''}" data-rung-rank="${i + 1}">
      <span class="rung-n">${i + 1}</span><span class="rung-body"><span class="rung-name">${esc(r.name)}</span>
      <span class="rung-sub small dim">Worth about ${esc(bbText(r))}${r.bb == null ? '' : ` (spots in the simulation: ${r.n}, 95% range ±${(r.ci / 100).toFixed(2)})${Math.abs(r.bb) <= r.ci ? ', not clearly different from zero yet' : ''}`} · vs this table</span></span></button>`).join('');
    return `<div class="ladder" data-club-ladder="1"><p class="ladder-place">ClubWPT lessons, best-paying first</p>
      <p class="small dim">Each lesson is one idea, a worked example and drills. The BB value comes from simulated hands against a model of the ClubWPT pool: what following the lesson earns over the common mistake, in the spots where it comes up. The pool is a model, not your table.</p>
      <div class="rung-list" data-post-rungs="1">${PU.rowsHTML()}</div>
      <p class="small dim">Before the flop</p><div class="rung-list">${rows}</div></div>`;
  }
  async function openLadder() { await Promise.all([loadData(), PU.load()]); showList(); }
  PU.setList(() => showList());
  function showList() {
    ctx.openPanel('Ladder', listHTML());
    view().addEventListener('click', (e) => { const b = e.target.closest('[data-rung-id]'); if (!b || b.disabled) return; if (b.dataset.rungId.startsWith('club-post-')) PU.showRung(b.dataset.rungId); else showIdea(b.dataset.rungId.slice(5)); });
  }
  function showIdea(id) {
    const L = CL.LESSONS[id], r = CL.rank(DATA).find(x => x.id === id), ex = L.example;
    ctx.openPanel('Ladder', `<div class="rung-screen" data-club-part="idea" data-club-lesson="${id}">
      <div class="rung-head"><button class="btn ghost rung-back" type="button" data-club-list="1">All lessons</button></div>
      <h3 class="rung-title">${esc(L.name)}</h3><p class="rung-idea">${esc(L.idea)}</p>
      <p class="small dim">Worth about ${esc(bbText(r))} in the pool model, vs this table.</p>
      <h4>Worked example</h4><p class="drill-spot">${esc(ex.spot)}</p>
      <div data-answer="table"><div class="mixrow pick"><span>vs this table</span><b class="picked">${esc(ex.answer)}</b></div></div>
      <p class="small">${esc(ex.why)}</p>
      <div class="rung-bar"><button class="btn primary wide" type="button" data-club-start="1">Start the drills</button></div></div>`, '', { replace: true });
    const v = view();
    v.querySelector('[data-club-list]').addEventListener('click', showList);
    v.querySelector('[data-club-start]').addEventListener('click', () => runSession('rung', { lesson: id }));
  }

  // ---------- items ----------
  // S: {kind, items:[{lesson, drill, focus}], i, results[], t0}
  let S = null;
  function itemHTML(it) {
    const d = CL.LESSONS[it.lesson].drills[it.drill], total = S.items.length;
    const lab = { rung: 'Drill', drills: 'Drill', today: 'Today item', warmup: 'Warm-up item' }[S.kind];
    return `<div class="rung-screen club-item" data-club-part="item" data-club-item="${it.lesson}" data-top-leak="${it.focus ? 1 : 0}" data-club-index="${S.i}" data-club-total="${total}" ${S.kind === 'today' ? `data-today="drill" data-today-index="${S.i}" data-today-total="${total}"` : ''}>
      <div class="rung-head"><button class="btn ghost rung-back" type="button" data-club-exit="1">Stop</button><p class="small dim">${lab} ${S.i + 1} of ${total} · ${esc(CL.LESSONS[it.lesson].name)}${it.focus && S.kind !== 'rung' ? ' · your top ClubWPT leak' : ''}</p></div>
      <div class="drill"><p class="drill-spot">${esc(d.spot)}</p>
      <div class="drill-acts">${d.opts.map((o, i) => `<button class="btn" data-i="${i}">${esc(o)}</button>`).join('')}</div>
      <div class="drill-out"></div></div></div>`;
  }
  function showItem() {
    if (S.i >= S.items.length) return finish();
    const it = S.sess ? S.sess.next() : S.items[S.i];
    if (it && it.kind === 'post') return showPost(it);
    if (it && it.kind === 'lesson') { const fi = CL.planItems(S.focusLesson, 1, DATA)[0]; S.items[S.i] = Object.assign(it, fi, { focus: false }); }
    if (S.items[S.i].lesson === 'refresher') return showRefresher();
    const it2 = S.items[S.i], d = CL.LESSONS[it2.lesson].drills[it2.drill];
    ctx.openPanel(S.kind === 'rung' ? 'Ladder' : S.kind === 'drills' ? 'Drills' : S.kind === 'warmup' ? 'Warm-up' : 'Today', itemHTML(it2), '', { replace: true });
    const v = view(); v.querySelector('[data-club-exit]').addEventListener('click', finish);
    const acts = v.querySelector('.drill-acts');
    acts.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-i]'); if (!b || acts.dataset.done) return;
      acts.dataset.done = '1';
      const i = +b.dataset.i, ok = i === d.table;
      S.results.push({ lesson: it2.lesson, ok, focus: it2.focus });
      CL.noteDrill(it2.lesson, ok);
      acts.querySelectorAll('button').forEach((x, k) => { x.disabled = true; if (k === i) x.classList.add('chosen'); if (k === d.table) x.classList.add('coach-pick'); });
      const bal = d.balanced == null
        ? `<p class="small dim" data-answer="balanced-none">Balanced: no single answer, it mixes. ${esc(d.balancedNote)}</p>`
        : `<div class="small" data-answer="balanced"><span>Balanced</span>: <span data-pick="${d.balanced}">${esc(d.opts[d.balanced])}</span> <span class="dim">(${esc(d.balancedNote)}; approximate, not a computed 8-seat solve)</span></div>`;
      v.querySelector('.drill-out').innerHTML = `<p><span class="grade ${ok ? 'g' : 'r'}">${ok ? 'Right' : 'Not this table'}</span> ${ok ? 'That is the play against this table.' : 'Against this table the better play is the green one.'}</p>
        <div data-answer="table"><div class="mixrow pick"><span>vs this table</span><b class="picked">${esc(d.opts[d.table])}</b></div></div>
        <p class="small">${esc(d.why)}</p>${bal}`;
      const bar = document.createElement('div'); bar.className = 'drill-next-bar';
      bar.innerHTML = `<button class="btn primary wide drill-next" type="button" data-club-next="1"${S.kind === 'today' ? ' data-today-next' : ''}>${S.i + 1 >= S.items.length ? 'Finish' : 'Next'}</button>`;
      v.appendChild(bar);
      bar.querySelector('button').addEventListener('click', (ev) => { ev.stopPropagation(); S.i++; showItem(); });
    });
  }
  function refresherItem() { // one read-the-table refresher (text only; the live drill lives in Read the table)
    return { lesson: 'refresher' };
  }
  function showRefresher() {
    ctx.openPanel('Warm-up', `<div class="rung-screen club-item" data-club-part="refresher" data-club-index="${S.i}" data-club-total="${S.items.length}">
      <div class="rung-head"><p class="small dim">Warm-up item ${S.i + 1} of ${S.items.length} · read the table</p></div>
      <div class="drill"><p class="drill-spot">One player has limped in 5 of the last 6 hands, called every raise to see the flop, and never raised. What is he?</p>
      <div class="drill-acts"><button class="btn" data-i="0">Calling station</button><button class="btn" data-i="1">Tight regular</button><button class="btn" data-i="2">Maniac</button></div><div class="drill-out"></div></div></div>`, '', { replace: true });
    const v = view(), acts = v.querySelector('.drill-acts');
    acts.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-i]'); if (!b || acts.dataset.done) return; acts.dataset.done = '1';
      const ok = b.dataset.i === '0'; S.results.push({ lesson: 'refresher', ok, focus: false });
      acts.querySelectorAll('button').forEach((x, k) => { x.disabled = true; if (k === 0) x.classList.add('coach-pick'); });
      v.querySelector('.drill-out').innerHTML = `<p><span class="grade ${ok ? 'g' : 'r'}">${ok ? 'Right' : 'Not this one'}</span> Loose, passive and never raising is a calling station: value-bet thinner, do not bluff him.</p>`;
      const bar = document.createElement('div'); bar.className = 'drill-next-bar';
      bar.innerHTML = '<button class="btn primary wide" type="button">Finish</button>'; v.appendChild(bar);
      bar.querySelector('button').addEventListener('click', (ev) => { ev.stopPropagation(); S.i++; showItem(); });
    });
  }
  function finish() {
    const done = S.results.length, focusN = S.results.filter(r => r.focus).length, ok = S.results.filter(r => r.ok).length;
    const secs = Math.round((Date.now() - S.t0) / 1000);
    if (done) CL.noteSession(S.kind, { n: done, focus: focusN, ok, secs });
    const by = {}; for (const r of S.results) if (r.lesson && r.lesson !== 'refresher') by[r.lesson] = (by[r.lesson] || 0) + 1;
    ctx.openPanel(S.kind === 'warmup' ? 'Warm-up' : S.kind === 'drills' ? 'Drills' : S.kind === 'today' ? 'Today' : 'Ladder', `<div class="rung-screen" data-club-part="done" data-club-done="${done}" data-club-focus-items="${focusN}" data-club-correct="${ok}">
      <h3 class="rung-title">${S.kind === 'warmup' ? 'Warm-up done' : 'Session done'}</h3>
      <p>${ok} of ${done} right against this table${done ? ` in ${Math.max(1, Math.round(secs / 60))} min` : ''}.</p>
      <p class="small dim">${focusN} of ${done} items came from your top ClubWPT leak${S.focusLabel ? ': ' + esc(S.focusLabel) : ''}.</p>
      <p class="small dim">${Object.entries(by).map(([k, v]) => `${esc(CL.LESSONS[k].name)}: ${v}`).join(' · ')}</p>
      ${S.post ? `<p class="small dim" data-club-post-sum>${S.results.filter(r => r.post).length} postflop spots, ${S.results.filter(r => r.post && r.mw).length} with several players.</p>` : ''}
      ${S.kind === 'today' || S.kind === 'warmup' ? '<div class="rung-bar"><button class="btn primary wide" type="button" data-today-play>Play at the ClubWPT table</button></div>' : ''}</div>`, '', { replace: true });
    const pb = view().querySelector('[data-today-play]'); if (pb && ctx.playTable) pb.addEventListener('click', () => ctx.playTable());
  }

  // ---------- postflop club spots (data/postflop-club-drills.json) ----------
  const moneyHTML = (x) => `${x >= 0 ? '+' : '-'}${Math.abs(x).toFixed(1)} BB`;
  function postItemHTML(it) {
    const sp = it.spot, total = S.items.length, lvl = PD.fadeOf(), top = sp.leak === S.topLeak;
    const lab = { drills: 'Drill', today: 'Today item', warmup: 'Warm-up item' }[S.kind];
    const nm = { flop: 'Flop', turn: 'Turn', river: 'River' }[sp.street];
    const sit = sp.toCall > 0 ? `you face a bet of ${sp.toCall} BB` : 'checked to you';
    return `<div class="rung-screen club-item" data-club-part="item" data-club-item="post" data-club-post data-leak="${sp.leak}" data-mw="${sp.nPlayers >= 3 ? 1 : 0}" data-top-leak="${top ? 1 : 0}" data-spot-id="${sp.id}" data-review="${it.review ? 1 : 0}"${it.review === 'missed' ? ' data-unscored="1"' : ''} data-club-index="${S.i}" data-club-total="${total}" ${S.kind === 'today' ? `data-today="drill" data-today-index="${S.i}" data-today-total="${total}"` : ''}>
      <div class="rung-head"><button class="btn ghost rung-back" type="button" data-club-exit="1">Stop</button><p class="small dim">${lab} ${S.i + 1} of ${total}${it.review === 'missed' ? ' · like a spot you missed, not scored' : it.review === 'due' ? ' · review from an earlier day' : ''}${top ? ' · your top ClubWPT leak' : ''}</p></div>
      <div class="drill"><p class="drill-leak small" data-leak-words>${esc(LEAK_WORDS[sp.leak] || '')}</p>
      <p class="drill-spot">${nm} · ${sp.nPlayers} players · pot ${sp.pot} BB · ${sit}</p>
      <p class="drill-line">${esc(sp.line)}</p>
      ${PD.hintHTML(sp.leak, lvl, esc)}
      <div class="drill-board">${sp.board.map(cardH).join('')}</div><div class="drill-cards">${sp.hand.map(cardH).join('')}</div>
      <div class="drill-acts">${sp.opts.map((o, i) => `<button class="btn" data-i="${i}">${esc(o.label)}</button>`).join('')}</div>
      <div class="drill-out"></div></div></div>`;
  }
  function showPost(it) {
    const sp = it.spot, ttl = S.kind === 'drills' ? 'Drills' : S.kind === 'warmup' ? 'Warm-up' : 'Today';
    ctx.openPanel(ttl, postItemHTML(it), '', { replace: true });
    const v = view(); v.querySelector('[data-club-exit]').addEventListener('click', finish);
    const ht = v.querySelector('[data-coach="hint-toggle"]'), hb = v.querySelector('[data-coach="hint"]');
    if (ht) ht.addEventListener('click', () => { hb.hidden = !hb.hidden; ht.setAttribute('aria-expanded', String(!hb.hidden)); });
    const acts = v.querySelector('.drill-acts'), t0 = Date.now();
    acts.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-i]'); if (!b || acts.dataset.done) return;
      acts.dataset.done = '1';
      const i = +b.dataset.i, ch = sp.opts[i], pk = sp.opts.find(o => o.key === sp.pick), loss = Math.max(0, pk.bb - ch.bb);
      const mistake = gradeOptions(pk, ch).mistake, ok = !mistake; // the one shared rule (B-003/B-004), as PD.alwaysPassiveScore counts it
      const unscored = it.review === 'missed'; // B-018: an in-session sibling return is practice, not score (kept apart in S.returns)
      (unscored ? (S.returns || (S.returns = [])) : S.results).push({ lesson: null, post: true, leak: sp.leak, mw: sp.nPlayers >= 3, ok, focus: sp.leak === S.topLeak, spot: sp });
      PD.record(sp.id, sp.leak, ok, undefined, { scored: !unscored });
      S.sess.answer(sp, ok);
      acts.querySelectorAll('button').forEach((x, k) => { x.disabled = true; if (k === i) x.classList.add('chosen'); if (sp.opts[k].key === pk.key) x.classList.add('coach-pick'); });
      const br = { options: sp.opts, pick: sp.pick, close: sp.close, reason: { text: sp.reason }, continuation: sp.continuation || '' };
      const bal = sp.nPlayers >= 3 ? balancedPanelHTML({ way: sp.nPlayers }, () => '')
        : '<div data-answer="balanced" class="ans-block"><h5 class="ans-lab">Balanced</h5><p class="dim small">The Balanced answer for heads-up pots is on the live table. These drills show the table answer.</p></div>';
      const chip = ch.key === pk.key ? '<span class="grade g">Right</span>' : mistake ? `<span class="grade r">Costs ${moneyHTML(-loss)}</span>` : '<span class="grade y">Close</span>';
      v.querySelector('.drill-out').innerHTML = `<p>${chip} ${ch.key === pk.key ? 'That is the play against this table.' : mistake ? `Against this table the green option is worth ${moneyHTML(loss)} more.` : 'Not the top choice, but the ranges overlap: either is fine here.'}</p>`
        + tablePanelHTML({ brState: 'ready', br }) + bal;
      const bar = document.createElement('div'); bar.className = 'drill-next-bar';
      bar.innerHTML = `<button class="btn primary wide drill-next" type="button" data-club-next="1"${S.kind === 'today' ? ' data-today-next' : ''}>${S.i + 1 >= S.items.length ? 'Finish' : 'Next'}</button>`;
      v.appendChild(bar);
      bar.querySelector('button').addEventListener('click', (ev) => { ev.stopPropagation(); S.i++; showItem(); });
    });
  }
  function todayCard(foc) {
    const n = S.items.length, sec = paceSec(), min = Math.max(1, Math.round(n * sec / 60));
    ctx.openPanel('Today', `<div class="rung-screen" data-club-part="today-card" data-today="warmup" data-warmup-items="${n}" data-warmup-minutes="${min}" data-warmup-sec="${Math.round(sec)}">
      <h3 class="rung-title">Today: ClubWPT warm-up</h3>
      <p>${n} postflop spots, about ${min} min${S.topLeak ? `, on your top leak: ${esc(PD.leakName(S.topLeak))}` : ', mixed spots (no ClubWPT postflop leak recorded yet)'}. Then you play at the ClubWPT table.</p>
      <div class="rung-bar"><button class="btn primary wide" type="button" data-today-start>Start the warm-up</button></div>
      <div class="rung-bar"><button class="btn ghost wide" type="button" data-today-skip>Skip to play</button></div></div>`, '', { replace: true });
    const v = view();
    v.querySelector('[data-today-start]').addEventListener('click', () => { S.t0 = Date.now(); showItem(); });
    v.querySelector('[data-today-skip]').addEventListener('click', () => { if (ctx.playTable) ctx.playTable(); });
  }
  function runPostSession(kind, foc) {
    const top = CP.topLeak(), topLeak = top && POST.spots.some(x => x.leak === top.id) ? top.id : null;
    const n = kind === 'today' ? Math.max(8, Math.min(30, Math.round(TODAY_SEC / paceSec()))) : kind === 'warmup' ? 8 : 12;
    const st = PD.load(), seen = new Set(Object.keys(st.items).map(Number));
    const plan = PD.planSession(POST.spots, { topLeak, n, seen, due: PD.dueIds(undefined, POST.spots.filter(x => !PD.isFlat(x))), lessons: kind !== 'warmup' });
    const sess = PD.makeSession(plan, topLeak);
    S = { kind, items: sess.slots, sess, i: 0, results: [], t0: Date.now(), post: true, topLeak, focusLesson: foc.id,
      focusLabel: topLeak ? PD.leakName(topLeak) : 'no ClubWPT postflop leak recorded yet, so mixed spots' };
    if (kind === 'today') return todayCard(foc);
    showItem();
  }

  // kind: rung | drills | today | warmup
  async function runSession(kind, opts = {}) {
    await loadData();
    await loadPost();
    const key = topKey(), foc = CL.focusLesson(key, DATA);
    if (POST && kind !== 'rung') return runPostSession(kind, foc);
    let items;
    if (kind === 'rung') items = CL.planItems(opts.lesson, 8, DATA).map(x => ({ ...x, lesson: opts.lesson, drill: x.drill % CL.LESSONS[opts.lesson].drills.length, focus: true })).slice(0, CL.LESSONS[opts.lesson].drills.length);
    else {
      const n = { drills: 12, today: 12, warmup: 8 }[kind];
      items = CL.planItems(foc.id, n, DATA);
      if (kind === 'warmup') items.splice(Math.floor(items.length / 2), 0, refresherItem());
    }
    S = { kind, items, i: 0, results: [], t0: Date.now(), focusLabel: foc.fromLeak ? CL.LESSONS[foc.id].name : `${CL.LESSONS[foc.id].name} (best-paying lesson; no ClubWPT leak recorded yet)` };
    showItem();
  }
  return { openLadder, openDrills: () => runSession('drills'), openToday: () => runSession('today'), openWarmup: () => runSession('warmup'), estSec: (n) => n * SEC_PER_ITEM };
}
