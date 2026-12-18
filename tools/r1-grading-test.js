// Tester swarm Round 01, grading lane: the one shared grade rule (B-003, B-004), the softened pick (B-006) and the option-value
// sanity gate (B-057). Pure, node only. Usage: node tools/r1-grading-test.js
import { gradeOptions, gradeBr, gradeWord, tierOf, tableStatusHTML } from '../js/br-view.js';
import { softenPick, softenGap } from '../js/postflop/poolbr.js';
import { isMistake } from '../js/club-post-leaks.js';
import { judge } from '../js/club-post-ladder.js';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } else console.log('ok  ', m); };

// ---- B-003: the CHOSEN option vs the pick only; chip, leak record and Ladder judge agree
const o = (key, bb, hw = 0.5) => ({ key, label: key, bb, lo: bb - hw, hi: bb + hw });
// spot is "close" (check overlaps the pick) but fold is far below: folding must be a mistake, checking not
const br = { options: [o('bet:6', 3, 1), o('check', 2.6, 1), o('fold', -2, 0.3)], pick: 'bet:6', close: true };
const recOf = (g) => ({ br: { pick: g.pick, chosen: g.chosen, lossBB: g.lossBB, pickLo: g.pickLo, chosenHi: g.chosenHi, close: true } });
const item = { opts: br.options, pick: br.pick };
const cases = [['check', 'call', 0], ['fold', 'fold', 0], ['bet:6', 'raise', 6]];
for (const [key, type, to] of cases) {
  const g = gradeBr(br, type, to), [word, cls] = gradeWord(g), j = judge(item, key);
  ok((cls === 'r') === isMistake(recOf(g)) && (cls === 'r') === j.mistake && (cls === 'g') === j.ok && j.tier === g.tier, `${key}: chip ${word}/${cls}, leak record ${isMistake(recOf(g))}, ladder ${j.ok ? 'ok' : 'miss'} ${j.tier} agree`);
}
ok(gradeBr(br, 'fold').tier === 'mistake', 'spot-level close no longer vetoes: fold 5 BB below the pick, clear of it, is a mistake');
ok(gradeBr(br, 'check').close === true && gradeBr(br, 'fold').close === false, 'close flag is per chosen option (check overlaps, fold does not)');
ok(gradeBr(br, 'raise', 6).tier === 'best' && gradeWord(gradeBr(br, 'raise', 6))[0] === 'Best', 'the pick is Best');
ok(tierOf(false, 1, false) === 'good' && tierOf(false, 1.1, false) === 'mistake', 'HEAL B-109: no pot -> Fine up to 1 BB, Mistake above, whatever the bands');

// ---- B-004: third tier. Overlap with a point loss >= 1 BB is 'close' (amber, costs ~N BB, never green, not a mistake); >= 3 BB is a mistake whatever the bands
ok(tierOf(false, 0.9, false) === 'good' && tierOf(false, 1.1, false) === 'mistake' && tierOf(false, 1.4, false, 14) === 'good' && tierOf(false, 1.6, false, 40) === 'mistake', 'HEAL B-252: Fine bar clamp(10% pot, 1, 1.5) BB');
ok(tierOf(false, 0.9, true) === 'good' && tierOf(false, 1.1, true) === 'close' && tierOf(false, 1.6, true, 40) === 'close' && tierOf(false, 2.9, true) === 'close' && tierOf(false, 3, true) === 'mistake', 'D24: over the bar with overlapping ranges is Too close to call, up to 3 BB (B-004 a)');
// the Ladder AJ case (T11-D-11): call hi 20.4 reaches raise lo 9.6, but raise is worth 23 BB more -> mistake
const aj = { opts: [{ key: 'raise:30', bb: 35, lo: 9.6, hi: 60 }, { key: 'call', bb: 12, lo: 3.6, hi: 20.4 }, { key: 'fold', bb: 0, lo: 0, hi: 0 }], pick: 'raise:30' };
ok(!judge(aj, 'call').ok && judge(aj, 'call').tier === 'mistake', 'Ladder AJ: call 23 BB under the raise is a mistake although the bands overlap');
const br4 = { options: [o('bet:6', 3, 1.5), o('check', 1.5, 1.5), o('fold', 2.5, 1)], pick: 'bet:6' };
const g4 = gradeBr(br4, 'check'), w4 = gradeWord(g4);
ok(g4.tier === 'close' && w4[1] === 'y' && /^Too close to call · costs 0 to \d/.test(w4[0]) && !isMistake(recOf(g4)) && !judge({ opts: br4.options, pick: 'bet:6' }, 'check').mistake && !judge({ opts: br4.options, pick: 'bet:6' }, 'check').ok, `D24: overlap, 1.5 BB (no pot): chip "${w4[0]}" amber with a cost range, not a leak, not a Ladder miss`);
ok(gradeWord(gradeBr(br4, 'fold'))[0] === 'Fine', 'under 1 BB: Fine');
const brS = { options: [o('bet:6', 3, 0.2), o('bet:2', 1.2, 0.2), o('check', 0, 0.2)], pick: 'bet:6' };
ok(gradeWord(gradeBr(brS, 'raise', 2))[0] === 'Mistake: size −1.8 BB' && gradeWord(gradeBr(brS, 'raise', 2, { pot: 20 }))[0] === 'Mistake: size −1.8 BB', 'size alone costs over the bar: Mistake: size -N BB');
ok(gradeWord(gradeBr({ options: [o('bet:6', 3, 1.5), o('bet:4', 2.2, 1.5), o('check', 0, 0.2)], pick: 'bet:6' }, 'raise', 4))[0] === 'Fine', 'size alone under the bar: Fine (B-004 R3)');

