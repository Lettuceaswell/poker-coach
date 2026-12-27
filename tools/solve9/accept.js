// Accept check for the flop library (separate code path from the solve). Scans data/club-flop-lib/<spec8>/,
// checks every finished file, and rewrites data/club-flop-lib/manifest.json with the accepted ones only.
// Rejected files stay on disk, out of the manifest; reasons go to tools/solve9/rejects.json.
//   node tools/solve9/accept.js [--bar 1.0] [--dry] [--out <manifest file>]
// Checks: (1) stamp consistent: spec sha == SOLVE-SPEC.md at HEAD and == the directory; stamp commit is an
// ancestor of HEAD; every stamped input sha == that file at the stamped commit; the solve-deciding files are
// unchanged from the stamped commit to HEAD; tree sizes == the live flop tree parsed from js/postflop-coach.js at
// HEAD; line/flop/pot/stack agree with the path and with a fresh tools/solve9/lines8.js walk; the flop is
// canonical under the current js/flop-lib.js. (2) the larger player's gain <= bar (% of pot; D3). (3) every stored row sums
// to exactly 255/255. (4) sanity: the stored root range == the live-built range; the nut hand of a player
// facing a bet never folds (<= 1/255).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { decideSource } from '../../js/model.js';
import { canonicalFlop, parseCard, decodeNode, comboCardsOf } from '../../js/flop-lib.js';
import { scoreHands } from '../../js/postflop/eval7.js';
import { lineRanges, solverRanges } from './lines8.js';
import { RAKE } from './run.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const LIB = path.join(ROOT, 'data/club-flop-lib');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] }).trim();
const gitBuf = (...a) => execFileSync('git', a, { cwd: ROOT, maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] });
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');

// Files that decide a solve's numbers: must be byte-identical from the stamped commit to HEAD.
export const FROZEN = ['SOLVE-SPEC.md', 'js/postflop/solver.js', 'js/postflop/eval7.js', 'js/postflop/wasm-loader.js', 'wasm/kernels.wasm',
  'js/preflop-tree.js', 'data/preflop-8.bin.gz', 'tools/solve9/lines8.js', 'tools/solve9/run.js',
  'data/preflop-8-pool.bin.gz', 'js/preflop-pool.js', 'js/preflop-limp.js', 'tools/pool-lock.js'];
// D17 (2026-12-18): js/bots.js is not frozen as a file (a comment or a new 6-max persona moved no library number, yet rejected
// every file). The library pins what it reads from it: the pool parameters (js/model.js paramsHashOf: archetypes, seat mix, open
// sizes) and decide()'s source. The postflop model version and the pricing code are not read by a flop solve, so a v9 bots change
// (flop/turn bluff sizes) leaves the library accepted.
export const BOTS = 'js/bots.js';
const botsTmp = fs.mkdtempSync(path.join(os.tmpdir(), 'accept-bots-'));
process.on('exit', () => { try { fs.rmSync(botsTmp, { recursive: true, force: true }); } catch { /* tmp */ } });
/** -> null when the library-relevant part of js/bots.js is the same at commit and head, else the reason. */
export function botsDrift(commit, headRef, read = (ref) => gitBuf('show', `${ref}:${BOTS}`).toString('utf8')) {
  const at = (ref) => {
    const src = read(ref), f = path.join(botsTmp, ref.replace(/[^\w]/g, '_') + '.mjs');
    fs.writeFileSync(f, src.replace(/^import \{[^}]*\} from '\.\/cards\.js';$/m, 'const chen = null, equity = null;'));
    const hash = execFileSync(process.execPath, ['--input-type=module', '-e',
      `import * as m from ${JSON.stringify(pathToFileURL(f).href)}; import { paramsHashOf } from ${JSON.stringify(pathToFileURL(path.join(ROOT, 'js/model.js')).href)}; process.stdout.write(paramsHashOf(m));`], { encoding: 'utf8' });
    return { hash, decide: decideSource(src) };
  };
  const a = at(commit), b = at(headRef);
  const why = [];
  if (a.hash !== b.hash) why.push(`pool parameters (model paramsHash ${a.hash} -> ${b.hash})`);
  if (a.decide == null || a.decide !== b.decide) why.push('decide() source');
  return why.length ? 'js/bots.js changed since the stamped commit: ' + why.join(', ') : null;
}

/** The live flop sizes object literal in js/postflop-coach.js (text at HEAD). */
export function liveFlopSizes(src) {
  const m = src.match(/game\.street === 'river' \? undefined : (\{[^}]*\})/);
  if (!m) return null;
  return Function(`return (${m[1]})`)();
}

