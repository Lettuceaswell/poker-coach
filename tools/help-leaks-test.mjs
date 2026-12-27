// GD-66 (help before the answer follows his record) and GD-54 (a leak is closed only on a later check, and can come back).
//   node tools/help-leaks-test.mjs     (exit 0/1, no browser, ~3 s)
class Mem { constructor() { this.m = new Map(); } get length() { return this.m.size; } key(i) { return [...this.m.keys()][i] ?? null; } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } clear() { this.m.clear(); } }
globalThis.localStorage = new Mem(); globalThis.addEventListener = () => {};
const H = await import('../js/help-level.js'), LS = await import('../js/leakstate.js'), CP = await import('../js/club-post.js'), CPL = await import('../js/club-post-leaks.js');
const PD = await import('../js/club-post-drills.js'), P = await import('../js/club-post-ladder.js'), L = await import('../js/ladder.js'), HM = await import('../js/club-home.js'), EX = await import('../js/exams.js'), CH = await import('../js/chances.js');
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) bad++; console.log((c ? '  ok   ' : '  FAIL ') + m); };
const rec = (s, r = H.start(), o = {}) => [...s].reduce((a, c) => H.add(a, { ok: c === '1', ...o }), r);
const lv = (...a) => H.helpLevel(...a);

console.log('GD-66: the rule');
ok(lv() === 'full' && lv(null) === 'full' && lv(H.start()) === 'full', 'empty record: full help');
ok(lv(rec('1111')) === 'full' && lv(rec('11111')) === 'mid', '4 right: not sure yet, full; 5 of 5: one line');
ok(lv(H.start({ n: 10, ok: 7, un: { n: 10, ok: 7 } })) === 'full', '7 of 10 (one line under the old count rule): not sure, full');
ok(lv(rec('1'.repeat(10))) === 'min' && lv(rec('1'.repeat(9))) === 'mid', '10 of 10 without the method: nothing; 9 of 9: still one line');
ok(lv(rec('1'.repeat(30), H.start(), { helped: true })) === 'mid', '30 of 30 with the method on screen: one line, never nothing (help does not prove he knows it)');
ok(lv(H.start({ n: 200, ok: 100, un: { n: 200, ok: 100 } })) === 'full', '200 drills at half right: full (seeing many items earns nothing)');
{ const m = rec('1'.repeat(12)); ok(lv(m) === 'min' && lv(rec('0', m)) === 'mid' && lv(rec('00', m)) === 'full', 'a short record (12 of 12) gives way fast: one miss -> one line, two in a row -> full');
  const big = H.start({ n: 300, ok: 285, un: { n: 300, ok: 285 } });
  ok(lv(big) === 'min' && lv(rec('00', big)) === 'mid' && lv(rec('0000', big)) === 'full' && lv(rec('0011', big)) === 'mid' && lv(rec('00111', big)) === 'min', 'a strong record: 2 misses in a row -> one line, 4 -> full; 3 right in a row -> back to nothing');
  ok(lv(rec('0101010', big)) === 'min', 'misses that are not in a row do not step back');
  ok(lv(rec('00', H.start())) === 'full' && H.stepsBack(rec('00000000')) === 2, 'help never goes above full'); }
{ const r = rec('1'.repeat(20), H.start(), { repeat: true }); ok(lv(r) === 'full', '20 right on spots seen this week: may be memory, still full');
  ok(lv(rec('00', H.start({ n: 100, ok: 98, un: { n: 100, ok: 98 } }), { repeat: true })) === 'mid', 'two misses in a row on repeats still bring help back'); }
{ let r = H.start({ n: 100, ok: 30, un: { n: 100, ok: 30 } }); for (let i = 0; i < 39; i++) r = H.add(r, { ok: true }); const a = lv(r); r = H.add(r, { ok: true }); ok(a !== 'min' && lv(r) === 'min' && r.from.n === 0, `old misses leave once ${H.TAIL} new answers are in (${a} -> min)`);
  for (let i = 0; i < 300; i++) r = H.add(r, { ok: true, repeat: i % 2 > 0 }); ok(r.seq.length === H.KEEP, 'the stored record stays short'); }
