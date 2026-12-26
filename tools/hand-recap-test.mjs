// The end-of-hand line tells the truth (2026-12-22). Pure, node only: node tools/hand-recap-test.mjs
// handRecap (js/reason.js), the side judgement of a withheld answer (js/trust-gate.js sideJudge), the one rough rule (js/grade.js) and the
// stored-record reader (js/all-hands.js recapStep). Live play is covered by tools/completeness-test.mjs.
class Mem { constructor() { this.m = new Map(); } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } key(i) { return [...this.m.keys()][i] ?? null; } get length() { return this.m.size; } }
globalThis.localStorage = new Mem(); globalThis.addEventListener = () => {};
const R = await import('../js/reason.js'), T = await import('../js/trust-gate.js'), G = await import('../js/grade.js'), AH = await import('../js/all-hands.js');
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const good = (street, act) => ({ street, act, state: 'graded', tier: 'best', lossBB: 0 }), miss = (street, act, lossBB) => ({ street, act, state: 'graded', tier: 'mistake', lossBB });
const open = (street, act, side) => ({ street, act, state: 'none', tier: null, side }), wait = (street, act) => ({ street, act, state: 'pending', tier: null });
const rc = R.handRecap, J = (x) => JSON.stringify(x), price = { kind: 'price', verdict: 'miss', say: 'fold', eq: 0.02, need: 0.27 };

// 1. "the cards" only when every choice was graded and none was a mistake: every mix of up to 3 steps
const kinds = [() => good('flop', 'call'), () => miss('turn', 'call', 4), () => miss('preflop', 'call', null), () => open('river', 'call'), () => wait('river', 'call'), () => open('river', 'call', price), () => open('turn', 'check', { kind: 'bound', verdict: 'fine', alt: 'bet', bb: 0 }), () => ({ street: 'river', act: 'call', tier: null })];
let seen = 0;
for (const a of kinds) for (const b of kinds) for (const c of kinds) for (const net of [-80, 0, 30]) {
  const st = [a(), b(), c()], x = rc(st, net), all = st.every(s => s.tier && s.tier !== 'mistake'), says = /the cards/.test(x.short) || /was the cards, not/.test(x.long);
  ok(says === (all && net < 0), `cards ${all} ${net}: ${J(x)}`); if (says) seen++;
  if (/the cards/.test(x.long)) ok(net < 0 && st.every(s => s.tier), `"the rest was the cards" with an open choice: ${J(x)}`);
  ok(x.short.length <= 46 && !/NaN|undefined|null|the the/.test(x.short + x.long), `short and clean (${x.short.length}): ${J(x)}`);
  if (net < 0) ok(!!x.short && !!x.long, `a lost hand always says something: ${J(st)}`);
}
ok(seen > 0, 'the cards line is still reachable');
// 2. the words
ok(rc([good('flop', 'call'), open('river', 'call', price)], -90).short === 'Fold river: you win 2%, need 27%', 'eight high called down: the price miss is named: ' + rc([good('flop', 'call'), open('river', 'call', price)], -90).short);
ok(rc([good('flop', 'call'), open('river', 'call')], -90).short === "Can't judge your river call", 'ungraded');
ok(rc([good('flop', 'call'), wait('river', 'call')], -90).short === 'Still checking your river call', 'pending');
ok(rc([open('river', 'call', price)], 40).short.startsWith('Fold river'), 'a price miss is named on a won hand too');
ok(rc([good('flop', 'call')], 40).right === true && rc([good('flop', 'call')], -40).right === true, 'every choice right is right, won or lost');
ok(!rc([good('preflop', 'fold')], -1).right, 'a preflop fold gets no cheer');
ok(rc([miss('flop', 'call', 4)], 40).miss === true && rc([miss('flop', 'call', 4)], 40).short === rc([miss('flop', 'call', 4)], -40).short, 'a mistake reads the same on a won hand');
ok(rc([wait('river', 'call')], 40).short === 'Still checking your river call', 'a won hand waits for its grade out loud too');
ok(rc([open('river', 'call')], 40).short === '' && rc([], -5).short === '', 'a won hand with no answer, or no choice of his: no line');
ok(/^Mistake: flop call −4\.0 BB avg \+1$/.test(rc([miss('flop', 'call', 4), open('river', 'call', price)], -90).short), 'a graded mistake leads, the price miss is counted');
ok(/^Mistake: preflop call, no BB price$/.test(rc([miss('preflop', 'call', null)], -9).short), 'an unpriced mistake is named');
ok(/rest was the cards/.test(rc([miss('flop', 'call', 4), good('turn', 'call')], -90).long) && !/cards/.test(rc([miss('flop', 'call', 4), open('turn', 'call')], -90).long), 'the rest was the cards: only when the rest was graded');