// ---- B-006: soften only when the point gap is under max(1 BB, 5% of pot); the max-value option is never graded wrong
{
  const out = [{ key: 'bet:6', label: 'Bet 6 BB', bb: 2, lo: 1, hi: 3 }, { key: 'check', label: 'Check', bb: 1.6, lo: 0.8, hi: 2.4 }];
  const alt = { reg: [{ bb: -2.0 }, { bb: 0.5 }], shifted: [{ bb: -0.5 }, { bb: 0.4 }] };
  ok(softenPick(out, alt, 0, 8).softened, 'gap 0.4 BB in an 8 BB pot: softened');
  const wide = [{ key: 'bet:6', label: 'Bet 6 BB', bb: 8, lo: 0, hi: 16 }, { key: 'check', label: 'Check', bb: 1.6, lo: 0.8, hi: 2.4 }];
  ok(!softenPick(wide, alt, 0, 8).softened, 'gap 6.4 BB (bands overlap): never softened (B-006 a)');
  ok(softenGap(8) === 1 && softenGap(60) === 3, 'gap cap = max(1 BB, 5% of pot)');
  const sbr = { options: [o('bet:6', 2, 1), o('check', 1.6, 0.8)], pick: 'check', robust: { softened: true } };
  const g = gradeBr(sbr, 'raise', 6);
  ok((g.tier === 'best' || g.tier === 'good') && gradeWord(g)[1] === 'g' && !isMistake(recOf(g)), 'softened pick: choosing the max-value option is Best/Fine, never a mistake (B-006 b)');
  ok(/data-safer/.test(tableStatusHTML({ brState: 'ready', br: { ...sbr, close: true } })), 'status line labels a softened pick "safer pick"');
}

// ---- B-005: a decision made before the answer is graded later, written back once, counted once
{
  class Mem { constructor() { this.m = new Map(); } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } key(i) { return [...this.m.keys()][i] ?? null; } get length() { return this.m.size; } }
  globalThis.localStorage = new Mem(); globalThis.addEventListener = () => {};
  const H = await import('../js/history.js'), CP = await import('../js/club-post.js');
  CP.setPoolCheck({ hash: 'h', inBand: true }, 'h');
  const game = { players: [{ isHero: true, cards: [0, 1], stack: 100, totalIn: 0 }], positions: () => ['BB'], bb: 2, board: [], result: null };
  H.beginHand(game, 'clubwpt');
  const PASS = { reg: 0, casual: 0.5, fish: 0.3, bigfish: 0.1, maniac: 0.1 };
  const rec = { street: 'river', pos: 'BB', hand: 'A7o', chosen: 'c', grade: 'Not graded', gcls: 'n', mix: [], quality: 'estimate', answerKind: 'estimate', estimate: true, early: true, facing: true, board: [12, 25, 2, 33, 40], pot: 20, need: 0.4, mode: 'clubwpt' };
  H.logDecision(rec);
  ok(CP.data().ids && !Object.values(CP.data().ids).some(L => L.n), 'estimate at log time: no chance counted');
  CP.noteEarly();
  // the answer lands: app.js lateGrade fills the record like this, then calls H.lateGraded
  const brl = { options: [{ key: 'fold', bb: 0, lo: -0.2, hi: 0.2 }, { key: 'call', bb: -3, lo: -3.4, hi: -2.6 }], pick: 'fold', posterior: { 1: PASS } };
  const g = gradeBr(brl, 'call');
  Object.assign(rec, { grade: gradeWord(g)[0], gcls: gradeWord(g)[1], answerKind: 'table', quality: 'table', lateGraded: true, br: { pick: g.pick, chosen: g.chosen, chosenBB: g.chosenBB, bestBB: g.bestBB, lossBB: g.lossBB, close: g.close, tier: g.tier } });
  delete rec.estimate;
  CP.enrich(rec, brl, { hero: [12 + 13 * 1, 5], players: 2, bettor: 1, live: [1] });
  rec.postLeak = rec.postLeak || 'club-post-fold-river';
  H.lateGraded(rec, true); H.lateGraded(rec, true); CP.noteLate();
  const n0 = Object.values(CP.data().ids).reduce((a, L) => a + L.n, 0);
  ok(n0 === 0, `HEAL B-162: a late grade inside the live hand waits for the hand to be saved (n=${n0})`);
  H.endHand({ ...game, players: [{ isHero: true, cards: [0, 1], stack: 100, totalIn: 0, folded: false }], board: rec.board, totalPot: 20, positions: () => ['BB'] });
  const n = Object.values(CP.data().ids).reduce((a, L) => a + L.n, 0);
  ok(n === 1, `late grade counted exactly once (n=${n}) even when written back twice`);
  const stored = JSON.parse(localStorage.getItem('pc-club-v1')).hands[0].decisions[0];
  ok(/^Mistake/.test(stored.grade) && stored.answerKind === 'table' && stored.lateGraded && stored.early, 'the stored decision carries the late grade (history write-back)');
  ok(CP.earlyCount().n === 1 && CP.earlyCount().late === 1 && CP.earlyCount().ungraded === 0, 'early count stored: ' + JSON.stringify(CP.earlyCount()));
  const ast = { ...rec, assisted: true, lateCounted: false };
  H.lateGraded(ast, true);
  ok(Object.values(CP.data().ids).reduce((a, L) => a + L.n, 0) === 1, 'assisted late grade never counts');
}

