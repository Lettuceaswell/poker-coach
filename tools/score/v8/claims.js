// Gauge v8: 8 direction claims. Written BEFORE any engine existed (R8-D2). Each claim is sourced (claims.md), measured on
// seeded constructed spots with `reads` setting the archetype, and has a numeric pass rule. 1 point each.
// A claim's run(ctx) uses ONLY ctx.answer(spot, {seed}) -> brAnswer result (HOOKS.md) and returns {pass, value, detail}.
// Spot encoding (HOOKS spotFromGame): cards 0..51 (rank = c>>2, suit = c&3, suits 's','h','d','c'), chips with bb=10, sb=5;
// pot = TOTAL pot at the decision (incl. bets already in), toCall, currentBet, stacks = chips behind, seat 0 = hero.
const R = '23456789TJQKA', S = 'shdc';
export const card = (t) => R.indexOf(t[0]) * 4 + S.indexOf(t[1]);
export const cards = (s) => s.trim().split(/\s+/).map(card);
export const RAKE = { pct: 0.05, capBB: 8 };
const BB = 10;

// 12 boards (river = 5 cards; turn = first 4; flop = first 3) with 4 hero hands each (verified duplicate-free by selfCheck()).
export const BOARDS = [
  { b: 'Kd 8c 4s 2h 9d', med: 'Ks 7c', air: 'Qs Jc', strong: '8s 8h', catcher: '9c 5h' },
  { b: 'Qh 7d 3c 9s 2d', med: 'Qc Jh', air: 'Ah Tc', strong: '7s 7h', catcher: '9h 8c' },
  { b: 'Ad 9c 5s 3h Td', med: 'Ac 6d', air: 'Kc Jh', strong: '9s 9h', catcher: 'Tc 8h' },
  { b: 'Jc 8h 3d Ks 2s', med: 'Jd Tc', air: 'Ad 7h', strong: '3s 3h', catcher: '8d 7c' },
  { b: 'Th 6d 2c Qs 4h', med: 'Td 9c', air: 'Ah 8c', strong: '6s 6h', catcher: '6c 9h' },
  { b: '9s 5d 4c Kh 2c', med: '9h 8d', air: 'Qs Jh', strong: '5s 5h', catcher: '4d 7h' },
  { b: 'Ac 7h 3d 8s Jh', med: 'Ad Tc', air: 'Kc Qd', strong: '7s 7d', catcher: 'Jd 6c' },
  { b: 'Qd 6s 2h 5c 9h', med: 'Qs Td', air: 'Ac Jd', strong: '6h 6d', catcher: '9d 8c' },
  { b: 'Kc 9d 3h 4s 7c', med: 'Kd Jh', air: 'Ad Qs', strong: '9s 9h', catcher: '7d 6h' },
  { b: 'Js 7d 2c 8h 3s', med: 'Jd Tc', air: 'Ac Kd', strong: '7s 7c', catcher: '8d 4h' },
  { b: 'Td 5h 3c Ks 8d', med: 'Th 9c', air: 'Ah Qc', strong: '5d 5s', catcher: '8h 6c' },
  { b: 'Ah 6c 4d Qs 2c', med: 'Ad 9s', air: 'Kh Jd', strong: '6d 6s', catcher: 'Qc Tc' },
];

export function selfCheck() {
  for (const x of BOARDS) {
    const b = cards(x.b);
    for (const k of ['med', 'air', 'strong', 'catcher']) {
      const all = [...b, ...cards(x[k])];
      if (new Set(all).size !== all.length) throw new Error('duplicate card in ' + x.b + ' / ' + k);
    }
  }
  return true;
}

// Spot builder. villains: [{seat, arch}] (seats 1..); history entries are chips-to-total per HOOKS ({street,seat,type,amount}).
export function mk({ street, board, hero, pot, toCall = 0, currentBet = 0, raiseCount = 0, villains, history = [], pfr = false }) {
  const live = [0, ...villains.map(v => v.seat)].sort((a, b) => a - b);
  const reads = {}; for (const v of villains) reads[v.seat] = { archetype: v.arch, conf: 0.95 };
  const stacks = {}; for (const s of live) stacks[s] = 76; // BB behind (HOOKS: stacks in BB)
  return { street, board: cards(board), heroSeat: 0, hero: cards(hero), pot, toCall, currentBet, raiseCount, bb: BB, sb: 5,
    rake: RAKE, stacks, live, history, reads, heroIsPfr: !!pfr };
}
const bets = (r) => (r.options || []).filter(o => o.key.startsWith('bet:') || o.key.startsWith('raise:'));
export const optBB = (r, key) => (r.options.find(o => o.key === key) || {}).bb;
export const bestBet = (r) => bets(r).reduce((m, o) => (!m || o.bb > m.bb ? o : m), null);
export const sizeOf = (key) => +key.split(':')[1];
export const isBetPick = (r) => /^(bet|raise):/.test(r.pick);
const lift = (r) => (bestBet(r) ? bestBet(r).bb : -99) - (optBB(r, 'check') ?? 0);   // best bet minus check, BB
const callMinusFold = (r) => (optBB(r, 'call') ?? -99) - (optBB(r, 'fold') ?? 0);
const share = (xs, f) => xs.filter(f).length / xs.length;
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;

