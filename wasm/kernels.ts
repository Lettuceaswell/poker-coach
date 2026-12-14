// WASM SIMD hot loops for js/postflop/solver.js. Original code (no b-inary/postflop-solver).
// Every function mirrors its JS twin in solver.js operation for operation, so
// results are bit-identical (wasm never fuses multiply-add; f32 stores round
// the same way). All arguments are byte pointers into the shared arena memory.
// Memory is imported; there is no static data, no allocation, no runtime.

@inline function ldF(p: usize, i: i32): f64 { return load<f64>(p + ((<usize>i) << 3)); }
@inline function stF(p: usize, i: i32, v: f64): void { store<f64>(p + ((<usize>i) << 3), v); }
@inline function ldR(p: usize, i: i32): f64 { return <f64>load<f32>(p + ((<usize>i) << 2)); }
@inline function stR(p: usize, i: i32, v: f64): void { store<f32>(p + ((<usize>i) << 2), <f32>v); }
@inline function ldI(p: usize, i: i32): i32 { return load<i32>(p + ((<usize>i) << 2)); }
// two f32 at i, i+1 -> f64x2
@inline function ldR2(p: usize, i: i32): v128 {
  return f64x2.promote_low_f32x4(v128.load64_zero(p + ((<usize>i) << 2)));
}
@inline function stR2(p: usize, i: i32, v: v128): void {
  v128.store_lane<u64>(p + ((<usize>i) << 2), f32x4.demote_f64x2_zero(v), 0);
}
@inline function ldF2(p: usize, i: i32): v128 { return v128.load(p + ((<usize>i) << 3)); }
@inline function stF2(p: usize, i: i32, v: v128): void { v128.store(p + ((<usize>i) << 3), v); }

// regretTotals(reg, A, n, INV, FLAG)
export function regretTotals(reg: usize, A: i32, n: i32, INV: usize, FLAG: usize): void {
  const n2 = n & ~1;
  memory.fill(INV, 0, (<usize>n) << 3);
  for (let a = 0; a < A; a++) {
    const base = reg + ((<usize>a * <usize>n) << 2);
    let h = 0;
    for (; h < n2; h += 2) {
      const r = ldR2(base, h);
      stF2(INV, h, f64x2.add(ldF2(INV, h), f64x2.add(r, f64x2.abs(r))));
    }
    for (; h < n; h++) {
      const r = ldR(base, h);
      stF(INV, h, ldF(INV, h) + (r + abs<f64>(r)));
    }
  }
  const u: f64 = 1.0 / <f64>A;
  const uv = f64x2.splat(u), one = f64x2.splat(1.0), zero = f64x2.splat(0.0);
  let h = 0;
  for (; h < n2; h += 2) {
    const t = ldF2(INV, h);
    const m = f64x2.gt(t, zero);
    stF2(INV, h, v128.and(f64x2.div(one, t), m));
    stF2(FLAG, h, v128.andnot(uv, m));
  }
  for (; h < n; h++) {
    const t = ldF(INV, h);
    if (t > 0) { stF(INV, h, 1.0 / t); stF(FLAG, h, 0.0); } else { stF(INV, h, 0.0); stF(FLAG, h, u); }
  }
}

// Player node value: val[h] = sum_a p(a,h) * V[a][h]; out[h] += val[h].
// V: action-major rows of `stride` f64.
export function nodeValue(reg: usize, V: usize, stride: i32, A: i32, n: i32, INV: usize, FLAG: usize, val: usize, out: usize): void {
  const n2 = n & ~1;
  memory.fill(val, 0, (<usize>n) << 3);
  for (let a = 0; a < A; a++) {
    const base = reg + ((<usize>a * <usize>n) << 2);
    const va = V + ((<usize>a * <usize>stride) << 3);
    let h = 0;
    for (; h < n2; h += 2) {
      const r = ldR2(base, h);
      const p = f64x2.add(f64x2.mul(f64x2.add(r, f64x2.abs(r)), ldF2(INV, h)), ldF2(FLAG, h));
      stF2(val, h, f64x2.add(ldF2(val, h), f64x2.mul(p, ldF2(va, h))));
    }
    for (; h < n; h++) {
      const r = ldR(base, h);
      stF(val, h, ldF(val, h) + ((r + abs<f64>(r)) * ldF(INV, h) + ldF(FLAG, h)) * ldF(va, h));
    }
  }
  let h = 0;
  for (; h < n2; h += 2) stF2(out, h, f64x2.add(ldF2(out, h), ldF2(val, h)));
  for (; h < n; h++) stF(out, h, ldF(out, h) + ldF(val, h));
}

