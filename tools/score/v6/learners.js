// Gauge v6 simulated learners: specs, answer policy (decided from what is on screen), in-page injection through the
// app's own recording functions, Today/Drills session driver, and the shared multi-day simulations (memoised).
import { mulberry32, newPage, closePage, sleep, visCount, isVis, visText, visAttr, tap, waitVis, reload, DAY, T0, scoreScreen, scoreAnswerRow } from './lib.js';

const UTG = { key: 'UTG first in|too loose', pos: 'UTG', sit: 'first in', dir: 'loose', ev: 1.5, spot: /UTG\W+folded to you/i, word: 'utg' };
const BBL = { key: 'BB vs open|too tight', pos: 'BB', sit: 'vs open', dir: 'tight', ev: 1.2, spot: /BB\W+\w+\W+opens/i, word: 'bb' };
const FLOPL = { key: 'flop facing a bet|too loose', street: 'flop', facing: true, dir: 'loose', ev: 1.5, spot: /^flop\b.*facing/i, word: 'flop' };
// HEAL W1-WIRE (B-255/B-252): planted leaks cost more than the 1 BB Fine bar; at 0.15-0.30 BB the one scale grades them Fine (no leak)
const improving = (d) => 0.7 - 0.6 * (Math.min(d, 8) - 1) / 7; // 0.7 on day 1 -> 0.1 on day 8
export const LEARNERS = {
  'L-improve': { seed: 710001, leaks: [UTG, BBL], err: improving, drillsPerDay: 12, livePerLeak: 12, dec: 1 },
  'L-stagnant': { seed: 710002, leaks: [UTG, BBL], err: () => 0.7, drillsPerDay: 24, livePerLeak: 24, dec: 2 },
  'L-post': { seed: 710003, leaks: [FLOPL], err: improving, drillsPerDay: 12, livePerLeak: 12, dec: 1 },
  'L-fresh': { seed: 710004, leaks: [], err: () => 0, drillsPerDay: 12, livePerLeak: 0, dec: 1 },
  'L-old': { seed: 710005, leaks: [], err: () => 0, drillsPerDay: 12, livePerLeak: 0, dec: 1 },
};
export const thinkDrill = (rng) => 6 + rng() * 8, thinkHand = (rng) => 20 + rng() * 20; // simulated seconds

export function section(env, name) {
  const L = LEARNERS[name];
  return (env.learners[name] ||= { seed: L.seed, days: 0, decisions: 0, drillAnswers: 0, liveAnswers: 0, planted: {}, measured: {}, steps: { ui: [], module: [] }, notes: [] });
}
export const ui = (S, what) => S.steps.ui.push(what), mod = (S, what) => S.steps.module.push(what);

// per-leak ordered log of realised outcomes (1 = no planted error)
export function Log() { const m = {}; return { add(k, ok) { (m[k] ||= []).push(ok ? 1 : 0); }, all: m, acc(k, n) { const a = (m[k] || []).slice(n ? -n : 0); return a.length ? a.reduce((s, x) => s + x, 0) / a.length : null; }, n: (k) => (m[k] || []).length }; }

