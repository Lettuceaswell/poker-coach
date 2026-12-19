# I-509 Pick The Closest Regular: the player face set. 12 bases, each with 6 one-trait neighbours (one per trait),
# painted with the same graph and style as the bot faces (draw.py --cast players.json --dir pcplayers), each neighbour on
# its base's seed so it looks like the base with one thing changed. Writes tools/faces/players.json and js/player-faces.js.
#   python3 tools/faces/players.py            (writes players.json; paint: draw.py --cast players.json --dir pcplayers2 --seeds players-seeds.json)
#   review: python3 tools/faces/players.py --sheet  -> contact sheets in /tmp; list the true ones in players-ok.json
#   python3 tools/faces/players.py --pack     (ships approved faces to img/faces/p and js/player-faces.js)
import json, pathlib
HERE = pathlib.Path(__file__).parent; ROOT = HERE.parent.parent
TRAITS = ['gender', 'skin', 'hair', 'color', 'extra', 'top']
VALUES = {
  'gender': ['man', 'woman'],
  'skin': ['light', 'tan', 'brown', 'dark'],
  'hair': ['short', 'long', 'curly', 'buzz', 'ponytail'],
  'color': ['black', 'brown', 'blonde', 'red', 'grey'],
  'extra': ['none', 'glasses', 'cap', 'beanie'],
  'top': ['hoodie', 'jacket', 'sweater', 'tee', 'shirt'],
}
WORDS = {  # what each value says in the picker (plain words)
  'gender': {'man': 'Man', 'woman': 'Woman'},
  'skin': {'light': 'Light', 'tan': 'Tan', 'brown': 'Brown', 'dark': 'Dark'},
  'hair': {'short': 'Short', 'long': 'Long', 'curly': 'Curly', 'buzz': 'Buzz cut', 'ponytail': 'Ponytail'},
  'color': {'black': 'Black', 'brown': 'Brown', 'blonde': 'Blonde', 'red': 'Red', 'grey': 'Grey'},
  'extra': {'none': 'Nothing', 'glasses': 'Glasses', 'cap': 'Cap', 'beanie': 'Beanie'},
  'top': {'hoodie': 'Hoodie', 'jacket': 'Jacket', 'sweater': 'Sweater', 'tee': 'T-shirt', 'shirt': 'Shirt'},
}
BASES = [  # gender, skin, hair, color, extra, top: spread so every value appears
  ('man', 'light', 'short', 'brown', 'none', 'hoodie'),
  ('woman', 'light', 'long', 'blonde', 'none', 'sweater'),
  ('man', 'dark', 'buzz', 'black', 'cap', 'jacket'),
  ('woman', 'dark', 'curly', 'black', 'glasses', 'jacket'),
  ('man', 'tan', 'curly', 'black', 'glasses', 'shirt'),
  ('woman', 'tan', 'ponytail', 'brown', 'cap', 'tee'),
  ('man', 'brown', 'short', 'black', 'beanie', 'tee'),
  ('woman', 'brown', 'long', 'black', 'none', 'hoodie'),
  ('man', 'light', 'long', 'red', 'none', 'tee'),
  ('woman', 'light', 'short', 'red', 'glasses', 'shirt'),
  ('man', 'tan', 'short', 'grey', 'glasses', 'sweater'),
  ('woman', 'dark', 'ponytail', 'grey', 'beanie', 'sweater'),
]
TOPS = {'hoodie': 'a red hoodie', 'jacket': 'a navy bomber jacket', 'sweater': 'a mustard knit sweater', 'tee': 'a plain white t-shirt', 'shirt': 'a light blue button-up shirt'}
EXTRA = {'none': '', 'glasses': ' and round black glasses', 'cap': ' and a dark green baseball cap', 'beanie': ' and a grey knit beanie'}
# v2 prompts (2026-12-18 review: v1 ignored skin and often gender): identity first, skin anchored to a people, clear gender cues
SKIN = {'light': ('white', 'pale fair skin'), 'tan': ('Latino', 'olive tan skin'), 'brown': ('South Asian', 'medium brown skin'), 'dark': ('Black', 'very dark brown skin')}
def hair(t):
    c = t['color'] + (' ' if t['color'] != 'blonde' else ' ')
    who = t['gender']
    return {'short': f'short neat {c}hair', 'long': f'long straight {c}hair past the shoulders', 'curly': f'big curly {c}hair',
            'buzz': f'a very short {c}buzz cut', 'ponytail': f'{c}hair in a long ponytail hanging forward over one shoulder'}[t['hair']].replace('  ', ' ')
def prompt(t):
    folk, skin = SKIN[t['skin']]
    if t['skin'] == 'tan' and t['gender'] == 'woman': folk = 'Latina'
    who = f"a {folk} man in his 30s with a masculine jaw" if t['gender'] == 'man' else f"a {folk} woman in her 30s with a soft feminine face, long eyelashes and small stud earrings"
    return f"Portrait of {who}, {skin}, {hair(t)}{EXTRA[t['extra']]}, wearing {TOPS[t['top']]}, a friendly confident smile."
