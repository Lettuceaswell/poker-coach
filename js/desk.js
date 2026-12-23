// Desktop shell (>= 1000x600): the screens that open one at a time on the phone become docked panes.
//   left  = navigation, "Why you're losing", session stats, this session's hands
//   centre = the table (the existing #app DOM, untouched)
//   right = the coach for the current spot, the review of the hand that just ended, or (home / drills) the leak overview
// Everything here reuses the app's own renderers via ctx; below the breakpoint the panes are display:none and sync() does nothing.

import * as AH from './all-hands.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const MODES = [['always', 'Always'], ['after', 'After I act'], ['off', 'Off']];

// Opponent seats on a widescreen oval, hero at bottom centre. [x% of width, fraction of the usable height], clockwise from hero's left.
const OVAL = {
  1: [[50, 0]],
  2: [[26, 0], [74, 0]],
  3: [[9, .62], [50, 0], [91, .62]],
  4: [[8, .7], [31, .02], [69, .02], [92, .7]],
  5: [[6, .8], [10, .16], [50, 0], [90, .16], [94, .8]],
  6: [[6, .8], [8, .3], [31, .02], [69, .02], [92, .3], [94, .8]],
  7: [[6, .82], [7, .42], [22, .08], [50, 0], [78, .08], [93, .42], [94, .82]],
};
export function deskSpots(n, el) {
  const W = el.clientWidth || 600, H = el.clientHeight || 300, sh = H > 330 ? 108 : 96, top = 26, usable = Math.max(60, H - sh - top); // top: room for the card backs peeking above the circle
  const mn = (54 / W) * 100;
  return (OVAL[n] || OVAL[5]).map(([x, f]) => [Math.min(100 - mn, Math.max(mn, x)), ((top + f * usable) / H) * 100]);
}