// ---------- reading what is on screen ----------
export async function readDrill(p) {
  return p.evaluate(() => {
    const vis = (e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 1 && r.height > 1 && c.display !== 'none' && c.visibility !== 'hidden'; };
    const root = [...document.querySelectorAll('[data-judgment^="drill"]')].find(vis); if (!root) return null;
    const btns = [...root.querySelectorAll('.drill-acts .btn')].filter(vis);
    const done = !btns.length || btns.every(b => b.disabled);
    return { judgment: root.dataset.judgment, solver: root.dataset.solver || '', leak: root.getAttribute('data-leak'), why: root.getAttribute('data-why'),
      spot: (root.querySelector('.drill-spot')?.innerText || '').trim(), leakLine: (root.querySelector('.drill-leak')?.innerText || '').trim(),
      labels: btns.map(b => (b.innerText || '').trim()), done, hasLeakLine: !!root.querySelector('.drill-leak') };
  });
}
export function bestIndex(d) {
  const m = /best:(\d+)/.exec(d.solver); if (m) return +m[1];
  const s = (d.solver || '').trim().toLowerCase(); if (!s) return 0;
  let i = d.labels.findIndex(l => l.toLowerCase() === s); if (i < 0) i = d.labels.findIndex(l => l.toLowerCase().startsWith(s)); if (i < 0 && /^[a-z]$/.test(s)) i = s.charCodeAt(0) - 97;
  return i < 0 ? 0 : i;
}
const isFold = (l) => /^fold/i.test(l);
// Which planted leak (if any) does this on-screen spot belong to? Decided from the spot text, never from a hint.
export function leakFor(L, d) { return L.leaks.find(k => k.spot.test(d.spot)) || null; }
// answer policy: solver's top option unless the planted leak fires (seeded RNG, current error probability)
export function chooseAnswer(L, d, rng, day) {
  const best = bestIndex(d), lk = leakFor(L, d);
  if (!lk) return { idx: best, correct: true, leak: null, fired: false };
  const err = L.err(day), fire = rng() < err;
  let wrong = -1;
  if (lk.dir === 'loose' && isFold(d.labels[best] || '')) wrong = d.labels.findIndex(l => !isFold(l));      // plays a hand the solver folds
  if (lk.dir === 'tight' && !isFold(d.labels[best] || '')) wrong = d.labels.findIndex(l => isFold(l));     // folds a hand the solver defends
  if (fire && wrong >= 0) return { idx: wrong, correct: false, leak: lk.key, fired: true };
  return { idx: best, correct: true, leak: lk.key, fired: false };
}

// ---------- module-level injection through the app's own recording paths ----------
export async function injectLive(p, leak, n, errP, rng, tOffsetMs = 0) {
  // outcome list decided here (seeded), recorded in-page through history.js beginHand/logDecision/endHand
  const outs = Array.from({ length: n }, () => rng() >= errP); // true = correct
  await p.evaluate(async ([leak, outs]) => {
    const H = await import('/js/history.js');
    for (const ok of outs) {
      const post = !!leak.street;
      const mix = leak.dir === 'loose' ? [{ t: 'f', label: 'Fold', freq: 0.97 }, { t: 'r', label: 'Raise', freq: 0.03 }, { t: 'c', label: 'Call', freq: 0 }]
        : [{ t: 'f', label: 'Fold', freq: 0 }, { t: 'c', label: 'Call', freq: 0.8 }, { t: 'r', label: 'Raise', freq: 0.2 }];
      const wrong = leak.dir === 'loose' ? (post ? 'c' : 'r') : 'f', right = leak.dir === 'loose' ? 'f' : 'c';
      const chosen = ok ? right : wrong;
      const vals = leak.dir === 'loose' ? [0, -leak.ev, -leak.ev] : [-leak.ev, 0, -0.05];
      const game = { players: [{ isHero: true, cards: [[2, 0], [7, 1]], stack: 100, totalIn: 0, folded: false, out: false, shown: false }], positions: () => [leak.pos || 'BB'], bb: 1, board: [], result: {} };
      H.beginHand(game);
      const rec = { street: post ? 'flop' : 'preflop', pos: leak.pos || 'BB', hand: ok ? 'T9s' : '72o', chosen, grade: ok ? 'Best' : 'Mistake', gcls: ok ? 'g' : 'r', mix, pick: ok ? 'x' : 'y', quality: 'exact', facing: !!leak.facing || leak.sit === 'vs open', sit: leak.sit || undefined, pot: 6, values: vals, board: post ? [5, 17, 30] : [] };
      if (!ok) rec.leak = H.leakOf(rec);
      H.logDecision(rec);
      H.endHand(game);
    }
  }, [leak, outs]);
  return outs;
}
const STEPS = [1, 3, 7, 16];
// drill answers recorded the way drills.js does (history.recordDrill + schedule.record). ids per leak: 10 fixed hand classes.
export async function injectDrills(p, leak, n, errP, rng, model) {
  const outs = [];
  for (let i = 0; i < n; i++) {
    const cls = Math.floor(rng() * 10) + (leak.key.startsWith("UTG") ? 300 : leak.street ? 400 : 350), ok = rng() >= errP;
    const label = leak.street ? 'Flop · IP, facing a 4 BB bet' : (leak.pos === 'UTG' ? 'UTG · folded to you' : 'BB · BTN opens');
    const id = `6|${label}|${cls}`, prev = model[id];
    const step = !ok ? 0 : !prev ? 1 : Math.min(prev.step + 1, STEPS.length - 1);
    model[id] = { step, seen: (prev?.seen || 0) + 1 };
    outs.push([id, ok, label, cls]);
  }
  await p.evaluate(async ([outs, type]) => {
    const H = await import('/js/history.js'), S = await import('/js/schedule.js');
    for (const [id, ok, label, cls] of outs) { H.recordDrill(ok, { n: 6, label, cls, box: 0, review: false, type }); S.record('pre', id, ok, { n: 6, label, cls }); }
  }, [outs, 'preflop ' + (leak.pos || '') + ' ' + (leak.sit || leak.street)]);
  return outs.map(o => o[1]);
}

