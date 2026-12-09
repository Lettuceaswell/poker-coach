// ClubWPT postflop Ladder screens (run 8): rung list rows (BB order, gated), one rung = idea + worked example (BR numbers),
// fading drills, checkpoint. Logic in js/club-post-ladder.js. Answers: "vs this table" (green pick row) with Balanced beside it in white.
// Before or after a session only. Rewards stay plain: grade chip + a pass/fail line.
import { keepSpot } from './trust-gate.js';
import * as P from './club-post-ladder.js';
import { hintBoxHTML, wireHint } from './drill-coach.js';
import { tierLabel } from './br-view.js';
import { readsHTML } from './drill-reads.js';

const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let LES = null, ITM = null, DRL = null, loading = null;
function loadData() {
  if (loading) return loading;
  const get = async (f) => { try { return await (await fetch(new URL('../data/' + f, import.meta.url))).json(); } catch { return null; } };
  loading = (async () => { LES = await get('club-post-lessons.json'); ITM = await get('club-post-items.json'); DRL = await get('postflop-club-drills.json'); if (DRL && Array.isArray(DRL.spots)) DRL.spots = DRL.spots.filter(keepSpot); if (ITM && Array.isArray(ITM.spots)) ITM.spots = ITM.spots.filter(P.ladderKeep); })(); // trust gate (equity-counted items keep: their pick is not the table model's)
  return loading;
}
const fmtBB = (x) => `${x >= 0 ? '+' : ''}${x.toFixed(1)} BB`;
const bbText = (r) => r.bb == null ? 'not priced yet' : `${r.bb >= 0 ? '+' : ''}${(r.bb / 100).toFixed(2)} BB per spot`;
const famName = (k) => ({ fold: 'Fold', check: 'Check', call: 'Call', bet: 'Bet', raise: 'Raise' }[String(k).split(':')[0]] || k);