export function installDesk(ctx) {
  const mq = matchMedia('(min-width: 1000px) and (min-height: 600px)');
  const L = document.createElement('aside'); L.id = 'deskL'; L.setAttribute('aria-label', 'Navigation and session');
  const R = document.createElement('aside'); R.id = 'deskR'; R.setAttribute('aria-label', 'Coach');
  document.body.append(L, R);
  const on = () => mq.matches;
  const apply = () => { document.body.classList.toggle('desk', on()); if (on()) sync(); };
  mq.addEventListener?.('change', apply);

  let view = null;         // hand number picked from the list (review shown instead of the live spot)
  let last = null;         // { handNo, graded, html } the decision he just made, kept after he acts
  let lastL = '', lastR = '', rSig = '', refTimer = 0, refined = null;

  // ---- left pane ----
  const NAV = [['Analysis', 'menuAnalysis'], ['Hands', 'menuHands'], ['Progress', 'menuProgress'], ['Review', 'menuReview'], ['Report', 'menuReport'], ['Library', 'menuLibrary'], ['Lab', 'menuLab'], ['Export', 'menuExport']];
  const kbd = (id) => `<kbd class="k-${id}"></kbd>`; // text comes from --k-<id>, set by js/keys.js
  function buildLeft() {
    const g = ctx.game(), s = ctx.session, H = ctx.H;
    const menuOn = $('#menu.on'), panelOn = $('#panel.on');
    const drill = panelOn && $('#panelBody .drill-acts, #panelBody .quiz-acts');
    const lk = H.topLeaks(1)[0], ct = ctx.clubTop && ctx.clubTop(); /* v17-console: the rail names the priced ClubWPT leak (it said "No leaks yet" over 7 priced ones) */
    const net = s.net / 10;
    const as = AH.assistedCount({ mode: ctx.settings.table === 'clubwpt' ? 'clubwpt' : 'six' }); // R1: this table's store, like the gear footer (B-009, B-013)
    const acc = s.pfN ? `${Math.round(100 * s.pfGood / s.pfN)}% preflop (${s.pfN})` : 'no graded decisions yet';
    const hands = s.hands ? H.allHands().slice(-Math.min(s.hands, 40)).reverse() : [];
    return `<div class="dk-brand">Poker Coach<span>NLHE 5/10 · ${ctx.settings.seats} players</span></div>
      <nav class="dk-nav">
        <button data-go="table" class="${!menuOn && !drill ? 'on' : ''}">${menuOn ? (ctx.settings.table === 'clubwpt' ? 'Play ClubWPT 8-max' : 'Play 6-max') : 'Table'}</button>
        <button data-go="drills" class="${drill ? 'on' : ''}">Drills</button>
        <button data-go="quiz">Quiz</button>
        <button data-go="concepts">Concepts</button>
      </nav>
      <div class="dk-tools">${NAV.map(([t, id]) => `<button data-click="${id}">${t}${t === 'Analysis' ? kbd('analysis') : ''}</button>`).join('')}</div>
      <button class="dk-leak${lk || ct ? ' has' : ''}" data-click="menuLeaks"><span class="dk-k">Why you're losing</span>
        <b>${ct ? esc(ct.words) : lk ? esc(ctx.leakSentence(lk)) : 'No leaks yet'}</b>
        <em>${ct ? esc(ct.early ? `Early read: ${ct.m} of ${ct.n} spots · vs this table` : `Costs you about ${Math.round(ct.bb)} BB per 100 hands · vs this table`) : lk ? esc(ctx.leakCost(lk)) : 'Play a few hands without peeking at the coach.'}</em></button>
      <div class="dk-stats"><div class="dk-k">This session</div>
        <div class="dk-row"><span>Hands</span><b>${s.hands}</b></div>
        <div class="dk-row"><span>Net</span><b class="${net >= 0 ? 'up' : 'down'}">${net >= 0 ? '+' : ''}${net.toFixed(1)} BB</b></div>
        <div class="dk-row"><span>Accuracy</span><b>${acc}</b></div>
        <div class="dk-row"><span>Assisted</span><b>${as.assisted} of ${as.all}</b></div></div>
      <div class="dk-k dk-hh">Hands this session</div>
      <div class="dk-hands hrows">${hands.length ? ctx.handRows(hands).replace(/class="hrow"/g, (m) => m) : '<p class="dim small">Hands you play appear here. Click one to review it.</p>'}</div>
      <div class="dk-foot"><button data-click="backBtn">Home${kbd('menu')}</button><button data-click="menuSettings">Settings${kbd('settings')}</button><button data-keys>Keys${kbd('help')}</button></div>`;
  }
  L.addEventListener('click', (e) => {
    const hr = e.target.closest('[data-hand]');
    if (hr) { view = hr.dataset.hand; $('#panel.on') && $('#panelClose').click(); sync(); return; }
    const go = e.target.closest('[data-go]');
    if (go) {
      const k = go.dataset.go;
      view = null;
      if (k === 'table') { if ($('#menu.on')) $('#modeCash').click(); else { $('#panel.on') && $('#panelClose').click(); } }
      else { if (!$('#menu.on')) $('#backBtn').click(); $(k === 'drills' ? '#modeDrills' : k === 'concepts' ? '#modeConcepts' : '#modeQuiz').click(); }
      return;
    }
    const c = e.target.closest('[data-click]');
    if (c) { const t = document.getElementById(c.dataset.click); if (t) t.click(); return; }
    if (e.target.closest('[data-keys]')) $('#keysBtn').click();
  });

  // ---- right pane ----
  const head = (title, sub = '') => `<div class="dk-rhead"><div class="dk-ttl">${title}${sub ? `<span>${sub}</span>` : ''}</div>
    <div class="dk-seg" role="group" aria-label="Coach">${MODES.map(([v, t]) => `<button data-mode="${v}" class="${ctx.settings.coach === v ? 'on' : ''}">${t}</button>`).join('')}</div></div>`;
  R.addEventListener('click', (e) => {
    const m = e.target.closest('[data-mode]'); if (m) { ctx.setCoachMode(m.dataset.mode); return; }
    if (e.target.closest('[data-live]')) { view = null; sync(); return; }
    if (e.target.closest('[data-go="drills"]')) { if (!$('#menu.on')) $('#backBtn').click(); $('#modeDrills').click(); return; }
    const st = e.target.closest('.rstep-head'); if (st) st.parentElement.classList.toggle('open');
    const pk = e.target.closest('[data-peek]'); if (pk) return;
  });
  const body = (html) => `<div class="dk-body panel-body-like">${html}</div>`;
  const note = (t) => `<p class="dk-note">${t}</p>`;

  function overview() {
    const H = ctx.H, club = ctx.clubRanked ? ctx.clubRanked().slice(0, 6) : [], leaks = club.length ? club : H.topLeaks(6); /* v17-console: ClubWPT's priced leaks, vs this table */
    const rows = club.length ? club.map((l, k) => `<div class="leak"><b>${k + 1}</b><span>${esc(l.words)}</span><em>${l.early ? `${l.m} of ${l.n}` : `${Math.round(l.bb)} BB/100`}</em></div>`).join('') + '<p class="small dim">BB lost per 100 hands you play · vs this table</p>'
      : leaks.length ? leaks.map((l, k) => `<div class="leak"><b>${k + 1}</b><span>${esc(ctx.leakSentence(l))}</span><em>${l.ev ? `−${l.ev.toFixed(1)} BB` : `${l.n}×`}</em></div>`).join('')
      : '<p class="dim">No leaks yet. Play hands without peeking at the coach: only your own decisions count.</p>';
    return head('Why you\'re losing') + body(`<div class="leaks">${rows}</div>${leaks.length ? '<button class="btn wide f-btn" data-go="drills">Drill the top leak</button>' : ''}${ctx.bbTrend()}${ctx.progressMini()}`);
  }

  function reviewOf(no) {
    const h = ctx.H.findHand(no);
    if (!h) { view = null; return null; }
    return head(`Hand ${h.no}`, 'review') + body(`<button class="btn wide dk-back" data-live>Back to the live spot</button>${ctx.replayHTML(h).replace('class="rstep"', 'class="rstep open"')}`);
  }

  // the pane for the live table. Coach 'after' / 'off': nothing about the answer exists in the DOM until he has acted.
  function live() {
    const g = ctx.game(), cs = ctx.cs(), mode = ctx.settings.coach;
    if (g.handOver) {
      const h = ctx.H.allHands().at(-1);
      if (h && h.decisions && last && last.handNo === h.no) { /* the replay only when he made a manual decision this hand; else his last result stays */
        const one = ctx.replayHTML(h).replace(/class="rstep"/g, 'class="rstep open"');
        return { sig: 'over:' + h.no + ':' + mode, html: head(`Hand ${h.no}`, 'result') + body(one) };
      }
    }
    if (mode === 'off') return { sig: 'off', html: head('Coach') + body(note('The coach is off. Turn it on above to see the solver mix, the reasons and the range for each spot.')) };
    if (ctx.heroTurn()) {
      if (mode !== 'always') return { sig: 'wait:' + g.handNo + g.street + ':' + (last ? last.handNo + '.' + last.n : ''), html: head('Coach') + body(note('Your turn. The coach opens on this spot once you act.') + lastHTML()) };
      if (!cs || cs.loading) return { sig: 'load', html: head('Coach') + body(note('Coach loading...')) };
      if (cs.off) return { sig: 'nosol:' + g.handNo + g.street, html: head(`${cs.pos} · ${cs.hand}`) + body(note(`No solution here (${esc(cs.why || '')}).`)) };
      return { sig: ['live', g.handNo, g.street, g.currentBet, cs.pick && cs.pick.label, cs.mix.map(m => m.label + Math.round(m.freq * 100)).join(','), cs.live && (cs.live.done ? 'd' : cs.live.error ? 'e' : 'p'), cs.solved ? 1 : 0].join('|'), spot: cs };
    }
    if (last) return { sig: 'last:' + last.handNo + '.' + last.n + ':' + (last.handNo === g.handNo), html: head('Your decision', last.handNo === g.handNo ? '' : 'last hand') + body(`<div class="dk-graded">${last.graded}</div>${last.html || ''}`) };
    return { sig: 'idle:' + mode, html: head('Coach') + body(note(mode === 'always' ? 'Waiting for your turn. The spot appears here the moment it is yours.' : 'The coach opens here after each decision you make.')) };
  }

  // playtest 2026-12-16 #1: his last manual result stays in the pane until his next manual action (dimmed while a new spot is live)
  function lastHTML(full = true) {
    if (!last) return '';
    return `<div class="dk-last"><p class="dk-last-h">Your last decision${last.handNo === ctx.game().handNo ? '' : ' (last hand)'}</p><div class="dk-graded">${last.graded}</div>${full ? last.html || '' : ''}</div>`;
  }

  function liveSpotHTML(spot, detail) {
    const pickLbl = spot.pick ? spot.pick.label : '';
    const ranges = spot.mix.filter(m => m.lo != null && m.hi >= m.lo);
    return head(`${spot.pos} · ${spot.hand}`, spot.estimate ? 'estimate' : spot.three ? '3-way solve' : spot.quality === 'approx' ? 'approximate' : '') +
      body(`<div class="dk-pick"><span>Coach picks</span><b>${esc(pickLbl)}</b></div>` +
        (detail ? detail.html : '') + lastHTML(false));
  }

  function sync() {
    if (!on()) return;
    $('#status').classList.toggle('dk-win', !!ctx.game().handOver && !!ctx.game().result);
    const l = buildLeft();
    if (l !== lastL) { const sc = $('.dk-hands', L)?.scrollTop || 0; L.innerHTML = l; lastL = l; const hh = $('.dk-hands', L); if (hh) hh.scrollTop = sc; }
    syncRight();
  }
  function syncRight() {
    const menuOn = $('#menu.on'), drill = $('#panel.on') && $('#panelBody .drill-acts, #panelBody .quiz-acts');
    let r;
    if (menuOn || drill) r = { sig: 'ov:' + ctx.session.hands + ':' + ctx.H.history.hands.length + ':' + ctx.settings.coach + ':' + ctx.H.topLeaks(1).length + ':' + (ctx.clubRanked ? ctx.clubRanked().length : 0), html: null, ov: true };
    else if (view != null && (r = reviewOf(view))) r = { sig: 'rv:' + view + ':' + ctx.settings.coach, html: r };
    else r = live();
    if (r.sig === rSig) return;
    rSig = r.sig; clearTimeout(refTimer); refined = null;
    const sc = $('.dk-body', R)?.scrollTop || 0;
    if (r.ov) R.innerHTML = overview();
    else if (r.spot) {
      const d = ctx.coachDetail();
      R.innerHTML = liveSpotHTML(r.spot, d);
      if (d && d.refine) {
        const mine = rSig;
        refTimer = setTimeout(() => d.refine.then(h => { if (h && rSig === mine) { const b = $('.dk-body', R); const s2 = b ? b.scrollTop : 0; R.innerHTML = liveSpotHTML(r.spot, { html: h }); const b2 = $('.dk-body', R); if (b2) b2.scrollTop = s2; } }), 0);
      }
    } else R.innerHTML = r.html;
    const b = $('.dk-body', R); if (b) b.scrollTop = r === null ? 0 : sc;
  }

  // observe panel open/close so the leak overview and the drill layout follow it
  const pbody = $('#panelBody');
  new MutationObserver(() => { const d = !!(on() && $('#panel.on') && $('#panelBody .drill-acts, #panelBody .quiz-acts')); document.body.classList.toggle('desk-drill', d); sync(); }).observe(pbody, { childList: true, subtree: true });
  new MutationObserver(() => { if (on()) sync(); }).observe($('#panel'), { attributes: true, attributeFilter: ['class'] });
  new MutationObserver(() => { if (on()) sync(); }).observe($('#menu'), { attributes: true, attributeFilter: ['class'] });
  apply();

  return {
    sync,
    // a late answer graded the spot he just played: the kept result follows it
    regraded(gradedHtml) { if (last) { last.graded = gradedHtml; rSig = ''; if (on()) sync(); } },
    // called as he acts: keeps the detail of the spot he just played (the live DOM nulls the spot straight after)
    decided(detail, gradedHtml) {
      if (!on()) return;
      const g = ctx.game();
      view = null;
      last = { handNo: g.handNo, n: (last && last.handNo === g.handNo ? last.n + 1 : 1), graded: gradedHtml, html: detail ? detail.html : '' };
      if (detail && detail.refine) detail.refine.then(h => { if (h && last && last.n && last.handNo === g.handNo) { last.html = h; rSig = ''; sync(); } });
    },
  };
}
