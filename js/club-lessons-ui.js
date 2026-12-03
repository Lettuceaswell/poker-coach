// ClubWPT lessons UI: Ladder rungs, Drills, Today and the warm-up when the table preset is ClubWPT (js/club-lessons.js
// holds the logic). Before or after a session only: nothing here is reachable from a hand in progress.
// Answers are "vs this table" (green: the coach's pick) with Balanced beside it in white where one exists.
// Learning design as the 6-max ladder: one idea, a worked example, then retrieval practice with immediate feedback
// (Roediger & Karpicke 2006); items interleave the focus leak's lesson with the others (Rohrer & Taylor 2007).
import * as CL from './club-lessons.js';

const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let DATA = null, loading = null;
function loadData() {
  if (loading) return loading;
  loading = (async () => { try { DATA = await (await fetch(new URL('../data/club-lessons.json', import.meta.url))).json(); } catch { DATA = null; } })();
  return loading;
}
const bbText = (r) => r.bb == null ? 'not priced yet' : `${r.bb >= 0 ? '+' : ''}${(r.bb / 100).toFixed(2)} BB per spot`;
const SEC_PER_ITEM = 24;

export function installClubLessons(ctx) {
  const { H } = ctx;
  const topKey = () => { const l = H.topLeaks(1, 'clubwpt')[0]; return l ? l.key : ''; };
  const view = () => ctx.panelView();

  // ---------- ladder ----------
  function listHTML() {
    const rows = CL.rank(DATA).map((r, i) => `<button class="rung" data-rung-id="${CL.rungId(r.id)}" data-bb="${r.bb ?? ''}" data-rung-rank="${i + 1}">
      <span class="rung-n">${i + 1}</span><span class="rung-body"><span class="rung-name">${esc(r.name)}</span>
      <span class="rung-sub small dim">Worth about ${esc(bbText(r))}${r.bb == null ? '' : ` (spots in the simulation: ${r.n}, 95% range ±${(r.ci / 100).toFixed(2)})${Math.abs(r.bb) <= r.ci ? ', not clearly different from zero yet' : ''}`} · vs this table</span></span></button>`).join('');
    return `<div class="ladder" data-club-ladder="1"><p class="ladder-place">ClubWPT lessons, best-paying first</p>
      <p class="small dim">Each lesson is one idea, a worked example and drills. The BB value comes from a seeded simulation against the modelled pool (tools/club-lessons.js): what following the lesson earns over the common mistake, in the spots where it comes up. The pool is a model, not your table.</p>
      <div class="rung-list">${rows}</div></div>`;
  }
  async function openLadder() { await loadData(); showList(); }
  function showList() {
    ctx.openPanel('Ladder', listHTML());
    view().addEventListener('click', (e) => { const b = e.target.closest('[data-rung-id]'); if (b) showIdea(b.dataset.rungId.slice(5)); });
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
    const it = S.items[S.i];
    if (it.lesson === 'refresher') return showRefresher();
    const d = CL.LESSONS[it.lesson].drills[it.drill];
    ctx.openPanel(S.kind === 'rung' ? 'Ladder' : S.kind === 'drills' ? 'Drills' : S.kind === 'warmup' ? 'Warm-up' : 'Today', itemHTML(it), '', { replace: true });
    const v = view(); v.querySelector('[data-club-exit]').addEventListener('click', finish);
    const acts = v.querySelector('.drill-acts');
    acts.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-i]'); if (!b || acts.dataset.done) return;
      acts.dataset.done = '1';
      const i = +b.dataset.i, ok = i === d.table;
      S.results.push({ lesson: it.lesson, ok, focus: it.focus });
      CL.noteDrill(it.lesson, ok);
      acts.querySelectorAll('button').forEach((x, k) => { x.disabled = true; if (k === i) x.classList.add('chosen'); if (k === d.table) x.classList.add('coach-pick'); });
      const bal = d.balanced == null
        ? `<p class="small dim" data-answer="balanced-none">Balanced: no single answer, it mixes. ${esc(d.balancedNote)}</p>`
        : `<div class="small" data-answer="balanced"><span>Balanced</span>: <span data-pick="${d.balanced}">${esc(d.opts[d.balanced])}</span> <span class="dim">(${esc(d.balancedNote)}; approximate, not a computed 8-seat solve)</span></div>`;
      v.querySelector('.drill-out').innerHTML = `<p><span class="grade ${ok ? 'g' : 'r'}">${ok ? 'Right' : 'Not this table'}</span> ${ok ? 'That is the play against this table.' : 'Against this table the better play is the green one.'}</p>
        <div data-answer="table"><div class="mixrow pick"><span>vs this table</span><b class="picked">${esc(d.opts[d.table])}</b></div></div>
        <p class="small">${esc(d.why)}</p>${bal}`;
      const bar = document.createElement('div'); bar.className = 'drill-next-bar';
      bar.innerHTML = `<button class="btn primary wide" type="button" data-club-next="1">${S.i + 1 >= S.items.length ? 'Finish' : 'Next'}</button>`;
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
    const by = {}; for (const r of S.results) if (r.lesson !== 'refresher') by[r.lesson] = (by[r.lesson] || 0) + 1;
    ctx.openPanel(S.kind === 'warmup' ? 'Warm-up' : S.kind === 'drills' ? 'Drills' : S.kind === 'today' ? 'Today' : 'Ladder', `<div class="rung-screen" data-club-part="done" data-club-done="${done}" data-club-focus-items="${focusN}" data-club-correct="${ok}">
      <h3 class="rung-title">${S.kind === 'warmup' ? 'Warm-up done' : 'Session done'}</h3>
      <p>${ok} of ${done} right against this table${done ? ` in ${Math.max(1, Math.round(secs / 60))} min` : ''}.</p>
      <p class="small dim">${focusN} of ${done} items came from your top ClubWPT leak${S.focusLabel ? ': ' + esc(S.focusLabel) : ''}.</p>
      <p class="small dim">${Object.entries(by).map(([k, v]) => `${esc(CL.LESSONS[k].name)}: ${v}`).join(' · ')}</p></div>`, '', { replace: true });
  }

  // kind: rung | drills | today | warmup
  async function runSession(kind, opts = {}) {
    await loadData();
    const key = topKey(), foc = CL.focusLesson(key, DATA);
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
