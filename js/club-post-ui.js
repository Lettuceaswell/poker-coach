// ClubWPT Ladder screens (run 8, rebuilt HEAL W2-CURRICULUM): rung rows in dependency order (the floor, loose-game rungs, upper
// rungs), one rung = idea + its rule (rules.js, works / stops / next layer) + a worked contrast pair, fading drills, checkpoint;
// a short test-out for rungs he already knows (B-241); the stop-loss rung is a commitment and a check-in, never graded.
// Logic in js/club-post-ladder.js. Every answer says its kind: Balanced, vs this table, or a fact that is the same at every table.
// Before or after a session only. Rewards stay plain: grade chip, the cue that flips the answer, a pass/fail line, misses with BB.
import { answer as sessAnswer } from './session-log.js';
import { keepSpot } from './trust-gate.js';
import * as P from './club-post-ladder.js';
import { helpBeforeHTML, landReveal, sessionTilesHTML } from './drill-coach.js';
import { helpRecOf } from './club-post-drills.js';
import { reasonFor, headHTML, timelineHTML } from './reason.js';
import { tierLabel } from './br-view.js';
import { readsHTML, readsChipsHTML, bettorOf } from './drill-reads.js';
import { loadRules, ruleBoxHTML } from './rules.js';
import { getStage } from './stage.js';
import { checkModel, staleNoteHTML } from './model.js'; // D16

const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let LES = null, ITM = null, DRL = null, loading = null, CHANCES = null;
function loadData() {
  // W2-CLIMB js/stage.js (HEAL W2-WIRE: static import, read on every open so a stage change shows): the floor stops blocking from stage 3
  try { P.setStage(getStage().stage); } catch { P.setStage(null); }
  if (loading) return loading;
  const get = async (f) => { try { return await (await fetch(new URL('../data/' + f, import.meta.url))).json(); } catch { return null; } };
  loading = (async () => {
    const [les, post, floor, drl] = await Promise.all([get('club-post-lessons.json'), get('club-post-items.json'), get('floor-items.json'), get('postflop-club-drills.json'), loadRules()]);
    // D16: table-model answers priced on another table model are left out of every graded set (drills, checkpoint, test-out);
    // counted items (src "equity") and the floor are the same at every table and stay. The list says so (staleNoteHTML).
    const postOk = !post || checkModel(post, 'Ladder items'), drlOk = !drl || checkModel(drl, 'drills');
    LES = les; DRL = drlOk ? drl : null; ITM = P.mergeItems(postOk ? post : { ...post, spots: (post.spots || []).filter(s => s.src === 'equity') }, floor);
    if (DRL && Array.isArray(DRL.spots)) DRL.spots = DRL.spots.filter(keepSpot);
    ITM.spots = ITM.spots.filter(P.ladderKeep); // trust gate (counted and choice items keep: their answer is not the table model's)
    try { const CP = await import('./club-post.js'); CHANCES = CP.chances; } catch { CHANCES = null; }
  })();
  return loading;
}
const fmtBB = (x) => `${x >= 0 ? '+' : ''}${x.toFixed(1)} BB`;
const famName = (k) => ({ fold: 'Fold', check: 'Check', call: 'Call', bet: 'Bet', raise: 'Raise', small: 'Bet small', big: 'Bet big' }[String(k).split(':')[0]] || k);
const TIER_WORDS = { floor: 'The basics: every rung above needs them. Not priced on their own.', exploit: 'Loose games: where the money is', upper: 'Upper rungs' };
// what kind of answer a rung's items carry (CLAUDE.md: every answer says Balanced or vs this table)
const KIND_WORDS = { 'club-floor-hand-class': 'A fact: the same at every table', 'club-floor-position': 'A fact: the same at every table', 'club-floor-outs': 'Arithmetic: the same at every table',
  'club-floor-hands-to-play': 'Balanced (the 8-handed solve)', 'club-floor-whos-who': 'vs this table (reading the players)', 'club-upper-multiway': 'Arithmetic: the same Balanced or vs this table' };