// 3. sideJudge: only when the gate withholds; price outside the margin; raises never
const o = (key, bb, w = 1) => ({ key, bb, lo: bb - w, hi: bb + w }), ans = (pick, options, p) => ({ pick, options, price: p });
const riv = (chosen, eq, more = {}) => T.sideJudge({ street: 'river', toCall: 10, nPlayers: 3, chosen, pot: 30, answer: ans('call', [o('fold', 0), o('call', 2), o('raise:30', 1)], { eq, need: 0.27 }), ...more });
ok(riv('call', 0.02).verdict === 'miss' && riv('call', 0.02).say === 'fold' && riv('fold', 0.02).verdict === 'fine', 'under the price: calling is the miss');
ok(riv('fold', 0.6).verdict === 'miss' && riv('fold', 0.6).say === 'call' && riv('call', 0.6).verdict === 'fine', 'over the price: folding is the miss');
ok(riv('call', 0.3).verdict === 'close' && riv('raise', 0.02) === null, 'inside the margin: close; a raise is never judged on price');
ok(T.sideJudge({ street: 'river', toCall: 10, nPlayers: 2, chosen: 'call', pot: 30, answer: ans('fold', [o('fold', 0), o('call', -5)], { eq: 0.02, need: 0.27 }) }) === null, 'a trusted answer gets no side judgement (it is graded)');
const fl = (chosen, callBB, eq, street = 'flop') => T.sideJudge({ street, toCall: 5, nPlayers: 3, chosen, pot: 20, hclass: 'medium', answer: ans('raise:15', [o('fold', 0), o('call', callBB), o('raise:15', callBB + 4)], { eq, need: 0.3 }) });
ok(fl('call', 3, 0.15) === null, 'a flop draw under the price whose call still earns is not called a miss');
ok(fl('call', -3, 0.15).verdict === 'miss' && fl('call', 3, 0.5).verdict === 'fine' && fl('call', 3, 0.5).alt === 'raise', 'flop call against / for the price');
ok(fl('fold', 6, 0.5).kind === 'bound' && fl('fold', 6, 0.5).verdict === 'miss' && fl('fold', 0.5, 0.5) === null, 'flop fold: judged by the trusted call value, never by the price alone');
const chk = (gap, chosen = 'check') => T.sideJudge({ street: 'flop', toCall: 0, nPlayers: 3, chosen, pot: 9, hclass: 'medium', answer: ans('bet:6', [o('check', 1), o('bet:6', 1 + gap)], null) });
ok(chk(0.6).verdict === 'fine' && chk(3) === null && chk(0.6, 'bet') === null, 'a check is fine only when the overrated bet adds next to nothing');
for (const j of [riv('call', 0.02), riv('fold', 0.6), riv('call', 0.3), riv('call', 0.6), fl('fold', 6, 0.5), chk(0.6)]) ok(!/NaN|undefined|null/.test(R.sideLabel(j) + R.sideLine(j)) && !/^Mistake/.test(R.sideLabel(j)), 'side words: ' + R.sideLabel(j) + ' | ' + R.sideLine(j));