async function pairSpots(ctx, mkA, mkB, n = 12) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const [a, b] = await Promise.all([ctx.answer(mkA(BOARDS[i], i), { seed: 8810000 + i }), ctx.answer(mkB(BOARDS[i], i), { seed: 8810000 + i })]);
    out.push([a, b]);
  }
  return out;
}
const riverHU = (arch, hand, extra = {}) => (x) => mk({ street: 'river', board: x.b, hero: x[hand], pot: 240, villains: [{ seat: 1, arch }], pfr: true, ...extra });
// facing a river bet of 160 into 240 (pot 400); history shows the bet.
const facingBet = (arch, hand) => (x) => mk({ street: 'river', board: x.b, hero: x[hand], pot: 400, toCall: 160, currentBet: 160, raiseCount: 1, villains: [{ seat: 1, arch }], history: [{ street: 'river', seat: 1, type: 'raise', amount: 160 }] });
// hero bet 120 into 240 and villain raised to 360: pot 720, toCall 240.
const facingRaise = (arch) => (x) => mk({ street: 'river', board: x.b, hero: x.med, pot: 720, toCall: 240, currentBet: 360, raiseCount: 2, villains: [{ seat: 1, arch }],
  history: [{ street: 'river', seat: 0, type: 'raise', amount: 120 }, { street: 'river', seat: 1, type: 'raise', amount: 360 }] });
// villain bet turn (pot 100 -> bet 70) and called, then bets river 200 into 240: line on the spot history.
const barrel = (arch) => (x) => mk({ street: 'river', board: x.b, hero: x.catcher, pot: 440, toCall: 200, currentBet: 200, raiseCount: 1, villains: [{ seat: 1, arch }],
  history: [{ street: 'turn', seat: 1, type: 'raise', amount: 70 }, { street: 'turn', seat: 0, type: 'call', amount: 70 }, { street: 'river', seat: 1, type: 'raise', amount: 200 }] });

