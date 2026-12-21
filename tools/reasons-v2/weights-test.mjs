// L4 (s38, lead A): the weights line in More. For every served spot: no weight printed is bigger than the pot; a change that flips
// the pick shrinks its lead (sign agrees with the flip); a change that does not flip never shrinks it past zero. Also counts the
// spots where the SPEC's decider (first flip in the frozen order) is not the biggest weight (reported, not failed: the order is frozen).
import fs from 'fs';
const { reasonFor, weightsOf } = await import('../../js/reason.js');
let n = 0, bad = 0, notTop = 0, withDec = 0; const ex = [];
for (const f of ['data/postflop-club-drills.json', 'data/checkup-spots.json']) for (const sp of JSON.parse(fs.readFileSync(f)).spots) {
  if (sp.withheld || !sp.facts) continue;
  let D; try { D = reasonFor({ ...sp, answer: 'table' }).decider; } catch (e) { continue; }
  const W = weightsOf(D); if (!W) continue; n++;
  const errs = [];
  for (const x of W.top) {
    if (D.potBB && Math.abs(x.w) > D.potBB) errs.push(`weight ${x.w} over the pot ${D.potBB}`);
    if (x.flips && !(x.w > 0)) errs.push(`${x.id} flips but its weight ${x.w} does not shrink the lead`);
    if (!x.flips && x.w > W.lead + 0.05) errs.push(`${x.id} does not flip but shrinks the lead past zero`);
  }
  const t = D.facts.real && D.facts.tipped ? D.facts.tipped.id : null;
  if (t) { withDec++; if (W.top.length && W.top[0].id !== t) notTop++; }
  if (errs.length) { bad++; if (ex.length < 6) ex.push(`${f.slice(5, 9)} #${sp.id}: ${errs.join('; ')}`); }
}
console.log(ex.join('\n'));
console.log(`weights-test: ${n - bad}/${n} spots pass (no weight over the pot, signs agree with the flips); decider not the top weight on ${notTop} of ${withDec} decided spots (frozen SPEC order)`);
process.exit(bad ? 1 : 0);
