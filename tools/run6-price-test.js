// VAL-PT-004: is the postflop leak BB price right? Reproduces 30 seeded river decisions with the (read-only) solver,
// prices each the way the OLD app did (values read at the 15%-of-pot "solved" bar, best single action) and the NEW
// way (history.priceOf: only a measured solve <= 1% of pot, lowered by the measured error, capped at pot + risk),
// against a converged reference (exploit <= 0.05%). Then: bound check, migration on a playtest-like fixture (old
// format), idempotency, label. usage: node tools/run6-price-test.js [--spots 30] [--table]
import { chen } from '../js/cards.js';
import { createSolver, comboCards, comboIndex, NUM_COMBOS } from '../js/postflop/solver.js';
const store = {};
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
globalThis.addEventListener = () => {};
const H = await import('../js/history.js');
const W = await import('../js/leak-words.js');

const argv = process.argv, si = argv.indexOf('--spots'), SPOTS = si > 0 ? +argv[si + 1] : 30, TABLE = argv.includes('--table');
const mul = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rng = mul(4242);
let fail = 0; const chk = (ok, msg) => { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) fail++; };
function topRange(frac, dead) {
  const sc = []; for (let i = 0; i < NUM_COMBOS; i++) { const [a, b] = comboCards(i); sc.push([chen([a, b]) + ((a >> 2) + (b >> 2)) / 100 + rng() * 0.3, i]); }
  sc.sort((x, y) => y[0] - x[0]); const cut = sc[Math.round(frac * NUM_COMBOS)][0];
  const w = new Float32Array(NUM_COMBOS); for (const [s, i] of sc) if (s >= cut) { const [a, b] = comboCards(i); if (!dead.has(a) && !dead.has(b)) w[i] = 1; } return w;
}
const T = (type) => type === 'fold' ? 'f' : type === 'check' || type === 'call' ? 'c' : 'r';
const rows = []; // one row per (spot, chosen action with solver freq < 15%)
for (let k = 0; k < SPOTS; k++) {
  const deck = [...Array(52).keys()]; for (let i = 51; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  const board = deck.slice(0, 5), dead = new Set(board);
  const pot = +(5 + rng() * 35).toFixed(1), stack = +(40 + rng() * 110).toFixed(0);
  const ranges = [topRange(0.2 + rng() * 0.3, dead), topRange(0.2 + rng() * 0.3, dead)];
  const side = k % 2, hi = comboIndex(deck[5], deck[6]);
  const forced = !(ranges[side][hi] > 0); if (forced) ranges[side][hi] = 0.02; // exactly what postflop-coach.js does
  const s = createSolver({ board, pot, stack, ranges });
  const root = s.actionsAt([]);
  const path = side === 1 ? [root.findIndex(x => x.type === 'bet')] : [];
  const bet = side === 1 ? root[path[0]].amount : 0;
  const acts = s.actionsAt(path);
  const snap = {}; let ex = 99, it = 0;
  const grab = (tag) => { snap[tag] = { v: s.actionValues(path, hi), p: Array.from(s.strategyAt(path, hi)), ex, it }; };
  for (const [tag, bar] of [['old', 15], ['edge', 1.0], ['new', 0.3], ['ref', 0.05]]) { while (ex > bar && it < 9000) { s.step(5); it += 5; ex = s.exploitability(); } grab(tag); }
  const mixOf = (sn) => acts.map((a, i) => ({ t: T(a.type), label: a.type === 'fold' ? 'Fold' : a.type === 'check' ? 'Check' : a.type === 'call' ? 'Call' : `Bet ${a.amount}`, freq: sn.p[i] }));
  const potDec = pot + bet;
  for (const t of ['f', 'c', 'r']) {
    const ref = snap.ref, byT = { f: 0, c: 0, r: 0 }; acts.forEach((a, i) => { byT[T(a.type)] += ref.p[i]; });
    if (!acts.some(a => T(a.type) === t) || byT[t] >= 0.15) continue; // only actions the solver avoids are leaks
    const rec = (sn, exploit) => ({ street: 'river', chosen: t, mix: mixOf(ref), values: sn.v, pot: potDec, facing: side === 1, need: side === 1 ? bet / (potDec + bet) : null, risk: side === 1 ? bet : Math.max(...acts.map(a => a.amount || 0)), exploit });
    const oldEv = H.leakOf({ ...rec(snap.old), exploit: undefined, quality: 'solved' }, true);
    rows.push({ k, side, forced, pot: potDec, stack, chosen: t, exOld: snap.old.ex, exNew: snap.new.ex,
      oldEv: Math.max(0, Math.max(...snap.old.v) - Math.max(...acts.map((a, i) => T(a.type) === t ? snap.old.v[i] : -Infinity))), // old app formula: best single action minus chosen
      newEv: H.priceOf(rec(snap.new, snap.new.ex)), edgeEv: H.priceOf(rec(snap.edge, snap.edge.ex)), exEdge: snap.edge.ex, refEv: H.priceOf({ ...rec(snap.ref, 0), exploit: 0 }), recNew: rec(snap.new, snap.new.ex), recOld: rec(snap.old, snap.old.ex) });
  }
}
const q = (a, p) => { a = a.slice().sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(p * a.length))]; };
const spots = new Set(rows.map(r => r.k)).size;
if (TABLE) for (const r of rows) console.log(`spot ${r.k} ${r.side ? 'IP facing bet' : 'OOP first'} pot ${r.pot.toFixed(1)} stack ${r.stack} chosen ${r.chosen}${r.forced ? ' (hero forced 0.02)' : ''}: old ev ${r.oldEv.toFixed(2)} (solve ${r.exOld.toFixed(1)}%)  new ev ${r.newEv == null ? 'unpriced' : r.newEv.toFixed(2)} (solve ${r.exNew.toFixed(2)}%)  converged ${r.refEv.toFixed(2)}`);
const overEdge = rows.filter(r => r.edgeEv != null).map(r => (r.edgeEv - r.refEv) / r.pot), over = rows.map(r => (r.oldEv - r.refEv) / r.pot), overNew = rows.filter(r => r.newEv != null).map(r => (r.newEv - r.refEv) / r.pot);
console.log(`${rows.length} reproduced river decisions from ${spots} spots (hero OOP first to act and IP facing a bet; ${rows.filter(r => r.forced).length} with the hero combo forced in at 0.02)`);
console.log(`OLD price minus converged price, as a fraction of pot: median ${q(over, .5).toFixed(2)}, p90 ${q(over, .9).toFixed(2)}, max ${q(over, 1).toFixed(2)}; overstated by more than 0.1 pot in ${over.filter(x => x > 0.1).length} of ${rows.length}`);
console.log(`NEW price at the worst allowed solve (just under 1%): max above converged ${q(overEdge, 1).toFixed(3)} pot`);
console.log(`NEW price minus converged price (fraction of pot): median ${q(overNew, .5).toFixed(2)}, p90 ${q(overNew, .9).toFixed(2)}, max ${q(overNew, 1).toFixed(2)}; priced ${overNew.length} of ${rows.length}`);
chk(rows.length >= 20 && spots >= 20, `>= 20 reproduced river decisions (${rows.length} decisions, ${spots} spots)`);
chk(over.filter(x => x > 0.1).length >= 5, `old formula really overstates (confirmed on ${over.filter(x => x > 0.1).length} decisions)`);
chk(overEdge.every(x => x <= 0.02), `new price at the 1% edge never above the converged price by more than 0.02 pot (max ${q(overEdge, 1).toFixed(3)})`);
chk(overNew.every(x => x <= 0.02), `new price never above the converged price by more than 0.02 pot (max ${q(overNew, 1).toFixed(3)})`);
chk(rows.every(r => r.newEv == null || r.newEv <= H.priceBound(r.recNew) + 1e-9), 'every new price <= pot + amount at risk');
console.log(`(info) old prices above the pot + risk bound in the reproduced spots: ${rows.filter(r => r.oldEv > H.priceBound(r.recOld)).length} of ${rows.length}; the stored playtest-like fixture below does exceed it`);
chk(rows.every(r => { const l = H.leakOf({ ...r.recOld, exploit: 0.2, quality: 'solved' }); return !l || l.ev <= H.priceBound(r.recOld) + 1e-9; }), 'leakOf ev never above pot + risk even when fed unconverged values labelled converged');
chk(H.leakOf({ ...rows[0].recOld, quality: 'solved', exploit: undefined })?.ev === 0 || H.leakOf({ ...rows[0].recOld, quality: 'solved', exploit: undefined }) === null, 'a decision with no measured convergence is not priced in BB');