const memo = new Map();
const once = (k, f) => (memo.has(k) ? memo.get(k) : (memo.set(k, f()), memo.get(k)));

/** v3 (native core, draft recipe): `v3` = { recipe, sizesOf(line) }. No spec sha yet: the recipe name, the per-line sizes and the
 *  core's own sha stand in for it; every other check is the v2 one. Used by tools/native/accept.mjs. */
export function checkFile(rel, body, { bar, head, headSpecSha, v3 = null }) {
  const why = [];
  const S = body.stamp;
  if (!S) return ['no stamp'];
  const [spec8, line, fname] = v3 ? [null, ...rel.split('/')] : rel.split('/');
  // (1) stamp consistency
  if (v3) { if (S.recipe !== v3.recipe || S.core !== 'native') why.push(`recipe ${S.recipe} (${S.core}) != ${v3.recipe}`); }
  else {
    if (S.specSha !== headSpecSha) why.push('spec sha != SOLVE-SPEC.md at HEAD');
    if (S.specSha.slice(0, 8) !== spec8) why.push('spec sha != directory');
  }
  const anc = once('anc:' + S.commit, () => { try { git('merge-base', '--is-ancestor', S.commit, head); return true; } catch { return false; } });
  // v3 only: a night that ran on a commit later rebased (2026-12-27: 126 good flops refused) is judged by content instead. The commit must still
  // exist, and every file that decided the solve must be byte for byte the one at HEAD; the checks below then run on it as on any other.
  const moot = v3 && !anc && once('rebased:' + S.commit + S.coreSha + S.treeSha + JSON.stringify(S.inputs), () => {
    try { git('cat-file', '-e', S.commit + '^{commit}'); } catch { return 'and no longer in the repository'; }
    const at = (f) => { try { return sha(gitBuf('show', `${head}:${f}`)); } catch { try { return sha(fs.readFileSync(path.join(ROOT, f))); } catch { return null; } } };
    const off = Object.entries({ ...S.inputs, 'tools/native/solve.c': S.coreSha, 'tools/native/tree.mjs': S.treeSha }).filter(([f, h]) => at(f) !== h).map(([f]) => f);
    return off.length ? 'and differs from HEAD in ' + off.join(',') : '';
  });
  if (!anc && moot !== '') why.push(`stamp commit ${S.commit.slice(0, 8)} not an ancestor of HEAD${moot ? ', ' + moot : ''}`);
  else {
    const bad = once('inputs:' + S.commit + JSON.stringify(S.inputs), () => Object.entries(S.inputs).filter(([f, h]) => {
      // files not in git (data/eq169.bin is a gitignored symlink; the postflop solve does not read it): the working copy
      try { return sha(gitBuf('show', `${S.commit}:${f}`)) !== h; } catch { try { return sha(fs.readFileSync(path.join(ROOT, f))) !== h; } catch { return true; } }
    }).map(([f]) => f));
    if (bad.length) why.push('stamped input sha != file at stamped commit: ' + bad.join(','));
    const moved = once('frozen:' + S.commit, () => FROZEN.filter(f => { try { git('diff', '--quiet', S.commit, head, '--', f); return false; } catch { return true; } }));
    if (moved.length) why.push('solve files changed since the stamped commit: ' + moved.join(','));
    if (v3) for (const [f, want] of [['tools/native/solve.c', S.coreSha], ['tools/native/tree.mjs', S.treeSha]]) {
      if (once(`native:${S.commit}:${f}`, () => { try { return sha(gitBuf('show', `${S.commit}:${f}`)); } catch { return null; } }) !== want) why.push(`${f} sha != file at stamped commit`);
    }
    const drift = once('bots:' + S.commit, () => botsDrift(S.commit, head));
    if (drift) why.push(drift);
  }
  const live = v3 ? v3.sizesOf(body.line) : once('live:' + head, () => liveFlopSizes(git('show', `${head}:js/postflop-coach.js`)));
  if (!live || JSON.stringify(live) !== JSON.stringify(S.sizes)) why.push(v3 ? 'tree sizes != the recipe for this line' : 'tree sizes != live flop tree in js/postflop-coach.js');
  if (S.depthLimited !== !v3) why.push(v3 ? 'depth-limited: no river betting' : 'not the live depth-limited flop tree');
  if (!S.rake || S.rake.pct !== RAKE.pct || S.rake.capBB !== RAKE.capBB || S.rake.chipBB !== RAKE.chipBB) why.push('rake != the spec rake (5% cap 6 BB, 0.1 BB chips)');
  if (line !== body.line || S.line !== body.line || fname !== body.flop + '.json' || S.flop !== body.flop || S.acts !== body.acts) why.push('line/flop disagree with path or stamp');
  const board = [0, 2, 4].map(i => parseCard(body.flop.slice(i, i + 2)));
  if (canonicalFlop(board).key !== body.flop) why.push('flop not canonical');
  let lr = null;
  try { lr = once('lr:' + body.acts, () => lineRanges(body.acts.split(','))); } catch (e) { why.push('line off the tree: ' + e.message); }
  if (lr && (Math.abs(lr.pot - body.pot) > 1e-9 || Math.abs(lr.stack - body.stack) > 1e-9 || lr.oop !== body.oop || lr.ip !== body.ip)) why.push('pot/stack/seats != tree walk');
  // (2) quality
  // DECISIONS D3: the bar holds the larger of the two players' gains. tools/solve9/run.js is frozen, so stamps carry nashConvPct
  // (the sum of both gains, never below the larger one) until a spec change adds maxGainPct; a file with neither fails.
  const gain = S.maxGainPct ?? S.nashConvPct;
  if (!(gain <= bar)) why.push(`larger player's gain ${gain}%${S.maxGainPct == null ? ' (NashConv bound)' : ''} > bar ${bar}%`);
  if (!(S.iterations > 0)) why.push('no iterations');
  // (3) rows + (4) sanity
  let nodes;
  try { nodes = body.nodes.map(decodeNode); } catch (e) { return [...why, 'nodes undecodable']; }
  const root = nodes.find(n => n.path.length === 0);
  if (!root || root.player !== 0) why.push('no OOP root node');
  const reach = lr && root ? nodeReach(nodes, solverRanges(lr, board)) : {};
  for (const n of nodes) {
    const k = n.actions.length;
    if (n.q.length !== n.combos.length * k) { why.push(`node ${n.path} size`); continue; }
    for (let h = 0; h < n.combos.length; h++) {
      let s = 0; for (let a = 0; a < k; a++) s += n.q[h * k + a];
      if (s !== 255) { why.push(`node ${n.path} row ${h} sums to ${s}/255`); break; }
    }
    const fi = n.actions.findIndex(a => a.type === 'fold');
    if (fi >= 0 && n.combos.length && (reach[n.path.join('.')] ?? 1) >= REACH_MIN) {
      const c1 = [], c2 = []; for (const c of n.combos) { const [a, b] = comboCardsOf(c); c1.push(a); c2.push(b); }
      const sc = new Uint32Array(n.combos.length); scoreHands(board, c1, c2, n.combos.length, sc);
      let best = 0; for (const v of sc) if (v > best) best = v;
      if (v3) best = boardNuts(board); // the best hand of his own range can be beaten (KK on 5-3-2 facing a jam) and may fold; only the real nuts may not
      const own = ownReach(nodes, n, ranges0(lr, board));
      for (let h = 0; h < n.combos.length; h++) if (sc[h] === best && own(n.combos[h]) > 0.05 && n.q[h * k + fi] > 1) { why.push(`nut hand folds at node ${n.path} (${n.q[h * k + fi]}/255)`); break; }
    }
  }
  if (lr && root) {
    const r = solverRanges(lr, board)[0];
    const want = []; for (let i = 0; i < 1326; i++) if (r[i] > 0) want.push(i);
    if (want.length !== root.combos.length || want.some((c, i) => c !== root.combos[i])) why.push('stored OOP range != live-built range');
  }
  body.__reach = reach;
  return why;
}

