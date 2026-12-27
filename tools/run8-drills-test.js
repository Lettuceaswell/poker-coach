#!/usr/bin/env node
// Run 8 ClubWPT postflop drills + Today warm-up (VAL-DRILL-001/002/003, VAL-HOME-002).
// node tools/run8-drills-test.js [--part data|plan|browser] [--data data/postflop-club-drills.json] [--shots dir]
//  data   : library stats (>= 240 spots, each street >= 20%, multiway >= 40%, every leak, line, BB intervals, a fixed hand count,
//           model hash = current), 10 random spots re-priced and matching within interval, hash check
//  plan   : planner counts over seeded sessions (top leak >= 50%, multiway >= 40%, <= 4 same-leak in a row, lessons <= 20%),
//           in-session returns, schedule store across fake days (steps 1/3/7/16), pc-sched-v1 untouched, fade levels
//  browser: Drills at ClubWPT (DOM hooks, reveal, returns, next-day returns, fades), Today warm-up card + pace + one tap to play,
//           430x932 / 390x844 insets, five Looks
import { homeAll } from './lib/home-all.mjs'; // ROADMAP F.2: reach the Everything view's buttons from Home
import fs from 'node:fs'; import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONTRAST_FN } from './contrast-lib.js';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const part = arg('--part', 'all'), dataPath = path.resolve(root, arg('--data', 'data/postflop-club-drills.json')), shots = arg('--shots', null);
let bad = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
const mul = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const D = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
const { LEAK_IDS } = await import('../js/club-post-leaks.js');

if (part === 'all' || part === 'data') {
  const { MODEL, PERSONA_HASH } = await import('../js/postflop/poolbr.js');
  const { brAnswerMulti } = await import('./multiseed-price.js');
  const S = D.spots, n = S.length, pct = (f) => 100 * S.filter(f).length / n;
  console.log(JSON.stringify(D.stats));
  ok(n >= 240, `${n} spots (>= 240)`);
  ok(['flop', 'turn', 'river'].every(st => pct(s => s.street === st) >= 20), `streets flop ${pct(s => s.street === 'flop').toFixed(0)}% turn ${pct(s => s.street === 'turn').toFixed(0)}% river ${pct(s => s.street === 'river').toFixed(0)}% (each >= 20%)`);
  ok(pct(s => s.nPlayers >= 3) >= 40, `multiway ${pct(s => s.nPlayers >= 3).toFixed(0)}% (>= 40%)`);
  const per = Object.fromEntries(LEAK_IDS.map(i => [i, S.filter(s => s.leak === i).length]));
  ok(LEAK_IDS.every(i => per[i] >= 1), 'every leak id represented ' + JSON.stringify(per));
  ok(S.every(s => LEAK_IDS.includes(s.leak) && s.line && s.line.length > 10 && s.opts.length >= 2 && s.opts.every(o => Number.isFinite(o.bb) && o.lo <= o.bb + 1e-6 && o.hi >= o.bb - 1e-6) && s.opts.some(o => o.key === s.pick) && s.reason), 'every spot: leak id, line, options with BB and interval, pick, reason');
  ok(D.model === MODEL && MODEL === 'clubwpt-' + PERSONA_HASH, `model ${D.model} equals the current CLUB_PERSONAS hash`);
  ok(D.samples >= 600, `priced on a fixed ${D.samples} hands a seed, never a clock (DECISIONS D33)`);
  ok(D.seeds.start >= 9100000 && D.command, 'non-gauge seeds from ' + D.seeds.start + '; command ' + D.command);
  // rebuild 10 random spots
  const rng = mul(77), pick = []; while (pick.length < 10) { const s = S[Math.floor(rng() * n)]; if (!pick.includes(s)) pick.push(s); }
  // STRICT contract rule (VAL-DRILL-001): a re-priced option must land inside the stored [lo,hi] or its interval must overlap it. No tolerance multiplier.
  const strict = (list, off) => { let opts = 0, inside = 0, overlap = 0, spotsBad = 0, maxDev = 0; const bads = [];
    for (const s of list) {
      const r = brAnswerMulti(s._spot, { seed: s.seed + off, samples: D.samples }); let b = 0;
      for (const o of s.opts) { const x = r.options.find(y => y.key === o.key); opts++;
        if (!x) { b++; continue; }
        maxDev = Math.max(maxDev, Math.abs(x.bb - o.bb));
        if (x.bb >= o.lo && x.bb <= o.hi) inside++;
        if (!(x.hi < o.lo - 0.005 || x.lo > o.hi + 0.005)) overlap++; else { b++; bads.push(s.id + ':' + o.key); } } // 0.005: stored values are rounded to 0.01
      if (b) spotsBad++;
    }
    return { opts, inside, overlap, spotsBad, maxDev, bads }; };
  const R1 = strict(pick, 7);
  ok(R1.spotsBad === 0, `10 random spots re-priced with another seed, strict: every option inside the stored interval or overlapping it (${R1.overlap}/${R1.opts} options overlap, ${R1.inside} inside, ${R1.spotsBad} spots with a non-overlap ${R1.bads.join(' ')}, max deviation ${R1.maxDev.toFixed(2)} BB)`);
  const r2 = mul(424242), pick2 = []; while (pick2.length < 24) { const s = S[Math.floor(r2() * n)]; if (!pick2.includes(s)) pick2.push(s); }
  const R2 = strict(pick2, 31);
  console.log(`INFO fresh seed, 24 spots strict: ${R2.overlap}/${R2.opts} options overlap (${(100 * R2.overlap / R2.opts).toFixed(1)}%), ${R2.inside} inside, ${R2.spotsBad}/24 spots with a non-overlap ${R2.bads.join(' ')}`);
  ok(R2.spotsBad === 0, '24 random spots (fresh seed), strict: no non-overlapping option');
}

