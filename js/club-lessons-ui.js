// ClubWPT lessons UI: Ladder rungs, Drills, Today and the warm-up when the table preset is ClubWPT (js/club-lessons.js
import { keepSpot } from './trust-gate.js';
import { landReveal, sessionTilesHTML } from './drill-coach.js';
import * as FELT from './felt.js';
import { coachSay } from './say.js';
import { readsWhyHTML } from './drill-reads.js';
// holds the logic). Before or after a session only: nothing here is reachable from a hand in progress.
// Answers are "vs this table" (green: the coach's pick) with Balanced beside it in white where one exists.
// Learning design as the 6-max ladder: one idea, a worked example, then retrieval practice with immediate feedback
// (Roediger & Karpicke 2006); items interleave the focus leak's lesson with the others (Rohrer & Taylor 2007).
import * as CL from './club-lessons.js';
import { installPostLadder } from './club-post-ui.js';
import { ruleBoxHTML } from './rules.js'; // W2-CURRICULUM R4: a lesson quotes its registry rule
import * as CP from './club-post.js';
import * as PD from './club-post-drills.js';
import { habitLine } from './club-post-leaks.js';
import { tablePanelHTML, balancedPanelHTML, gradeOptions } from './br-view.js';
import { shortPhrase } from './handclass.js';
import { reasonFor, headHTML, ledgerHTML, decidesOf, actPhrase, gerund, classNoun, dangerOf } from './reason.js';
import { famOf, potBeforeBet, betWords, condOf } from './decider.js';
import * as BRV from './br-view.js';
import { dayOf } from './schedule.js';
import { DEF_SEC_DRILL } from './today.js';
import * as LEDGER from './ledger.js';
import { getStage } from './stage.js';
import * as RT from './rating.js';
import * as ROAD from './road.js'; // ROADMAP F.2: the after-session moment (F)
import * as EX from './exams.js';
import { checkModel, STALE_NOTE, staleNoteHTML } from './model.js'; // D16: a file priced on another table model is served ungraded and says so
import * as RU from './rating-ui.js'; // PHASE-B W2: the rating moment, the spot line, placement and check-up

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
  postLoading = (async () => { try { const d = await (await fetch(new URL('../data/postflop-club-drills.json', import.meta.url))).json(); if (d && Array.isArray(d.spots)) d.spots = d.spots.filter(keepSpot); if (d && Array.isArray(d.spots) && !checkModel(d, 'drills')) d.spots.forEach(s => { s.stale = true; }); /* D16 */ try { PD.setSpotRatings((await (await fetch(new URL('../data/spot-ratings.json', import.meta.url))).json()).sets); } catch { /* unrated: the rating waits */ } POST = d && Array.isArray(d.spots) && d.spots.length ? d : null; } catch { POST = null; } })();
  return postLoading;
}
const SG = { s: '\u2660', h: '\u2665', d: '\u2666', c: '\u2663' }, SI = { s: 0, h: 1, d: 2, c: 3 };
const cardH = (c) => `<div class="card s-${SI[c[1]]}"><span class="rk">${c[0] === 'T' ? '10' : c[0]}</span><span class="st">${SG[c[1]]}</span></div>`;
const median = (a) => { const t = [...a].sort((x, y) => x - y), m = t.length >> 1; return t.length % 2 ? t[m] : (t[m - 1] + t[m]) / 2; };
// measured seconds per item from his recent club sessions (>= 5 items each); the default until there is a measurement
// B-148: the pace comes from the time each item really took (the median of items that took at least 4 s), floored at PACE_FLOOR so a day of
// mashed taps cannot size tomorrow's set; older sessions without that fall back to their total time per answered item
export const PACE_FLOOR = 15, PACE_CEIL = 60, SET_MIN = 8, SET_MAX = 20, QUICK_N = 4, RET_RATE = 0.25;
export function paceSec() {
  const xs = CL.load().sessions.filter(x => x.items && x.items.n >= 5).slice(-5).map(x => x.items.med || (x.items.secs > 0 ? x.items.secs / (x.items.answered || x.items.n) : 0)).filter(x => x > 0);
  return xs.length ? Math.min(PACE_CEIL, Math.max(PACE_FLOOR, median(xs))) : DEF_SEC_DRILL;
}
export const TODAY_SEC = 300;
// W1-WARM: the measured pace only (null until he has timed sets), so the warm-up can use its own default
export function measuredPace() { const xs = CL.load().sessions.filter(x => x.items && x.items.n >= 5); return xs.length ? paceSec() : null; }
const SUPERSEDED = new Set(['fold-river', 'fewer-bluffs', 'thin-value', 'multiway-cbet']); // now the club-post-* rungs (real postflop spots)
const bbText = (r) => r.bb == null ? (r.stale ? 'unknown (priced on an older table model)' : 'not priced yet') : `${r.bb >= 0 ? '+' : ''}${(r.bb / 100).toFixed(2)} BB per spot`;
const SEC_PER_ITEM = 24;

