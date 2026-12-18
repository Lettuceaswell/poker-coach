"""E002 oracle: an independent check of the app's TURN and depth-limited FLOP solves.
Shares no code with the solver. From the dump it takes only the tree's shape (who acts, which sizes,
which cards can be dealt) and the per-card average strategy. Its own: hand evaluator, chance weighting
(each card not on the board or in either hand equally likely), card removal, payoffs, rake, the
depth-limited leaf (a turn close is worth its showdown equity over every river card: the same shortened
game the solver plays, NOT real poker), the best response, and (unraked turn, small ranges) a
sequence-form LP for the exact game value.   python oracle.py spot.json [--lp]
Run 4 (node lock): if the dump lists `locked` path keys (real cards), a best response keeps those nodes
at the dumped strategy: the solver's restricted best response. Without `locked`, nothing changes.
"""
import json, sys, itertools
import numpy as np
from scipy.optimize import linprog
from scipy.sparse import coo_matrix, csr_matrix, hstack

# ---------------------------------------------------------------- 7-card evaluator (own code, counting method)
def rank7(cs):
    rs = [c >> 2 for c in cs]; ss = [c & 3 for c in cs]
    cnt = [0] * 13
    for r in rs: cnt[r] += 1
    def straight_top(mask_ranks):
        m = set(mask_ranks)
        for top in range(12, 3, -1):
            if all((top - k) in m for k in range(5)): return top
        if {12, 0, 1, 2, 3} <= m: return 3
        return None
    for s in range(4):
        fr = sorted((rs[i] for i in range(7) if ss[i] == s), reverse=True)
        if len(fr) >= 5:
            sf = straight_top(fr)
            if sf is not None: return (8, sf)
            flush = (5, *fr[:5])
            break
    else:
        flush = None
    quads = [r for r in range(12, -1, -1) if cnt[r] == 4]
    trips = [r for r in range(12, -1, -1) if cnt[r] == 3]
    pairs = [r for r in range(12, -1, -1) if cnt[r] == 2]
    if quads:
        q = quads[0]; k = max(r for r in range(13) if cnt[r] and r != q); return (7, q, k)
    if trips and (len(trips) >= 2 or pairs):
        t = trips[0]; p = max([x for x in trips[1:]] + pairs); return (6, t, p)
    if flush: return flush
    st = straight_top([r for r in range(13) if cnt[r]])
    if st is not None: return (4, st)
    singles = [r for r in range(12, -1, -1) if cnt[r] == 1]
    if trips: return (3, trips[0], *singles[:2])
    if len(pairs) >= 2:
        k = max([r for r in range(13) if cnt[r] and r not in pairs[:2]]); return (2, pairs[0], pairs[1], k)
    if pairs: return (1, pairs[0], *singles[:3])
    return (0, *singles[:5])

# ---------------------------------------------------------------- load
d = json.load(open(sys.argv[1])); WANT_LP = '--lp' in sys.argv
board0, POT, rake = d['board'], d['pot'], d['rake']
hands = [[tuple(map(int, k.split(','))) for k in d['ranges'][p]] for p in (0, 1)]
wts = [np.array([d['ranges'][p][k] for k in d['ranges'][p]]) for p in (0, 1)]
n0, n1 = len(hands[0]), len(hands[1])
compat = np.array([[0.0 if set(a) & set(b) else 1.0 for b in hands[1]] for a in hands[0]])
chance = compat * np.outer(wts[0], wts[1]); chance /= chance.sum()
has = [np.array([[c in h for c in range(52)] for h in hands[p]]) for p in (0, 1)]   # [hand][card]
nodes = {tuple(n['path']): n for n in d['nodes']}
LOCKED = set(d.get('locked') or [])

def rake_of(T):
    if not rake: return 0.0
    chip = rake.get('chipBB', 0.1)
    return np.floor(min(rake['pct'] * T, rake['capBB']) / chip + 1e-9) * chip

# strength on a full 5-card board, cached; -1 for hands blocked by the board
_str = {}
def strength(bd):
    key = tuple(sorted(bd))
    if key not in _str:
        out = []
        for p in (0, 1):
            a = np.full(len(hands[p]), -1, dtype=np.int64)
            for i, h in enumerate(hands[p]):
                if h[0] in bd or h[1] in bd: continue
                r = rank7(list(h) + list(bd)); v = 0
                for x in (r + (0,) * 6)[:6]: v = v * 16 + x
                a[i] = v
            out.append(a)
        _str[key] = out
    return _str[key]