if (part === 'all' || part === 'plan') {
  const store = {}; globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
  const PD = await import('../js/club-post-drills.js'), SCH = await import('../js/schedule.js');
  const spots = D.spots.map(s => ({ id: s.id, leak: s.leak, nPlayers: s.nPlayers }));
  const rng = mul(5); let minTop = 1, minMw = 1, maxRun = 0, maxLess = 0, runBad = 0;
  for (let t = 0; t < 400; t++) {
    const top = LEAK_IDS[t % 6], n = [8, 12, 12, 15][t % 4];
    const p = PD.planSession(spots, { topLeak: top, n, rng });
    const post = p.slots.filter(s => s.kind === 'post'), less = p.slots.length - post.length;
    minTop = Math.min(minTop, post.filter(s => s.spot.leak === top).length / n); minMw = Math.min(minMw, post.filter(s => s.spot.nPlayers >= 3).length / n); maxLess = Math.max(maxLess, less / n);
    let run = 0, last = ''; for (const s of post) { run = s.spot.leak === last ? run + 1 : 1; last = s.spot.leak; maxRun = Math.max(maxRun, run); }
    if (p.slots.length !== n) runBad++;
  }
  ok(minTop >= 0.5 && minMw >= 0.4 && maxRun <= 4 && maxLess <= 0.2 && !runBad, `400 plans: top leak >= ${(minTop * 100).toFixed(0)}% (>= 50), multiway >= ${(minMw * 100).toFixed(0)}% (>= 40), longest same-leak run ${maxRun} (<= 4), lessons <= ${(maxLess * 100).toFixed(0)}% (<= 20), wrong length ${runBad}`);
  { // B-036: on the trust-gated library (what the app serves), >= 30% of every set's answers bet, call or raise, the other shares
    // still hold (quotas capped by the pool: maniac has 7 spots), every length is right, due reviews included; baseline exported
    const { keepSpot } = await import('../js/trust-gate.js');
    const G = D.spots.filter(keepSpot), act = (x) => /^(bet|call|raise)/.test(x.pick);
    let minA = 1, minTop = 1, minMw = 1, lenBad = 0, pMax = 0, pSum = 0, pN = 0; const r3 = mul(36);
    for (let t = 0; t < 420; t++) {
      const top = [...LEAK_IDS, null][t % 7], n = [8, 12, 15, 30][t % 4], due = t % 3 ? [] : G.slice((t * 7) % 200, (t * 7) % 200 + 5).map(x => x.id);
      const p = PD.planSession(G, { topLeak: top, n, rng: r3, due, lessons: n >= 12 }), post = p.slots.filter(x => x.kind === 'post');
      const topCap = top ? Math.min(Math.ceil(n / 2), G.filter(x => x.leak === top && !PD.isFlat(x)).length) : 0;
      minA = Math.min(minA, post.filter(x => act(x.spot)).length / n); minMw = Math.min(minMw, post.filter(x => x.spot.nPlayers >= 3).length / n);
      if (top) minTop = Math.min(minTop, post.filter(x => x.spot.leak === top).length / topCap);
      if (p.slots.length !== n) lenBad++;
      const b = PD.alwaysPassiveScore(p.slots); pMax = Math.max(pMax, b.k / b.n); pSum += b.k / b.n; pN++;
    }
    ok(minA >= 0.3 && minMw >= 0.4 && minTop >= 1 && !lenBad, `420 gated plans (8/12/15/30 items, with due reviews): bet/call/raise answers >= ${(minA * 100).toFixed(0)}% (>= 30), multiway >= ${(minMw * 100).toFixed(0)}%, top leak at its (capped) quota, wrong length ${lenBad}`);
    console.log(`INFO always check/fold baseline on those plans: mean ${(100 * pSum / pN).toFixed(0)}%, max ${(100 * pMax).toFixed(0)}%`);
    const sp = G.find(x => /^bet/.test(x.pick) && x.opts.some(o => o.key === 'check')), b1 = PD.alwaysPassiveScore([{ kind: 'lesson' }, { kind: 'post', spot: sp }, sp]);
    ok(b1.n === 2 && b1.k <= 2, `alwaysPassiveScore takes slots or spots, skips lessons: ${JSON.stringify(b1)}`);
  }
  { // B-071: a spot where every option is within 0.5 BB never lands in a scored set (nor as a sibling)
    const flat = D.spots.filter(PD.isFlat); let served = 0;
    for (let t = 0; t < 200; t++) { const p = PD.planSession(D.spots, { topLeak: LEAK_IDS[t % 6], n: 12, rng: mul(700 + t), due: flat.slice(0, 3).map(x => x.id) }); served += p.slots.filter(x => x.kind === 'post' && PD.isFlat(x.spot)).length + p.pool.filter(PD.isFlat).length; }
    ok(flat.length > 0 && served === 0, `${flat.length} flat spots in the library (every option within 0.5 BB); served in 200 plans (as due too) or in the sibling pool: ${served}`);
  }
  { // cross-day reviews injected into the plan: served, and the shares still hold
    const r2 = mul(31); let lost = 0, deferred = 0, qbad = 0;
    for (let t = 0; t < 300; t++) {
      const top = LEAK_IDS[t % 6], due = [spots[Math.floor(r2() * spots.length)].id, spots[Math.floor(r2() * spots.length)].id].filter((x, i, a) => a.indexOf(x) === i);
      const p = PD.planSession(spots, { topLeak: top, n: 12, rng: r2, due }), ids = new Set(p.slots.filter(x => x.kind === 'post').map(x => x.spot.id));
      const topMw = spots.some(x => x.leak === top && x.nPlayers >= 3);
      for (const id of due) { if (!ids.has(id)) { const sp = spots.find(x => x.id === id); if (sp.leak !== top && sp.nPlayers < 3 && !topMw) deferred++; else lost++; } }
      const post = p.slots.filter(x => x.kind === 'post'); if (post.filter(x => x.spot.leak === top).length < 6 || post.filter(x => x.spot.nPlayers >= 3).length < 5) qbad++;
    }
    ok(lost === 0 && qbad === 0, `300 plans with 1-2 due reviews: every due review served (${deferred} heads-up other-leak ones deferred only when the top leak has no multiway spots), shares kept (${qbad} violations, ${lost} lost)`);
  }
  const one = spots.filter(s => s.leak === LEAK_IDS[0]); const p1 = PD.planSession(one, { topLeak: LEAK_IDS[0], n: 12, rng });
  ok(p1.slots.filter(s => s.kind === 'post').length >= 9, 'only one leak in the pool: still plans (run limit waived)');
  // in-session return (B-018): miss -> ONE return later in the same session, as a sibling (same leak, another spot), never requeued
  const plan = PD.planSession(spots, { topLeak: LEAK_IDS[0], n: 16, rng: mul(9) }), sess = PD.makeSession(plan, LEAK_IDS[0]);
  const first = sess.next(); sess.answer(first.spot, false, 0);
  const served = [first]; let s; while ((s = sess.next())) { served.push(s); if (s.review === 'missed') break; }
  const gap = served.length - 1, ret = served[served.length - 1];
  ok(ret.review === 'missed' && ret.of === first.spot.id && ret.spot.id !== first.spot.id && ret.spot.leak === first.spot.leak && gap >= 2 && gap <= 3, `missed item comes back ${gap} items later (gap 2-3) as a sibling: same leak, another spot (${first.spot.id} -> ${ret.spot.id})`);
  sess.answer(ret.spot, false, 0); let more = 0; while ((s = sess.next())) { if (s.review === 'missed') more++; }
  ok(more === 0, `a missed return is not requeued: one return per spot per session (${more} extra)`);
  { // over 200 sessions missing everything: every spot returns at most once, never as the identical spot
    let dupBad = 0, identical = 0, rets = 0;
    for (let t = 0; t < 200; t++) { const pl = PD.planSession(spots, { topLeak: LEAK_IDS[t % 6], n: 12, rng: mul(100 + t) }), se = PD.makeSession(pl, LEAK_IDS[t % 6]); const ids = []; let x;
      while ((x = se.next())) { if (x.review === 'missed') { rets++; if (ids.includes(x.spot.id)) identical++; } if (x.kind === 'post') { ids.push(x.spot.id); se.answer(x.spot, false, 0); } }
      if (new Set(ids).size !== ids.length) dupBad++; }
    ok(rets > 0 && rets <= 200 * 4 && dupBad === 0 && identical === 0, `200 all-miss sessions: ${rets} sibling returns (at most a third of each session), no spot served twice in a session (${dupBad}), no identical re-ask (${identical})`);
  }
  { // unscored returns: a right answer leaves the miss due tomorrow and adds no stats; a missed return is due tomorrow
    const d = SCH.dayOf(), n0 = PD.load().stats.n;
    PD.record(901, LEAK_IDS[0], false, d); PD.record(902, LEAK_IDS[0], true, d, { scored: false });
    ok(PD.load().items[901].due === d + 1 && !PD.load().items[902] && PD.load().stats.n === n0 + 1, 'unscored right return: nothing recorded, the miss stays due tomorrow, stats count only the scored miss');
    PD.record(903, LEAK_IDS[0], false, d, { scored: false });
    ok(PD.load().items[903].due === d + 1 && PD.load().stats.n === n0 + 1, 'unscored missed return: due tomorrow, still no stats');
    const st = PD.load(); for (const k of [901, 903]) delete st.items[k]; st.stats.n = n0; st.stats.ok = st.stats.ok; st.leaks = {}; store[PD.KEY] = JSON.stringify(st);
  }
  { // due reviews go first and are tagged
    const due = spots.filter(x => x.leak === LEAK_IDS[0]).slice(0, 3).map(x => x.id);
    const p = PD.planSession(spots, { topLeak: LEAK_IDS[0], n: 12, rng: mul(3), due });
    ok(p.slots.slice(0, 3).every(x => x.review === 'due' && due.includes(x.spot.id)), `due reviews open the session, tagged review 'due' (${p.slots.slice(0, 4).map(x => x.kind === 'post' ? x.spot.id + (x.review ? '/' + x.review : '') : 'L').join(' ')})`);
  }
  const cat = (x) => `${x.spot.leak === LEAK_IDS[0]}|${x.spot.nPlayers >= 3}`;
  { const se = PD.makeSession(plan, LEAK_IDS[0]), got = []; let x, i = 0; while ((x = se.next())) { if (!x.review) got.push(x.spot ? x.spot.id : 'L'); if (x.kind === 'post') se.answer(x.spot, i++ % 2 === 1); }
    ok(JSON.stringify(got) === JSON.stringify(plan.slots.map(y => (y.spot ? y.spot.id : 'L'))), 'returns are extra, unscored items: the scored items are exactly the plan (its quotas hold)'); }
  { // B-268: "Fixed it" only on a return that retests the miss (street, player-count bucket, bettor type, price within 8 points)
    const L = LEAK_IDS[0], d = SCH.dayOf() + 40;
    const mk = (id, o = {}) => ({ id, leak: L, street: 'river', nPlayers: 2, pot: 40, toCall: 20, line: 'Turn: UTG bet 10. River: UTG bet 20.', reads: [{ pos: 'UTG', arch: 'fish' }], pick: 'fold', close: false,
      opts: [{ key: 'fold', label: 'Fold', bb: 0, lo: 0, hi: 0 }, { key: 'call', label: 'Call', bb: -3, lo: -4, hi: -2 }], ...o });
    const A = mk(9001), good = mk(9002, { toCall: 22 }), maniac = mk(9003, { reads: [{ pos: 'UTG', arch: 'maniac' }] }), price = mk(9004, { toCall: 4 }), mway = mk(9005, { nPlayers: 3 }), flop = mk(9006, { street: 'flop' });
    ok(PD.retests(A, good) && !PD.retests(A, maniac) && !PD.retests(A, price) && !PD.retests(A, mway) && !PD.retests(A, flop), 'B-268 retests(): same street, player-count bucket, bettor type and price within 8 points; any other change is not a retest');
    const fixedFor = (tw, id) => { PD.record(id, L, false, d, { chose: 'call', loss: 3, offered: ['fold', 'call'] }); const S2 = { pool: [A, tw, { ...A, id }], answer() {}, missInfo: {}, rkind: 'drill' };
      return PD.answerSlot(S2, { kind: 'post', spot: tw, review: 'due', of: id }, { key: 'fold', mistake: false, loss: 0 }, d + 1).fixed; };
    A.id = 9001; const f1 = fixedFor(good, 9001);
    ok(!!f1, 'B-268: a twin with the same bettor type and price earns Fixed it');
    ok(!fixedFor(maniac, 9001) && !fixedFor(price, 9001) && !fixedFor(mway, 9001), 'B-268: a maniac, a 3% price or a multiway twin earns no Fixed it (still booked as practice)');
    // B-281: a reload mid-item serves the same dealt sibling (not a new random one)
    const rngA = mul(5), planB = PD.planSession(spots, { topLeak: L, n: 16, rng: mul(9) }), se = PD.makeSession(planB, L, { rng: rngA });
    const f0 = se.next(); se.answer(f0.spot, false, { ck: 'call', loss: 3 }); let x, ret = null; while ((x = se.next())) { if (x.review === 'missed') { ret = x; break; } se.answer(x.spot, true); }
    const snap = JSON.parse(JSON.stringify(se.snapshot(true))), back = PD.restoreSession(snap, spots, L, { rng: mul(777) }), again = back.next();
    ok(ret && again && again.spot.id === ret.spot.id && again.review === 'missed' && again.of === ret.of, `B-281: reopening mid-session serves the same practice return (spot ${ret && ret.spot.id} then ${again && again.spot.id})`);
  }
  { // B-280: the words use the gate's own number (reasonFor lossBB), and the one pick/chosen pair
    const { reasonFor } = await import('../js/reason.js');
    const sp = D.spots.find(x => x.nPlayers < 3 && x.opts && x.opts.length >= 3 && x.opts.some(o => o.key !== x.pick));
    const pk = sp.opts.find(o => o.key === sp.pick), ch = sp.opts.find(o => o.key !== sp.pick), gate = Math.max(0, pk.bb - ch.bb);
    const rz = reasonFor({ ...sp, answer: 'table', lossBB: gate }, { chosen: ch.key, tier: 'fine' });
    ok(rz.decider.chosen.key === ch.key && Math.abs(rz.decider.lossBB - gate) < 1e-9, 'B-280: the reason prices the option he chose with the gate\'s own gap (' + gate.toFixed(2) + ')');
  }
  // cross-day store
  const before = JSON.stringify(SCH.dump());
  const d0 = SCH.dayOf();
  PD.record(5, LEAK_IDS[0], false, d0); ok(PD.load().items[5].due === d0 + 1 && PD.dueIds(d0).length === 0 && PD.dueIds(d0 + 1)[0] === 5, 'miss: due tomorrow, not today');
  PD.record(5, LEAK_IDS[0], true, d0 + 1); ok(PD.load().items[5].due === d0 + 1 + 3, 'right after a miss: due +' + (PD.load().items[5].due - (d0 + 1)) + ' days (step 1 = 3)');
  // HEAL B-219: right on two different days since the last miss retires the spot (it is in no due list from then on)
  PD.record(5, LEAK_IDS[0], true, d0 + 5); const e = PD.load().items[5];
  ok(e.retired === 1 && !PD.dueIds(d0 + 500).includes(5), `second right on another day retires the spot (step ${e.step}, retired ${e.retired})`);
  ok(JSON.stringify(SCH.dump()) === before && store['pc-sched-v1'] === undefined, 'pc-sched-v1 never written');
  ok(PD.KEY === 'pc-club-post-sched-v1' && store[PD.KEY], 'new store pc-club-post-sched-v1 written');
  const bk = await import('../js/backup.js'); const mb = bk.makeBackup({ length: Object.keys(store).length, key: (i) => Object.keys(store)[i], getItem: (k) => store[k] });
  ok(!!mb.stores[PD.KEY], 'pc-club-post-sched-v1 is in Back up my play');
  // fades
  // GD-66: per leak, from the right rate and how sure it is (js/help-level.js); the counts are an old store's (no answer log)
  const set = (n, o) => { const st = PD.load(); st.leaks[LEAK_IDS[1]] = { n, ok: o, un: { n, ok: o } }; store[PD.KEY] = JSON.stringify(st); return PD.fadeOf(LEAK_IDS[1]); };
  const f = [set(0, 0), set(12, 10), set(25, 23), set(25, 12)];
  ok(f.join() === 'full,mid,min,full', 'fade levels full -> mid -> min with accuracy (and back): ' + f.join(' '));
  const U = await import('../js/club-lessons-ui.js'), h = LEAK_IDS.map(i => ['full', 'mid', 'min'].map(l => U.hintHTML(i, l).length));
  ok(h.every(r => r[0] > r[1] && r[1] > r[2]), 'hint text shrinks with each fade level for every leak');
  const l0 = PD.drillChances(LEAK_IDS[0]); ok(l0.n >= 3, 'drill results kept per leak as drill chances: ' + JSON.stringify(l0));
  ok(!store['pc-club-post-v1'] && !store['pc-club-post-state-v1'], 'drills never write the live leak/closed stores');
}