const cardName = (id) => ({ potodds: 'Pot odds', equity: 'Equity: your chance to win', outs: 'Outs', position: 'Position', playertypes: 'Player types', handaction: 'Hand strength depends on the action', texture: 'Board texture', multiway: 'Multiway numbers', realize: 'Realizing equity', implied: 'Implied odds', spr: 'Stack-to-pot ratio', shape: 'Range shape', rangeadv: 'Range advantage', combos: 'Combos', blockers: 'Blockers', mixed: 'Mixed strategies', mdf: 'Minimum defense', ev: 'Expected value' }[id] || null);

// the spot before he answers: never the answer, never the cue (B-108). Pot is everything in the middle, his bet included (B-214).
export function spotLine(it) {
  if (it.kind === 'choice') {
    const cards = it.board || it.hand ? `<p class="drill-spot">${it.board ? `Board ${esc(it.board)}` : ''}${it.board && it.hand ? ' · ' : ''}${it.hand ? `Your hand ${esc(it.hand)}` : ''}</p>` : '';
    return `${cards}<p class="drill-line" data-q="1">${esc(it.q)}</p>`;
  }
  const potNote = it.toCall ? '<p class="small dim" data-pot-def="1">Pot = everything in the middle now, his bet included. A bet\'s size (like 60% of the pot) is measured against the pot before it.</p>' : '';
  return `${timelineHTML(it.line)}${it.reads && it.reads.length ? readsChipsHTML(it.reads, esc, { bettor: bettorOf(it.line) }) : ''}<p class="drill-spot">${esc(it.street[0].toUpperCase() + it.street.slice(1))} · Board ${esc(it.board)} · Your hand ${esc(it.hand)} · Pot ${it.pot} BB${it.toCall ? ` (his bet included) · ${it.toCall} BB to call` : ''} · ${it.nPlayers} players</p>${potNote}`;
}
// B-108: the item screen before he answers: the spot, the hint (drills only) and the buttons. Never the answer, the cue or the why.
export function preAnswerHTML(it, mode, R, lvl) {
  const graded = mode !== 'drill';
  // the worked method: the rung's idea and names, then its steps (the spot's own numbers are in the line above)
  const full = `<p class="cb-def" data-coach="definition">${esc(R.intro)}</p>${R.key ? `<dl class="rung-key">${R.key.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>` : ''}<div class="cb-m" data-coach="method">${R.steps.map((x, i) => `<p>${i + 1}. ${esc(x)}</p>`).join('')}</div>`;
  return `<div class="drill">${spotLine(it)}
        ${graded ? '' : helpBeforeHTML(lvl, { full, line: esc(R.brief) })}
        <div class="drill-acts">${it.opts.map((o, i) => `<button class="btn" data-i="${i}">${esc(o.label)}</button>`).join('')}</div><div class="drill-out"></div></div>`;
}

export function installPostLadder(ctx) {
  const view = () => ctx.panelView();
  const rowOf = (id) => P.state(LES).find(r => r.id === id) || P.offPathRows(LES).find(r => r.id === id);
  // ---------- list ----------
  function rowsHTML() {
    let tier = '';
    return P.state(LES).map((r) => {
      const head = r.tier !== tier ? `<p class="rung-tier small" data-rung-tier="${r.tier}">${esc(TIER_WORDS[r.tier])}</p>` : ''; tier = r.tier;
      const d = r.state === 'done' ? (r.kind === 'pledge' ? 'Stop set' : r.testedOut ? 'Tested out' : `Passed · best ${r.best} of ${P.CP_N}`) : r.state === 'optional' ? 'Optional at your stage' : r.state === 'current' ? (r.kind === 'pledge' ? 'Open: set your stop' : `Open: checkpoint ${P.CP_PASS} of ${P.CP_N} to climb`) : (P.canTestOut(r, CHANCES) ? 'Locked · you can test out' : 'Locked until the rung above is passed');
      return `${head}<button class="rung" type="button" data-rung-id="${r.id}" data-bb="${r.bb ?? ''}" data-locked="${r.locked ? 1 : 0}" data-rung-state="${r.state}" data-rung-rank="${r.index}" data-rung-tier="${r.tier}">
        <span class="rung-n">${r.index}</span><span class="rung-body"><span class="rung-name">${esc(r.name)}</span>
        <span class="rung-sub small" data-rung-short="1">${esc(P.RUNGS[r.id].short)}</span>${P.valueWords(r) ? `
        <span class="rung-sub small dim" data-rung-value="1">${esc(P.valueWords(r))}</span>` : ''}
        <span class="rung-sub small dim" data-rung-checkpoint="1" data-passed="${r.state === 'done' ? 1 : 0}">${esc(d)}</span></span></button>`;
    }).join('') + P.offPathRows(LES).map((r) => `<div class="rung rung-off" data-rung-off="${r.id}" data-bb="${r.bb ?? ''}">
        <span class="rung-n">&ndash;</span><span class="rung-body"><span class="rung-name">${esc(r.name)}</span>
        <span class="rung-sub small dim">Off the path for now. ${esc(r.off)}</span></span></div>`).join(''); // HEAL W1-LADDER (B-116 / B-243 a)
  }
  const open = (title, html) => ctx.openPanel(title, html);
  // ---------- rung: idea + rule + worked contrast pair ----------
  function showRung(id) {
    const R = P.RUNGS[id], row = rowOf(id);
    if (R.kind === 'pledge') return showPledge(id, row);
    const pair = P.examplePair(ITM, id, DRL), done = row.state === 'done', locked = row.locked, rdy = P.cpReady(id), testOut = P.canTestOut(row, CHANCES);
    const more = P.valueMore(row);
    open('Ladder', `<div class="rung-screen" data-club-part="idea" data-rung-screen="${id}" data-locked="${locked ? 1 : 0}" data-rung-tier="${R && P.TIER[id]}">
      <div class="rung-head"><button class="btn ghost rung-back" type="button" data-club-list="1">All rungs</button></div>
      <h3 class="rung-title">${esc(R.name)}</h3>
      ${locked ? `<p class="small" data-rung-preview="1">Preview: this rung opens when the ones above it are passed${testOut ? ', or test out now' : ''}.</p>` : ''}
      ${cardBodyHTML(R)}
      ${P.valueWords(row) ? `<p class="small dim" data-rung-value="1">${esc(P.valueWords(row))}${more ? ` <details class="rung-more"><summary>More</summary><span class="small dim">${esc(more)} The example below is one hand.</span></details>` : ''}</p>` : ''}
      ${R.chart && ITM.chart ? chartHTML(ITM.chart) : ''}
      <h4>Worked example${pair.length === 2 ? ': two spots, one difference' : ''}</h4>${pair.length ? exampleHTML(pair) : '<p class="small dim">Example not built yet.</p>'}
      <div class="rung-bar">${locked ? '' : `<button class="btn primary wide" type="button" data-club-start="1">Start the drills</button>
        <button class="btn wide" type="button" data-club-cp="1" ${rdy.ready || done ? '' : 'disabled'}>${done ? 'Retake the checkpoint' : rdy.ready ? 'Take the checkpoint' : 'Checkpoint locked'}</button>`}
        ${testOut ? `<button class="btn wide" type="button" data-club-testout="1">Test out (${P.TO_N} spots, pass at ${P.TO_PASS})</button>` : ''}
        <p class="small dim" data-rung-checkpoint="1" data-passed="${done ? 1 : 0}">${done ? 'Checkpoint passed.' : locked ? '' : `Checkpoint: ${P.CP_N} spots without hints, pass at ${P.CP_PASS}. It opens the next rung. ${rdy.ready ? '' : rdy.why}`}</p></div></div>`);
    const v = view();
    v.querySelector('[data-club-list]').addEventListener('click', showList);
    v.querySelector('[data-club-start]')?.addEventListener('click', () => startDrills(id));
    v.querySelector('[data-club-cp]')?.addEventListener('click', () => startCheckpoint(id));
    v.querySelector('[data-club-testout]')?.addEventListener('click', () => startTestOut(id));
  }
  // the rung card (legibility): intro (<= 2 sentences), key, ONE rule box, "How to work it out" (<= 4 short steps; folded at stage <= 1 when long)
  function cardBodyHTML(R, { steps = true } = {}) {
    const key = R.key ? `<dl class="rung-key" data-rung-key="1">${R.key.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>` : '';
    const fold = R.steps.join(' ').length > 240 && (P.stageNow() ?? 1) <= 1;
    return `<p class="rung-idea" data-rung-idea="1">${esc(R.intro)}</p>${key}${ruleBoxHTML(R.rule, { cardName })}
      ${steps ? `<details class="rung-how" data-rung-how="1"${fold ? '' : ' open'}><summary>How to work it out</summary><ol class="small">${R.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol></details>` : ''}`;
  }
  function chartHTML(chart) {
    return `<div class="rung-chart" data-rung-chart="1"><p class="small"><b>Raise when everyone folds to you (Balanced, 8 handed):</b></p>${Object.values(chart).map(c => `<p class="small">${esc(c.words)} <span class="dim">(about ${Math.round(c.share * 100)}% of hands)</span></p>`).join('')}</div>`;
  }
  // stop-loss: a commitment and a check-in, never graded
  function showPledge(id, row) {
    const R = P.RUNGS[id], pl = P.pledgeOf(), d = P.loadPost().post, last = d.checkins.slice(-5);
    open('Ladder', `<div class="rung-screen" data-club-part="pledge" data-rung-screen="${id}" data-locked="${row.locked ? 1 : 0}">
      <div class="rung-head"><button class="btn ghost rung-back" type="button" data-club-list="1">All rungs</button></div>
      <h3 class="rung-title">${esc(R.name)}</h3>${cardBodyHTML(R, { steps: false })}
      <form class="pledge" data-pledge="1"><p><b>My stop:</b> I stand up when I am down
        <select name="buyins">${[1, 2, 3].map(n => `<option value="${n}"${(pl ? pl.buyins : 2) === n ? ' selected' : ''}>${n} buy-in${n > 1 ? 's' : ''}</option>`).join('')}</select>.</p>
        <p><b>My tilt signs</b> (any one means stand up):</p>
        ${P.PLEDGE_SIGNS.map((s, i) => `<label class="pledge-sign small"><input type="checkbox" name="sign" value="${i}"${pl && pl.signs.includes(s) ? ' checked' : ''}> ${esc(s)}</label>`).join('')}
        <button class="btn primary wide" type="submit" data-pledge-save="1">${pl ? 'Update my stop' : 'Set my stop'}</button></form>
      ${pl ? `<div class="pledge-check" data-pledge-check="1"><p><b>After a session:</b> did you keep your stop?</p>
        <div class="drill-acts"><button class="btn" type="button" data-kept="1">Kept it</button><button class="btn" type="button" data-kept="0">Broke it</button></div>
        <p class="small dim" data-checkins="${last.length}">${last.length ? `Last ${last.length}: ${last.map(c => (c.kept ? 'kept' : 'broke')).join(', ')}.` : 'No check-ins yet.'}</p></div>` : ''}
      <p class="small dim">Not graded: a stop is a promise you keep, not a right answer.</p></div>`);
    const v = view();
    v.querySelector('[data-club-list]').addEventListener('click', showList);
    v.querySelector('[data-pledge]').addEventListener('submit', (e) => { e.preventDefault(); const f = e.currentTarget;
      P.savePledge({ buyins: f.buyins.value, signs: [...f.querySelectorAll('input[name=sign]:checked')].map(x => P.PLEDGE_SIGNS[+x.value]) }); showPledge(id, rowOf(id)); });
    v.querySelectorAll('[data-kept]').forEach(b => b.addEventListener('click', () => { P.checkIn(b.dataset.kept === '1'); showPledge(id, rowOf(id)); }));
  }
  function answerHTML(it) {
    if (it.kind === 'choice') {
      const rows = it.opts.map(o => `<div class="mixrow optrow${o.key === it.pick ? ' pick' : ''}" data-opt="${esc(o.key)}"><span>${esc(o.label)}</span><em>${o.key === it.pick ? 'the answer' : ''}</em></div>`).join('');
      return `<div data-answer="table" data-br-state="ready" data-src="choice"><p class="small">${esc(KIND_WORDS[it.rung] || 'vs this table')}</p><div class="mixrows">${rows}</div>
        <p class="small dim" data-why="1">${esc(it.why || '')}</p></div>`;
    }
    const bal = it.nPlayers > 2 ? `Balanced: not solved for ${it.nPlayers} players` : `Balanced: ${P.RUNGS[it.rung].bal} (approximate, not computed for this line)`;
    const rows = it.opts.map(o => `<div class="mixrow${o.key === it.pick ? ' pick' : ''}" data-opt="${esc(o.key)}" data-bb="${o.bb}"><span>${esc(o.label)}</span><i></i><em>${fmtBB(o.bb)}</em></div>`).join('');
    const counted = it.src === 'equity' || it.src === 'counted';
    const head = counted ? 'vs this table (counted against the hands this player bets or calls with here, not the table model; BB per option)' : 'vs this table (our model of the pool; BB per option, best-paying size shown)';
    const why = it.reason || it.why;
    return `<div data-answer="table" data-br-state="ready"${counted ? ' data-src="equity"' : ''}><p class="small">${head}</p><div class="mixrows">${rows}</div>
      ${counted && why ? `<p class="small dim" data-equity-why="1">${esc(why)}</p>` : ''}
      ${it.close ? '<p class="small dim" data-close="1">Close: the top options are within half a BB.</p>' : ''}</div>
      <div data-answer="balanced" class="small">${esc(bal)}</div>`;
  }
  // E013: a "depends on the table" item says so and names the read to watch for (tools/mark-table-dep.mjs)
  const tdHTML = (it, chip = true) => it.tableDep && it.watch ? `<div class="td-mark" data-table-dep="${it.tableDep.firm ? 'read' : 'not-firm'}">${chip ? '<span class="grade y">Depends on the table</span>' : ''}<p class="small td-watch"><b>Watch for:</b> ${esc(it.watch)}</p></div>` : '';
  const cueHTML = (it) => it.pairCue ? `<p class="pair-cue" data-pair-cue="1"><b>Tell it from its twin</b> (same board, the other hand): ${esc(it.pairCue)}</p>` : '';
  function exampleHTML(pair) {
    const one = (it, k) => `<div class="rung-ex-half" data-example-item="${esc(it.id)}">${pair.length === 2 ? `<p class="small"><b>Spot ${k + 1}</b></p>` : ''}${spotLine(it)}${answerHTML(it)}${it.kind === 'choice' ? '' : `<p class="small">${esc(exWhy(it))}</p>`}</div>`;
    return `<div data-rung-example="1">${pair.map(one).join('')}${pair.length === 2 ? cueHTML(pair[0]) : ''}</div>`;
  }
  function exWhy(it) { const p = it.opts.find(o => o.key === it.pick), alt = it.opts.filter(o => o.key !== it.pick).sort((a, b) => b.bb - a.bb)[0];
    const who = it.src === 'equity' || it.src === 'counted' ? 'Counted against the hands he plays here, it pays' : 'Against this table the model pays';
    return `${who} ${fmtBB(p.bb)} for ${famName(p.key).toLowerCase()}${alt ? ` and ${fmtBB(alt.bb)} for ${famName(alt.key).toLowerCase()}` : ''}.`; }

  // ---------- items ----------
  // S: {mode: drill|cp|to, id, items, i, res[], miss[], loss, t0}
  let S = null;
  function showItem() {
    if (S.i >= S.items.length) return S.mode === 'drill' ? finishDrills() : S.mode === 'cp' ? finishCheckpoint() : finishTestOut();
    const it = S.items[S.i], graded = S.mode !== 'drill', R = P.RUNGS[S.id], lvl = graded ? null : P.fadeOf(S.id, helpRecOf(S.id));
    const count = S.mode === 'cp' ? `Checkpoint ${S.i + 1} of ${S.items.length}. No hints; pass at ${P.CP_PASS} right.` : S.mode === 'to' ? `Test-out ${S.i + 1} of ${S.items.length}. No hints; pass at ${P.TO_PASS} right.` : `Drill ${S.i + 1} of ${S.items.length} · ${esc(R.name)}`;
    open('Ladder', `<div class="rung-screen club-item" data-club-part="item" data-club-post="1" data-leak="${S.id}" data-mw="${it.nPlayers > 2 ? 1 : 0}" data-club-index="${S.i}" data-club-total="${S.items.length}" data-club-mode="${S.mode}" data-item-kind="${it.kind || 'bb'}" data-item-id="${esc(it.id)}">
      <div class="rung-head"><button class="btn ghost rung-back" type="button" data-club-exit="1">Stop</button>
        <p class="small dim rung-count">${count}</p></div>
      ${preAnswerHTML(it, S.mode, R, lvl)}</div>`);
    const v = view(); v.querySelector('[data-club-exit]').addEventListener('click', () => showRung(S.id));
    const acts = v.querySelector('.drill-acts');
    acts.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-i]'); if (!b || acts.dataset.done) return; acts.dataset.done = '1';
      const o = it.opts[+b.dataset.i], j = P.judge(it, o.key);
      S.res.push(j.ok); if (!j.ok && !j.tableDep) { S.loss += j.lossBB; S.miss.push({ it, chosen: o, j }); } /* E013: the read's play is not a miss */ if (S.mode === 'drill') P.noteDrill(S.id, j.ok, { helped: lvl === 'full', item: it.id, proves: !j.tableDep && j.tier !== 'close' });
      acts.querySelectorAll('button').forEach((x, k) => { x.disabled = true; if (k === +b.dataset.i) { x.classList.add('chosen'); if (!j.ok && !j.tableDep) x.classList.add('chosen-wrong'); } if (it.opts[k].key === it.pick) x.classList.add('coach-pick'); });
      const [word, gc] = it.kind === 'choice' ? (j.ok ? ['Right', 'g-best'] : ['Not this one', 'g-mistake']) : j.tableDep ? ['Depends on the table', 'y'] : tierLabel(j.tier || 'mistake', j.lossBB);
      let rz = null; try { rz = it.kind === 'choice' || it.src === 'equity' ? null : reasonFor({ ...it, answer: 'table' }, { chosen: o.key, tier: j.tier === 'good' || j.tier === 'close' ? 'fine' : j.tier || 'mistake' }); } catch (e) { rz = null; } // HEAL W2-DECIDER B-207/B-208/B-244
      const line = it.kind === 'choice' ? (j.ok ? '' : `The answer: ${esc(it.opts.find(x => x.key === it.pick).label)}.`)
        : j.tableDep ? `Against our model of this table the pick pays about ${j.lossBB.toFixed(1)} BB more, but this one depends on how your table plays.` : rz && rz.verdict ? rz.verdict : j.tier === 'best' ? 'That is the play against this table.' : j.ok ? `Fine here: about ${j.lossBB.toFixed(1)} BB from the pick.` : j.tier === 'close' ? `Close, but the pick pays about ${j.lossBB.toFixed(1)} BB more against this table.` : `That costs about ${j.lossBB.toFixed(1)} BB here.`;
      // READING.md Wave 2: the spot card (verdict bar, you vs best, why rows, IF/DO/UNLESS); the method sits one tap away (R11)
      const gcls = /best|good|fine|^g$/.test(gc) ? 'g' : /mistake|^r$/.test(gc) ? 'r' : gc;
      if (j.tableDep) rz = null; // the Decider's verdict would call it a mistake; the read is the lesson here
      const head = rz ? `<div class="rv-card" data-tier="${j.tier || ''}">${headHTML(rz, { g: { label: word, cls: gcls }, follow: false, whyAttrs: 'data-why' })}</div>`
        : `<p><span class="grade ${gc}" data-tier="${j.tier || ''}">${esc(word)}</span> ${line}</p>`;
      const method = it.kind === 'choice' ? '' : rz ? `<details class="sc-extra" data-method><summary>The method</summary><p class="small">${esc(exWhy(it))}</p></details>` : `<p class="small">${esc(exWhy(it))}</p>`;
      v.querySelector('.drill-out').innerHTML = `${head}${tdHTML(it, !j.tableDep)}${cueHTML(it)}${answerHTML(it)}${method}`;
      const bar = document.createElement('div'); bar.className = 'drill-next-bar';
      bar.innerHTML = `<button class="btn primary wide" type="button" data-club-next="1">${S.i + 1 >= S.items.length ? (graded ? 'See the result' : 'Finish') : 'Next'}</button>`;
      v.appendChild(bar);
      bar.querySelector('button').addEventListener('click', (ev) => { ev.stopPropagation(); S.i++; showItem(); });
      sessAnswer(v, { src: 'ladder', ok: j.ok, loss: j.ok ? 0 : j.lossBB, leak: S.id, first: false, hint: lvl === 'full', id: it.id }, !j.tableDep && j.tier !== 'close');
      landReveal(v.querySelector('.drill-out'));
    });
  }
  const newS = (mode, id, items) => ({ mode, id, items, i: 0, res: [], miss: [], loss: 0, t0: Date.now() });
  function startDrills(id) {
    const tries = P.loadPost().post.sets[id] || 0;
    S = newS('drill', id, P.drillItems(ITM, id, DRL, tries));
    if (!S.items.length) return showRung(id);
    showItem();
  }
  // B-113: every end screen lists the misses, each with what it cost
  function missesHTML() {
    if (!S.miss.length) return '<p class="small dim" data-misses="0">No misses.</p>';
    return `<div class="misses" data-misses="${S.miss.length}"><p class="small"><b>Your misses</b></p>${S.miss.map(({ it, chosen, j }) => {
      const right = it.opts.find(o => o.key === it.pick), what = it.hand && it.board ? `${it.hand} on ${it.board}${it.toCall ? `, ${it.toCall} BB to call` : ''}` : (it.q.length > 80 ? it.q.slice(0, 77) + '...' : it.q);
      // READING R5: the spot, then his answer beside the right one, then the cost; the twin cue last, dim
      return `<div class="miss-row rv-sc" data-miss="${esc(it.id)}"><p class="small mr-what">${esc(what)}</p><div class="sc-vs rv-vs"><span>You <strong>${esc(chosen.label)}</strong></span><span><span class="sc-arrow" aria-hidden="true">→</span> Answer <strong class="kw-pick">${esc(right.label)}</strong></span>${it.kind === 'choice' ? '' : `<span class="rv-cost">−${j.lossBB.toFixed(1)} BB</span>`}</div>${it.pairCue ? `<p class="small dim">Twin-spot cue: ${esc(it.pairCue)}</p>` : ''}</div>`; }).join('')}</div>`;
  }
  function finishDrills() {
    const k = S.res.filter(Boolean).length; P.noteDrillSet(S.id);
    const bb = S.miss.some(m => m.it.kind !== 'choice');
    open('Ladder', `<div class="rung-screen" data-club-part="done" data-club-done="${S.res.length}"><h3 class="rung-title">Drills done</h3>
      ${sessionTilesHTML({ right: k, n: S.res.length })}${bb ? `<p class="small dim" data-gave-up="${S.loss.toFixed(1)}">Your misses gave up about ${S.loss.toFixed(1)} BB vs the best play.</p>` : ''}
      ${missesHTML()}
      <div class="rung-bar"><button class="btn primary wide" type="button" data-club-back="1">Back to the rung</button></div></div>`);
    view().querySelector('[data-club-back]').addEventListener('click', () => showRung(S.id));
  }
  function startCheckpoint(id) {
    const d = P.loadPost(), rdy = P.cpReady(id, d); if (!rdy.ready && !d.post.done.some(x => x.id === id)) return showRung(id);
    S = newS('cp', id, P.checkpointItems(ITM, id, d.post.tries[id] || 0, DRL, d.post.seen[id]));
    if (S.items.length < P.CP_N) { showRung(id); const n = view().querySelector('.rung-bar [data-rung-checkpoint]'); if (n) n.textContent = 'This checkpoint is not ready: too few priced spots. It comes back after more spots are priced.'; return; }
    showItem();
  }
  function startTestOut(id) {
    const tries = P.loadPost().post.tries[id] || 0;
    S = newS('to', id, P.testOutItems(ITM, id, tries, DRL));
    if (S.items.length < P.TO_N) return showRung(id);
    showItem();
  }
  function resultScreen(j, nxtOk) {
    const nxt = j.pass ? P.state(LES).find(r => r.state === 'current') : null;
    open('Ladder', `<div class="rung-screen" data-club-part="checkpoint-result"><h3 class="rung-title">${esc(P.RUNGS[S.id].name)}</h3>
      <div class="cp-result" data-rung-checkpoint="1" data-passed="${j.pass ? 1 : 0}" data-checkpoint="${j.pass ? 'pass' : 'fail'}"><p class="cp-line"><b>${j.pass ? (S.mode === 'to' ? 'Tested out.' : 'Checkpoint passed.') : 'Not yet.'}</b> ${esc(j.reason)}</p>
      <p class="small dim">${j.pass ? (nxt ? 'The next rung is open.' : 'Every rung passed.') : nxtOk}</p></div>
      ${missesHTML()}
      <div class="rung-bar">${j.pass && nxt ? `<button class="btn primary wide" type="button" data-club-open="${nxt.id}">Open the next rung</button>` : `<button class="btn primary wide" type="button" data-club-open="${S.id}">${j.pass ? 'Back to the rung' : 'Back to the drills'}</button>`}
        <button class="btn wide" type="button" data-club-list="1">All rungs</button></div></div>`);
    const v = view();
    v.querySelector('[data-club-open]').addEventListener('click', (e) => showRung(e.currentTarget.dataset.clubOpen));
    v.querySelector('[data-club-list]').addEventListener('click', showList);
  }
  function finishCheckpoint() { resultScreen(P.recordCheckpoint(S.id, S.res, Date.now(), S.items.map(x => x.id)), 'Do a new drill set first; the retry swaps in spots you have not seen.'); }
  function finishTestOut() { resultScreen(P.recordTestOut(S.id, S.res, Date.now(), S.items.map(x => x.id)), 'Learn this rung the usual way: drills, then the checkpoint.'); }
  let showList = () => {};
  return { load: loadData, rowsHTML, showRung, setList: (f) => { showList = f; }, ids: P.ALL_IDS };
}
