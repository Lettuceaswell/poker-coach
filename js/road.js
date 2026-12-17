// ROADMAP Phase F.2: Home = the Table Road (Levi's pick 2026-12-17: D's Table Road + G's path, with F's after-session moment).
// Pure strings and maths, no DOM, no storage (node-importable: tools/road-test.js). Every number is passed in from js/rating.js,
// js/exams.js or the Today plan; nothing here rates or grades anything (Phase F never changes a grade, a number or a store).
//
// Stolen (SATNND 2026-12-17, research/home-build-2026-12-17/STEALS.md): Clash Royale Trophy Road (the rating is a road, the next
// arena sits ahead, milestones in between), Duolingo's 2022 path (one big "start" node, done nodes below, the path fills behind
// you), Chess.com bots / Lichess (rated named opponents as the stones), Duolingo lesson end + Valorant rank-up (count-up number,
// the one decision that earned it, then the bar to the next goal).
//
// Rivals are the simulated learners of the frozen climb gauge (tools/score/v9/proposal.json, 60 days, 30 runs, mean final
// rating). The names are ours. A rival's number is what that way of playing ends at, so passing one is a real statement.
export const RIVALS = [
  { id: 'bea', name: 'Bet-Every-Hand Bea', short: 'Bea', r: 921, does: 'bets every hand' },
  { id: 'al', name: 'Calling Cal', short: 'Cal', r: 1235, does: 'calls everything' },
  { id: 'sam', name: 'Stuck Sam', short: 'Sam', r: 1347, does: 'stopped learning' },
  { id: 'carl', name: 'Check-Fold Carl', short: 'Carl', r: 1503, does: 'never bets' },
  { id: 'kim', name: 'Climbing Kim', short: 'Kim', r: 1683, does: 'kept learning for 60 days' },
];
// Arenas = the stages his exams open (js/stage.js NAMES; js/exams.js marks). An arena's mark is its exam's rating bar.
export const ARENAS = [
  { exam: 2, mark: 1450, name: 'The loose table', sub: 'Win off players who call too much, limp in and bet wild.', stage: 3 },
  { exam: 3, mark: 1575, name: 'Crushing it', sub: 'A real edge, not a lucky night.', stage: 4 },
  { exam: null, mark: 1683, name: 'Climbing Kim', sub: 'Where 60 days of steady practice got to.', stage: 5 },
];
export const MEANINGS = {
  rating: 'Your Table Rating: a score for your choices at loose tables. Right answers raise it, misses lower it.',
  rival: (x) => `${x.name}: a practice player we simulated for 60 days. Someone who ${x.does} ends near ${x.r}.`,
  arena: (a) => `${a.name}: your next big goal. ${a.sub} Reach ${a.mark}${a.exam ? ', then pass the weekly test there' : ''}.`,
  stage: 'Your stage: New, Learning, Steadying, Beating the loose table, Crushing it, Aiming higher. Passing the next goal and its weekly test moves you up one.',
  leak: 'Your top leak: the mistake that costs you the most at loose tables, in big blinds lost per 100 hands. Today\'s step drills it.',
  you: 'You. Your marker moves up the road as your choices get better.',
  fixed: (n) => `${n}: a habit you fixed at the table. It stays fixed while you keep playing it right.`,
  step: 'Today\'s one step. Each new spot you get right moves your marker up; spots you have seen before are practice and do not move it.',
};
// one drawn check (no unicode glyph as an icon), stroke matches the gear's Feather style
const CHECK = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const R = (x) => Math.round(x);

