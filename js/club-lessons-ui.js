// ClubWPT lessons UI: Ladder rungs, Drills, Today and the warm-up when the table preset is ClubWPT (js/club-lessons.js
import { keepSpot } from './trust-gate.js';
import { readsHTML, readsWhyHTML, bettorOf } from './drill-reads.js';
// holds the logic). Before or after a session only: nothing here is reachable from a hand in progress.
// Answers are "vs this table" (green: the coach's pick) with Balanced beside it in white where one exists.
// Learning design as the 6-max ladder: one idea, a worked example, then retrieval practice with immediate feedback
// (Roediger & Karpicke 2006); items interleave the focus leak's lesson with the others (Rohrer & Taylor 2007).
import * as CL from './club-lessons.js';
import { installPostLadder } from './club-post-ui.js';
import { ruleBoxHTML } from './rulebook.js'; // W2-CURRICULUM R4: a lesson quotes its registry rule
import * as CP from './club-post.js';
import * as PD from './club-post-drills.js';
import { LEAK_WORDS } from './club-post-leaks.js';
import { tablePanelHTML, balancedPanelHTML, gradeOptions } from './br-view.js';
import * as BRV from './br-view.js';
import { dayOf } from './schedule.js';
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
  const xs = CL.load().sessions.filter(x => x.items && x.items.n >= 5 && x.items.secs > 0).slice(-5).map(x => x.items.secs / (x.items.answered || x.items.n)); // answered: the unscored returns take time too (B-018)
  return xs.length ? Math.max(10, median(xs)) : DEF_SEC_DRILL; // nobody reads and decides a postflop spot in under 10 s: a faster median is a skipped session
}
export const TODAY_SEC = 300;
const SUPERSEDED = new Set(['fold-river', 'fewer-bluffs', 'thin-value', 'multiway-cbet']); // now the club-post-* rungs (real postflop spots)
const bbText = (r) => r.bb == null ? 'not priced yet' : `${r.bb >= 0 ? '+' : ''}${(r.bb / 100).toFixed(2)} BB per spot`;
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
    return `<div class="ladder" data-club-ladder="1"><p class="ladder-place">ClubWPT ladder: the basics first, then the money rungs</p>
      <p class="small dim">Each rung is one idea, two spots that differ in one thing, drills and a checkpoint. A rung opens when the ones it builds on are passed; if you already know one, test out. Where a rung is priced, the value comes from simulated hands against a model of the ClubWPT pool, not your table.</p>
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
  const closeP = () => (ctx.closePanel ? ctx.closePanel() : document.getElementById('panelClose')?.click());
  const titleOf = (kind) => ({ rung: 'Ladder', drills: 'Drills', warmup: 'Warm-up', today: 'Today' }[kind] || 'Today');
  function itemHTML(it) {
    const d = CL.LESSONS[it.lesson].drills[it.drill], total = S.items.length;
    const lab = { rung: 'Drill', drills: 'Drill', today: 'Today item', warmup: 'Warm-up item' }[S.kind];
    // B-010: no lesson name before he answers (it names the play); the Ladder rung is one lesson by design, so it keeps it
    return `<div class="rung-screen club-item" data-club-part="item" data-club-item="${it.lesson}" data-top-leak="${it.focus ? 1 : 0}" data-club-index="${S.i}" data-club-total="${total}" ${S.kind === 'today' ? `data-today="drill" data-today-index="${S.i}" data-today-total="${total}"` : ''}>
      <div class="rung-head"><button class="btn ghost rung-back" type="button" data-club-exit="1">Stop</button><p class="small dim">${lab} ${S.i + 1} of ${total}${S.kind === 'rung' ? ' · ' + esc(CL.LESSONS[it.lesson].name) : ' · before the flop'}</p></div>
      <div class="drill">${textCardsHTML(d.spot)}<p class="drill-spot">${esc(d.spot)}</p>
      <p class="drill-ask small" data-ask>Your play?</p>
      <div class="${actsClass(d.opts)}">${d.opts.map((o, i) => `<button class="btn" data-i="${i}">${esc(o)}</button>`).join('')}</div>
      <div class="drill-out"></div></div></div>`;
  }
  function nextBar(v) {
    const bar = document.createElement('div'); bar.className = 'drill-next-bar';
    bar.innerHTML = `<button class="btn primary wide drill-next" type="button" data-club-next="1"${S.kind === 'today' ? ' data-today-next' : ''}>${S.i + 1 >= S.items.length ? 'Finish' : 'Next'}</button>`;
    v.appendChild(bar);
    bar.querySelector('button').addEventListener('click', (ev) => { ev.stopPropagation(); S.i++; showItem(); });
  }
  function wireNumbers(v) { // B-034: details behind "Show numbers"
    const b = v.querySelector('[data-show-numbers]'), box = v.querySelector('[data-numbers]');
    if (b && box) b.addEventListener('click', () => { const open = box.hasAttribute('data-collapsed'); box.toggleAttribute('data-collapsed', !open); b.setAttribute('aria-expanded', String(open)); b.textContent = open ? 'Hide numbers' : 'Show numbers'; });
  }
  function showItem() {
    if (S.i >= S.items.length) return finish();
    const it = S.sess ? S.sess.next() : S.items[S.i];
    if (it && it.kind === 'post') return showPost(it);
    // B-028: the lesson slot is a preflop lesson (the postflop text lessons are superseded by the real postflop spots it sits among)
    if (it && it.kind === 'lesson') { const id = SUPERSEDED.has(S.focusLesson) ? (CL.rank(DATA).find(r => !SUPERSEDED.has(r.id)) || { id: S.focusLesson }).id : S.focusLesson; const fi = CL.planItems(id, 1, DATA)[0]; S.items[S.i] = Object.assign(it, fi, { focus: false }); }
    if (S.items[S.i].lesson === 'refresher') return showRefresher();
    const it2 = S.items[S.i], d = CL.LESSONS[it2.lesson].drills[it2.drill];
    ctx.openPanel(titleOf(S.kind), itemHTML(it2), '', { replace: true });
    const v = view(); v.querySelector('[data-club-exit]').addEventListener('click', () => finish(true));
    const acts = v.querySelector('.drill-acts');
    acts.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-i]'); if (!b || acts.dataset.done) return;
      acts.dataset.done = '1';
      const i = +b.dataset.i, ok = i === d.table;
      S.results.push({ lesson: it2.lesson, ok, miss: !ok, tier: ok ? 'best' : 'mistake', lossBB: null, focus: it2.focus,
        what: d.spot, chose: d.opts[i], pickLabel: d.opts[d.table], why: d.why, name: CL.LESSONS[it2.lesson].name });
      CL.noteDrill(it2.lesson, ok);
      acts.querySelectorAll('button').forEach((x, k) => { x.disabled = true; if (k === i) x.classList.add('chosen'); if (k === d.table) x.classList.add('coach-pick'); });
      const bal = d.balanced == null
        ? `<p class="small dim" data-answer="balanced-none">Balanced: no single answer, it mixes. ${esc(d.balancedNote)}</p>`
        : `<div class="small" data-answer="balanced"><span>Balanced</span>: <span data-pick="${d.balanced}">${esc(d.opts[d.balanced])}</span> <span class="dim">(${esc(d.balancedNote)}; approximate, not a computed 8-seat solve)</span></div>`;
      v.querySelector('.drill-out').innerHTML = `<p class="rv-verdict"><span class="grade ${ok ? 'g' : 'r'}">${ok ? 'Right' : 'Not this table'}</span> ${ok ? 'That is the play against this table.' : 'Against this table the better play is the green one.'} <span class="dim">No BB price on this one.</span></p>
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
      v.querySelector('.drill-out').innerHTML = `<p><span class="grade ${ok ? 'g' : 'r'}">${ok ? 'Right' : 'Not this one'}</span> Loose, passive and never raising is a calling station: value-bet thinner, do not bluff him.</p>`;
      nextBar(v);
    });
  }

  // ---------- end screen (B-025, B-036, B-051) ----------
  function finish(stopped = false) {
    if (!S || S.finished) return;
    const R = S.results, done = R.length;
    // B-051: Stop before any answer just closes; nothing is saved
    if (stopped && !done) { S.finished = true; closeP(); return; }
    S.finished = true;
    const complete = !stopped;
    const ok = R.filter(r => r.ok).length, close = R.filter(r => r.tier === 'close').length, miss = R.filter(r => r.miss).length;
    const focusN = R.filter(r => r.focus).length, post = R.filter(r => r.post), pre = R.filter(r => !r.post && r.lesson !== 'refresher'), refN = R.filter(r => r.lesson === 'refresher').length;
    const secs = Math.round((Date.now() - S.t0) / 1000);
    const bb = r1(post.reduce((a, r) => a + (r.tier === 'mistake' || r.tier === 'close' ? r.lossBB || 0 : 0), 0));
    const per = post.length ? r1(bb / post.length) : null;
    const prev = CL.load().sessions.filter(x => x.kind === S.kind && x.items && x.items.post > 0 && typeof x.items.bb === 'number').slice(-1)[0];
    // B-036 baseline over the scored postflop spots, counted like the score's misses (a close call is not a miss): the drills lane's
    // PD.alwaysPassiveScore when it is there (one definition for every screen), the same rule locally otherwise
    const base = typeof PD.alwaysPassiveScore === 'function' ? PD.alwaysPassiveScore(post.map(r => r.spot)) : alwaysPassiveScore(post.map(r => r.spot));
    const passive = base.k, postClean = post.filter(r => !r.miss).length;
    const back = comeBackTomorrow();
    if (done) CL.noteSession(S.kind, { n: done, answered: done + (S.returns ? S.returns.length : 0), focus: focusN, ok, close, miss, secs, post: post.length, pre: pre.length, bb, complete, day: dayOf(), passive, back });
    const prevPer = prev ? r1(prev.items.bb / prev.items.post) : null;
    const vsLast = per == null ? '' : prevPer == null ? ' First priced set of this kind, so nothing to compare yet.'
      : per < prevPer ? ` Last set: ${prevPer.toFixed(1)} BB per spot, so ${(prevPer - per).toFixed(1)} BB per spot better.` : per > prevPer ? ` Last set: ${prevPer.toFixed(1)} BB per spot, so ${(per - prevPer).toFixed(1)} BB per spot worse.` : ` Same as last set (${prevPer.toFixed(1)} BB per spot).`;
    // misses by habit (labelled "misses"), then the tappable list itself
    const by = {};
    for (const r of R) if (r.miss) { const k = r.post ? (LEAK_SHORT[r.leak] || 'Postflop') : r.lesson === 'refresher' ? 'Read the table' : r.name; by[k] = (by[k] || 0) + 1; }
    const seen = new Set(), misses = R.filter(r => r.miss || r.tier === 'close').filter(r => { const k = r.id != null ? 'p' + r.id : r.what; if (seen.has(k)) return false; seen.add(k); return true; });
    const missHTML = misses.map(r => `<details class="rv-miss" data-miss${r.id != null ? ` data-spot-id="${r.id}"` : ''} data-tier="${r.tier}"><summary><span class="grade ${r.tier === 'close' ? 'y' : 'r'}">${r.tier === 'close' ? 'Close' : 'Miss'}</span> ${esc(r.head || r.what)}${r.lossBB != null ? ` <b class="rv-cost">−${r.lossBB.toFixed(1)} BB</b>` : ''}</summary>
      ${r.line ? `<p class="small dim">${esc(r.line)}</p>` : ''}<p class="small">You: ${esc(r.chose)} · vs this table: <b class="picked">${esc(r.pickLabel)}</b></p><p class="small dim">${esc(r.why || '')}</p></details>`).join('');
    const nRet = (S.returns || []).length, servedTxt = servedText(post.length, pre.length, refN) + (nRet ? ` scored, plus ${nRet} practice return${nRet > 1 ? 's' : ''} of spots you missed (not scored)` : '');
    const word = { warmup: 'Warm-up', drills: 'Drills', today: 'Warm-up', rung: 'Session' }[S.kind];
    const head = stopped ? `Stopped after ${done}` : `${word} done`;
    const play = S.kind === 'today' || S.kind === 'warmup';
    ctx.openPanel(titleOf(S.kind), `<div class="rung-screen club-done" data-club-part="done" data-club-done="${done}" data-club-focus-items="${focusN}" data-club-correct="${ok}" data-club-close="${close}" data-club-miss="${miss}" data-club-bb="${bb}" data-club-back="${back}" data-club-complete="${complete ? 1 : 0}" data-passive="${passive}">
      <h3 class="rung-title">${head}</h3>
      <p data-club-score>${ok} of ${done} right${close ? `, ${close} close` : ''}${miss ? `, ${miss} missed` : ''} against this table${done ? ` in ${Math.max(1, Math.round(secs / 60))} min` : ''}.</p>
      ${base.n ? `<p class="small dim" data-baseline data-base-k="${passive}" data-base-n="${base.n}">Always checking or folding would get ${passive} of ${base.n} postflop spots without a miss; you got ${postClean}${postClean > passive ? ', so you beat that baseline' : postClean < passive ? ', so this set the passive habit did better' : ', the same'}.</p>` : ''}
      ${post.length ? `<p data-club-bb-line>${bb > 0 ? `Lost about ${bb.toFixed(1)} BB to misses and close calls this set (${per.toFixed(1)} BB per postflop spot), vs this table.` : 'No BB lost to misses this set, vs this table.'}${vsLast}</p>` : ''}
      <p class="small dim" data-club-post-sum>${servedTxt}${post.length ? `, ${post.filter(r => r.mw).length} with several players` : ''}. ${focusN} from your top ClubWPT leak${S.focusLabel ? ': ' + esc(S.focusLabel.replace(/\.$/, '')) : ''}.</p>
      ${Object.keys(by).length ? `<p class="small dim" data-misses-by>Misses: ${Object.entries(by).map(([k, v]) => `${esc(k)} ${v}`).join(' · ')}</p>` : ''}
      ${missHTML ? `<div class="sec-h">What you missed (tap to see it)</div><div class="rv-misses">${missHTML}</div>` : ''}
      <p class="small" data-come-back="${back}">${back ? `${back} spot${back > 1 ? 's' : ''} come${back > 1 ? '' : 's'} back tomorrow.` : 'Nothing comes back tomorrow.'}</p>
      <div class="rung-bar club-done-bar">
        ${play ? '<button class="btn primary wide" type="button" data-today-play>Play at the ClubWPT table</button>' : ''}
        <button class="btn ${play ? 'ghost' : 'primary'} wide" type="button" data-club-again>Again</button>
        ${play ? '' : '<button class="btn ghost wide" type="button" data-today-play>Play at the ClubWPT table</button>'}
        <button class="btn ghost wide" type="button" data-club-leaks>Leak card</button></div></div>`, '', { replace: true });
    const v = view();
    v.querySelectorAll('[data-today-play]').forEach(pb => pb.addEventListener('click', () => { if (ctx.playTable) ctx.playTable(); }));
    const kind = S.kind, lesson = S.lesson;
    v.querySelector('[data-club-again]').addEventListener('click', () => (kind === 'today' ? startToday() : runSession(kind, { lesson })));
    v.querySelector('[data-club-leaks]').addEventListener('click', () => { closeP(); document.getElementById('menuLeaks')?.click(); });
  }

  // the hole cards must not start under the pinned answer row (2026-12-08: the read line made long spots overflow): smaller cards
  // first, then scroll the panel just enough. Runs after the panel has laid out (it slides in).
  function fitDrill(v) {
    const over = () => { const c = v.querySelector('.drill-cards'), bs = [...v.querySelectorAll('.drill-acts button')]; return c && bs.length ? c.getBoundingClientRect().bottom - Math.min(...bs.map(b => b.getBoundingClientRect().top)) + 8 : 0; };
    const run = () => { const d = v.querySelector('.drill'); if (!d) return; if (over() > 0) d.classList.add('tight'); const o = over(); if (o > 0) { const b = v.closest('.panel-body') || v.querySelector('.panel-body') || document.querySelector('.panel-body'); if (b) b.scrollTop += o; } };
    requestAnimationFrame(run); setTimeout(run, 450);
  }
  // ---------- postflop club spots (data/postflop-club-drills.json) ----------
  function postItemHTML(it) {
    const sp = it.spot, total = S.items.length, lvl = PD.fadeOf();
    const lab = { drills: 'Drill', today: 'Today item', warmup: 'Warm-up item' }[S.kind];
    const nm = STREET[sp.street];
    const sit = sp.toCall > 0 ? `you face a bet of ${sp.toCall} BB` : 'checked to you';
    // B-010: a neutral prompt before he answers; the leak sentence and its lesson only after the reveal; the hint asks, never tells
    return `<div class="rung-screen club-item" data-club-part="item" data-club-item="post" data-club-post data-leak="${sp.leak}" data-mw="${sp.nPlayers >= 3 ? 1 : 0}" data-top-leak="${sp.leak === S.topLeak ? 1 : 0}" data-spot-id="${sp.id}" data-review="${it.review ? 1 : 0}"${it.review === 'missed' ? ' data-unscored="1"' : ''} data-club-index="${S.i}" data-club-total="${total}" ${S.kind === 'today' ? `data-today="drill" data-today-index="${S.i}" data-today-total="${total}"` : ''}>
      <div class="rung-head"><button class="btn ghost rung-back" type="button" data-club-exit="1">Stop</button><p class="small dim">${lab} ${S.i + 1} of ${total}${it.review === 'missed' ? ' · like a spot you missed, not scored' : it.review === 'due' ? ' · review from an earlier day' : it.review ? ' · missed before, back again' : ''}</p></div>
      <div class="drill"><p class="drill-spot">${nm} · ${sp.nPlayers} players · pot ${sp.pot} BB · ${sit}</p>
      <p class="drill-line">${esc(sp.line)}</p>${sp.reads && sp.reads.length ? `
      <p class="drill-line" data-reads>${readsHTML(sp.reads, esc, { compact: true, bettor: bettorOf(sp.line) })}</p>` : ''}
      <p class="drill-ask" data-ask>${esc(neutralPrompt(sp))}</p>
      ${hintHTML(sp.leak, lvl)}
      <div class="drill-board">${sp.board.map(cardH).join('')}</div><div class="drill-cards">${sp.hand.map(cardH).join('')}</div>
      <div class="${actsClass(sp.opts.map(o => o.label))}">${sp.opts.map((o, i) => `<button class="btn" data-i="${i}">${esc(o.label)}</button>`).join('')}</div>
      <div class="drill-out"></div></div></div>`;
  }
  function showPost(it) {
    const sp = it.spot;
    ctx.openPanel(titleOf(S.kind), postItemHTML(it), '', { replace: true });
    const v = view(); v.querySelector('[data-club-exit]').addEventListener('click', () => finish(true));
    fitDrill(v);
    const ht = v.querySelector('[data-coach="hint-toggle"]'), hb = v.querySelector('[data-coach="hint"]');
    if (ht) ht.addEventListener('click', () => { hb.hidden = !hb.hidden; ht.setAttribute('aria-expanded', String(!hb.hidden)); });
    const acts = v.querySelector('.drill-acts');
    acts.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-i]'); if (!b || acts.dataset.done) return;
      acts.dataset.done = '1';
      const i = +b.dataset.i, ch = sp.opts[i], pk = sp.opts.find(o => o.key === sp.pick), reason = reasonOf(sp);
      const g = BRV.gradeOptions(pk, ch), tier = g.tier, loss = g.lossBB, mistake = tier === 'mistake', top = sp.leak === S.topLeak;
      const unscored = it.review === 'missed'; // B-018 (drills lane): an in-session return is practice, kept apart from the score
      (unscored ? (S.returns || (S.returns = [])) : S.results).push({ spot: sp, lesson: null, post: true, id: sp.id, leak: sp.leak, mw: sp.nPlayers >= 3, tier, ok: tier === 'best' || tier === 'good', miss: mistake, lossBB: loss, focus: top,
        head: `${cardsTxt(sp.hand)} · ${STREET[sp.street]}, ${sp.nPlayers} players, ${sp.toCall > 0 ? `facing ${sp.toCall} BB` : 'checked to you'}`, line: sp.line, chose: ch.label, pickLabel: pk.label, why: firstSentence(reason) });
      PD.record(sp.id, sp.leak, !mistake, undefined, { scored: !unscored }); // a close call is not a miss: it does not come back as one (B-004)
      S.sess.answer(sp, !mistake, it.box || 0);
      acts.querySelectorAll('button').forEach((x, k) => { x.disabled = true; if (k === i) x.classList.add('chosen'); if (sp.opts[k].key === pk.key) x.classList.add('coach-pick'); });
      const br = { options: sp.opts, pick: sp.pick, close: sp.close, reason: { text: reason }, reads: sp.reads, continuation: sp.continuation || '' };
      // B-034: Balanced only where there is something to say (multiway: not solved); no empty heads-up block
      const bal = sp.nPlayers >= 3 ? balancedPanelHTML({ way: sp.nPlayers }, () => '') : '';
      const [word, cls] = BRV.tierLabel(tier, loss, BRV.keyAction(ch.key).t === 'r' && BRV.keyAction(pk.key).t === 'r' && ch.key !== pk.key);
      const say = tier === 'best' ? 'That is the play against this table.'
        : tier === 'mistake' ? `Against this table the green option is worth ${loss.toFixed(1)} BB more.`
          : tier === 'close' ? `The ranges overlap, but the green option is worth about ${loss.toFixed(1)} BB more here.`
            : `Within ${BRV.CLOSE_COST_BB} BB of the green option${loss > 0.05 ? ` (${loss.toFixed(1)} BB less)` : ''}: fine here.`;
      v.querySelector('.drill-out').innerHTML = `<p class="rv-verdict" data-tier="${tier}"><span class="grade ${cls}">${esc(word)}</span> ${say}</p>
        <p class="small rv-why" data-why>${esc(firstSentence(reason))}</p>
        ${sp.reads && sp.reads.some(r => r.why) ? `<p class="small dim" data-read-why>${readsWhyHTML(sp.reads, esc)}</p>` : ''}
        <div class="rv-numbers" data-numbers data-collapsed>${tablePanelHTML({ brState: 'ready', br, way: sp.nPlayers })}${bal}</div>
        <button class="btn ghost rv-more" type="button" data-show-numbers aria-expanded="false">Show numbers</button>
        <div class="drill-leak-after small" data-leak-after><p class="drill-leak" data-leak-words>The habit this spot tests: ${esc(LEAK_WORDS[sp.leak] || '')}${top ? ' (your top ClubWPT leak)' : ''}</p>
        <p class="dim">${esc((PD.HINTS[sp.leak] || {}).idea || '')}</p></div>`;
      wireNumbers(v);
      nextBar(v);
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
  function runPostSession(kind, foc, opts = {}) {
    const top = CP.drillTop ? CP.drillTop() : CP.topLeak(), topLeak = top && POST.spots.some(x => x.leak === top.id) ? top.id : null; // HEAL W1-LEDGER: first ranked leak that has drills
    const c = planCounts(kind);
    const st = PD.load(), seen = new Set(Object.keys(st.items).map(Number));
    const plan = PD.planSession(POST.spots, { topLeak, n: c.n, seen, due: PD.dueIds(undefined, POST.spots.filter(x => !(typeof PD.isFlat === 'function' && PD.isFlat(x)))), lessons: kind !== 'warmup' });
    const sess = PD.makeSession(plan, topLeak);
    S = { kind, items: sess.slots, sess, i: 0, results: [], t0: Date.now(), post: true, topLeak, focusLesson: foc.id,
      focusLabel: topLeak ? PD.leakName(topLeak) : 'no ClubWPT postflop leak recorded yet, so mixed spots' };
    if (kind === 'today' && !opts.direct) return todayCard();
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
      const n = { drills: 12, today: 12, warmup: 8 }[kind];
      items = CL.planItems(foc.id, n, DATA);
      if (kind === 'warmup') items.splice(Math.floor(items.length / 2), 0, refresherItem());
    }
    S = { kind, items, i: 0, results: [], t0: Date.now(), lesson: opts.lesson, focusLabel: foc.fromLeak ? CL.LESSONS[foc.id].name : `${CL.LESSONS[foc.id].name} (best-paying lesson; no ClubWPT leak recorded yet)` };
    showItem();
  }
  // the home Start hero: the warm-up straight away (no card), then the table from its end screen (B-027)
  const startToday = () => runSession('today', { direct: true });
  return { openLadder, openDrills: () => runSession('drills'), openToday: () => runSession('today'), openWarmup: () => runSession('warmup'), startToday, estSec: (n) => n * SEC_PER_ITEM };
}

