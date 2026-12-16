// Gauge v11-leaks, claim L1 (coverage). Same seeds and method as coverage-baseline.mjs (20,000 seeded hands at the ClubWPT 8-max
// bot table, a bot in hero's seat, true bot types as the read, each decision weighted by the BB in the middle), but the bucket
// is habitOf(rec) || id. The two fields the new habits read (raised, behind) are taken from the game the way app.js enrichCtx does.
//   node tools/score/v11-leaks/coverage.mjs [hands=20000]      exit 0/1
// PASS: no bucket holds more than 30% of decisions by pot (baseline 49.7%), and decisions with neither a named id nor a habit
// ("other spots" with no habit) hold at most 12% by pot (baseline 19.6%).
const R = new URL('../../../js/', import.meta.url).href;
const { Game } = await import(R + 'engine.js');
const { makeBot, decide } = await import(R + 'bots.js');
const { spotFromGame } = await import(R + 'postflop/poolbr.js');
const L = await import(R + 'club-post-leaks.js');
const { leakOfPost, handClassOf, OTHER } = L;
const habitOf = L.habitOf || (() => null); // origin/main has no habits: the same script then prints the baseline and fails
function mulberry32(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const HANDS = +process.argv[2] || 20000, n = {}, w = {}, rest = {};
let tot = 0, totW = 0;
for (let h = 0; h < HANDS; h++) {
  const rng = mulberry32(7700000 + h);
  const g = new Game({ sb: 5, bb: 10, rng, rake: { pct: 0.05, capBB: 6 } });
  const taken = new Set();
  for (let i = 0; i < 8; i++) g.addPlayer({ ...makeBot(taken, rng, { pool: 'clubwpt' }), stack: 1000, isHero: i === 0 });
  g.startHand();
  let guard = 0;
  while (!g.handOver && guard++ < 250) {
    const s = g.toAct;
    if (s === 0 && g.street !== 'preflop') {
      const spot = spotFromGame(g, 0), opp = spot.live.filter(x => x !== 0);
      const ag = [...g.history].reverse().find(x => x.street === g.street && x.type === 'raise' && x.seat !== 0);
      const post = {}; for (const o of opp) post[o] = { [g.players[o].persona]: 1 };
      const facing = spot.toCall > 0;
      const rec = { street: spot.street, facing, need: facing ? spot.toCall / (spot.pot + spot.toCall) : null, players: opp.length + 1, hero: spot.hero, board: spot.board,
        raised: !!ag && g.history.some(x => x.street === g.street && x.type === 'raise' && x.seat === 0), behind: [...g.needs].filter(i => i !== 0 && opp.includes(i)).length,
        br: { pick: 'x', posterior: post, bettor: ag ? ag.seat : null, live: opp } };
      const id = leakOfPost(rec) || OTHER, hb = habitOf(rec);
      // light-call and over-fold are one type here, as in the baseline (the answer splits them; this measure has no answer)
      const k = hb ? 'habit: ' + hb : id === 'club-post-over-fold' || id === 'club-post-light-call' ? 'flop/turn facing a bet, no habit' : id;
      const pw = (spot.pot + spot.toCall) / 10;
      n[k] = (n[k] || 0) + 1; w[k] = (w[k] || 0) + pw; tot++; totW += pw;
      if (id === OTHER && !hb) { const rk = `${spot.street} | ${facing ? 'facing a bet' : 'no bet'} | ${opp.length + 1 >= 3 ? 'multiway' : 'heads-up'} | ${handClassOf(spot.hero, spot.board)}`; rest[rk] = (rest[rk] || 0) + pw; }
    }
    const d = decide(g, s, rng); g.act(d.type, d.to);
  }
}
const pct = (a, b) => (100 * a / b).toFixed(1).padStart(5) + '%';
console.log(`hands ${HANDS}, postflop decisions ${tot}\n\nshare of decisions | share by pot | bucket (habit, else id)`);
const ks = Object.keys(n).sort((a, b) => w[b] - w[a]);
for (const k of ks) console.log(pct(n[k], tot), pct(w[k], totW), k);
console.log('\nWhat is left in "other spots" (share of ALL by pot):');
for (const k of Object.keys(rest).sort((a, b) => rest[b] - rest[a]).slice(0, 10)) console.log(pct(rest[k], totW), k);
const max = ks[0], maxP = 100 * w[max] / totW, un = 100 * (w[OTHER] || 0) / totW;
const ok = maxP <= 30 && un <= 12;
console.log(`\ncoverage: ${ok ? 'PASS' : 'FAIL'}  biggest bucket ${maxP.toFixed(1)}% by pot (${max}; limit 30%, baseline 49.7%) · no id and no habit ${un.toFixed(1)}% by pot (limit 12%, baseline 19.6%)`);
process.exit(ok ? 0 : 1);