// the road for rating r (null = no number yet). examsAt = js/exams.js passed() ({n: week}); fixed = [{id, name}] leaks fixed.
// -> { r, provisional, arena, ahead: [stone], passed: [stone], toArena, nextRival, floor }
export function roadModel({ r = null, provisional = false, examsAt = {}, fixed = [], stage = '' } = {}) {
  const arena = ARENAS.find(a => (a.exam ? examsAt[a.exam] == null : r == null || r < a.mark)) || ARENAS[ARENAS.length - 1];
  if (r == null) { // no score yet: the first rivals are what lies ahead (nothing is behind him)
    const first = RIVALS.filter(x => x.r < arena.mark).sort((a, b) => b.r - a.r).slice(0, 2).map(x => ({ kind: 'rival', ...x }));
    return { r: null, stage, provisional: true, arena, ahead: first, passed: [], toArena: null, nextRival: null, floor: null };
  }
  const rivals = RIVALS.map(x => ({ kind: 'rival', ...x }));
  const ahead = rivals.filter(x => x.r > r && x.r < arena.mark).sort((a, b) => b.r - a.r);
  const nextRival = rivals.filter(x => x.r > r).sort((a, b) => a.r - b.r)[0] || null;
  const below = [...rivals.filter(x => x.r <= r).sort((a, b) => b.r - a.r)];
  const passed = [...fixed.map(f => ({ kind: 'fixed', ...f })), ...below]; // fixed habits sit right under him: the newest win
  const floor = below.length ? below[0].r : Math.min(r, 1000);
  return { r, stage, provisional, arena, ahead: ahead.slice(-2), passed: passed.slice(0, 2), toArena: Math.max(0, R(arena.mark - r)), nextRival, floor };
}
// 0..1 along the segment from the last passed stone to the arena (the bar on the moment screen and the ring on Home)
export const fillOf = (m) => (m.r == null ? 0 : Math.max(0, Math.min(1, (m.r - m.floor) / Math.max(1, m.arena.mark - m.floor))));

// the step he takes today. s = { kind: 'placement'|'today'|'resume'|'checkup'|'quick'|'play', label, min }
// Home says the leak in plain words ("light" is player slang); the goal names elsewhere are unchanged
const PLAIN = { 'call less light': 'call less with weak hands', 'raise less light': 'raise less with weak hands' };
export const plainLabel = (l) => PLAIN[String(l || '').toLowerCase()] || l;
export function stepText(s0) {
  const s = { ...s0, label: plainLabel(s0.label) };
  const t = { placement: 'Find your starting score', today: s.label ? s.label[0].toUpperCase() + s.label.slice(1) : 'Today\'s practice', resume: `Finish today: ${s.label || 'practice'}`,
    checkup: 'Weekly test', quick: 'Keep climbing', more: s.label ? s.label[0].toUpperCase() + s.label.slice(1) : 'Keep climbing', play: 'Play a table' }[s.kind] || 'Start';
  const min = s.min ? `about ${s.min} min` : '';
  const sub = { placement: '15 spots, about 4 min', checkup: '20 spots, no hints', quick: '4 spots, about 2 min' }[s.kind] || (s.kind === 'more' && min ? `Keep climbing · ${min}` : min);
  const cost = s.cost > 0 && ['today', 'resume', 'more'].includes(s.kind) ? Math.round(s.cost) : 0;
  return { t, sub, cost };
}

