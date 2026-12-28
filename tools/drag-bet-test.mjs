/* Drag the bet onto the felt (I-424): node tools/drag-bet-test.mjs [root] [shotsDir]
   Real touch (CDP) on the phone, real mouse on the desktop: legal amounts, the size stops, no accidental bet, swipe-to-fold untouched. */
import path from 'path';
import { startServer, launch, sleep, seedScript, settingsScript, SETTINGS_KEY } from './score/v2/lib.js';
import { stopAt } from '../js/bet-drag.js';
const root = path.resolve(process.argv[2] || '.'), shots = process.argv[3];
let bad = 0; const ok = (c, m, x = '') => { if (!c) bad++; console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c ? '' : ' ' + JSON.stringify(x)}`); };
ok(stopAt(0, 40, 5) === 0 && stopAt(85, 40, 5) === 2 && stopAt(999, 40, 5) === 4 && stopAt(-5, 40, 5) === 0, 'stops: each step up is the next size, the top one holds');
ok(stopAt(83, 40, 5, 1) === 1 && stopAt(90, 40, 5, 1) === 2 && stopAt(75, 40, 5, 2) === 2 && stopAt(70, 40, 5, 2) === 1, 'stops: a rolling finger keeps its size');

const srv = await startServer(root), br = await launch();
async function open(viewport, touch, settings = {}, extra) {
  const ctx = await br.newContext({ viewport, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1, ...extra }), errs = [];
  await ctx.addInitScript(seedScript(20261214)); await ctx.addInitScript(settingsScript({ speed: 'fast', seats: 8, table: 'clubwpt', coach: 'after', autoFold: false, orbitReview: false, calibration: false, readOrbits: 0, ...settings }));
  await ctx.addInitScript(() => { window.__buzz = 0; Object.defineProperty(navigator, 'vibrate', { configurable: true, value: () => { window.__buzz++; return true; } }); });
  const p = await ctx.newPage(); p.setDefaultTimeout(60000); p.on('pageerror', e => errs.push(e.message)); p.errs = errs;
  await p.goto(srv.origin + '/'); await p.waitForFunction(() => window.__poker?.go);
  await p.evaluate(async () => { document.getElementById('modeCash').click(); const C = await import('/js/coach.js'); for (let t = 0; t < 400 && !C.hasTableAnswer(8); t++) await new Promise(r => setTimeout(r, 50)); await new Promise(r => setTimeout(r, 200)); }); // the charts are in: a bet goes in at once
  const cdp = touch ? await ctx.newCDPSession(p) : null;
  const T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  p.down = (x, y) => (touch ? T('touchStart', [[x, y]]) : Promise.all([p.mouse.move(x, y), p.mouse.down()]));
  p.to = (x, y) => (touch ? T('touchMove', [[x, y]]) : p.mouse.move(x, y));
  p.up = () => (touch ? T('touchEnd', []) : p.mouse.up());
  p.T = T; p.touch = touch; return p;
}
/* play on until it is his turn with a raise on offer (optionally: only where `want` holds) */
async function turn(p, want = () => true) {
  for (let k = 0; k < 1500; k++) {
    const s = await state(p);
    if (s.a.includes('next')) { await p.evaluate(() => document.querySelector('#actions [data-a=next]')?.click()); await sleep(40); continue; }
    if (s.a.includes('raise') && want(s)) { await sleep(450); return state(p); }
    if (s.a.length) await p.evaluate(() => { const L = window.__poker.game().legal(); window.__poker.act(L.canCheck ? 'check' : 'call'); });
    await sleep(40);
  }
  throw new Error('no turn');
}
const state = (p) => p.evaluate((key) => {
  const g = window.__poker.game(), h = g.players.find(q => q.isHero), a = [...document.querySelectorAll('#actions button[data-a]')].map(b => b.dataset.a), mine = a.length && !a.includes('next');
  const box = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 }; };
  const L = mine ? g.legal() : null, R = document.querySelector('#actions [data-a=raise]'), G = document.getElementById('betGhost');
  return { a, L, street: g.street, no: g.handNo, hist: g.history ? g.history.length : null, bet: h.bet, stack: h.stack, folded: h.folded, last: h.last, allIn: h.allIn, over: g.handOver,
    chips: [...document.querySelectorAll('#quick button')].map(b => ({ lab: b.dataset.l, to: +b.dataset.to, on: b.classList.contains('on'), lit: b.classList.contains('drag-on'), ...box(b) })),
    raise: R ? { to: +R.dataset.to, ...box(R) } : null, row: document.querySelector('.hero-bet-row').getBoundingClientRect().top, cards: box(document.getElementById('heroCards')),
    ghost: G ? { to: +G.dataset.to, text: G.innerText.replace(/\s+/g, ' '), ready: G.classList.contains('ready'), ...box(G) } : null, buzz: window.__buzz, sheet: document.getElementById('raiseSheet').classList.contains('on'), menu: document.getElementById('menu').classList.contains('on'), store: JSON.stringify(Object.fromEntries(Object.keys(localStorage).filter(k => k !== 'pc-sess-v1' /* the open-time clock ticks by itself */).sort().map(k => [k, localStorage[k]]))), pref: JSON.parse(localStorage[key] || '{}').settings?.pref || null };
}, SETTINGS_KEY);
/* the last raise he made, read from the engine */
const made = (p) => p.evaluate(() => { const g = window.__poker.game(), i = g.players.findIndex(q => q.isHero), h = (g.history || []).filter(x => x.seat === i); return h[h.length - 1] || null; });
const diff = (a, b) => { const A = JSON.parse(a.store), B = JSON.parse(b.store); return [...new Set([...Object.keys(A), ...Object.keys(B)])].filter(k => A[k] !== B[k]).map(k => [k, A[k]?.length, B[k]?.length]); };
const same = (a, b) => a.no === b.no && a.bet === b.bet && a.stack === b.stack && b.a.includes('raise');
async function drag(p, from, to, { steps = 8, hold = 200, pause = 12 } = {}) { await p.down(from.x, from.y); for (let i = 1; i <= steps; i++) { await p.to(from.x + (to.x - from.x) * i / steps, from.y + (to.y - from.y) * i / steps); await sleep(pause); } await sleep(hold); }
const near = (r) => ({ x: Math.min(r.r - 8, Math.max(r.l + 8, r.x)), y: r.y });

async function core(name, p) {
  /* 1. a size chip onto the felt bets exactly that size, in one motion */
  let s = await turn(p), c = s.chips.find(x => !['Min', 'All-in'].includes(x.lab)), n = s.no;
  await drag(p, near(c), { x: c.x + 60, y: s.row - 70 }, { hold: 250 });
  let m = await state(p);
  ok(m.ghost && m.ghost.to === c.to && m.ghost.ready && /BB/.test(m.ghost.text) && /% of the pot/.test(m.ghost.text), `${name}: chip ${c.lab} in hand reads BB and % of the pot (${m.ghost?.text})`, m.ghost);
  ok(m.ghost && (m.ghost.b < s.row - 70 - 15) && m.ghost.l >= 0 && m.ghost.r <= p.viewportSize().width, `${name}: the readout is clear of the finger and on screen`, m.ghost);
  ok(m.chips.filter(x => x.lit).map(x => x.to).join() === String(c.to), `${name}: its chip is lit in the row`, m.chips);
  if (shots) await p.screenshot({ path: `${shots}/drag-chip-${name}.png` });
  await p.up(); await sleep(60);
  let h = await made(p); ok(h && h.type === 'raise' && (h.amount ?? h.to) === c.to, `${name}: let go on the felt = bet ${c.to}`, { h, want: c.to });
  ok(!(await state(p)).ghost, `${name}: the chip is gone after the bet`);

  /* 2. Raise: up is bigger, every stop is legal, one tick each */
  s = await turn(p); await p.down(s.raise.x, s.raise.y); const line = Math.min(s.row - 12, s.raise.y - 48), seen = []; let b0 = s.buzz;
  await p.to(s.raise.x, s.raise.t - 3); await sleep(30);
  let y = line - 3; for (; y > line - 340 && y > 60; y -= 6) { await p.to(s.raise.x, y); await sleep(8); const g = (await state(p)).ghost; if (g && seen[seen.length - 1] !== g.to) seen.push(g.to);
    if (shots && seen.length === 3 && !p.shot) { p.shot = 1; await sleep(150); await p.screenshot({ path: `${shots}/drag-raise-${name}.png` }); } }
  m = await state(p);
  ok(seen[0] === s.raise.to && seen.every((v, i) => v >= s.L.minTo && v <= s.L.maxTo && (!i || v > seen[i - 1])), `${name}: Raise starts on its own size and climbs (${seen.join(' ')})`, { seen, L: s.L });
  ok(s.chips.filter(x => x.to >= s.raise.to).every(x => seen.includes(x.to)) && seen[seen.length - 1] === s.L.maxTo, `${name}: it stops on every usual size and ends on All-in`, { seen, chips: s.chips });
  ok(m.buzz - b0 === seen.length, `${name}: one light tick per size (${m.buzz - b0})`, [m.buzz - b0, seen.length]);
  await sleep(400); if (shots) await p.screenshot({ path: `${shots}/drag-allin-${name}.png` });
  /* 3. pull it back down: nothing happened */
  for (const yy of [line - 100, line + 30, s.raise.t - 8, s.raise.y]) { await p.to(s.raise.x, yy); await sleep(20); }
  await p.up(); await sleep(150); m = await state(p);
  ok(same(s, m) && m.raise.to === s.raise.to && m.store === s.store, `${name}: pulled back onto the button = nothing bet, picked or saved`, [s.raise.to, m.raise?.to, diff(s, m)]);

  /* 4. too quick for All-in: no bet, the size is only picked, and nothing is written to a store */
  const ai = s.chips.find(x => x.lab === 'All-in');
  await Promise.all([p.down(near(ai).x, ai.y), p.to(ai.x - 20, s.row - 20), p.to(ai.x - 40, s.row - 80), p.up()]); await sleep(150); m = await state(p);
  ok(same(s, m) && m.raise.to === s.L.maxTo, `${name}: a flicked All-in is picked, not bet`, [m.a, m.raise, s.L]);
  ok(m.store === s.store, `${name}: picking by drag writes no store`, diff(s, m));
  /* 5. released short of the felt */
  c = m.chips.find(x => x.lab === 'Min') || m.chips[0];
  await drag(p, near(c), { x: c.x, y: c.t - 8 }, { hold: 250 }); await p.up(); await sleep(120); m = await state(p);
  ok(same(s, m) && m.raise.to === c.to, `${name}: let go short of the felt = picked, not bet`, m.raise);
  /* 6. a shaky tap on a chip is still a tap */
  c = m.chips.find(x => !['Min', 'All-in'].includes(x.lab)); const at = near(c);
  if (p.touch) { await p.touchscreen.tap(at.x, at.y); } else { await p.down(at.x, at.y); await p.to(at.x + 6, at.y - 11); await p.up(); } await sleep(120); m = await state(p);
  ok(same(s, m) && m.raise.to === c.to, `${name}: a tap still picks the size`, m.raise);
  /* 7. his turn ends under his finger */
  await drag(p, m.raise, { x: m.raise.x, y: line - 20 }, { hold: 150 }); await p.evaluate(() => window.__poker.act('call')); await sleep(30); const before = await made(p);
  await p.up(); await sleep(40); h = await made(p);
  ok(before?.type !== 'raise' && !(await state(p)).ghost && (h?.type !== 'raise'), `${name}: a turn that ended takes the chip away`, { before, h });
  /* 8. tapping Raise and the sheet still work */
  s = await turn(p); if (p.touch) await p.touchscreen.tap(s.raise.x, s.raise.y); else await p.mouse.click(s.raise.x, s.raise.y); await sleep(60);
  h = await made(p); ok(h && h.type === 'raise', `${name}: tapping Raise still bets`, h);
  s = await turn(p); await p.click('#actions [data-a=more]'); await sleep(350); await p.fill('#raiseInput', '7.5'); await sleep(50);
  const g = await p.evaluate(() => ({ off: document.getElementById('raiseGo').disabled, t: document.getElementById('raiseGo').innerText, pre: [...document.querySelectorAll('#presets button')].map(b => b.dataset.l) }));
  ok(!g.off || /Min is/.test(g.t), `${name}: typed entry still answers (${g.t.replace(/\s+/g, ' ')})`, g); ok(g.pre.includes('Min') && g.pre.includes('All-in'), `${name}: Min and All-in in the sheet`, g.pre);
  await p.evaluate(() => document.getElementById('sheetBg').click()); await sleep(350);
}

async function phone() {
  const p = await open({ width: 430, height: 932 }, true); await core('phone', p);
  /* a second finger cancels */
  let s = await turn(p), a = [s.raise.x, s.raise.y], b = [s.raise.x, s.row - 60];
  await p.T('touchStart', [a]); await p.T('touchMove', [[a[0], s.row]]); await p.T('touchMove', [b]); await sleep(200); await p.T('touchStart', [b, [60, s.cards.y - 300]]); await sleep(60);
  let m = await state(p); ok(!m.ghost, 'phone: a second finger cancels'); await p.T('touchEnd', []); await sleep(100); m = await state(p); ok(same(s, m), 'phone: and nothing was bet', m.a);
  /* a lost touch cancels */
  await p.T('touchStart', [a]); await p.T('touchMove', [[a[0], s.row]]); await p.T('touchMove', [b]); await sleep(200); await p.T('touchCancel', []); await sleep(100); m = await state(p); ok(!m.ghost && same(s, m), 'phone: a lost touch cancels', m.a);
  /* swipe to fold: untouched, and also when checking is free (Levi) */
  const c = { x: s.cards.x - 20, y: s.cards.y }; await drag(p, c, { x: c.x, y: c.y - 160 }, { hold: 0 }); ok(!(await state(p)).ghost, 'phone: a card swipe picks up no chip'); await p.up(); await sleep(320);
  let f = await p.evaluate(() => { const g = window.__poker.game(); return g.players.find(q => q.isHero).folded || g.handOver; }); ok(f, 'phone: swipe up still folds');
  s = await turn(p, x => x.L.canCheck); await drag(p, c, { x: c.x, y: c.y - 160 }, { hold: 0 }); await p.up(); await sleep(320);
  const no = s.no; f = await p.evaluate((no) => { const g = window.__poker.game(); return g.handNo !== no || g.players.find(q => q.isHero).folded; }, no); ok(f, 'phone: swipe folds when checking is free');
  ok(!p.errs.length, 'phone: no page errors', p.errs); await p.context().close();
}
async function desk() {
  const p = await open({ width: 1366, height: 768 }, false); await core('desk', p);
  const s = await turn(p); await drag(p, s.raise, { x: s.raise.x, y: s.row - 60 }); await p.keyboard.press('r'); await p.keyboard.press('Escape'); await sleep(80); await p.up(); await sleep(120);
  let m = await state(p); ok(!m.ghost && same(s, m) && !m.menu, 'desk: Esc puts the chip back and stays at the table; other keys wait', { a: m.a, menu: m.menu });
  await p.keyboard.press('2'); await sleep(60); m = await state(p); ok(m.raise.to === s.chips[1].to, 'desk: number keys still pick a size', m.raise);
  await p.keyboard.press('r'); await sleep(80); const h = await made(p); ok(h?.type === 'raise', 'desk: R still bets', h);
  ok(!p.errs.length, 'desk: no page errors', p.errs); await p.context().close();
}
async function quiet() { /* sound off = no tick; reduced motion = no flying chip; a small phone; chips as the unit still shows BB */
  const p = await open({ width: 360, height: 640 }, true, { sound: false, unit: 'chips' }, { reducedMotion: 'reduce' }), s = await turn(p), c = s.chips[1];
  await drag(p, near(c), { x: c.x, y: s.row - 70 }); const m = await state(p);
  ok(m.ghost?.ready && / BB · \d+% of the pot/.test(m.ghost.text) && m.ghost.t >= 0 && m.ghost.l >= 0 && m.ghost.r <= 360, `small: chips unit still shows BB (${m.ghost?.text})`, m.ghost); ok(m.buzz === 0, 'small: Sound off = no tick', m.buzz);
  await p.up(); const n = await p.evaluate(() => document.querySelectorAll('.fly-chip').length); await sleep(60); const h = await made(p);
  ok(n === 0, 'small: reduced motion = no flying chip', n); ok(h?.type === 'raise', 'small: the bet is made', h); ok(!p.errs.length, 'small: no page errors', p.errs); await p.context().close();
}
async function sameRecord() { /* the same bet made by drag and by two taps leaves the same graded decision and the same settings but one: a drag saves no size habit */
  const one = async (how) => { const p = await open({ width: 390, height: 844 }, true), s = await turn(p), c = s.chips[2]; await sleep(2000); /* same think time: a bet made before the coach's answer has loaded is not stored, tapped or dragged */
    if (how === 'drag') { await drag(p, near(c), { x: c.x + 30, y: s.row - 70 }, { hold: 250 }); await p.up(); }
    else { await p.touchscreen.tap(near(c).x, c.y); await sleep(100); const r = (await state(p)).raise; await p.touchscreen.tap(r.x, r.y); }
    const n = s.no; let rec = null;
    for (let k = 0; k < 600 && !rec; k++) { await p.evaluate(() => { const q = [...document.querySelectorAll('#actions button[data-a]')].map(b => b.dataset.a); if (q.length && !q.includes('next')) { const L = window.__poker.game().legal(); window.__poker.act(L.canCheck ? 'check' : 'fold'); } });
      rec = await p.evaluate(async (n) => { const H = await import('/js/history.js'), h = H.clubHands().find(x => x.no === n); return h ? { all: h.decisions.map(d => d.street + ' ' + d.chosen), d: h.decisions.find(d => d.street === 'preflop' && d.chosen === 'r') || null } : null; }, n); await sleep(50); }
    await p.context().close(); return rec; };
  const ra = await one('drag'), rb = await one('tap'), a = ra?.d, b = rb?.d, keep = (r) => r && Object.fromEntries(Object.entries(r).filter(([k]) => !/^(t|ms|at|ts|time|id|tms|dt)$/i.test(k)));
  const A = keep(a), B = keep(b), off = A && B ? [...new Set([...Object.keys(A), ...Object.keys(B)])].filter(k => JSON.stringify(A[k]) !== JSON.stringify(B[k])).map(k => [k, A[k], B[k]]) : ['no record', ra?.all, rb?.all];
  ok(A && B && !off.length, `record: a dragged bet is stored and graded exactly like a tapped one (${A ? Object.keys(A).length : 0} fields)`, off);
}
for (const run of [phone, desk, quiet, sameRecord]) { /* one at a time: the machine is shared */
  try { await run(); } catch (e) { ok(false, `${run.name} finished`, String(e?.stack || e).slice(0, 400)); }
  for (const c of br.contexts()) await c.close();
}
await br.close(); srv.close(); console.log(bad ? `${bad} FAILED` : 'ALL PASS'); process.exit(bad ? 1 : 0);