export const CLAIMS = [
  { id: 'C1', title: 'Versus a station, bet thinner for value',
    text: 'With a medium made hand (top or second pair) checked to us on the river, the bet\'s gain over checking is larger against a calling station (fish) than against a regular.',
    sources: ['CLUBWPT.md B4 (thin value vs a station worth ~1.4 BB vs 0.4 for the check, deepfold.co)', 'GTO Wizard blog "exploiting profiles episode I" (calling-station node-lock: bet more, thinner)'],
    rule: 'On 12 seeded river spots (hand = med): gain(bet - check) vs fish exceeds gain vs reg by >= 0.30 BB in >= 9/12 spots, AND bet is the pick vs fish in >= 3 more spots than vs reg.',
    async run(ctx) {
      const P = await pairSpots(ctx, riverHU('fish', 'med'), riverHU('reg', 'med'));
      const d = P.map(([f, g]) => lift(f) - lift(g)), nPick = P.filter(([f]) => isBetPick(f)).length - P.filter(([, g]) => isBetPick(g)).length;
      const k = d.filter(v => v >= 0.30).length;
      return { pass: k >= 9 && nPick >= 3, value: { spotsAbove: k, pickDiff: nPick, meanDiffBB: +mean(d).toFixed(2) }, detail: `>=0.30 BB in ${k}/12 (need 9); bet picks fish-reg = ${nPick} (need 3)` };
    } },
  { id: 'C2', title: 'Versus a station, bluff less',
    text: 'With air checked to us on the river, the best bluff is worth less against a calling station than against a regular, and we rarely pick it against the station.',
    sources: ['CLUBWPT.md B4 (calling station changes bet frequency and sizes, GTO Wizard blog)', 'general: stations do not fold, so a bluff only loses money (Johanson et al. RNR 2007 framing of a best response to an observed type)'],
    rule: 'On 12 seeded river spots (hand = air): gain(bet - check) vs fish is lower than vs reg by >= 0.30 BB in >= 9/12 spots, AND bet is picked vs fish in <= 2/12 spots.',
    async run(ctx) {
      const P = await pairSpots(ctx, riverHU('fish', 'air'), riverHU('reg', 'air'));
      const k = P.filter(([f, g]) => lift(g) - lift(f) >= 0.30).length, nb = P.filter(([f]) => isBetPick(f)).length;
      return { pass: k >= 9 && nb <= 2, value: { spotsLower: k, betPicksVsFish: nb }, detail: `bluff worth less in ${k}/12 (need 9); bet picks vs fish ${nb} (max 2)` };
    } },
  { id: 'C3', title: 'Versus a passive player\'s river raise, fold more medium hands',
    text: 'When we bet a medium hand on the river and a casual (passive) player raises, calling is worth less and folding is picked more often than against a maniac\'s raise.',
    sources: ['CLUBWPT.md B6 (micro-stakes under-bluff rivers; river raise from a passive player means strength, folk wisdom, unquantified)', 'pokermda mass data: passive recs raise rivers rarely (UNVERIFIED)'],
    rule: 'On 12 seeded spots (hand = med, we bet 12 BB into 24, villain raises to 36): call EV (call - fold) vs casual is below that vs maniac by >= 0.50 BB in >= 10/12 spots, AND fold is picked vs casual in >= 4 more spots than vs maniac.',
    async run(ctx) {
      const P = await pairSpots(ctx, facingRaise('casual'), facingRaise('maniac'));
      const k = P.filter(([c, m]) => callMinusFold(m) - callMinusFold(c) >= 0.50).length, nf = P.filter(([c]) => c.pick === 'fold').length - P.filter(([, m]) => m.pick === 'fold').length;
      return { pass: k >= 10 && nf >= 4, value: { spotsLower: k, foldPickDiff: nf }, detail: `calling worth less vs casual in ${k}/12 (need 10); fold picks casual-maniac ${nf} (need 4)` };
    } },
  { id: 'C4', title: 'Versus a maniac, call down wider',
    text: 'Facing a two-thirds-pot river bet with a bluff-catcher (second pair), calling is worth more against a maniac than against a regular.',
    sources: ['CLUBWPT.md B4 (best response to the observed type)', 'standard theory: a maniac\'s betting range is wider and more bluffy than a regular\'s (GTO Wizard "exploiting profiles")'],
    rule: 'On 12 seeded river spots (hand = catcher, villain bets 16 into 24): call EV (call - fold) vs maniac exceeds vs reg by >= 0.50 BB in >= 9/12 spots, AND call is picked vs maniac in >= 3 more spots than vs reg.',
    async run(ctx) {
      const P = await pairSpots(ctx, facingBet('maniac', 'catcher'), facingBet('reg', 'catcher'));
      const k = P.filter(([m, g]) => callMinusFold(m) - callMinusFold(g) >= 0.50).length, nc = P.filter(([m]) => m.pick === 'call').length - P.filter(([, g]) => g.pick === 'call').length;
      return { pass: k >= 9 && nc >= 3, value: { spotsHigher: k, callPickDiff: nc }, detail: `calling worth more vs maniac in ${k}/12 (need 9); call picks maniac-reg ${nc} (need 3)` };
    } },
  { id: 'C5', title: 'Multiway, c-bet less',
    text: 'As the preflop raiser with a weak-to-medium hand on the flop, betting is worth less and picked less often against two callers than against one.',
    sources: ['CLUBWPT.md D5 (multiway c-bet restraint ranked as a lesson)', 'GTO Wizard blog on multiway c-betting (c-bet frequency collapses with more players; cited from memory, UNVERIFIED URL)'],
    rule: 'On 12 seeded flop spots (hand = air, pot 7 BB, villains casual vs casual+fish): gain(bet - check) is lower 3-way than heads-up by >= 0.20 BB in >= 9/12 spots, AND bet is picked heads-up in >= 3 more spots than 3-way.',
    async run(ctx) {
      const flop = (vs) => (x) => mk({ street: 'flop', board: x.b.split(' ').slice(0, 3).join(' '), hero: x.air, pot: 70, villains: vs, pfr: true });
      const P = await pairSpots(ctx, flop([{ seat: 1, arch: 'casual' }]), flop([{ seat: 1, arch: 'casual' }, { seat: 2, arch: 'fish' }]));
      const k = P.filter(([h, m]) => lift(h) - lift(m) >= 0.20).length, nb = P.filter(([h]) => isBetPick(h)).length - P.filter(([, m]) => isBetPick(m)).length;
      return { pass: k >= 9 && nb >= 3, value: { spotsLower: k, betPickDiff: nb }, detail: `bet worth less 3-way in ${k}/12 (need 9); bet picks HU-3way ${nb} (need 3)` };
    } },
  { id: 'C6', title: 'Versus a station, value-bet bigger',
    text: 'With a strong hand (a set) checked to us on the river, the best bet size against a calling station is larger than against a regular.',
    sources: ['GTO Wizard blog "exploiting profiles episode I" (vs a station, size up value bets)', 'CLUBWPT.md B4'],
    rule: 'On 12 seeded river spots (hand = strong): mean size of the best bet option vs fish exceeds vs reg by >= 5%, AND the best bet is larger vs fish in >= 5/12 spots and smaller in <= 2/12.',
    async run(ctx) {
      const P = await pairSpots(ctx, riverHU('fish', 'strong'), riverHU('reg', 'strong'));
      const sz = (r) => (bestBet(r) ? sizeOf(bestBet(r).key) : NaN);
      const ok = P.filter(([f, g]) => !isNaN(sz(f)) && !isNaN(sz(g)));
      const mf = mean(ok.map(([f]) => sz(f))), mg = mean(ok.map(([, g]) => sz(g)));
      const bigger = ok.filter(([f, g]) => sz(f) > sz(g)).length, smaller = ok.filter(([f, g]) => sz(f) < sz(g)).length;
      return { pass: ok.length >= 10 && mf >= mg * 1.05 && bigger >= 5 && smaller <= 2, value: { meanFish: +mf.toFixed(1), meanReg: +mg.toFixed(1), bigger, smaller, n: ok.length }, detail: `mean size fish ${mf.toFixed(1)} vs reg ${mg.toFixed(1)} BB; bigger ${bigger}, smaller ${smaller}` };
    } },
  { id: 'C7', title: 'Fold more to a passive player\'s turn + river barrel',
    text: 'When a casual (passive) player bets the turn and again the river, a bluff-catcher is worth less to call than when a maniac fires both barrels.',
    sources: ['CLUBWPT.md B6 (under-bluffed rivers: a passive player betting twice is usually value)', 'CLUBWPT.md D5 lesson "folding to passive players\' big river bets"'],
    rule: 'On 12 seeded spots (hand = catcher, villain bet turn and river): call EV (call - fold) vs casual is below vs maniac by >= 0.50 BB in >= 10/12 spots, AND fold is picked vs casual in >= 3 more spots than vs maniac.',
    async run(ctx) {
      const P = await pairSpots(ctx, barrel('casual'), barrel('maniac'));
      const k = P.filter(([c, m]) => callMinusFold(m) - callMinusFold(c) >= 0.50).length, nf = P.filter(([c]) => c.pick === 'fold').length - P.filter(([, m]) => m.pick === 'fold').length;
      return { pass: k >= 10 && nf >= 3, value: { spotsLower: k, foldPickDiff: nf }, detail: `calling worth less vs casual in ${k}/12 (need 10); fold picks ${nf} (need 3)` };
    } },
  { id: 'C8', title: 'Multiway, check one-pair hands more',
    text: 'On the turn with one pair (top pair, medium kicker) checked to us, betting is worth less and picked less often against two opponents than against one.',
    sources: ['CLUBWPT.md D5 (pot control multiway)', 'GTO Wizard multiway solves: one pair checks more with each extra player (cited generally, UNVERIFIED URL)'],
    rule: 'On 12 seeded turn spots (hand = med, pot 14 BB): gain(bet - check) is lower 3-way (casual+fish) than heads-up (casual) by >= 0.20 BB in >= 9/12 spots, AND bet is picked HU in >= 3 more spots than 3-way.',
    async run(ctx) {
      const turn = (vs) => (x) => mk({ street: 'turn', board: x.b.split(' ').slice(0, 4).join(' '), hero: x.med, pot: 140, villains: vs, pfr: true });
      const P = await pairSpots(ctx, turn([{ seat: 1, arch: 'casual' }]), turn([{ seat: 1, arch: 'casual' }, { seat: 2, arch: 'fish' }]));
      const k = P.filter(([h, m]) => lift(h) - lift(m) >= 0.20).length, nb = P.filter(([h]) => isBetPick(h)).length - P.filter(([, m]) => isBetPick(m)).length;
      return { pass: k >= 9 && nb >= 3, value: { spotsLower: k, betPickDiff: nb }, detail: `bet worth less 3-way in ${k}/12 (need 9); bet picks HU-3way ${nb} (need 3)` };
    } },
];
