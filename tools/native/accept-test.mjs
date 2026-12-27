// The v3 accept check takes good pilot files and refuses broken ones. Needs at least one accepted file on disk.
//   node tools/native/accept-test.mjs
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { checkFile, REACH_MIN } from '../solve9/accept.js'; import { RECIPE, v3Spec } from './night.mjs';
import { decodeNode, comboCardsOf, parseCard } from '../../js/flop-lib.js'; import { scoreHands } from '../../js/postflop/eval7.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), dir = path.resolve(ROOT, process.env.PILOT_DIR || 'data/club-flop-lib-v3-pilot');
const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(), v3 = { recipe: RECIPE, sizesOf: l => v3Spec(l).sizes };
const check = (rel, b, bar = 0.5) => checkFile(rel, b, { bar, head, v3 });
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log(`${c ? '  ok  ' : '  FAIL'} ${m}`); };
const rels = fs.readdirSync(dir).filter(l => fs.statSync(path.join(dir, l)).isDirectory()).flatMap(l => fs.readdirSync(path.join(dir, l)).filter(f => f.endsWith('.json')).map(f => `${l}/${f}`));
const load = r => JSON.parse(fs.readFileSync(path.join(dir, r))), good = rels.find(r => !check(r, load(r)).length);
ok(good, `an accepted pilot file exists (${rels.length} on disk)`); if (!good) process.exit(1);
const broken = (what, f, re) => { const b = load(good); f(b); const why = check(good, b); ok(why.some(w => re.test(w)), `refuses ${what}: ${why[0] || 'accepted'}`); };
broken('a gain over the bar', b => { b.stamp.maxGainPct = 0.51; }, /larger player/);
broken('a missing gain with only the sum over the bar', b => { delete b.stamp.maxGainPct; b.stamp.nashConvPct = 0.9; }, /larger player/);
broken('another recipe', b => { b.stamp.recipe = 'v2'; }, /recipe/);
broken('another core', b => { b.stamp.coreSha = 'x'; }, /solve\.c sha/);
broken('a commit that is gone', b => { b.stamp.commit = 'f'.repeat(40); }, /not an ancestor of HEAD, and no longer/);
const rebased = rels.find(r => { const b = load(r); try { execFileSync('git', ['merge-base', '--is-ancestor', b.stamp.commit, head], { cwd: ROOT, stdio: 'ignore' }); return false; } catch { return !check(r, b).length; } });
if (rebased) { const b = load(rebased), f = Object.keys(b.stamp.inputs)[0]; b.stamp.inputs[f] = 'x'; ok(check(rebased, b).some(w => /differs from HEAD in/.test(w)), 'a rebased commit counts only when every solve file is the one at HEAD'); } else console.log('  --   no file from a rebased commit on disk');
broken('other sizes', b => { b.stamp.sizes.betBy[1] = [0.66]; }, /tree sizes/);
broken('no river betting', b => { b.stamp.depthLimited = true; }, /river/);
broken('a row that does not sum to 255', b => { const q = Buffer.from(b.nodes[0].q, 'base64'); q[0] ^= 1; b.nodes[0].q = q.toString('base64'); }, /sums to/);
// the real nuts folding: found in any accepted file, at a node the check covers
let done = false;
for (const r of rels) {
  const b = load(r); if (check(r, b).length) continue; const board = [0, 2, 4].map(i => parseCard(b.flop.slice(i, i + 2)));
  let top = 0; const s1 = new Uint32Array(1); for (let x = 0; x < 52; x++) for (let y = x + 1; y < 52; y++) if (!board.includes(x) && !board.includes(y)) { scoreHands(board, [x], [y], 1, s1); top = Math.max(top, s1[0]); }
  for (const raw of b.nodes) { const n = decodeNode(raw), k = n.actions.length, fi = n.actions.findIndex(a => a.type === 'fold'); if (fi < 0 || !((b.__reach || {})[n.path.join('.')] >= REACH_MIN)) continue;
    const h = [...n.combos].findIndex(c => { const [x, y] = comboCardsOf(c); scoreHands(board, [x], [y], 1, s1); return s1[0] === top; }); if (h < 0) continue;
    const was = raw.q, q = Buffer.from(was, 'base64'); for (let a = 0; a < k; a++) q[h * k + a] = a === fi ? 255 : 0; raw.q = q.toString('base64');
    if (check(r, b).some(w => /nut hand folds/.test(w))) { ok(true, `refuses the real nuts folding (${r} node ${n.path})`); done = true; break; } raw.q = was; }
  if (done) break;
}
if (!done) console.log('  --   no accepted file holds the real nuts facing a bet yet: nut check not exercised');
process.exit(bad ? 1 : 0);
