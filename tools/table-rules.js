// Table layout rules (Levi, 2026-12-06: "we don't have enough rules to enforce good results").
// RULES is evaluated inside the page and returns every broken rule for the current frame. One definition, used by
// tools/table-shots.js (screenshots of every look) and anything else that wants to judge the phone table.
//   T1  seat parts (circle, card backs, last action, stack) never overlap the board, the pot line, the coach line or another seat's parts
//   T2  a bet chip never overlaps a seat part (the position tag too, 2026-12-25), the board, the pot/coach line, the hero area or another chip
//   T3  a bet chip sits in front of its own player: nearer its own circle than any other circle, and within 50 deg of the line
//       from that circle toward the table centre
//   T4  a bet chip is close: its centre within 75 px of its own circle's centre (a top-row seat's chip sits under its stack)
//   T5  everything on the table is fully on screen
//   T6  every committed bet shows a chip (blinds included) while the hand runs
//   T7  readable text: seat labels and chips >= 11 px
//   T8  seat parts and chips stay clear of the top bar (back, Analysis, blinds, units, gear)
//   T10 the coach/grade line never runs under the pot amount, and the hero box text stays inside the box
//   T9  opponents' stacks are not on the table (phone): they live in the tap-to-open profile
//   T11 the coach/grade line text never runs under the size row (quick chips, hero bet chip) or the action buttons (R1 B-048)
//   T12 hero box text (hand name, stack, table result) never overlaps the position circle or each other (R1 B-048)
//   T13 banners (coach-on note, auto-fold note) never cover the board, the coach line, the actions or a seat (R1 B-013)
//   T5 also judges the end-of-hand frame: shown cards fully on screen (tools/table-shots.js now judges it)
export const RULES = () => {
  const R = (e) => e.getBoundingClientRect();
  const vis = (e) => { if (!e) return false; const r = R(e), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && +cs.opacity > 0.05 && cs.display !== 'none'; };
  const hit = (a, b, m = 1) => a.left < b.right - m && a.right > b.left + m && a.top < b.bottom - m && a.bottom > b.top + m;
  const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
  const out = [];
  const g = window.__poker?.game?.(); if (!g) return out;
  const board = [...document.querySelectorAll('#board .card')].filter(vis).map(R);
  const pot = document.getElementById('pot'), status = document.getElementById('status');
  const lines = [pot, status].filter(e => vis(e) && e.textContent.trim()).map(e => { const r = R(e.firstElementChild && e.children.length === 1 ? e : e); return r; });
  const heroArea = document.getElementById('heroBox') ? R(document.getElementById('heroBox')) : null;
  const seats = [...document.querySelectorAll('#seats .seat')].filter(s => !s.classList.contains('out'));
  const info = seats.map(s => {
    const pos = s.querySelector('.pos'); const c = R(pos);
    const parts = [...s.querySelectorAll('.pos, .pos-tag, .opp-backs .card, .mini .card, .nm, .stk')].filter(vis).filter(e => e.textContent.trim() || !e.matches('.nm,.stk')).map(e => ({ e, r: R(e), k: e.className.split(' ')[0] }));
    const chip = s.querySelector('.bet-chip');
    return { s, name: pos.textContent.trim(), c, cx: (c.left + c.right) / 2, cy: (c.top + c.bottom) / 2, parts, chip: vis(chip) && chip.textContent.trim() ? chip : null };
  });
  // table centre: middle of the board, a little above it
  const b0 = board[0], b4 = board[board.length - 1];
  const tc = b0 ? { x: (b0.left + b4.right) / 2, y: b0.top - 10 } : { x: vw / 2, y: vh / 2 };
  const topBar = [...document.querySelectorAll('.top > *, #analysisBtn')].filter(vis).map(R);
  for (const q of info) {
    for (const p of q.parts) {
      for (const t of topBar) if (hit(p.r, t)) out.push({ rule: 'T8', seat: q.name, what: p.k + ' on the top bar' });
      for (const b of board) if (hit(p.r, b)) out.push({ rule: 'T1', seat: q.name, what: p.k + ' on board' });
      for (const l of lines) if (hit(p.r, l)) out.push({ rule: 'T1', seat: q.name, what: p.k + ' on pot/coach line' });
      for (const o of info) if (o !== q) for (const op of o.parts) if (hit(p.r, op.r)) out.push({ rule: 'T1', seat: q.name, what: `${p.k} on ${o.name} ${op.k}` });
      if (p.r.left < 0 || p.r.right > vw || p.r.top < 0 || p.r.bottom > vh) out.push({ rule: 'T5', seat: q.name, what: p.k + ' off screen' });
      const fs = parseFloat(getComputedStyle(p.e).fontSize); if (p.e.textContent.trim() && fs < 11) out.push({ rule: 'T7', seat: q.name, what: p.k + ' ' + fs + 'px' });
    }
    { const tag = q.s.querySelector('.last'); if (vis(tag) && tag.textContent.trim()) for (const t of topBar) if (hit(R(tag), t)) out.push({ rule: 'T8', seat: q.name, what: 'action tag under the top bar' }); } // B-291
    if (!document.body.classList.contains('desk') && vis(q.s.querySelector('.stk'))) out.push({ rule: 'T9', seat: q.name, what: 'stack shown on the seat' });
    if (!q.chip) continue;
    const r = R(q.chip), x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2;
    for (const o of info) for (const op of o.parts) if (hit(r, op.r)) out.push({ rule: 'T2', seat: q.name, what: `chip on ${o.name} ${op.k}` });
    for (const b of board) if (hit(r, b)) out.push({ rule: 'T2', seat: q.name, what: 'chip on board' });
    for (const l of lines) if (hit(r, l)) out.push({ rule: 'T2', seat: q.name, what: 'chip on pot/coach line' });
    if (heroArea && hit(r, heroArea)) out.push({ rule: 'T2', seat: q.name, what: 'chip on hero area' });
    for (const o of info) if (o !== q && o.chip && hit(r, R(o.chip))) out.push({ rule: 'T2', seat: q.name, what: 'chip on ' + o.name + ' chip' });
    const d = Math.hypot(x - q.cx, y - q.cy);
    for (const o of info) if (o !== q && Math.hypot(x - o.cx, y - o.cy) < d) out.push({ rule: 'T3', seat: q.name, what: 'chip nearer ' + o.name });
    const a1 = Math.atan2(tc.y - q.cy, tc.x - q.cx), a2 = Math.atan2(y - q.cy, x - q.cx);
    let da = Math.abs(a1 - a2) * 180 / Math.PI; if (da > 180) da = 360 - da;
    if (da > 50) out.push({ rule: 'T3', seat: q.name, what: `chip ${Math.round(da)} deg off the line to the table` });
    if (d > 75) out.push({ rule: 'T4', seat: q.name, what: `chip ${Math.round(d)} px from circle` });
    if (r.left < 0 || r.right > vw || r.top < 0) out.push({ rule: 'T5', seat: q.name, what: 'chip off screen' });
    const fs = parseFloat(getComputedStyle(q.chip).fontSize); if (fs < 11) out.push({ rule: 'T7', seat: q.name, what: 'chip ' + fs + 'px' });
  }
  { const pot = document.getElementById('pot'), st = document.getElementById('status');
    if (vis(pot) && pot.textContent.trim() && st) { const pr = R(pot); const w = document.createTreeWalker(st, NodeFilter.SHOW_TEXT); let n;
      while ((n = w.nextNode())) { if (!n.textContent.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(n); for (const r of rg.getClientRects()) if (r.width > 1 && hit(r, pr, 2)) { out.push({ rule: 'T10', seat: 'status', what: 'coach text under the pot: ' + n.textContent.trim().slice(0, 24) }); break; } } }
    const hb = document.getElementById('heroBox'); if (hb) { const br = R(hb); for (const e of hb.querySelectorAll('.hero-hand, .hero-stack, .hero-net')) { if (!e.textContent.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(e); for (const r of rg.getClientRects()) if (r.width > 1 && (r.left < br.left - 1 || r.right > br.right + 1)) { out.push({ rule: 'T10', seat: 'hero', what: e.className + ' text outside the box' }); break; } } } }
  { // T11: coach/grade text vs the size row and the action buttons
    const st = document.getElementById('status');
    const below = [...document.querySelectorAll('#quick button, #heroBet, #actions button')].filter(e => vis(e) && (e.id !== 'heroBet' || e.textContent.trim())).map(R);
    if (st && below.length) { const w = document.createTreeWalker(st, NodeFilter.SHOW_TEXT); let n, done = false;
      while (!done && (n = w.nextNode())) { if (!n.textContent.trim() || !vis(n.parentElement)) continue; const rg = document.createRange(); rg.selectNodeContents(n);
        for (const r of rg.getClientRects()) { if (r.width <= 1) continue; if (below.some(b => hit(r, b, 1))) { out.push({ rule: 'T11', seat: 'status', what: 'coach text under the size row/actions: ' + n.textContent.trim().slice(0, 24) }); done = true; break; } } } } }
  { // T12: hero box parts never overlap each other (3 px slack: a big font's glyph box bleeds past its own line box)
    const hb = document.getElementById('heroBox');
    if (hb && vis(hb)) { const txt = (e) => { const rs = []; const rg = document.createRange(); rg.selectNodeContents(e); for (const r of rg.getClientRects()) if (r.width > 1 && r.height > 1) rs.push(r); return rs; };
      const parts = [['hand', hb.querySelector('.hero-hand')], ['stack', hb.querySelector('.hero-stack')], ['net', hb.querySelector('.hero-net')], ['coach', hb.querySelector('.coach-tog')]].filter(([, e]) => e && vis(e) && e.textContent.trim()).map(([k, e]) => ({ k, rs: txt(e) }));
      const posE = hb.querySelector('.hero-pos'); if (posE && vis(posE)) parts.push({ k: 'position', rs: [R(posE)] });
      for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) if (parts[i].rs.some(a => parts[j].rs.some(b => hit(a, b, 3)))) out.push({ rule: 'T12', seat: 'hero', what: parts[i].k + ' on ' + parts[j].k }); } }
  { // T13: floating notes never cover table parts
    const notes = [...document.querySelectorAll('#coachNote, #autoFoldNote')].filter(e => vis(e) && e.classList.contains('on')).map(R);
    if (notes.length) { const keep = [...document.querySelectorAll('#board .card, #status, #actions button, #seats .pos, #heroCards .card')].filter(vis).map(R);
      for (const nr of notes) if (keep.some(k => hit(nr, k, 1))) out.push({ rule: 'T13', seat: 'note', what: 'banner covers the table' }); } }
  if (!g.handOver) g.players.forEach((p, i) => {
    if (!p.bet || p.isHero) return;
    const s = document.getElementById('seat-' + i), c = s?.querySelector('.bet-chip');
    if (!s || !vis(c) || !c.textContent.trim()) out.push({ rule: 'T6', seat: g.positions()[i], what: 'bet with no chip' });
  });
  return out;
};

// Raise sheet with the keyboard up (kb = keyboard height in CSS px):
//   S1  presets, slider, typed box and Go are all fully visible above the keyboard and below the screen top
//   S2  the slider sits above the typed box
//   S3  Min and All-in are both offered
//   S4  the typed box is focused and its text is >= 16 px (smaller makes iOS zoom the page)
export const SHEET_RULES = (kb) => {
  const out = [], vh = document.documentElement.clientHeight, line = vh - kb;
  const R = (sel) => document.querySelector(sel)?.getBoundingClientRect();
  for (const [n, sel] of [['presets', '#presets'], ['slider', '#raiseSlider'], ['box', '#raiseInput'], ['go', '#raiseGo']]) {
    const r = R(sel); if (!r || !r.height) { out.push({ rule: 'S1', what: n + ' missing' }); continue; }
    if (r.bottom > line + 0.5 || r.top < 47) out.push({ rule: 'S1', what: `${n} at ${Math.round(r.top)}-${Math.round(r.bottom)}, keyboard line ${line}` });
  }
  const sl = R('#raiseSlider'), bx = R('#raiseInput'); if (sl && bx && !(sl.bottom <= bx.top)) out.push({ rule: 'S2', what: 'slider not above the box' });
  const ls = [...document.querySelectorAll('#presets button')].map(b => b.dataset.l);
  if (!ls.includes('Min') || !ls.includes('All-in')) out.push({ rule: 'S3', what: 'presets ' + ls.join(',') });
  const inp = document.getElementById('raiseInput');
  if (document.activeElement !== inp) out.push({ rule: 'S4', what: 'box not focused' });
  if (inp && parseFloat(getComputedStyle(inp).fontSize) < 16) out.push({ rule: 'S4', what: 'box font ' + getComputedStyle(inp).fontSize });
  return out;
};
// Quick-size row: one row, Min first and All-in last, nothing clipped (Q1)
export const QUICK_RULES = () => {
  const out = [], el = document.getElementById('quick'); const bs = [...el.querySelectorAll('button')]; if (!bs.length) return out;
  const r = el.getBoundingClientRect();
  if (bs.length === 1 && bs[0].dataset.l === 'All-in') return out; // the minimum raise is already all-in: All-in is the only size
  if (bs[0].dataset.l !== 'Min') out.push({ rule: 'Q1', what: 'first chip ' + bs[0].dataset.l });
  if (bs[bs.length - 1].dataset.l !== 'All-in') out.push({ rule: 'Q1', what: 'last chip ' + bs[bs.length - 1].dataset.l });
  for (const b of bs) { const q = b.getBoundingClientRect(); if (q.right > r.right + 1 || q.top > r.top + 8 || q.right > document.documentElement.clientWidth) out.push({ rule: 'Q1', what: 'chip ' + b.dataset.l + ' clipped' }); }
  return out;
};
