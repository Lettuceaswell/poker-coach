// Flop library tests: stamp/manifest/accept check, suit-isomorphism mapping, fallback when nothing matches,
// library answer == stored strategy, and the live-game lookup path (real js/engine.js game).
//   node tools/solve9/lib-test.js      (needs at least one accepted file in data/club-flop-lib/manifest.json)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import * as FL from '../../js/flop-lib.js';
import { Game } from '../../js/engine.js';
import { treeFor } from '../../js/coach.js';
import { checkFile, liveFlopSizes, REACH_MIN, botsDrift, FROZEN } from './accept.js';
import { quantRow } from './run.js';
import { preflopRanges, toCombos, COMBOS } from '../../js/ranges.js';
import { comboIndex } from '../../js/postflop/solver.js';
import { loadPreflop8, lineRanges, solverRanges, isLimpLine } from './lines8.js';
import { buildPoolTree } from '../../js/preflop-pool.js';
import { packLimpTree, unpackNode } from '../../js/preflop-limp.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const LIB = path.join(ROOT, 'data/club-flop-lib');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' }).trim();
let seed = 12345; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

// 1. quantisation
for (let t = 0; t < 2000; t++) { const k = 2 + Math.floor(rnd() * 3); const p = Array.from({ length: k }, () => rnd() ** 3); const q = quantRow(p); ok(q.reduce((a, b) => a + b, 0) === 255 && q.every(x => x >= 0), 'quantRow sums to 255'); }

// 2. canonical flops: 1755 classes, invariant under suit permutation, same rank multiset
const classes = new Set();
for (let a = 0; a < 52; a++) for (let b = a + 1; b < 52; b++) for (let c = b + 1; c < 52; c++) classes.add(FL.canonicalFlop([a, b, c]).key);
ok(classes.size === 1755, `1755 canonical flops (got ${classes.size})`);
const PERMS = []; (function g(cur, u) { if (cur.length === 4) return PERMS.push(cur.slice()); for (let s = 0; s < 4; s++) if (!u[s]) { u[s] = 1; cur.push(s); g(cur, u); cur.pop(); u[s] = 0; } })([], [0, 0, 0, 0]);
for (let t = 0; t < 500; t++) {
  const d = [...Array(52).keys()], b = []; while (b.length < 3) b.push(d.splice(Math.floor(rnd() * d.length), 1)[0]);
  const perm = PERMS[Math.floor(rnd() * 24)], b2 = b.map(c => FL.permCard(perm, c));
  const A = FL.canonicalFlop(b), B = FL.canonicalFlop(b2);
  ok(A.key === B.key, 'canonical key invariant under suit perms');
  ok(b.map(c => FL.cardStr(FL.permCard(A.perm, c))).sort().join() === A.key.match(/../g).sort().join(), 'perm maps the board onto the key');
}

// 2b. D17: the library pins the pool parameters + decide()'s source, not the whole js/bots.js file
{ const src = fs.readFileSync(path.join(ROOT, 'js/bots.js'), 'utf8'), one = (from, to) => { ok(src.split(from).length === 2, `bots.js has "${from}" once`); return src.replace(from, to); };
  const drift = (other) => botsDrift('A', 'B', (ref) => (ref === 'A' ? src : other));
  ok(!FROZEN.includes('js/bots.js'), 'js/bots.js is not frozen as a whole file');
  ok(drift(src) === null, 'same bots.js: no drift');
  ok(drift(src + '\n// a comment\n') === null, 'a comment: no drift');
  ok(drift(one('export const CLUB_MODEL_VERSION = ', 'export const CLUB_MODEL_VERSION = 1 + ')) === null, 'a postflop model version bump: no drift (the library never reads it)');
  ok(/pool parameters/.test(drift(one('reg: { play: 5.5,', 'reg: { play: 5.6,')) || ''), 'an archetype value: drift');
  ok(/pool parameters/.test(drift(one('export const CLUB_OPEN_SIZES = [[2, 0.29]', 'export const CLUB_OPEN_SIZES = [[2, 0.28]')) || ''), 'an open size: drift');
  ok(/decide\(\) source/.test(drift(one("if (fromBtn === 0 || fromBtn === n - 1) s += 1;", "if (fromBtn === 0 || fromBtn === n - 1) s += 2;")) || ''), 'decide() body: drift'); }