def outcome(bd):
    """win/lose/tie indicator matrices [h0][h1] on a final board (zero where either hand is blocked)."""
    s0, s1 = strength(bd)
    ok = (s0[:, None] >= 0) & (s1[None, :] >= 0)
    return ok & (s0[:, None] > s1[None, :]), ok & (s0[:, None] < s1[None, :]), ok & (s0[:, None] == s1[None, :])

_eq = {}
def equity_leaf(bd):
    """Average (win, lose, tie) over every runout to 5 cards that misses both hands. The number of such
    runouts is the same for every compatible hand pair, so the average is a plain sum / count."""
    key = tuple(sorted(bd))
    if key not in _eq:
        rest = [c for c in range(52) if c not in bd]; k = 5 - len(bd)
        W = np.zeros((n0, n1)); L = np.zeros((n0, n1)); T = np.zeros((n0, n1))
        for run in itertools.combinations(rest, k):
            w, l, t = outcome(list(bd) + list(run))
            free = ~(has[0][:, run].any(axis=1))[:, None] & ~(has[1][:, run].any(axis=1))[None, :]
            W += w & free; L += l & free; T += t & free
        cnt = len(rest) - 4; cnt = cnt if k == 1 else cnt * (cnt - 1) // 2
        _eq[key] = (W / cnt, L / cnt, T / cnt)
    return _eq[key]

def walk_state(path):
    """board, chips each player put in beyond the starting pot, and the dealt cards, along `path`."""
    bd = list(board0); committed = [0.0, 0.0]; puts = [0.0, 0.0]; dealt = []
    for i in range(len(path)):
        n = nodes[tuple(path[:i])]
        if n['type'] == 'chance':
            bd.append(path[i]); dealt.append(path[i]); committed = [committed[0] + puts[0], committed[1] + puts[1]]; puts = [0.0, 0.0]
        else:
            a = n['actions'][path[i]]
            if a['type'] in ('bet', 'raise', 'call', 'allin'): puts[n['player']] = a['amount']
    return bd, [committed[0] + puts[0], committed[1] + puts[1]], dealt

def terminal_u(path):
    """(u0, u1) [h0][h1], net vs chips at the start of this spot plus half the starting pot each (unraked: u0+u1=0)."""
    n = nodes[tuple(path)]; bd, tot, _ = walk_state(path)
    if n['type'] == 'fold':
        folder = nodes[tuple(path[:-1])]['player']; w = 1 - folder
        called = min(tot); r = rake_of(POT + 2 * called)
        uw = POT / 2 + called - r; ul = -POT / 2 - called
        one = np.ones((n0, n1)); return (uw * one, ul * one) if w == 0 else (ul * one, uw * one)
    assert abs(tot[0] - tot[1]) < 1e-9, (path, tot)
    r = rake_of(POT + 2 * tot[0]); x = POT / 2 + tot[0]
    if n['type'] == 'showdown': assert len(bd) == 5; w, l, t = [m.astype(float) for m in outcome(bd)]
    else: assert n['type'] == 'runout' and len(bd) < 5; w, l, t = equity_leaf(bd)
    return w * (x - r) + l * (-x) + t * (-r / 2), l * (x - r) + w * (-x) + t * (-r / 2)

_tu = {}
def tu(path):
    k = tuple(path)
    if k not in _tu: _tu[k] = terminal_u(path)
    return _tu[k]

def sigma(path, p):
    rows = d['strat']['.'.join(map(str, path))]
    A = len(nodes[tuple(path)]['actions'])
    return np.array([rows.get(','.join(map(str, h)), [1.0 / A] * A) for h in hands[p]])  # blocked hands: never reached

def ev_and_br(p):
    opp = 1 - p
    ch = chance if p == 0 else chance.T
    def rec(path, reach_opp, mode):
        n = nodes[tuple(path)]
        if n['type'] == 'chance':
            cards = n['cards']; K = None; v = 0
            for c in cards:
                # hands holding the dealt card can't be here; their value is 0 on this branch
                child = rec(path + (c,), reach_opp * ~has[opp][:, c], mode) * ~has[p][:, c]
                v = v + child
            # every hand pair that is still live sees exactly K cards it doesn't block
            K = len(cards) - 4
            return v / K
        if n['type'] != 'action':
            u = tu(path)[p]; u = u if p == 0 else u.T
            return (ch * u) @ reach_opp
        s = sigma(path, n['player'])
        if n['player'] == opp:
            return sum(rec(path + (a,), reach_opp * s[:, a], mode) for a in range(s.shape[1]))
        vals = np.stack([rec(path + (a,), reach_opp, mode) for a in range(s.shape[1])], axis=1)
        free = '.'.join(map(str, path)) not in LOCKED
        return vals.max(axis=1) if mode == 'br' and free else (vals * s).sum(axis=1)
    ones = np.ones(len(hands[opp]))
    return rec((), ones, 'avg').sum(), rec((), ones, 'br').sum()