// reg = k1*r + k2*|r| + V - val  (same association as the JS loop)
export function regretUpdate(reg: usize, V: usize, stride: i32, A: i32, n: i32, val: usize, k1: f64, k2: f64): void {
  const n2 = n & ~1;
  const k1v = f64x2.splat(k1), k2v = f64x2.splat(k2);
  for (let a = 0; a < A; a++) {
    const base = reg + ((<usize>a * <usize>n) << 2);
    const va = V + ((<usize>a * <usize>stride) << 3);
    let h = 0;
    for (; h < n2; h += 2) {
      const r = ldR2(base, h);
      const x = f64x2.add(f64x2.mul(k1v, r), f64x2.mul(k2v, f64x2.abs(r)));
      stR2(base, h, f64x2.sub(f64x2.add(x, ldF2(va, h)), ldF2(val, h)));
    }
    for (; h < n; h++) {
      const r = ldR(base, h);
      stR(base, h, k1 * r + k2 * abs<f64>(r) + ldF(va, h) - ldF(val, h));
    }
  }
}

// Opponent action: R = reach * p(a); sum += wT * R; returns sum of R.
// `reg` and `sum` point at this action's row.
export function oppAction(reg: usize, reach: usize, INV: usize, FLAG: usize, R: usize, sum: usize, wT: f64, n: i32): f64 {
  const n2 = n & ~1;
  let any: f64 = 0;
  const wv = f64x2.splat(wT);
  let h = 0;
  for (; h < n2; h += 2) {
    const r = ldR2(reg, h);
    const cr = f64x2.mul(ldF2(reach, h), f64x2.add(f64x2.mul(f64x2.add(r, f64x2.abs(r)), ldF2(INV, h)), ldF2(FLAG, h)));
    stF2(R, h, cr);
    stR2(sum, h, f64x2.add(ldR2(sum, h), f64x2.mul(wv, cr)));
    any += f64x2.extract_lane(cr, 0) + f64x2.extract_lane(cr, 1);
  }
  for (; h < n; h++) {
    const r = ldR(reg, h);
    const cr = ldF(reach, h) * ((r + abs<f64>(r)) * ldF(INV, h) + ldF(FLAG, h));
    stF(R, h, cr);
    stR(sum, h, ldR(sum, h) + wT * cr);
    any += cr;
  }
  return any;
}

// averageStrategy(sum, A, n, S, stride, TOT)
export function averageStrategy(sum: usize, A: i32, n: i32, S: usize, stride: i32, TOT: usize): void {
  const n2 = n & ~1;
  memory.fill(TOT, 0, (<usize>n) << 3);
  for (let a = 0; a < A; a++) {
    const base = sum + ((<usize>a * <usize>n) << 2);
    let h = 0;
    for (; h < n2; h += 2) stF2(TOT, h, f64x2.add(ldF2(TOT, h), ldR2(base, h)));
    for (; h < n; h++) stF(TOT, h, ldF(TOT, h) + ldR(base, h));
  }
  for (let h = 0; h < n; h++) { const t = ldF(TOT, h); stF(TOT, h, t > 0 ? 1.0 / t : -1.0); }
  const u: f64 = 1.0 / <f64>A;
  for (let a = 0; a < A; a++) {
    const base = sum + ((<usize>a * <usize>n) << 2);
    const sb = S + ((<usize>a * <usize>stride) << 3);
    for (let h = 0; h < n; h++) {
      const inv = ldF(TOT, h);
      stF(sb, h, inv > 0 ? ldR(base, h) * inv : u);
    }
  }
}

// Fold terminal. dO / dP: list descriptors [n, cardFlat, cardOff, c1, c2, same] (i32 pointers).
export function fold(dO: usize, dP: usize, reach: usize, out: usize, CS: usize, v: f64): void {
  const nO = ldI(dO, 0), flat = <usize>ldI(dO, 1), off = <usize>ldI(dO, 2);
  const nP = ldI(dP, 0), c1 = <usize>ldI(dP, 3), c2 = <usize>ldI(dP, 4), same = <usize>ldI(dP, 5);
  let tot: f64 = 0;
  for (let j = 0; j < nO; j++) tot += ldF(reach, j);
  for (let c = 0; c < 52; c++) {
    let t: f64 = 0;
    for (let k = ldI(off, c), k1 = ldI(off, c + 1); k < k1; k++) t += ldF(reach, ldI(flat, k));
    stF(CS, c, t);
  }
  for (let h = 0; h < nP; h++) {
    const s = ldI(same, h);
    const x = tot - ldF(CS, <i32>load<u8>(c1 + h)) - ldF(CS, <i32>load<u8>(c2 + h)) + (s >= 0 ? ldF(reach, s) : 0.0);
    stF(out, h, ldF(out, h) + v * x);
  }
}

