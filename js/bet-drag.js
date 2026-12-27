/* Drag the bet onto the felt (SPEC I-424 with I-430; ROADMAP F). Levi, 2026-12-18: "I want to be able to click the 2.5BB button and
   drag that onto the felt too or any other set size bet. The dragging means I don't need a second tap."
   - A size chip carries its own size. Bet/Raise carries the size on its face, and each step further up is the next size.
   - Let go on the felt: that bet is made, down the same path a tap takes. Pull back down first: nothing happened.
   - Accidents: the drag only starts once the finger leaves the button; a bet needs the finger on the felt AND that size on show for
     HOLD ms (All-in: HOLD_ALL). Let go too early and the size is only picked; Bet/Raise still has to be tapped.
     A second finger, Esc, a lost touch or a turn that ended cancels.
   It draws only its own chip (#betGhost) and classes; it never reads or writes a grade, a number or a store. */
export const HOLD = 90, HOLD_ALL = 350;
const SLOP = 10, STEP_MAX = 44, STEP_MIN = 24, STICK = 9, LIFT = 48;

/* which stop a finger `up` px past the felt line is on; it sticks to the stop it is on, so a finger that rolls as it lifts keeps its size */
export function stopAt(up, step, n, cur = -1) {
  const raw = Math.max(0, Math.min(n - 1, Math.floor(up / step)));
  if (cur < 0 || raw === cur) return raw;
  return raw > cur ? (up >= (cur + 1) * step + STICK ? raw : cur) : (up < cur * step - STICK ? raw : cur);
}

/* api: turn() -> a token for the live decision or null; stops() -> [[label, to]] (legal, ascending); selected() -> { to };
   describe(to) -> { word, amount, share, allIn }; arm(label, to); commit(to, rect of the chip in his hand); tick() */
