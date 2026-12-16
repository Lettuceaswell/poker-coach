// Gauge v11-leaks: a planted player on real engine hands with the real answer engine, through the real recorder.
// One run = one process or worker (the recorder keeps one store). Used by naming-test.js (claims L2, L3) and onebutton-test.js (L4).
// The hand loop is coverage-baseline.mjs's (8 seats, ClubWPT bots, 5% rake, hero = seat 0, a bot's preflop play); at each hero
// postflop decision the app's own path runs: poolbr.spotFromGame -> brAnswer (seeded, fixed sample count, so a run repeats
// exactly) -> trust gate + sanity gate (a withheld answer is played but never recorded) -> club-post.decorate with the same
// ctx app.js enrichCtx builds (hero, players, bettor, live, raised, behind) -> club-post.recordDecision.
// The player: fault(info) -> 'fold' | 'check' | 'call' | 'bet' | null. null = play the table answer. A fault names an action
// family; when that action is not on offer the answer is played.
class Mem { constructor() { this.m = new Map(); } get length() { return this.m.size; } key(i) { return [...this.m.keys()][i] ?? null; } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } clear() { this.m.clear(); } }
Object.defineProperty(globalThis, 'localStorage', { value: new Mem(), configurable: true, writable: true });
if (!globalThis.addEventListener) globalThis.addEventListener = () => {};
const R = new URL('../../../js/', import.meta.url).href;
const { Game } = await import(R + 'engine.js');
const { makeBot, decide } = await import(R + 'bots.js');
const { spotFromGame, brAnswer, sanityGate } = await import(R + 'postflop/poolbr.js');
const { untrustedPick } = await import(R + 'trust-gate.js');
const { classify } = await import(R + 'handclass.js');
export const CP = await import(R + 'club-post.js');
export const LK = await import(R + 'club-post-leaks.js');
function mulberry32(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const kind = (k) => String(k || '').split(':')[0];
export const HALF_POT = 0.25; // his price when the bet is half the pot: 0.5 / (1 + 0.5 + 0.5)

// The planted players of claim L2 (each plays the answer except for one fault), the clean player of L3 and the one-button
// players of L4. want = what the top leak must be: its id, and the habit its sentence must name (null = the id's own sentence).
export const PLAYERS = {
  a: { name: 'calls every flop/turn bet with a bare draw', want: { id: 'club-post-light-call', habit: 'ft-draw', act: 'call' },
    fault: (i) => ((i.street === 'flop' || i.street === 'turn') && i.facing && i.c.strength === 'draw' ? 'call' : null) },
  b: { name: 'checks every very strong hand when not facing a bet', want: { id: 'club-post-big-hand-check', habit: null, act: 'check' },
    fault: (i) => (!i.facing && (i.c.strength === 'veryStrong' || i.c.strength === 'monster') ? 'check' : null) },
  c: { name: 'calls every heads-up river bet with one pair', want: { id: 'club-post-river-call', habit: null, act: 'call' },
    fault: (i) => (i.street === 'river' && i.facing && i.players === 2 && (i.hc === 'medium' || i.hc === 'strong') ? 'call' : null) },
  d: { name: 'calls every big turn bet with top pair', want: { id: 'club-post-light-call', habit: 'ft-top-big', act: 'call' },
    fault: (i) => (i.street === 'turn' && i.facing && i.need >= HALF_POT && i.c.pairRank === 'top' ? 'call' : null) },
  e: { name: 'folds every flop/turn bet', want: { id: 'club-post-over-fold', habit: 'any', act: 'fold' },
    fault: (i) => ((i.street === 'flop' || i.street === 'turn') && i.facing ? 'fold' : null) },
  clean: { name: 'always plays the answer', want: null, fault: () => null },
  fold: { name: 'always check or fold', want: null, fault: (i) => (i.facing ? 'fold' : 'check'), every: true },
  call: { name: 'always check or call', want: null, fault: (i) => (i.facing ? 'call' : 'check'), every: true },
  bet: { name: 'always bet or raise', want: null, fault: () => 'bet', every: true },
};

// -> the run's result (plain JSON). opts: {player, seed, minGraded, minNew (each new id needs this many chances), maxHands, samples}
// onlyNew: the cheap way to fill the two new ids' windows (claim L3): the answer engine runs, and is played and recorded, only at
// spots that can be one of the new types (a very strong hand with no bet to face; a heads-up river bet into a pair). Every other
// hero decision is a bot's play and is not recorded.
export function playRun({ player, seed = 1, minGraded = 300, minNew = 0, maxHands = 6000, samples = 300, onlyNew = false }) {
  const P = PLAYERS[player];
  localStorage.clear(); CP.reset();
  CP.setPoolCheck({ hash: 'h', inBand: true }, 'h');
  let hands = 0, graded = 0, withheld = 0, t = 1_800_000_000_000;
  CP.setHandCount(() => hands);
  const closedEver = new Set(), newIds = LK.NEW_IDS || [];
  const enough = () => graded >= minGraded && newIds.every(id => ((CP.data().ids[id] || {}).n || 0) >= minNew);
  for (let h = 0; h < maxHands && !enough(); h++) {
    const hs = (seed * 1000003 + h) >>> 0, rng = mulberry32(hs);
    const g = new Game({ sb: 5, bb: 10, rng, rake: { pct: 0.05, capBB: 6 } });
    const taken = new Set();
    for (let i = 0; i < 8; i++) g.addPlayer({ ...makeBot(taken, rng, { pool: 'clubwpt' }), stack: 1000, isHero: i === 0 });
    g.startHand(); hands++; t += 60_000;
    let guard = 0;
    while (!g.handOver && guard++ < 250) {
      const s = g.toAct;
      if (s !== 0 || g.street === 'preflop') { const d = decide(g, s, rng); g.act(d.type, d.to); continue; }
      const spot = spotFromGame(g, 0), L = g.legal(), opp = spot.live.filter(x => x !== 0);
      if (onlyNew) { const hc0 = LK.handClassOf(spot.hero, spot.board), f0 = L.toCall > 0; if (!((!f0 && hc0 === 'monster') || (f0 && g.street === 'river' && opp.length === 1 && (hc0 === 'medium' || hc0 === 'strong')))) { const d = decide(g, s, rng); g.act(d.type, d.to); continue; } }
      const r = brAnswer(spot, { seed: (hs ^ Math.imul(g.history.length + 1, 40503)) >>> 0, samples });
      const hc = LK.handClassOf(spot.hero, spot.board), facing = L.toCall > 0;
      const why = untrustedPick({ street: g.street, toCall: L.toCall, nPlayers: opp.length + 1, pick: r.pick, answer: r, hclass: hc }) || sanityGate(spot, r);
      const need = facing ? L.toCall / (g.totalPot + L.toCall) : null;
      const info = { street: g.street, facing, need, players: opp.length + 1, hc, c: classify(spot.hero, spot.board) };
      const f = P.fault(info), fam = f === 'bet' ? (facing ? 'raise' : 'bet') : f;
      const cand = fam ? r.options.filter(o => kind(o.key) === fam) : [];
      const key = cand.length ? cand.reduce((a, o) => (o.bb > a.bb ? o : a)).key : (P.every && fam ? (facing ? 'call' : 'check') : r.pick); // a one-button player with no raise left calls
      const k = kind(key), tc = k === 'fold' ? 'f' : k === 'check' || k === 'call' ? 'c' : 'r', toBB = tc === 'r' ? +key.split(':')[1] : null;
      if (!why) {
        const ag = [...g.history].reverse().find(x => x.street === g.street && x.type === 'raise' && x.seat !== 0);
        const rec = { street: g.street, chosen: tc, facing, board: g.board.slice(), pot: g.totalPot / 10, need, mode: 'clubwpt' };
        CP.decorate(rec, { br: r, brState: 'ready', to: toBB, hero: spot.hero.slice(), players: opp.length + 1, bettor: ag ? ag.seat : null, live: opp,
          raised: !!ag && g.history.some(x => x.street === g.street && x.type === 'raise' && x.seat === 0), behind: [...g.needs].filter(i => i !== 0 && opp.includes(i)).length });
        if (CP.recordDecision(rec, t)) graded++;
        for (const id of CP.closed()) closedEver.add(id);
      } else withheld++;
      if (tc === 'f') g.act('fold'); else if (tc === 'c') g.act(L.toCall > 0 ? 'call' : 'check');
      else g.act('raise', Math.max(L.minTo, Math.min(L.maxTo, Math.round(toBB * 10))));
    }
  }
  CP.evaluate();
  const ranked = CP.rankedLeaks(), top = CP.topLeak(), ids = {};
  for (const [id, x] of Object.entries(CP.data().ids)) {
    const c = CP.chances(id), seq = LK.RECORD_IDS.includes(id) ? x.seq.l : '';
    const pol = [0, 0, 0]; for (const ch of seq) { const v = ch.charCodeAt(0) - 97; for (let b = 0; b < 3; b++) if ((v >> (b + 1)) & 1) pol[b]++; }
    ids[id] = { n: x.n, m: x.m, loss: x.loss, state: c.state, habits: x.habits || null, oneButton: seq.length ? { n: seq.length, fold: pol[0], call: pol[1], bet: pol[2] } : null };
  }
  // the clean and one-button runs keep their two record stores, so a judge change can be re-read without replaying the hands
  const stores = P.want ? null : { [CP.KEY]: localStorage.getItem(CP.KEY), [CP.STATE_KEY]: localStorage.getItem(CP.STATE_KEY) };
  const habitsOpen = Object.fromEntries(LK.RECORD_IDS.map(id => [id, (CP.openHabits ? CP.openHabits(id) : []).map(h => h.habit)]).filter(([, v]) => v.length));
  const habitsClosed = Object.entries((JSON.parse(localStorage.getItem(CP.STATE_KEY) || '{}').habits) || {}).filter(([, v]) => v.state === 'closed').map(([k]) => k);
  return { player, seed, onlyNew, hands, graded, withheld, stores, habitsOpen, habitsClosed, top: top ? { id: top.id, habit: top.habit ?? null, words: top.words, bb: top.bb, n: top.n, m: top.m } : null,
    ranked: ranked.map(l => ({ id: l.id, habit: l.habit ?? null, bb: l.bb, n: l.n, m: l.m, loss: l.loss, early: l.early })), ids, closedEver: [...closedEver] };
}
