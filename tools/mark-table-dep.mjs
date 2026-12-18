// E013 follow-up (ROADMAP A, PROOF): mark the Ladder spots whose "vs this table" pick changes if the pool calls, folds, bets or
// bluffs about 30% more or less than the model says (research/optimal/experiments/e013-model-risk). Each gets
//   tableDep: { if, alt, from, firm, bb, model }   the read that flips it (plain words), the play that wins then, E013's pick, the worst BB
//   watch:    "If players here fold more than most, raising pays more than folding."
// The Ladder teaches these as reads: never in a checkpoint, a test-out or the worked example, and the read's play is amber, not red.
//   node tools/mark-table-dep.mjs [--check]     (writes data/club-post-items.json in place; --check exits 1 if it would change)
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const E = path.join(ROOT, 'research/optimal/experiments/e013-model-risk');
const fam = (k) => String(k).split(':')[0];
// the one-at-a-time model -> the read in words he knows (stick = how lightly they call; foldbar = how soon they give up)
export const READ = {
  'stick x0.7': 'fold more than most', 'foldbar x1.3': 'fold more than most',
  'stick x1.3': 'call more than most', 'foldbar x0.7': 'call more than most',
  'aggr x0.7': 'bet and raise less than most', 'aggr x1.3': 'bet and raise more than most',
  'bluff x0.7': 'bluff less than most', 'bluff x1.3': 'bluff more than most',
  'noise x0.7': 'play closer to their cards than most', 'noise x1.3': 'play more at random than most',
  'mwk x0.7': 'play big pots as boldly as small ones', 'mwk x1.3': 'get careful in pots with three or more players',
  'rraise x0.7': 'raise the river more than most', 'rraise x1.3': 'raise the river less than most',
};
const ING = { fold: 'folding', check: 'checking', call: 'calling', bet: 'betting', raise: 'raising' };
export const watchLine = (d, pick) => d.firm ? `If players here ${d.if}, ${ING[d.alt]} pays more than ${ING[fam(pick)]}.`
  : `Not firm: a newer count picks ${ING[d.from]} here. If players here ${d.if}, ${ING[d.alt]} pays more.`;

// -> Map id -> tableDep, from the frozen E013 results: the one-at-a-time model under which another kind of play beats E013's own
// pick by the most names the read. `firm` is false when the app's baked pick (picks[id]) and E013's 600-sample baseline already
// disagree (12 of the 40): there the answer is not firm even at the modelled table.
export function tableDeps(picks) {
  const rows = fs.readFileSync(path.join(E, 'results.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l));
  const models = JSON.parse(fs.readFileSync(path.join(E, 'models.json'), 'utf8'));
  const frag = JSON.parse(fs.readFileSync(path.join(E, 'summary.json'), 'utf8')).fragile_spots;
  const by = {}; for (const r of rows) (by[r.m] ||= {})[r.i] = r;
  const idx = Object.fromEntries(Object.values(by[0]).map(r => [r.id, r.i]));
  const out = new Map();
  for (const [id, pick, worst, flips] of frag) {
    if (picks[id] == null) throw new Error('fragile spot not in the items: ' + id);
    const i = idx[id]; let top = null;
    models.forEach((M, m) => {
      if (!flips.includes(M.name)) return;
      const o = by[m][i].opts, best = o.reduce((a, b) => (b.bb > a.bb ? b : a));
      const reg = best.bb - Math.max(...o.filter(x => fam(x.key) === fam(pick)).map(x => x.bb));
      if (!top || reg > top.reg) top = { reg, model: M.name, alt: fam(best.key) };
    });
    if (!top || !READ[top.model]) throw new Error('no read for ' + id);
    out.set(id, { if: READ[top.model], alt: top.alt, from: fam(pick), firm: fam(pick) === fam(picks[id]), bb: Math.round(worst * 10) / 10, model: top.model });
  }
  return out;
}
// mutates spots: sets tableDep + watch on the fragile ones, clears them elsewhere; -> number marked
export function markTableDep(spots) {
  const deps = tableDeps(Object.fromEntries(spots.map(s => [s.id, s.pick]))); let n = 0;
  const e013 = new Set(fs.readFileSync(path.join(E, 'results.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l).id));
  for (const s of spots) {
    delete s.tableDep; delete s.watch;
    // E015: a spot E013 never ran (new since 2026-12-17) takes the engine's own check, stored by the build as engineDep
    const e = !e013.has(s.id) && s.engineDep ? { if: s.engineDep.if, alt: s.engineDep.alt, from: fam(s.pick), firm: true, bb: s.engineDep.bb, model: 'engine ' + s.engineDep.pool } : null;
    const d = deps.get(s.id) || e; if (!d) continue;
    s.tableDep = d; s.watch = watchLine(d, s.pick); n++;
  }
  return n;
}

if (import.meta.url === 'file://' + process.argv[1]) {
  const f = path.join(ROOT, 'data/club-post-items.json'), before = fs.readFileSync(f, 'utf8'), j = JSON.parse(before);
  const n = markTableDep(j.spots), after = JSON.stringify(j, null, 1) + '\n';
  console.log(`marked ${n} spots "depends on the table"`);
  if (process.argv.includes('--check')) { if (after !== before) { console.error('club-post-items.json is not marked; run node tools/mark-table-dep.mjs'); process.exit(1); } }
  else fs.writeFileSync(f, after);
}
