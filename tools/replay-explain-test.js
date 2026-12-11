// Round 01 replay & explanations lane (B-021, B-022, B-060, B-061, B-069): the pure parts, in node.
// Usage: node tools/replay-explain-test.js
import fs from 'fs'; import zlib from 'zlib';
import { decodeStrategy } from '../js/coach.js';
import { Game } from '../js/engine.js';
import { makeBot, decide } from '../js/bots.js';
import { isUnreached } from '../js/mix-util.js';
import { sizeLessonHTML, handWords } from '../js/size-lesson.js';
import { RANKS, SUITS } from '../js/cards.js';
const card = (r, s) => RANKS.indexOf(r) * 4 + SUITS.indexOf(s);

globalThis.localStorage = { _: {}, getItem(k) { return this._[k] ?? null; }, setItem(k, v) { this._[k] = v; } };
const E = await import('../js/explain.js');

let fails = 0, passes = 0;
const ok = (c, m) => { if (c) passes++; else { fails++; console.log('FAIL:', m); } };
const strip = (h) => h.replace(/<[^>]+>/g, ' ');

// ---- B-021: flat placeholder rows
ok(isUnreached([0.333, 0.333, 0.333]), 'flat 3-way stored mix is unreached');
ok(isUnreached([{ freq: 1 / 3 }, { freq: 1 / 3 }, { freq: 1 / 3 }]), 'flat 3-way live mix is unreached');
ok(!isUnreached([0.5, 0.5]), 'flat 2-way without reach evidence is a real mix');
ok(isUnreached([0.5, 0.5], { reach: 0.01 }), 'flat 2-way with ~0 own reach is unreached');
ok(!isUnreached([0.5, 0.5], { reach: 0.6 }), 'flat 2-way with real reach stays a mix');
ok(!isUnreached([0.4, 0.3, 0.3]) && !isUnreached([1, 0, 0]), 'real mixes are not flagged');