// ---- B-014: the reason names the archetype behind its rule, says bets/raises from the action, and prices the pick against the option it names
{
  const { brAnswer, BANNED_RE } = await import('../js/postflop/poolbr.js');
  const { seededDecision, spotFromGame } = await import('./run8-br-lib.js');
  let n = 0, bad14 = [];
  for (let seed = 50000; n < 24 && seed < 51000; seed++) {
    const d = seededDecision(seed, { seats: [2, 3, 6, 8][seed % 4], street: ['flop', 'turn', 'river'][seed % 3] }); if (!d) continue;
    const sp = spotFromGame(d.game, d.hero), r = brAnswer(sp, { seed: 5, samples: 48, timeBudgetMs: 150 }); n++;
    const t = r.reason.text, hist = sp.history.filter(a => a.street === sp.street && a.type === 'raise' && a.seat !== sp.heroSeat);
    if (BANNED_RE.test(t) || /maniac rarely bluffs|calling station gives up|big fish gives up/i.test(t)) bad14.push(t);
    if (/raises the river/.test(t) && hist.length && !sp.history.filter(a => a.street === sp.street).slice(0, sp.history.filter(a => a.street === sp.street).lastIndexOf(hist[hist.length - 1])).some(a => a.type === 'raise')) bad14.push('plain bet called a raise: ' + t);
    if (r.reason.gaps && Object.keys(r.reason.gaps).length !== r.options.length) bad14.push('gaps missing');
    const m = /about ([\d.]+) BB more than (\w[^.]*)\./.exec(t);
    if (m && r.reason.vs) { const vo = r.options.find(o => o.key === r.reason.vs); const pk = r.options.find(o => o.key === r.pick);
      if (Math.abs((pk.bb - vo.bb) - +m[1]) > 0.06) bad14.push('gap does not match the named option: ' + t); }
  }
  ok(n >= 20 && !bad14.length, `B-014 reasons on ${n} seeded spots: names, verbs and gaps agree${bad14.length ? ' -> ' + bad14.join(' | ') : ''}`);
}

// ---- B-057: a withheld (insane) table answer is labelled, not shown, not graded
{
  const { tablePanelHTML } = await import('../js/br-view.js');
  const sp = { brState: 'estimate', brInsane: 'Bet 6 BB 51.0 BB is above 50.0 BB', bal: [{ t: 'c', label: 'Check', freq: 1 }], way: 2 };
  ok(/data-insane/.test(tableStatusHTML(sp)) && /failed a check/.test(tableStatusHTML(sp)) && !/picked/.test(tableStatusHTML(sp)), 'status line: numbers failed a check, no green pick');
  ok(/data-insane/.test(tablePanelHTML(sp)) && /does not count/.test(tablePanelHTML(sp)) && !/data-withheld/.test(tablePanelHTML(sp)), 'Why panel explains the withheld answer');
}

if (bad) { console.log(`\n${bad} FAILED`); process.exit(1); }
console.log('\nPASS');