export function installClubLessons(ctx) {
  const { H } = ctx;
  const topKey = () => { const l = H.topLeaks(1, 'clubwpt')[0]; return l ? l.key : ''; };
  const view = () => ctx.panelView();
  const PU = installPostLadder(ctx);

  // ---------- ladder ----------
  function listHTML() {
    const rows = CL.rank(DATA).filter(r => !SUPERSEDED.has(r.id)).map((r, i) => `<button class="rung" data-rung-id="${CL.rungId(r.id)}" data-bb="${r.bb ?? ''}" data-rung-rank="${i + 1}">
      <span class="rung-n">${i + 1}</span><span class="rung-body"><span class="rung-name">${esc(r.name)}</span>
      <span class="rung-sub small dim">Worth about ${esc(bbText(r))}${r.bb == null ? '' : ` (spots in the simulation: ${r.n}, 95% range ±${(r.ci / 100).toFixed(2)})${Math.abs(r.bb) <= r.ci ? ', not clearly different from zero yet' : ''}`} · vs this table</span></span></button>`).join('');
    return `<div class="ladder" data-club-ladder="1"><p class="ladder-place" data-ladder-intro="1">The basics first, then the rungs that win money.</p>${staleNoteHTML()}
      <div class="rung-list" data-post-rungs="1">${PU.rowsHTML()}</div>
      <p class="small dim">Before the flop</p><div class="rung-list">${rows}</div></div>`;
  }
  async function openLadder() { await Promise.all([loadData(), PU.load()]); showList(); }
  PU.setList(() => showList());
  function showList() {
    ctx.openPanel('Ladder', listHTML());
    // W2-CURRICULUM: floor / upper rungs route to the post ladder too; locked rungs open as a preview
    view().addEventListener('click', (e) => { const b = e.target.closest('[data-rung-id]'); if (!b || b.disabled) return; if (PU.ids.includes(b.dataset.rungId)) PU.showRung(b.dataset.rungId); else showIdea(b.dataset.rungId.slice(5)); });
  }
  function showIdea(id) {
    const L = CL.LESSONS[id], r = CL.rank(DATA).find(x => x.id === id), ex = L.example;
    ctx.openPanel('Ladder', `<div class="rung-screen" data-club-part="idea" data-club-lesson="${id}">
      <div class="rung-head"><button class="btn ghost rung-back" type="button" data-club-list="1">All lessons</button></div>
      <h3 class="rung-title">${esc(L.name)}</h3><p class="rung-idea">${esc(L.idea)}</p>${L.rule ? ruleBoxHTML(L.rule) : ''}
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
  // results row: {lesson, post, leak, mw, tier: best|good|close|mistake, ok (best/good), miss (mistake), lossBB, focus, spot (postflop), ...miss details}
  let S = null;
  // B-106: "item N of M" counts the scored items of the set, fixed when it starts. A practice return (an unscored sibling of a miss) is not
  // numbered: it says so, and the set's count never grows.
  const isRet = (x) => !!(x && x.kind === 'post' && x.review === 'missed');
  const total0 = () => (S.sess ? S.sess.total0 : S.items.length);
  const scoredBefore = () => S.items.slice(0, S.i).filter(x => !isRet(x)).length;
  const numLabel = (lab, it) => (isRet(it) ? `Practice return, not scored · ${scoredBefore()} of ${total0()} done` : `${lab} ${scoredBefore() + 1} of ${total0()}`);
  const lean = (r) => { const { spot, ...o } = r; return o; };
  const hydrate = (r) => ({ ...r, spot: POST ? POST.spots.find(x => x.id === r.id) || null : null });
  // B-137: the set is saved after every answer; a reload or a later visit picks it up
  function persist() {
    if (!S || !S.sess || S.kind === 'rung' || SET_KINDS.has(S.kind)) return;
    PD.saveRun({ day: dayOf(), kind: S.kind, runId: S.runId, topLeak: S.topLeak, focusLesson: S.focusLesson, focusLabel: S.focusLabel, i0: S.i0, snap: S.sess.snapshot(!!(S.cur && !S.answered && !S.finished)), total0: total0(),
      scoredDone: S.results.length, results: S.results.map(lean), returns: (S.returns || []).map(lean), acc: Math.round((S.acc || 0) + (Date.now() - S.t0) / 1000), itemSecs: S.itemSecs || [], limit: S.limit || 0 });
  }
  const closeP = () => (ctx.closePanel ? ctx.closePanel() : document.getElementById('panelClose')?.click());
  const titleOf = (kind) => ({ rung: 'Ladder', drills: 'Drills', warmup: 'Warm-up', warm: 'Warm-up', today: 'Today', placement: 'Placement test', checkup: 'Weekly check-up' }[kind] || 'Today');
  // PHASE-B W2: the rating moment of a set (RT.since from the log index at its start) and the one-line head of its biggest move
  const momentOf = (rows) => (!['today', 'placement', 'checkup'].includes(S.kind) ? '' : RU.momentHTML(S.i0 != null ? RT.since(S.i0) : null, (id) => { const r = rows.find(x => x.spot && String(x.id) === String(id).replace(/^ck/, '')); return r ? RU.spotHead(r.spot) : ''; }));
  // ROADMAP F.2 (F): the moment on the road. Rated sets only; the placement test shows his first number placed among the rivals.
  const roadMomentOf = (rows, fix = false) => {
    if (!['today', 'placement', 'checkup'].includes(S.kind) || S.i0 == null) return '';
    const mv = ROAD.sessionMoves(RT.load().log, S.i0), p = RT.get('table'); if (!mv || !p) return '';
    const m = ROAD.roadModel({ r: p.r, provisional: RT.provisional(p), examsAt: EX.passed(RU.loadCheckup().weeks) });
    return ROAD.momentHTML(mv, m, (id) => { const r = rows.find(x => x.spot && String(x.id) === String(id).replace(/^ck/, '')); return r ? RU.spotHead(r.spot) : ''; }, { start: S.kind === 'placement', fix });
  };
  /* v121 dopamine audit fix 1: the next rival rides along in rated sets (a placed rating only; the placement test has no number yet) */
  const reduceMo = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function addChase(v) {
    if (!['today', 'checkup'].includes(S.kind) || !v) return;
    const p = RT.get('table'); if (!p || RT.provisional(p)) return;
    const h = v.querySelector('.rung-head'); if (h && !h.querySelector('[data-chase]')) h.insertAdjacentHTML('beforeend', ROAD.chaseHTML(p.r));
  }
  function itemHTML(it) {
    const d = CL.LESSONS[it.lesson].drills[it.drill], total = total0();
    const lab = { rung: 'Drill', drills: 'Drill', today: 'Today item', warmup: 'Warm-up item' }[S.kind];
    // B-010: no lesson name before he answers (it names the play); the Ladder rung is one lesson by design, so it keeps it
    return `<div class="rung-screen club-item" data-club-part="item" data-club-item="${it.lesson}" data-top-leak="${it.focus ? 1 : 0}" data-club-index="${scoredBefore()}" data-club-total="${total}" ${S.kind === 'today' ? `data-today="drill" data-today-index="${scoredBefore()}" data-today-total="${total}"` : ''}>
      <div class="rung-head"><button class="btn ghost rung-back" type="button" data-club-exit="1">Stop</button><p class="small dim">${numLabel(lab, it)}${S.kind === 'rung' ? ' · ' + esc(CL.LESSONS[it.lesson].name) : ' · before the flop'}</p></div>
      <div class="drill">${textCardsHTML(d.spot)}<p class="drill-spot">${esc(d.spot)}</p>
      <p class="drill-ask small" data-ask>Your play?</p>
      <div class="${actsClass(d.opts)}">${d.opts.map((o, i) => `<button class="btn" data-i="${i}">${esc(o)}</button>`).join('')}</div>
      <div class="drill-out"></div></div></div>`;
  }
  function nextBar(v) {
    const bar = document.createElement('div'); bar.className = 'drill-next-bar';
    bar.innerHTML = `<button class="btn primary wide drill-next" type="button" data-club-next="1"${S.kind === 'today' ? ' data-today-next' : ''}>${S.i + 1 >= S.items.length ? 'Finish' : 'Next'}</button>`;
    v.appendChild(bar);
    bar.querySelector('button').addEventListener('click', (ev) => { ev.stopPropagation(); clearTimeout(S.auto); (S.itemSecs || (S.itemSecs = [])).push(Math.max(1, Math.min(120, Math.round((Date.now() - (S.shownAt || Date.now())) / 1000)))); S.i++; showItem(); });
  }
  function wireNumbers(v) { // B-034: details behind "Show numbers"
    const b = v.querySelector('[data-show-numbers]'), box = v.querySelector('[data-numbers]');
    if (b && box) b.addEventListener('click', () => { const open = box.hasAttribute('data-collapsed'); box.toggleAttribute('data-collapsed', !open); b.setAttribute('aria-expanded', String(open)); b.textContent = open ? 'Hide numbers' : 'Show numbers'; });
  }
  function showItem() {
    if (S.i >= S.items.length) return finish();
    if (S.limit && S.results.length + (S.returns || []).length - S.visit0 >= S.limit) return finish(false, true); // B-191: the quick visit ends after its items; the set stays
    S.shownAt = Date.now();
    const it = S.sess ? S.sess.next() : S.items[S.i];
    S.cur = it; S.answered = false;
    if (it && it.kind === 'post' && S.sess) persist(); // B-281: the dealt item is saved the moment it shows, so a reopen serves the same spot
    if (it && it.kind === 'post') return showPost(it);
    // B-028: the lesson slot is a preflop lesson (the postflop text lessons are superseded by the real postflop spots it sits among)
    if (it && it.kind === 'lesson') { const id = SUPERSEDED.has(S.focusLesson) ? (CL.rank(DATA).find(r => !SUPERSEDED.has(r.id)) || { id: S.focusLesson }).id : S.focusLesson; const fi = CL.planItems(id, 1, DATA)[0]; S.items[S.i] = Object.assign(it, fi, { focus: false }); }
    if (S.items[S.i].lesson === 'refresher') return showRefresher();
    const it2 = S.items[S.i], d = CL.LESSONS[it2.lesson].drills[it2.drill];
    ctx.openPanel(titleOf(S.kind), itemHTML(it2), '', { replace: true });
    const v = view(); addChase(v); v.querySelector('[data-club-exit]').addEventListener('click', () => finish(true));
    const acts = v.querySelector('.drill-acts');
    acts.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-i]'); if (!b || acts.dataset.done) return;
      acts.dataset.done = '1'; S.answered = true;
      const i = +b.dataset.i, ok = i === d.table;
      S.results.push({ lesson: it2.lesson, ok, miss: !ok, tier: ok ? 'best' : 'mistake', lossBB: null, focus: it2.focus,
        what: d.spot, chose: d.opts[i], pickLabel: d.opts[d.table], why: d.why, name: CL.LESSONS[it2.lesson].name });
      CL.noteDrill(it2.lesson, ok);
      acts.querySelectorAll('button').forEach((x, k) => { x.disabled = true; if (k === i) { x.classList.add('chosen'); if (!ok) x.classList.add('chosen-wrong'); } if (k === d.table) x.classList.add('coach-pick'); });
      const bal = d.balanced == null
        ? `<p class="small dim" data-answer="balanced-none">Balanced: no single answer, it mixes. ${esc(d.balancedNote)}</p>`
        : `<div class="small" data-answer="balanced"><span>Balanced</span>: <span data-pick="${d.balanced}">${esc(d.opts[d.balanced])}</span> <span class="dim">(${esc(d.balancedNote)}; approximate, not a computed 8-seat solve)</span></div>`;
      v.querySelector('.drill-out').innerHTML = `<p class="rv-verdict"><span class="grade ${ok ? 'g' : 'r'}">${ok ? 'Right' : 'Not this table'}</span> ${ok ? 'That is the play against this table.' : 'Against this table the better play is the green one.'} ${(() => { const rk = DATA ? CL.rank(DATA).find(x => x.id === it2.lesson) : null; return rk && rk.bb != null ? `<span class="dim" data-pre-bb>Worth about ${esc(bbText(rk))} over the common mistake (model, vs this table).</span>` : '<span class="dim">No BB price on this one.</span>'; })()}</p>
        <p class="small rv-why">${esc(d.why)}</p>
        <div data-answer="table"><div class="mixrow pick"><span>vs this table</span><b class="picked">${esc(d.opts[d.table])}</b></div></div>
        <p class="small dim rv-lesson" data-lesson-after>Lesson: ${esc(CL.LESSONS[it2.lesson].name)}${it2.focus && S.kind !== 'rung' ? ' (your top ClubWPT leak)' : ''}</p>
        <button class="btn ghost rv-more" type="button" data-show-numbers aria-expanded="false">Show numbers</button>
        <div class="rv-numbers" data-numbers data-collapsed>${bal}</div>`;
      wireNumbers(v);
      nextBar(v);
    });
  }
  function refresherItem() { // one read-the-table refresher (text only; the live drill lives in Read the table)
    return { lesson: 'refresher' };
  }
  function showRefresher() {
    ctx.openPanel('Warm-up', `<div class="rung-screen club-item" data-club-part="refresher" data-club-index="${S.i}" data-club-total="${S.items.length}">
      <div class="rung-head"><button class="btn ghost rung-back" type="button" data-club-exit="1">Stop</button><p class="small dim">Warm-up item ${S.i + 1} of ${S.items.length} · read the table</p></div>
      <div class="drill"><p class="drill-spot">One player has limped in 5 of the last 6 hands, called every raise to see the flop, and never raised. What is he?</p>
      <div class="drill-acts"><button class="btn" data-i="0">Calling station</button><button class="btn" data-i="1">Tight regular</button><button class="btn" data-i="2">Maniac</button></div><div class="drill-out"></div></div></div>`, '', { replace: true });
    const v = view(), acts = v.querySelector('.drill-acts');
    v.querySelector('[data-club-exit]').addEventListener('click', () => finish(true));
    acts.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-i]'); if (!b || acts.dataset.done) return; acts.dataset.done = '1';
      const ok = b.dataset.i === '0'; S.results.push({ lesson: 'refresher', ok, miss: !ok, tier: ok ? 'best' : 'mistake', focus: false, what: 'Read the table: limps, calls every raise, never raises', chose: b.textContent, pickLabel: 'Calling station', why: 'Loose, passive and never raising is a calling station.' });
      acts.querySelectorAll('button').forEach((x, k) => { x.disabled = true; if (k === 0) x.classList.add('coach-pick'); });
      v.querySelector('.drill-out').innerHTML = `<p><span class="grade ${ok ? 'g' : 'r'}">${ok ? 'Right' : 'Not this one'}</span> Loose, passive and never raising is a calling station: bet your medium hands for value too (he calls with worse), and do not bluff him.</p>`;
      nextBar(v);
    });
  }

  // ---------- end screen (B-025, B-036, B-051; HEAL W2: B-106, B-112, B-137, B-143, B-169, B-190) ----------
  // stopped: he tapped Stop / Back (partial set, saved, resumable); paused: a quick visit ended (the set stays open)
  function finish(stopped = false, paused = false) {
    if (!S || S.finished) return;
    const R = S.results, done = R.length;
    if (SET_KINDS.has(S.kind)) { S.finished = true; if (stopped && !done) { closeP(); return; } return S.onEnd(R, { stopped, total: total0(), moment: momentOf(R), road: roadMomentOf(R) }); } // W1-WARM / PHASE-B W2: their own end cards (app.js)
    // B-051: Stop before any answer just closes; nothing is saved
    if (stopped && !done) { S.finished = true; PD.clearRun(S.kind); closeP(); return; }
    S.finished = true;
    if (stopped && S.sess && S.cur && !S.answered) { S.sess.pos--; S.sess.served.pop(); S.i = S.sess.pos; } // the item on screen was not answered: it is served again on resume
    const complete = !stopped && !paused, total = total0(), day = dayOf();
    const miss = R.filter(r => r.miss).length, close = R.filter(r => r.tier === 'close').length, right = done - miss, ok = R.filter(r => r.ok).length;
    const focusN = R.filter(r => r.focus).length, post = R.filter(r => r.post), pre = R.filter(r => !r.post && r.lesson !== 'refresher'), refN = R.filter(r => r.lesson === 'refresher').length;
    const secs = Math.round((S.acc || 0) + (Date.now() - S.t0) / 1000), real = (S.itemSecs || []).filter(x => x >= 4), med = real.length >= 3 ? Math.round(median(real)) : 0; // B-148: item times, not tap speed
    const bb = r1(post.reduce((a, r) => a + (r.tier === 'mistake' || r.tier === 'close' ? r.lossBB || 0 : 0), 0));
    const per = post.length ? r1(bb / post.length) : null;
    // B-036 / B-230: the skill line on the same spots: his right count against the best one-button play (ledger.skillOf)
    const spots = post.filter(r => r.spot), skill = LEDGER.skillOf(spots.map(r => ({ right: !r.miss, pol: LEDGER.itemPolicies(r.spot), key: r.id })));
    const base = typeof PD.alwaysPassiveScore === 'function' ? PD.alwaysPassiveScore(post.map(r => r.spot).filter(Boolean)) : alwaysPassiveScore(post.map(r => r.spot).filter(Boolean));
    const passive = base.k, beats = LEDGER.beatsBaseline(skill);
    // B-190: returns fixed (a returned miss answered right with a different answer than the one that missed)
    const fixedRows = [...R, ...(S.returns || [])].filter(r => r.fixed), fixedBB = r1(fixedRows.reduce((a, r) => a + (r.fixed.bb || 0), 0)), retiredN = post.filter(r => r.retired).length;
    // "better than last time" is counted on spots he had never seen only (a repeat answers from memory), and only with a real step up
    const fs = post.filter(r => r.first), fk = fs.filter(r => !r.miss).length, fn = fs.length;
    const prev = CL.load().sessions.filter(x => x.runId !== S.runId && (x.kind === 'today' || x.kind === 'warmup') === (S.kind === 'today' || S.kind === 'warmup') && x.items && x.items.fn > 0).slice(-1)[0];
    const hist = CL.load().sessions.filter(x => x.runId !== S.runId && (x.kind === 'today' || x.kind === 'warmup') === (S.kind === 'today' || S.kind === 'warmup') && x.items).map(x => ({ fk: x.items.fk || 0, fn: x.items.fn || 0 }));
    const BR = PD.betterRecent([...hist, { fk, fn }], beats), better = BR.better;
    const dc = PD.dueCounts(day);
    noteRun({ n: done, answered: done + (S.returns ? S.returns.length : 0), focus: focusN, ok, right, close, miss, secs, med, post: post.length, pre: pre.length, bb, complete, partial: !complete, day, passive, back: dc.tomorrow, fk, fn, beats, fixed: fixedRows.length, total });
    if (complete) PD.clearRun(S.kind); else persist();
    // misses by habit (labelled "misses"), then the tappable list itself (B-143: with the board and his cards)
    const by = {};
    for (const r of R) if (r.miss) { const k = r.post ? (LEAK_SHORT[r.leak] || 'Postflop') : r.lesson === 'refresher' ? 'Read the table' : r.name; by[k] = (by[k] || 0) + 1; }
    const seen = new Set(), misses = R.filter(r => r.miss) /* B-277: a Not-a-miss (close) grade is never listed under WHAT YOU MISSED */.filter(r => { const k = r.id != null ? 'p' + r.id : r.what; if (seen.has(k)) return false; seen.add(k); return true; });
    const cardsRow = (r) => (r.board && r.board.length ? `<div class="rv-cards" data-miss-cards><div class="drill-board">${r.board.map(cardH).join('')}</div><div class="drill-cards">${(r.hand || []).map(cardH).join('')}</div></div>` : '');
    const missHTML = misses.map(r => `<details class="rv-miss" data-miss${r.id != null ? ` data-spot-id="${r.id}"` : ''} data-tier="${r.tier}"><summary><span class="grade ${r.tier === 'close' ? 'y' : 'r'}">${r.tier === 'close' ? (r.dep ? 'Depends on the table' : 'Too close to call') : 'Miss'}</span> ${esc(r.head || r.what)}${r.tier === 'close' && r.range ? ` <span class="rv-cost small dim">${esc(r.range)}</span>` : r.lossBB != null ? ` <b class="rv-cost">−${r.lossBB.toFixed(1)} BB</b>` : ''}</summary>
      ${cardsRow(r)}${r.line ? `<p class="small dim">${esc(r.line)}</p>` : ''}<p class="small">You: ${esc(r.chose)} · vs this table: <b class="picked">${esc(r.pickLabel)}</b></p><p class="small dim">${esc(r.why || '')}</p>${r.next ? `<p class="small why-next" data-next>${esc(r.next)}</p>` : ''}</details>`).join('');
    const nRet = (S.returns || []).length, servedTxt = servedText(post.length, pre.length, refN) + (nRet ? ` scored, plus ${nRet} practice return${nRet > 1 ? 's' : ''} of spots you missed (not scored)` : '');
    const word = { warmup: 'Warm-up', drills: 'Drills', today: 'Warm-up', rung: 'Session' }[S.kind];
    const head0 = { warmup: "Today's practice: done", today: "Today's practice: done", drills: 'Drills done', rung: 'Session done' }[S.kind] || 'Done';
    const head = stopped || paused ? `${done} done · saved` : head0; /* v121: counts up (CLAUDE.md), never "4 of 20" */
    const rm = roadMomentOf(R, !!missHTML); // ROADMAP F.2: with the road moment shown, the loss numbers wait under More (one frame per screen)
    const lossLines = `${skill.you.n && skill.base ? `<p class="small" data-skill-line data-baseline data-base-k="${skill.base.k}" data-base-n="${skill.base.n}">Tapping one button would get ${skill.base.k}. ${beats ? 'You beat it.' : `You got ${skill.you.k}.`}</p>` : ''}
      ${post.length ? `<p data-club-bb-line>${bb > 0 ? `Cost of misses: ${bb.toFixed(1)} BB (vs this table)` : 'Cost of misses: 0 BB (vs this table)'}</p>` : ''}`;
    const play = S.kind === 'today' || S.kind === 'warmup', resumable = !complete && !!S.sess && done < total;
    ctx.openPanel(titleOf(S.kind), `<div class="rung-screen club-done" data-club-part="done" data-club-done="${done}" data-club-total="${total}" data-club-focus-items="${focusN}" data-club-correct="${ok}" data-club-right="${right}" data-club-close="${close}" data-club-miss="${miss}" data-club-bb="${bb}" data-club-back="${dc.tomorrow}" data-club-complete="${complete ? 1 : 0}" data-club-fixed="${fixedRows.length}" data-passive="${passive}">
      <h3 class="rung-title">${head}</h3>
      ${rm}
      ${done ? sessionTilesHTML({ right, n: done, count: true, rating: !rm && ['today', 'placement', 'checkup'].includes(S.kind) && S.i0 != null ? RT.since(S.i0) : null, scoreAttrs: 'data-club-score', scoreText: `right today` }) : `<p data-club-score>${right} right today.</p>`}
      ${fixedRows.length ? `<p class="rv-fixed" data-fixed-card data-fixed-n="${fixedRows.length}"><b>Fixed it:</b> ${fixedRows.length} return${fixedRows.length > 1 ? 's' : ''} you missed before, now right${fixedBB > 0.05 ? ` (+${fixedBB.toFixed(1)} BB)` : ''}.</p>` : ''}
      ${rm ? '' : lossLines}
      ${missHTML ? `<div class="sec-h">What you missed (tap to see it)</div><div class="rv-misses">${missHTML}</div>` : ''}
      <p class="small" data-come-back="${dc.tomorrow}" data-due-now="${dc.now}">${PD.leftLine(dc)}${dc.now > dc.cap ? ` ${esc(PD.backlogLine(dc))}` : ''}</p>
      <details class="rv-more-row" data-more><summary>More</summary>
        ${rm ? lossLines : ''}
        ${momentOf(R)}
        ${fn ? `<p class="small" data-first-sight data-first-k="${fk}" data-first-n="${fn}">${better ? '<b data-better>Better than before.</b> ' : ''}Spots you had not seen before: ${fk} of ${fn} right${BR.ready ? ` · last ${BR.cur.fn} new spots: ${BR.cur.fk} right (${Math.round(100 * BR.cur.fk / BR.cur.fn)}%), ${BR.prev.fn} earlier ones: ${BR.prev.fk} (${Math.round(100 * BR.prev.fk / BR.prev.fn)}%)` : prev ? `. Last set: ${prev.items.fk} of ${prev.items.fn}${prev.items.complete ? '' : ' (a partial set)'}` : ''}.</p>` : ''}
        ${pre.length ? `<p class="small dim" data-pre-line>Preflop: ${pre.filter(r => !r.miss).length} of ${pre.length} right.</p>` : ''}
        ${post.length ? `<p class="small dim">${per != null ? `${per.toFixed(1)} BB per postflop spot. ` : ''}${close ? `${close} of the right answers were a close call. ` : ''}</p>` : ''}
        <p class="small dim" data-club-post-sum>${servedTxt}${post.length ? `, ${post.filter(r => r.mw).length} with several players` : ''}. ${focusN} from your top ClubWPT leak${S.focusLabel ? ': ' + esc(S.focusLabel.replace(/\.$/, '')) : ''}.${retiredN ? ` ${retiredN} spot${retiredN > 1 ? 's' : ''} done for good (right on two different days).` : ''}</p>
        ${Object.keys(by).length ? `<p class="small dim" data-misses-by>Misses: ${Object.entries(by).map(([k, v]) => `${esc(k)} ${v}`).join(' · ')}</p>` : ''}
      </details>
      <div class="rung-bar club-done-bar">
        ${resumable ? `<button class="btn primary wide" type="button" data-club-resume>Keep going (${total - done} left)</button>` : play ? `<button class="btn primary wide" type="button" data-today-play>Play at the ClubWPT table</button>` : `<button class="btn primary wide" type="button" data-club-again>Again</button>`}
        <div class="done-alt" data-done-alt>${/* v121 dopamine audit fix 2: one primary button, the rest a quiet row */ ''}
          ${resumable ? '<button class="alt" type="button" data-club-again>New set</button>' : play ? '<button class="alt" type="button" data-club-again>Again</button>' : ''}
          ${resumable || !play ? '<button class="alt" type="button" data-today-play>Play a table</button>' : ''}
          <button class="alt" type="button" data-club-leaks>Leak card</button></div></div></div>`, '', { replace: true });
    const v = view();
    ROAD.playMoment(v, typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
    v.querySelectorAll('[data-today-play]').forEach(pb => pb.addEventListener('click', () => { if (ctx.playTable) ctx.playTable(); }));
    const kind = S.kind, lesson = S.lesson;
    v.querySelector('[data-club-again]').addEventListener('click', () => { PD.clearRun(kind); return kind === 'today' ? startToday() : runSession(kind, { lesson, fresh: true }); });
    const rb = v.querySelector('[data-club-resume]'); if (rb) rb.addEventListener('click', () => { S.finished = false; S.t0 = Date.now(); S.acc = secs; S.visit0 = S.results.length + (S.returns || []).length; S.limit = 0; S.i = S.sess ? S.sess.pos : S.i; showItem(); });
    v.querySelector('[data-club-leaks]').addEventListener('click', () => { closeP(); document.getElementById('menuLeaks')?.click(); });
  }
  // one record per set (a set he leaves and resumes is one entry, kept up to date: "Last set" includes partial sets, B-137)
  function noteRun(items) {
    const d = CL.load(), rec = { at: Date.now(), kind: S.kind, runId: S.runId, items }, i = d.sessions.findIndex(x => x.runId === S.runId);
    if (i >= 0) d.sessions[i] = rec; else d.sessions.push(rec);
    d.sessions = d.sessions.slice(-30); CL.save(d);
  }
  // the back arrow and the close button leave a set through Stop: a summary of what was done, saved (B-137). true: handled
  function leave() {
    if (!S || S.finished || !view() || !view().querySelector('[data-club-part="item"], [data-club-part="refresher"]')) return false;
    finish(true); return true;
  }

  // ---------- postflop club spots (data/postflop-club-drills.json) ----------
  // B-086: the optional "how sure?" before the answer, stage 3 and up (HEAL W2-WIRE: the stage is W2-CLIMB's stage.js, one source)
  const sureOn = () => { try { return getStage().stage >= 3; } catch { return false; } };
  const SURE = [['guess', 'Guess'], ['think', 'Think so'], ['sure', 'Sure']];
  function postItemHTML(it) {
    const sp = it.spot, total = total0(), lvl = PD.fadeOf(sp.leak); // B-163: this leak's level, on answers without a hint
    const lab = { drills: 'Drill', today: 'Today item', warmup: 'Warm-up item', warm: 'Warm-up', placement: 'Placement test', checkup: 'Check-up' }[S.kind];
    const attrs = `data-club-part="item" data-club-item="post" data-club-post data-leak="${sp.leak}" data-mw="${sp.nPlayers >= 3 ? 1 : 0}" data-top-leak="${sp.leak === S.topLeak ? 1 : 0}" data-spot-id="${sp.id}" data-set="${sp.set || 'drills'}" data-review="${it.review ? 1 : 0}"${it.review === 'missed' ? ' data-unscored="1"' : ''}${it.review === 'due' && it.of != null && it.of !== sp.id ? ` data-review-of="${it.of}"` : ''} data-club-index="${scoredBefore()}" data-club-total="${total}" ${S.kind === 'today' ? `data-today="drill" data-today-index="${scoredBefore()}" data-today-total="${total}"` : ''}`;
    // the hand at the table (js/felt.js): every spot carries its whole hand, so nothing is a page of text any more
    const need = !S.noHint && sp.toCall > 0 ? Math.round(100 * sp.toCall / (sp.pot + sp.toCall)) : null, ret = it.review === 'missed' ? 'Like one you missed' : it.review ? 'Back again' : '';
    return `<div class="rung-screen club-item fs" ${attrs}>
      <div class="rung-head fs-top"><button class="fs-x" type="button" data-club-exit="1" aria-label="Stop">${XSVG}</button><span class="fs-prog" role="img" aria-label="${numLabel(lab, it)}"><u style="width:${Math.round(100 * scoredBefore() / Math.max(1, total))}%"></u></span>${ret ? `<span class="fs-ret">${ret}</span>` : ''}</div>
      <div class="drill"><div data-felt-box></div><div data-ribbon-box></div>
      <div class="fs-read" data-reads data-seat-read hidden></div>
      <div class="fs-ask"><p class="drill-ask" data-ask>${sp.toCall > 0 ? `<b>${FELT.n1(sp.toCall)} BB</b> to call. Your play?` : 'Checked to you. Your play?'}</p>${S.noHint ? '' : hintHTML(sp.leak, lvl)}</div>
      ${sureOn() ? `<div class="how-sure" data-how-sure role="group" aria-label="How sure are you? (optional)">${SURE.map(([k, w]) => `<button class="btn ghost" type="button" data-sure="${k}" aria-pressed="false">${w}</button>`).join('')}</div>` : ''}
      <div class="drill-acts fs-acts n${sp.opts.length}">${sp.opts.map((o, i) => `<button class="btn" data-i="${i}" data-key="${esc(o.key)}" aria-label="${esc(o.label)}">${FELT.optHTML(o, need)}</button>`).join('')}</div>
      <div class="drill-out"></div></div></div>`;
  }
  // the table in the item: steps back and forward through the hand, a tap on a seat says how he plays, a swipe up on the cards folds
  function wireFelt(v, sp) {
    const box = v.querySelector('[data-felt-box]'), rb = v.querySelector('[data-ribbon-box]'), rd = v.querySelector('[data-seat-read]'), fr = FELT.framesOf(sp), cast = FELT.castOf(sp), st = FELT.streetsOf(sp, fr), last = fr.length - 1;
    const hw = S.noHint ? '' : handShort(sp); let i = last;
    const paint = (now) => { box.innerHTML = FELT.feltHTML(sp, i, { frames: fr, cast, handWord: i === last ? hw : '', now }); rb.innerHTML = FELT.ribbonHTML(sp, i, fr, st); v.querySelector('.club-item').toggleAttribute('data-rewound', i !== last); };
    paint(true);
    const go = (k) => { i = Math.max(0, Math.min(last, k)); paint(false); };
    rb.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; go(b.dataset.step ? i + +b.dataset.step : +b.dataset.jump); });
    box.addEventListener('click', (e) => { const b = e.target.closest('[data-seat]'); if (!b) return; const t = FELT.readText(sp, +b.dataset.seat); if (!t) return; const same = rd.dataset.seat === b.dataset.seat && !rd.hidden; rd.hidden = same; rd.dataset.seat = b.dataset.seat; rd.textContent = t; });
    let y0 = null, el = null;
    box.addEventListener('pointerdown', (e) => { el = e.target.closest('[data-hero-cards]'); y0 = el ? e.clientY : null; if (el) try { box.setPointerCapture(e.pointerId); } catch { /* old browsers */ } });
    box.addEventListener('pointermove', (e) => { if (y0 == null || !el) return; const d = Math.min(0, e.clientY - y0); el.style.transform = `translateY(${d}px)`; });
    const end = (e) => { if (y0 == null) return; const d = e.clientY - y0, c = el; y0 = null; el = null; c.style.transform = ''; const f = v.querySelector('.drill-acts:not([data-done]) [data-key="fold"]'); if (d < -60 && f) { c.classList.add('muck'); f.click(); } };
    box.addEventListener('pointerup', end); box.addEventListener('pointercancel', () => { if (el) el.style.transform = ''; y0 = null; el = null; });
    return { end: () => go(last) };
  }
  function showPost(it) {
    const sp = it.spot;
    ctx.openPanel(titleOf(S.kind), postItemHTML(it), '', { replace: true });
    const v = view(); addChase(v); v.querySelector('[data-club-exit]').addEventListener('click', () => finish(true));
    const felt = wireFelt(v, sp);
    let hintOpened = false, sure = null; // B-163: opening the hint is recorded with the answer; B-086: the optional confidence
    const ht = v.querySelector('[data-coach="hint-toggle"]'), hb = v.querySelector('[data-coach="hint"]');
    if (ht) ht.addEventListener('click', () => { hb.hidden = !hb.hidden; if (!hb.hidden) hintOpened = true; ht.setAttribute('aria-expanded', String(!hb.hidden)); });
    v.querySelectorAll('[data-sure]').forEach(sb => sb.addEventListener('click', () => { sure = sb.dataset.sure; v.querySelectorAll('[data-sure]').forEach(x => x.setAttribute('aria-pressed', String(x === sb))); }));
    const acts = v.querySelector('.drill-acts');
    acts.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-i]'); if (!b || acts.dataset.done) return;
      acts.dataset.done = '1'; S.answered = true; felt.end(); v.querySelector('.club-item').classList.add('fs-done');
      const i = +b.dataset.i, ch = sp.opts[i], pk = sp.opts.find(o => o.key === sp.pick), reason = reasonOf(sp);
      const g0 = BRV.gradeOptions(pk, ch, undefined, { street: sp.street, facts: sp.facts || null }); /* L4 (s22): one close rule for header, Decides and rating */
      // D21 (as the Ladder's E013 marks): on a "depends on the table" spot the play its read names is amber, never red: a read, not a firm answer.
      // B-269 (Reasons v2): with the engine's facts, amber only when the read or fold re-ask really flips the answer to the play he chose,
      // and the note says what flips it; the separate tight/loose mark alone no longer greys a miss the Decider calls firm
      const td = sp.tableDep, fk = (k) => String(k).split(':')[0];
      const depRow = sp.facts ? depFlipOf(sp.facts, pk.key, ch.key) : null;
      const tipNotTable = !!(sp.facts && sp.facts.tipped && !['read', 'fold', 'reg'].includes(sp.facts.tipped.id)); /* L4 (lead E7): the split is about the bet size or a card, not the table */
      const readPlay = sp.facts ? !!depRow && g0.mistake && !tipNotTable : !!td && g0.mistake && fk(ch.key) !== fk(pk.key) && (fk(ch.key) === td.alt || (!td.firm && fk(ch.key) === td.from));
      const g = readPlay ? { ...g0, tier: 'close', mistake: false, cls: 'y', label: 'Depends on the table', range: null } : g0, tier = g.tier, loss = g.lossBB, mistake = tier === 'mistake', top = sp.leak === S.topLeak;
      let rz = null; try { rz = reasonFor({ ...sp, answer: 'table', lossBB: loss }, { chosen: ch.key, tier: tier === 'good' || tier === 'close' ? 'fine' : tier }); } catch (e) { rz = null; } // HEAL W2-WIRE: one Decider reason for the row and the reveal
      const stale = !!sp.stale; // D16: priced on an older table model: shown as practice, never graded or booked
      const unscored = it.review === 'missed' || stale; // B-018 (drills lane): an in-session return is practice, kept apart from the score
      // one booking (club-post-drills answerSlot): the schedule, the stats, the return queue, "first sight" and "fixed it"
      // the check-up never touches the drill schedule (its spots are not drills, and their ids are their own): the rating and pc-checkup-v1 only
      const out = stale ? { first: false, fixed: null, retired: false } : S.kind === 'checkup' ? S.onAnswer(sp, { key: ch.key, ok: !mistake, close: tier === 'close', lossBB: mistake || tier === 'close' ? loss || 0 : 0 })
        : PD.answerSlot(S.sess, it, { key: ch.key, mistake, close: tier === 'close', loss: mistake || tier === 'close' ? loss || 0 : 0, hint: hintOpened });
      if (out.fixed) out.fixed = { ...out.fixed, bb: rz && rz.decider && rz.decider.rival && rz.decider.edgeBB >= 0.05 ? +rz.decider.edgeBB : 0 }; // B-278: the Fixed-it BB is this reveal's own edge, never the old miss's cost
      if (sure && !stale) PD.noteSure(sure, !mistake);
      const row = { lesson: null, post: true, id: sp.id, leak: sp.leak, mw: sp.nPlayers >= 3, tier, ok: tier === 'best' || tier === 'good', miss: mistake, lossBB: loss, ...(g.range ? { range: g.range } : {}), ...(readPlay ? { dep: true } : {}), focus: top, first: out.first, fixed: out.fixed, retired: out.retired, hint: hintOpened, review: it.review || null, sure,
        board: sp.board, hand: sp.hand, spot: sp, head: `${cardsTxt(sp.hand)} · ${STREET[sp.street]}, ${sp.nPlayers} players, ${sp.toCall > 0 ? `facing ${sp.toCall} BB` : 'checked to you'}`, line: sp.line, chose: ch.label, pickLabel: pk.label, why: rz ? rz.line : firstSentence(reason), next: rz ? rz.next : '' }; // HEAL W2-WIRE: SESSIONS' reason slot reads reason.js
      (unscored ? (S.returns || (S.returns = [])) : S.results).push(row);
      acts.querySelectorAll('button').forEach((x, k) => { x.disabled = true; if (k === i) { x.classList.add('chosen'); if (mistake) x.classList.add('chosen-wrong'); } if (sp.opts[k].key === pk.key) x.classList.add('coach-pick'); });
      const br = { options: sp.opts, pick: sp.pick, close: sp.close, reason: { text: reason }, reads: sp.reads, continuation: sp.continuation || '' };
      // B-034: Balanced only where there is something to say (multiway: not solved); no empty heads-up block
      const bal = sp.nPlayers >= 3 ? balancedPanelHTML({ way: sp.nPlayers }, () => '') : '';
      // B-266: the habit line from this spot's play and what decided it (no per-tag moral, no pool slogan)
      const dcs = rz && rz.decider && rz.decider.facts ? decidesOf(rz.decider) : null;
      const habText = habitLine(sp.leak, { pick: rz && rz.decider ? actPhrase(rz.decider, rz.decider.pick) : pk.label.toLowerCase(), decides: dcs && dcs.kind === 'decides' ? dcs.noun.toLowerCase() : null, /* L4 (s40): 'what flips it: <input>' (the change's own words can name an action and argue with the pick) */ cls: rz && rz.decider && rz.decider.hand && /^(veryStrong|monster)$/.test(rz.decider.hand.strength) ? `${classNoun(rz.decider.hand.strength)}${dangerOf(rz.decider) ? ' that the board beats often' : ''}` : null })
        .replace(/\bmedium hands\b/g, (m) => (rz && rz.decider && rz.decider.hand && rz.decider.hand.strength === 'weak' ? 'weak pairs' : m)).replace(/\ba medium hand\b/g, (m) => (rz && rz.decider && rz.decider.hand && rz.decider.hand.strength === 'weak' ? 'a weak pair' : m)); /* L4 (E19): bottom pair is a weak pair, not a medium hand */
      const [word, cls] = tier === 'close' && g.label ? [g.label, 'y'] : tier === 'mistake' && g.label ? [g.label, 'r'] : BRV.tierLabel(tier, loss, BRV.keyAction(ch.key).t === 'r' && BRV.keyAction(pk.key).t === 'r' && ch.key !== pk.key);
      // HEAL W2-DECIDER (B-207/B-208/B-203/B-244): the verdict names his move and the right one with BB on average, then the reason
      // and the next-time rule, all from the Decider (reason.js); the old lines stay as the fallback (rz is computed above, with the row)
      if (rz) br.reason.text = rz.line; // the numbers block quotes the same line (no baked canned text)
      const say = tier === 'close' ? `Too close to call: the pick may be worth more (it ${g.range || 'costs a little'}), but the numbers can't prove it. Not counted as a miss.` : rz && rz.verdict ? rz.verdict : tier === 'best' ? 'That is the play against this table.'
        : tier === 'mistake' ? `Against this table the pick is worth ${loss.toFixed(1)} BB more.`
          : tier === 'close' ? `The ranges overlap, but the pick is worth about ${loss.toFixed(1)} BB more here.`
            : `Within ${BRV.CLOSE_COST_BB} BB of the pick${loss > 0.05 ? ` (${loss.toFixed(1)} BB less)` : ''}: fine here.`;
      // B-190: a returned miss answered right with a different answer is a moment of its own, with the BB it was costing
      const fixedHTML = out.fixed ? `<p class="rv-fixed" data-fixed data-fixed-bb="${(out.fixed.bb || 0).toFixed(1)}"><b>Fixed it</b>${out.fixed.bb > 0.05 ? ` (+${out.fixed.bb.toFixed(1)} BB)` : ''}. You missed a spot like this${out.fixed.inSession ? ' a moment ago' : ' before'}; this time you played it right.</p>` : '';
      const sureHTML = sure ? `<p class="small dim" data-sure-line>You said ${SURE.find(x => x[0] === sure)[1].toLowerCase()}${sure === 'sure' && mistake ? ', and it was a miss: worth noticing' : sure === 'sure' ? ', and you were right' : ''}.</p>` : '';
      if (!unscored) S.combo = tier === 'best' || tier === 'good' ? (S.combo || 0) + 1 : 0; // Duolingo's "3 in a row": a run of right answers is named
      // READING.md Wave 2: the same spot card as the table's Why sheet (verdict bar, you vs best, why rows, IF/DO/UNLESS)
      const oldHead = () => rz ? `<div class="rv-card" data-tier="${tier}">${headHTML(rz, { g: { label: word, cls, note: readPlay ? (depRow ? depNote(depRow, rz.decider) : sp.watch || '') : '', choice: !readPlay && rz && rz.decider && g0.mistake ? choiceNote(rz.decider, ch.key) : '' }, follow: false, whyAttrs: 'data-why', cards: { hand: sp.hand, board: sp.board }, streak: unscored ? 0 : S.combo || 0 })}</div>`
        : `<p class="rv-verdict" data-tier="${tier}"><span class="grade ${cls}">${esc(word)}</span> ${say}</p><p class="small rv-why" data-why>${esc(firstSentence(reason))}</p>`;
      // 2026-12-22 one voice (js/say.js): one claim about HIS play vs the best one, backed by a number that agrees; the rest is under More
      const say1 = sp.facts && !stale ? coachSay({ F: sp.facts, facing: sp.toCall > 0, street: sp.street, pickKey: sp.pick, chosenKey: ch.key, tier, loss: loss || 0, pot: sp.pot, atLeast: /at least/.test(String(g.label || '')), dep: readPlay ? (depRow && rz ? `if ${condOf(depRow)}` : 'against some tables') : '' }) : null;
      const head = say1 ? sayHTML(say1, { cls: tier === 'mistake' ? 'r' : tier === 'close' ? 'y' : 'g', fixed: out.fixed, combo: unscored ? 0 : S.combo || 0 }) : oldHead();
      // READING-GAUGE A: the card, the rating move (Lichess's instant +/-), then one fold for everything else, so nothing waits under Next
      const rd = out && out.rating && Number.isFinite(out.rating.delta) && out.rating.after ? out.rating : null;
      // swing 7b: the rating move is part of the one-line status in the Next bar (a line of its own covered the rule card)
      const rateHTML = rd && RT.provisional(rd.before) ? `<span class="rv-rate" data-rate-placing="${Math.round(rd.after.r)}">Rating <b>${Math.round(rd.after.r)}</b> (placing)</span>` : rd ? `<span class="rv-rate" data-rate-delta="${rd.delta.toFixed(1)}"><b>${Math.abs(rd.delta) < 0.5 ? '= ' : rd.delta > 0 ? '▲ ' : '▼ '}${Math.abs(rd.delta) < 0.5 ? '0' : Math.round(Math.abs(rd.delta))}</b> Rating ${Math.round(rd.after.r)}</span>` : '';
      // the set's progress on every reveal (Duolingo's lesson bar), with a run of right answers named
      const nDone = Math.min(total0(), scoredBefore() + (unscored ? 0 : 1)), nAll = Math.max(1, total0());
      const comboHTML = `<div class="rv-prog" data-set-progress="${nDone}/${nAll}"${!unscored && S.combo >= 3 ? ` data-combo="${S.combo}"` : ''}><i aria-hidden="true"><u style="width:${Math.round(100 * nDone / nAll)}%"></u></i><span>${nDone} of ${nAll}${rateHTML ? ` · ${rateHTML}` : ''}</span></div>`;
      v.querySelector('.drill-out').innerHTML = `${head}${stale ? `<p class="small" data-stale-model="1"><b>Not graded.</b> ${STALE_NOTE}</p>` : ''}${say1 ? '' : fixedHTML}${sureHTML}
        <details class="sc-extra rv-more-all" data-rv-more><summary>${say1 ? 'See the numbers' : 'More: what we changed, every option, the habit'}</summary>
        ${rz ? ledgerHTML(rz) : ''}
        ${RU.spotLineHTML(PD.spotRating(sp), RT.get('table'))}
        ${sp.reads && sp.reads.some(r => r.why) ? `<p class="small dim" data-read-why>${readsWhyHTML(sp.reads, esc)}</p>` : ''}
        <div class="rv-numbers" data-numbers>${tablePanelHTML({ brState: 'ready', br, way: sp.nPlayers })}${bal}</div>
        <div class="drill-leak-after small" data-leak-after${say1 ? ' hidden' : ''}><p class="drill-leak" data-leak-words>${esc(habText)}${top ? ' (your top ClubWPT leak)' : ''}</p></div></details>`;
      wireNumbers(v);
      nextBar(v);
      // swing 7: the set's progress and the rating move ride in the Next bar (Duolingo's always-visible lesson bar); under the card they hid behind Next
      { const nb = v.querySelector('.drill-next-bar'); if (nb) nb.insertAdjacentHTML('afterbegin', `<div class="nb-status">${comboHTML}</div>`); }
      persist();
      { /* the panel scrolls to the verdict, so the strip moves into the pinned Next bar, where the count-down is seen */
        const ch = v.querySelector('[data-chase]'), nb = v.querySelector('.drill-next-bar');
        if (ch && nb && !v.querySelector('.fs')) { ch.classList.add('in-bar'); nb.insertAdjacentElement('afterbegin', ch); } /* on the felt the chase stays in the top bar, always in view */
        if (ch && rd && !RT.provisional(rd.before)) ROAD.playChase(ch, rd.before.r, rd.after.r, reduceMo()); }
      landReveal(v.querySelector('.drill-out')); // READING gap 1: verdict at the top; the Fixed-it moment sits right under the card
      // B-075: a quick visit moves on by itself after a clean right answer (one tap per item); any touch on the screen keeps it
      if (S.limit && tier === 'best' && !out.fixed) {
        const nb = v.querySelector('.drill-next'), note = document.createElement('p'); note.className = 'small dim'; note.dataset.auto = '1'; note.textContent = 'Next in 2 seconds. Tap anywhere to stay.';
        v.querySelector('.drill-out').appendChild(note);
        S.auto = setTimeout(() => { if (nb && nb.isConnected) nb.click(); }, 2000);
        v.addEventListener('pointerdown', () => { clearTimeout(S.auto); note.remove(); }, { once: true });
      }
    });
  }
  function todayCard() {
    const c = planCounts('today');
    ctx.openPanel('Today', `<div class="rung-screen" data-club-part="today-card" data-today="warmup" data-warmup-items="${c.n}" data-warmup-minutes="${c.min}" data-warmup-sec="${Math.round(c.sec)}" data-warmup-post="${c.post}" data-warmup-pre="${c.pre}">
      <h3 class="rung-title">Today: ClubWPT warm-up</h3>
      <p>${servedText(c.post, c.pre, 0)}, about ${c.min} min${S.topLeak ? `, half of them on your top leak: ${esc(PD.leakName(S.topLeak))}` : ', mixed spots (no ClubWPT postflop leak recorded yet)'}. Then you play at the ClubWPT table.</p>
      <div class="rung-bar"><button class="btn primary wide" type="button" data-today-start>Start the warm-up</button></div>
      <div class="rung-bar"><button class="btn ghost wide" type="button" data-today-skip>Skip to play</button></div></div>`, '', { replace: true });
    const v = view();
    v.querySelector('[data-today-start]').addEventListener('click', () => { S.t0 = Date.now(); showItem(); });
    v.querySelector('[data-today-skip]').addEventListener('click', () => { if (ctx.playTable) ctx.playTable(); });
  }
  const lessonEasy = (id) => { const r = CL.load().drills[id]; return !!(r && r.n >= 4 && r.ok / r.n >= 0.9); }; // B-082: an easy preflop item does not take a postflop slot
  function runPostSession(kind, foc, opts = {}) {
    const top = CP.drillTop ? CP.drillTop() : CP.topLeak(), topLeak = top && POST.spots.some(x => x.leak === top.id) ? top.id : null; // HEAL W1-LEDGER: first ranked leak that has drills
    const sk = kind === 'quick' ? 'today' : kind, day = dayOf();
    // B-137: a set he left is picked up where it stopped (same day, same kind), unless he asked for a new one
    const run = opts.fresh ? null : PD.loadRun(day, sk);
    if (run && run.snap) {
      const sess = PD.restoreSession(run.snap, POST.spots, run.topLeak);
      if (sess) {
        S = { kind: sk, items: sess.slots, sess, i: sess.pos, results: run.results.map(hydrate), returns: (run.returns || []).map(hydrate), t0: Date.now(), acc: run.acc || 0, post: true, topLeak: run.topLeak, focusLesson: run.focusLesson, focusLabel: run.focusLabel, runId: run.runId, itemSecs: run.itemSecs || [] };
        S.visit0 = S.results.length + S.returns.length; S.limit = kind === 'quick' ? QUICK_N : 0; S.i0 = run.i0 != null ? run.i0 : RT.logLength(); sess.rkind = RKIND[sk];
        return showItem();
      }
    }
    PD.clearRun(sk);
    const c = planCounts(sk), lessonId = SUPERSEDED.has(foc.id) ? (CL.rank(DATA).find(r => !SUPERSEDED.has(r.id)) || { id: foc.id }).id : foc.id;
    const plan = PD.planDay(POST.spots, { topLeak, n: c.n, day, lessons: sk !== 'warmup' && !lessonEasy(lessonId) });
    const sess = PD.makeSession(plan, topLeak); sess.rkind = RKIND[sk];
    S = { kind: sk, i0: RT.logLength(), items: sess.slots, sess, i: 0, results: [], t0: Date.now(), acc: 0, post: true, topLeak, focusLesson: foc.id, runId: 'r' + Date.now().toString(36), itemSecs: [], visit0: 0, limit: kind === 'quick' ? QUICK_N : 0,
      focusLabel: topLeak ? PD.leakName(topLeak) : 'no ClubWPT postflop leak recorded yet, so mixed spots' };
    if (sk === 'today' && !opts.direct && kind !== 'quick') return todayCard();
    showItem();
  }

  // kind: rung | drills | today | warmup; opts.direct: skip the Today card (the home Start hero already said what comes)
  async function runSession(kind, opts = {}) {
    await loadData();
    await loadPost();
    const key = topKey(), foc = CL.focusLesson(key, DATA);
    if (POST && kind !== 'rung') return runPostSession(kind, foc, opts);
    let items;
    if (kind === 'rung') items = CL.planItems(opts.lesson, 8, DATA).map(x => ({ ...x, lesson: opts.lesson, drill: x.drill % CL.LESSONS[opts.lesson].drills.length, focus: true })).slice(0, CL.LESSONS[opts.lesson].drills.length);
    else {
      const n = { drills: 12, today: 12, quick: 12, warmup: 8 }[kind];
      items = CL.planItems(foc.id, n, DATA);
      if (kind === 'warmup') items.splice(Math.floor(items.length / 2), 0, refresherItem());
    }
    S = { kind, items, i: 0, results: [], t0: Date.now(), lesson: opts.lesson, focusLabel: foc.fromLeak ? CL.LESSONS[foc.id].name : `${CL.LESSONS[foc.id].name} (best-paying lesson; no ClubWPT leak recorded yet)` };
    showItem();
  }
  // the home Start hero: the warm-up straight away (no card), then the table from its end screen (B-027)
  const startToday = () => runSession('today', { direct: true });
  const startQuick = () => runSession('quick', { direct: true }); // B-191: 4 items of today's set, then the table
  // the Quick button lives in the home status line, which app.js repaints; one delegated listener serves every copy
  document.addEventListener('click', (e) => { const q = e.target.closest && e.target.closest('[data-club-quick]'); if (q) { e.stopPropagation(); closeP(); startQuick(); } }, true);
  // W1-WARM: a warm-up set chosen by js/warmup.js, played on the same item screen and reveal as Drills (no in-session returns: it stays short)
  // PHASE-B W2: the placement test and the weekly check-up use the same item screen. kind: warm | placement | checkup;
  // noHint: a test (no hint before answering); onAnswer (check-up): books the answer instead of the drill schedule
  async function runSet(spots, { kind = 'warm', topLeak = null, onEnd, noHint = false, onAnswer = null } = {}) {
    await loadPost();
    const sess = PD.makeSession({ slots: spots.map(sp => ({ kind: 'post', spot: sp })), pool: kind === 'warm' && POST ? POST.spots : spots }, topLeak);
    sess.maxRet = 0; sess.rkind = { warm: 'warmup', placement: 'placement', checkup: 'checkup' }[kind];
    S = { kind, items: sess.slots, sess, i: 0, results: [], t0: Date.now(), acc: 0, post: true, topLeak, runId: kind[0] + Date.now().toString(36), itemSecs: [], visit0: 0, limit: 0, onEnd, noHint, onAnswer, i0: RT.logLength() };
    showItem();
  }
  const runWarm = (spots, o = {}) => runSet(spots, { ...o, kind: 'warm' });
  // the check-up spots (data/checkup-spots.json), tagged set 'checkup' so spotRating reads sets.checkup. Never loaded by a drill path.
  let CHECK = null;
  const checkupSpots = async () => { if (CHECK) return CHECK; await loadPost(); try { const d = await (await fetch(new URL('../data/checkup-spots.json', import.meta.url))).json(); const st = !checkModel(d, 'check-up'); CHECK = (d.spots || []).filter(keepSpot).map(s => ({ ...s, set: 'checkup', ...(st ? { stale: true } : {}) })); /* D16 */ } catch { CHECK = []; } return CHECK; };
  const warmSpots = async () => { await loadPost(); return POST ? POST.spots : []; };
  return { runWarm, runSet, checkupSpots, warmSpots, openLadder, openDrills: () => runSession('drills'), openToday: () => runSession('today'), openWarmup: () => runSession('warmup'), startToday, startQuick, leave, estSec: (n) => n * SEC_PER_ITEM };
}