// ---- B-022: preflop bullets keyed on the spot (live bot hands, 6-max)
{
  const strat = decodeStrategy(6, zlib.gunzipSync(fs.readFileSync('data/preflop-6.bin.gz')));
  const g = new Game({ sb: 5, bb: 10 });
  const taken = new Set();
  g.addPlayer({ name: 'hero', isHero: true, persona: 'regular', stack: 1000 });
  for (let i = 1; i < 6; i++) g.addPlayer({ ...makeBot(taken), stack: 1000 });
  const seen = { firstIn: 0, raise: 0, limpR: 0, limpC: 0, limpBullet3bet: 0 };
  for (let h = 0; h < 400; h++) {
    for (const p of g.players) p.stack = 1000;
    g.startHand();
    while (!g.handOver) {
      if (g.toAct === 0 && g.street === 'preflop') {
        const before = []; for (const x of g.history) { if (x.street !== 'preflop') break; before.push(x); }
        const raises = before.filter(x => x.type === 'raise'), limps = before.filter(x => x.type === 'call' && x.amount <= g.bb);
        const dR = E.preflopDetail(g, 0, strat, 'r'), dC = E.preflopDetail(g, 0, strat, 'c');
        if (dR && dC) {
          const priceR = dR.facts.some(f => /^Price:/.test(f)), priceC = dC.facts.some(f => /^Price:/.test(f));
          const limpB = dR.facts.some(f => /no limps/.test(f));
          if (!raises.length && !limps.length) { seen.firstIn++; ok(!priceR && !priceC, `first in: no price line (${dR.facts.join(' | ')})`); }
          else if (!raises.length) { seen.limpR++; ok(!priceR, 'raising over limpers: no price line'); if (g.legal().toCall > 0) { seen.limpC++; ok(priceC, 'calling behind limpers: price line'); } }
          else if (raises[raises.length - 1].seat !== 0) { seen.raise++; ok(priceR && priceC, 'facing a raise: price line'); }
          if (raises.length) { if (limpB) seen.limpBullet3bet++; ok(!limpB, `limper bullet never in a raised pot (${dR.facts.join(' | ')})`); }
        }
      }
      const d = decide(g, g.toAct); g.act(d.type, d.to);
    }
  }
  console.log('B-022 live spots', JSON.stringify(seen));
  ok(seen.firstIn > 20 && seen.raise > 20, 'enough first-in and facing-raise spots sampled');
}
// stored records: old facts filtered at render time
{
  const facts = ['UTG · Folded to you.', 'Price: you need 40% to call.', 'The solved tree has no limps, so this grid is the open range with the limper treated as dead money; raise a bit bigger (+1 BB per limper).', 'Blockers: x.'];
  const first = { street: 'preflop', sit: 'first in', facing: true, need: 0.4, chosen: 'f', facts };
  ok(!E.priceApplies(first) && E.factsFor(first).length === 2, 'first-in record: no price, no limper bullet');
  const vsOpen = { street: 'preflop', sit: 'vs open', facing: true, need: 0.3, chosen: 'c', facts };
  ok(E.priceApplies(vsOpen) && E.factsFor(vsOpen).some(f => /^Price/.test(f)) && !E.factsFor(vsOpen).some(f => /no limps/.test(f)), 'vs-open record: price kept, limper bullet dropped');
  const limpR = { street: 'preflop', sit: 'vs limpers', facing: true, need: 0.2, chosen: 'r', facts };
  ok(!E.priceApplies(limpR) && E.factsFor(limpR).some(f => /no limps/.test(f)), 'iso-raise over a limper: no price, limper bullet kept');
  ok(E.priceApplies({ street: 'turn', facing: true, need: 0.25 }) && !E.priceApplies({ street: 'turn', facing: false, need: null }), 'postflop price only facing a bet');
}
// size lesson: sizing bullets only when he bet
{
  const base = { pot: 10, toCallBB: 5, curBB: 5, stackBB: 90, players: 2, vs: ['CO'], hero: [card('A', 's'), card('T', 'd')], board: [card('9', 'h'), card('6', 'c'), card('9', 'd'), card('2', 's')], hclass: 'air', need: 0.25, eq: 0.31, gcls: 'g' };
  const opts = [{ k: 'fold', l: 'Fold', bb: 0 }, { k: 'call', l: 'Call', bb: 1.2 }, { k: 'raise:15', l: 'Raise to 15', bb: 0.4 }, { k: 'raise:30', l: 'Raise to 30', bb: -1 }];
  const call = strip(sizeLessonHTML({ ...base, br: { pick: 'call', chosen: 'call', opts, bestBB: 1.2, chosenBB: 1.2, lossBB: 0 } }));
  ok(!/smaller wins|bigger the bet|works as a bluff|Draws are out there|Size is the bet/.test(call), 'call decision: no sizing bullets');
  ok(/needs to win 25%/.test(call) && /about 31%/.test(call), 'call decision: the price-vs-wins bullet');
  const bet = strip(sizeLessonHTML({ ...base, toCallBB: 0, curBB: 0, size: 4, sizePct: 40, br: { pick: 'bet:7', chosen: 'bet:4', opts: [{ k: 'check', l: 'Check', bb: 0 }, { k: 'bet:4', l: 'Bet 4', bb: 1 }, { k: 'bet:7', l: 'Bet 7', bb: 2 }], bestBB: 2, chosenBB: 1, lossBB: 1 } }));
  ok(/Size is the bet/.test(bet) && /bigger the bet/.test(bet), 'bet decision keeps the sizing bullets');
  const river = strip(sizeLessonHTML({ ...base, hclass: 'strong', toCallBB: 0, curBB: 0, size: 4, sizePct: 40, board: [card('9', 'h'), card('8', 'h'), card('7', 'd'), card('2', 's'), card('3', 'h')], br: { pick: 'bet:4', chosen: 'bet:4', opts: [{ k: 'check', l: 'Check', bb: 0 }, { k: 'bet:4', l: 'Bet 4', bb: 1 }], bestBB: 1, chosenBB: 1, lossBB: 0 } }));
  ok(!/next card/.test(river), 'river: no "next card" bullet');
}