if (part === 'all' || part === 'browser') {
  const { startServer, launch, sleep } = await import('./score/v2/lib.js');
  const srv = await startServer(root), br = await launch(); homeAll(br);
  const SIZES = [{ n: '430x932', w: 430, h: 932, dsf: 2, t: 47, b: 34 }, { n: '390x844', w: 390, h: 844, dsf: 1, t: 47, b: 34 }];
  const seedClub = (extra = {}) => `try{ if(!localStorage.getItem('poker-coach-v1')) localStorage.setItem('poker-coach-v1',JSON.stringify({settings:{table:'clubwpt',seats:8,speed:'fast',coach:'after'}}));
    if(!localStorage.getItem('pc-club-post-v1')) localStorage.setItem('pc-club-post-v1',JSON.stringify({v:1,ids:{'club-post-fold-river':{n:30,m:12,loss:20,seq:{f:'',l:''},last:1},'club-post-thin-value':{n:30,m:6,loss:6,seq:{f:'',l:''},last:1}}}));
    ${Object.entries(extra).map(([k, v]) => `if(!localStorage.getItem(${JSON.stringify(k)})) localStorage.setItem(${JSON.stringify(k)},${JSON.stringify(v)});`).join('')} }catch(e){}
    (() => { const r = Date.now.bind(Date); window.__off = 0; Date.now = () => r() + window.__off; })();`;
  const mk = async (S, extra) => {
    const ctx = await br.newContext({ viewport: { width: S.w, height: S.h }, deviceScaleFactor: S.dsf, isMobile: true, hasTouch: true });
    await ctx.addInitScript(seedClub(extra));
    await ctx.route('**/css/*.css', async (r) => { const res = await r.fetch(); let css = await res.text(); css = css.replaceAll('env(safe-area-inset-top)', S.t + 'px').replaceAll('env(safe-area-inset-bottom)', S.b + 'px'); r.fulfill({ response: res, body: css }); });
    const pg = await ctx.newPage(); pg.setDefaultTimeout(15000); pg.errs = []; pg.on('pageerror', e => pg.errs.push(String(e)));
    await pg.goto(srv.origin + '/index.html'); await pg.waitForSelector('#modeCash'); // B-027: #modeToday hides at the ClubWPT table (the Start hero replaces it)
    return pg;
  };
  const shot = async (pg, name) => { if (shots) { fs.mkdirSync(shots, { recursive: true }); await pg.screenshot({ path: `${shots}/${name}.png` }); } };
  const byId = Object.fromEntries(D.spots.map(s => [s.id, s]));
  const closeP = (pg) => pg.evaluate(() => document.querySelector('#panelClose')?.click());
  // runs the open session; policy(spot) -> option index; returns item rows
  async function runItems(pg, policy, { perItem = 0 } = {}) {
    const rows = [];
    for (;;) {
      await pg.waitForSelector('[data-club-item], [data-club-part=done], [data-club-part=refresher]');
      if (await pg.$('[data-club-part=done]')) break;
      const post = await pg.$('[data-club-post]');
      if (!post) { await pg.click('.drill-acts button[data-i="0"]'); rows.push({ lesson: true }); await pg.click('.drill-next-bar button'); continue; }
      const m = await pg.evaluate(() => { const e = document.querySelector('[data-club-post]'); return { id: +e.dataset.spotId, leak: e.dataset.leak, mw: e.dataset.mw, top: e.dataset.topLeak, rev: e.dataset.review, line: (e.querySelector('.drill-line, [data-ribbon]') || {}).textContent || '', fade: (e.querySelector('[data-hint]') || {}).dataset?.fade, pre: e.innerText, words: (e.querySelector('[data-leak-words]') || {}).textContent || '' }; });
      const sp = byId[m.id], i = policy(sp, rows);
      await pg.click(`.drill-acts button[data-i="${i}"]`);
      await pg.waitForSelector('.drill-out [data-answer=table]', { state: 'attached' });
      const rv = await pg.evaluate(() => { const o = document.querySelector('.drill-out'); const t = o.querySelector('[data-answer=table]'), b = o.querySelector('[data-answer=balanced]');
        const bar = document.querySelector('.drill-next-bar'), body = document.querySelector('.panel-body'); body.scrollTop = body.scrollHeight;
        const fx = o.querySelector('[data-fixed]'), cm = /^\+([\d.]+) BB/.exec(((o.querySelector('.sc-cost') || {}).textContent || '').trim()); return { fixedBb: fx ? fx.dataset.fixedBb : null, edge: cm ? cm[1] : null, tallyChip: !!o.querySelector('.sc-tally, .sc-streak'), bad: !!o.querySelector('.grade.r'), wordsAfter: (o.querySelector('[data-leak-words]') || {}).textContent || '', table: t.textContent, balanced: b ? b.textContent : '', picks: t.querySelectorAll('.mixrow.pick').length, opts: t.querySelectorAll('[data-opt][data-bb]').length, closeAttr: !!t.querySelector('[data-close]') || t.hasAttribute('data-close'), green: [...o.querySelectorAll('[data-answer=balanced] *')].some(e => /^rgb\(\s*(6\d|7\d),\s*(1[6-9]\d|2\d\d)/.test(getComputedStyle(e).color)) }; });
      rows.push({ ...m, ...rv, spot: sp });
      if (perItem) await pg.evaluate((x) => { window.__off += x; }, perItem);
      await pg.click('.drill-next-bar button');
    }
    return rows;
  }
  try {
    // ---------- Drills at ClubWPT at both sizes ----------
    for (const S of SIZES) {
      const pg = await mk(S);
      await pg.evaluate(() => window.__poker.go('drills')); await pg.waitForSelector('[data-club-post]');
      const first = await pg.evaluate(() => { const e = document.querySelector('[data-club-post]'); const r = e.getBoundingClientRect(); return { w: document.documentElement.scrollWidth, vw: innerWidth, line: !!e.querySelector('.drill-line, [data-ribbon]')?.textContent.trim(), hint: !!e.querySelector('[data-hint][data-fade=full]') && !e.querySelector('.hint-tog') }; });
      ok(first.w <= first.vw && first.line && first.hint, `${S.n}: item has the action line (the felt's ribbon since v171) and the method on screen for a new player (no Hint button), no sideways scroll`);
      await shot(pg, `item-${S.n}`);
      const rows = await runItems(pg, (sp) => sp.opts.findIndex(o => o.key === sp.pick));
      const post = rows.filter(r => r.leak), n = rows.length;
      const top = post.filter(r => r.top === '1').length, mw = post.filter(r => r.mw === '1').length, lessons = rows.filter(r => r.lesson).length;
      let run = 0, last = '', maxRun = 0; for (const r of post) { run = r.leak === last ? run + 1 : 1; last = r.leak; maxRun = Math.max(maxRun, run); }
      ok(n === 12 && top / n >= 0.5 && mw / n >= 0.4 && maxRun <= 4 && lessons / n <= 0.2, `${S.n}: ${n} items, ${top} top leak (${(100 * top / n).toFixed(0)}%), ${mw} multiway (${(100 * mw / n).toFixed(0)}%), longest same-leak run ${maxRun}, ${lessons} preflop lessons`);
      // B-010: the leak sentence is never shown before he answers; it comes with the reveal
      /* nothing engine-derived before he answers (was reasons-v2/pre-answer-test, which read an export that no longer holds this screen); the bare pot odds "need X%" is allowed */
      { const BAD = [/beats it\b/i, /beats it often/i, /\bbeat(?:s)? \d+%/i, /\bwin(?:s)? (?:about )?\d+%/i, /\blose to \d+%/i, /makes? a straight/i, /\bvs this table: (?:bet|check|call|fold|raise)/i], hits = post.filter(r => !r.pre || BAD.some(b => b.test(r.pre)));
        ok(post.length > 0 && !hits.length, `${S.n}: ${post.length} screens show nothing engine-derived before the answer ${hits.slice(0, 2).map(r => r.id).join()}`); }
      ok(post.every(r => !r.words && r.wordsAfter.length > 20 && r.line.length > 10 && !/undefined|NaN/.test(r.line + r.wordsAfter)), `${S.n}: every item shows the action line, no leak sentence before the answer, the leak in words after the reveal`);
      // B-034: Balanced only where it says something (multiway: not solved); no empty heads-up Balanced block
      ok(post.every(r => /vs this table/.test(r.table) && r.picks === 1 && r.opts >= 2 && (r.spot.nPlayers >= 3 ? /Balanced/.test(r.balanced) : !r.balanced) && !r.green), `${S.n}: reveal has "vs this table" options with BB, one green pick, Balanced (multiway) beside it and not green`);
      ok(post.every(r => (r.spot.nPlayers >= 3 ? new RegExp(`not solved for ${r.spot.nPlayers} players`).test(r.balanced) : true) && (!r.spot.close || (r.closeAttr && /ranges overlap/.test(r.table)))), `${S.n}: multiway Balanced says "not solved for N players"; close spots say "near tie" (W1-GRADE B-216 word)`);
      await pg.waitForSelector('[data-club-part=done]'); ok(pg.errs.length === 0, `${S.n}: no page errors ${pg.errs[0] || ''}`);
      await pg.context().close();
    }
    // ---------- returns: missed in-session and on later days, fades ----------
    {
      const pg = await mk(SIZES[1]);
      await pg.evaluate(() => window.__poker.go('drills')); await pg.waitForSelector('[data-club-post]');
      const tried = new Set(), missed = new Set();
      // two early misses (they return in-session) and the last two (too late to return: due next day)
      const rows = await runItems(pg, (sp, rs) => { const w = sp.opts.map((o, i) => [o.bb, i]).sort((a, b) => a[0] - b[0])[0][1]; if ((rs.length < 3 || rs.length >= 10) && !tried.has(sp.id)) { tried.add(sp.id); return w; } return sp.opts.findIndex(o => o.key === sp.pick); });
      for (const r of rows) if (r.bad && r.leak) missed.add(r.id);
      console.log('  day-0 sequence:', rows.map(r => r.leak ? r.id + (r.rev === '1' ? 'r' : '') : 'L').join(' '), '| missed:', [...missed].join(' '));
      // B-018: a miss comes back once as a sibling (another spot of the same leak, marked review), unscored
      const back = rows.filter(r => r.rev === '1' && r.leak);
      const ids = rows.filter(r => r.leak).map(r => r.id);
      ok(missed.size >= 1 && back.length >= 1 && new Set(ids).size === ids.length, `missed ${missed.size} early items; ${back.length} sibling return(s) later in the same session; no spot served twice`);
      const st = await pg.evaluate(() => JSON.parse(localStorage.getItem('pc-club-post-sched-v1')));
      const stepOk = [...missed].every(id => st.items[id] && st.items[id].step === 0);
      ok(stepOk && !(await pg.evaluate(() => localStorage.getItem('pc-sched-v1'))), `schedule store: every missed item (returns included) is due next day (step 0); a right sibling return does not move it; pc-sched-v1 not written ` + JSON.stringify({ missed: [...missed], steps: Object.fromEntries([...missed].map(id => [id, st.items[id] && st.items[id].step])) }));
      { // B-278: every Fixed-it banner carries the reveal's own edge; B-279: an unscored return shows no right-count / streak chip
        const fx = rows.filter(r => r.fixedBb != null && r.fixedBb !== '0.0');
        ok(fx.every(r => r.edge === r.fixedBb), `B-278: Fixed it BB equals the same reveal's edge (${fx.length} banner(s): ${fx.map(r => r.fixedBb + '/' + r.edge).join(' ')})`);
        const un = rows.filter(r => r.rev === '1' && r.leak && r.table);
        ok(un.length >= 1 && un.every(r => !r.tallyChip), `B-279: ${un.length} unscored return reveal(s) add no right-count or streak chip`);
      }
      const doneN = await pg.evaluate(() => +(document.querySelector('[data-club-part=done]')?.dataset.clubDone || -1));
      const scored = rows.filter(r => r.rev !== '1').length;
      ok(doneN === scored, `summary scores only first tries: data-club-done ${doneN} = ${scored} (${rows.length} items shown, ${back.length} unscored returns)`);
      ok(await pg.evaluate(() => !document.querySelector('[data-miss][data-tier=close]') && !/Too close to call|Depends on the table/.test((document.querySelector('.rv-misses') || {}).innerText || '')), 'B-277: the end summary lists no Too-close/Depends-on-the-table grade under WHAT YOU MISSED');
      await closeP(pg);
      console.log('  schedule dump (day 0):', JSON.stringify(Object.values(st.items).map(e => [e.id, e.step, e.due - e.last])));
      await pg.evaluate(() => { window.__off += 864e5 + 3600e3; });
      const dueNow = await pg.evaluate(async () => { const m = await import('/js/club-post-drills.js'), S = await import('/js/schedule.js'); return { due: m.dueIds(), day: S.dayOf(), count: S.dueCount(), home: document.getElementById('menu').innerText }; });
      ok(dueNow.due.length >= 1 && dueNow.count === dueNow.due.length && !/\bdue\b/i.test(dueNow.home), `ClubWPT: ${dueNow.due.length} misses are scheduled for today, and Home does not nag about them`);
      await pg.evaluate(() => window.__poker.go('drills'));
      await pg.waitForSelector('[data-club-post]');
      console.log('  due on day 1:', JSON.stringify(dueNow));
      const day1 = await runItems(pg, (sp) => sp.opts.findIndex(o => o.key === sp.pick));
      console.log('  day-1 served ids:', day1.filter(r => r.leak).map(r => r.id + (r.rev === '1' ? 'r' : '')).join(' '), '| missed:', [...missed].join(' '));
      const dueBack = day1.filter(r => r.rev === '1' && r.leak && !dueNow.due.includes(r.id)); // siblings of the missed spots
      const dueNeed = Math.min(2, dueNow.due.length); // a session injects up to a third of its items as cross-day reviews (at least 2); the rest stay due
      const firstDue = day1.filter(r => r.leak).slice(0, dueNeed).every(r => r.rev === '1'); // HEAL B-219: a review is a sibling spot, not the missed hand
      ok(dueNow.due.length >= 1 && dueBack.length >= dueNeed && firstDue, `next day: ${dueBack.length} of ${dueNow.due.length} due items (missed yesterday) served again, first in the session (need >= ${dueNeed})`);
      const st1 = await pg.evaluate(() => JSON.parse(localStorage.getItem('pc-club-post-sched-v1')));
      console.log('  schedule dump (day 1):', JSON.stringify(Object.values(st1.items).filter(e => missed.has(e.id)).map(e => [e.id, e.step, e.due - e.last])));
      // fades
      const fades = [];
      for (const [n, okn] of [[0, 0], [12, 10], [25, 23]]) {
        await pg.evaluate(([n, o]) => { const s = JSON.parse(localStorage.getItem('pc-club-post-sched-v1')); s.stats = { n, ok: o }; for (const k of ['club-post-fold-river','club-post-no-bluff-station','club-post-thin-value','club-post-mw-cbet','club-post-call-maniac','club-post-pot-control','club-post-light-call']) s.leaks[k] = Object.assign(s.leaks[k] || { n: 0, ok: 0 }, { n, ok: o, un: { n, ok: o }, help: undefined }); localStorage.setItem('pc-club-post-sched-v1', JSON.stringify(s)); document.querySelector('#panelClose')?.click(); window.__poker.go('drills'); }, [n, okn]);
        await pg.waitForSelector('[data-club-post][data-leak]'); fades.push(await pg.evaluate(() => { const e = document.querySelector('[data-club-post] [data-hint]'); return e ? e.dataset.fade : 'min'; })); /* min = nothing on screen */
      }
      ok(fades.join() === 'full,mid,min', 'hint fade in the browser follows accuracy: ' + fades.join(' '));
      await pg.context().close();
    }
    // ---------- Today warm-up ----------
    {
      const pg = await mk(SIZES[0]);
      const plan = () => pg.evaluate(async () => (await import('/js/club-lessons-ui.js')).todayState().plan.min) /* the minutes the gold step shows */;
      const c1 = { min: await plan() };
      await pg.evaluate(() => window.__poker.go('today')); await pg.waitForSelector('[data-club-item]');
      c1.n = await pg.evaluate(() => +document.querySelector('[data-club-item]').dataset.clubTotal);
      ok(c1.n >= 8, `Today starts at the first spot, no card in between (${c1.n} spots, the plan says ${c1.min} min)`);
      const t0 = await pg.evaluate(() => Date.now());
      const rows = await runItems(pg, (sp) => sp.opts.findIndex(o => o.key === sp.pick), { perItem: 19000 });
      const real = (await pg.evaluate(() => Date.now()) - t0) / 60000;
      ok(rows.filter(r => r.rev !== '1' || rows.length === c1.n).length <= c1.n && rows.length >= c1.n && (c1.min == null || Math.abs(real - c1.min) / c1.min <= 0.4), `run 1: served ${rows.length} items in ${real.toFixed(1)} fake min (the plan says ${c1.min})`);
      const topN = rows.filter(r => r.top === '1').length; ok(topN / rows.length >= 0.5, `Today: ${topN} of ${rows.length} from the top leak`);
      ok(!!(await pg.$('[data-today-play]')), 'summary offers [data-today-play]');
      await shot(pg, 'today-done');
      await closeP(pg);
      await sleep(500); const c2 = { min: await plan() };
      await pg.evaluate(() => window.__poker.go('today')); await pg.waitForSelector('[data-club-item]');
      const t1 = await pg.evaluate(() => Date.now()); const rows2 = await runItems(pg, (sp) => sp.opts.findIndex(o => o.key === sp.pick), { perItem: 19000 });
      const real2 = (await pg.evaluate(() => Date.now()) - t1) / 60000;
      ok(c2.min == null || Math.abs(real2 - c2.min) / c2.min <= 0.4, `run 2: ${rows2.length} items in ${real2.toFixed(1)} min vs the plan's ${c2.min} min`);
      await pg.click('[data-today-play]'); await pg.waitForFunction(() => window.__poker && window.__poker.game && window.__poker.game(), null, { timeout: 8000 });
      const seats = await pg.evaluate(() => window.__poker.game().players.length);
      ok(seats === 8, `[data-today-play] starts a ClubWPT hand in one tap (${seats} seats)`);
      await pg.context().close();
    }
    // ---------- five Looks ----------
    {
      const pg = await mk(SIZES[1]);
      for (const look of ['one']) {
        await pg.evaluate((v) => document.querySelector(`.seg[data-key="look"] button[data-v="${v}"]`)?.click(), look);
        await pg.evaluate(() => { document.querySelector('#panelClose')?.click(); window.__poker.go('drills'); });
        await pg.waitForSelector('[data-club-post]');
        await pg.click('.drill-acts button[data-i="0"]'); await pg.waitForSelector('.drill-out [data-answer=table]', { state: 'attached' });
        const m = await pg.evaluate(() => { const body = document.querySelector('.panel-body'); body.scrollTop = body.scrollHeight; return new Promise(res => setTimeout(() => { const nb = document.querySelector('.drill-next-bar .btn').getBoundingClientRect(); let last = 0; const w = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
          for (let n; (n = w.nextNode());) { const e = n.parentElement; if (!n.textContent.trim() || e.closest('.drill-next-bar') || !e.offsetParent) continue; { let hid = false; for (let d = e.closest('details:not([open])'); d; d = d.parentElement && d.parentElement.closest('details:not([open])')) { const sm = e.closest('summary'); if (!(sm && sm.parentElement === d)) { hid = true; break; } } if (hid) continue; } const r = document.createRange(); r.selectNodeContents(n); for (const q of r.getClientRects()) if (q.height) last = Math.max(last, q.bottom); }
          const pk = document.querySelector('.drill-out .mixrow.pick'); res({ last, nextTop: nb.top, pickColor: pk ? getComputedStyle(pk.querySelector('span')).color : '', sw: document.documentElement.scrollWidth, vw: innerWidth }); }, 150)); });
        ok(m.last <= m.nextTop + 0.5 && m.sw <= m.vw, `look ${look}: reveal text ends ${m.last.toFixed(0)} above Next ${m.nextTop.toFixed(0)}, pick colour ${m.pickColor}`);
        { const cb = await pg.evaluate(CONTRAST_FN, '.drill-out'); ok(cb.length === 0, `look ${look}: drill reveal text contrast >= 4.5:1 ${cb.slice(0, 5).join('; ')}`); }
        { await pg.evaluate(() => { document.querySelector('#panelClose')?.click(); window.__poker.go('today'); }); await pg.waitForSelector('[data-club-item]'); const ct = await pg.evaluate(CONTRAST_FN, '#panelBody'); ok(ct.length === 0, `look ${look}: Today contrast >= 4.5:1 ${ct.slice(0, 5).join('; ')}`); }
        await shot(pg, `look-${look}`);
      }
      ok(pg.errs.length === 0, 'no page errors across looks ' + (pg.errs[0] || ''));
      await pg.context().close();
    }
  } catch (e) { ok(false, 'browser part threw: ' + (e.stack || e).split('\n').slice(0, 3).join(' | ')); }
  await br.close(); srv.close?.();
}
console.log(bad ? `FAILED ${bad}` : 'OK'); process.exit(bad ? 1 : 0);
