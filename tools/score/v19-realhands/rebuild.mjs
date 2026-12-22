// Rebuild the poolbr spot of every stored ClubWPT postflop decision from the hand record (see claims.md R1-R3).
// The record keeps no action log: each decision's `line` holds the street so far; what happened after his last action on a street
// follows from who is still there on the next one. Amounts are rounded to half a BB in the record.
import fs from 'fs'; import os from 'os';
import { POSITIONS } from '../../../js/preflop-tree.js';
export const PROFILE = process.env.PC_PROFILE || os.homedir() + '/.local/share/poker-sync/profiles/lettuceaswell/current.json';
export const loadHands = () => { const c = JSON.parse(JSON.parse(fs.readFileSync(PROFILE)).stores['pc-club-v1']); const seen = new Set(); return [...c.hands, ...c.pinned].filter(h => !seen.has(h.no + ':' + h.t) && seen.add(h.no + ':' + h.t)); };
const RAKE = { pct: 0.05, capBB: 6 };
const parse = (line) => !line || /^(you act first|folded to you)$/.test(line) ? [] : line.split(' · ').map(t => {
  let m = t.match(/^(\S+) (checks?|folds?|limps?|completes?|calls?|bets?|raises?|re-raises?|goes|is)\b(.*)$/); if (!m) return { bad: t };
  const n = [...m[3].matchAll(/\d+(?:\.\d+)?/g)].map(Number);
  return { who: m[1], v: m[2].replace(/s$/, ''), n: n[0], into: n[1] };
}).filter(x => !(x.who === 'folded'));
export function rebuild(h) {
  const n = h.n, P = POSITIONS[n], bb = h.bb || 10, sb = bb / 2, hs = P.indexOf(h.pos), out = [];
  const seat = (p) => p === 'you' ? 0 : ((P.indexOf(p) - hs) % n + n) % n;
  const posOf = (s) => P[(s + hs) % n], sbS = seat('SB') , bbS = seat('BB'), button = n === 2 ? sbS : seat('BTN');
  const D = h.decisions, S = ['preflop', 'flop', 'turn', 'river'];
  const by = Object.fromEntries(S.map(s => [s, D.filter(d => d.street === s)]));
  const inLine = (d) => new Set([...d.vs, ...parse(d.line).map(a => a.who).filter(w => w && w !== 'you')]);
  const run = (heroPre) => { // -> {spots, potFlop}
    const start = Array.from({ length: n }, () => null); // villain start stacks (chips), filled below
    const tot = Array(n).fill(0), hist = []; let bets = Array(n).fill(0), cb = 0, rc = 0, folded = new Set();
    const put = (s, to, type, street) => { const add = to - bets[s]; bets[s] = to; tot[s] += add; hist.push({ street, seat: s, type, amount: to }); };
    const apply = (a, street) => { const s = seat(a.who); if (s < 0 || a.bad) throw new Error('parse ' + JSON.stringify(a));
      if (a.v === 'fold') { folded.add(s); hist.push({ street, seat: s, type: 'fold', amount: bets[s] }); }
      else if (a.v === 'check') hist.push({ street, seat: s, type: 'check', amount: bets[s] });
      else if (a.v === 'bet' || /raise/.test(a.v)) { const to = Math.round(a.n * bb); put(s, to, 'raise', street); if (to > cb) { cb = to; } rc++; }
      else put(s, cb, 'call', street); };
    const order = (street) => { const o = []; const from = street === 'preflop' ? (n === 2 ? sbS : (bbS + 1) % n) : (button + 1) % n; for (let k = 0; k < n; k++) o.push((from + k) % n); return o; };
    const spots = []; let streetLive = null;
    for (let si = 0; si < 4; si++) {
      const st = S[si], ds = by[st];
      bets = Array(n).fill(0); cb = 0; rc = 0;
      if (st === 'preflop') { bets[sbS] = sb; tot[sbS] = sb; bets[bbS] = bb; tot[bbS] = bb; cb = bb; }
      if (!ds.length) { if (st !== 'preflop' && S.slice(si).some(x => by[x].length)) throw new Error('street gap'); if (st === 'preflop') throw new Error('no preflop record'); break; }
      const base = { hist: hist.length, bets: bets.slice(), tot: tot.slice(), cb, rc, folded: new Set(folded) };
      const reset = () => { hist.length = base.hist; bets = base.bets.slice(); for (let i = 0; i < n; i++) tot[i] = base.tot[i]; cb = base.cb; rc = base.rc; folded = new Set(base.folded); };
      const foldsBetween = (acts, liveNow) => { // preflop lines leave the folds out: put them back in act order before the hero
        if (st !== 'preflop') return acts; const said = new Set(acts.map(a => a.who)), res = []; const o = order(st).map(posOf); let i = 0;
        for (const p of o) { if (p === h.pos) break; const mine = acts.filter(a => a.who === p); if (!mine.length && !liveNow.has(p)) res.push({ who: p, v: 'fold' }); else if (mine.length) { res.push(mine[0]); i++; } }
        return res.concat(acts.filter(a => !res.includes(a))); };
      ds.forEach((d, k) => {
        reset();
        const live = inLine(d); let acts = parse(d.line);
        if (st === 'preflop') acts = foldsBetween(acts, new Set(d.vs));
        const exact = (a, i) => { if (a.who !== 'you') return a; const pd = ds.filter((_, j) => j < k)[acts.slice(0, i).filter(x => x.who === 'you').length]; const to = pd && pd.br && /:/.test(pd.br.chosen) ? +pd.br.chosen.split(':')[1] : null; return to != null ? { ...a, n: to } : a; };
        acts.map(exact).forEach(a => apply(a, st));
        for (let s = 1; s < n; s++) if (!d.vs.includes(posOf(s)) && !folded.has(s) && !live.has(posOf(s)) && st !== 'preflop') folded.add(s);
        if (st !== 'preflop') spots.push({ d, street: st, history: hist.map(x => ({ ...x })), bets: bets.slice(), tot: tot.slice(), cb, rc, live: order(st).filter(s => s === 0 || d.vs.includes(posOf(s))) });
      });
      // his last action here, then everyone still owing one
      const last = ds[ds.length - 1], next = S.slice(si + 1).map(s => by[s][0]).find(Boolean); if (!next) break;
      const t = last.br ? last.br.chosen : last.chosen, kind = String(t).split(':')[0];
      if (kind === 'fold' || kind === 'f') break;
      const before = cb, hisRaise = kind === 'raise' || kind === 'bet' || kind === 'r';
      if (hisRaise) { const to = st === 'preflop' ? heroPre : last.br && /:/.test(t) ? +t.split(':')[1] : last.toBB; if (to == null) throw new Error('no size'); put(0, Math.round(to * bb), 'raise', st); cb = Math.max(cb, Math.round(to * bb)); rc++; }
      else if (cb > bets[0]) put(0, cb, 'call', st); else hist.push({ street: st, seat: 0, type: 'check', amount: bets[0] });
      const nl = inLine(next), o = order(st), hi = o.indexOf(0);
      for (let k = 1; k < n; k++) { const s = o[(hi + k) % n]; if (folded.has(s)) continue; const acted = hist.some(x => x.street === st && x.seat === s), owes = bets[s] < cb || !acted;
        if (!owes) continue;
        if (st === 'preflop' && !hisRaise && k + hi >= n && acted && bets[s] === cb) continue;
        if (nl.has(posOf(s))) { if (cb > bets[s]) put(s, cb, 'call', st); else hist.push({ street: st, seat: s, type: 'check', amount: bets[s] }); } else { folded.add(s); hist.push({ street: st, seat: s, type: 'fold', amount: bets[s] }); } }
    }
    return spots;
  };
  let best = null, err = null;
  const pre = by.preflop[by.preflop.length - 1], raised = pre && pre.chosen === 'r';
  const sizes = raised ? Array.from({ length: 200 }, (_, i) => 1.5 + i / 2) : [null];
  for (const z of sizes) { try { const sp = run(z); if (!sp.length) return { spots: [], err: null }; const e = Math.abs(sp[0].tot.reduce((a, b) => a + b, 0) / bb - sp[0].d.pot); if (!best || e < best.e) best = { e, sp }; } catch (x) { err = x.message; } }
  if (!best) return { spots: [], err: err || 'none', n: D.filter(d => d.street !== 'preflop').length };
  for (const s of best.sp) {
    const d = s.d, pot = s.tot.reduce((a, b) => a + b, 0), hs0 = h.start - s.tot[0], eff = Math.round((d.stackBB + d.toCallBB) * bb); // eff = smallest (stack + street bet) among those in
    const toCall = Math.min(s.cb - s.bets[0], Math.max(0, hs0)), stacks = { 0: hs0 / bb };
    const vill = s.live.filter(x => x !== 0), heroEff = hs0 + s.bets[0], agg = [...s.history].reverse().find(x => x.street === s.street && x.type === 'raise' && x.seat !== 0);
    const shorty = eff < heroEff - 5 ? (agg && vill.includes(agg.seat) ? agg.seat : vill[0]) : null;
    for (const v of vill) stacks[v] = Math.max(0, v === shorty ? eff - s.bets[v] : Math.max(10 * Math.round((100 * bb - s.tot[v]) / 10), eff - s.bets[v])) / bb;
    const ok = Math.abs(pot / bb - d.pot) <= 0.6 && Math.abs(toCall / bb - d.toCallBB) <= 0.6 && hs0 >= 0;
    out.push({ no: h.no, t: h.t, d, ok, why: ok ? null : `pot ${pot / bb} vs ${d.pot}, call ${toCall / bb} vs ${d.toCallBB}, stack ${hs0}`,
      spot: { street: s.street, board: d.board.slice(), heroSeat: 0, hero: (d.hero || h.cards).slice(), pot, toCall, currentBet: s.cb, raiseCount: s.rc, bb, sb, rake: RAKE, stacks, live: s.live, history: s.history, reads: {}, button, nSeats: n } });
  }
  return { spots: out, err: null };
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  let tot = 0, ok = 0; const why = {};
  for (const h of loadHands()) { const N = h.decisions.filter(d => d.street !== 'preflop').length; if (!N) continue; tot += N; const r = rebuild(h); if (r.err) why[r.err] = (why[r.err] || 0) + N; for (const s of r.spots) { if (s.ok) ok++; else console.log(h.no, s.d.street, s.why, '|', s.d.line); } }
  console.log({ tot, ok, why });
}
