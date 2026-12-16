// Gauge v11-leaks, claims L2 (naming) and L3 (clean player). Real engine hands, the real answer engine, the real recorder
// (sim-lib.mjs). 17 runs, 8 workers, longest first. The cost is about 10 CPU-minutes a run whatever --samples is (measured: 19 runs = 3 h 17 min CPU, 27 min wall on 8 cores), so the clean player runs 1 seed by default; --clean-seeds 3 was measured twice and passes. Run it as a capped unit and wait with is-active:
//   systemd-run --user --unit=leaks2-types-naming -p CPUQuota=800% --working-directory=$PWD node tools/score/v11-leaks/naming-test.js
//   node tools/score/v11-leaks/naming-test.js --report      (re-judge the saved runs in naming-results.json, seconds)
// Options: --graded 300 (per run)  --seeds 3  --new 40 (chances each new id needs in the window run)  --samples 200  --jobs 8  --clean-seeds 1
// L2: five planted players x 3 seeds, each >= 300 graded postflop decisions, each playing the answer except one fault. A run
//     passes when the top leak (club-post.js topLeak: what the home card shows) is the planted fault's id AND its sentence is
//     the planted fault's: for (a) and (d) the habit's sentence (it must name the habit, not the parent type), for (b) and (c)
//     the new id's own sentence for that action, for (e) (folds every flop/turn bet: the fault IS the whole type) a fold sentence
//     of over-fold, the type's own or a habit's. Need >= 13 of 15.
// L3: a player who always plays the answer, --clean-seeds x 300 graded decisions: no open leak, no open habit, no habit sentence. The
//     new ids are rare (about 1 graded decision in 40 each), so their first windows come from one more run that plays and
//     records the answer at every spot that can be a new type until each has --new chances (sim-lib onlyNew): both read 'fine'.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
const OUT = new URL('./naming-results.json', import.meta.url);
if (!isMainThread) {
  const { playRun } = await import('./sim-lib.mjs');
  parentPort.postMessage(playRun(workerData));
} else {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? +process.argv[i + 1] : d; };
  const GRADED = arg('--graded', 300), SEEDS = arg('--seeds', 3), NEW = arg('--new', 40), SAMPLES = arg('--samples', 200), JOBS = arg('--jobs', 8), CLEAN = arg('--clean-seeds', 1);
  const { PLAYERS, LK } = await import('./sim-lib.mjs');
  let runs;
  if (process.argv.includes('--report')) runs = JSON.parse(fs.readFileSync(OUT, 'utf8')).runs;
  else {
    const jobs = [];
    for (const p of ['a', 'b', 'c', 'd', 'e']) for (let s = 1; s <= SEEDS; s++) jobs.push({ player: p, seed: s, minGraded: GRADED, samples: SAMPLES });
    for (let s = 1; s <= CLEAN; s++) jobs.push({ player: 'clean', seed: 100 + s, minGraded: GRADED, samples: SAMPLES });
    jobs.push({ player: 'clean', seed: 200, minGraded: 0, minNew: NEW, maxHands: 40000, samples: SAMPLES, onlyNew: true });
    jobs.sort((x, y) => (y.onlyNew ? 2 : y.player === 'e' ? 1 : 0) - (x.onlyNew ? 2 : x.player === 'e' ? 1 : 0));   // longest runs first
    runs = []; let next = 0;
    await new Promise((done) => {
      let live = 0;
      const go = () => {
        while (live < JOBS && next < jobs.length) {
          const j = jobs[next++]; live++;
          const w = new Worker(fileURLToPath(import.meta.url), { workerData: j });
          w.on('message', (r) => { runs.push(r); console.log(`  done ${r.player} seed ${r.seed}: ${r.graded} graded in ${r.hands} hands, top ${r.top ? r.top.id + (r.top.habit ? ' / ' + r.top.habit : '') : 'none'}`);
            fs.writeFileSync(OUT, JSON.stringify({ made: new Date().toISOString(), graded: GRADED, samples: SAMPLES, runs }, null, 1)); });
          w.on('error', (e) => { console.log('  worker error', j, e); process.exitCode = 1; });
          w.on('exit', () => { live--; if (next >= jobs.length && !live) done(); else go(); });
        }
      };
      go();
    });
  }
  runs.sort((a, b) => (a.player + a.seed).localeCompare(b.player + b.seed));
  const habitSentences = (LK.HABIT_WORDS ? Object.values(LK.HABIT_WORDS) : []).flatMap(H => Object.values(H.open).flatMap(o => Object.values(o).map(w => w[0])));
  let pass = 0, total = 0, fails = 0; const lines = [];
  const per = {};
  for (const r of runs.filter(x => x.player !== 'clean')) {
    const W = PLAYERS[r.player].want, t = r.top; total++;
    let ok = !!t && t.id === W.id && r.graded >= GRADED, why = !t ? 'no top leak' : t.id !== W.id ? 'top leak is ' + t.id : '';
    if (ok) {
      const idWords = (LK.LEAK_ACT_WORDS[W.id] || {})[W.act], hw = W.habit && W.habit !== 'any' ? LK.HABIT_WORDS[W.habit].open[W.id][W.act][0] : null;
      if (W.habit === 'any') { const hf = Object.values(LK.HABIT_WORDS).map(H => ((H.open[W.id] || {})[W.act] || [])[0]).filter(Boolean); ok = t.words === idWords || hf.includes(t.words); }
      else if (W.habit) ok = t.habit === W.habit && t.words === hw;
      else ok = t.words === idWords;
      if (!ok) why = `sentence is "${t.words}"`;
    }
    if (ok) pass++; (per[r.player] = per[r.player] || [0, 0])[1]++; if (ok) per[r.player][0]++;
    lines.push(`  ${ok ? 'ok  ' : 'MISS'} (${r.player}) ${PLAYERS[r.player].name}, seed ${r.seed}: ${r.graded} graded · top = ${t ? `${t.id}${t.habit ? ' / ' + t.habit : ''} · "${t.words}"` : 'none'}${why ? ' — ' + why : ''}`);
  }
  console.log(lines.join('\n'));
  const l2 = total >= 15 && pass >= 13;
  if (!l2) fails++;
  console.log(`L2 naming: ${pass} of ${total} runs name the planted fault (need 13 of 15): ${l2 ? 'PASS' : 'FAIL'} · per player ${Object.entries(per).map(([k, v]) => `${k} ${v[0]}/${v[1]}`).join(', ')}`);
  const clean = runs.filter(x => x.player === 'clean' && !x.onlyNew), win = runs.find(x => x.onlyNew); let l3 = clean.length >= 1 && !!win;
  for (const r of clean) {
    const open = r.ranked.length, hs = r.top && habitSentences.includes(r.top.words), st = (LK.NEW_IDS || ['club-post-big-hand-check', 'club-post-river-call']).map(id => `${id.replace('club-post-', '')} ${r.ids[id] ? `${r.ids[id].state} (n ${r.ids[id].n}${r.ids[id].oneButton ? `, one button of latest ${r.ids[id].oneButton.n}: fold ${r.ids[id].oneButton.fold} call ${r.ids[id].oneButton.call} bet ${r.ids[id].oneButton.bet}` : ''})` : 'no chance'}`);
    const oh = Object.keys(r.habitsOpen || {}).length, ok = !open && !hs && !oh && r.graded >= GRADED; if (!ok) l3 = false;
    console.log(`  ${ok ? 'ok  ' : 'MISS'} clean player, seed ${r.seed}: ${r.graded} graded in ${r.hands} hands · open leaks ${open} · open habits ${oh} · habit sentence ${hs ? 'yes' : 'no'}`);
  }
  if (win) { const r = win, st = (LK.NEW_IDS || []).map(id => `${id.replace('club-post-', '')} ${r.ids[id] ? `${r.ids[id].state} (n ${r.ids[id].n}, m ${r.ids[id].m}${r.ids[id].oneButton ? `; one button right of latest ${r.ids[id].oneButton.n}: fold ${r.ids[id].oneButton.fold}, call ${r.ids[id].oneButton.call}, bet ${r.ids[id].oneButton.bet}` : ''})` : 'no chance'}`);
    const fine = (LK.NEW_IDS || []).length === 2 && LK.NEW_IDS.every(id => r.ids[id] && r.ids[id].state === 'fine' && r.ids[id].n >= NEW && !r.ids[id].m); if (!fine) l3 = false;
    console.log(`  ${fine ? 'ok  ' : 'MISS'} new ids' first windows (answer played at every new-type spot, ${r.graded} graded in ${r.hands} hands): ${st.join(' · ')}`); }
  if (!l3) fails++;
  console.log(`L3 clean player: ${l3 ? 'PASS' : 'FAIL'}`);
  console.log(`naming-test: ${fails ? 'FAIL' : 'PASS'} (L2 ${pass}/${total}, L3 ${l3 ? 'pass' : 'fail'})`);
  process.exit(fails ? 1 : 0);
}