// Nodes reached less often than this (product of both players' range-weighted action shares along the path)
// are not sanity-checked and js/flop-lib.js does not answer at them (the live solve runs instead): the average
// strategy there carries no equilibrium meaning.
export const REACH_MIN = 0.02;
/** Score of the best hand any two cards make on this flop. */
function boardNuts(board) {
  return once('nuts:' + board.join(), () => {
    const c1 = [], c2 = []; for (let a = 0; a < 52; a++) for (let b = a + 1; b < 52; b++) if (!board.includes(a) && !board.includes(b)) { c1.push(a); c2.push(b); }
    const sc = new Uint32Array(c1.length); scoreHands(board, c1, c2, c1.length, sc); return Math.max(...sc);
  });
}
const ranges0 = (lr, board) => once('rg:' + lr.seq.join() + board.join(), () => solverRanges(lr, board));
function rowOf(n, c) { const k = n.actions.length; const h = n.combos.indexOf(c); return h < 0 ? null : Array.from(n.q.subarray(h * k, h * k + k), x => x / 255); }
/** Probability that a combo of the acting player plays its own actions along n.path. */
function ownReach(nodes, n, ranges) {
  return (c) => {
    let pr = 1;
    for (let d = 0; d < n.path.length; d++) {
      const par = nodes.find(m => m.path.length === d && m.path.every((x, i) => x === n.path[i]));
      if (!par || par.player !== n.player) continue;
      const row = rowOf(par, c); if (!row) return 0; pr *= row[n.path[d]];
    }
    return pr;
  };
}
/** path key -> range-weighted reach (product over both players). */
export function nodeReach(nodes, ranges) {
  const out = {};
  for (const n of nodes) {
    let pr = 1;
    for (let d = 0; d < n.path.length; d++) {
      const par = nodes.find(m => m.path.length === d && m.path.every((x, i) => x === n.path[i]));
      if (!par) { pr = 0; break; }
      // share of the parent player's range that takes this action (combo weights from the line ranges, ignoring later reach)
      const w = ranges[par.player], k = par.actions.length; let num = 0, den = 0;
      for (let h = 0; h < par.combos.length; h++) {
        // own reach of this combo up to the parent
        let r = w[par.combos[h]];
        for (let e = 0; e < d; e++) { const anc = nodes.find(m => m.path.length === e && m.path.every((x, i) => x === n.path[i])); if (anc && anc.player === par.player) { const row = rowOf(anc, par.combos[h]); r *= row ? row[n.path[e]] : 0; } }
        den += r; num += r * par.q[h * k + n.path[d]] / 255;
      }
      pr *= den > 0 ? num / den : 0;
    }
    out[n.path.join('.')] = +pr.toFixed(5);
  }
  return out;
}