export function installPostLadder(ctx) {
  const view = () => ctx.panelView();
  // ---------- list ----------
  function rowsHTML() {
    return P.state(LES).map((r) => {
      const d = r.state === 'done' ? `Passed · best ${r.best} of ${P.CP_N}` : r.state === 'current' ? 'Open: checkpoint ' + P.CP_PASS + ' of ' + P.CP_N + ' to climb' : 'Locked until the rung above is passed';
      const price = r.bb == null ? 'not priced yet' : `Worth about ${bbText(r)} vs this table (${r.n} spots in ${Math.round(r.hands / 1000)}k simulated hands, 95% range ±${(r.ci / 100).toFixed(2)})${Math.abs(r.bb) <= r.ci ? ', not clearly different from zero yet' : r.bb < 0 ? ', and it LOST money in the simulation: unproven, not advice' : ''}`;
      return `<button class="rung" type="button" data-rung-id="${r.id}" data-bb="${r.bb ?? ''}" data-locked="${r.locked ? 1 : 0}" data-rung-state="${r.state}" data-rung-rank="${r.index}" ${r.locked ? 'disabled' : ''}>
        <span class="rung-n">${r.index}</span><span class="rung-body"><span class="rung-name">${esc(r.name)}</span>
        <span class="rung-sub small dim">${esc(price)}</span>${P.unproven(r) ? `<span class="rung-sub small" data-rung-unproven="1">${esc(P.UNPROVEN_WORDS)}</span>` : ''}
        <span class="rung-sub small dim" data-rung-checkpoint="1" data-passed="${r.state === 'done' ? 1 : 0}">${esc(d)}</span></span></button>`;
    }).join('') + P.offPathRows(LES).map((r) => `<div class="rung rung-off" data-rung-off="${r.id}" data-bb="${r.bb ?? ''}">
        <span class="rung-n">&ndash;</span><span class="rung-body"><span class="rung-name">${esc(r.name)}</span>
        <span class="rung-sub small dim">Off the path for now. ${esc(r.off)}</span></span></div>`).join(''); // HEAL W1-LADDER (B-116 / B-243 a)
  }
  const open = (title, html) => ctx.openPanel(title, html);
  // ---------- rung: idea + example ----------
  function showRung(id, back) {
    const R = P.RUNGS[id], row = P.state(LES).find(r => r.id === id), ex = P.exampleOf(ITM, id, DRL);
    const done = row.state === 'done', ready = row.drills.n >= P.DRILL_MIN;
    open('Ladder', `<div class="rung-screen" data-club-part="idea" data-rung-screen="${id}" data-locked="${row.locked ? 1 : 0}">
      <div class="rung-head"><button class="btn ghost rung-back" type="button" data-club-list="1">All lessons</button></div>
      <h3 class="rung-title">${esc(R.name)}</h3><p class="rung-idea" data-rung-idea="1">${esc(R.idea)}</p>
      <p class="small dim">Worth about ${esc(bbText(row))} vs this table (our model of the pool; the simulation averages every spot where the rule applies, the example below is one hand).</p>
      ${P.unproven(row) ? `<p class="small" data-rung-unproven="1">${esc(P.UNPROVEN_WORDS)}</p>` : ''}
      ${row.bb != null && row.bb + row.ci < 0 ? '<p class="small" data-rung-warn="1">Warning: in the simulation, following this rule earned less than the common mistake against the pool model. Treat it as unproven until a better version is priced.</p>' : ''}
      <h4>Worked example</h4>${ex ? exampleHTML(ex) : '<p class="small dim">Example not built yet.</p>'}
      <div class="rung-bar"><button class="btn primary wide" type="button" data-club-start="1">Start the drills</button>
        <button class="btn wide" type="button" data-club-cp="1" ${ready || done ? '' : 'disabled'}>${done ? 'Retake the checkpoint' : ready ? 'Take the checkpoint' : 'Checkpoint locked'}</button>
        <p class="small dim" data-rung-checkpoint="1" data-passed="${done ? 1 : 0}">${done ? 'Checkpoint passed.' : `Checkpoint: ${P.CP_N} items without hints, pass at ${P.CP_PASS}. It opens the next rung${ready ? '' : `, after ${P.DRILL_MIN} drills`}.`}</p></div></div>`);
    const v = view();
    v.querySelector('[data-club-list]').addEventListener('click', showList);
    v.querySelector('[data-club-start]').addEventListener('click', () => startDrills(id));
    v.querySelector('[data-club-cp]').addEventListener('click', () => startCheckpoint(id));
  }
  function spotLine(it) {
    return `<p class="drill-line">${esc(it.line)}</p>${it.reads && it.reads.length ? `<p class="drill-line" data-reads>${readsHTML(it.reads, esc, { compact: true })}</p>` : ''}<p class="drill-spot">${esc(it.street[0].toUpperCase() + it.street.slice(1))} · Board ${esc(it.board)} · Your hand ${esc(it.hand)} · Pot ${it.pot} BB${it.toCall ? ` · ${it.toCall} BB to call` : ''} · ${it.nPlayers} players</p>`;
  }
  function answerHTML(it, chosenKey) {
    const bal = it.nPlayers > 2 ? `Balanced: not solved for ${it.nPlayers} players` : `Balanced: ${P.RUNGS[it.rung].bal} (approximate, not computed for this line)`;
    const rows = it.opts.map(o => `<div class="mixrow${o.key === it.pick ? ' pick' : ''}" data-opt="${esc(o.key)}" data-bb="${o.bb}"><span>${esc(o.label)}</span><i></i><em>${fmtBB(o.bb)}</em></div>`).join('');
    const head = it.src === 'equity' ? 'vs this table (counted against the hands this player bets here, not the table model; BB per option)' : 'vs this table (our model of the pool; BB per option, best-paying size shown)';
    return `<div data-answer="table" data-br-state="ready"${it.src === 'equity' ? ' data-src="equity"' : ''}><p class="small">${head}</p><div class="mixrows">${rows}</div>
      ${it.src === 'equity' && it.reason ? `<p class="small dim" data-equity-why="1">${esc(it.reason)}</p>` : ''}
      ${it.close ? '<p class="small dim" data-close="1">Close: the top options are within half a BB.</p>' : ''}</div>
      <div data-answer="balanced" class="small">${esc(bal)}</div>`;
  }
  function exampleHTML(it) {
    return `<div data-rung-example="1" data-example-item="${esc(it.id)}">${spotLine(it)}${answerHTML(it)}<p class="small">${esc(exWhy(it))}</p></div>`;
  }
  function exWhy(it) { const p = it.opts.find(o => o.key === it.pick), alt = it.opts.filter(o => o.key !== it.pick).sort((a, b) => b.bb - a.bb)[0];
    const who = it.src === 'equity' ? 'Counted against the hands he bets here, it pays' : 'Against this table the model pays'; // equity items are not the table model
    return `${who} ${fmtBB(p.bb)} for ${famName(p.key).toLowerCase()}${alt ? ` and ${fmtBB(alt.bb)} for ${famName(alt.key).toLowerCase()}` : ''}.`; }

  // ---------- items ----------
  // S: {mode: drill|cp, id, items, i, res[], t0}
  let S = null;
  function showItem() {
    if (S.i >= S.items.length) return S.mode === 'cp' ? finishCheckpoint() : finishDrills();
    const it = S.items[S.i], cp = S.mode === 'cp', R = P.RUNGS[S.id], lvl = P.fadeOf();
    const parts = { definition: R.idea, inputs: `Pot ${it.pot} BB, ${it.toCall} BB to call, ${it.nPlayers} players.`, steps: R.steps, example: 'See the worked example on the rung screen.', brief: R.brief, hint: R.hint };
    open('Ladder', `<div class="rung-screen club-item" data-club-part="item" data-club-post="1" data-leak="${S.id}" data-mw="${it.nPlayers > 2 ? 1 : 0}" data-club-index="${S.i}" data-club-total="${S.items.length}" data-club-mode="${S.mode}">
      <div class="rung-head"><button class="btn ghost rung-back" type="button" data-club-exit="1">Stop</button>
        <p class="small dim rung-count">${cp ? `Checkpoint item ${S.i + 1} of ${S.items.length}. No hints; pass at ${P.CP_PASS} right.` : `Drill ${S.i + 1} of ${S.items.length} · ${esc(R.name)}`}</p></div>
      <div class="drill">${spotLine(it)}
        ${cp ? '' : `<div data-hint="1" data-fade="${lvl}">${hintBoxHTML(parts, lvl, null)}</div>`}
        <div class="drill-acts">${it.opts.map((o, i) => `<button class="btn" data-i="${i}">${esc(o.label)}</button>`).join('')}</div><div class="drill-out"></div></div></div>`);
    const v = view(); v.querySelector('[data-club-exit]').addEventListener('click', () => showRung(S.id));
    wireHint(v);
    const acts = v.querySelector('.drill-acts');
    acts.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-i]'); if (!b || acts.dataset.done) return; acts.dataset.done = '1';
      const o = it.opts[+b.dataset.i], j = P.judge(it, o.key);
      S.res.push(j.ok); if (!j.ok) S.loss += j.lossBB; if (!cp) P.noteDrill(S.id, j.ok); // B-045: only misses count toward what was given up
      acts.querySelectorAll('button').forEach((x, k) => { x.disabled = true; if (k === +b.dataset.i) x.classList.add('chosen'); if (it.opts[k].key === it.pick) x.classList.add('coach-pick'); });
      // B-045: the shared grade tiers (br-view tierLabel): Best / Good green, amber "Close, costs ~N BB" (not right, not a mistake), red Mistake
      const [word, gc] = tierLabel(j.tier || 'mistake', j.lossBB);
      const line = j.tier === 'best' ? 'That is the play against this table.' : j.ok ? `Fine here: about ${j.lossBB.toFixed(1)} BB from the green play.` : j.tier === 'close' ? `Close, but the green play pays about ${j.lossBB.toFixed(1)} BB more against this table.` : `That costs about ${j.lossBB.toFixed(1)} BB here.`;
      v.querySelector('.drill-out').innerHTML = `<p><span class="grade ${gc}" data-tier="${j.tier || ''}">${esc(word)}</span> ${line}</p>${answerHTML(it, o.key)}<p class="small">${esc(exWhy(it))}</p>`;
      const bar = document.createElement('div'); bar.className = 'drill-next-bar';
      bar.innerHTML = `<button class="btn primary wide" type="button" data-club-next="1">${S.i + 1 >= S.items.length ? (cp ? 'See the result' : 'Finish') : 'Next'}</button>`;
      v.appendChild(bar);
      bar.querySelector('button').addEventListener('click', (ev) => { ev.stopPropagation(); S.i++; showItem(); });
    });
  }
  function startDrills(id) {
    // B-030: drill items never include a checkpoint item; rule items mixed with contrast answers (P.drillItems)
    const tries = P.loadPost().post.drills[id]?.n || 0;
    S = { mode: 'drill', id, items: P.drillItems(ITM, id, DRL, tries), i: 0, res: [], loss: 0, t0: Date.now() };
    if (!S.items.length) return showRung(id);
    showItem();
  }
  function finishDrills() {
    const k = S.res.filter(Boolean).length;
    open('Ladder', `<div class="rung-screen" data-club-part="done" data-club-done="${S.res.length}"><h3 class="rung-title">Drills done</h3>
      <p>${k} of ${S.res.length} right against this table.</p><p class="small dim" data-gave-up="${S.loss.toFixed(1)}">${k === S.res.length ? 'No misses.' : `Your misses gave up about ${S.loss.toFixed(1)} BB vs the best play.`}</p>
      <div class="rung-bar"><button class="btn primary wide" type="button" data-club-back="1">Back to the rung</button></div></div>`);
    view().querySelector('[data-club-back]').addEventListener('click', () => showRung(S.id));
  }
  function startCheckpoint(id) {
    const tries = P.loadPost().post.tries[id] || 0;
    S = { mode: 'cp', id, items: P.checkpointItems(ITM, id, tries, DRL), i: 0, res: [], loss: 0, t0: Date.now() };
    if (S.items.length < P.CP_N) { showRung(id); const n = view().querySelector('.rung-bar [data-rung-checkpoint]'); if (n) n.textContent = 'This checkpoint is not ready: too few priced spots. It comes back after more spots are priced.'; return; } // was a silent no-op (W1-LADDER)
    showItem();
  }
  function finishCheckpoint() {
    const j = P.recordCheckpoint(S.id, S.res), nxt = j.pass ? P.state(LES).find(r => r.state === 'current') : null;
    open('Ladder', `<div class="rung-screen" data-club-part="checkpoint-result"><h3 class="rung-title">${esc(P.RUNGS[S.id].name)}</h3>
      <div class="cp-result" data-rung-checkpoint="1" data-passed="${j.pass ? 1 : 0}" data-checkpoint="${j.pass ? 'pass' : 'fail'}"><p class="cp-line"><b>${j.pass ? 'Checkpoint passed.' : 'Not yet.'}</b> ${esc(j.reason)}</p>
      <p class="small dim">${j.pass ? (nxt ? 'The next rung is open.' : 'Every rung passed.') : 'Drill this rung again, then retry.'}</p></div>
      <div class="rung-bar">${j.pass && nxt ? `<button class="btn primary wide" type="button" data-club-open="${nxt.id}">Open the next rung</button>` : `<button class="btn primary wide" type="button" data-club-open="${S.id}">${j.pass ? 'Back to the rung' : 'Back to the drills'}</button>`}
        <button class="btn wide" type="button" data-club-list="1">All lessons</button></div></div>`);
    const v = view();
    v.querySelector('[data-club-open]').addEventListener('click', (e) => showRung(e.currentTarget.dataset.clubOpen));
    v.querySelector('[data-club-list]').addEventListener('click', showList);
  }
  let showList = () => {};
  return { load: loadData, rowsHTML, showRung, setList: (f) => { showList = f; }, ids: P.POST_IDS };
}