// ---- playtest-like fixture in the OLD stored format: a river leak "6 hands" with ~63 BB lost on 6 to 8 BB pots ----
const mk = (i) => ({ street: 'river', pos: 'BB', hand: 'KQo', chosen: 'c', grade: 'Mistake', gcls: 'r', mix: [{ t: 'f', label: 'Fold', freq: 0.9 }, { t: 'c', label: 'Call', freq: 0.04 }, { t: 'r', label: 'Raise 24', freq: 0.06 }], quality: 'solved', facing: true, pot: 6 + i % 3, need: 0.25, values: [0, -7 - 1.5 * i, 2.2], leak: { key: 'river facing a bet|too loose', label: 'river facing a bet: too loose', cost: 0.96, ev: 9.2 + 1.5 * i, play: 0.1 } });
const fx = { hands: Array.from({ length: 6 }, (_, i) => ({ no: i + 1, orbit: 1, t: 1, decisions: [mk(i)] })), orbit: 1, leaks: { 'river facing a bet|too loose': { key: 'river facing a bet|too loose', label: 'river facing a bet: too loose', n: 6, cost: 5.76, ev: 9.2 * 6 + 1.5 * 15, last: 1 } },
  calib: { n: 0, hits: 0, width: 0 }, drills: { n: 0, good: 0, queue: [] } };
