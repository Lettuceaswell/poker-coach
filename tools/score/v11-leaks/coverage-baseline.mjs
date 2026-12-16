// Scratch measure: which leak type does each hero postflop decision book to at a simulated ClubWPT table?
const R = new URL('../../../js/', import.meta.url).href;
const { Game } = await import(R + 'engine.js');
const { makeBot, decide } = await import(R + 'bots.js');
const { spotFromGame } = await import(R + 'postflop/poolbr.js');
const { leakOfPost, handClassOf, OTHER } = await import(R + 'club-post-leaks.js');
function mulberry32(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const HANDS = +process.argv[2] || 20000, n = {}, w = {}, other = {}, otherW = {};
let tot = 0, totW = 0, hands = 0, sawFlop = 0;
for (let h = 0; h < HANDS; h++) {
  const rng = mulberry32(7700000 + h);
  const g = new Game({ sb: 5, bb: 10, rng, rake: { pct: 0.05, capBB: 6 } });
  const taken = new Set();
  for (let i = 0; i < 8; i++) g.addPlayer({ ...makeBot(taken, rng, { pool: 'clubwpt' }), stack: 1000, isHero: i === 0 });
  g.startHand(); hands++;
  let guard = 0, flop = false;
  while (!g.handOver && guard++ < 250) {
    const s = g.toAct;
    if (s === 0 && g.street !== 'preflop') {
      flop = true;
      const spot = spotFromGame(g, 0), opp = spot.live.filter(x => x !== 0);
      const ag = [...g.history].reverse().find(x => x.street === g.street && x.type === 'raise' && x.seat !== 0);
      const post = {}; for (const o of opp) post[o] = { [g.players[o].persona]: 1 };
      const facing = spot.toCall > 0, hc = handClassOf(spot.hero, spot.board);
      const rec = { street: spot.street, facing, need: facing ? spot.toCall / (spot.pot + spot.toCall) : null, players: opp.length + 1, hero: spot.hero, board: spot.board,
        br: { pick: 'x', posterior: post, bettor: ag ? ag.seat : null, live: opp } };
      let id = leakOfPost(rec) || OTHER;
      if (id === 'club-post-over-fold') id = 'flop/turn facing a bet (light-call + over-fold)';
      const pw = (spot.pot + spot.toCall) / 10; // BB in the middle = rough money at stake
      n[id] = (n[id] || 0) + 1; w[id] = (w[id] || 0) + pw; tot++; totW += pw;
      if (id === OTHER) {
        const raised = facing && g.history.filter(x => x.street === g.street && x.type === 'raise').length >= 2;
        const heroBet = g.history.some(x => x.street === g.street && x.type === 'raise' && x.seat === 0);
        const k = `${spot.street} | ${facing ? (heroBet ? 'facing a raise of his bet' : raised ? 'facing a raise' : 'facing a bet') : 'no bet'} | ${opp.length + 1 >= 3 ? 'multiway' : 'heads-up'} | ${hc}`;
        other[k] = (other[k] || 0) + 1; otherW[k] = (otherW[k] || 0) + pw;
      }
    }
    const d = decide(g, s, rng); g.act(d.type, d.to);
  }
  if (flop) sawFlop++;
}
const pct = (a, b) => (100 * a / b).toFixed(1).padStart(5) + '%';
console.log(`hands ${hands}, hero saw a postflop decision in ${sawFlop}, postflop decisions ${tot}`);
console.log('\nshare of decisions | share of pot-weighted decisions | type');
for (const id of Object.keys(n).sort((a, b) => w[b] - w[a])) console.log(pct(n[id], tot), pct(w[id], totW), id);
console.log('\nInside "other" (share of ALL decisions | pot-weighted share of ALL):');
for (const k of Object.keys(other).sort((a, b) => otherW[b] - otherW[a]).slice(0, 22)) console.log(pct(other[k], tot), pct(otherW[k], totW), k);