export function installBetDrag(api) {
  const row = document.querySelector('.hero-bet-row'), acts = document.getElementById('actions'), quick = document.getElementById('quick');
  let d = null, eatClick = false;
  const el = document.createElement('div'); el.id = 'betGhost'; el.setAttribute('aria-hidden', 'true');

  function start(e, b, box) {
    const turn = api.turn(); if (!turn) return;
    const all = api.stops(), to = +b.dataset.to, i = Math.max(0, all.findIndex(s => s[1] === to));
    const fixed = box === quick, stops = fixed ? [all[i]] : all.slice(i);
    if (!stops[0]) return;
    d = { id: e.pointerId, touch: e.pointerType !== 'mouse', turn, box, stops, fixed, src: b.getBoundingClientRect(), x0: e.clientX, y0: e.clientY, i: -1, on: false, out: false, seen: false, since: 0 };
  }
  function lift() { /* the finger has left the button: from here on it is a drag, never a tap */
    d.out = true; eatClick = true;
    try { d.box.setPointerCapture(d.id); } catch { /* already gone */ }
    d.line = Math.min(row.getBoundingClientRect().top - 12, d.y0 - LIFT);
    const top = document.getElementById('seats').getBoundingClientRect().top + 90;
    d.step = Math.max(STEP_MIN, Math.min(STEP_MAX, (d.line - top) / Math.max(1, d.stops.length)));
    document.body.appendChild(el); document.body.classList.add('bet-drag');
    show(0); requestAnimationFrame(frame);
  }
  function show(i) {
    d.i = i; d.since = performance.now();
    const [, to] = d.stops[i], t = api.describe(to); d.allIn = t.allIn; d.go = t.word === 'Bet' ? 'Let go to bet' : 'Let go to raise';
    el.innerHTML = `<span class="bg-word">${t.word}</span><b>${t.amount}</b><span class="bg-share">${t.share}</span>${d.stops.length > 1 ? `<span class="bg-dots">${d.stops.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</span>` : ''}<span class="bg-do"></span>`;
    el.dataset.to = to;
  }
  /* counted from the moment the size was drawn to the moment the finger really lifted, so a slow phone can only make it stricter */
  const ready = (at = performance.now()) => d.on && at - d.since >= (d.allIn ? HOLD_ALL : HOLD);
  function paint() {
    const ok = ready();
    el.classList.toggle('on', d.on); el.classList.toggle('ready', ok);
    document.body.classList.toggle('bet-on-felt', d.on);
    const say = !d.on ? (d.seen ? 'Let go to cancel' : 'Drag onto the felt') : d.allIn ? (ok ? 'Let go: all-in' : 'Hold for all-in') : d.go;
    const s = el.querySelector('.bg-do'); if (s.textContent !== say) s.textContent = say;
    const to = d.stops[d.i][1];
    for (const q of quick.children) q.classList.toggle('drag-on', +q.dataset.to === to); /* the row may have been redrawn under the finger */
  }
  function frame() { /* every frame while the chip is in his hand: the hold runs out, the row is redrawn, the turn ends */
    if (!d || !d.out) return;
    if (api.turn() !== d.turn) return stop();
    paint(); requestAnimationFrame(frame);
  }
  function place(x, y) { /* always clear of the thumb: above it, or beside it when there is no room above */
    const w = el.offsetWidth, h = el.offsetHeight, gap = d.touch ? 58 : 22, vw = document.documentElement.clientWidth;
    const lim = document.getElementById('seats').getBoundingClientRect().top;
    let left = x - w / 2, top = y - gap - h;
    if (top < lim) { top = lim; if (top + h > y - gap + 8) left = x > vw / 2 ? x - gap - w : x + gap; }
    el.style.transform = `translate(${Math.round(Math.max(8, Math.min(vw - w - 8, left)))}px, ${Math.round(top)}px)`;
  }
  function move(e) {
    if (!d || e.pointerId !== d.id) return;
    if (api.turn() !== d.turn) return stop();
    const { clientX: x, clientY: y } = e;
    if (!d.out) {
      const r = d.src, off = x < r.left || x > r.right || y < r.top || y > r.bottom;
      if (!off || d.y0 - y < SLOP) return;
      lift();
    }
    const on = d.on ? y < d.line + STICK : y < d.line;
    if (on !== d.on) { d.on = on; d.since = performance.now(); if (on) { d.seen = true; api.tick(); } }
    if (on) { const i = d.fixed ? 0 : stopAt(d.line - y, d.step, d.stops.length, d.i); if (i !== d.i) { show(i); api.tick(); } }
    paint(); place(x, y);
  }
  function stop() {
    if (!d) return;
    try { d.box.releasePointerCapture(d.id); } catch { /* gone */ }
    d = null; el.remove(); el.className = '';
    document.body.classList.remove('bet-drag', 'bet-on-felt');
    for (const q of quick.children) q.classList.remove('drag-on');
  }
  function up(e) {
    if (!d || e.pointerId !== d.id) return;
    if (!d.out) move(e); /* a flick so fast no move was reported */
    if (!d) return;
    if (!d.out) { d = null; return; } /* a tap: the button's own click does the work */
    if (api.turn() !== d.turn) return stop();
    const [label, to] = d.stops[d.i], bet = ready(e.timeStamp), pick = !bet && (d.on || (d.fixed && !d.seen));
    const from = el.getBoundingClientRect();
    stop();
    if (bet) api.commit(to, from); else if (pick) api.arm(label, to);
  }
  document.addEventListener('pointerdown', (e) => {
    eatClick = false;
    if (d) { stop(); eatClick = true; return; } /* a second finger */
    if (!e.isPrimary || e.button !== 0) return;
    const b = e.target.closest?.('#quick button, #actions [data-a="raise"]'); if (b) start(e, b, quick.contains(b) ? quick : acts);
  }, true);
  addEventListener('pointermove', move); addEventListener('pointerup', up);
  addEventListener('pointercancel', (e) => { if (d && e.pointerId === d.id) stop(); });
  addEventListener('blur', stop); document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  addEventListener('contextmenu', (e) => { if (d) e.preventDefault(); });
  /* a drag is never also a click, whatever ends up under the finger (isTrusted: the haptic switch in sfx.js clicks itself) */
  addEventListener('click', (e) => { if (eatClick && e.isTrusted && e.detail > 0) { eatClick = false; e.stopPropagation(); e.preventDefault(); } }, true);
  /* while a chip is in his hand the keyboard waits; Esc puts it back */
  addEventListener('keydown', (e) => { if (!d || !d.out) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.key === 'Escape') stop(); }, true);
}
