# Draw the table cast's faces locally (ComfyUI + Z-Image Turbo, the same graph as the v117 rival faces), then pack them into
# one sprite sheet img/faces/table.webp (128px cells, 10 per row) + js/face-map.js. No runtime AI: this runs once on the PC.
#   python3 tools/faces/draw.py [--only name,name] [--seed 11]   (ComfyUI on 127.0.0.1:8188)
#   player faces (I-509): --cast players.json --dir pcplayers --seeds players-seeds.json (one seed per face)
import json, sys, time, urllib.request, os, pathlib
HERE = pathlib.Path(__file__).parent; ROOT = HERE.parent.parent

PRE = ("Stylized 3D cartoon character portrait for a mobile game avatar, head and shoulders, centered, looking at the viewer, "
       "smooth clay-like shading, big expressive face, clean simple shapes, soft rim light, plain solid deep navy blue background, no text, no letters. ")
arg = lambda k, d=None: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
cast = json.load(open(HERE / arg('--cast', 'cast.json')))
SUB = arg('--dir', 'pctable'); OUT = pathlib.Path.home() / 'ComfyUI/output' / SUB; OUT.mkdir(parents=True, exist_ok=True)
SEEDS = json.load(open(HERE / arg('--seeds'))) if arg('--seeds') else {}
only = arg('--only'); seed = int(arg('--seed', 11))
names = only.split(',') if only else list(cast)
def graph(text, prefix, seed):
    return {"1": {"class_type": "UNETLoader", "inputs": {"unet_name": "z_image_turbo_bf16.safetensors", "weight_dtype": "default"}},
      "2": {"class_type": "CLIPLoader", "inputs": {"clip_name": "qwen_3_4b_fp8_mixed.safetensors", "type": "lumina2"}},
      "3": {"class_type": "VAELoader", "inputs": {"vae_name": "ae.safetensors"}},
      "4": {"class_type": "ModelSamplingAuraFlow", "inputs": {"model": ["1", 0], "shift": 3.0}},
      "5": {"class_type": "CLIPTextEncode", "inputs": {"clip": ["2", 0], "text": text}},
      "6": {"class_type": "ConditioningZeroOut", "inputs": {"conditioning": ["5", 0]}},
      "7": {"class_type": "EmptySD3LatentImage", "inputs": {"width": 768, "height": 768, "batch_size": 1}},
      "8": {"class_type": "KSampler", "inputs": {"model": ["4", 0], "positive": ["5", 0], "negative": ["6", 0], "latent_image": ["7", 0], "seed": seed, "steps": 8, "cfg": 1.0, "sampler_name": "res_multistep", "scheduler": "simple", "denoise": 1.0}},
      "9": {"class_type": "VAEDecode", "inputs": {"samples": ["8", 0], "vae": ["3", 0]}},
      "10": {"class_type": "SaveImage", "inputs": {"images": ["9", 0], "filename_prefix": prefix}}}
def post(g):
    r = urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:8188/prompt', json.dumps({"prompt": g}).encode(), {'Content-Type': 'application/json'}))
    return json.load(r)['prompt_id']
ids = {}
for n in names:
    sd = SEEDS.get(n, seed); f = OUT / f'{n}_{sd}.png'
    if f.exists(): continue
    ids[n] = (post(graph(PRE + cast[n], f'{SUB}/{n}_{sd}', sd)), sd)
while ids:
    time.sleep(3)
    for n, (pid, sd) in list(ids.items()):
        h = json.load(urllib.request.urlopen(f'http://127.0.0.1:8188/history/{pid}'))
        if pid in h:
            img = h[pid]['outputs']['10']['images'][0]
            src = pathlib.Path.home() / 'ComfyUI/output' / img['subfolder'] / img['filename']
            os.replace(src, OUT / f'{n}_{sd}.png'); del ids[n]; print('drew', n, flush=True)
print('done')
