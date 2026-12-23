"""page.py <loops dir> <page dir>: take A = best XL, take B = best turbo per track (gates: seam >= .85, no voice flag) into the listening page."""
import json, os, re, shutil, sys, glob
L, P = sys.argv[1:3]; J = {r['name']: r for r in json.load(open(L + '/judge.json'))}; R = [r for r in json.load(open(L + '/loops.json')) if 'error' not in r]
META = {'1': ('Lobby Bounce', 'Nu-disco house', 'sam'), '2': ('Jewel Bass', 'Chill future bass', 'kim'), '3': ('Tropical Stack', 'Tropical house', 'cal'),
        '4': ('River Lounge', 'Jazzy lo-fi house', 'carl'), '5': ('Chip Hop', 'Bubbly electro house', 'bea'), '6': ('Gold Button', 'Future funk', 'you')}
for f in glob.glob(P + '/*.mp3'): os.remove(f)
out = []
for k, (title, genre, face) in META.items():
    c = []
    for r in R:
        if r['name'][0] != k: continue
        j = J[r['name']]; ok = r['seam'] >= .85 and j['sung'] < -.22; c.append((ok, j['style'] + .5 * j['fun'] + .5 * j['clean'] + .5 * r['seam'], r))
    c.sort(key=lambda t: t[:2], reverse=True); takes = []
    best = [next((t for t in c if f'_{m}_' in t[2]['name']), None) for m in ('xl', 'turbo')]; c = [t for t in best if t] if all(best) else c   # A = best XL, B = best turbo
    for i, (ok, s, r) in enumerate(c[:2]):
        f = f"{k}{'ab'[i]}.mp3"; shutil.copy(f"{L}/{r['name']}.mp3", f'{P}/{f}'); takes.append(dict(f=f, start=r['start'], len=round(r['len'], 6), peaks=r['peaks'])); print(k + 'AB'[i], r['name'], 'ok' if ok else 'GATED', round(s, 2), f"{r['len']:.0f}s")
    out.append(dict(n=int(k), title=title, genre=genre, face=face, bpm=round(c[0][2]['bpm']), takes=takes))
h = open(P + '/index.html').read(); h, n = re.subn(r'/\*DATA\*/.*?;\n', lambda m: '/*DATA*/' + json.dumps(out, separators=(',', ':')) + ';\n', h, count=1); assert n == 1; open(P + '/index.html', 'w').write(h)
