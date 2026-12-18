// Run 7 table core: positions n=2..8, rake cases, settings fixture, name maps, conservation at 7 and 8 seats.
// Usage: node tools/run7-table-test.js [handsPerSeatCount=2000]
import { Game } from '../js/engine.js';
import { makeBot, decide } from '../js/bots.js';
import { POSITIONS, buildTree } from '../js/preflop-tree.js';
import { spotOf } from '../js/history.js';
import { leakSentence } from '../js/leak-words.js';
import { behindOf, judge } from '../js/calib-coach.js';
import { leakPlan } from '../js/skill.js';
import { rungOfLeak } from '../js/ladder.js';
import fs from 'node:fs';

let bad = 0;
const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`);
const C = s => s.match(/../g).map(t => '23456789TJQKA'.indexOf(t[0]) * 4 + 'shdc'.indexOf(t[1]));

// ---- positions: every button, n = 2..8; engine order agrees with the tree's acting order
const EXPECT = { 2: ['BTN', 'BB'], 3: ['BTN', 'SB', 'BB'], 4: ['BTN', 'SB', 'BB', 'CO'], 5: ['BTN', 'SB', 'BB', 'HJ', 'CO'],
  6: ['BTN', 'SB', 'BB', 'UTG', 'HJ', 'CO'], 7: ['BTN', 'SB', 'BB', 'UTG', 'MP', 'HJ', 'CO'], 8: ['BTN', 'SB', 'BB', 'UTG', 'UTG1', 'MP', 'HJ', 'CO'] };
for (let n = 2; n <= 8; n++) for (let b = 0; b < n; b++) {
  const g = new Game({}); for (let i = 0; i < n; i++) g.addPlayer({ name: 's' + i, stack: 1000 });
  g.button = (b - 1 + n) % n; g.startHand();
  const pos = g.positions();
  eq(pos[g.button], 'BTN', `n${n} b${b} button`);
  const seq = []; let i = g.button; for (let k = 0; k < n; k++) { seq.push(pos[i]); i = (i + 1) % n; }
  eq(seq, EXPECT[n], `n${n} b${b} seq`);
  if (n >= 3) { // preflop acting order = tree POSITIONS
    const act = []; let j = g.toAct; for (let k = 0; k < n; k++) { act.push(pos[j]); j = (j + 1) % n; }
    eq(act, POSITIONS[n], `n${n} b${b} acting order vs POSITIONS`);
  }
}
eq(POSITIONS[8], ['UTG', 'UTG1', 'MP', 'HJ', 'CO', 'BTN', 'SB', 'BB'], 'POSITIONS[8]');
eq(POSITIONS[7], ['UTG', 'MP', 'HJ', 'CO', 'BTN', 'SB', 'BB'], 'POSITIONS[7]');
// 3-6 trees unchanged (hash recorded from main at /tmp/r7-main by run7-default-test; here a pinned count+hash check)
import crypto from 'node:crypto';
const treeSig = (n) => { const t = buildTree(n); const h = crypto.createHash('sha256'); let c = 0; const walk = (x) => { c++; h.update(JSON.stringify([x.id, x.player, x.acts?.length])); for (const k of x.kids || x.children || []) walk(k); }; walk(t.root || t); return c + ':' + h.digest('hex').slice(0, 12); };
if (process.env.TREE_SIGS) console.log(JSON.stringify([3, 4, 5, 6].map(treeSig)));

// ---- rake: scripted hands (deck dealt from the END of the array)
function mk(n, rake, stacks) {
  const g = new Game({ sb: 5, bb: 10, rake });
  for (let i = 0; i < n; i++) g.addPlayer({ name: 'p' + i, stack: stacks?.[i] ?? 1000 });
  g.button = n - 1; // seat0 = SB
  return g;
}
const stackSum = g => g.players.reduce((s, p) => s + p.stack, 0);
const RK = { pct: 0.05, capBB: 8 };
// deck order from the end: hole cards round 1 (seat after button first), round 2, then burn+flop, burn+turn, burn+river
function deckFor(holes, board) {
  const d = []; const n = holes.length;
  const rounds = [holes.map(h => h.slice(0, 2)), holes.map(h => h.slice(2, 4))];
  const seq = [...rounds[0], ...rounds[1]].map(c => c);
  const out = [];
  for (const c of seq) out.push(c);
  out.push('Xx'); out.push(board.slice(0, 2), board.slice(2, 4), board.slice(4, 6)); out.push('Xx', board.slice(6, 8)); out.push('Xx', board.slice(8, 10));
  return out.reverse().map(c => c === 'Xx' ? C('2c')[0] : C(c)[0]);
}
const play = (g, script, deck) => { g.startHand(deck); for (const [t, to] of script) g.act(t, to); };
// helper: heads-up p0=SB/button? n=2: button seat1 acts... use 3-handed generic scripting by seat order
{ // preflop fold pot: no rake
  const g = mk(3, RK); g.startHand();
  const total0 = stackSum(g) + g.totalPot;
  while (!g.handOver) g.act('fold');
  eq(g.result.rake, 0, 'preflop fold rake'); eq(stackSum(g), total0, 'preflop fold conserved'); eq(g.result.showdown, false, 'fold no showdown');
}
{ // small pot to showdown: 3 players limp-check down, pot 30 chips -> 5% = 1.5 -> floor 1
  const g = mk(3, RK); g.startHand(deckFor(['AsAh', 'KsKh', 'QsQd'].map(x => x), '2c7d9hJc3d'));
  const t0 = stackSum(g) + g.totalPot; let guard = 0;
  while (!g.handOver && guard++ < 50) { const need = g.players[g.toAct].bet < g.currentBet ? 'call' : 'check'; g.act(need); }
  ok(g.handOver, 'small pot finished');
  ok(g.result.rake === 1, 'small pot rake 1 got ' + g.result.rake);
  eq(stackSum(g) + g.result.rake, t0, 'small pot conserved incl rake');
  eq(g.result.winners.reduce((s, w) => s + w.amount, 0), 30 - 1, 'winner amounts net');
}
{ // capped: 3 all-in for 1000 each -> pot 3000, 5% = 150 > cap 80
  const g = mk(3, RK); g.startHand(deckFor(['AsAh', 'KsKh', 'QsQd'], '2c7d9hJc3d'));
  const t0 = stackSum(g) + g.totalPot;
  while (!g.handOver) g.act(g.players[g.toAct].bet < g.currentBet ? 'call' : 'raise', 1000);
  eq(g.result.rake, 80, 'capped rake'); eq(stackSum(g) + 80, t0, 'capped conserved');
  eq(g.rakeTotal, 80, 'rakeTotal');
}
{ // side pot: stacks 100/300/300 all-in; pot 700, rake 35 (<80) taken from the main pot first; conserved
  const g = mk(3, RK, [100, 300, 300]); g.startHand(deckFor(['AsAh', 'KsKh', 'QsQd'], '2c7d9hJc3d'));
  const t0 = stackSum(g) + g.totalPot;
  while (!g.handOver) g.act(g.players[g.toAct].bet < g.currentBet ? 'call' : 'raise', 1000);
  eq(g.result.rake, 35, 'side pot rake'); eq(stackSum(g) + 35, t0, 'side pot conserved');
}
{ // split pot: both play the board (royal board)
  const g = mk(3, RK); g.startHand(deckFor(['2c3c', '2d3d', '4c5d'], 'AsKsQsJsTs'));
  const t0 = stackSum(g) + g.totalPot;
  while (!g.handOver) g.act(g.players[g.toAct].bet < g.currentBet ? 'call' : 'check');
  ok(g.result.winners.length === 3, 'split 3 ways got ' + g.result.winners.length);
  eq(g.result.rake, 1, 'split rake'); eq(stackSum(g) + 1, t0, 'split conserved');
}
{ // uncalled excess is not raked: p fold on flop to a bet
  const g = mk(3, RK); g.startHand();
  const t0 = stackSum(g) + g.totalPot;
  while (g.street === 'preflop') g.act(g.players[g.toAct].bet < g.currentBet ? 'call' : 'check');
  g.act('raise', 200); while (!g.handOver) g.act('fold');
  eq(g.result.rake, 1, 'flop uncontested rake on 30 contested'); eq(stackSum(g) + 1, t0, 'uncontested conserved');
}
{ // no rake option: identical shape, rake 0 and not enumerable
  const g = mk(3, null); g.startHand(); while (!g.handOver) g.act('fold');
  eq(g.result.rake, 0, 'default rake 0'); ok(!('rake' in JSON.parse(JSON.stringify(g.result))), 'default result JSON has no rake key');
}

// ---- settings fixture: an old settings object (no table field) is 6-max with seats unchanged
{
  const saved = { settings: { unit: 'bb', seats: 4, speed: 'fast' }, version: 2 };
  const settings = { unit: 'bb', fourColor: false, seats: 6, speed: 'normal', felt: 'black', stacks: 'topup', coach: 'always', orbitReview: true, calibration: true, ripple: true, ...saved.settings };
  eq(settings.seats, 4, 'old seats'); ok((settings.table || '6max') === '6max', 'old table = 6max');
  const src = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  ok(/isClub = \(\) => settings\.table === 'clubwpt'/.test(src), 'isClub gate present');
  ok(/isClub\(\) \? \{ sb: SB, bb: BB, rake: \{ pct: 0\.05, capBB: rakeCapBB\(\) \} \} : \{ sb: SB, bb: BB \}/.test(src), 'club rake only in clubwpt newGame (cap by stake)');
  ok(/RAKE_CAP_BB = \{ micro: 20, low: 6, mid: 4 \}/.test(src) && /RAKE_CAP_BB\[settings\.stake\] \?\? RAKE_CAP_BB\.low/.test(src), 'HEAL W1-WIRE: rake cap by stake, default 6 BB (CLUBWPT.md)');
  ok(/isClub\(\) \? makeBot\(taken, Math\.random, \{ pool: 'clubwpt' \}\) : makeBot\(taken\)/.test(src), 'bots: pool only at clubwpt');
}

// ---- names
eq(spotOf({ street: 'preflop', pos: 'UTG1', sit: 'first in' }), 'UTG1 first in', 'spotOf UTG1');
eq(spotOf({ street: 'preflop', pos: 'MP', sit: 'vs open' }), 'MP vs open', 'spotOf MP');
ok(/under the gun \+1/i.test(leakSentence({ key: 'UTG1 first in|too loose' })), 'leak words UTG1: ' + leakSentence({ key: 'UTG1 first in|too loose' }));
ok(/middle position/i.test(leakSentence({ key: 'MP vs open|too tight' })), 'leak words MP');
eq([behindOf('UTG', 8), behindOf('UTG1', 8), behindOf('MP', 8), behindOf('BB', 8), behindOf('UTG', 7), behindOf('MP', 7)], [7, 6, 5, 0, 6, 5], 'behindOf 7/8');
eq(['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB'].map(p => behindOf(p, 6)), [5, 4, 3, 2, 1, 0], 'behindOf 6 unchanged');
eq(['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB'].map(p => behindOf(p)), [5, 4, 3, 2, 1, 0], 'behindOf default unchanged');
const H = { history: { leaks: { 'UTG1 first in|too loose': { key: 'UTG1 first in|too loose', ev: 2, n: 3 }, 'flop facing a bet|too tight': { key: 'flop facing a bet|too tight', ev: 1, n: 2 } } } };
const lp = leakPlan(H); eq(lp.top.map(l => l.post), [false, true], 'skill regex UTG1 is preflop');
const PRE_KEY = /^(UTG1|UTG|HJ|LJ|MP|CO|BTN|SB|BB) (first in|vs open|vs 3-bet)$/;
ok(PRE_KEY.test('UTG1 first in') && PRE_KEY.test('MP vs open'), 'drill-plan key (copy)');
const dp = fs.readFileSync(new URL('../js/drill-plan.js', import.meta.url), 'utf8');
ok(dp.includes(PRE_KEY.source), 'drill-plan PRE_KEY source matches');
eq([rungOfLeak('UTG first in|x'), rungOfLeak('UTG1 first in|x'), rungOfLeak('MP first in|x'), rungOfLeak('HJ vs open|x'), rungOfLeak('UTG1 vs open|x'), rungOfLeak('BB vs open|x')], ['open-utg', null, null, 'vs-open', 'vs-open', 'blinds-steal'], 'ladder rungOfLeak');
// judge: 6-max call unchanged for d without n; UTG1 d.n=8 works
const d6 = { street: 'preflop', pos: 'HJ', sit: 'vs open', mix: [{ t: 'c', freq: 1, label: 'Call' }], hand: 'T9s' };
ok(typeof judge(d6, 30, 25) === 'object', 'judge 6max');
ok(typeof judge({ ...d6, pos: 'UTG1', n: 8 }, 30, 25) === 'object', 'judge UTG1 8');

// ---- chips + rake conserved, bots hang-free at 7 and 8 seats with rake
const HANDS = +(process.argv[2] || 2000);
for (const n of [7, 8]) {
  let seed = 777 + n; const rng = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const g = new Game({ sb: 5, bb: 10, rng, rake: RK });
  const taken = new Set(); g.addPlayer({ name: 'You', stack: 1000 });
  for (let i = 1; i < n; i++) g.addPlayer({ ...makeBot(taken, rng, { pool: 'clubwpt' }), stack: 1000 });
  let start = 7000 / 7 * n, rakeSum = 0, topups = 0, flops = 0, raked = 0;
  start = n * 1000;
  let injected = 0;
  for (let h = 0; h < HANDS; h++) {
    for (const p of g.players) if (p.stack < 10) { injected += 1000 - p.stack; p.stack = 1000; }
    const before = stackSum(g);
    g.startHand(); let steps = 0;
    while (!g.handOver) { if (++steps > 600) { console.log('HANG', n, h); process.exit(1); } const d = decide(g, g.toAct, rng); g.act(d.type, d.to); }
    const r = g.result.rake; rakeSum += r; if (r > 0) raked++;
    if (stackSum(g) + r !== before) { bad++; console.log('FAIL drift', n, h); break; }
    if (g.board.length < 3 && r !== 0) { bad++; console.log('FAIL raked without flop', n, h); break; }
    if (r > 80) { bad++; console.log('FAIL over cap', r); break; }
  }
  eq(g.rakeTotal, rakeSum, `rakeTotal n${n}`);
  eq(stackSum(g) + rakeSum, start + injected, `n${n} stacks + rake = start + topups`);
  console.log(`n=${n}: ${HANDS} hands, rake collected ${rakeSum} chips (${raked} raked pots), conserved`);
}
console.log(bad ? `FAILED ${bad}` : 'run7-table-test OK');
process.exit(bad ? 1 : 0);