const stoneHTML = (x, cls = '') => {
  if (x.kind === 'fixed') return `<li class="rd-stone rd-fixed ${cls}" data-stone="fixed" data-meaning="${esc(MEANINGS.fixed(x.name))}"><i aria-hidden="true">${CHECK}</i><span><b>${esc(x.name)}</b></span></li>`;
  return `<li class="rd-stone rd-rival ${cls}" data-stone="${x.id}" data-r="${x.r}" data-meaning="${esc(MEANINGS.rival(x))}"><i aria-hidden="true">${cls === 'rd-passed' ? CHECK : esc(x.short[0])}</i><span><b>${esc(x.name)} · ${x.r}</b>${cls === 'rd-passed' ? '' : `<small>${esc(x.does)}</small>`}</span></li>`;
};
// the whole Home face. m = roadModel(), step = {kind, label, min}, opts.playLabel (the Play button's game name)
export function homeHTML(m, step) {
  const st = stepText(step), fill = fillOf(m), C = 2 * Math.PI * 30;
  const ring = `<svg class="rd-ring" viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="30" class="rd-ring-bg"/><circle cx="36" cy="36" r="30" class="rd-ring-fg" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - fill)).toFixed(1)}" transform="rotate(-90 36 36)"/></svg>`;
  const hero = m.r == null
    ? `<div class="rd-hero-t"><span class="rd-k" data-meaning="${esc(MEANINGS.rating)}">Table Rating</span><b class="rd-none">No score yet</b><small>15 spots give you your first one</small></div>`
    : `<div class="rd-hero-t"><span class="rd-k" data-meaning="${esc(MEANINGS.rating)}">Table Rating${m.provisional ? ' · still settling' : ''}</span><b class="rd-to" data-what>Skill at loose tables</b><small>${m.stage ? `<span data-stage data-meaning="${esc(MEANINGS.stage)}">${esc(m.stage)}</span>` : ''}${m.stage && m.nextRival ? ' · ' : ''}${m.nextRival ? `<span data-next-rival="${m.nextRival.id}">${R(m.nextRival.r - m.r)} more to pass ${esc(m.nextRival.short)}</span>` : ''}</small></div>`;
  const arena = `<div class="rd-arena" data-arena="${m.arena.stage}" data-mark="${m.arena.mark}" data-meaning="${esc(MEANINGS.arena(m.arena))}"><span class="rd-ak"${m.toArena != null ? ` data-to-arena="${m.toArena}"` : ''}>Next goal${m.toArena != null ? ` · ${m.toArena} to go` : ` · ${m.arena.mark}`}</span><b>${esc(m.arena.name)}</b><span class="rd-seats" aria-hidden="true">${'<i></i>'.repeat(7)}<i class="me"></i></span></div>`;
  const you = `<li class="rd-stone rd-you" data-stone="you" data-meaning="${esc(MEANINGS.you)}"><i aria-hidden="true">You</i><span><b data-road-r="${m.r == null ? '' : R(m.r)}">${m.r == null ? 'Start here' : R(m.r)}</b></span></li>`;
  const road = `<ol class="rd-road" data-road>${m.ahead.map(x => stoneHTML(x)).join('')}${you}${m.passed.slice(0, 1).map(x => stoneHTML(x, 'rd-passed')).join('')}</ol>`;
  return `<button id="roadHero" class="rd-hero" type="button" data-road-hero data-rating="${m.r == null ? '' : R(m.r)}" aria-label="Your Table Rating${m.r == null ? '' : ' ' + R(m.r)}: see how it moved"><span class="rd-ringw">${ring}<b class="rd-num" data-road-num>${m.r == null ? '?' : R(m.r)}</b>${m.r == null ? '' : `<small class="rd-ringl" data-ring-to="${m.arena.mark}">to ${m.arena.mark}</small>`}</span>${hero}</button>
  <div class="rd-mid">${arena}${road}</div>
  <div class="rd-foot"><button id="roadStep" class="rd-go" type="button" data-next-step="${step.kind}"><b>${esc(st.t)}</b>${st.sub ? `<small>${esc(st.sub)}</small>` : ''}</button>
  ${st.cost ? `<p class="rd-why rd-leak" data-leak-cost="${st.cost}" data-meaning="${esc(MEANINGS.leak)}">Top leak: −${st.cost} BB per 100 hands</p>` : ''}<p class="rd-why" data-meaning="${esc(MEANINGS.step)}">New spots you get right move you up.</p></div>`;
}

