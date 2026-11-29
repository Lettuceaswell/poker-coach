// Gauge v4: seeded exact-spot share (VAL-G4-003). FROZEN harness.
// Plays 6-max with K fixed seeds x H hands (rng threaded into Game, makeBot, decide), maps every hero preflop
// decision with the candidate's mapSpot and counts it exact only if ALL of (a)-(e) hold:
//  (a) candidate mapSpot says exact; (b) the gauge's own replay of the real preflop actions maps one-to-one onto
//  the candidate tree (same position order, same action kinds fold/call-or-limp/raise, no substitution) and lands on
//  the same node; (c) every real raise is within 0.6-1.6 of the tree raise; (d) the node's strategy row for hero's
//  class is a valid distribution (sum 1 +-0.01, finite, >=0) read from the data the app loads; (e) that data comes
//  from the manifest (data/preflop-6.bin, or an extension file registered in data/preflop-ext/manifest.json whose
//  sha256 appears in a tools/solve.js-style log with iterations >= 100 and a recorded lock set) and the node is not
//  near-uniform: >=30% of the hero's positive-reach classes differ from uniform by total variation >= 0.05.
import fs from 'node:fs';
import path from 'node:path';
import { importFrom, sha256File, r3, clamp } from './lib.js';

export const SEEDS = [1101, 2202, 3303, 4404, 5505, 6606, 7707];
export const HANDS_PER_SEED = 1500;
export const SHARE_LO = 47, SHARE_HI = 90, PTS = 10;
const mulberry32 = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// Manifest check for an extension entry { n, file, log }: returns {ok, why}.
export function verifyExtension(root, e) {
  const f = path.join(root, e.file), l = path.join(root, e.log || '');
  if (!fs.existsSync(f)) return { ok: false, why: 'ext file missing' };
  if (!e.log || !fs.existsSync(l)) return { ok: false, why: 'ext log missing' };
  const txt = fs.readFileSync(l, 'utf8'), sha = sha256File(f);
  if (!txt.includes(sha)) return { ok: false, why: 'sha256 not in solve log' };
  let it = 0; for (const m of txt.matchAll(/\bit (\d+)\b|iterations[ =:]+(\d+)/g)) it = Math.max(it, +(m[1] || m[2]));
  if (it < 100) return { ok: false, why: `iterations ${it} < 100` };
  if (!/^\s*locks?\b/mi.test(txt)) return { ok: false, why: 'no lock set recorded' };
  return { ok: true, iterations: it };
}

export async function exactShare(root, opts = {}) {
  const seeds = opts.seeds || SEEDS, hands = opts.hands || HANDS_PER_SEED, N = 6;
  const { Game } = await importFrom(root, 'js/engine.js');
  const { makeBot, decide } = await importFrom(root, 'js/bots.js');
  const coach = await importFrom(root, 'js/coach.js');
  const { POSITIONS } = await importFrom(root, 'js/preflop-tree.js');
  const mapSpot = opts.mapSpot || coach.mapSpot;
  const tree = coach.treeFor(N), bb = 10;
  // data source
  let source = 'data/preflop-6.bin', strat = null, srcErr = null;
  try {
    const mf = path.join(root, 'data/preflop-ext/manifest.json');
    const ent = fs.existsSync(mf) ? (JSON.parse(fs.readFileSync(mf, 'utf8')).entries || []).find(e => e.n === N) : null;
    if (ent) {
      const v = verifyExtension(root, ent);
      if (!v.ok) srcErr = 'extension rejected: ' + v.why; else source = ent.file;
    }
    if (!srcErr) strat = coach.decodeStrategy(N, new Uint8Array(fs.readFileSync(path.join(root, source))));
  } catch (e) { srcErr = 'strategy load failed: ' + (e.message || e); }
  const tally = {}; const bump = k => { tally[k] = (tally[k] || 0) + 1; };
  const nodeOk = new Map(); // node id -> not-near-uniform verdict
  function nonUniform(node, reach) {
    const k = node.acts.length; let n = 0, hit = 0;
    for (let c = 0; c < 169; c++) {
      if (!(reach[c] > 1e-3)) continue;
      const p = coach.strategyAt(strat, node, c); n++;
      let tv = 0; for (const v of p) tv += Math.abs(v - 1 / k);
      if (tv / 2 >= 0.05) hit++;
    }
    return n > 0 && hit / n >= 0.3;
  }
  let total = 0, exact = 0;
  const perSeed = [];
  for (const seed of seeds) {
    const rng = mulberry32(seed);
    const g = new Game({ sb: 5, bb, rng });
    const taken = new Set();
    g.addPlayer({ name: 'hero', isHero: true, persona: 'regular', stack: 1000 });
    for (let i = 1; i < N; i++) g.addPlayer({ ...makeBot(taken, rng), stack: 1000 });
    let sTot = 0, sEx = 0;
    for (let h = 0; h < hands; h++) {
      for (const p of g.players) p.stack = 1000;
      g.startHand();
      while (!g.handOver) {
        if (g.toAct === 0 && g.street === 'preflop') {
          total++; sTot++;
          const why = judge(g);
          if (why === 'exact') { exact++; sEx++; }
          bump(why);
        }
        const d = decide(g, g.toAct, rng); g.act(d.type, d.to);
      }
    }
    perSeed.push({ seed, decisions: sTot, exact: sEx });
  }
  function judge(g) {
    if (srcErr) return 'data:' + srcErr.split(':')[0];
    const m = mapSpot(g);
    if (!m || m.quality !== 'exact') return 'mapSpot:' + (m && m.quality);
    const labels = g.positions();
    let node = tree.nodes[0];
    const heroPath = [];
    for (const hh of g.history) {
      if (hh.street !== 'preflop') break;
      if (node.term) return 'replay:past-tree';
      if (node.p !== POSITIONS[N].indexOf(labels[hh.seat])) return 'replay:order';
      const want = hh.type === 'fold' ? 'f' : hh.type === 'raise' ? 'r' : 'c';
      const a = node.acts.find(x => x.t === want);
      if (!a) return 'replay:no-such-action';
      if (want === 'r') { const ratio = hh.amount / bb / a.to; if (!(ratio >= 0.6 && ratio <= 1.6)) return 'raise-ratio'; }
      if (hh.seat === g.toAct) heroPath.push({ node, ai: node.acts.indexOf(a) });
      node = tree.nodes[a.next];
    }
    if (node.term) return 'replay:terminal';
    if (!m.node || m.node.id !== node.id) return 'replay:node-differs';
    const cls = coach.handClass(g.players[g.toAct].cards);
    const row = coach.strategyAt(strat, node, cls);
    if (!row || row.length !== node.acts.length || row.some(v => !Number.isFinite(v) || v < 0) || Math.abs(row.reduce((a, b) => a + b, 0) - 1) > 0.01) return 'strategy-invalid';
    let ok = nodeOk.get(node.id);
    if (ok === undefined) {
      const reach = new Float64Array(169).fill(1);
      for (const s of heroPath) for (let c = 0; c < 169; c++) reach[c] *= coach.strategyAt(strat, s.node, c)[s.ai];
      ok = nonUniform(node, reach); nodeOk.set(node.id, ok);
    }
    return ok ? 'exact' : 'near-uniform';
  }
  const share = total ? 100 * exact / total : 0;
  return { share, points: r3(PTS * clamp((share - SHARE_LO) / (SHARE_HI - SHARE_LO))), max: PTS, decisions: total, exact, reasons: tally, perSeed, source, seeds, hands };
}
