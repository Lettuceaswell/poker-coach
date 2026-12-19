# Builds winning-store.json from tools/score/v13-face/returning-store.json (the frozen gauge's seeded player).
# Same keys and structure; only the values listed in CHANGES below are edited. Rating log is replayed with js/rating.js
# (replay-rating.mjs) so r0/r1/rd and pc-rating-v1.table are the app's own Glicko-2 output for the edited right/wrong flags.
import json, subprocess, os, copy
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.abspath(os.path.join(here, '../../../../..'))
src = json.load(open(os.path.join(root, 'tools/score/v13-face/returning-store.json')))
S = copy.deepcopy(src)
J = lambda k: json.loads(S[k]); P = lambda k, v: S.__setitem__(k, json.dumps(v, separators=(',', ':')))

# ---- 1. hand results (pc-club-v1): BB = chips / 10 ----
NET = {28: -30, 37: 520, 43: -95, 38: -85, 22: -180, 18: -400, 12: 260}
# ---- 2. graded table decisions flipped from mistake to the coach's pick: (hand no, lossBB) ----
FLIP = {(28, 65.3), (37, 139.4), (25, 18.7)}
club = J('pc-club-v1'); flipped = []
for h in club['hands']:
    if h['no'] in NET: h['net'] = NET[h['no']]
    for d in h['decisions']:
        b = d.get('br')
        if b and (h['no'], b.get('lossBB')) in FLIP and d.get('gcls') == 'r':
            pick = next(o for o in b['opts'] if o['k'] == b['pick'])
            b['chosen'] = b['pick']; b['chosenLabel'] = b['pickLabel']; b['chosenBB'] = b['bestBB']; b['lossBB'] = 0
            b['tier'] = 'best'; b['chosenHi'] = pick['hi']
            d['chosen'] = {'f': 'f', 'c': 'c', 'b': 'r', 'r': 'r'}[b['pick'][0]] if b['pick'][0] in 'fcbr' else d['chosen']
            d['grade'] = 'Best'; d['gcls'] = 'g'
            if d.get('rs'): d['rs']['verdict'] = 'Right: ' + d['rs']['verdict'].replace(' more than', ' more than the other choices').split(' more than')[0] + ' more than the other choices, on average.'
            flipped.append((h['no'], b['pick']))
assert len(flipped) == 3, flipped
h28 = next(h for h in club['hands'] if h['no'] == 28); h28.update(folded=True, foldStreet='flop', showdown=False, street='flop', shown=[], board=h28['board'][:3])
h37 = next(h for h in club['hands'] if h['no'] == 37); h37.update(folded=False, showdown=False, street='turn'); h37.pop('foldStreet', None)
# stacks: top up to 1000 when a hand ends below 1000 (the store's own pattern, stacks: 'topup')
st = 1000; top = 0
for h in sorted(club['hands'], key=lambda h: h['no']):
    h['start'] = st; e = st + h['net']
    if e < 1000: st = 1000; top += 1
    else: st = e
P('pc-club-v1', club)
tot = sum(h['net'] for h in club['hands'])
pc = J('poker-coach-v1'); pc['session']['net'] = tot; pc['session']['topups'] = top
pc['table']['players'][0]['stack'] = st - 10
P('poker-coach-v1', pc)

# ---- 3. the leak record (pc-club-post-v1): the three flipped spots taken off n-mistakes / loss / acts, sequence codes +1 (right bit) ----
cp = J('pc-club-post-v1')['ids']
def flipseq(L, idx):
    for k in ('f', 'l'):
        s = L['seq'][k]; c = s[idx]; assert (ord(c) - 97) % 2 == 0, (s, idx); L['seq'][k] = s[:idx] + chr(ord(c) + 1) + s[idx + 1:]
def take(L, act, loss):
    L['m'] -= 1; L['loss'] = round(L['loss'] - loss, 3)
    L['acts'][act] -= 1; L['actLoss'][act] = round(L['actLoss'][act] - loss, 3)
    if not L['acts'][act]: del L['acts'][act]; del L['actLoss'][act]
    if not L['acts']: del L['acts']; del L['actLoss']
LC = cp['club-post-light-call']; flipseq(LC, 8); take(LC, 'raise', 65.3); LC['maxLoss'] = 29.6
H = LC['habits']['ft-nothing']; flipseq(H, 7); take(H, 'raise', 65.3)
OF = cp['club-post-over-fold']; flipseq(OF, 5); take(OF, 'fold', 139.4); OF['maxLoss'] = 10.1
H = OF['habits']['ft-big-hand']; flipseq(H, 1); take(H, 'fold', 139.4)
BH = cp['club-post-big-hand-check']; flipseq(BH, 4); take(BH, 'size', 18.7); BH['maxLoss'] = 15.7
o = J('pc-club-post-v1'); o['ids'] = cp; P('pc-club-post-v1', o)

# ---- 4. Table Rating (pc-rating-v1) + the week's check-up (pc-checkup-v1) ----
RFLIP = ['211', '469', '544', '38', '669', '343', '342', '43', '565', 'ck194', 'ck215', 'ck7', 'ck202', 'ck358', 'ck231', 'ck356']
out = json.loads(subprocess.check_output(['node', '-e', f"""
import('{here}/replay-rating.mjs').then(m => {{ const r = {S['pc-rating-v1']}; const x = m.replay(r.log, new Set({json.dumps(RFLIP)}));
  console.log(JSON.stringify({{ v: 1, table: {{ r: x.table.r, rd: x.table.rd, vol: x.table.vol, day: x.table.day, n: x.table.n }}, balanced: null, log: x.log }})); }});"""]))
P('pc-rating-v1', out)
ck = J('pc-checkup-v1'); spots = {q['id']: q for q in json.load(open(os.path.join(root, 'data/checkup-spots.json')))['spots']}
W = ck['weeks']['2026-W51']
for a in W['answers']:
    if 'ck%d' % a['id'] in RFLIP and not a['ok']: a.update(ok=True, lossBB=0, key=spots[a['id']]['pick'])
W['stamp'].update(k=sum(a['ok'] for a in W['answers']), per100=round(100 * sum(a['lossBB'] for a in W['answers']) / len(W['answers']), 1), r=round(out['table']['r']), rd=round(out['table']['rd']))
P('pc-checkup-v1', ck)

json.dump(S, open(os.path.join(here, 'winning-store.json'), 'w'), indent=0)
print('net BB', tot / 10, 'topups', top, 'final stack', st, 'rating', round(out['table']['r']), 'rd', round(out['table']['rd']), 'peak', max(e['r1'] for e in out['log']),
      'last5', [round(e['r1']) for e in out['log'][-5:]], 'checkup', W['stamp'])
for k in src: assert k in S
print('changed keys:', [k for k in src if src[k] != S[k]])