function main() {
  const bar = +arg('bar', 1.0);
  const head = git('rev-parse', 'HEAD');
  const headSpecSha = sha(gitBuf('show', 'HEAD:SOLVE-SPEC.md'));
  const spec8 = headSpecSha.slice(0, 8);
  const dir = path.join(LIB, spec8);
  const man = { v: 1, kind: 'club-flop-lib', specSha: headSpecSha, spec8, checkedAt: head, bar, built: new Date().toISOString(), lines: {}, files: {} };
  const rejects = {};
  let ok = 0, bad = 0;
  if (fs.existsSync(dir)) for (const line of fs.readdirSync(dir).sort()) {
    for (const f of fs.readdirSync(path.join(dir, line)).filter(x => x.endsWith('.json')).sort()) {
      const rel = `${spec8}/${line}/${f}`, buf = fs.readFileSync(path.join(LIB, rel));
      let body, why;
      try { body = JSON.parse(buf); why = checkFile(rel, body, { bar, head, headSpecSha }); } catch (e) { why = ['unreadable: ' + e.message]; }
      if (why.length) { rejects[rel] = { why, exploitPct: body?.stamp?.exploitPct }; bad++; continue; }
      ok++;
      const L = (man.lines[body.acts] ||= { line: body.line, pot: body.pot, stack: body.stack, oop: body.oop, ip: body.ip, files: {} });
      L.files[body.flop] = rel;
      man.files[rel] = { sha256: sha(buf), bytes: buf.length, exploitPct: body.stamp.exploitPct, maxGainPct: body.stamp.maxGainPct ?? null, nashConvPct: body.stamp.nashConvPct ?? null, iterations: body.stamp.iterations, seconds: body.stamp.seconds, commit: body.stamp.commit.slice(0, 12), reach: body.__reach };
    }
  }
  man.accepted = ok; man.rejected = bad;
  if (!process.argv.includes('--dry')) {
    fs.mkdirSync(LIB, { recursive: true });
    fs.writeFileSync(arg('out', null) ? path.resolve(ROOT, arg('out')) : path.join(LIB, 'manifest.json'), JSON.stringify(man));
    fs.writeFileSync(path.join(ROOT, 'tools/solve9/rejects.json'), JSON.stringify(rejects, null, 1));
  }
  const per = {}; for (const L of Object.values(man.lines)) per[L.line] = Object.keys(L.files).length;
  const rper = {}; for (const rel of Object.keys(rejects)) { const l = rel.split('/')[1]; rper[l] = (rper[l] || 0) + 1; }
  console.log(JSON.stringify({ accepted: ok, rejected: bad, perLine: per, rejectedPerLine: rper, reasons: [...new Set(Object.values(rejects).flatMap(r => r.why.map(w => w.replace(/[\d.]+%.*/, '…'))))] }, null, 1));
  return { ok, bad };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main();