// 4. a rough answer never stamps Mistake; the exception needs every chart
const mix = (f, c, r) => [{ t: 'f', label: 'Fold', freq: f }, { t: 'c', label: 'Call', freq: c }, { t: 'r', label: 'Raise 9', freq: r }];
ok(G.roughSpot({ quality: 'exact', estimateSpot: true }, 'preflop') && G.roughSpot({ quality: 'approx' }, 'preflop') && G.roughSpot({ quality: 'exact', rare: true }, 'preflop') && !G.roughSpot({ quality: 'exact' }, 'preflop'), 'the one rough rule');
ok(G.roughGrade(mix(0, 0, 1)).label === 'Rough guess: raise' && G.roughGrade(mix(0, 0, 1)).cls === 'n', 'neutral chip');
ok(G.plainWrong([mix(0, 0, 1), mix(0.005, 0, 0.995)], 'f') && !G.plainWrong([mix(0, 0, 1), mix(0.1, 0, 0.9)], 'f') && !G.plainWrong([mix(0, 0, 1), null], 'f') && !G.plainWrong([mix(0, 0, 1), mix(1, 0, 0)], 'c') && !G.plainWrong([mix(0, 0, 1), mix(0, 0, 1)], 'r'), 'plainly wrong: every chart, one other play, 99% or more');
const pre = { street: 'preflop', mode: 'clubwpt', chosen: 'f', mix: mix(0, 0, 1), grade: 'Mistake', gcls: 'r', quality: 'approx', estimate: true, answerKind: 'balanced-fallback' };
ok(G.recordGrade(pre).balanced.cls === 'n' && !AH.isMistake(pre) && AH.recapStep(pre).state === 'none', 'an old red rough record reads neutral, is no mistake, and is not graded');
ok(AH.isMistake({ ...pre, plain: true }) && AH.recapStep({ ...pre, plain: true }).tier === 'mistake' && G.recordGrade({ ...pre, plain: true }).balanced.cls === 'r', 'folding aces when every chart raises stays wrong');
// 5. no NaN, and the sentence names what Balanced really does
const txt = AH.likelyText({ ...pre, plain: true }) + AH.likelyHTML({ ...pre, plain: true });
ok(!/NaN|undefined/.test(txt) && /raises/.test(txt) && !/folds/.test(txt), 'likely text: ' + txt);
ok(!AH.likelyMistake({ ...pre, chosen: 'c', mix: mix(1, 0, 0), facing: true, gcls: 'n', need: 0.3 }), 'no equity stored: no price claim');
ok(!AH.likelyMistake({ ...pre, chosen: 'f', mix: mix(1, 0, 0) }), 'he folded and Balanced folds 100%: never "likely a mistake"');
// 6. the stored hand
const post = { street: 'river', mode: 'clubwpt', chosen: 'c', facing: true, answerKind: 'table', quality: 'table', grade: 'Best', gcls: 'g', mix: mix(0, 1, 0), br: { pick: 'call', chosen: 'call', lossBB: 0, tier: 'best' } };
ok(AH.allCards({ decisions: [post] }) && !AH.allCards({ decisions: [post], gaps: [{ street: 'preflop', act: 'call' }] }) && !AH.allCards({ decisions: [post, { ...post, br: undefined, answerKind: 'estimate', estimate: true, gcls: 'n' }] }) && !AH.allCards({ decisions: [] }), 'allCards needs every choice graded');
ok(AH.recapStep({ ...post, br: undefined, gcls: 'n', answerKind: 'estimate' }, true).state === 'pending' && AH.recapStep(post).state === 'graded', 'pending only while the app says so');
console.log(bad ? `hand-recap-test: ${bad} FAIL of ${n}` : `hand-recap-test OK (${n} checks)`); process.exit(bad ? 1 : 0);
