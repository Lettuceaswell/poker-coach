// Fresh rated spots from harvest files (tools/build-club-drills.js --out ...) into the two rated sets. Old spots are never touched.
//   node tools/grow-rated.mjs --from a.json,b.json [--weeks 16] [--jobs 13] [--dry]
// Kept: a clear answer (js/strata.js isClear) whose kind of play stays best when players fold or call more than most (the D21 check, the same call as
// tools/mark-rated-dep.mjs), and a hand on a board neither set holds yet. Tests (data/checkup-spots.json) are held out: a spot goes there or
// to the drills, never both, dealt by the right button. Tests get enough of each button for
// --weeks weekly tests (never more than TEST_MAX of the new ones), spread over the leaks. A rated day and a test use fold / call / bet .3 each and
// check .1 (js/strata.js), so drills beyond SPARE x the scarcest button are dropped, keeping the leaks with the fewest spots.
// Then run: heal/bake-reasons.js, reasons-v2/withhold-shallow.mjs, mark-rated-dep.mjs, rate-spots.js, heal/rebuild-all-data.js --check.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { fork } from 'child_process';
import { MODEL } from '../js/model.js'; import { stratumOf, isClear, isFirm, STRATA } from '../js/strata.js';
const SELF = fileURLToPath(import.meta.url), ROOT = path.resolve(path.dirname(SELF), '..'), TEST_MAX = 0.45, SPARE = 1.2, TEST_N = 20;
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; }, fam = (k) => String(k).split(':')[0];
if (process.argv[2] === 'worker') {
  const { brAnswer } = await import('../js/postflop/poolbr.js');
  process.on('message', ({ i, s }) => { const r = brAnswer(s._spot, { seed: s.seed ?? 7, samples: 600, depCheck: true, sensitivity: false, flips: false }); process.send({ i, firm: !(r.robust && r.robust.dep) && fam(r.pick) === fam(s.pick) }); });
} else {
  const DR = path.join(ROOT, 'data/postflop-club-drills.json'), CU = path.join(ROOT, 'data/checkup-spots.json');
  const D = JSON.parse(fs.readFileSync(DR)), C = JSON.parse(fs.readFileSync(CU)), key = (s) => s.hand.slice().sort().join('') + '|' + s.board.join(''), have = new Set([...D.spots, ...C.spots].map(key)), seeds = new Set([...D.spots, ...C.spots].map(s => s.seed + s.street));
  const files = arg('--from', '').split(',').filter(Boolean), all = [], count = { read: 0, close: 0, dup: 0, soft: 0, spare: 0 };
  for (const f of files) { const x = JSON.parse(fs.readFileSync(f)); if (x.model !== MODEL) throw new Error(`${f}: built for ${x.model}, the app is ${MODEL}`);
    for (const s of x.spots) { count.read++; if (!isClear(s)) { count.close++; continue; } const k = key(s); if (have.has(k) || seeds.has(s.seed + s.street)) { count.dup++; continue; } have.add(k); seeds.add(s.seed + s.street); all.push(s); } }
  const memo = arg('--memo', null), known = memo && fs.existsSync(memo) ? JSON.parse(fs.readFileSync(memo)) : {}; // --memo f: the slow check, kept between runs
  const firm = all.map(s => known[s.seed + s.street]); let k = 0;
  await Promise.all(Array.from({ length: +arg('--jobs', 13) }, () => new Promise((res) => { const w = fork(SELF, ['worker']), go = () => { while (k < all.length && firm[k] != null) k++; if (k < all.length) { const i = k++; w.send({ i, s: all[i] }); } else { w.kill(); res(); } }; w.on('message', m => { firm[m.i] = m.firm; go(); }); go(); })));
  if (memo) fs.writeFileSync(memo, JSON.stringify(Object.assign(known, Object.fromEntries(all.map((s, i) => [s.seed + s.street, firm[i]])))));
  const keep = all.filter((s, i) => firm[i]), test = [], K = Object.keys(STRATA); let drill = []; count.soft = all.length - keep.length;
  const dHand = new Set(D.spots.map(s => s.seed)), cHand = new Set(C.spots.map(s => s.seed)); // one hand's streets never sit on both sides
  const nOf = (xs, st) => xs.filter(s => isFirm(s) && stratumOf(s) === st).length;
  // take n of xs, always from the leak that has the fewest rated spots so far (base)
  const spread = (xs, n, base) => { const c = {}, left = xs.slice(), out = []; for (const s of base) if (isFirm(s)) c[s.leak] = (c[s.leak] || 0) + 1;
    while (out.length < n && left.length) { let b = 0; for (let i = 1; i < left.length; i++) if ((c[left[i].leak] || 0) < (c[left[b].leak] || 0)) b = i; const s = left.splice(b, 1)[0]; c[s.leak] = (c[s.leak] || 0) + 1; out.push(s); } return out; };
  for (const st of K) { const xs = keep.filter(s => stratumOf(s) === st), n = Math.max(0, Math.min(Math.round(TEST_MAX * xs.length), Math.round(STRATA[st] * TEST_N * +arg('--weeks', 16)) - nOf(C.spots, st)));
    const t = new Set(spread(xs.filter(s => !dHand.has(s.seed)), n, [...C.spots, ...test])); test.push(...t); drill.push(...xs.filter(s => !t.has(s))); }
  for (const s of test) cHand.add(s.seed); drill = drill.filter(s => !cHand.has(s.seed));
  const rare = Math.min(nOf([...D.spots, ...drill], 'call'), nOf([...D.spots, ...drill], 'agg')) / 0.3;
  for (const st of K) { const xs = drill.filter(s => stratumOf(s) === st), rest = drill.filter(s => stratumOf(s) !== st), t = spread(xs, Math.max(0, Math.round(SPARE * rare * STRATA[st]) - nOf(D.spots, st)), [...D.spots, ...rest]); count.spare += xs.length - t.length; drill = rest.concat(t); }
  const by = (xs, f) => { const o = {}; for (const x of xs) o[f(x)] = (o[f(x)] || 0) + 1; return o; };
  for (const [name, F, file, add] of [['tests', C, CU, test], ['drills', D, DR, drill]]) {
    const was = F.spots.filter(isFirm), now = was.concat(add);
    console.log(`${name}: rated ${was.length} -> ${now.length}`, JSON.stringify(by(now, stratumOf)), JSON.stringify(by(now, s => s.leak.slice(10))));
    if (process.argv.includes('--dry')) continue;
    let id = Math.max(...F.spots.map(s => s.id)); for (const s of add) F.spots.push({ ...s, id: ++id });
    const n = F.spots.length, frac = (f) => +(100 * F.spots.filter(f).length / n).toFixed(1);
    F.stats = { n, flop: frac(s => s.street === 'flop'), turn: frac(s => s.street === 'turn'), river: frac(s => s.street === 'river'), multiway: frac(s => s.nPlayers >= 3), close: frac(s => s.close), byLeak: { ...Object.fromEntries(Object.keys(F.stats.byLeak).map(i => [i, 0])), ...by(F.spots, s => s.leak) } };
    F.built = new Date().toISOString().slice(0, 10); F.command += ` && node tools/grow-rated.mjs (+${add.length}: ${files.map(f => path.basename(f)).join(', ')})`;
    fs.writeFileSync(file, JSON.stringify(F));
  }
  console.log(JSON.stringify({ ...count, kept: keep.length, tests: test.length, drills: drill.length }));
}