key = lambda t: '-'.join(t[k] for k in TRAITS)
faces = {}
RESEED = json.load(open(HERE / 'players-reseed.json')) if (HERE / 'players-reseed.json').exists() else {}  # faces that failed the eye review, repainted on a new seed
for bi, b in enumerate(BASES):
    base = dict(zip(TRAITS, b))
    for k in [None] + TRAITS:
        t = dict(base)
        if k:
            vs = VALUES[k]; t[k] = vs[(vs.index(t[k]) + 1) % len(vs)]
        fid = key(t)
        if fid in faces: continue
        faces[fid] = {'t': t, 'base': bi, 'seed': RESEED.get(fid, 200 + bi), 'prompt': prompt(t)}
json.dump({k: v['prompt'] for k, v in faces.items()}, open(HERE / 'players.json', 'w'), indent=0)
json.dump({k: v['seed'] for k, v in faces.items()}, open(HERE / 'players-seeds.json', 'w'), indent=0)
import sys
ids = list(faces); bases = [key(dict(zip(TRAITS, b))) for b in BASES]
SRC = pathlib.Path.home() / 'ComfyUI/output/pcplayers2'  # v2 prompts
# players-ok.json: ids whose picture was checked by eye against every label (gender, skin, hair, colour, on top, wearing).
# A face ships only if painted AND approved; a base only with all six neighbours approved. Labels must never lie.
OK = set(json.load(open(HERE / 'players-ok.json'))) if (HERE / 'players-ok.json').exists() else set()
if '--pack' in sys.argv:
    have = lambda fid: fid in OK and (SRC / f"{fid}_{faces[fid]['seed']}.png").exists()
    ids = [i for i in ids if have(i)]
    bases = [b for bi, b in enumerate(bases) if have(b) and sum(not have(i) for i, f in faces.items() if f['base'] == bi) <= 1]  # a base ships with at most one neighbour missing; its tap falls back to the nearest face (face-pick.js step)
js = ('// I-509 Pick The Closest Regular: the painted player faces (tools/faces/players.py; one file each, img/faces/p/<id>.webp).\n'
      '// Each id is its traits in TRAITS order. BASES are the first screen of the picker. Generated: do not edit by hand.\n'
      f'export const TRAITS = {json.dumps(TRAITS)};\n'
      f'export const VALUES = {json.dumps(VALUES)};\n'
      f'export const WORDS = {json.dumps(WORDS)};\n'
      f'export const BASES = {json.dumps(bases)};\n'
      f'export const FACES = {json.dumps(ids)};\n')
open(ROOT / 'js/player-faces.js', 'w').write(js)
print(len(faces), 'faces')

# --pack: crop like pack.py and write img/faces/p/<id>.webp (192 px: sharp at 96 px on a 2x phone)
import sys
if '--pack' in sys.argv:
    from PIL import Image
    DST = ROOT / 'img/faces/p'; DST.mkdir(parents=True, exist_ok=True)
    for old in DST.glob('*.webp'):
        if old.stem not in ids: old.unlink()
    missing = []; total = 0
    for fid, f in faces.items():
        src = SRC / f"{fid}_{f['seed']}.png"
        if fid not in ids: missing.append(fid); continue
        im = Image.open(src).convert('RGB'); w, h = im.size
        m = int(w * 0.12); im = im.crop((m, int(h * 0.02), w - m, int(h * 0.02) + w - 2 * m))
        out = DST / f'{fid}.webp'; im.resize((192, 192), Image.LANCZOS).save(out, 'WEBP', quality=80, method=6); total += out.stat().st_size
    print('packed', len(faces) - len(missing), 'missing', len(missing), total, 'bytes')

if '--sheet' in sys.argv:  # contact sheets for the eye review, 28 a page, each labelled with its traits
    from PIL import Image, ImageDraw
    got = [i for i in faces if (SRC / f"{i}_{faces[i]['seed']}.png").exists()]
    for part in range(0, len(got), 28):
        sub = got[part:part + 28]; S = 160; C = 7
        o = Image.new('RGB', (C * S, -(-len(sub) // C) * (S + 34)), (14, 22, 38)); d = ImageDraw.Draw(o)
        for i, fid in enumerate(sub):
            x = (i % C) * S; y = (i // C) * (S + 34); a = fid.split('-')
            o.paste(Image.open(SRC / f"{fid}_{faces[fid]['seed']}.png").convert('RGB').resize((S, S)), (x, y))
            d.text((x + 3, y + S + 2), f"{part + i} " + '-'.join(a[:3]), fill='white'); d.text((x + 3, y + S + 16), '-'.join(a[3:]), fill='white')
        o.save(f'/tmp/player-faces-sheet-{part // 28}.png'); print(f'/tmp/player-faces-sheet-{part // 28}.png', len(sub))
