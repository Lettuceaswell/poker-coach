// Gauge v11-leaks, claim L7 (words) and the naming rule (build B).   node tools/score/v11-leaks/words-test.js   (exit 0/1, ~1 s)
//  1. No sentence appears under two ids or two habits (type sentences, action sentences, closed words, spot words, goal names).
//  2. Every habit and both new ids have open, closed and spot wording inside the Why limits: at most 15 words a sentence, no
//     word from the jargon list, a capital first letter; open and closed sentences end with a full stop.
//  3. A call is never called a bet: each action sentence names the action he took (a call says "call", a fold "fold", ...),
//     and a call or fold sentence never opens with "You bet" / "You raise" (the raised habit says "You bet, get raised, and call").
//  4. The rule: the sentence he reads names the habit only when one habit holds more than half of that leak's lost BB with at
//     least 3 mistakes; the home goal, the spot words and the closed words follow it; one source (club-post.js wordsOf).
class Mem { constructor() { this.m = new Map(); } get length() { return this.m.size; } key(i) { return [...this.m.keys()][i] ?? null; } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } clear() { this.m.clear(); } }
Object.defineProperty(globalThis, 'localStorage', { value: new Mem(), configurable: true, writable: true }); globalThis.addEventListener = () => {};
let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { console.log('  FAIL ' + m); fails++; } else if (process.env.V) console.log('  ok   ' + m); };
const L = await import('../../../js/club-post-leaks.js'), CP = await import('../../../js/club-post.js'), HM = await import('../../../js/club-home.js');
const HW = L.HABIT_WORDS || {}, NEW = L.NEW_IDS || [];
ok(Object.keys(HW).length >= 7 && NEW.length === 2 && typeof L.habitOf === 'function', `habits exist (${Object.keys(HW).length}) and two new ids`);
export const JARGON = /\b(GTO|EV|MDF|SPR|NashConv|regret|equilibrium|solver|node|combos?|polari[sz]ed|ranges?|frequenc(y|ies)|exploit\w*|indifferent|equity|bluff-?catchers?|c-?bets?|barrels?|float\w*|value-?bets?|showdown value|pot odds|implied odds|outs|semi-?bluffs?)\b/i;
const words = (s) => s.trim().split(/\s+/).length, sentences = (t) => t.split(/(?<=[.!?])\s+/).filter(Boolean);
// ---- 1. one owner per sentence ----
{
  const own = new Map(); const put = (text, id, habit) => { const o = own.get(text) || { ids: new Set(), habits: new Set() }; if (id) o.ids.add(id); if (habit) o.habits.add(habit); own.set(text, o); };
  for (const id of L.BOOK_IDS) { put(L.LEAK_WORDS[id], id); put(L.CLOSED_WORDS[id], id); put(L.SPOT_WORDS[id], id); for (const w of Object.values(L.LEAK_ACT_WORDS[id] || {})) put(w, id); }
  for (const [h, H] of Object.entries(HW)) { put(H.spot, null, h); put(H.closed, null, h); for (const [id, acts] of Object.entries(H.open)) for (const w of Object.values(acts)) { put(w[0], id, h); put('goal: ' + w[1], id, h); } }
  const idLevel = new Set(L.BOOK_IDS.flatMap(id => [L.LEAK_WORDS[id], L.CLOSED_WORDS[id], L.SPOT_WORDS[id], ...Object.values(L.LEAK_ACT_WORDS[id] || {})]));
  const bad = [...own].filter(([t, o]) => o.ids.size > 1 || o.habits.size > 1 || (o.habits.size && idLevel.has(t)));
  ok(!bad.length, `no sentence under two ids or two habits (${own.size} texts)${bad.length ? ' — ' + bad.map(([t]) => `"${t}"`).join('; ') : ''}`);
  for (const id of L.BOOK_IDS) ok(L.LEAK_WORDS[id] && L.CLOSED_WORDS[id] && L.SPOT_WORDS[id], `${id}: open, closed and spot words exist`);
}
// ---- 2 + 3. limits, jargon, the action named ----
{
  const ACT = { call: /\bcall/i, fold: /\bfold/i, check: /\bcheck/i, bet: /\b(bet|betting)\b/i, raise: /\braise/i, size: /\bsize\b/i };
  const check = (where, text, { act = null, stop = true, habit = null } = {}) => {
    ok(typeof text === 'string' && /^[A-Z]/.test(text) && (!stop || /\.$/.test(text)), `${where}: a sentence ("${text}")`);
    for (const s of sentences(text || '')) ok(words(s) <= 15, `${where}: at most 15 words a sentence (${words(s)}: "${s}")`);
    ok(!JARGON.test(text), `${where}: no jargon ("${text}")`);
    if (act) {
      ok(ACT[act].test(text), `${where}: the ${act} sentence says "${act}" ("${text}")`);
      if (act === 'call' || act === 'fold' || act === 'check') ok(habit === 'ft-raised' ? /^You bet, get raised, and (call|fold)\b/.test(text) : !/^You (just )?(bet|raise)\b/i.test(text), `${where}: a ${act} is never called a bet or a raise ("${text}")`);
    }
  };
  for (const id of NEW) {
    check(`${id} default`, L.LEAK_WORDS[id]); check(`${id} closed`, L.CLOSED_WORDS[id]); check(`${id} spot`, L.SPOT_WORDS[id], { stop: false });
    for (const [act, w] of Object.entries(L.LEAK_ACT_WORDS[id] || {})) check(`${id} ${act}`, w, { act });
    ok(Object.keys(L.LEAK_ACT_WORDS[id] || {}).length >= 3 && HM.goalName(id, L.LEAK_WORDS[id]) && words(HM.goalName(id, L.LEAK_WORDS[id])) <= 8, `${id}: a sentence per action and a short goal name ("${HM.goalName(id, L.LEAK_WORDS[id])}")`);
  }
  for (const [h, H] of Object.entries(HW)) {
    check(`${h} spot`, H.spot, { stop: false }); check(`${h} closed`, H.closed);
    const all = Object.entries(H.open).flatMap(([id, acts]) => Object.entries(acts).map(([act, w]) => ({ id, act, w })));
    ok(all.length >= 1 && all.every(x => L.habitIds(h).includes(x.id) && L.RECORD_IDS.includes(x.id)), `${h}: at least one open sentence, under ids it can sit under`);
    for (const x of all) { check(`${h} under ${x.id} (${x.act})`, x.w[0], { act: x.act, habit: h }); ok(x.w[1] && words(x.w[1]) <= 8 && !JARGON.test(x.w[1]) && HM.goalName(x.id, x.w[0]) === x.w[1], `${h} ${x.act}: goal name "${x.w[1]}"`); }
  }
}
// ---- 4. the naming rule through the real recorder ----
{
  const R = '23456789TJQKA'; const cd = (x) => R.indexOf(x[0]) * 4 + 'shdc'.indexOf(x[1]); const cds = (x) => x.split(' ').map(cd);
  const REG = { reg: 0.8, casual: 0.2 }; let now = 1_797_000_000_000;
  const HANDS = { draw: ['Jh Th', 'Kh 7h 2c'], nothing: ['Ah Qc', 'Ks 7d 2c'], weak: ['7h 6c', 'Ks 7d 2c'], top: ['Kh Qc', 'Ks 7d 2c 9h'], big: ['7h 7c', 'Ks 7d 2c'] };
  // a flop/turn bet he faces: pick, his choice, the BB it lost, and the going-forward fields
  const ft = (hand, pick, chosen, loss, extra = {}) => {
    const [h, b] = HANDS[hand], board = cds(b);
    const r = { street: board.length === 3 ? 'flop' : 'turn', facing: true, need: 0.28, pot: 20, players: 2, hero: cds(h), board, mode: 'clubwpt', answerKind: 'table', ...extra,
      br: { pick, chosen, lossBB: chosen === pick ? 0 : loss, chosenBB: chosen === pick ? 0 : -loss, bestBB: 0, pickLo: -0.3, chosenHi: chosen === pick ? 0.3 : -loss + 0.3, pot: 20, bettor: 1, live: [1], posterior: { 1: REG },
        opts: ['fold', 'call', 'raise:12'].map(k => ({ k, bb: k === pick ? 0 : -loss, lo: (k === pick ? 0 : -loss) - 0.3, hi: (k === pick ? 0 : -loss) + 0.3 })) } };
    r.hclass = L.handClassOf(r.hero, r.board); r.postLeak = L.bookOf(r); return r;
  };
  const fresh = () => { localStorage.clear(); CP.reset(); CP.setPoolCheck({ hash: 'h', inBand: true }, 'h'); CP.setHandCount(() => 300); };
  const LC = 'club-post-light-call', OF = 'club-post-over-fold';
  ok(L.habitOf(ft('draw', 'fold', 'call', 5)) === 'ft-draw' && L.habitOf(ft('nothing', 'fold', 'call', 5)) === 'ft-nothing' && L.habitOf(ft('weak', 'fold', 'call', 5)) === 'ft-weak-pair' && L.habitOf(ft('top', 'fold', 'call', 5)) === 'ft-top-big' && L.habitOf(ft('big', 'call', 'call', 5)) === 'ft-big-hand'
    && L.habitOf(ft('top', 'fold', 'call', 5, { need: 0.2 })) === null && L.habitOf(ft('top', 'fold', 'call', 5, { need: 0.2, raised: true })) === 'ft-raised' && L.habitOf(ft('weak', 'fold', 'call', 5, { behind: 2 })) === 'ft-behind' && L.habitOf(ft('weak', 'fold', 'call', 5, { raised: true, behind: 2 })) === 'ft-raised' && L.habitOf(ft('draw', 'fold', 'call', 5, { behind: 2 })) === 'ft-draw',
  'habitOf: draw, nothing, weak or medium pair, top pair vs a big bet, very strong hand; raised and behind from the new fields; top pair vs a small bet has none');
  { // situation only: the same spot gives the same habit whatever the answer and whatever he chose
    const ks = new Set(); for (const pick of ['fold', 'call', 'raise:12']) for (const ch of ['fold', 'call', 'raise:12']) ks.add(L.habitOf(ft('draw', pick, ch, 4)));
    const bare = { street: 'flop', facing: true, need: 0.28, players: 2, hero: cds('Jh Th'), board: cds('Kh 7h 2c') };
    ok(ks.size === 1 && L.habitOf(bare) === 'ft-draw', 'habitOf reads the situation only (same habit for every answer and every pick; works with no answer at all)');
  }
  // one habit holds most of the lost BB -> its sentence, goal, spot and (once closed) closed words
  fresh();
  for (let i = 0; i < 4; i++) CP.recordDecision(ft('draw', 'fold', 'call', 6), ++now);
  for (let i = 0; i < 2; i++) CP.recordDecision(ft('nothing', 'fold', 'call', 3), ++now);
  for (let i = 0; i < 6; i++) CP.recordDecision(ft('weak', 'fold', 'fold', 0), ++now);
  const hw = HW['ft-draw'].open[LC].call;
  ok(CP.wordsOf(LC) === hw[0] && CP.topLeak().words === hw[0] && CP.topLeak().habit === 'ft-draw' && CP.rankedLeaks()[0].words === hw[0], `draw calls hold 24 of 30 BB lost: the leak reads "${CP.wordsOf(LC)}"`);
  ok(CP.progressRows().find(r => r.id === LC).words === hw[0] && CP.progressRows().find(r => r.id === LC).spot === HW['ft-draw'].spot && CP.spotOf(LC) === HW['ft-draw'].spot, 'Progress row: the same sentence, the habit\'s spot words');
  ok(HM.goalName(LC, CP.topLeak().words) === hw[1] && HM.homeInnerHTML({ top: CP.topLeak(), chances: CP.chances(LC), totalN: 12 }).includes(hw[1]), `home goal names the habit: "${hw[1]}"`);
  ok(CP.closedWordsOf(LC) === HW['ft-draw'].closed, `closed words follow the habit: "${CP.closedWordsOf(LC)}"`);
  const tl = CP.data().ids[LC].habits;
  ok(tl['ft-draw'].n === 4 && tl['ft-draw'].m === 4 && tl['ft-draw'].loss === 24 && tl['ft-draw'].last === now - 8 && tl['ft-weak-pair'].n === 6 && tl['ft-weak-pair'].m === 0, 'the store tallies n / m / loss / last per habit: ' + JSON.stringify(tl['ft-draw']));
  // no habit holds most -> the type's own sentence
  fresh();
  for (let i = 0; i < 3; i++) CP.recordDecision(ft('draw', 'fold', 'call', 5), ++now);
  for (let i = 0; i < 3; i++) CP.recordDecision(ft('nothing', 'fold', 'call', 5), ++now);
  ok(CP.wordsOf(LC) === L.LEAK_WORDS[LC] && CP.topLeak().habit === null && CP.spotOf(LC) === L.SPOT_WORDS[LC], 'two habits share the loss: the type\'s own sentence');
  // under the sample floor -> the type's own sentence
  fresh();
  for (let i = 0; i < 2; i++) CP.recordDecision(ft('draw', 'fold', 'call', 30), ++now);
  CP.recordDecision(ft('nothing', 'fold', 'call', 2), ++now);
  ok(L.HABIT_MIN_M === 3 && L.HABIT_SHARE === 0.5 && CP.wordsOf(LC) === L.LEAK_WORDS[LC], 'two big draw calls (under the floor of 3 mistakes): the type\'s own sentence');
  CP.recordDecision(ft('draw', 'fold', 'call', 30), ++now);
  ok(CP.wordsOf(LC) === hw[0], 'the third one names the habit');
  // the same habit on the other half of the pair has its own sentence; an action with no habit sentence keeps the type's
  fresh();
  for (let i = 0; i < 3; i++) CP.recordDecision(ft('draw', 'call', 'fold', 5), ++now);
  ok(CP.wordsOf(OF) === HW['ft-draw'].open[OF].fold[0] && CP.wordsOf(OF) !== hw[0], `folded draws under over-fold: "${CP.wordsOf(OF)}"`);
  fresh();
  for (let i = 0; i < 3; i++) CP.recordDecision(ft('nothing', 'call', 'fold', 5), ++now);
  ok(CP.wordsOf(OF) === L.LEAK_ACT_WORDS[OF].fold, 'a habit with no sentence for that action: the type\'s own sentence');
  // a clean record names no habit
  fresh();
  for (let i = 0; i < 30; i++) CP.recordDecision(ft(['draw', 'nothing', 'weak', 'top', 'big'][i % 5], i % 2 ? 'fold' : 'call', i % 2 ? 'fold' : 'call', 0), ++now);
  ok(!CP.topLeak() && !CP.rankedLeaks().length && !CP.habitNamed(LC) && !CP.habitNamed(OF) && CP.progressRows().length === 0, 'a player with no mistake: no open leak, no habit sentence, no row');
  // v11-leaks send-back: a habit is judged on its own and keeps a "fine" parent open (the draw chaser)
  fresh();
  for (let i = 0; i < 110; i++) { const k = i % 5 === 0 ? 'draw' : i % 5 < 3 ? 'nothing' : 'weak'; CP.recordDecision(ft(k, 'fold', k === 'draw' && i % 25 ? 'call' : 'fold', 9), ++now); }
  for (let i = 0; i < 60; i++) CP.recordDecision(ft(['top', 'big', 'weak'][i % 3], 'call', 'call', 0), ++now);
  { const tp = CP.topLeak(), c = CP.chances(LC), Hd = CP.data().ids[LC].habits['ft-draw'];
    ok(Hd.n === 22 && Hd.m >= 17 && Hd.seq && Hd.seq.l.length === 22, `the draw habit keeps its own sequence (${Hd.n} chances, ${Hd.m} wrong)`);
    ok(tp && tp.id === LC && tp.habit === 'ft-draw' && tp.words === hw[0] && !tp.led && tp.n === CP.data().ids[LC].n && tp.m === CP.data().ids[LC].m, `wrong on ${Hd.m} of ${Hd.n} draws while right on the other ${CP.data().ids[LC].n - Hd.n} light-call spots, parent still open on its own: the row names the draw habit and keeps the whole leak's count and cost ("${tp && tp.words}")`);
    ok(c.state === 'open' && !c.habit && c.n === CP.data().ids[LC].n && c.bar && c.bar.text && CP.openHabits(LC)[0].habit === 'ft-draw', `an open parent keeps its own bar (${c.bar && c.bar.text})`);
    ok(!CP.closed().includes(LC) && HM.goalName(LC, tp.words) === hw[1] && CP.progressRows().find(r => r.id === LC).words === hw[0], 'the parent cannot close while the habit is open; home goal and Progress row name the habit');
    // he fixes it: right on the next draws -> the habit closes by the judge, the parent reads fine again
    let closedAt = 0; for (let i = 0; i < 120 && !closedAt; i++) { CP.recordDecision(ft('draw', i % 2 ? 'fold' : 'call', i % 2 ? 'fold' : 'call', 5), ++now); CP.evaluate(); if (!CP.openHabits(LC).length && !CP.openHabits(OF).length) closedAt = i + 1; }
    if (process.env.DBG) console.log(JSON.stringify(CP.openHabits(LC).map(o => ({ h: o.habit, n: o.n, m: o.m, st: o.j.state, bl: o.j.blocked, bar: o.j.bar, gate: o.j.gate, now40: o.j.now40 }))), JSON.stringify(CP.openHabits(OF).map(o => o.habit)));
    ok(closedAt > 0 && !CP.rankedLeaks().some(l => l.id === LC), `after ${closedAt} right draw decisions the habit is no longer open and the leak leaves the list`); }
  // the draw chaser whose parent reads "not a leak" on its own (first window 80%+ and well ahead of one button): the habit leads
  fresh();
  for (let i = 0; i < 110; i++) { const k = i % 5 === 0 ? 'draw' : i % 5 < 3 ? 'nothing' : 'weak', pick = k === 'weak' ? 'call' : 'fold'; CP.recordDecision(ft(k, pick, k === 'draw' && i % 25 ? 'call' : pick, 9), ++now); }
  { const tp = CP.topLeak(), c = CP.chances(LC), Hd = CP.data().ids[LC].habits['ft-draw'];
    if (process.env.DBG) console.log(JSON.stringify({ tp, c, Hd, P: CP.data().ids[LC].n }));
    ok(tp && tp.id === LC && tp.led && tp.habit === 'ft-draw' && tp.words === hw[0] && tp.n === Hd.n && tp.m === Hd.m && tp.loss === Hd.loss, `parent "not a leak" on its own, wrong on ${Hd.m} of ${Hd.n} draws: the top leak is the draw habit with its own numbers`);
    ok(c.state === 'open' && c.habit === 'ft-draw' && c.n === Hd.n && c.bar && c.bar.text, `the parent no longer reads "not a leak": its bar is the habit's (${c.bar && c.bar.text})`); }
  // no pair into a calling station: flop and later streets read differently
  const st = (street, chosen) => { const board = cds(street === 'flop' ? 'Ks 7d 2c' : 'Ks 7d 2c 9h'); const r = { street, facing: false, need: null, pot: 14, players: 2, hero: cds('Ah Qc'), board, mode: 'clubwpt', answerKind: 'table',
    br: { pick: 'check', chosen, lossBB: chosen === 'check' ? 0 : 4, chosenBB: chosen === 'check' ? 0 : -4, bestBB: 0, pickLo: -0.3, chosenHi: chosen === 'check' ? 0.3 : -3.7, pot: 14, bettor: null, live: [1], posterior: { 1: { fish: 0.5, bigfish: 0.4, casual: 0.1 } }, opts: [{ k: 'check', bb: 0, lo: -0.3, hi: 0.3 }, { k: 'bet:7', bb: -4, lo: -4.3, hi: -3.7 }] } };
    r.hclass = L.handClassOf(r.hero, r.board); r.postLeak = L.bookOf(r); return r; };
  const NB = 'club-post-no-bluff-station';
  fresh(); for (let i = 0; i < 3; i++) CP.recordDecision(st('flop', 'bet:7'), ++now);
  const wf = CP.wordsOf(NB);
  fresh(); for (let i = 0; i < 3; i++) CP.recordDecision(st('turn', 'bet:7'), ++now);
  ok(wf === HW['station-flop'].open[NB].bet[0] && CP.wordsOf(NB) === HW['station-later'].open[NB].bet[0] && wf !== CP.wordsOf(NB), `station bluffs: flop "${wf}" / later "${CP.wordsOf(NB)}"`);
}
console.log(fails ? `words-test: FAIL (${fails} of ${n})` : `words-test: all ${n} checks passed (L7: one owner per sentence, 15 words, no jargon, a call is never called a bet; the habit naming rule)`);
process.exit(fails ? 1 : 0);