// ---------- pure helpers (node-importable) ----------
const r1 = (x) => Math.round(x * 10) / 10;
const STREET = { flop: 'Flop', turn: 'Turn', river: 'River' };
export const LEAK_SHORT = {
  'club-post-fold-river': 'Big river bets from passive players', 'club-post-no-bluff-station': 'Bluffing a calling station',
  'club-post-thin-value': 'Small value bets', 'club-post-mw-cbet': 'Flop bets with several players',
  'club-post-call-maniac': 'Folding to a maniac', 'club-post-pot-control': 'One pair in a big multiway pot',
};
// a stored "Close: X and Y ... either is fine." opener predates the per-option grade (B-003/B-004) and can contradict the verdict;
// the reveal's own verdict and the numbers' close note say it now, so it is dropped at render time
export const reasonOf = (sp) => String(sp.reason || '').replace(/^Close:.*?(either|any of them) is fine\.\s*/, '');
export const firstSentence = (t) => { const m = /^(.+?[.!?])(\s|$)/.exec(String(t || '')); return m ? m[1] : String(t || ''); };
// B-010: the question under the spot line names the bet size, never the habit or the play
// B-133 / B-214 (W2-CURRICULUM): a faced bet is sized against the pot BEFORE the bet and before any later callers. The action line
// states that size ("bets 60% of the pot"), so it is read from there; pot - toCall is used only when nobody called after the bet;
// otherwise the prompt gives the bet in BB only.
export function neutralPrompt(sp) {
  if (!(sp.toCall > 0)) return 'Your play?';
  const line = String(sp.line || ''), m = [...line.matchAll(/bets (?:about )?(\d+)% of the pot/g)].pop();
  let f = m ? +m[1] / 100 : null;
  if (f == null) { // "Turn: X bet 6 BB, Y called, 1 folded." -> the pot before = pot - bet x (1 + callers after it); a raise: BB only
    const last = line.split(/(?:Preflop|Flop|Turn|River):/).pop(), b = last.match(/\bbets? (\d+(?:\.\d+)?) BB/);
    if (b && !/raised|raises/.test(last)) { const after = last.slice(b.index), n = (after.match(/\bcall(?:s|ed)\b/g) || []).length, before = sp.pot - +b[1] * (1 + n); f = before > 0 ? +b[1] / before : null; }
    else if (!last.trim()) { const before = sp.pot - sp.toCall; f = before > 0 ? sp.toCall / before : null; }
  }
  if (f == null) return `A ${+(+sp.toCall).toFixed(1)} BB bet to you. Your play?`;
  const size = f >= 0.6 ? 'A big bet' : f >= 0.4 ? 'A medium bet' : 'A small bet';
  return `${size}: ${Math.round(f * 100)}% of the pot before the bet. Your play?`;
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
export function planCounts(kind, pace = paceSec()) {
  const n = kind === 'today' ? Math.max(8, Math.min(30, Math.round(TODAY_SEC / pace))) : kind === 'warmup' ? 8 : 12;
  const pre = kind !== 'warmup' && n >= 12 ? 1 : 0;
  return { n, post: n - pre, pre, sec: pace, min: Math.max(1, Math.round(n * pace / 60)) };
}
export function servedText(post, pre, ref = 0) {
  const parts = [];
  if (pre) parts.push(`${pre} preflop spot${pre > 1 ? 's' : ''}`);
  if (ref) parts.push(`${ref} read-the-table question${ref > 1 ? 's' : ''}`);
  const p = `${post} postflop spot${post === 1 ? '' : 's'}`;
  if (!post && parts.length) return parts.join(' and ');
  return parts.length ? `${parts.join(', ')} and ${p}` : p;
}
// "N come back tomorrow": spots in the ClubWPT spaced-review store due by tomorrow (missed ones return the next day)
export function comeBackTomorrow(day = dayOf()) { return Object.values(PD.load().items).filter(e => e.due <= day + 1).length; }
// B-009: today's ClubWPT warm-up for the home Start card: done (with its summary) or what it will serve
export function todayState(day = dayOf()) {
  const last = CL.load().sessions.filter(x => (x.kind === 'today' || x.kind === 'warmup') && x.items && x.items.day === day && x.items.complete).slice(-1)[0];
  return { done: last ? last.items : null, plan: planCounts('today'), dueNow: PD.dueIds(day).length, back: comeBackTomorrow(day) };
}
// the line under the home Start hero
export function homeStatusHTML(st = todayState()) {
  if (st.done) {
    const d = st.done;
    return `<span class="mode-sub ch-today" data-today-status="done" data-today-right="${d.ok}" data-today-n="${d.n}">Warm-up done today: ${d.ok} of ${d.n} right${d.close ? `, ${d.close} close` : ''}${d.post ? `, ${(d.bb || 0).toFixed(1)} BB lost` : ''}. ${st.back ? `${st.back} come${st.back > 1 ? '' : 's'} back tomorrow.` : 'Nothing comes back tomorrow.'} Start runs another, then the table.</span>`;
  }
  const p = st.plan;
  return `<span class="mode-sub ch-today" data-today-status="todo" data-warmup-items="${p.n}" data-warmup-minutes="${p.min}">Warm-up: ${servedText(p.post, p.pre)}, about ${p.min} min${st.dueNow ? ` (${st.dueNow} due back today)` : ''}, then the ClubWPT table.</span>`;
}
// B-010 / B-028: preflop text items show their cards: "with K♠K♦" / "hold A♥Q♦" is his hand, "Flop 9♠5♦2♣" the board
const cardsTxt = (cs) => (cs || []).map(c => (c[0] === 'T' ? '10' : c[0]) + SG[c[1]]).join('');
const SUITS = { '♠': 's', '♥': 'h', '♦': 'd', '♣': 'c' };
const cardsIn = (t) => [...String(t || '').matchAll(/([2-9TJQKA])([♠♥♦♣])/g)].map(m => m[1] + SUITS[m[2]]);
export function textCards(spot) {
  const h = /(?:with|hold)\s+((?:[2-9TJQKA][♠♥♦♣]){2})/.exec(spot), b = /(?:Flop|board)\s+((?:[2-9TJQKA][♠♥♦♣]){3,5})/i.exec(spot);
  return { hand: h ? cardsIn(h[1]) : [], board: b ? cardsIn(b[1]) : [] };
}
function textCardsHTML(spot) {
  const c = textCards(spot);
  if (!c.hand.length) return '';
  return `<div class="text-cards" data-text-cards>${c.board.length ? `<div class="drill-board">${c.board.map(cardH).join('')}</div>` : ''}<div class="drill-cards">${c.hand.map(cardH).join('')}</div></div>`;
}