ok(lv(H.start({ n: 5, ok: 9, un: { n: 50, ok: 50 } })) !== undefined && H.evidence(H.start({ n: 5, ok: 9, un: { n: 50, ok: 50 } })).un.n === 5, 'a damaged count is clamped');
ok(H.MIN_LO === LS.ABS_LO && H.Z === LS.ABS_Z, 'the top bar is the closed-leak bar (one Wilson rule)');

console.log('GD-66: the stores');
const A = CPL.LEAK_IDS[2], B = CPL.LEAK_IDS[0], put = (k, o) => localStorage.setItem(k, JSON.stringify(o));
const old = (leaks) => put(PD.KEY, { v: 1, items: {}, stats: { n: 0, ok: 0 }, leaks, shown: {}, reviews: { day: 0, n: 0 } });
ok(PD.fadeOf(A) === 'full', 'no store: full');
old({ [A]: { n: 40, ok: 38, un: { n: 30, ok: 29 }, hint: { n: 10, ok: 9 } }, [B]: { n: 22, ok: 21 } });
ok(PD.fadeOf(A) === 'min' && PD.fadeOf(B) === 'mid', 'an old store is read as it is: 29 of 30 without a hint -> nothing; 21 of 22, hint unknown -> one line');
{ const before = localStorage.getItem(PD.KEY); PD.fadeOf(A); ok(localStorage.getItem(PD.KEY) === before, 'reading changes nothing'); }
PD.record(9001, A, false, 100); ok(PD.fadeOf(A) === 'min' && PD.load().leaks[A].n === 41 && PD.load().leaks[A].help.from.n === 40, 'the first new answer keeps the old counts under it (41 answers, none counted twice)');
PD.record(9002, A, false, 100); ok(PD.fadeOf(A) === 'mid' && PD.fadeOf(B) === 'mid', 'the second miss in a row steps back this leak only');
{ localStorage.clear(); for (let i = 0; i < 12; i++) PD.record(77, A, true, 100); ok(PD.fadeOf(A) === 'full', 'the same spot right 12 times today: full'); PD.record(78, A, true, 100, { close: true }); ok(PD.load().leaks[A].help.seq.length === 12, 'too close to call: no evidence'); }
{ localStorage.clear(); const R = 'club-post-fold-river'; ok(P.fadeOf(R) === 'full', 'Ladder, no store: full');
  put('pc-club-ladder-v1', { v: 1, post: { drills: { [R]: { n: 30, ok: 29 } } } }); ok(P.fadeOf(R) === 'mid' && P.fadeOf('club-post-thin-value') === 'full', 'an old rung record counts for its own rung only');
  P.noteDrill(R, false, { item: 'a', day: 5 }); P.noteDrill(R, false, { item: 'b', day: 5 }); ok(P.fadeOf(R) === 'full', 'two misses in a row on the rung: full');
  localStorage.clear(); P.recordCheckpoint(R, Array(8).fill(true), 1, [...'abcdefgh']); ok(P.fadeOf(R) === 'mid', 'a checkpoint has no help, so 8 of 8 counts');
  P.noteDrill(R, true, { item: 'z', proves: false }); ok(P.helpRecOf(R).seq.length === 8, '"depends on the table" is no evidence');
  for (let i = 0; i < 6; i++) PD.record(100 + i, R, true, 50); ok(P.fadeOf(R, PD.helpRecOf(R)) === 'min' && PD.fadeOf(R, P.helpRecOf(R)) === 'min', 'the rung and the drills on one leak share the record (8 + 6 right)'); }
{ localStorage.clear(); put('pc-ladder-v1', { v: 1, done: [], tries: {}, best: {}, drills: { r1: 9 } }); ok(L.helpOf('r1') === 'full', '6-max Ladder: 9 drills with no right rate on record: full');
  for (let i = 0; i < 5; i++) L.noteDrill('r1', L.load(), { ok: true, helped: true }); ok(L.helpOf('r1') === 'mid' && L.load().drills.r1 === 14, 'then 5 right: one line'); }

