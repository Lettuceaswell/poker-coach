# Pack the drawn faces (tools/faces/draw.py) into img/faces/table.webp: 10 a row, 128 px cells, in js/faces.js NAMES order.
import json, pathlib
from PIL import Image
HERE = pathlib.Path(__file__).parent; ROOT = HERE.parent.parent; SRC = pathlib.Path.home() / 'ComfyUI/output/pctable'
names = list(json.load(open(HERE / 'cast.json'))); C = 10; S = 128; R = -(-len(names) // C)
sheet = Image.new('RGB', (C * S, R * S), (14, 22, 38))
missing = []
for i, n in enumerate(names):
    f = SRC / f'{n}_11.png'
    if not f.exists(): missing.append(n); continue
    im = Image.open(f).convert('RGB'); w, h = im.size
    m = int(w * 0.12); im = im.crop((m, int(h * 0.02), w - m, int(h * 0.02) + w - 2 * m))  # head and shoulders, a little tighter
    sheet.paste(im.resize((S, S), Image.LANCZOS), ((i % C) * S, (i // C) * S))
sheet.save(ROOT / 'img/faces/table.webp', 'WEBP', quality=82, method=6)
print('packed', len(names) - len(missing), 'missing', missing[:5], (ROOT / 'img/faces/table.webp').stat().st_size, 'bytes')