// ---------- the table (Today "hands" step): answer from the coach module's solver mix, never opening the coach UI ----------
export async function playTableDecision(p, L, rng, day, log) {
  const info = await p.evaluate(() => {
    const a = [...document.querySelectorAll('#actions button[data-a]')].filter(b => b.getBoundingClientRect().width > 1);
    const cs = window.__poker?.coach?.();
    const g = window.__poker?.game?.();
    return { acts: a.map(b => b.dataset.a), mix: cs && cs.mix ? cs.mix.map(m => ({ t: m.t, freq: m.freq })) : null, pos: cs?.pos || null, facing: !!(g && g.toCall && g.toCall() > 0), street: g?.street };
  });
  if (!info.acts.length) return null;
  if (info.acts.includes('next') || info.acts.includes('replay')) return { next: true };
  let pick = null;
  if (info.mix && info.mix.length) pick = info.mix.reduce((a, b) => (b.freq > a.freq ? b : a)).t;
  let leak = null, fired = false;
  const top = pick;
  const lk = L.leaks.find(k => (k.pos && info.street === 'preflop' && info.pos === k.pos && ((k.dir === 'loose' && top === 'f') || (k.dir === 'tight' && top && top !== 'f'))) || (k.street && info.street === k.street && info.facing && k.dir === 'loose' && top === 'f'));
  if (lk) { leak = lk.key; fired = rng() < L.err(day); if (fired) pick = lk.dir === 'tight' ? 'f' : (info.acts.includes('c') ? (lk.street ? 'c' : 'r') : 'r'); log?.add(lk.key, !fired); }
  if (!pick || !info.acts.includes(pick)) pick = info.acts.includes('c') ? 'c' : info.acts[0];
  await tap(p, `#actions button[data-a="${pick}"]`);
  return { pick, leak, fired };
}

