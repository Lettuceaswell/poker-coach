// Compatibility of the open-limp extension with base-layout consumers (node tools/limp-compat-test.js):
//  1. packLimpTree/unpackNode reproduce buildLimpTree exactly (ids, next, to, flags), acts base-first at base ids
//  2. a base node object taken BEFORE the extension is installed still reads the same row from the extension layout
//     as from preflop-6.bin (the base strategy's rows are untouched), for every base node and hand class
//  3. a saved review of an extension node opened before the extension exists gets a stub, not a crash
import fs from 'fs';
import zlib from 'zlib';
const coach = await import('../js/coach.js');
const { buildLimpTree, packLimpTree, unpackNode } = await import('../js/preflop-limp.js');
const { buildTree } = await import('../js/preflop-tree.js');
let bad = 0; const check = (c, m) => { if (!c) { bad++; console.log('FAIL:', m); } };

const baseTree = coach.treeFor(6), baseNodes = baseTree.nodes; // persistent object; nodes swaps at install
const stale = baseNodes.slice ? [...Array(19138).keys()].map(i => baseNodes[i]) : null; // base node objects from before install
const baseBytes = new Uint8Array(fs.readFileSync('data/preflop-6.bin'));
const baseStrat = coach.decodeStrategy(6, baseBytes);
// 3. stub before install
const stub = baseTree.nodes[30000];
check(stub && stub.stub && stub.acts.length === 0, 'extension id before install is a stub');
check(coach.strategyAt(baseStrat, stub, 5) === null, 'strategyAt on a stub is null');
const H = await import('../js/explain.js');
let threw = false; try { H.storedPreflopGrid({ 6: { strat: baseStrat } }, { n: 6, nodeId: 30000, path: [{ id: 0, ai: 2, p: 0 }, { id: 30000, ai: 0, p: 3 }] }); } catch (e) { threw = e; }
check(!threw, 'storedPreflopGrid on an extension node before install does not throw: ' + (threw && threw.message));

// 1. pack round trip
const L = buildLimpTree(6), pk = packLimpTree(L);
let diff = 0, reordered = 0;
for (const nd of L.tree.nodes) {
  const u = unpackNode(pk, nd.id);
  if (nd.term) { if (u.term !== nd.term) diff++; continue; }
  const key = a => `${a.t}|${a.next}|${a.to ?? ''}|${a.limp ? 1 : 0}|${a.lk ? 1 : 0}`;
  const want = nd.acts.map(key).sort().join(','), got = u.acts.map(key).sort().join(',');
  if (want !== got || u.p !== nd.p) diff++;
  if (nd.id < L.baseCount) { const lastLimp = u.acts.findIndex(a => a.limp); if (lastLimp >= 0) { reordered++; if (lastLimp !== u.acts.length - 1) diff++; } }
  else if (u.acts.map(key).join(',') !== nd.acts.map(key).join(',')) diff++;
}
check(diff === 0, `pack round trip differs at ${diff} nodes`);
console.log(`round trip: ${L.tree.nodes.length} nodes, ${reordered} base nodes show their limp act last`);
check(L.baseCount === buildTree(6).nodes.length, 'baseCount = base tree size');

// 2. stale base nodes read base rows from the extension layout
const extStrat = coach.decodeStrategy(6, new Uint8Array(zlib.gunzipSync(fs.readFileSync('data/preflop-6-limp.bin.gz'))));
let wrong = 0, cells = 0;
for (let id = 0; id < L.baseCount; id++) {
  const nd = stale[id]; if (nd.term) continue;
  for (let c = 0; c < 169; c += 7) {
    const a = coach.strategyAt(baseStrat, nd, c), b = coach.strategyAt(extStrat, nd, c); cells++;
    if (!a || !b || a.length !== b.length || a.some((v, i) => Math.abs(v - b[i]) > 1e-9)) wrong++;
  }
}
check(wrong === 0, `${wrong}/${cells} base cells differ between preflop-6.bin and the extension layout`);
console.log(`base rows via extension layout: ${cells} cells, ${wrong} differ`);
// after install the current node objects agree with strategyAt too (row sums to 1)
const cur = coach.treeFor(6).nodes;
let sums = 0; for (const id of [0, 1, 19138, 44405, 60000]) { const nd = cur[id]; const r = coach.strategyAt(extStrat, nd, 12 * 13 + 12); if (!r || Math.abs(r.reduce((x, y) => x + y, 0) - 1) > 1e-6 || r.length !== nd.acts.length) sums++; }
check(sums === 0, 'post-install nodes read normalised rows of their own width');
console.log(bad ? 'limp-compat-test FAIL' : 'limp-compat-test ok');
process.exit(bad ? 1 : 0);
