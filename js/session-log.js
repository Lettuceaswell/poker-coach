// Gauge v25-session (tools/score/v25-session/claims.md): how a session goes and how it ends. Measurement only: nothing reads it on
// screen, nothing here grades or rewards, no network. Backed up and synced as a side log (backup.js SIDE_KEYS), never as play.
// Session = { id: start ms, dev, av: app version (an update starts a new session: a reading never mixes two builds), a: last active ms, x: { s: screen, p: loop position, g: day's set done }, lat: { kind: [n, >50, >100, >200, >500, max] }, e: [event] }
// Events, t = seconds from the start:
//   ['d', t, src, ok 1|0, lossBB, leak, first 1|0, hint 1|0, spot id]        a judged drill answer
//   ['t', t, ok 1|0, lossBB, leak, thinking ms]                              a judged table decision (written when the hand ends)
//   ['h', t, right 1|0|null, net BB, loss BB, hand time]                     a finished table hand
//   ['w', t, words, visible seconds, opened more 1|0, miss 1|0, leak]        a reveal he left
//   ['u', t, kind, complete 1|0, answered, right]                            a set ended
export const KEY = 'pc-sess-v1';
export const GAP = 5 * 60 * 1000;
export const MAX_CHARS = 120000, MAX_N = 1500;
const BINS = [50, 100, 200, 500];
const ls = () => globalThis.localStorage;
export const parse = (raw) => { try { const o = JSON.parse(raw); if (o && Array.isArray(o.s)) return o; } catch { /* fresh */ } return { v: 1, s: [] }; };
const r1 = (x) => Math.round((x || 0) * 10) / 10;

// keep the store small: the oldest sessions lose their events first (their times and exits stay), then go
export function trim(o, max = MAX_CHARS) {
  if (o.s.length > MAX_N) o.s = o.s.slice(-MAX_N);
  let n = JSON.stringify(o).length;
  for (let i = 0; n > max && i < o.s.length - 1; i++) if (o.s[i].e.length) { n -= JSON.stringify(o.s[i].e).length - 10; o.s[i] = { ...o.s[i], e: [], cut: 1 }; }
  while (n > max && o.s.length > 1) n -= JSON.stringify(o.s.shift()).length + 1;
  return o;
}
// two devices' logs -> one: every session kept; the same session (start + device) keeps the copy that ran longer
export function merge(a, b) {
  const m = new Map();
  for (const x of [...parse(a).s, ...parse(b).s]) { const k = x.id + '|' + (x.dev || ''), y = m.get(k); if (!y || x.a > y.a || (x.a === y.a && x.e.length > y.e.length)) m.set(k, x); }
  return JSON.stringify(trim({ v: 1, s: [...m.values()].sort((p, q) => p.id - q.id) }));
}

export function create({ now = () => Date.now(), dev = '', av = 0, where = () => ({}) } = {}) {
  let S = null, dirty = false;
  const flush = () => {
    if (!S || !dirty) return;
    dirty = false;
    try {
      const o = parse(ls().getItem(KEY)), i = o.s.findIndex(x => x.id === S.id && x.dev === S.dev);
      if (i >= 0) o.s[i] = S; else o.s.push(S);
      ls().setItem(KEY, JSON.stringify(trim(o)));
    } catch { /* storage full: the log is the first thing to lose */ }
  };
  // he is here: starts a session after 5 quiet minutes. A reload inside the gap carries the same session on
  function active() {
    const t = now();
    if (!S) { const last = parse(ls().getItem(KEY)).s.filter(x => x.dev === dev).pop(); if (last && !last.cut && (last.av || 0) === av && t - last.a < GAP && t >= last.a) S = last; }
    if (S && t - S.a >= GAP) { flush(); S = null; }
    if (!S) S = { id: t, dev, av, a: t, x: {}, lat: {}, e: [] };
    S.a = t; dirty = true;
  }
  const mark = () => { if (S) { S.x = where() || {}; dirty = true; } };
  const push = (type, ...v) => { if (!S) active(); S.e.push([type, Math.round((now() - S.id) / 1000), ...v]); dirty = true; };
  let W = null, leftAt = 0; // the reveal on screen
  const closeWhy = () => {
    if (!W) return;
    const w = W; W = null;
    push('w', w.words, r1((w.ms + (leftAt ? 0 : now() - w.t)) / 1000), w.more ? 1 : 0, w.miss ? 1 : 0, w.leak || '');
  };
  return {
    active, mark, flush, closeWhy,
    drill: (d) => push('d', d.src || '', d.ok ? 1 : 0, r1(d.loss), d.leak || '', d.first ? 1 : 0, d.hint ? 1 : 0, d.id ?? null),
    // judged: [{ ok, loss, leak, ms }], only what the ledger counts
    hand: ({ judged = [], net = 0, t = 0 }) => {
      for (const d of judged) push('t', d.ok ? 1 : 0, r1(d.loss), d.leak || '', d.ms || 0);
      push('h', judged.length ? (judged.every(d => d.ok) ? 1 : 0) : null, r1(net), r1(judged.reduce((a, d) => a + (d.ok ? 0 : d.loss || 0), 0)), t);
    },
    unit: (kind, complete, n, right) => { closeWhy(); push('u', kind || '', complete ? 1 : 0, n, right); },
    openWhy: (w) => { closeWhy(); W = { ...w, t: now(), ms: 0, more: false }; },
    why: () => W,
    more: () => { if (W) W.more = true; },
    // time with the app hidden is not reading time
    hidden: () => { if (!leftAt) { leftAt = now(); if (W) W.ms += leftAt - W.t; } mark(); flush(); },
    visible: () => { if (leftAt) { leftAt = 0; if (W) W.t = now(); } active(); },
    tap: (kind, ms) => {
      if (!S || !(ms >= 0) || ms > 10000) return;
      const L = S.lat[kind] || (S.lat[kind] = [0, 0, 0, 0, 0, 0]);
      L[0]++; BINS.forEach((b, i) => { if (ms > b) L[i + 1]++; }); L[5] = Math.max(L[5], Math.round(ms)); dirty = true;
    },
    current: () => S,
  };
}

