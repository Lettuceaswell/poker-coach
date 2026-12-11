// Closed-form ClubWPT pool policy (what the pool bots do preflop), per tree node and hand class, per archetype.
// Imports CLUB_PERSONAS and CLUB_WEIGHTS from js/bots.js (never copies them). Mirrors js/bots.js decide(), preflop branch:
//   s = chen(hand) + bonus + (rng-0.5)*noise*20      bonus +1 on the BTN and the CO
//   no raise yet (limps do not count):  s >= raise -> raise ; else s >= play -> call/limp ; else fold
//   facing a raise:  s >= threeBet (and < 4 raises) -> raise ; else s >= play + log2(1+toCallBB)*1.6/stick -> call ;
//                    else call if toCall <= 0.5 BB ; else fold
// s is uniform on [c+bonus-w/2, c+bonus+w/2], w = noise*20, so every threshold probability is a clamp ramp.
// Tree mapping (the tree has one raise size and capped cold calls / limps): an act the tree lacks hands its mass on:
// no raise act -> call; no fold act (a free check) -> call; no call act (limp or cold call over the cap) -> fold.
import crypto from 'crypto';
import { CLUB_PERSONAS, CLUB_WEIGHTS } from '../js/bots.js';
import { chen } from '../js/cards.js';
import { classCards } from './limp-lock.js';
import { STACK } from '../js/preflop-tree.js';

export const ARCH = Object.keys(CLUB_PERSONAS);
export const ARCH_W = ARCH.map(k => CLUB_WEIGHTS[k]);
export const PERSONA_HASH = crypto.createHash('sha256')
  .update(JSON.stringify({ CLUB_PERSONAS, CLUB_WEIGHTS })).digest('hex').slice(0, 16);

const CHEN = Array.from({ length: 169 }, (_, c) => chen(classCards(c)));
const clamp01 = x => (x < 0 ? 0 : x > 1 ? 1 : x);

// P(row) over [fold, call, raise] for one archetype, class, situation. has = [hasFold, hasCall, hasRaise].
export function poolRow(P, c, bonus, unopened, toCall, has, limped = false) {
  const w = P.noise * 20, base = CHEN[c] + bonus;
  const G = T => clamp01((base + w / 2 - T) / w); // P(s >= T)
  let pR, pC;
  if (unopened) {
    pR = G(limped && P.iso ? P.raise - P.iso : P.raise); // iso: lower raise bar behind a limp (bots.js decide)
    pC = Math.max(0, G(P.play) - pR);
  } else {
    pR = G(P.threeBet);
    const need = P.play + Math.log2(1 + toCall) * 1.6 / (P.pstick ?? P.stick); // mirrors bots.js decide (pstick)
    pC = Math.max(0, G(need) - pR);
  }
  let pF = Math.max(0, 1 - pR - pC);
  if (!unopened && toCall <= 0.5) { pC += pF; pF = 0; }
  if (!has[2]) { pC += pR; pR = 0; }
  if (!has[0]) { pC += pF; pF = 0; }
  if (!has[1]) { pF += pC; pC = 0; }
  return [pF, pC, pR];
}

// Per decision node: situation key. info = { key: Int32Array(nodes) (-1 = terminal), keys: [{unopened,toCall,bonus,has}] }
export function nodeSituations(L) {
  const nodes = L.tree.nodes, names = L.tree.names, n = L.tree.n;
  const key = new Int32Array(nodes.length).fill(-1), keys = [], idx = new Map();
  const bonusOf = p => (names[p] === 'BTN' || names[p] === 'CO' ? 1 : 0);
  const sb = names.indexOf('SB'), bb = names.indexOf('BB');
  const bets0 = names.map((_, i) => (i === sb ? 0.5 : i === bb ? 1 : 0));
  const stack = [[0, bets0, 0]];
  while (stack.length) {
    const [id, bets, raises] = stack.pop();
    const nd = nodes[id];
    if (nd.term) continue;
    const cur = Math.max(...bets), toCall = cur - bets[nd.p];
    const has = [nd.acts.some(a => a.t === 'f'), nd.acts.some(a => a.t === 'c'), nd.acts.some(a => a.t === 'r')];
    const unopened = raises === 0;
    // limped: someone other than this seat and the BB has 1 BB in (a limp or the SB complete), as bots.js counts limpers
    const limped = unopened && bets.some((b, i) => i !== nd.p && i !== bb && b === 1);
    const k = `${unopened ? 'U' : 'F'}|${unopened ? 0 : toCall}|${bonusOf(nd.p)}|${has.map(Number).join('')}${limped ? '|L' : ''}`;
    let ki = idx.get(k);
    if (ki === undefined) { ki = keys.length; idx.set(k, ki); keys.push({ unopened, toCall: unopened ? 0 : toCall, bonus: bonusOf(nd.p), has, limped }); }
    key[id] = ki;
    for (const a of nd.acts) {
      const b = bets.slice();
      if (a.t === 'c') b[nd.p] = cur; else if (a.t === 'r') b[nd.p] = a.to;
      stack.push([a.next, b, raises + (a.t === 'r' ? 1 : 0)]);
    }
  }
  return { key, keys };
}

// table[arch][keyIdx] = Float32Array(169*3) of [fold, call, raise]; arch index ARCH.length = the weights-mixed pool.
export function lockTables(keys) {
  const out = [];
  for (let a = 0; a <= ARCH.length; a++) {
    out.push(keys.map(k => {
      const t = new Float32Array(169 * 3);
      for (let c = 0; c < 169; c++) {
        let r = [0, 0, 0];
        if (a < ARCH.length) r = poolRow(CLUB_PERSONAS[ARCH[a]], c, k.bonus, k.unopened, k.toCall, k.has, k.limped);
        else for (let j = 0; j < ARCH.length; j++) {
          const q = poolRow(CLUB_PERSONAS[ARCH[j]], c, k.bonus, k.unopened, k.toCall, k.has, k.limped);
          for (let i = 0; i < 3; i++) r[i] += ARCH_W[j] * q[i];
        }
        t.set(r, c * 3);
      }
      return t;
    }));
  }
  return out;
}