console.log('GD-54: the check');
const V = LS.laterVerdict;
ok(V({ n: 4, k: 0, bb: 90 }) === null, 'under 5 spots: no verdict');
ok(V({ n: 5, k: 5, bb: 0 }) === 'pass' && V({ n: 5, k: 4, bb: 12 }) === 'pass' && V({ n: 5, k: 4, bb: 20 }) === 'again', '5 or 4 right passes; one very big miss: not proven, not back');
ok(V({ n: 5, k: 3, bb: 13 }) === 'back' && V({ n: 5, k: 3, bb: 4 }) === 'again', 'two misses that cost over the bar: back; two cheap ones: check again');
ok(V({ n: 5, k: 2 }) === 'back' && V({ n: 5, k: 3 }) === 'again' && V({ n: 6, k: 5 }) === 'pass', 'with no BB price: most of them wrong brings it back');
ok(LS.LATER_BB === EX.EXAMS[2].per100 / 100, 'the bar is exam 3\'s mark');

console.log('GD-54: his ClubWPT leaks');
const ID = 'club-post-fold-river', DAY = 864e5, T0 = 1_800_000_000_000, real = Date.now; let now = T0; Date.now = () => now;
const cd = (s) => '23456789TJQKA'.indexOf(s[0]) * 4 + 'shdc'.indexOf(s[1]), cds = (s) => s.split(' ').map(cd); let pn = 0;
const hand = (miss, bb = 8, extra = {}) => { const call = pn++ % 3 === 2, pick = call ? 'call' : 'fold', chosen = miss ? (call ? 'fold' : 'call') : pick;
  const r = { street: 'river', facing: true, need: 0.4, pot: 20 + pn / 1000, players: 2, mode: 'clubwpt', answerKind: 'table', hero: cds('7h Ac'), board: cds('Ks 7d 2c 9h 3c'),
    br: { pick, chosen, lossBB: miss ? bb : 0, pickLo: call ? 7 : -0.2, chosenHi: miss ? -7 : 0.1, opts: [{ k: 'fold', bb: 0, lo: -0.2, hi: 0.2 }, { k: 'call', bb: call ? 8 : -8, lo: call ? 7 : -9, hi: call ? 9 : -7 }], bettor: 1, live: [1], posterior: { 1: { reg: .1, casual: .5, fish: .4 } } } };
  Object.assign(r.br, extra); r.postLeak = CPL.leakOfPost(r); return r; };