// ---- B-060: one action line per replay row
{
  const mk = () => { const g = new Game({ sb: 5, bb: 10 }); g.addPlayer({ name: 'hero', isHero: true, stack: 1000 }); for (let i = 1; i < 6; i++) g.addPlayer({ name: 'b' + i, stack: 1000 }); g.button = 0; g.startHand(); return g; };
  // hero = seat 0; button set so hero is not in the blinds
  let g = mk();
  while (g.toAct !== 0) g.act('fold');
  ok(E.streetLine(g, 0) === 'folded to you', `folded to: "${E.streetLine(g, 0)}"`);
  g = mk();
  let raised = false;
  while (g.toAct !== 0) { if (!raised) { g.act('raise', 30); raised = true; } else g.act('fold'); }
  const lab = g.positions();
  const opener = g.history.find(h => h.type === 'raise').seat;
  ok(E.streetLine(g, 0) === `${lab[opener]} raises to 3`, `facing an open: "${E.streetLine(g, 0)}"`);
  g.act('call');
  while (g.street === 'preflop') g.act(g.legal().toCall ? 'fold' : 'check');
  // flop: whoever is first bets 2 BB, hero faces it (or hero acts first)
  if (g.toAct !== 0) { g.act('raise', 20); }
  const ln = E.streetLine(g, 0);
  const potStart = g.totalPot - g.players.reduce((t, p) => t + p.bet, 0);
  ok(g.toAct !== 0 || /bets 2 into /.test(ln), `flop bet line: "${ln}" (pot at street start ${potStart / 10} BB)`);
  ok(E.replayLine({ street: 'flop', line: ln, chosen: 'f', facing: true }) === `${ln} · you fold`, 'replay line ends with his action');
  ok(E.replayLine({ street: 'river', chosen: 'f', facing: true, facingText: "Facing CO's bet to 14 BB · 14 BB to call into a 58 BB pot (their bet included)" }) === 'CO bets 14 (pot 58 with it) · you fold', 'old record: line from facingText');
  ok(E.replayLine({ street: 'turn', chosen: 'c', facing: false, firstAct: false }) === 'checked to you · you check', 'old record: checked to');
  ok(E.replayLine({ street: 'flop', chosen: 'r', facing: false, firstAct: true, size: 4, sizeWord: 'Bet', sizePct: 50 }) === 'you bet 4 (50%)', 'old record: first to act, bets');
}

// ---- B-069: his own holding, never the board's pair
{
  const H = (h, b) => handWords(h.split(' ').map(x => card(x[0], x[1])), b.split(' ').map(x => card(x[0], x[1])));
  ok(H('As Td', '9h 6c 9d') === 'ace high, board paired', `A-T on 9-6-9: "${H('As Td', '9h 6c 9d')}"`);
  ok(H('Qh Th', '8s 3d 2c Kh') === 'queen high, king-high board', `Q-T on 8-3-2-K: "${H('Qh Th', '8s 3d 2c Kh')}"`);
  ok(H('Ks Qd', '7h 7c 2d') === 'king high, board paired', 'K-Q on 7-7-2 (hand 192 kind): no "pair of sevens"');
  ok(/^top pair/.test(H('As Kd', 'Ah 6c 2d')) && /^overpair/.test(H('Ks Kd', '9h 6c 2d')), 'real pairs still named');
  ok(H('As Kd', '2h 3c 4d 5s 6h') === 'ace high, playing the board', 'board straight: playing the board');
  ok(/^three nines/.test(H('9s 2d', '9h 6c 9d')), 'trips with his card named as trips');
  ok(H('6s 2h', '6d Qd Kd 9c Kc') === 'a pair of sixes, plus the kings on the board (two pair)', 'HEAL W1-HAND B-196: two pair with the board pair names HIS pair first, then the shared one');
  ok(/^a pair of twos, plus the fours on the board \(two pair\)/.test(H('2h 2s', 'Qs 4s 4d 7d')) && !/pocket/.test(H('2h 2s', '4c 4d 7h')), 'B-196: pocket twos on a paired board is two pair (V1: the catAll <= 2 guard)');
  const air = strip(sizeLessonHTML({ pot: 10, toCallBB: 0, curBB: 0, hero: [card('A', 's'), card('T', 'd')], board: [card('9', 'h'), card('6', 'c'), card('9', 'd')], hclass: 'air', size: 5, sizePct: 50, gcls: 'g', br: { pick: 'bet:5', chosen: 'bet:5', opts: [{ k: 'check', l: 'Check', bb: 0 }, { k: 'bet:5', l: 'Bet 5', bb: 1 }], bestBB: 1, chosenBB: 1, lossBB: 0 } }));
  ok(!/pair of nines/i.test(air) && /ace high, board paired/.test(air) && /no pair of its own/.test(air), 'size lesson: spot and bullets agree on his holding');
}