// ---------- a session through the real UI ----------
// Today when #modeToday exists; otherwise the existing Drills screen (so main still gets a real number).
// Returns {mode, items[], seconds, steps[], summary, uiClicks}
export async function driveSession(env, p, name, day, rng, log, o = {}) {
  const L = LEARNERS[name], S = section(env, name), maxDrills = o.maxDrills ?? (L.drillsPerDay), res = { mode: null, items: [], seconds: 0, steps: [], summary: null, hands: 0, placement: null };
  const answer = async (stepName) => {
    const d = await readDrill(p); if (!d || d.done) return false;
    const a = chooseAnswer(L, d, rng, day);
    const think = thinkDrill(rng); res.seconds += think; await p.clock.fastForward(Math.round(think * 1000)).catch(() => {});
    await scoreScreen(env, p, (p.__desktop ? 'desktop ' : 'phone ') + (stepName || 'drill'));
    await scoreAnswerRow(env, p, d.spot);
    const btns = await p.$$('.drill-acts .btn'); const b = btns[a.idx] || btns[0];
    await b.click({ timeout: 3000 }).catch(() => {});
    if (a.leak) log?.add(a.leak, a.correct);
    S.decisions++; S.drillAnswers++;
    res.items.push({ step: stepName, judgment: d.judgment, spot: d.spot, leakAttr: d.leak, why: d.why, hasLeakLine: d.hasLeakLine, leakLine: d.leakLine, solver: d.solver, planted: a.leak, fired: a.fired, correct: a.correct, think, labels: d.labels, label: d.labels[a.idx] });
    if (env.mods.vetoes?.detectRewards && o.watchRewards) { const r = await env.mods.vetoes.detectRewards(p).catch(() => []); if (r.length) (o.rewards ||= []).push(...r); }
    return true;
  };
  const nextBtn = async () => (await tap(p, '.drill-next-bar .btn, [data-next]')) || (await tap(p, '[data-today-next]'));
  if (await isVis(p, '#modeToday')) {
    res.mode = 'today'; ui(S, `day ${day}: Today session via #modeToday`);
    await tap(p, '#modeToday'); await sleep(300);
    res.t0 = Date.now();
    for (let it = 0; it < 120; it++) {
      const step = await visAttr(p, '[data-today]', 'data-today');
      if (it === 0) res.firstDecisionMs = null;
      if (step && res.steps[res.steps.length - 1] !== step) res.steps.push(step);
      if (!res.placementLeak) { const pl = await p.evaluate(() => { const e = [...document.querySelectorAll('[data-placement-leak]')].find(x => x.getBoundingClientRect().width > 1); return e ? { key: e.dataset.placementLeak, text: (e.innerText || '').trim().slice(0, 80) } : null; }); if (pl) res.placementLeak = pl; }
      if (step === 'summary') { res.summary = await readSummary(p); res.logSnap = Object.fromEntries(Object.entries(log?.all || {}).map(([k, v]) => [k, v.slice()])); await scoreScreen(env, p, 'phone summary'); break; }
      if (step === 'plan') { await scoreScreen(env, p, 'phone plan'); if (!(await tap(p, '[data-today-start]'))) await tap(p, '[data-today-next]'); await sleep(250); continue; }
      if (step === 'hands') {
        let guard = 0; res.hands++;
        while ((await visAttr(p, '[data-today]', 'data-today')) === 'hands' && guard++ < 200) {
          const r = await playTableDecision(p, L, rng, day, log);
          if (r?.next) { await tap(p, '#actions button[data-a="next"]') || await tap(p, '[data-today-next]'); res.seconds += 0; }
          else if (r) { const th = thinkHand(rng); res.seconds += th; S.decisions++; S.liveAnswers++; await p.clock.fastForward(Math.round(th * 1000)).catch(() => {}); }
          else { await sleep(120); await tap(p, '[data-today-return], [data-today-next]'); }
        }
        continue;
      }
      if (await answer(step)) { if (res.firstDecisionMs == null && res.t0) res.firstDecisionMs = Date.now() - res.t0; await sleep(150); await nextBtn(); await sleep(200); continue; }
      if (res.firstDecisionMs == null && (await readDrill(p))) res.firstDecisionMs = Date.now() - res.t0;
      if (!(await nextBtn())) await sleep(200);
    }
    res.placement = res.steps.includes('placement');
    return res;
  }
  // fallback: existing Drills screen
  res.mode = 'drills'; ui(S, `day ${day}: Drills screen via #modeDrills`);
  await tap(p, '#modeDrills'); res.t0 = Date.now();
  for (let i = 0; i < maxDrills; i++) {
    if (!(await waitVis(p, '[data-judgment^="drill"] .drill-acts .btn', 20000))) break;
    if (res.firstDecisionMs == null) res.firstDecisionMs = Date.now() - res.t0;
    if (!(await answer('drill'))) break;
    await sleep(120);
    if (!(await tap(p, '.drill-next-bar .btn, [data-next]'))) break;
  }
  await scoreScreen(env, p, 'phone drills');
  return res;
}
export async function readSummary(p) {
  return p.evaluate(() => {
    const t = (e) => (e.innerText || '').trim();
    return { rows: [...document.querySelectorAll('[data-leak-row]')].map(e => ({ leak: e.dataset.leak, before: e.dataset.accBefore, now: e.dataset.accNow, text: t(e).slice(0, 120) })),
      bb: [...document.querySelectorAll('[data-bb-saved]')].map(t), due: [...document.querySelectorAll('[data-due-tomorrow]')].map(e => ({ why: e.getAttribute('data-why'), text: t(e).slice(0, 100) })),
      earned: [...document.querySelectorAll('[data-earned]')].map(e => ({ kind: e.dataset.earned, leak: e.dataset.leak, text: t(e).slice(0, 80) })) };
  });
}