const play = (s, bb) => [...s].forEach(c => CP.recordDecision(hand(c === '0', bb)));
const st = () => (JSON.parse(localStorage.getItem(CP.STATE_KEY)) || { ids: {} }).ids[ID];
const fresh = () => { localStorage.clear(); CP.reset(); CP.setPoolCheck({ hash: 'h', inBand: true }, 'h'); now = T0; pn = 0; };
const strong = () => { fresh(); play('01'.repeat(10) + '1'.repeat(45)); };
strong(); ok(st().state === 'strong' && !CP.closed().length && CP.pendingClosed().length === 0, 'half right, then 45 right in one day: strong, not closed, no gold moment');
ok(CP.rankedLeaks().every(l => l.id !== ID) && CP.chances(ID).state === 'strong' && /4 right with no big miss closes it/.test(CP.chances(ID).bar.text), 'it leaves the fix list and says what closes it: "' + CP.chances(ID).bar.text + '"');
play('1'.repeat(60)); now += 6 * DAY; play('1'.repeat(60)); ok(st().state === 'strong', '120 more right in the first 6 days: still strong');
now += DAY; play('1111'); ok(st().state === 'strong' && /4 right so far, 1 to go/.test(CP.chances(ID).bar.text), 'a week later, 4 right: "' + CP.chances(ID).bar.text + '"');
play('1'); ok(st().state === 'closed' && CP.pendingClosed().length === 1, 'the fifth closes it, and that is the gold moment');
const closedStore = [localStorage.getItem(CP.KEY), localStorage.getItem(CP.STATE_KEY)];
play('00', 20); ok(st().state === 'closed', 'two misses the same day: the next check is a week away, still closed');
now += 7 * DAY; play('10101', 9); ok(st().state === 'open' && st().back.log.length === 5 && CP.pendingReopened().length === 1, 'a week later 2 of 5 wrong, 18 BB lost: open again');
{ const m = HM.reopenMomentHTML(CP.pendingReopened()[0]); ok(/Back: it cost you again/.test(m) && /A♣/.test(m) && /9\.0 BB better/.test(m) && /3 right in 5 later spots, 18\.0 BB lost/.test(m), 'the card names the hand: ' + HM.backSpot(st().back)); }
ok(CP.rankedLeaks().some(l => l.id === ID) && HM.progressRowsHTML(CP.progressRows()).includes('Back: it cost you again'), 'it is on the fix list again, and its row says why');
play('1'.repeat(9)); ok(st().state === 'open', '9 right: not enough yet'); play('1'.repeat(30)); ok(st().state === 'strong', 'played right again: strong');
now += 7 * DAY; play('11111'); ok(st().state === 'closed' && st().reopens.length === 1, 're-closed on the next later check; the comeback stays on record');
now += 7 * DAY; play('11101', 9); ok(st().state === 'closed', 'one miss on a closed leak: stays closed');
{ now += 7 * DAY; play('11'); CP.recordDecision(hand(true, 30, { tier: 'close' })); CP.recordDecision(hand(true, 30, { dep: 'tight' })); ok(st().check.log.length === 2, 'too close to call and "depends on the table" are no evidence'); }

strong(); now += 7 * DAY; play('10101', 9); ok(st().state === 'open' && !st().back && !CP.pendingReopened().length, 'a strong leak that fails its check is open again, with no "Back" card (it was never closed)');
strong(); now += 7 * DAY; for (let i = 0; i < 5; i++) CP.laterCheck(ID, { src: i % 2 ? 'test' : 'today', t: now, right: true, spot: { hand: ['Kh', '9d'], board: ['Ac'], pick: 'fold' }, chose: 'fold' }); ok(st().state === 'closed', 'weekly test and Today spots close it too');
CP.reset(); now += 8 * DAY; for (const r of [1, 0, 1, 0, 1]) CP.laterCheck(ID, { src: 'test', t: now, right: !!r, bb: 7, spot: { hand: ['Th', '9d'], board: ['Ac', '7d', '2s'], pick: 'fold' }, chose: 'call' });
ok(st().state === 'open' && HM.backSpot(st().back) === 'On the weekly test: 10♥\u00a09♦ on A♣\u00a07♦\u00a02♠. You called. Folding was 7.0 BB better.', 'and bring it back: ' + HM.backSpot(st().back));