ev0, br0 = ev_and_br(0); ev1, br1 = ev_and_br(1)
nashconv = (br0 - ev0) + (br1 - ev1)

# ---------------------------------------------------------------- sequence-form LP (unraked, small ranges)
lp_value = None
if WANT_LP and not rake:
    decisions = [p for p, n in nodes.items() if n['type'] == 'action']
    terminals = [p for p, n in nodes.items() if n['type'] in ('fold', 'showdown', 'runout')]
    def last_seq(path, p):
        for i in range(len(path) - 1, -1, -1):
            n = nodes[tuple(path[:i])]
            if n['type'] == 'action' and n['player'] == p: return (tuple(path[:i]), path[i])
        return None
    def seq_index(p):
        idx = {}
        for h in range(len(hands[p])):
            idx[(h, None)] = len(idx)
            for path in decisions:
                if nodes[path]['player'] == p:
                    for a in range(len(nodes[path]['actions'])): idx[(h, (path, a))] = len(idx)
        return idx
    def constraints(p, idx):
        rows, cols, vals, rhs = [], [], [], []; r = 0
        for h in range(len(hands[p])):
            rows.append(r); cols.append(idx[(h, None)]); vals.append(1.0); rhs.append(1.0); r += 1
            for path in decisions:
                if nodes[path]['player'] != p: continue
                for a in range(len(nodes[path]['actions'])): rows.append(r); cols.append(idx[(h, (path, a))]); vals.append(1.0)
                rows.append(r); cols.append(idx[(h, last_seq(path, p))]); vals.append(-1.0); rhs.append(0.0); r += 1
        return csr_matrix((vals, (rows, cols)), shape=(r, len(idx))), np.array(rhs)
    ix, iy = seq_index(0), seq_index(1)
    E, e = constraints(0, ix); F, f = constraints(1, iy)
    R, C, V = [], [], []
    for t in terminals:
        _, _, dealt = walk_state(t)
        m = chance.copy()
        for c in dealt: m = m * (~has[0][:, c])[:, None] * (~has[1][:, c])[None, :]
        K = len(nodes[tuple(t[:len(t) - 1 - 0])]['cards']) - 4 if False else None
        # probability of the dealt cards: 1/K per chance level, K = cards left minus the 4 in the two hands
        prob = 1.0; bd = len(board0)
        for _ in dealt: prob /= (52 - bd - 4); bd += 1
        u0 = tu(t)[0] * m * prob
        s0, s1 = last_seq(t, 0), last_seq(t, 1)
        nz0, nz1 = np.nonzero(u0)
        R += [ix[(h, s0)] for h in nz0]; C += [iy[(h, s1)] for h in nz1]; V += list(u0[nz0, nz1])
    A = coo_matrix((V, (R, C)), shape=(len(ix), len(iy))).tocsr()
    ny, np_ = len(iy), E.shape[0]
    c = np.concatenate([np.zeros(ny), e])
    res = linprog(c, A_ub=hstack([A, -E.T]).tocsr(), b_ub=np.zeros(len(ix)),
                  A_eq=hstack([F, csr_matrix((F.shape[0], np_))]).tocsr(), b_eq=f,
                  bounds=[(0, None)] * ny + [(None, None)] * np_, method='highs')
    assert res.status == 0, res.message
    lp_value = res.fun

s = d['solver']; pct = lambda x: 100 * x / POT
print(json.dumps({
    'seed': d['seed'], 'street': d['street'], 'sym': d['sym'], 'raked': bool(rake), 'hands': [n0, n1], 'isomorphism': s.get('isomorphism'),
    'nodes': len(nodes), 'iterations': s['iterations'],
    'lp_value_oop_bb': lp_value, 'solver_ev_oop_bb': s['evs'][0], 'oracle_ev_oop_bb': ev0, 'oracle_ev_ip_bb': ev1,
    'ev_code_diff_bb': max(abs(s['evs'][0] - ev0), abs(s['evs'][1] - ev1)),
    'br_code_diff_bb': max(abs(s['br'][0] - br0), abs(s['br'][1] - br1)),
    'solver_exploit_pct': s['exploitabilityPct'], 'oracle_exploit_pct': pct(nashconv / 2),
    'exploit_diff_pct': abs(s['exploitabilityPct'] - pct(nashconv / 2)),
    'value_gap_pct': None if lp_value is None else pct(abs(ev0 - lp_value)),
    **({'locked_nodes': len(LOCKED), 'locked_player': d.get('lockedPlayer'), 'solver_br_bb': s['br'], 'oracle_br_bb': [br0, br1]} if LOCKED else {}),
}))
