// HEAL W2-DECIDER audit: every read-type boundary teachableFlip case 4 drops, with its spot, over seeded table decisions.
// node tools/heal/dropped-dump.js [--n 600] [--out heal/W2-DECIDER/dropped.json]
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { reasonFor } from '../../js/reason.js';
import { loadRules } from '../../js/rules.js';
import { brAnswer } from '../../js/postflop/poolbr.js';
import { seededDecision, spotFromGame } from '../run8-br-lib.js';
await loadRules();
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '../..');
const argv = process.argv, arg = (k, d) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : d; };
const N = +arg('--n', 600), out = path.join(root, arg('--out', 'heal/W2-DECIDER/dropped.json'));
const O = { seed: 7, samples: 48, timeBudgetMs: 60000 };
const rows = []; let n = 0, readFlips = 0;
for (let seed = 70000; n < N && seed < 90000; seed++) {
  const d = seededDecision(seed, { seats: [2, 3, 4, 6, 8][seed % 5], street: ['flop', 'turn', 'river'][seed % 3] }); if (!d) continue;
  const sp = spotFromGame(d.game, d.hero);
  let res; try { res = brAnswer(sp, O); } catch (e) { continue; }
  n++;
  const bb = sp.bb, H = (sp.history || []).filter(a => a.street === sp.street && a.type === 'raise' && a.seat !== sp.heroSeat);
  const sd = { street: sp.street, hero: sp.hero, board: sp.board, pot: sp.pot / bb, toCall: sp.toCall / bb, nPlayers: sp.live.length, options: res.options, pick: res.pick,
    reads: res.reads, bettor: H.length ? H[H.length - 1].seat : null, win: res.win, price: res.price, flips: res.flips, readSensitive: res.readSensitive, provenance: res.provenance, answer: 'table' };
  const r = reasonFor(sd), D = r.decider;
  const all = [...(D.flipRejected || []), ...(D.flip && D.flip.cue === 'read' ? [{ ...D.flip, fault: 0 }] : [])].filter(c => c.cue === 'read');
  for (const c of all) {
    readFlips++;
    const fr = (sd.reads || []).find(x => x.seat === c.seat);
    rows.push({ seed, fault: c.fault, street: D.street, hero: sd.hero.join(' '), board: sd.board.join(' '), players: D.players, hand: D.hand.name, cls: D.hand.strength,
      facing: D.facing ? `${sd.toCall.toFixed(1)} BB into ${(sd.pot - sd.toCall).toFixed(1)} (${D.faceFrac.toFixed(2)} pot)` : 'checked to him',
      win: D.win != null ? +D.win.toFixed(2) : null, pick: D.pick.key, flipTo: c.to, arch: c.arch,
      read: D.read ? `${D.read.pos} ${D.read.arch} ${D.read.p}${D.read.arch2 ? ` / ${D.read.arch2} ${D.read.p2}` : ''}` : null,
      flipSeatRead: fr ? `${fr.pos} ${fr.arch} ${fr.p}${fr.arch2 ? ` / ${fr.arch2} ${fr.p2}` : ''}` : null, sameSeat: !!(D.read && fr && D.read.seat === fr.seat),
      line: r.line, next: r.next, cand: `unless ${c.when} (then ${c.to})` });
  }
}
fs.writeFileSync(out, JSON.stringify(rows, null, 1));
const by = {}; for (const x of rows) by[x.fault] = (by[x.fault] || 0) + 1;
console.log(`seeded ${n}; read boundaries ${readFlips}; by fault ${JSON.stringify(by)} -> ${path.relative(root, out)}`);
