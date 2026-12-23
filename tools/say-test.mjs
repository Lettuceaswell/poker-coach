// Every sentence the coach can say, for every stored spot and every answer, checked against the stored numbers (js/say.js).
//   node tools/say-test.mjs [--print 12]
import fs from 'fs';
import { coachSay } from '../js/say.js'; import { gradeOptions } from '../js/br-view.js'; import { famOf } from '../js/decider.js'; import { framesOf, hasHand, streetsOf } from '../js/felt.js';
const rd = (f) => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url))).spots;
const all = [...rd('postflop-club-drills.json'), ...rd('checkup-spots.json')], P = +(process.argv[process.argv.indexOf('--print') + 1]) || 0;
let fail = 0, n = 0; const by = {}, len = [], bad = (m, s) => { fail++; if (fail < 15) console.log('FAIL', m, 'spot', s.id); };
const show = [];
for (const s of all) {
  if (!hasHand(s)) { bad('no hand', s); continue; }
  const fr = framesOf(s), L = fr[fr.length - 1];
  if (Math.abs(L.pot - s.pot) > 0.06) bad(`pot ${L.pot} != ${s.pot}`, s);
  const live = s._spot.nSeats - L.folded.length; if (live !== s.nPlayers) bad(`players ${live} != ${s.nPlayers}`, s);
  if (L.nBoard !== s.board.length) bad('board', s);
  const top = Math.max(0, ...Object.values(L.bets)), owe = top - (L.bets[s._spot.heroSeat] || 0); if (Math.abs(Math.min(owe, s._spot.stacks[s._spot.heroSeat]) - s.toCall) > 0.06) bad(`to call ${owe} != ${s.toCall}`, s);
  if (streetsOf(s, fr).length !== { flop: 2, turn: 3, river: 4 }[s.street]) bad('streets', s);
  const F = s.facts; if (!F) continue; const pk = s.opts.find(o => o.key === s.pick);
  for (const o of s.opts) {
    const g = gradeOptions(pk, o, undefined, { street: s.street, facts: F });
    const r = coachSay({ F, facing: s.toCall > 0, street: s.street, pickKey: s.pick, chosenKey: o.key, tier: g.tier, loss: g.lossBB || 0, pot: s.pot }), t = `${r.title}. ${r.why}`; n++;
    const k = `${g.tier}:${r.by}`; by[k] = (by[k] || 0) + 1; len.push(r.why.length);
    if (/NaN|undefined|null/.test(t + r.next)) bad('junk ' + t, s);
    if (g.tier === 'mistake' && /fine|about even|no points/i.test(t)) bad('a miss called fine: ' + t, s);
    if (g.tier === 'mistake' && g.lossBB > 1 && !r.cost) bad('no cost', s);
    const m = /You win (\d+)% of the time (?:here\. You need|and only need) (\d+)%/.exec(r.why), pf = famOf(s.pick);
    if (m && (pf === 'f') !== (+m[1] < +m[2])) bad('price argues against the pick: ' + t, s);
    if (/only (?!about.*charge).*worse than yours/i.test(r.why) && pf === 'r') bad('callers argue against the pick', s);
    if (r.next && F.close) bad('a change line on a close spot', s);
    if (P && g.tier === 'mistake') show.push(`${s.toCall > 0 ? 'facing' : 'to him'} ${s.street} | ${r.title} ${r.cost} | ${r.why} | ${r.next}`);
  }
}
const miss = Object.entries(by).filter(([k]) => k.startsWith('mistake')), tot = miss.reduce((a, x) => a + x[1], 0), gen = by['mistake:value'] || 0;
console.log(`${all.length} spots, ${n} answers`, by, `longest ${Math.max(...len)} chars`); console.log(`misses backed by a number: ${tot - gen}/${tot} (${(100 * (tot - gen) / tot).toFixed(1)}%)`);
for (let i = 0; i < P; i++) console.log(show[Math.floor(i * show.length / P)]);
if ((tot - gen) / tot < 0.9) { console.log('FAIL under 90% backed'); fail++; }
console.log(fail ? `${fail} FAIL` : 'all ok'); process.exit(fail ? 1 : 0);