console.log('GD-54: old stores and new marks');
const oldState = (x = {}) => put(CP.STATE_KEY, { v: 1, rules: 3, ids: { [ID]: { state: 'closed', before: { pct: 50, n: 20, k: 10 }, now: { pct: 100, n: 20, k: 20 }, at: T0 - 90 * DAY, total: 65, shown: true, path: 'gain', reopens: [], retain: { due: T0 - 83 * DAY, n: 2, k: 2 }, ...x } } });
strong(); oldState(); CP.reset(); CP.evaluate(); ok(CP.closed().includes(ID) && !CP.pendingClosed().length, 'a leak closed under the old rule stays closed, quietly');
play('11111'); ok(st().state === 'closed' && !CP.pendingClosed().length && st().at === T0 - 90 * DAY, 'a passed check keeps it closed and keeps its date');
now += 7 * DAY; play('00011', 6); ok(st().state === 'open' && st().back, 'new evidence brings it back');
strong(); oldState(); CP.reset(); play('10101', 4); ok(st().state === 'closed' && !st().check.log.length, 'two cheap misses (8 BB in 5 spots) do not');
// a regrade takes a mark back: the leak that came back on it is closed again
{ const CLUB = await import('../js/club-store.js');
  strong(); now += 7 * DAY; play('11111'); now += 7 * DAY; const hs = [...'10101'].map(c => hand(c === '0', 9)); hs.forEach((r, i) => { CLUB.load().hands.push({ t: now + i, decisions: [r] }); CP.recordDecision(r); });
  ok(st().state === 'open', 'came back on two marks'); CP.rebook(() => { hs[1].br.dep = 'tight'; hs[1].br.tier = 'close'; });
  ok(st().state === 'closed' && !st().reopens.length && st().check.log.length === 4, 'one mark is taken back ("depends on the table"): the leak is closed again, 4 answers into its check'); CLUB.load().hands.length = 0; }
Date.now = real;

console.log('GD-54: the 6-max record');
{ localStorage.clear(); LS.reset(); CH.reset(); CH.setClassifier((r) => r.w, (r) => r.bad); let t = T0; Date.now = () => t; const go = (s) => [...s].forEach(c => { CH.recordLive({ w: 'X', bad: c === '0', mix: [1], quality: 'exact' }, t); LS.evaluate({ 'X|a': {} }); }), S = () => LS.spots().X.state;
  go('01'.repeat(10) + '1'.repeat(45)); ok(S() === 'strong' && LS.isResting('X') && !LS.isClosed('X') && LS.strongList().length === 1, 'same-day play makes it strong, not closed: "' + LS.strongList()[0].text + '"');
  t += 8 * DAY; go('11'); ok(/2 right so far, 3 to go/.test(LS.strongList()[0].text), LS.strongList()[0].text); go('111'); ok(S() === 'closed' && LS.pendingClosed().length === 1, '5 right a week later closes it');
  t += 8 * DAY; go('00011'); ok(S() === 'open' && LS.isBack('X'), 'a later week mostly wrong brings it back');
  put(LS.KEY, { v: 1, spots: { X: { state: 'closed', before: { pct: 50, n: 20 }, now: { pct: 100, n: 20 }, at: t, total: 70, shown: true } } }); LS.reset(); LS.evaluate({}); ok(LS.isClosed('X'), 'an old closed spot stays closed'); Date.now = real; }

console.log('GD-54: how often a check is wrong (20,000 checks a row; a miss costs 1 to 12 BB, average about 5)');
{ let sd = 7; const rr = () => { sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0; return sd / 2 ** 32; }; const out = {};
  for (const p of [0.95, 0.9, 0.85, 0.7, 0.5]) { const c = { pass: 0, back: 0, again: 0 }; for (let i = 0; i < 20000; i++) { let k = 0, bb = 0; for (let j = 0; j < 5; j++) if (rr() < p) k++; else bb += Math.min(12, 1 - 4 * Math.log(1 - rr())); c[V({ n: 5, k, bb })]++; } out[p] = c; console.log(`    right ${100 * p}%: closes ${(c.pass / 200).toFixed(1)}%, comes back ${(c.back / 200).toFixed(1)}%, checked again ${(c.again / 200).toFixed(1)}%`); }
  ok(out[0.9].back / 200 < 6 && out[0.5].back / 200 > 35 && out[0.5].pass / 200 < 20, 'a 90% player rarely loses a closed leak; a 50% player often does and rarely closes one'); }
console.log(bad ? `help-leaks-test: FAIL (${bad} of ${n})` : `help-leaks-test: all ${n} passed`); process.exit(bad ? 1 : 0);
