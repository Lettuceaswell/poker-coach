// VAL-MERGE-001 fast checks: identity, length refusal, row sums, weighting, CLI. Exit 0/1.
import fs from 'fs'; import os from 'os'; import path from 'path'; import { execFileSync, spawnSync } from 'child_process';
import { layout, mergeSeeds, THIN } from './merge-seeds.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
let s = 12345; const r = () => { s = (s * 1103515245 + 12345) >>> 0; return s / 4294967296; };
function fakeSeed(lay, visBase) {
  const bin = new Uint8Array(lay.size), vis = new Uint8Array(lay.count);
  for (const nd of lay.tree.nodes) {
    if (nd.term) continue; const k = nd.acts.length;
    vis[nd.id] = Math.max(0, Math.min(255, visBase + Math.floor(r() * 20)));
    for (let c = 0; c < 169; c++) {
      const p = Array.from({ length: k }, () => r() + 0.01); const t = p.reduce((a, b) => a + b);
      for (let a = 0; a < k; a++) bin[lay.off[nd.id] + c * k + a] = Math.round(p[a] / t * 255);
    }
  }
  return { bin, vis };
}
const lay = layout(2); // small fixture (HU)
const A = fakeSeed(lay, 60), B = fakeSeed(lay, 100);
const id = mergeSeeds(lay, [A, A]);
ok(Buffer.compare(Buffer.from(id.bin), Buffer.from(A.bin)) === 0, 'identity: merge(A,A).bin byte-identical to A');
ok(id.vis.every((v, i) => lay.tree.nodes[i].term || Math.abs(v - (A.vis[i] + 4)) <= 1), 'identity: merged vis = vis + 4 (doubled visits)');
const m = mergeSeeds(lay, [A, B]);
ok(m.bin.length === lay.size && m.vis.length === lay.count, 'lengths = buildTree size');
let sumBad = 0;
for (const nd of lay.tree.nodes) if (!nd.term) { const k = nd.acts.length; for (let c = 0; c < 169; c++) { let t = 0; for (let a = 0; a < k; a++) t += m.bin[lay.off[nd.id] + c * k + a]; if (Math.abs(t - 255) > k / 2 + 0.5) sumBad++; } }
ok(sumBad === 0, 'every merged row sums to 255 within rounding');
// weighting: B has far more visits so the merge sits closer to B than A
let dA = 0, dB = 0; for (let i = 0; i < m.bin.length; i++) { dA += Math.abs(m.bin[i] - A.bin[i]); dB += Math.abs(m.bin[i] - B.bin[i]); }
ok(dB < dA, `heavier seed dominates (|m-B|=${dB} < |m-A|=${dA})`);
const Z = { bin: A.bin, vis: new Uint8Array(lay.count) };
const mz = mergeSeeds(lay, [Z, Z]);
ok(Buffer.compare(Buffer.from(mz.bin), Buffer.from(A.bin)) === 0, 'zero-visit seeds fall back to plain average (identity)');
ok(mz.thin === lay.tree.nodes.filter(x => !x.term).length, 'thin count counts vis < ' + THIN);
let threw = false; try { mergeSeeds(lay, [{ bin: A.bin.slice(1), vis: A.vis }]); } catch { threw = true; }
ok(threw, 'wrong .bin length refused');
threw = false; try { mergeSeeds(lay, [{ bin: A.bin, vis: A.vis.slice(1) }]); } catch { threw = true; }
ok(threw, 'wrong .vis length refused');
// CLI
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'merge-test-'));
fs.writeFileSync(d + '/a.bin', A.bin); fs.writeFileSync(d + '/a.vis', A.vis);
const out = execFileSync('node', ['tools/merge-seeds.js', '--players', '2', '--out', d + '/o', d + '/a', d + '/a'], { encoding: 'utf8' });
ok(Buffer.compare(fs.readFileSync(d + '/o.bin'), Buffer.from(A.bin)) === 0 && /thin nodes/.test(out) && /sha256/.test(out), 'CLI writes identical .bin, prints thin count and sha256');
const bp = spawnSync('node', ['tools/merge-seeds.js', '--players', '3', '--out', d + '/p', d + '/a'], { encoding: 'utf8' });
ok(bp.status !== 0, 'CLI refuses a seed of the wrong length (exit ' + bp.status + ')');
fs.rmSync(d, { recursive: true });
process.exit(bad ? 1 : 0);