// ---- the after-session moment (F) ----
// the session's best and worst single moves from the rating log since index i0 (table track)
export function sessionMoves(log, i0) {
  const L = (log || []).slice(i0).filter(x => x.track === 'table');
  if (!L.length) return null;
  const d = (x) => x.r1 - x.r0, best = L.reduce((a, x) => (d(x) > d(a) ? x : a)), worst = L.reduce((a, x) => (d(x) < d(a) ? x : a));
  return { n: L.length, from: L[0].r0, to: L[L.length - 1].r1, delta: L[L.length - 1].r1 - L[0].r0, best: d(best) > 0.5 ? best : null, worst: d(worst) < -0.5 ? worst : null };
}
// rivals crossed going up (passed) or down (passed back) between from and to
export function crossed(from, to) {
  const up = RIVALS.filter(x => from < x.r && to >= x.r), down = RIVALS.filter(x => to < x.r && from >= x.r);
  return { up: up.sort((a, b) => b.r - a.r), down };
}
const signed = (x) => (x >= 0 ? '+' : '−') + Math.abs(R(x));
// mv = sessionMoves(), m = roadModel at the new rating, headOf(id) -> spot head line
export function momentHTML(mv, m, headOf = () => '', { start = false, fix = false } = {}) {
  if (!mv) return '';
  if (start) { // the placement test: no "from" (the 1500 seed means nothing); his first number, placed among the rivals
    const below = RIVALS.filter(x => x.r <= mv.to).sort((a, b) => b.r - a.r)[0];
    return `<div class="rd-moment up" data-road-moment data-start="${R(mv.to)}"><p class="rdm-k">Your starting Table Rating</p><p class="rdm-big" data-count-to="${R(mv.to)}">${R(mv.to)}</p>
      ${below ? `<div class="rdm-pass" data-passed-rival="${below.id}"><i aria-hidden="true">${esc(below.short[0])}</i><div><b>Already past ${esc(below.name)}</b><small>Someone who ${esc(below.does)} ends near ${below.r}.</small></div></div>` : ''}
      <div class="rdm-bar pre" role="img" aria-label="${m.toArena} to ${esc(m.arena.name)}"><u data-fill="${Math.round(100 * fillOf(m))}" style="--fill:${(100 * fillOf(m)).toFixed(1)}%"></u></div>
      <p class="rdm-next"><span>${m.toArena} to ${esc(m.arena.name.toLowerCase())}</span><span>${m.arena.mark}</span></p>${SEE}</div>`;
  }
  const up = mv.delta >= 0.5, cr = crossed(mv.from, mv.to), pass = cr.up[0] || null, back = !up && cr.down[0];
  const fill = fillOf(m);
  const line = (x, word) => { const h = headOf(x.id); return h ? `<p data-moment-${word}="${esc(x.id)}">${word === 'best' ? 'Biggest move' : 'Biggest miss'}: <b class="${word === 'best' ? 'up' : 'down'}">${signed(x.r1 - x.r0)}</b>, ${esc(h)}</p>` : ''; };
  const moves = [mv.best && line(mv.best, 'best'), mv.worst && line(mv.worst, 'worst')].filter(Boolean).join('');
  const fixHead = fix && !up && mv.worst ? headOf(mv.worst.id) : '';
  return `<div class="rd-moment${up ? ' up' : ''}" data-road-moment data-delta="${R(mv.delta)}" data-from="${R(mv.from)}" data-to="${R(mv.to)}">
    <p class="rdm-k">Table Rating</p><p class="rdm-big" data-count-to="${R(mv.delta)}">${signed(mv.delta)}</p>
    <p class="rdm-from"><s>${R(mv.from)}</s> &rarr; <b>${R(mv.to)}</b></p>
    ${pass ? `<div class="rdm-pass" data-passed-rival="${pass.id}"><i aria-hidden="true">${esc(pass.short[0])}</i><div><b>You passed ${esc(pass.name)}</b><small>Someone who ${esc(pass.does)} ends near ${pass.r}.</small></div></div>` : ''}
    ${back ? `<div class="rdm-pass back" data-passed-back="${back.id}"><i aria-hidden="true">${esc(back.short[0])}</i><div><b>${esc(back.name)} is ahead again</b><small>${R(back.r - mv.to)} to pass ${esc(back.short)} again.</small></div></div>` : ''}
    ${moves ? `<div class="rdm-moves">${moves}</div>` : ''}
    <div class="rdm-bar pre" role="img" aria-label="${m.toArena} to ${esc(m.arena.name)}"><u data-fill="${Math.round(100 * fill)}" style="--fill:${(100 * fill).toFixed(1)}%"></u></div>
    <p class="rdm-next"><span>${m.toArena} to ${esc(m.arena.name.toLowerCase())}</span><span>${m.arena.mark}</span></p>${fixHead ? FIX(fixHead, mv.worst.id) : SEE}</div>`;
}
const SEE = '<button class="rd-go rdm-road" type="button" data-road-see><b>See it on the road</b></button>';
// a drop with a miss to look at: the fix leads, the road is a quiet link
const FIX = (h, id) => `<button class="rd-go rdm-road" type="button" data-road-fix="${esc(String(id).replace(/^ck/, ''))}"><b>See the fix</b><small>${esc(h)}</small></button><button class="rdm-link" type="button" data-road-see>See it on the road</button>`;
// the moment plays once: the number counts up (about 0.9 s), then the bar fills and the rival card rises (CSS delays).
// Touches only the element it is given; reduced motion shows the end state at once.
export function playMoment(root, reduce = false) {
  const el = root && root.querySelector('[data-road-moment]'); if (!el) return;
  const big = el.querySelector('[data-count-to]'), bar = el.querySelector('.rdm-bar');
  const done = () => bar && bar.classList.remove('pre');
  if (reduce || !big || typeof requestAnimationFrame === 'undefined') { done(); return; }
  const to = +big.dataset.countTo, start = !!el.dataset.start, from = start ? Math.max(0, to - 400) : 0, t0 = performance.now();
  const fmt = (v) => (start ? String(v) : (v >= 0 ? '+' : '−') + Math.abs(v));
  const tick = (t) => { const k = Math.min(1, (t - t0) / 900), v = Math.round(from + (to - from) * (1 - (1 - k) ** 3)); big.textContent = fmt(v); if (k < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick); requestAnimationFrame(() => requestAnimationFrame(done));
}