const before = JSON.parse(JSON.stringify(fx));
const L0 = before.leaks['river facing a bet|too loose'];
console.log(`fixture BEFORE: ${W.leakCost(L0)}  (the old label said "hands")`);
chk(H.migrateEv(fx) === true, 'migration runs on an old-format history (no evv flag)');
const L1 = fx.leaks['river facing a bet|too loose'];
console.log(`fixture AFTER : ${W.leakCost(L1)}   (n ${L1.n} kept, cost ${L1.cost} kept, evRaw ${L1.evRaw.toFixed(1)} kept for audit)`);
const snapA = JSON.stringify(fx);
chk(H.migrateEv(fx) === false && JSON.stringify(fx) === snapA, 'migration is idempotent (second run changes nothing)');
chk(L1.n === 6 && L1.cost === L0.cost && L1.ev === 0 && L1.evRaw === L0.ev, 'migrated leak keeps n and cost, unverifiable BB price set aside (ev 0, evRaw kept)');
chk(/not yet priced in BB/.test(W.leakCost(L1)) && /decisions?/.test(W.leakCost({ ...L1, ev: 4.2 })) && !/hand/.test(W.leakCost({ ...L1, ev: 4.2 })), 'label counts decisions, and an unverifiable price is shown as "not yet priced"');
const allDec = fx.hands.flatMap(h => h.decisions).concat(before.hands.flatMap(h => h.decisions));
chk(fx.hands.flatMap(h => h.decisions).every(d => d.leak.ev <= H.priceBound(d) + 1e-9), 'migrated decisions: leak ev <= pot + risk');
chk(before.hands.flatMap(h => h.decisions).filter(d => d.leak.ev > H.priceBound(d)).length > 0, `fixture before migration did exceed pot + risk (${before.hands.flatMap(h => h.decisions).filter(d => d.leak.ev > H.priceBound(d)).length} of 6): the bug it reproduces`);
// a new, measured decision keeps a price
const meas = { ...before.hands[0].decisions[0], exploit: 0.3, values: [0, -3.1, 2.2], chosen: 'c' }; delete meas.leak;
const lk = H.leakOf(meas);
console.log(`new measured decision (solve 0.3%): priced ${lk.ev.toFixed(2)} BB (raw 5.30 minus ${(0.2 * 0.3 * meas.pot).toFixed(2)} measured error)`);
chk(lk.ev > 4 && lk.ev <= H.priceBound(meas), 'a decision measured at 0.3% is priced, lowered by the measured error');
console.log(fail ? `FAIL ${fail}` : 'ALL PASS'); process.exit(fail ? 1 : 0);
