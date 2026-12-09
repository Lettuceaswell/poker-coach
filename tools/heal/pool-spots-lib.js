// HEAL/W1-POOL: hand-built ClubWPT spots for tests and NOTES examples. Real engine; actions scripted in table order; hero = seat 0.
import { Game } from '../../js/engine.js';
import { makeBot } from '../../js/bots.js';
import { spotFromGame } from '../../js/postflop/poolbr.js';
import { RANKS, SUITS } from '../../js/cards.js';
export const card = (s) => RANKS.indexOf(s[0]) * 4 + SUITS.indexOf(s[1]);
export const cards = (s) => s.trim().split(/\s+/).map(card);
// acts: array of 'f' | 'c' | 'k' | 'r<BB>' for every non-hero action in order until hero acts at `street` (hero's own earlier
// actions also come from the list). heroCards 'Kh Ts', board 'Ad Qd Tc' (as many cards as the street shows).
export function buildSpot({ heroCards, board, street = 'flop', acts, seats = 8, button = 7, reads = {}, seed = 1 }) {
  let s = seed; const rng = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const g = new Game({ sb: 5, bb: 10, rng, rake: { pct: 0.05, capBB: 8 } });
  const taken = new Set();
  for (let i = 0; i < seats; i++) g.addPlayer({ ...makeBot(taken, rng, { pool: 'clubwpt' }), stack: 1000, isHero: i === 0, isBot: i !== 0 });
  g.button = button - 1;
  g.startHand();
  const hc = cards(heroCards), bd = cards(board);
  const used = new Set([...hc, ...bd]);
  const rest = []; for (let c = 0; c < 52; c++) if (!used.has(c)) rest.push(c);
  g.players.forEach((p, i) => { p.cards = i === 0 ? hc.slice() : [rest.pop(), rest.pop()]; });
  g.deck = rest.slice(0, 20).concat(bd.slice().reverse().flatMap((c, k) => (k === bd.length - 3 ? [c] : [c])));
  const q = acts.slice();
  let guard = 0;
  while (!g.handOver && guard++ < 100) {
    if (g.street === street && g.toAct === 0) break;
    const a = q.shift(); if (a == null) throw new Error('ran out of actions at ' + g.street);
    if (a === 'f') g.act('fold'); else if (a === 'c' || a === 'k') g.act(g.legal().canCheck ? 'check' : 'call');
    else g.act('raise', Math.round(parseFloat(a.slice(1)) * g.bb));
  }
  g.board = bd.slice(0, street === 'flop' ? 3 : street === 'turn' ? 4 : 5);
  return { game: g, spot: spotFromGame(g, 0, { reads }) };
}
