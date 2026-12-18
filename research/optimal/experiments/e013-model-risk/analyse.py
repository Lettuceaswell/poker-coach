"""E013 analysis: regret of the baseline pick under each changed pool model.  python3 analyse.py"""
import json, glob, collections, statistics as st
rows = [json.loads(l) for f in ['results.jsonl'] for l in open(f)]
models = json.load(open('models.json'))
by = collections.defaultdict(dict)
for r in rows:
    assert 'error' not in r, r
    by[r['m']][r['i']] = r
base = by[0]; N = len(base)
fam = lambda k: {'fold': 'fold', 'check': 'passive', 'call': 'passive', 'bet': 'aggressive', 'raise': 'aggressive'}[k.split(':')[0]]
def regret(m, i):
    """BB the baseline pick gives up under model m; sizes within a kind count as the same play (best size of that kind)."""
    b, r = base[i], by[m][i]
    kind = fam(b['pick'])
    mine = max(o['bb'] for o in r['opts'] if fam(o['key']) == kind)
    best = max(o['bb'] for o in r['opts'])
    return best - mine
bar = lambda i: max(0.5, 0.03 * base[i]['potBB'])
one = [m for m, M in enumerate(models) if M['kind'] == 'one']; joint = [m for m, M in enumerate(models) if M['kind'] == 'joint']
missing = [m for m in one + joint if len(by[m]) != N]
out = {'spots': N, 'models_one': len(one), 'models_joint': len(joint), 'missing_models': missing}
one = [m for m in one if m not in missing]; joint = [m for m in joint if m not in missing]
flip_one = {i: [models[m]['name'] for m in one if regret(m, i) > bar(i)] for i in base}
never = [i for i in base if not flip_one[i]]
out['never_flip_one_at_a_time_pct'] = round(100 * len(never) / N, 1)
jr = [regret(m, i) for m in joint for i in base]
out['joint_mean_regret_bb'] = round(st.mean(jr), 3)
out['joint_flip_rate_pct'] = round(100 * sum(regret(m, i) > bar(i) for m in joint for i in base) / len(jr), 1)
worst = {i: max(regret(m, i) for m in joint) for i in base}
out['spots_never_flip_joint_pct'] = round(100 * sum(all(regret(m, i) <= bar(i) for m in joint) for i in base) / N, 1)
# what the pick is worth: baseline pick vs the best option of another kind, under the baseline model
def edge(i):
    b = base[i]; kind = fam(b['pick'])
    mine = max(o['bb'] for o in b['opts'] if fam(o['key']) == kind)
    oth = [o['bb'] for o in b['opts'] if fam(o['key']) != kind]
    return mine - max(oth) if oth else 0.0
out['baseline_mean_edge_bb'] = round(st.mean(edge(i) for i in base), 2)
# drivers: mean regret per behaviour (both directions)
drv = collections.defaultdict(list); drvflip = collections.Counter()
for m in one:
    for i in base:
        drv[models[m]['name']].append(regret(m, i)); drvflip[models[m]['name']] += regret(m, i) > bar(i)
out['drivers'] = sorted(((k, round(st.mean(v), 3), drvflip[k]) for k, v in drv.items()), key=lambda x: -x[1])
# by rung and by street/players
def group(keyf):
    g = collections.defaultdict(list)
    for i in base: g[keyf(base[i])].append(i)
    return {k: {'n': len(v), 'never_flip_one_pct': round(100 * sum(1 for i in v if not flip_one[i]) / len(v)),
                'joint_mean_regret_bb': round(st.mean(regret(m, i) for m in joint for i in v), 2),
                'joint_flip_pct': round(100 * sum(regret(m, i) > bar(i) for m in joint for i in v) / (len(v) * len(joint))),
                'mean_edge_bb': round(st.mean(edge(i) for i in v), 2)} for k, v in sorted(g.items())}
out['by_rung'] = group(lambda r: r['rung'].replace('club-post-', ''))
out['by_spot_type'] = group(lambda r: f"{r['street']} {r['n']}-way")
out['by_pick_kind'] = group(lambda r: fam(r['pick']))
out['fragile_spots'] = sorted(((base[i]['id'], base[i]['pick'], round(worst[i], 1), flip_one[i]) for i in base if flip_one[i]), key=lambda x: -x[2])
json.dump(out, open('summary.json', 'w'), indent=1)
print(json.dumps({k: v for k, v in out.items() if k != 'fragile_spots'}, indent=1)); print('fragile', len(out['fragile_spots']))
for f in out['fragile_spots'][:45]: print(f)