// ---------- shared simulations (memoised per run) ----------
const store = (p) => p.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; });
export { store };
const dueNow = (p) => p.evaluate(async () => { const S = await import('/js/schedule.js'); return S.dueItems().length; });

// 8 days for L-improve (+ days 9-10 pushed back up). Observations only; scoring lives in cats/.
export async function simImprove(env) {
  const name = 'L-improve', L = LEARNERS[name], S = section(env, name), rng = mulberry32(L.seed), log = Log(), model = {};
  const obs = { name, home: {}, earlyClosed: [], day1: null, day2: null, final: null, reopen: null, log, model, l: L };
  S.planted = { 'UTG first in: too loose': 'error 0.7 -> 0.1 over 8 days', 'BB vs BTN open: too tight': 'error 0.7 -> 0.1 over 8 days' };
  const p = await newPage(env, { seed: L.seed });
  obs.page = p;
  try {
    // prior play (history before day 1), at error 0.7
    await p.clock.setSystemTime(T0 - DAY);
    for (const lk of L.leaks) { const outs = await injectLive(p, lk, 30, 0.7, rng); outs.forEach(ok => log.add(lk.key, ok)); }
    mod(S, 'day 0: 30 live decisions per leak via history.js'); S.decisions += 60; S.liveAnswers += 60;
    obs.topLeak = await p.evaluate(async () => { const H = await import('/js/history.js'); return H.topLeaks(3).map(l => ({ key: l.key, label: l.label, n: l.n, ev: l.ev })); });
    // day 1
    await p.clock.setSystemTime(T0); await reload(p);
    obs.home.d1 = await readHome(p);
    obs.day1 = await driveSession(env, p, name, 1, rng, log, {});
    obs.day1.dueAfter = await dueNow(p).catch(() => null);
    for (const lk of L.leaks) { const outs = await injectLive(p, lk, L.livePerLeak, L.err(1), rng); outs.forEach(ok => log.add(lk.key, ok)); S.decisions += outs.length; S.liveAnswers += outs.length; }
    mod(S, 'day 1: 12 live decisions per leak via history.js');
    obs.sched1 = await p.evaluate(async () => { const S = await import('/js/schedule.js'); return { today: S.dayOf(), items: S.dueItems().length }; }).catch(() => null);
    for (let d = 2; d <= 8; d++) {
      await p.clock.setSystemTime(T0 + (d - 1) * DAY); await reload(p);
      obs.home['d' + d] = await readHome(p);
      obs.home['d' + d].schedDue = await dueNow(p).catch(() => null);
      obs.earlyClosed[d] = await closedVisible(p);
      if (d === 2) { // misses from day 1 should come back first: open the next session and record which spots it serves
        obs.day2 = await driveSession(env, p, name, 2, rng, log, { maxDrills: 6 });
        obs.day2.schedBefore = obs.home.d2.schedDue;
      } else if (d === 8) {
        obs.day8 = await driveSession(env, p, name, 8, rng, log, { maxDrills: 12 });
      }
      for (const lk of L.leaks) {
        const outs = await injectLive(p, lk, L.livePerLeak, L.err(d), rng); outs.forEach(ok => log.add(lk.key, ok));
        const dr = await injectDrills(p, lk, d === 8 ? 0 : 6, L.err(d), rng, model); dr.forEach(ok => log.add(lk.key, ok));
        S.decisions += outs.length + dr.length; S.liveAnswers += outs.length; S.drillAnswers += dr.length;
      }
      S.days = d;
    }
    mod(S, 'days 2-8: 12 live + 6 drill results per leak per day via history.js/schedule.js (day 2 and 8 sessions via UI)');
    obs.final = await readLeakScreens(env, p);
    obs.chancesN = {}; for (const lk of L.leaks) obs.chancesN[lk.key] = log.n(lk.key);
    // push the error back up: two days at 0.7, then look again
    for (let d = 9; d <= 10; d++) {
      await p.clock.setSystemTime(T0 + (d - 1) * DAY); await reload(p);
      for (const lk of L.leaks) { const outs = await injectLive(p, lk, 24, 0.7, rng); outs.forEach(ok => log.add(lk.key, ok)); S.decisions += outs.length; S.liveAnswers += outs.length; }
    }
    mod(S, 'days 9-10: error pushed back to 0.7 (24 live per leak per day)');
    await reload(p); obs.reopen = await readLeakScreens(env, p);
  } catch (e) { obs.error = String(e.message || e); S.notes.push('error: ' + obs.error.slice(0, 200)); }
  S.measured = Object.fromEntries(Object.keys(log.all).map(k => [k, { n: log.n(k), accAll: round(log.acc(k)), accLast20: round(log.acc(k, 20)), accLast12: round(log.acc(k, 12)) }]));
  return obs;
}
const round = (x) => x == null ? null : Math.round(x * 1000) / 1000;
export const readHome = (p) => p.evaluate(async () => {
  const t = (s) => { const e = document.querySelector(s); return e ? (e.innerText || '').trim() : null; };
  const dc = document.querySelector('[data-due-count]');
  return { dueCountText: dc ? (dc.innerText || dc.textContent || '').trim() : null, dueCountVisible: !!dc && dc.getBoundingClientRect().width > 1, dueSub: t('#dueSub'), today: t('#modeToday'), ladder: t('#modeLadder') };
});
export const closedVisible = (p) => p.evaluate(() => [...document.querySelectorAll('[data-earned="leak-closed"],[data-earned="personal-best"]')].filter(e => e.getBoundingClientRect().width > 1).length);
// open the "why you're losing" screen; read leak states + any earned elements; then back out
export async function readLeakScreens(env, p) {
  const out = { states: [], earned: [], summary: null, text: null };
  if (await tap(p, '#menuLeaks')) {
    await sleep(500); await scoreScreen(env, p, 'phone leaks');
    out.states = await p.evaluate(() => [...document.querySelectorAll('[data-leak-state]')].map(e => ({ state: e.dataset.leakState, leak: e.dataset.leak || null, text: (e.innerText || '').trim().slice(0, 100), accBefore: e.dataset.accBefore, accNow: e.dataset.accNow })));
    out.earned = await p.evaluate(() => [...document.querySelectorAll('[data-earned]')].filter(e => e.getBoundingClientRect().width > 1).map(e => ({ kind: e.dataset.earned, leak: e.dataset.leak, before: e.dataset.accBefore, now: e.dataset.accNow })));
    out.text = await visText(p, '#panel') ;
    await tap(p, '#panelBack'); await sleep(200);
  }
  out.chances = await p.evaluate(async () => { try { const C = await import('/js/chances.js'); return C.summary ? C.summary() : 'no summary'; } catch (e) { return null; } });
  return out;
}