// ---------- pure helpers (node-importable) ----------
const r1 = (x) => Math.round(x * 10) / 10;
const SET_KINDS = new Set(['warm', 'placement', 'checkup']);
const RKIND = { drills: 'drill', today: 'today', warmup: 'warmup' }; // the rating log's kind per ClubWPT set
const STREET = { flop: 'Flop', turn: 'Turn', river: 'River' };
export const LEAK_SHORT = {
  'club-post-fold-river': 'Big river bets from passive players', 'club-post-no-bluff-station': 'Bluffing a calling station',
  'club-post-thin-value': 'Small value bets', 'club-post-mw-cbet': 'Flop bets with several players',
  'club-post-call-maniac': 'Folding to a maniac', 'club-post-pot-control': 'One pair in a big multiway pot',
};
// a stored "Close: X and Y ... either is fine." opener predates the per-option grade (B-003/B-004) and can contradict the verdict;
// the reveal's own verdict and the numbers' close note say it now, so it is dropped at render time
// HEAL W2-DECIDER: the reason line from the Decider (reason.js); the baked string is the fallback only
export const reasonOf = (sp) => { try { if (sp && (sp.opts || sp.options) && sp.pick) return reasonFor({ ...sp, answer: 'table' }).line; } catch (e) { /* fall back */ } return String(sp.reason || '').replace(/^Close:.*?(either|any of them) is fine\.\s*/, ''); };
// B-269: the fact row that makes his play a read call, not a miss: the read (or fold) re-ask flips the answer to his play's family
export function depFlipOf(facts, pickKey, chosenKey) {
  if (!facts || facts.close || !Array.isArray(facts.inputs)) return null;
  const cf = famOf(chosenKey);
  if (cf === famOf(pickKey)) return null;
  return facts.inputs.find(r => r && (r.id === 'read' || r.id === 'fold' || r.id === 'reg') && r.flips && r.pickCF && famOf(r.pickCF) === cf) || null;
}
export function depNote(row, D) { // B-269: the flip that makes his play a read call, in the Decides row's own words
  const to = row.pickCF && D ? gerund(D, { key: row.pickCF, label: '' }) : 'the other play';
  // L4 (lead E6): when the Decides row names another input that flips to the same play, the headline names it too
  const F = D && D.facts, t = F && F.real && F.tipped ? (F.inputs || []).find(r => r.id === F.tipped.id) : null;
  const use = t && t.id !== row.id && t.real && t.pickCF && famOf(t.pickCF) === famOf(row.pickCF) ? t : row; /* one input per claim: the Decides row's own, when it flips to his play */
  return `if ${condOf(use)}, ${to} is the play`;
}
// L4 (lead E7): a miss shows the stored flip between the pick and HIS play (the Decides row may cover a third option)
export function choiceNote(D, chosenKey) {
  const F = D && D.facts; if (!F || !Array.isArray(F.inputs) || famOf(chosenKey) === famOf(D.pick.key)) return '';
  const fam = famOf(chosenKey), ger = gerund(D, { key: chosenKey, label: '' });
  const order = ['players', 'board', 'stack', 'size', 'read', 'fold', 'hand', 'reg'], tid = F.tipped && F.tipped.id;
  const rows = F.inputs.filter(r => r.real && r.pickCF && famOf(r.pickCF) === fam).sort((a, b) => (a.id === tid ? -1 : b.id === tid ? 1 : order.indexOf(a.id) - order.indexOf(b.id)));
  const cap1 = (x) => x.charAt(0).toUpperCase() + x.slice(1);
  if (rows.length && rows[0].id === tid && F.real) return ''; /* the Decides row and its BUT IF already show this flip */
  return rows.length ? `${cap1(ger)} would be the play if ${condOf(rows[0])}.` : `No change we tried makes ${ger} the play here.`;
}
export const firstSentence = (t) => { const m = /^(.+?[.!?])(\s|$)/.exec(String(t || '')); return m ? m[1] : String(t || ''); };
// B-010: the question under the spot line names the bet size, never the habit or the play
// B-133 / B-214 (W2-CURRICULUM): a faced bet is sized against the pot BEFORE the bet and before any later callers. The action line
// states that size ("bets 60% of the pot"), so it is read from there; pot - toCall is used only when nobody called after the bet;
// otherwise the prompt gives the bet in BB only.
export function neutralPrompt(sp) {
  if (!(sp.toCall > 0)) return 'Your play?';
  // B-271 / B-272 (Reasons v2): the Decider's own pot-before-the-bet (history first, then the line) and the one size scale
  const line = String(sp.line || ''), last = line.split(/(?:Preflop|Flop|Turn|River):/).pop();
  const raise = /raised|raises/.test(last) && !(sp._spot && Array.isArray(sp._spot.history));
  const before = raise ? null : potBeforeBet(sp), f = before > 0 ? sp.toCall / before : null;
  if (f == null) return `A ${+(+sp.toCall).toFixed(1)} BB bet to you. Your play?`;
  return `A ${betWords(f)}: ${Math.round(f * 100)}% of the pot before the bet. Your play?`;
}
// B-010: hints ask and never state the play. Built at render time from club-post-drills HINTS: sentences or steps that tell
// him what to do (check, bet small, call, keep the pot small...) are dropped, and every level ends on a question.
export const PLAY_WORDS = /^(check|call|fold|bet|raise|keep|size|value-bet)\b|\b(bet small|instead of checking|check weak|check more|keep the pot small|keep your bets|small bet with a decent hand earns|your medium hand is often best|check,|call,)\b/i;
const MIN_ASK = { 'club-post-pot-control': 'How big a pot does one pair want here?' }; // the stored 'Keep it small?' names the play
const sentences = (t) => String(t || '').match(/[^.!?]+[.!?]+/g)?.map(x => x.trim()) || [];
export function hintParts(leak, lvl) {
  const h = PD.HINTS[leak] || PD.HINTS['club-post-thin-value'];
  if (lvl === 'mid') return { idea: [], steps: [], ask: h.brief };
  if (lvl === 'min') return { idea: [], steps: [], ask: MIN_ASK[leak] || h.min };
  return { idea: sentences(h.idea).filter(x => !PLAY_WORDS.test(x)), steps: h.steps.filter(x => !PLAY_WORDS.test(x)), ask: h.brief };
}
export function hintHTML(leak, lvl) {
  const p = hintParts(leak, lvl);
  const body = (p.idea.length ? `<p class="cb-def" data-coach="definition">${esc(p.idea.join(' '))}</p>` : '')
    + `<div class="cb-m" data-coach="method">${p.steps.map(s => `<p>${esc(s)}</p>`).join('')}<p class="cb-ask" data-hint-ask>${esc(p.ask)}</p></div>`;
  return `<div class="coach-box hint-box" data-hint data-fade="${lvl}" data-level="${lvl}"><button class="btn ghost hint-tog" type="button" data-coach="hint-toggle" aria-expanded="false">Hint</button><div class="cb-hint" data-coach="hint" hidden>${body}</div></div>`;
}
// B-043: more than 3 answers, or a long label, stack the answer row in two columns (or one full-width column)
export function actsClass(labels) {
  const long = labels.some(l => String(l).length > 12);
  return `drill-acts${labels.length > 3 ? ' acts-grid' : long ? ' acts-wide' : ''}`;
}
// B-036 baseline: would always taking the passive option (check when allowed, else fold) be graded right here?
export function passiveRight(sp) { // not a miss by the shared rule (an amber close is not a miss), as the score counts misses
  const pk = sp.opts.find(o => o.key === sp.pick), pa = sp.opts.find(o => o.key === 'check') || sp.opts.find(o => o.key === 'fold');
  if (!pk || !pa) return false;
  return !BRV.gradeOptions(pk, pa).mistake;
}
export function alwaysPassiveScore(spots) { const s = spots.filter(x => x && x.opts && x.opts.some(o => o.key === x.pick)); return { k: s.filter(passiveRight).length, n: s.length }; }
// B-028: one count and one time estimate for every screen (home Start card, Today card, end screen)
// B-028 / B-148: one count and one time estimate for every screen (home Start card, Today card, end screen). The set size follows a time
// budget (TODAY_SEC at his pace) between SET_MIN and SET_MAX; the minutes count the practice returns he will probably get (ret).
export function planCounts(kind, pace = paceSec()) {
  const n = kind === 'quick' ? QUICK_N : kind === 'today' ? Math.max(SET_MIN, Math.min(SET_MAX, Math.round(TODAY_SEC / pace))) : kind === 'warmup' ? 8 : 12;
  const pre = kind !== 'warmup' && kind !== 'quick' && n >= 12 ? 1 : 0, post = n - pre;
  const ret = Math.min(Math.max(2, Math.floor(post / 3)), Math.round(post * RET_RATE));
  return { n, post, pre, ret, sec: pace, min: Math.max(1, Math.round((n + ret) * pace / 60)) };
}
export function servedText(post, pre, ref = 0) {
  const parts = [];
  if (pre) parts.push(`${pre} preflop spot${pre > 1 ? 's' : ''}`);
  if (ref) parts.push(`${ref} read-the-table question${ref > 1 ? 's' : ''}`);
  const p = `${post} postflop spot${post === 1 ? '' : 's'}`;
  if (!post && parts.length) return parts.join(' and ');
  return parts.length ? `${parts.join(', ')} and ${p}` : p;
}
// spots in the ClubWPT spaced-review store due by tomorrow (the old single number; the screens now say "N still due today, M tomorrow" through PD.dueCounts, B-169)
export function comeBackTomorrow(day = dayOf()) { const c = PD.dueCounts(day); return c.now + c.tomorrow; }
// B-009 / B-137: today's ClubWPT warm-up for the home Start card: done (with its summary), part way (resume), or what it will serve
export function todayState(day = dayOf()) {
  const last = CL.load().sessions.filter(x => (x.kind === 'today' || x.kind === 'warmup') && x.items && x.items.day === day && x.items.complete).slice(-1)[0];
  const run = PD.loadRun(day, 'today'), c = PD.dueCounts(day);
  const resume = run && run.results && run.results.length ? { done: run.scoredDone || 0, total: run.total0 || 0 } : null;
  return { done: last && !resume ? last.items : null, resume, plan: planCounts('today'), dueNow: c.now, due: c, back: c.tomorrow };
}
// the line over the home hero (HEAL W2-WIRE: CLIMB's hero words, no "Start" or "Warm-up" name, B-105) (B-137 resume, B-130 backlog, B-169 the same due counts as the end screen, B-191 the quick button)
export function homeStatusHTML(st = todayState()) {
  const quick = `<button class="btn ghost ch-quick" type="button" data-club-quick>Quick 2 minutes</button>`, c = st.due || PD.dueCounts();
  const left = c.now > c.cap ? ` ${PD.backlogLine(c)}` : '';
  if (st.resume) {
    const r = st.resume;
    return `<span class="mode-sub ch-today" data-today-status="resume" data-resume-done="${r.done}" data-resume-total="${r.total}">Today's practice: ${r.done} of ${r.total} done. It picks up at item ${Math.min(r.done + 1, r.total)}.${left}${quick}</span>`;
  }
  if (st.done) {
    const d = st.done, right = d.right != null ? d.right : d.ok;
    return `<span class="mode-sub ch-today" data-today-status="done" data-today-right="${right}" data-today-n="${d.n}">Today's practice done: ${right} of ${d.n} right${d.post ? `, ${(d.bb || 0).toFixed(1)} BB lost` : ''}. ${PD.leftLine(c)}${quick}</span>`;
  }
  const p = st.plan;
  return `<span class="mode-sub ch-today" data-today-status="todo" data-warmup-items="${p.n}" data-warmup-minutes="${p.min}">${servedText(p.post, p.pre)}, about ${p.min} min${c.now ? ` (${c.now} due back today)` : ''}, then the table.${left}${quick}</span>`;
}
// B-010 / B-028: preflop text items show their cards: "with K♠K♦" / "hold A♥Q♦" is his hand, "Flop 9♠5♦2♣" the board
const cardsTxt = (cs) => (cs || []).map(c => (c[0] === 'T' ? '10' : c[0]) + SG[c[1]]).join('');
const SUITS = { '♠': 's', '♥': 'h', '♦': 'd', '♣': 'c' };
const cardsIn = (t) => [...String(t || '').matchAll(/([2-9TJQKA])([♠♥♦♣])/g)].map(m => m[1] + SUITS[m[2]]);
export function textCards(spot) {
  const h = /(?:with|hold)\s+((?:[2-9TJQKA][♠♥♦♣]){2})/.exec(spot), b = /(?:Flop|board)\s+((?:[2-9TJQKA][♠♥♦♣]){3,5})/i.exec(spot);
  return { hand: h ? cardsIn(h[1]) : [], board: b ? cardsIn(b[1]) : [] };
}
// his hand in two or three plain words, on the felt beside his cards
const XSVG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
export function handShort(sp) { try { const D = reasonFor({ ...sp, answer: 'table' }).decider, h = D.hand, t = shortPhrase(String(h.name || ''), 22); return t.charAt(0).toUpperCase() + t.slice(1); } catch { return ''; } }
export function sayHTML(m, { cls = 'g', fixed = null, combo = 0 } = {}) {
  const tier = { right: 'right', fine: 'fine', close: 'close', miss: 'mistake', big: 'big' }[m.tone];
  return `<div class="rv-card say" data-tier="${tier}" data-say data-by="${m.by}"><div class="say-v t-${tier} grade ${cls}" data-verdict data-tier="${tier}"><span class="say-i" aria-hidden="true">${m.icon}</span><span class="say-t">${esc(fixed ? `Fixed it: ${m.title.replace(/^Right: /, '')}` : m.title)}</span>${m.cost ? `<span class="say-c">${esc(m.cost)}</span>` : combo >= 3 ? `<span class="say-c" data-streak="${combo}">${combo} in a row</span>` : ''}</div>
    <p class="say-w" data-reason data-why>${esc(m.why)}</p>${fixed ? '<p class="say-n" data-fixed>You missed one like this before. Not this time.</p>' : m.next ? `<p class="say-n" data-next>${esc(m.next)}</p>` : ''}</div>`;
}
function textCardsHTML(spot) {
  const c = textCards(spot);
  if (!c.hand.length) return '';
  return `<div class="text-cards" data-text-cards>${c.board.length ? `<div class="drill-board">${c.board.map(cardH).join('')}</div>` : ''}<div class="drill-cards">${c.hand.map(cardH).join('')}</div></div>`;
}