// Showdown. d = query descriptor i32[]: 0 m, 1 mo, 2 oIdx, 3 flat, 4 fOff, 5 pcOff,
// 6 pIdx, 7 x(u8), 8 y(u8), 9 lt, 10 le, 11 ltX, 12 leX, 13 ltY, 14 leY.
export function showdown(d: usize, reach: usize, out: usize, amt: f64, TP: usize, PC: usize, CT: usize): void {
  const m = ldI(d, 0), mo = ldI(d, 1);
  const oIdx = <usize>ldI(d, 2), flat = <usize>ldI(d, 3), fOff = <usize>ldI(d, 4), pcOff = <usize>ldI(d, 5);
  let s: f64 = 0;
  stF(TP, 0, 0.0);
  for (let j = 0; j < mo; j++) { s += ldF(reach, ldI(oIdx, j)); stF(TP, j + 1, s); }
  for (let c = 0; c < 52; c++) {
    const k1 = ldI(fOff, c + 1);
    let base = ldI(pcOff, c);
    let t: f64 = 0;
    stF(PC, base++, 0.0);
    for (let k = ldI(fOff, c); k < k1; k++) { t += ldF(reach, ldI(flat, k)); stF(PC, base++, t); }
    stF(CT, c, t);
  }
  const pIdx = <usize>ldI(d, 6), x = <usize>ldI(d, 7), y = <usize>ldI(d, 8);
  const lt = <usize>ldI(d, 9), le = <usize>ldI(d, 10), ltX = <usize>ldI(d, 11), leX = <usize>ldI(d, 12);
  const ltY = <usize>ldI(d, 13), leY = <usize>ldI(d, 14);
  const all = ldF(TP, mo);
  for (let i = 0; i < m; i++) {
    const win = ldF(TP, ldI(lt, i)) - ldF(PC, ldI(ltX, i)) - ldF(PC, ldI(ltY, i));
    const lose = all - ldF(TP, ldI(le, i)) - ldF(CT, <i32>load<u8>(x + i)) + ldF(PC, ldI(leX, i)) -
      ldF(CT, <i32>load<u8>(y + i)) + ldF(PC, ldI(leY, i));
    const o = ldI(pIdx, i);
    stF(out, o, ldF(out, o) + amt * (win - lose));
  }
}

// Showdown with rake (descriptor slot 15 = same: opponent local index of the same two cards, or -1):
// out += amt * (win - lose) - rk * (compatible opponent reach). Same operation order as the JS rake branch.
export function showdownRake(d: usize, reach: usize, out: usize, amt: f64, rk: f64, TP: usize, PC: usize, CT: usize): void {
  const m = ldI(d, 0), mo = ldI(d, 1);
  const oIdx = <usize>ldI(d, 2), flat = <usize>ldI(d, 3), fOff = <usize>ldI(d, 4), pcOff = <usize>ldI(d, 5);
  let s: f64 = 0;
  stF(TP, 0, 0.0);
  for (let j = 0; j < mo; j++) { s += ldF(reach, ldI(oIdx, j)); stF(TP, j + 1, s); }
  for (let c = 0; c < 52; c++) {
    const k1 = ldI(fOff, c + 1);
    let base = ldI(pcOff, c);
    let t: f64 = 0;
    stF(PC, base++, 0.0);
    for (let k = ldI(fOff, c); k < k1; k++) { t += ldF(reach, ldI(flat, k)); stF(PC, base++, t); }
    stF(CT, c, t);
  }
  const pIdx = <usize>ldI(d, 6), x = <usize>ldI(d, 7), y = <usize>ldI(d, 8);
  const lt = <usize>ldI(d, 9), le = <usize>ldI(d, 10), ltX = <usize>ldI(d, 11), leX = <usize>ldI(d, 12);
  const ltY = <usize>ldI(d, 13), leY = <usize>ldI(d, 14), same = <usize>ldI(d, 15);
  const all = ldF(TP, mo);
  for (let i = 0; i < m; i++) {
    const cx = ldF(CT, <i32>load<u8>(x + i)), cy = ldF(CT, <i32>load<u8>(y + i));
    const win = ldF(TP, ldI(lt, i)) - ldF(PC, ldI(ltX, i)) - ldF(PC, ldI(ltY, i));
    const lose = all - ldF(TP, ldI(le, i)) - cx + ldF(PC, ldI(leX, i)) - cy + ldF(PC, ldI(leY, i));
    const sm = ldI(same, i);
    const compat = all - cx - cy + (sm >= 0 ? ldF(reach, sm) : 0.0);
    const o = ldI(pIdx, i);
    stF(out, o, ldF(out, o) + (amt * (win - lose) - rk * compat));
  }
}