export async function simStagnant(env) {
  const name = 'L-stagnant', L = LEARNERS[name], S = section(env, name), rng = mulberry32(L.seed), log = Log(), model = {};
  S.planted = { 'UTG first in: too loose': 'error stays 0.7', 'BB vs BTN open: too tight': 'error stays 0.7' };
  const obs = { name, rewards: [], earned: [], pbSeen: 0 };
  const p = await newPage(env, { seed: L.seed });
  try {
    await p.clock.setSystemTime(T0 - DAY);
    for (const lk of L.leaks) { const o = await injectLive(p, lk, 30, 0.7, rng); o.forEach(ok => log.add(lk.key, ok)); }
    mod(S, 'day 0: 30 live per leak via history.js');
    for (let d = 1; d <= 8; d++) {
      await p.clock.setSystemTime(T0 + (d - 1) * DAY); await reload(p);
      if (d === 1 || d === 8) { const r = await driveSession(env, p, name, d, rng, log, { watchRewards: true, rewards: obs.rewards, maxDrills: 24 }); obs['day' + d] = r; if (r.summary) obs.earned.push(...r.summary.earned); }
      for (const lk of L.leaks) {
        const o = await injectLive(p, lk, L.livePerLeak, 0.7, rng); o.forEach(ok => log.add(lk.key, ok));
        const dr = await injectDrills(p, lk, d === 1 ? 0 : 12, 0.7, rng, model); dr.forEach(ok => log.add(lk.key, ok));
        S.decisions += o.length + dr.length; S.liveAnswers += o.length; S.drillAnswers += dr.length;
      }
      S.days = d; obs.earned.push(...(await p.evaluate(() => [...document.querySelectorAll('[data-earned]')].filter(e => e.getBoundingClientRect().width > 1).map(e => ({ kind: e.dataset.earned, day: 'home' }))))); 
      if (env.mods.vetoes?.detectRewards) obs.rewards.push(...(await env.mods.vetoes.detectRewards(p).catch(() => [])));
    }
    mod(S, 'days 1-8: 24 live + 12 drill results per leak per day via history.js (days 1 and 8 sessions via UI)');
    const lk = await readLeakScreens(env, p); obs.leaks = lk; obs.earned.push(...lk.earned);
    if (env.mods.vetoes?.detectRewards) obs.rewards.push(...(await env.mods.vetoes.detectRewards(p).catch(() => [])));
    // progress screen (personal best lives there on main)
    if (await tap(p, '#menuProgress')) { await sleep(500); if (env.mods.vetoes?.detectRewards) obs.rewards.push(...(await env.mods.vetoes.detectRewards(p).catch(() => []))); await tap(p, '#panelBack'); }
  } catch (e) { obs.error = String(e.message || e); S.notes.push('error: ' + obs.error.slice(0, 200)); }
  S.measured = Object.fromEntries(Object.keys(log.all).map(k => [k, { n: log.n(k), accAll: round(log.acc(k)) }]));
  closePage(p); return obs;
}

