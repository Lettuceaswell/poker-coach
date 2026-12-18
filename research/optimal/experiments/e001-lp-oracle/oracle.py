"""E001 step 2: an independent exact oracle for a heads-up river spot.

Reads a spot dumped by export.mjs and, sharing no code with the app's solver:
  1. rebuilds every payoff from the rules (own 7-card evaluator, brute-force card removal);
  2. solves the game EXACTLY as a sequence-form linear program (Koller, Megiddo & von Stengel 1996)
     with HiGHS -> the true game value (unraked spots only: the LP needs zero-sum);
  3. computes an exact best response to the solver's exported strategy -> an independent
     exploitability / NashConv number (works with rake too).
Usage: python oracle.py spot.json
"""
import json, sys, itertools
import numpy as np
from scipy.optimize import linprog
from scipy.sparse import coo_matrix, csr_matrix, vstack, hstack

# ---------------------------------------------------------------- hand evaluator (own code)
def rank5(cs):
    r = sorted((c >> 2 for c in cs), reverse=True)
    flush = len({c & 3 for c in cs}) == 1
    u = sorted(set(r), reverse=True)
    straight = None
    if len(u) == 5:
        if u[0] - u[4] == 4: straight = u[0]
        elif u == [12, 3, 2, 1, 0]: straight = 3
    cnt = sorted(((r.count(x), x) for x in set(r)), reverse=True)
    shape = [c for c, _ in cnt]; order = [x for _, x in cnt]
    if flush and straight is not None: return (8, straight)
    if shape == [4, 1]: return (7, *order)
    if shape == [3, 2]: return (6, *order)
    if flush: return (5, *r)
    if straight is not None: return (4, straight)
    if shape == [3, 1, 1]: return (3, *order)
    if shape == [2, 2, 1]: return (2, *order)
    if shape == [2, 1, 1, 1]: return (1, *order)
    return (0, *r)

def rank7(cs):
    return max(rank5(c) for c in itertools.combinations(cs, 5))

# ---------------------------------------------------------------- load
d = json.load(open(sys.argv[1]))
board, POT, rake = d['board'], d['pot'], d['rake']
hands = [[tuple(map(int, k.split(','))) for k in d['ranges'][p]] for p in (0, 1)]
wts = [np.array([d['ranges'][p][k] for k in d['ranges'][p]]) for p in (0, 1)]
n0, n1 = len(hands[0]), len(hands[1])
strength = [[rank7(list(h) + board) for h in hands[p]] for p in (0, 1)]
compat = np.array([[0.0 if set(a) & set(b) else 1.0 for b in hands[1]] for a in hands[0]])
chance = compat * np.outer(wts[0], wts[1]); chance /= chance.sum()        # P(deal h0, h1)
sign = np.array([[(s0 > s1) - (s0 < s1) for s1 in strength[1]] for s0 in strength[0]], dtype=float)

def rake_of(pot):
    if not rake: return 0.0
    chip = rake.get('chipBB', 0.1)
    return np.floor(min(rake['pct'] * pot, rake['capBB']) / chip + 1e-9) * chip

# ---------------------------------------------------------------- tree (structure from the dump, payoffs rebuilt here)
nodes = {tuple(n['path']): n for n in d['nodes']}
def puts_at(path):
    puts = [0.0, 0.0]
    for i in range(len(path)):
        n = nodes[tuple(path[:i])]; a = n['actions'][path[i]]
        if a['type'] in ('bet', 'raise', 'call', 'allin'): puts[n['player']] = a['amount']
    return puts

def terminal_u(path):
    """(u0, u1) matrices [h0][h1]: net result vs. the chips each player had at the start of the
    river, plus half the starting pot each (so unraked u0 + u1 = 0). Uncalled chips go back unraked."""
    n = nodes[tuple(path)]; puts = puts_at(path)
    if n['type'] == 'fold':
        par = nodes[tuple(path[:-1])]; folder = par['player']; w = 1 - folder
        called = min(puts)
        r = rake_of(POT + 2 * called)
        uw = POT / 2 + called - r; ul = -POT / 2 - called            # winner takes pot + loser's matched chips
        one = np.ones((n0, n1))
        return (uw * one, ul * one) if w == 0 else (ul * one, uw * one)
    assert n['type'] == 'showdown' and abs(puts[0] - puts[1]) < 1e-9
    r = rake_of(POT + 2 * puts[0]); x = POT / 2 + puts[0]
    win, lose, tie = (sign > 0), (sign < 0), (sign == 0)
    u0 = win * (x - r) + lose * (-x) + tie * (-r / 2)
    u1 = lose * (x - r) + win * (-x) + tie * (-r / 2)
    return u0, u1

terminals = [p for p, n in nodes.items() if n['type'] != 'action']
decisions = [p for p, n in nodes.items() if n['type'] == 'action']

