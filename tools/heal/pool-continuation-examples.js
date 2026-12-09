#!/usr/bin/env node
// HEAL/W1-POOL (B-192, B-259): before/after option values on hand-built flop/turn spots. "before" = the pre-HEAL continuation
// (later calls by made-hand strength vs the root read, no update for later bets, no semi-bluffs: opts.oldContinuation), "after" =
// heroView (later bets re-weight the read; calls by chance to win by the river; draws bet when checked to). Same seed, 1500 deals.
//   node tools/heal/pool-continuation-examples.js
import { buildSpot } from './pool-spots-lib.js';
import { brAnswer } from '../../js/postflop/poolbr.js';
const HU = ['f', 'f', 'f', 'f', 'f', 'r2.5', 'f', 'c']; // hero BTN opens, BB calls
export const EXAMPLES = [
  { id: 'B-192', what: '5-way flop, K♥T♠ on A♦Q♦T♣ (third pair + gutshot), checked to him', heroCards: 'Kh Ts', board: 'Ad Qd Tc', street: 'flop', acts: ['c', 'c', 'f', 'f', 'c', 'c', 'f', 'k', 'k', 'k', 'k', 'k'] },
  { id: 'nut flush draw, checked to', what: 'HU flop, A♥5♥ on K♥8♥2♣, BB checks', heroCards: 'Ah 5h', board: 'Kh 8h 2c', street: 'flop', acts: [...HU, 'k'] },
  { id: 'open-ender facing a bet', what: 'HU flop, 9♠8♠ on T♦7♣2♥, BB bets 3 BB', heroCards: '9s 8s', board: 'Td 7c 2h', street: 'flop', acts: [...HU, 'r3'] },
  { id: 'combo draw facing a turn bet', what: 'HU turn, J♥T♥ on Q♥9♠3♥ 2♣, BB bets 5 BB after a checked flop', heroCards: 'Jh Th', board: 'Qh 9s 3h 2c', street: 'turn', acts: [...HU, 'k', 'k', 'r5'] },
  { id: 'gutshot + overcards, 3-way', what: '3-way flop, A♣K♦ on Q♠J♥4♣, checked to him', heroCards: 'Ac Kd', board: 'Qs Jh 4c', street: 'flop', acts: ['f', 'f', 'f', 'f', 'c', 'r2.5', 'f', 'c', 'c', 'k', 'k'] },
  { id: 'flush draw facing a turn bet, 3-way', what: '3-way turn, 7♦6♦ on A♦9♦4♠ K♣, SB bets 3 BB and the cutoff calls', heroCards: '7d 6d', board: 'Ad 9d 4s Kc', street: 'turn', acts: ['f', 'f', 'f', 'f', 'c', 'c', 'c', 'k', 'k', 'k', 'k', 'k', 'r3', 'f', 'c'] },
];
const fmt = (r) => r.options.map(o => `${o.label.replace(/ \(\d+% pot\)/, '')} ${o.bb >= 0 ? '+' : ''}${o.bb.toFixed(1)}`).join(' · ') + ` → pick ${r.pick}`;
if (process.argv[1] && process.argv[1].endsWith('pool-continuation-examples.js')) {
  for (const ex of EXAMPLES) {
    const { spot } = buildSpot({ ...ex, button: 0 });
    const before = brAnswer(spot, { samples: 1500, robust: false, sensitivity: false, oldContinuation: true, seed: 11 });
    const after = brAnswer(spot, { samples: 1500, robust: false, sensitivity: false, seed: 11 });
    console.log(`\n${ex.id}: ${ex.what} (pot ${(spot.pot / spot.bb).toFixed(1)} BB, ${spot.live.length} players)\n  before: ${fmt(before)}\n  after:  ${fmt(after)}`);
  }
}
