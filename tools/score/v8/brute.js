// Gauge v8 exactness oracle. INDEPENDENT of js/postflop/poolbr*: imports only js/cards.js (hand evaluator, rules-tested).
// value(spot, key, ranges, policy) = hero's expected chips-won-minus-chips-put-in from the decision point, in BB, rake included,
// by explicit enumeration of villain combos (joint, weights w) and of villain responses (policy probabilities), with hero's later
// decisions (facing a villain raise) chosen by exact recursion at each information set (best of fold/call; re-raising is not part of
// the toy game). Conventions are listed in SCORE.md. Rake is continuous (not floored); the toy engine tolerance (0.15 BB) covers that.
import { evalHand } from '../../../js/cards.js';

const keyParts = (key) => { const [t, x] = key.split(':'); return { t, x: x == null ? null : +x }; };

export function brute(spot, key, ranges, policy) {
  const bb = spot.bb, hero = spot.heroSeat, live = spot.live, board = spot.board;
  const bets = {}; for (const s of live) bets[s] = 0;
  for (const h of spot.history) if (h.street === spot.street && live.includes(h.seat)) bets[h.seat] = h.amount;
  const curBet = Math.max(0, ...Object.values(bets)); // currentBet from the history; spot.currentBet must agree
  if (curBet !== (spot.currentBet || 0)) throw new Error('history and currentBet disagree');
  const pot0 = spot.pot - Object.values(bets).reduce((a, b) => a + b, 0);
  const heroBet0 = bets[hero];
  const lastRaise0 = Math.max(bb, curBet);
  // seats that still owe an action, in act order starting at hero
  const hi = live.indexOf(hero), cyc = [...live.slice(hi), ...live.slice(0, hi)];
  const needs0 = cyc.filter(s => s === hero || bets[s] < curBet || !spot.history.some(h => h.street === spot.street && h.seat === s));
  const stackOf = (s) => (spot.stacks[s] ?? 100) * bb;
  const villains = live.filter(s => s !== hero);
  // joint combo items
  let items = [{ c: {}, w: 1 }];
  const dead = new Set([...board, ...spot.hero]);
  for (const v of villains) {
    const nx = [];
    for (const it of items) for (const e of ranges[v]) {
      if (e.cards.some(c => dead.has(c))) continue;
      if (Object.values(it.c).some(cc => cc.some(c => e.cards.includes(c)))) continue;
      nx.push({ c: { ...it.c, [v]: e.cards }, w: it.w * e.w });
    }
    items = nx;
  }
  const tw = items.reduce((a, b) => a + b.w, 0); items.forEach(i => { i.w /= tw; });
  const heroScore = evalHand([...spot.hero, ...board]);
  const scoreCache = new Map(); const score = (cards) => { const k = cards[0] * 64 + cards[1]; if (!scoreCache.has(k)) scoreCache.set(k, evalHand([...cards, ...board])); return scoreCache.get(k); };

  const payoff = (st, it) => {
    const alive = live.filter(s => !st.folded.has(s));
    const tot = pot0 + Object.values(st.bets).reduce((a, b) => a + b, 0);
    const sorted = Object.values(st.bets).sort((a, b) => b - a);
    const base = tot - Math.max(0, sorted[0] - (sorted[1] || 0));
    const rake = spot.rake ? Math.min(base * spot.rake.pct, spot.rake.capBB * bb) : 0;
    const paid = st.bets[hero] - heroBet0;
    if (st.folded.has(hero)) return -paid / bb;
    // side pots (engine.js showdown() is the reference): layer the contributions; each layer is won by the best live seat that reached
    // it; a layer nobody else reached (an uncalled excess) goes back to its sole contributor. Rake comes off the main pot first.
    const cons = live.map(s => ({ s, c: st.bets[s] }));
    const levels = [...new Set(cons.map(x => x.c).filter(c => c > 0))].sort((p, q) => p - q);
    const sc = {}; for (const s of alive) sc[s] = s === hero ? heroScore : score(it.c[s]);
    let share = 0, rakeLeft = rake, prev = 0;
    for (const lv of [0, ...levels]) {
      let amt = lv === 0 ? pot0 : cons.reduce((a, x) => a + Math.max(0, Math.min(x.c, lv) - prev), 0);
      if (lv !== 0) prev = lv;
      const cut = Math.min(amt, rakeLeft); rakeLeft -= cut; amt -= cut;
      const elig = alive.filter(s => lv === 0 || st.bets[s] >= lv);
      if (!elig.length || !amt) continue;
      const best = Math.max(...elig.map(s => sc[s]));
      const ws = elig.filter(s => sc[s] === best);
      if (ws.includes(hero)) share += amt / ws.length;
    }
    return (share - paid) / bb;
  };
  const viewOf = (st, seat, it, history) => ({ seat, cards: it.c[seat], board, pot: pot0 + Object.values(st.bets).reduce((a, b) => a + b, 0), toCall: Math.min(st.cur - st.bets[seat], stackOf(seat) - st.bets[seat]),
    currentBet: st.cur, raiseCount: st.rc, street: spot.street, opps: live.filter(s => s !== seat && !st.folded.has(s)).length, history });
  const apply = (st, seat, type, to) => {
    const bets2 = { ...st.bets }, folded = new Set(st.folded); let needs = st.needs.slice(1), cur = st.cur, rc = st.rc, lr = st.lr;
    if (type === 'fold') folded.add(seat);
    else if (type === 'call') bets2[seat] = Math.min(cur, stackOf(seat) + (bets[seat] || 0));
    else if (type === 'raise') {
      to = Math.max(to, cur + lr); to = Math.min(to, stackOf(seat) + (bets[seat] || 0)); bets2[seat] = to; lr = Math.max(lr, to - cur); cur = to; rc++;
      const i = live.indexOf(seat); const after = [...live.slice(i + 1), ...live.slice(0, i)];
      needs = after.filter(s => !folded.has(s));
    }
    return { bets: bets2, folded, needs, cur, rc, lr };
  };
  const history0 = spot.history.slice();
  const play = (st, its, hist) => {
    const alive = live.filter(s => !st.folded.has(s));
    if (!its.length) return 0;
    if (alive.length === 1 || st.needs.length === 0) return its.reduce((a, it) => a + it.w * payoff(st, it), 0);
    const seat = st.needs[0];
    if (seat === hero) {
      const call = play(apply(st, seat, 'call'), its, hist), fold = play(apply(st, seat, 'fold'), its, hist);
      return Math.max(call, fold);
    }
    const groups = new Map();
    for (const it of its) {
      const dist = policy(viewOf(st, seat, it, hist)); const z = dist.reduce((a, b) => a + b.p, 0);
      for (const a of dist) {
        if (a.p <= 0) continue;
        let type = a.type, to = a.to;
        if (st.cur === st.bets[seat] || st.cur === 0) { if (type === 'fold' || type === 'call') type = 'check'; }
        if (type === 'raise' && st.rc >= 3) type = 'call';
        if (type === 'check' && st.cur > st.bets[seat]) type = 'call';
        const k = type + ':' + (type === 'raise' ? to : '');
        if (!groups.has(k)) groups.set(k, { type, to, items: [] });
        groups.get(k).items.push({ c: it.c, w: it.w * a.p / z });
      }
    }
    let tot = 0;
    for (const g of groups.values()) {
      const st2 = g.type === 'check' ? { ...st, needs: st.needs.slice(1) } : apply(st, seat, g.type, g.to);
      tot += play(st2, g.items, hist.concat([{ street: spot.street, seat, type: g.type, amount: st2.bets[seat] }]));
    }
    return tot;
  };
  const { t, x } = keyParts(key);
  let st = { bets, folded: new Set(), needs: needs0, cur: curBet, rc: spot.raiseCount || 0, lr: lastRaise0 };
  if (t === 'fold') st = apply(st, hero, 'fold');
  else if (t === 'check') st = { ...st, needs: st.needs.slice(1) };
  else if (t === 'call') st = apply(st, hero, 'call');
  else if (t === 'bet' || t === 'raise') st = apply(st, hero, 'raise', Math.round(x * bb));
  else throw new Error('bad option key ' + key);
  return play(st, items, history0.concat([{ street: spot.street, seat: hero, type: t, amount: st.bets[hero] }]));
}