// 3. accept check on real files + tampered copies
// --manifest <file>: test another manifest file instead of data/club-flop-lib/manifest.json
const MAN_ARG = process.argv.indexOf('--manifest');
const man = JSON.parse(fs.readFileSync(MAN_ARG > 0 ? path.resolve(process.argv[MAN_ARG + 1]) : path.join(LIB, 'manifest.json'), 'utf8'));
const rels = Object.keys(man.files);
ok(rels.length > 0, 'manifest has accepted files');
ok(man.specSha === crypto.createHash('sha256').update(execFileSync('git', ['show', 'HEAD:SOLVE-SPEC.md'], { cwd: ROOT })).digest('hex'), 'manifest spec sha == SOLVE-SPEC.md at HEAD');
const head = git('rev-parse', 'HEAD'), headSpecSha = man.specSha;
const live = liveFlopSizes(fs.readFileSync(path.join(ROOT, 'js/postflop-coach.js'), 'utf8'));
ok(JSON.stringify(live) === JSON.stringify({ bet: [0.66], raise: [3], allin: true, maxBets: 3, allinThreshold: 0.67 }), 'live flop tree parsed from postflop-coach.js');
for (const rel of rels.slice(0, 6)) {
  const buf = fs.readFileSync(path.join(LIB, rel));
  ok(crypto.createHash('sha256').update(buf).digest('hex') === man.files[rel].sha256, `manifest sha matches ${rel}`);
  const body = JSON.parse(buf);
  { const why = checkFile(rel, structuredClone(body), { bar: man.bar, head, headSpecSha }), g = body.stamp.maxGainPct ?? body.stamp.nashConvPct;
    // D3 (2026-12-17): files accepted on the mean gain before the bar moved to the larger player's gain fail only that line until re-accepted
    ok(g <= man.bar ? why.length === 0 : why.length === 1 && /larger player's gain/.test(why[0]), `accepted file re-checks clean (or fails only the D3 gain line, ${g}%) ${rel}`); }
  const S = body.stamp;
  for (const k of ['specSha', 'commit', 'inputs', 'line', 'flop', 'pot', 'stack', 'rake', 'seed', 'seconds', 'iterations', 'exploitPct', 'host']) ok(S[k] !== undefined, `stamp has ${k}`);
  ok(S.inputs['data/preflop-8.bin.gz'] && S.inputs['data/eq169.bin'] && S.inputs['js/postflop/solver.js'], 'stamp has input shas');
  const bad = (f, what) => { const b = structuredClone(body); f(b); const why = checkFile(rel, b, { bar: man.bar, head, headSpecSha }); ok(why.length > 0, `accept rejects ${what} (${rel})`); };
  bad(b => { b.stamp.maxGainPct = man.bar + 0.01; b.stamp.exploitPct = 0; }, "the larger player's gain over the bar, mean under it (D3)");
  bad(b => { delete b.stamp.maxGainPct; b.stamp.nashConvPct = man.bar + 0.01; b.stamp.exploitPct = 0; }, 'an older stamp: NashConv over the bar (D3 bound)');
  bad(b => { b.stamp.specSha = 'f'.repeat(64); }, 'wrong spec sha');
  bad(b => { b.stamp.commit = '0'.repeat(40); }, 'unknown commit');
  bad(b => { b.stamp.inputs['data/preflop-8.bin.gz'] = '0'.repeat(64); }, 'wrong preflop sha');
  bad(b => { b.stamp.sizes = { ...b.stamp.sizes, bet: [0.33, 0.75] }; }, 'a different tree');
  bad(b => { b.pot += 1; }, 'pot not from the line');
  bad(b => { const n = FL.decodeNode(b.nodes[0]); n.q[0] = (n.q[0] + 1) % 256; b.nodes[0].q = Buffer.from(n.q).toString('base64'); }, 'a row not summing to 255');
  // nut hand folding at a reached facing-bet node
  const reach = man.files[rel].reach;
  const ni = body.nodes.findIndex(n => n.actions.some(a => a.type === 'fold') && reach[n.path.join('.')] >= REACH_MIN);
  if (ni >= 0) bad(b => {
    const n = FL.decodeNode(b.nodes[ni]), k = n.actions.length, fi = n.actions.findIndex(a => a.type === 'fold');
    for (let h = 0; h < n.combos.length; h++) { for (let a = 0; a < k; a++) n.q[h * k + a] = a === fi ? 255 : 0; }
    b.nodes[ni].q = Buffer.from(n.q).toString('base64');
  }, 'the nut hand folding to a bet');
}

// 4. answers: iso mapping, answer == stored row, fallbacks
let tested = 0;
for (const rel of rels.slice(0, 40)) {
  const body = JSON.parse(fs.readFileSync(path.join(LIB, rel)));
  const file = { ...body, nodes: body.nodes.map(FL.decodeNode) };
  const reach = man.files[rel].reach;
  const canon = file.flop.match(/../g).map(FL.parseCard);
  for (const n of file.nodes) {
    const pk = n.path.join('.');
    if (n.path.length && !(reach[pk] >= REACH_MIN)) { // unreached node: no answer
      const h = 0, c = FL.comboCardsOf(n.combos[h]);
      const acts = n.path.map((ai, d) => { const par = file.nodes.find(m => m.path.length === d && m.path.every((x, i) => x === n.path[i])); return par.actions[ai]; });
      ok(FL.answerFromFile(file, { board: canon, heroCards: c, heroSide: n.player, pot: file.pot, stack: file.stack, acts }, reach) === null, 'no answer at an unreached node');
      continue;
    }
    for (let t = 0; t < 5; t++) {
      const perm = PERMS[Math.floor(rnd() * 24)];
      const inv = [0, 0, 0, 0]; perm.forEach((v, i) => { inv[v] = i; });
      // a real board in the same class: apply the inverse of some perm to the canonical cards
      const board = canon.map(c => FL.permCard(perm, c));
      const h = Math.floor(rnd() * n.combos.length), [x, y] = FL.comboCardsOf(n.combos[h]);
      const hero = [FL.permCard(perm, x), FL.permCard(perm, y)];
      const acts = n.path.map((ai, d) => { const par = file.nodes.find(m => m.path.length === d && m.path.every((v, i) => v === n.path[i])); return par.actions[ai]; });
      const a = FL.answerFromFile(file, { board, heroCards: hero, heroSide: n.player, pot: file.pot * 1.01, stack: file.stack, acts }, reach);
      const k = n.actions.length;
      ok(a && a.provenance === 'solved' && a.probs.every((p, i) => Math.abs(p - n.q[h * k + i] / 255) < 1e-12), `iso-mapped answer == stored row (${rel} ${pk})`);
      ok(a && a.iterations === file.stamp.iterations && a.exploit === (file.stamp.maxGainPct ?? file.stamp.nashConvPct), 'answer carries iterations + the larger gain (D3)');
      if (a) tested++;
      // fallbacks
      ok(FL.answerFromFile(file, { board, heroCards: hero, heroSide: n.player, pot: file.pot * 1.2, stack: file.stack, acts }, reach) === null, 'pot off -> null');
      ok(FL.answerFromFile(file, { board, heroCards: hero, heroSide: n.player, pot: file.pot, stack: file.stack * 0.8, acts }, reach) === null, 'stack off -> null');
      ok(FL.answerFromFile(file, { board, heroCards: hero, heroSide: 1 - n.player, pot: file.pot, stack: file.stack, acts }, reach) === null, 'wrong side -> null');
      const other = [...classes].find(f => f !== file.flop).match(/../g).map(FL.parseCard);
      ok(FL.answerFromFile(file, { board: other, heroCards: hero, heroSide: n.player, pot: file.pot, stack: file.stack, acts }, reach) === null, 'other flop -> null');
      if (acts.some(a2 => a2.type === 'bet')) ok(FL.answerFromFile(file, { board, heroCards: hero, heroSide: n.player, pot: file.pot, stack: file.stack, acts: acts.map(a2 => (a2.type === 'bet' ? { ...a2, amount: a2.amount * 0.5 } : a2)) }, reach) === null, 'off-tree bet size -> null');
    }
    // a combo not in the stored range
    const inR = new Set(n.combos); let out = -1;
    for (let i = 0; i < 1326 && out < 0; i++) { const [p, q] = FL.comboCardsOf(i); if (!inR.has(i) && !canon.includes(p) && !canon.includes(q)) out = i; }
    if (out >= 0 && n.path.length === 0) ok(FL.answerFromFile(file, { board: canon, heroCards: FL.comboCardsOf(out), heroSide: n.player, pot: file.pot, stack: file.stack, acts: [] }, reach) === null, 'hero combo not in range -> null');
  }
}
ok(tested > 20, `answers tested (${tested})`);

// 5. live-game lookup through a real engine game (BTN-BB-SRP or the first accepted line)
FL.setFetcher(async (url) => JSON.parse(fs.readFileSync(MAN_ARG > 0 && url.endsWith('/manifest.json') ? path.resolve(process.argv[MAN_ARG + 1]) : path.join(ROOT, url), 'utf8')));
const tree = treeFor(8);
// Limp lines: the app names them on the packed vs-table tree (coach.poolTree(8)); build the same lazy view here.
let PT = null;
const poolTreeView = () => {
  if (PT) return PT;
  const pk = packLimpTree(buildPoolTree(8));
  const cache = new Map();
  PT = { n: 8, nodes: new Proxy([], { get: (t, k) => (typeof k === 'string' && /^\d+$/.test(k) ? (cache.get(+k) || (cache.set(+k, unpackNode(pk, +k)), cache.get(+k))) : t[k]) }) };
  return PT;
};
async function gameFor(acts, flopKey, perm, heroSide, combo) {
  const limp = isLimpLine(acts.split(','));
  const T = limp ? poolTreeView() : tree;
  const g = new Game({ sb: 5, bb: 10, rng: rnd });
  for (let i = 0; i < 8; i++) g.addPlayer({ name: 'P' + i, isBot: true, stack: 1000 });
  g.startHand();
  let node = T.nodes[0];
  for (const t of acts.split(',')) {
    const a = t === 'l' ? node.acts.find(x => x.t === 'c' && x.limp) : node.acts.find(x => x.t === t && !x.limp);
    g.act(t === 'f' ? 'fold' : t === 'c' || t === 'l' ? 'call' : 'raise', Math.round(a.to * 10));
    node = T.nodes[a.next];
  }
  const board = flopKey.match(/../g).map(FL.parseCard).map(c => FL.permCard(perm, c));
  g.board = board.slice();
  const live = g.players.map((p, i) => i).filter(i => !g.players[i].folded);
  const oop = g.next(g.button, p => !p.folded && !p.out), heroSeat = heroSide === 0 ? oop : live.find(i => i !== oop);
  const hc = FL.comboCardsOf(combo).map(c => FL.permCard(perm, c));
  const used = new Set([...board, ...hc]); const rest = [...Array(52).keys()].filter(c => !used.has(c));
  g.players.forEach((p, i) => { p.cards = i === heroSeat ? hc : [rest.pop(), rest.pop()]; });
  return { g, heroSeat };
}
let gameHits = 0;
const manLines = Object.entries(man.lines);
for (const [acts, L] of [...manLines.filter(([a]) => !a.includes('l')).slice(0, 5), ...manLines.filter(([a]) => a.includes('l')).slice(0, 5)]) {
  const flop = Object.keys(L.files)[0], rel = L.files[flop];
  const file = JSON.parse(fs.readFileSync(path.join(LIB, rel)));
  const root = FL.decodeNode(file.nodes[0]);
  const h = Math.floor(rnd() * root.combos.length);
  const perm = PERMS[Math.floor(rnd() * 24)];
  const { g, heroSeat } = await gameFor(acts, flop, perm, 0, root.combos[h]);
  ok(g.street === 'flop' && Math.abs(g.pot / 10 - file.pot) < 1e-9, `engine game reaches the flop with the line pot (${L.line}: ${g.pot / 10} vs ${file.pot})`);
  const limp = acts.includes('l');
  ok(FL.lineActs(g, tree, limp ? poolTreeView() : null) === acts, `lineActs maps the history to ${L.line}`);
  if (limp) ok(FL.lineActs(g, tree) === null, `limp line ${L.line} is off the Balanced tree without the pool tree`);
  else ok(FL.lineActs(g, tree, poolTreeView()) === acts, `on-tree line ${L.line} unchanged with the pool tree given`);
  const a = await FL.lookup({ game: g, heroSeat, tree, poolTree: limp ? poolTreeView() : null });
  const k = root.actions.length;
  ok(a && a.probs.every((p, i) => Math.abs(p - root.q[h * k + i] / 255) < 1e-12), `lookup on a live game == stored root row (${L.line} ${flop})`);
  if (a) gameHits++;
  // the villain's seat is not the hero's decision at the root -> null
  const vill = g.players.map((p, i) => i).find(i => !g.players[i].folded && i !== heroSeat);
  ok(await FL.lookup({ game: g, heroSeat: vill, tree }) === null, 'lookup for the player not to act -> null');
  // 7 seats -> null
  g.players[g.players.findIndex(p => p.folded)].out = true;
  ok(await FL.lookup({ game: g, heroSeat, tree }) === null, 'non-8-seat table -> null');
}
ok(gameHits > 0, 'live-game lookups hit');
// 5b. a flop the library lacks on a covered line (e.g. a v1 flop v2 never solved) -> null, so the live phone solve answers
{
  let misses = 0;
  for (const [acts, L] of manLines.filter(([a]) => !a.includes('l')).slice(0, 5)) {
    const have = Object.keys(L.files), miss = [...classes].find(k => !have.includes(k));
    const file = JSON.parse(fs.readFileSync(path.join(LIB, L.files[have[0]]))), root = FL.decodeNode(file.nodes[0]);
    const { g, heroSeat } = await gameFor(acts, miss, PERMS[3], 0, root.combos[0] === undefined ? 0 : root.combos[0]);
    if (g.board.some(c => g.players[heroSeat].cards.includes(c))) continue;
    ok(FL.lineActs(g, tree) === acts && await FL.lookup({ game: g, heroSeat, tree }) === null, `unsolved flop ${miss} on ${L.line} -> null (live solve answers)`);
    misses++;
  }
  ok(misses > 0, 'unsolved-flop fallback tested');
}

// 6. library ranges == the ranges the live phone solve builds (js/postflop-coach.js request(): preflopRanges ->
//    toCombos(board) -> solver order -> weights < 0.02 dropped), on real engine games for every plan line
{
  const strat = loadPreflop8(), map = COMBOS.map(([a, b]) => comboIndex(a, b));
  const plan = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/solve9/plan.json'), 'utf8'));
  for (const L of plan.lines) {
    const flop = [...classes][Math.floor(rnd() * 1755)];
    const { g } = await gameFor(L.acts, flop, PERMS[0], 0, 0);
    const { ranges: pre, quality } = preflopRanges(g, strat);
    const oop = g.next(g.button, p => !p.folded && !p.out), ip = g.players.map((p, i) => i).find(i => !g.players[i].folded && i !== oop);
    const liveR = [oop, ip].map(seat => { const w = toCombos(pre.get(seat), g.board), o = new Float32Array(1326); for (let j = 0; j < 1326; j++) o[map[j]] = w[j]; for (let i = 0; i < 1326; i++) if (o[i] < 0.02) o[i] = 0; return o; });
    if (isLimpLine(L.acts.split(','))) {
      // Known gap (rake-night 2026-12-14): after a pool limp the live phone solve still builds rough ranges (js/ranges.js),
      // the library uses the pool file's ranges. The flop answer comes from the library; the turn re-solve starts rough.
      ok(quality === 'rough', `limp line ${L.line}: live ranges are the rough fallback (documented gap)`);
      continue;
    }
    const libR = solverRanges(lineRanges(L.acts.split(',')), g.board);
    let maxd = 0; for (let p = 0; p < 2; p++) for (let i = 0; i < 1326; i++) maxd = Math.max(maxd, Math.abs(liveR[p][i] - libR[p][i]));
    ok(quality === 'solver' && maxd < 1e-6, `live ranges == library ranges on ${L.line} (quality ${quality}, max diff ${maxd})`);
  }
}
// manifest missing -> null
FL.resetCache(); FL.setFetcher(async () => null);
{ const [acts, L] = Object.entries(man.lines)[0]; const flop = Object.keys(L.files)[0]; const f = JSON.parse(fs.readFileSync(path.join(LIB, L.files[flop]))); const r = FL.decodeNode(f.nodes[0]);
  const { g, heroSeat } = await gameFor(acts, flop, PERMS[0], 0, r.combos[0]); ok(await FL.lookup({ game: g, heroSeat, tree }) === null, 'no manifest -> null (live solve unchanged)'); }

console.log(`lib-test: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
