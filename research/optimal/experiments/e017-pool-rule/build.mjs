// E017: writes engine.gen.mjs, a copy of js/postflop/poolbr.js whose bots can read the bettor's line (P.read) and bluff less multiway (P.mwb).
// The app's file is never touched. With no read and no mwb the copy must answer byte for byte like the app (check.mjs).
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const H = path.dirname(fileURLToPath(import.meta.url)), J = '../../../../js/';
let s = fs.readFileSync(path.join(H, J, 'postflop/poolbr.js'), 'utf8');
const rep = (a, b, n = 1) => { const k = s.split(a).length - 1; if (k !== n) throw new Error(`${k} of ${n}: ${a.slice(0, 80)}`); s = s.split(a).join(b); };
s = s.replace(/from '\.\.\//g, `from '${J}`).replace(/from '\.\//g, `from '${J}postflop/`);
// the state carries the raises made so far: { who, len (board cards), v (the raiser's view) }
rep(`  const s = cloneSt(s0); const L = legalAt(s, i);`, `  const s = cloneSt(s0); const L = legalAt(s, i);\n  const vNow = { canCheck: L.canCheck, toCall: L.toCall, pot: totalPot(s), rc: s.rc, canRaise: true, opps: liveCount(s) - 1, street: s.street };`);
rep(`    s.cb = Math.max(s.cb, to); s.rc++;\n`, `    s.cb = Math.max(s.cb, to); s.rc++;\n    s.line = [...(s.line || []), { who: s.ord[i], len: STREET_IDX[s.street] + 2, v: vNow }];\n`);
rep(`    let street = null, bets = {}, cb = 0;\n`, `    let street = null, bets = {}, cb = 0; const line = [];\n`);
rep(`(post[a.seat] ||= []).push({ type: a.type,`, `(post[a.seat] ||= []).push({ line: line.slice(), type: a.type,`);
rep(`      if (a.type === 'fold') inHand.delete(a.seat);\n`, `      if (a.type === 'raise') line.push({ who: a.seat, len: STREET_IDX[street] + 2, v: { canCheck: toCall === 0, toCall, pot, rc, canRaise: true, opps, street } });\n      if (a.type === 'fold') inHand.delete(a.seat);\n`);
rep(`  return { pre, post };\n`, `  return { pre, post, line: lineOf(postH, spot) };\n`);
rep(`function actionLik(dist, obs, sb, pot) {`, `function lineOf() { return null; }\nfunction actionLik(dist, obs, sb, pot) {`);
// bluffs shrink with more opponents
rep(`const bl = bluffOf(P, v.street);`, `const bl = bluffOf(P, v.street) * mwOf(P, v.opps);`);
rep(`? q0 * raiseBluffOf(P, v.street) : 0`, `? q0 * raiseBluffOf(P, v.street) * mwOf(P, v.opps) : 0`, 2);
rep(`bl = Math.min(1, bluffOf(P, v.street)), r = pV`, `bl = Math.min(1, bluffOf(P, v.street) * mwOf(P, v.opps)), r = pV`);
// the read
rep(`const SIZE_BINS = [`, `export const mwOf = (P, opps) => (P.mwb != null && opps > 1 ? Math.pow(P.mwb, opps - 1) : 1);
const LINE_W = Object.entries(CLUB_WEIGHTS).map(([a, w]) => [{ ...CLUB_PERSONAS[a] }, w]);
const wCache = new Map(), lineCache = new Map();
const vKey = (r) => r.len + (r.v.canCheck ? 'b' : 'r' + (r.v.toCall / r.v.pot).toFixed(2)) + r.v.opps + '.' + Math.min(4, r.v.rc);
// weight of every hand after one raise on a board: the chance today's pool (all types, by their share) makes it there. Win chance to the power of the opponents, for speed.
function raiseW(board, r) {
  const key = boardKey(board) + '|' + vKey(r); let w = cacheGet(wCache, key); if (w) return w;
  w = new Float32Array(2704); const on = new Set(board);
  for (let a = 0; a < 52; a++) if (!on.has(a)) for (let b = a + 1; b < 52; b++) if (!on.has(b)) {
    const E = Math.pow(equityVsRandom(board, 1, a, b), r.v.opps); let p = 0;
    for (const [P, share] of LINE_W) p += share * lookAct(P, E, r.v)[0];
    w[a * 52 + b] = w[b * 52 + a] = p; }
  return cacheSet(wCache, key, w, 400);
}
// win chance of every hand on this board against the hands the last raiser holds after all of his raises
export function lineE(board, line) {
  const who = line[line.length - 1].who, acts = line.filter(r => r.who === who);
  const key = boardKey(board) + '|' + acts.map(vKey).join('/'); let out = cacheGet(lineCache, key); if (out) return out;
  const W = new Float64Array(2704).fill(1);
  for (const r of acts) { const w = raiseW(board.slice(0, r.len), r); for (let i = 0; i < 2704; i++) W[i] *= w[i]; }
  const num = new Float64Array(2704), den = new Float64Array(2704);
  const tabs = board.length === 5 ? [riverTable(board)] : board.length === 4 ? turnTables(board) : flopTables(board, FLOP_RUNOUTS);
  for (const t of tabs) {
    if (!t.ord) t.ord = Int32Array.from({ length: t.n }, (_, i) => i).sort((x, y) => t.sc[x] - t.sc[y]);
    const all = new Float64Array(52), bef = new Float64Array(52), grp = new Float64Array(52); let tot = 0, cum = 0;
    for (let i = 0; i < t.n; i++) { const w = W[t.c1[i] * 52 + t.c2[i]]; tot += w; all[t.c1[i]] += w; all[t.c2[i]] += w; }
    for (let g = 0; g < t.n;) {
      let e = g, gw = 0; const v = t.sc[t.ord[g]];
      while (e < t.n && t.sc[t.ord[e]] === v) { const i = t.ord[e++], w = W[t.c1[i] * 52 + t.c2[i]]; gw += w; grp[t.c1[i]] += w; grp[t.c2[i]] += w; }
      for (let q = g; q < e; q++) { const i = t.ord[q], x = t.c1[i], y = t.c2[i], k = x * 52 + y, w = W[k];
        num[k] += cum - bef[x] - bef[y] + (gw - grp[x] - grp[y] + w) / 2; den[k] += tot - all[x] - all[y] + w; }
      cum += gw;
      for (let q = g; q < e; q++) { const i = t.ord[q]; for (const c of [t.c1[i], t.c2[i]]) { bef[c] += grp[c]; grp[c] = 0; } }
      g = e;
    }
  }
  out = new Float32Array(2704);
  for (let a = 0; a < 52; a++) for (let b = a + 1; b < 52; b++) { const k = a * 52 + b; if (den[k] > 0) out[k] = out[b * 52 + a] = num[k] / den[k]; }
  return cacheSet(lineCache, key, out, 6000);
}
// how a bot that reads (P.read = 0..1) judges its hand when it faces a bet: one random opponent is swapped for the bettor's real hands
export function readE(P, E, board, line, who, c1, c2) {
  if (!P.read || !line || !line.length || line[line.length - 1].who === who) return E;
  const e1 = equityVsRandom(board, 1, c1, c2), ew = lineE(board, line)[c1 * 52 + c2];
  return Math.max(0.0005, Math.min(0.9995, E * (1 - P.read + P.read * ew / Math.max(1e-6, e1))));
}
const SIZE_BINS = [`);
rep(`const dist = modelDist(P, Eact[k][ci], { ...o.view, maxTo: 1e9 });`, `const dist = modelDist(P, o.view.canCheck ? Eact[k][ci] : readE(P, Eact[k][ci], spot.board.slice(0, o.boardLen), o.line, seat, x, y), { ...o.view, maxTo: 1e9 });`);
rep(`  const E = equityVsRandom(boardOf(ctx, w, st), opps, w.c1[pos], w.c2[pos]);\n  const P = ctx.params[ARCH[w.arch[pos]]];`, `  const bNow = boardOf(ctx, w, st), P = ctx.params[ARCH[w.arch[pos]]], E0 = equityVsRandom(bNow, opps, w.c1[pos], w.c2[pos]);\n  const E = L.canCheck ? E0 : readE(P, E0, bNow, st.line, st.ord[pos], w.c1[pos], w.c2[pos]);`);
rep(`E = equityVsRandom(ctx.board0, opps, x, y); eMemo.set(ek, E); }\n`, `E = equityVsRandom(ctx.board0, opps, x, y); eMemo.set(ek, E); }\n      if (!L.canCheck) E = readE(ctx.params[ARCH[a]], E, ctx.board0, st.line, st.ord[pos], x, y);\n`);
// his own look-ahead knows the same rule
rep(`const lookE = (ctx, t, b, k, j, n) => {`, `const lookR = (ctx, E, b, k, j, line) => readE(ctx.params[ARCH[ctx.pseudo[k].arch[j]]], E, b, line, ctx.st.ord[j], ctx.pseudo[k].c1[j], ctx.pseudo[k].c2[j]);\nconst lookE = (ctx, t, b, k, j, n) => {`);
rep(`lookE(ctx, t, bd, k, o.pos, o.v.opps), o.v)`, `o.v.canCheck ? lookE(ctx, t, bd, k, o.pos, o.v.opps) : lookR(ctx, lookE(ctx, t, bd, k, o.pos, o.v.opps), bd, k, o.pos, o.line), o.v)`);
rep(`obs.push({ pos, type: pick.type,`, `obs.push({ line: st.line, pos, type: pick.type,`);
rep(`    const put = to - st.bets[h]; let ev = 0;\n`, `    const put = to - st.bets[h]; let ev = 0;\n    const myLine = [...(st.line || []), { who: st.ord[h], len: b.length, v: { canCheck: L.canCheck, toCall: L.toCall, pot, rc: st.rc, canRaise: true, opps: n, street: st.street } }];\n`);
rep(`lookE(ctx, now, b, x.k, j, n), { canCheck: false`, `lookR(ctx, lookE(ctx, now, b, x.k, j, n), b, x.k, j, myLine), { canCheck: false`);
// the raises before this decision
rep(`function lineOf() { return null; }`, `export function lineBefore(spot) { let best = []; const p = observedActions(spot).post; for (const k of Object.keys(p)) for (const o of p[k]) { const full = o.type === 'raise' ? [...o.line, { who: +k, len: o.boardLen, v: { ...o.view } }] : o.line; if (full.length > best.length) best = full; } return best; }`);
rep(`  return { pre, post, line: lineOf(postH, spot) };\n`, `  return { pre, post };\n`);
rep(`  const st = buildState(spot);\n  const dead = new Set([...spot.hero, ...spot.board]);\n  // opts.postSpot`, `  const st = buildState(spot); st.line = lineBefore(opts.postSpot || spot);\n  const dead = new Set([...spot.hero, ...spot.board]);\n  // opts.postSpot`);
rep(`function preflopProb(`, `export function preflopProb(`);
fs.writeFileSync(path.join(H, 'engine.gen.mjs'), s);
let m = fs.readFileSync(path.join(H, '../../../../tools/multiseed-price.js'), 'utf8').replace(`'../js/postflop/poolbr.js'`, `'./engine.gen.mjs'`);
fs.writeFileSync(path.join(H, 'multi.gen.mjs'), m);