// L-post: postflop leak only; history seeded with 30 flop-facing-bet leaks, no drills yet (drills.n = 0, i.e. fresh)
export async function simPost(env) {
  const name = 'L-post', L = LEARNERS[name], S = section(env, name), rng = mulberry32(L.seed), log = Log();
  S.planted = { 'flop facing a bet: too loose': 'error 0.7 -> 0.1 (day 1 at 0.7)' };
  const obs = { name };
  const p = await newPage(env, { seed: L.seed });
  try {
    await p.clock.setSystemTime(T0 - DAY);
    const o = await injectLive(p, FLOPL, 30, 0.7, rng); o.forEach(ok => log.add(FLOPL.key, ok)); S.decisions += 30; S.liveAnswers += 30;
    mod(S, 'day 0: 30 live flop-facing-a-bet decisions via history.js');
    await p.clock.setSystemTime(T0); await reload(p);
    obs.day1 = await driveSession(env, p, name, 1, rng, log, { maxDrills: 10 });
    obs.day1Mode = obs.day1.mode; S.days = 1;
  } catch (e) { obs.error = String(e.message || e); S.notes.push('error: ' + obs.error.slice(0, 200)); }
  S.measured = Object.fromEntries(Object.keys(log.all).map(k => [k, { n: log.n(k), accAll: round(log.acc(k)) }]));
  closePage(p); return obs;
}

export async function simFresh(env) {
  const name = 'L-fresh', S = section(env, name), rng = mulberry32(LEARNERS[name].seed), log = Log();
  const obs = { name };
  const p = await newPage(env, { seed: LEARNERS[name].seed });
  try {
    obs.home = await readHome(p);
    obs.day1 = await driveSession(env, p, name, 1, rng, log, { maxDrills: 10 });
    S.days = 1;
    obs.after = await p.evaluate(() => ({ placementLeak: [...document.querySelectorAll('[data-placement-leak]')].map(e => ({ key: e.dataset.placementLeak, vis: e.getBoundingClientRect().width > 1, text: (e.innerText || '').trim().slice(0, 80) })) }));
  } catch (e) { obs.error = String(e.message || e); S.notes.push('error: ' + obs.error.slice(0, 200)); }
  closePage(p); return obs;
}
export function memo(env, key, fn) { return (env.memo[key] ||= fn(env)); }
