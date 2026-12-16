// Fixtures for the shape gate (shape-test.js, shape-shots.js): stored ClubWPT hands in the shape history.js endHand writes.
export const R = '23456789TJQKA';
export const cd = (s) => R.indexOf(s[0]) * 4 + 'shdc'.indexOf(s[1]);
export const cds = (s) => (s ? s.split(' ').map(cd) : []);
export function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const BB = 2, T0 = Date.UTC(2026, 11, 1, 15);
let no = 0;
// one stored hand; netBB / potBB in big blinds; o: {folded, showdown, board, cards, decisions, foldStreet}
export function hand(netBB, potBB, o = {}) {
  no++;
  return { no, t: T0 + no * 60000, mode: 'clubwpt', pos: 'BTN', n: 8, bb: BB, start: 200, cards: cds(o.cards || 'Ah Qc'), board: cds(o.board ?? 'Ks 7d 2c 9h 3s'),
    net: netBB * BB, pot: potBB, folded: !!o.folded, showdown: !!o.showdown, ...(o.foldStreet ? { foldStreet: o.foldStreet } : {}), decisions: (o.decisions || []).map(d => ({ mode: 'clubwpt', ...d })) };
}
const B3 = cds('Ks 7d 2c');
export const bet = (street = 'flop', sizePct = 50, x = {}) => ({ street, chosen: 'r', facing: false, toCallBB: 0, sizePct, board: B3, ...x });
export const call = (street = 'flop', x = {}) => ({ street, chosen: 'c', facing: true, toCallBB: 4, board: B3, ...x });
export const check = (street = 'flop', x = {}) => ({ street, chosen: 'c', facing: false, toCallBB: 0, board: B3, ...x });
export const fold = (street = 'flop', x = {}) => ({ street, chosen: 'f', facing: true, toCallBB: 4, board: B3, ...x });

// hole cards + board for each of the seven hand classes (checked against handclass.js in shape-test.js)
export const CLASS = {
  nothing: ['Qh Jh', 'Ks 7d 2c'], draw: ['Qs Js', 'Ks 7s 2c'], weak: ['2h 3h', 'Ks 7d 2c'], medium: ['7h 8h', 'Ks 7d 2c'],
  strong: ['Kh Ac', 'Ks 7d 2c'], veryStrong: ['Kh 7c', 'Ks 7d 2c'], monster: ['Jh Th', '9s 8d 7c'],
};
const MIX = [['nothing', 0.2], ['draw', 0.1], ['weak', 0.1], ['medium', 0.2], ['strong', 0.2], ['veryStrong', 0.12], ['monster', 0.08]];
const PLANT = { weak: 33, medium: 40, strong: 60, veryStrong: 80, monster: 100 };
const SIZES = [25, 33, 50, 66, 75, 100];
// n hands, each one postflop bet of his own. kind 'planted': size follows the class (+- 15 points of noise; bluffs any size);
// kind 'random': any size with any hand.
export function sizingPlayer(kind, n, seed) {
  const r = rng(seed), out = [];
  for (let i = 0; i < n; i++) {
    let x = r(), k = MIX[0][0]; for (const [key, w] of MIX) { if (x < w) { k = key; break; } x -= w; }
    const pct = kind === 'planted' && PLANT[k] ? Math.round(PLANT[k] + (r() * 30 - 15)) : SIZES[Math.floor(r() * SIZES.length)];
    const [c, b] = CLASS[k], win = r() < 0.5;
    out.push(hand(win ? 6 : -6, 12, { cards: c, board: b + ' 4h 5d', showdown: false, folded: !win, foldStreet: win ? null : 'river', decisions: [bet('flop', pct, { board: cds(b) })] }));
  }
  return out;
}
// S3: n played hands; he wins `p` of them at +winBB and loses the rest at -lossBB (each +- 30%), all seen flops
export function potsPlayer(n, seed, { p = 0.6, winBB = 3, lossBB = 8 } = {}) {
  const r = rng(seed), out = [];
  for (let i = 0; i < n; i++) {
    const win = i < Math.round(p * n), j = 0.7 + 0.6 * r(), v = +((win ? winBB : -lossBB) * j).toFixed(1), sd = r() < 0.25;
    out.push(hand(v, +(Math.abs(v) * 2.2).toFixed(1), { showdown: sd, folded: !win && !sd, foldStreet: !win && !sd ? 'turn' : null, decisions: [r() < 0.67 ? bet('flop', 50) : call('flop')] }));
  }
  return out;
}
// a plain player: `flops` seen flops, `toSd` share played to the end, `sdWin` share of those won, bets : calls = agg : 1
export function plainPlayer(seed, { flops = 200, toSd = 0.25, sdWin = 0.55, agg = 2.5, preFolds = 100 } = {}) {
  const r = rng(seed), out = [];
  for (let i = 0; i < flops; i++) {
    const sd = i < Math.round(toSd * flops), k = i % 20, win = sd ? (i < Math.round(sdWin * toSd * flops)) : r() < 0.45;
    const d = (k / 20) < agg / (agg + 1) ? bet('flop', 50) : call('flop');
    out.push(hand(win ? 7 : -5, 14, { showdown: sd, folded: !sd && !win, foldStreet: !sd && !win ? 'flop' : null, decisions: [d] }));
  }
  for (let i = 0; i < preFolds; i++) out.push(hand(i % 4 ? 0 : -1, 6, { folded: true, foldStreet: 'preflop', board: '', decisions: [{ street: 'preflop', chosen: 'f' }] }));
  return out;
}
// S1: the hand-built base (11 club hands + 1 six-max hand). Expected values are worked out by hand in shape-test.js.
export function baseHands() {
  return [
    /* 1 */ hand(20, 42, { showdown: true, decisions: [bet('flop'), bet('turn'), call('river')] }),
    /* 2 */ hand(-15, 31, { showdown: true, decisions: [call('flop'), call('turn'), call('river')] }),
    /* 3 */ hand(-4, 12, { showdown: true, folded: true, decisions: [call('flop'), fold('turn')] }),          // others showed down; he had folded
    /* 4 */ hand(-1, 20, { showdown: true, folded: true, decisions: [{ street: 'preflop', chosen: 'f' }] }), // folded before the flop
    /* 5 */ hand(1.5, 2.5, { board: '', decisions: [] }),                                                    // won before the flop
    /* 6 */ hand(5, 11, { board: 'Ks 7d 2c', decisions: [bet('flop')] }),                                    // won on the flop, no showdown
    /* 7 */ hand(-1, 18, { folded: true, decisions: [] }),                                                   // old hand: fold street unknown
    /* 8 */ hand(-3, 9, { folded: true, foldStreet: 'flop', decisions: [] }),                                // fold street stored
    /* 9 */ hand(50, 101, { showdown: true, decisions: [bet('flop', 50, { assisted: true })] }),             // coach on: not his play
    /* 10 */ hand(6, 13, { showdown: true, decisions: [check('flop'), call('river', { withheld: 1 }), { street: 'preflop', chosen: 'c', auto: true }] }),
    /* 11 */ (() => { const h = hand(-2, 5, { folded: true, decisions: [{ street: 'preflop', chosen: 'f' }] }); delete h.showdown; return h; })(), // very old: no showdown field
    /* 12 */ (() => { const h = hand(500, 900, { showdown: true, decisions: [bet('flop')] }); delete h.mode; return h; })(), // 6-max: never read
  ];
}
export const times = (mk, k) => Array.from({ length: k }, () => mk()).flat();