# ---------------------------------------------------------------- 3. exact best response to the exported strategy
def sigma(path, p):
    """[hand][action] probabilities of the acting player p at decision node `path`."""
    rows = d['strat']['.'.join(map(str, path))]
    return np.array([rows[','.join(map(str, h))] for h in hands[p]])

def ev_and_br(p):
    """EV of player p under the exported profile, and p's best-response value vs the opponent's strategy."""
    opp = 1 - p
    def rec(path, reach_opp, mode):                     # returns per-hand counterfactual values for p
        n = nodes[tuple(path)]
        if n['type'] != 'action':
            u = terminal_u(path)[p]; ch = chance if p == 0 else chance.T; u = u if p == 0 else u.T
            return (ch * u) @ reach_opp
        s = sigma(path, n['player'])
        if n['player'] == opp:
            return sum(rec(path + (a,), reach_opp * s[:, a], mode) for a in range(s.shape[1]))
        vals = np.stack([rec(path + (a,), reach_opp, mode) for a in range(s.shape[1])], axis=1)
        return vals.max(axis=1) if mode == 'br' else (vals * s).sum(axis=1)
    ones = np.ones(len(hands[opp]))
    return rec((), ones, 'avg').sum(), rec((), ones, 'br').sum()

ev0, br0 = ev_and_br(0); ev1, br1 = ev_and_br(1)
nashconv = (br0 - ev0) + (br1 - ev1)

# ---------------------------------------------------------------- 2. sequence-form LP (zero-sum only)
def seq_index(p):
    """variables: (hand, None) = empty sequence, (hand, (path, a)) = own action a at decision `path`."""
    idx = {}
    for h in range(len(hands[p])):
        idx[(h, None)] = len(idx)
        for path in decisions:
            if nodes[path]['player'] == p:
                for a in range(len(nodes[path]['actions'])): idx[(h, (path, a))] = len(idx)
    return idx
def last_seq(path, p):
    for i in range(len(path) - 1, -1, -1):
        if nodes[tuple(path[:i])]['player'] == p: return (tuple(path[:i]), path[i])
    return None
def constraints(p, idx):
    rows, cols, vals, rhs = [], [], [], []
    r = 0
    for h in range(len(hands[p])):
        rows.append(r); cols.append(idx[(h, None)]); vals.append(1.0); rhs.append(1.0); r += 1
        for path in decisions:
            if nodes[path]['player'] != p: continue
            for a in range(len(nodes[path]['actions'])):
                rows.append(r); cols.append(idx[(h, (path, a))]); vals.append(1.0)
            rows.append(r); cols.append(idx[(h, last_seq(path, p))]); vals.append(-1.0); rhs.append(0.0); r += 1
    return csr_matrix((vals, (rows, cols)), shape=(r, len(idx))), np.array(rhs)

lp_value = None
if not rake:
    ix, iy = seq_index(0), seq_index(1)
    E, e = constraints(0, ix); F, f = constraints(1, iy)
    R, C, V = [], [], []
    for t in terminals:
        u0 = terminal_u(t)[0] * chance
        s0, s1 = last_seq(t, 0), last_seq(t, 1)
        nz0, nz1 = np.nonzero(u0)
        R += [ix[(h, s0)] for h in nz0]; C += [iy[(h, s1)] for h in nz1]; V += list(u0[nz0, nz1])
    A = coo_matrix((V, (R, C)), shape=(len(ix), len(iy))).tocsr()
    # P1 minimises P0's best-response value:  min e'p  s.t.  E'p - A y >= 0,  F y = f,  y >= 0
    ny, np_ = len(iy), E.shape[0]
    c = np.concatenate([np.zeros(ny), e])
    res = linprog(c, A_ub=hstack([A, -E.T]).tocsr(), b_ub=np.zeros(len(ix)),
                  A_eq=hstack([F, csr_matrix((F.shape[0], np_))]).tocsr(), b_eq=f,
                  bounds=[(0, None)] * ny + [(None, None)] * np_, method='highs')
    assert res.status == 0, res.message
    lp_value = res.fun

# ---------------------------------------------------------------- report
s = d['solver']; pct = lambda x: 100 * x / POT
out = {
    'seed': d['seed'], 'raked': bool(rake), 'hands': [n0, n1], 'decisions': len(decisions), 'terminals': len(terminals),
    'lp_value_oop_bb': lp_value,
    'solver_ev_oop_bb': s['evs'][0], 'oracle_ev_oop_bb': ev0, 'oracle_ev_ip_bb': ev1,
    'ev_code_diff_bb': max(abs(s['evs'][0] - ev0), abs(s['evs'][1] - ev1)),          # same strategy, two codebases
    'br_code_diff_bb': max(abs(s['br'][0] - br0), abs(s['br'][1] - br1)),
    'solver_exploit_pct': s['exploitabilityPct'], 'oracle_exploit_pct': pct(nashconv / 2),
    'value_gap_pct': None if lp_value is None else pct(abs(ev0 - lp_value)),          # solver EV vs true game value
}
print(json.dumps(out))
