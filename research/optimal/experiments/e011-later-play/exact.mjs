// E011 oracle: exact value of every option of a heads-up turn spot against the pool model, his later play the best there is. See claims.md.
import { _parts as P, modelDist, equityVsRandom, ARCH } from '../../../../js/postflop/poolbr.js';
import { scoreHands } from '../../../../js/postflop/eval7.js';
const { prepare, actAt, legalAt, totalPot, rootOptions, normalizeEntries, settlePlan, settleWith } = P;
export function exactTurn(spot, { maxRaises = 3, pool = 'clubwpt', foldShift = 0 } = {}) {
  const ctx = prepare(spot, {}, pool), st0 = ctx.st, h = st0.h, v = 1 - h, m = st0.m; if (m !== 2 || spot.board.length !== 4) throw new Error('heads-up turns only');
  const p = ctx.post[st0.ord[v]], keep = []; for (let i = 0; i < p.n; i++) if (p.w[i] > p.total * 1e-6) keep.push(i);
  const N = keep.length, A = Int8Array.from(keep, i => p.a[i]), C1 = Int8Array.from(keep, i => p.c1[i]), C2 = Int8Array.from(keep, i => p.c2[i]), W = Float64Array.from(keep, i => p.w[i]);
  { let t = 0; for (const x of W) t += x; for (let i = 0; i < N; i++) W[i] /= t; }
  const rivers = []; for (let c = 0; c < 52; c++) if (!spot.board.includes(c) && !spot.hero.includes(c)) rivers.push(c);
  const vs = new Int32Array(N), one = new Int32Array(1);
  const R = rivers.map(c => { const b = [...spot.board, c]; scoreHands(b, C1, C2, N, vs); scoreHands(b, [spot.hero[0]], [spot.hero[1]], 1, one);
    return { c, b, cmp: Int8Array.from(vs, x => Math.sign(one[0] - x)), ok: Uint8Array.from(vs, (_, i) => (C1[i] === c || C2[i] === c ? 0 : 1)), E: null }; });
  const eq = (b) => Float64Array.from(A, (_, i) => (b.includes(C1[i]) || b.includes(C2[i]) ? 0 : equityVsRandom(b, 1, C1[i], C2[i]))), turnE = eq(spot.board), n44 = 44;
  let nodes = 0;
  const show = (st) => { const plan = settlePlan(st, ctx.rake); return [-1, 0, 1].map(s => settleWith(plan, (j) => (j === h ? 1 + s : 1))); }; // he loses, splits, wins
  function menu(st) {
    if (st.rc - st.base >= maxRaises || /* the count runs over the whole hand; the cap is per street */ !legalAt(st, h).canRaise) return legalAt(st, h).canCheck ? [{ type: 'check' }] : [{ type: 'fold' }, { type: 'call' }];
    return rootOptions(st, spot).filter(o => o.type !== 'raise' || legalAt(st, h).canCheck || o.to !== Math.round(st.cb * 3.5));
  }
  function ev(st, Q, r) { // Q = chance of each world here (r: the river, null on the turn)
    nodes++; const V = new Float64Array(N);
    if (st.term === 'fold') { V.fill(settlePlan(st, ctx.rake).fixed); return V; }
    if (st.term) { const w = show(st); if (r) { for (let i = 0; i < N; i++) V[i] = w[r.cmp[i] + 1]; return V; } for (const x of R) for (let i = 0; i < N; i++) if (x.ok[i]) V[i] += w[x.cmp[i] + 1] / n44; return V; }
    if (st.street === 'river' && !r) { st = { ...st, base: st.rc }; for (const x of R) { const q = new Float64Array(N); let any = 0; for (let i = 0; i < N; i++) if (x.ok[i]) any += q[i] = Q[i] / n44; if (!(any > 0)) continue; const U = ev(st, q, x); for (let i = 0; i < N; i++) if (x.ok[i]) V[i] += U[i] / n44; } return V; }
    if (st.toAct === h) { let best = null, top = -Infinity; for (const o of menu(st)) { const U = ev(actAt(st, h, o.type, o.to), Q, r); let s = 0; for (let i = 0; i < N; i++) s += Q[i] * U[i]; if (s > top) { top = s; best = U; } } return best; }
    const L = legalAt(st, v), E = r ? (r.E ||= eq(r.b)) : turnE, memo = new Map(), cols = new Map(), view = { canCheck: L.canCheck, toCall: L.toCall, pot: totalPot(st), cb: st.cb, rc: st.rc, canRaise: L.canRaise, maxTo: L.maxTo, sb: st.sb, opps: 1, street: st.street };
    for (let i = 0; i < N; i++) { if (!(Q[i] > 0)) continue; const k = A[i] + E[i] / 2; let e = memo.get(k); if (!e) memo.set(k, e = normalizeEntries(L, P.shiftFold(modelDist(ctx.params[ARCH[A[i]]], E[i], view), foldShift)));
      for (const [key, x] of e) { let c = cols.get(key); if (!c) cols.set(key, c = { type: x.type, to: x.to, p: new Float64Array(N) }); c.p[i] = x.p; } }
    for (const c of cols.values()) { const q = new Float64Array(N); let any = 0; for (let i = 0; i < N; i++) any += q[i] = Q[i] * c.p[i]; if (!(any > 1e-12)) continue; const U = ev(actAt(st, v, c.type, c.to), q, r); for (let i = 0; i < N; i++) V[i] += c.p[i] * U[i]; }
    return V;
  }
  st0.base = st0.rc - (spot.history || []).filter(a => a.street === 'turn' && a.type === 'raise').length;
  const options = rootOptions(st0, spot).map(o => { const U = ev(actAt(st0, h, o.type, o.to), W, null); let s = 0; for (let i = 0; i < N; i++) s += W[i] * U[i]; return { key: o.key, bb: s / st0.bb }; });
  return { options, nodes, worlds: N };
}