// ---- B-061: the table's reason comes from the model's numbers on the line, and never argues against them
{
  const { treeFor, strategyAt, withPoolCols } = await import('../js/coach.js');
  const { buildPoolTree } = await import('../js/preflop-pool.js');
  const { POSITIONS } = await import('../js/preflop-tree.js');
  const { diffDir } = await import('../js/answers.js');
  const bal = decodeStrategy(8, zlib.gunzipSync(fs.readFileSync('data/preflop-8.bin.gz')));
  const pt = buildPoolTree(8).tree;
  const bytes = zlib.gunzipSync(fs.readFileSync('data/preflop-8-pool.bin.gz'));
  const offsets = new Int32Array(pt.nodes.length).fill(-1), kx = new Int32Array(pt.nodes.length); let off = 0;
  for (const nd of pt.nodes) { if (nd.term) continue; kx[nd.id] = nd.acts.length; offsets[nd.id] = off; off += 169 * nd.acts.length; }
  const pool = withPoolCols({ n: 8, offsets, data: bytes, kx }, (id) => pt.nodes[id] && pt.nodes[id].acts); // A-SHIP2: as the app loads it (pool-tree column order)
  const tree = treeFor(8), P = POSITIONS[8];
  const JARGON = /\b(GTO|EV|MDF|SPR|NashConv|regret|equilibrium|solver|node|combo|polarized|range advantage|frequencies|exploit|indifferent)\b/i;
  let n = 0, causal = 0;
  const lines = [[['UTG', 'f'], ['UTG1', 'r'], ['MP', 'f'], ['HJ', 'f'], ['CO', 'f']], [['UTG', 'r'], ['UTG1', 'f'], ['MP', 'f'], ['HJ', 'f'], ['CO', 'f'], ['BTN', 'f'], ['SB', 'f']], [['UTG', 'f'], ['UTG1', 'f'], ['MP', 'f'], ['HJ', 'r'], ['CO', 'f']], [['UTG', 'r'], ['UTG1', 'f'], ['MP', 'f']]];
  for (const line of lines) {
    let node = tree.nodes[0]; const path = [];
    for (const [pos, t] of line) { ok(P[node.p] === pos, `line order ${pos}`); const ai = node.acts.findIndex(a => a.t === t); path.push({ id: node.id, ai, p: node.p }); node = tree.nodes[node.acts[ai].next]; }
    for (let c = 0; c < 169; c += 3) {
      const mk = (pr) => node.acts.map((a, i) => ({ t: a.t, label: a.t, freq: pr[i] }));
      const b = mk(strategyAt(bal, node, c)), t = mk(strategyAt(pool, node, c));
      const r = E.exploitReason({ n: 8, path, nodeId: node.id, tbl: t, bal: b }, bal, pool);
      const d = diffDir(t, b); n++;
      ok(r.dir === (d ? d.dir : 'same'), `reason direction ${r.dir} = diffDir`);
      ok(!JARGON.test(r.text), `no jargon: ${r.text}`);
      const m = /opens (\d+)% of hands here \(Balanced: (\d+)%\)/.exec(r.text) || /3-bets (\d+)% of hands here \(Balanced: (\d+)%\)/.exec(r.text);
      const fm = /fold (\d+)% \(Balanced: (\d+)%\)/.exec(r.text);
      if (/wider and weaker/.test(r.text)) { causal++; ok(m && +m[1] > +m[2], `"wider" only when the table's width is bigger: ${r.text}`); }
      if (/stronger/.test(r.text)) { causal++; ok(m && +m[1] < +m[2], `"stronger" only when the table's width is smaller: ${r.text}`); }
      if (/fold less to a raise|worse hands keep paying/.test(r.text)) { causal++; ok(fm && +fm[1] < +fm[2], `"fold less" only when the table folds less: ${r.text}`); }
      if (/wins the pot right away|fold to a raise more often/.test(r.text)) { causal++; ok(fm && +fm[1] > +fm[2], `"fold more" only when the table folds more: ${r.text}`); }
      ok(!/calls too much and gives up too rarely/.test(r.text), 'no canned sentence');
    }
  }
  console.log(`B-061: ${n} spots, ${causal} with a stated cause`);
  ok(causal > 10, 'some reasons state a cause');
  const neutral = E.exploitReason({ n: 8, path: null, nodeId: null, tbl: [{ t: 'r', freq: 1 }, { t: 'f', freq: 0 }], bal: [{ t: 'r', freq: 0.2 }, { t: 'f', freq: 0.8 }] }, null, null);
  ok(neutral.dir === 'more-raise' && /80%|100% of the time/.test(neutral.text) && !/\bso\b/i.test(neutral.text), `no model loaded: numbers only, no invented cause: ${neutral.text}`);
}

console.log(`${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
