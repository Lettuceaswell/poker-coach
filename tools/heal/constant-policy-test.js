// HEAL W1-LEDGER gate: a player who presses one button can never close a leak, read "better" or show a clean record; a player who
// learns does close. (PLAN R2 / B-097 / B-100 / B-230.)
//   node tools/heal/constant-policy-test.js      (exit 0/1, no browser, ~20 s)
// Synthetic ClubWPT postflop play for 60 days (24 graded spots a day) through the real recorder (js/club-post.js recordDecision),
// the real classifier (club-post-leaks.js) and the real screens' data (ledger.js, club-home.js). Spots: flop/turn bets (table
// answer fold ~55%, call ~35%, raise ~10%: the light-call / over-fold pair) plus unfaced spots (one pair heads-up, the flop
// multiway, air vs a calling station: check or bet). Players: always fold (check/fold), always call (check/call), always check
// (check when free, call a bet), always bet (bet/raise), and an improving player whose error falls from 60% to 3%.
class Mem { constructor() { this.m = new Map(); } get length() { return this.m.size; } key(i) { return [...this.m.keys()][i] ?? null; } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } clear() { this.m.clear(); } }
globalThis.localStorage = new Mem(); globalThis.addEventListener = () => {};
let fails = 0; const ok = (c, m) => { if (!c) { console.log('  FAIL ' + m); fails++; } else if (process.env.V) console.log('  ok   ' + m); };
const CP = await import('../../js/club-post.js'), L = await import('../../js/club-post-leaks.js'), HM = await import('../../js/club-home.js');
const LEDGER = await import('../../js/ledger.js'), LS = await import('../../js/leakstate.js');
const R = '23456789TJQKA'; const cd = (s) => R.indexOf(s[0]) * 4 + 'shdc'.indexOf(s[1]); const cds = (s) => s.split(' ').map(cd);
const REG = { reg: 0.8, casual: 0.2, fish: 0, bigfish: 0, maniac: 0 }, STAT = { reg: 0, casual: 0.1, fish: 0.5, bigfish: 0.4, maniac: 0 };
let seed = 1; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const opt = (k, bb) => ({ k, bb, lo: bb - 0.4, hi: bb + 0.4 });
// one spot: {facing, rec template, options with the pick worth 3-9 BB more than every other option}
function spot() {
  const u = rnd(), gap = () => 3 + 6 * rnd();
  if (u < 0.6) { // flop/turn facing a bet
    const street = rnd() < 0.5 ? 'flop' : 'turn', board = street === 'flop' ? 'Ks 7d 2c' : 'Ks 7d 2c 9h', hero = rnd() < 0.5 ? 'Ah Qc' : '7h Ac';
    const v = rnd(), pick = v < 0.55 ? 'fold' : v < 0.9 ? 'call' : 'raise:12';
    const keys = ['fold', 'call', 'raise:12'], opts = keys.map(k => opt(k, k === pick ? 0 : -gap()));
    return { facing: true, rec: { street, facing: true, need: 0.3, pot: 20, players: 2, hero: cds(hero), board: cds(board), br: { pick, opts, bettor: 1, live: [1], posterior: { 1: REG } } } };
  }
  const t = rnd(), v = rnd(), pick = v < 0.5 ? 'check' : 'bet:7';
  const opts = ['check', 'bet:7'].map(k => opt(k, k === pick ? 0 : -gap()));
  if (t < 0.4) return { facing: false, rec: { street: 'flop', facing: false, need: null, pot: 14, players: 2, hero: cds('Kh Ac'), board: cds('Ks 7d 2c'), br: { pick, opts, bettor: null, live: [1], posterior: { 1: REG } } } };
  if (t < 0.7) return { facing: false, rec: { street: 'flop', facing: false, need: null, pot: 14, players: 3, hero: cds('Ah Qc'), board: cds('Ks 7d 2c'), br: { pick, opts, bettor: null, live: [1, 2], posterior: { 1: REG, 2: REG } } } };
  return { facing: false, rec: { street: 'turn', facing: false, need: null, pot: 14, players: 2, hero: cds('Ah Qc'), board: cds('Ks 7d 2c 9h'), br: { pick, opts, bettor: null, live: [1], posterior: { 1: STAT } } } };
}
const PLAYERS = {
  fold: (s) => (s.facing ? 'fold' : 'check'),
  call: (s) => (s.facing ? 'call' : 'check'),
  check: (s) => (s.facing ? 'call' : 'check'),
  bet: (s) => (s.facing ? 'raise:12' : 'bet:7'),
};
function finish(s, chosen) {
  const r = { ...s.rec, mode: 'clubwpt', answerKind: 'table', br: { ...s.rec.br } };
  const pk = r.br.opts.find(o => o.k === r.br.pick), ch = r.br.opts.find(o => o.k === chosen);
  Object.assign(r.br, { chosen, chosenBB: ch.bb, bestBB: pk.bb, lossBB: +(pk.bb - ch.bb).toFixed(2), pickLo: pk.lo, chosenHi: ch.hi, close: false });
  r.postLeak = L.bookOf(r);
  return r;
}
const DAYS = 60, PER_DAY = 24;
function run(name, choose) {
  localStorage.clear(); CP.reset(); LEDGER.reset(); CP.setPoolCheck({ hash: 'h', inBand: true }, 'h'); CP.setHandCount(() => 10 * PER_DAY * DAYS);
  seed = 4242; const real = Date.now; let day = 0;
  Date.now = () => 1_800_000_000_000 + day * 864e5;
  const res = { closedAny: [], better: [], clean: [], beatBase: [] };
  for (day = 1; day <= DAYS; day++) {
    for (let i = 0; i < PER_DAY; i++) { const s = spot(); CP.recordDecision(finish(s, choose(s, day))); }
    if (CP.closed().length) res.closedAny.push(`day ${day}: ${CP.closed().join(',')}`);
    const rows = CP.progressRows();
    for (const r of rows) if (HM.dirOf(r.chances) === 'up') res.better.push(`day ${day} ${r.id}`);
    const html = HM.homeInnerHTML({ top: CP.topLeak(), chances: CP.topLeak() ? CP.chances(CP.topLeak().id) : null, totalN: 9999 });
    if (/data-club-empty/.test(html)) res.clean.push(`day ${day}`);
    // the skill line on all his spots and on each leak's latest window
    const items = []; for (const id of L.BOOK_IDS) { const Lr = CP.data().ids[id]; if (Lr) for (const x of LS.decode(Lr.seq.l)) items.push({ right: !!x.r, pol: x.p && { fold: x.p[0], call: x.p[1], bet: x.p[2] } }); }
    if (LEDGER.beatsBaseline(LEDGER.skillOf(items))) res.beatBase.push(`day ${day}`);
    for (const id of L.RECORD_IDS) { const c = CP.chances(id); if (c.gate && c.gate.ok && c.gate.base && c.gate.you.n >= 20) res.beatBase.push(`day ${day} gate ${id}`); if (c.state === 'fine') res.clean.push(`day ${day} fine ${id}`); }
  }
  Date.now = real;
  return res;
}
for (const [name, f] of Object.entries(PLAYERS)) {
  const r = run(name, f);
  ok(!r.closedAny.length, `always ${name}: no leak closes in ${DAYS} days${r.closedAny.length ? ' — ' + r.closedAny.slice(0, 3).join('; ') : ''}`);
  ok(!r.better.length, `always ${name}: no row reads "better"${r.better.length ? ' — ' + r.better.slice(0, 3).join('; ') : ''}`);
  ok(!r.clean.length, `always ${name}: never a clean record or "not a leak"${r.clean.length ? ' — ' + r.clean.slice(0, 3).join('; ') : ''}`);
  ok(!r.beatBase.length, `always ${name}: never beats the one-button baseline${r.beatBase.length ? ' — ' + r.beatBase.slice(0, 3).join('; ') : ''}`);
  console.log(`  always ${name}: closes ${r.closedAny.length}, better ${r.better.length}, clean ${r.clean.length}, beats baseline ${r.beatBase.length}`);
}
// the improving player: error 60% on day 1 falling to 3% by day 30, a wrong pick is a random other option
const improving = (s, day) => { const err = Math.max(0.03, 0.6 - 0.57 * (day - 1) / 29); const keys = s.rec.br.opts.map(o => o.k); if (rnd() >= err) return s.rec.br.pick; const o = keys.filter(k => k !== s.rec.br.pick); return o[Math.floor(rnd() * o.length)]; };
{
  const r = run('improving', improving);
  const fam = r.closedAny.length && /light-call|over-fold/.test(r.closedAny.at(-1));
  ok(r.closedAny.length > 0 && fam, `improving player: closes a leak (the flop/turn facing-a-bet pair among them) — first ${r.closedAny[0] || 'none'}; last ${r.closedAny.at(-1) || 'none'}`);
  ok(r.beatBase.length > 0, 'improving player: beats the one-button baseline');
  console.log(`  improving: first close ${r.closedAny[0] || 'none'}`);
}
// the one-sided light-call close of Round 02 (fold every flop/turn bet) is blocked by the gate, and says so
{
  localStorage.clear(); CP.reset(); CP.setPoolCheck({ hash: 'h', inBand: true }, 'h'); seed = 99;
  for (let i = 0; i < 400; i++) { const s = spot(); if (!s.facing) continue; CP.recordDecision(finish(s, s.rec.br.pick === 'fold' ? (i < 60 ? 'call' : 'fold') : 'fold')); }
  const c = CP.chances(L.LEAK_IDS[6]);
  ok(!CP.closed().includes(L.LEAK_IDS[6]) && c.gate && !c.gate.ok, 'R02 repro: call-then-fold-everything never closes light-call (gate: you ' + JSON.stringify(c.gate.you) + ' vs one button ' + JSON.stringify(c.gate.base) + ')');
  ok(/one button/.test(LEDGER.barText(c).text), 'its bar names the one-button score: "' + LEDGER.barText(c).text + '"');
}
console.log(fails ? `constant-policy-test: FAIL (${fails})` : 'constant-policy-test: all passed (4 constant players x 60 days: 0 closes, 0 better, 0 clean; the improving player closes)');
process.exit(fails ? 1 : 0);
