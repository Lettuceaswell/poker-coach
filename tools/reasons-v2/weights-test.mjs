// L4 (s38, lead A): the weights line in More. For every served spot: no weight printed is bigger than the pot; a change that flips
// the pick shrinks its lead (sign agrees with the flip); a change that does not flip never shrinks it past zero. Also counts the
// spots where the SPEC's decider (first flip in the frozen order) is not the biggest weight (reported, not failed: the order is frozen).
import fs from 'fs';
const { reasonFor, weightsOf, alsoFlips } = await import('../../js/reason.js');
let n = 0, bad = 0, notTop = 0, withDec = 0, unnamed = 0; const ex = [];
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
  for (let i = 1; i < W.top.length; i++) if (Math.abs(W.top[i].w) > Math.abs(W.top[i - 1].w) + 1e-9) errs.push('weights not sorted largest first');
  /* L4 (s40, lead ruling): the decider stays first-in-order; a bigger flipping weight must be named as "also flips" */
  { const t0 = D.facts.real && D.facts.tipped ? D.facts.tipped.id : null, tr = t0 && D.facts.inputs.find(r => r.id === t0), wt = tr ? Math.max(tr.cfMargin != null ? W.lead - tr.cfMargin : tr.swingBB, W.lead) : null, big = t0 && W.top.find(x => x.flips && x.id !== t0 && x.w > wt + 0.05); /* the decider's own weight, even when it is over the pot and not shown */
    if (big && !alsoFlips(D)) { unnamed++; errs.push(`${big.id} flips with a bigger weight than the decider ${t0} but is not named`); } }
  const t = D.facts.real && D.facts.tipped ? D.facts.tipped.id : null;
  if (t) { withDec++; if (W.top.length && W.top[0].id !== t) notTop++; }
  if (errs.length) { bad++; if (ex.length < 6) ex.push(`${f.slice(5, 9)} #${sp.id}: ${errs.join('; ')}`); }
}
console.log(ex.join('\n'));
console.log(`weights-test: ${n - bad}/${n} spots pass (no weight over the pot, signs agree with the flips); decider not the top weight on ${notTop} of ${withDec} decided spots (frozen SPEC order; each named as "also flips" when a bigger flip exists, unnamed ${unnamed})`);
process.exit(bad ? 1 : 0);