// ---- the page ----
// what kind of button was tapped; null = not a button
export function tapKind(el) {
  const b = el && el.closest && el.closest('button, [role=button], summary');
  if (!b) return null;
  if (b.closest('#actions')) return b.dataset.a === 'next' ? 'next' : 'act';
  if (b.closest('.drill-acts, .quiz-acts')) return 'answer';
  if (b.closest('.drill-next-bar')) return 'next';
  if (b.closest('#presets, #quick, #raiseSheet')) return 'size';
  if (b.matches('summary, [data-show-numbers], .why-btn')) return 'why';
  return 'nav';
}
export function whereNow(doc = document) {
  const on = (id) => { const e = doc.getElementById(id); return !!e && e.classList.contains('on'); };
  if (on('panel')) {
    const v = [...doc.querySelectorAll('#panelBody > .pview')].find(e => !e.hidden), part = v && v.querySelector('[data-club-part], [data-placement-end]');
    const title = (doc.getElementById('panelTitle')?.textContent || '').trim().slice(0, 24);
    if (part && (part.dataset.clubPart === 'done' || 'placementEnd' in part.dataset)) return { s: title, p: 'set-end' };
    if (part && part.dataset.clubPart === 'item') return { s: title, p: v.querySelector('.drill-acts[data-done]') ? 'set-grade' : 'set-item' };
    return { s: title, p: 'panel' };
  }
  if (on('menu')) return { s: 'Home', p: 'home' };
  return { s: 'Table', p: 'table' };
}
let L = null;
export const log = () => L;
// a drill answer on screen v and the reveal under it. judged false (practice return, too close to call): only the reading time
export function answer(v, d, judged = true) {
  try {
    if (!L) return;
    if (judged) L.drill(d);
    const text = [...v.querySelectorAll('.drill-out')].map(e => e.innerText || '').join(' '); // folded parts are not in innerText
    L.openWhy({ words: text.split(/\s+/).filter(Boolean).length, miss: judged && !d.ok, leak: d.leak });
  } catch { /* never block an answer */ }
}
export function start({ dev = '', av = 0, table = () => 'table', dayDone = () => false } = {}) {
  if (L) return L;
  L = create({ dev, av, where: () => { const w = whereNow(); if (w.p === 'table') w.p = table(); w.g = dayDone() ? 1 : 0; return w; } });
  const seen = () => { L.active(); };
  addEventListener('pointerdown', seen, true); addEventListener('keydown', seen, true);
  // a reveal is left when its screen goes: any tap that removes it (Next, Stop, Back), checked after the tap has run
  document.addEventListener('click', (e) => {
    if (L.why() && !e.target.closest('.drill-acts')) setTimeout(() => { if (!document.querySelector('#panel.on .drill-acts[data-done]')) L.closeWhy(); }, 0);
    if (!e.isTrusted) return; // a timer pressing Next is not a tap
    const k = tapKind(e.target); if (!k) return;
    if (k === 'why') L.more();
    const t0 = e.timeStamp;
    requestAnimationFrame(() => setTimeout(() => { L.tap(k, performance.now() - t0); }, 0));
  }, true);
  document.addEventListener('visibilitychange', () => (document.visibilityState === 'visible' ? L.visible() : L.hidden()));
  addEventListener('pagehide', () => L.hidden());
  setInterval(() => { if (document.visibilityState === 'visible') { L.mark(); L.flush(); } }, 10000);
  if (document.visibilityState === 'visible') L.active();
  return L;
}
