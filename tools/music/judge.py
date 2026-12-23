"""judge.py <dir of mp3>: CLAP text match per take (style, menu fit, vocals, mess). A weak judge: it filters takes, Levi's ear picks."""
import sys, json, glob, os, re, subprocess
os.environ.setdefault('HF_HOME', '/mnt/g/ai/hf-cache')
import numpy as np, torch
from transformers import ClapModel, ClapProcessor
M = 'laion/clap-htsat-unfused'; m = ClapModel.from_pretrained(M).eval(); p = ClapProcessor.from_pretrained(M)
TR = json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/tracks.json'))
Q = {'fun': 'fun upbeat lighthearted playful video game menu music', 'serious': 'dark serious aggressive music', 'sung': 'human voice, a person speaking or singing', 'inst': 'synthesizer, bass and drums',
     'clean': 'polished professionally produced music', 'messy': 'noisy distorted low quality recording'}
T = {k: t['tags'].split(',')[0] + ' instrumental' for k, t in TR.items()}
emb = lambda o: o if torch.is_tensor(o) else o.pooler_output
def nrm(v): v = emb(v); return v / v.norm(dim=-1, keepdim=True)
with torch.no_grad():
    tk = list(Q) + list(T); te = nrm(m.get_text_features(**p.tokenizer(list(Q.values()) + list(T.values()), return_tensors='pt', padding=True)))
    R = []
    for f in sorted(glob.glob(sys.argv[1] + '/*.mp3')):
        a = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', '48000', '-'], capture_output=True).stdout, np.float32)
        ch = [a[i:i+480000] for i in range(0, len(a) - 480000 + 1, 480000)]
        x = p.feature_extractor(ch, sampling_rate=48000, return_tensors='pt'); s = (nrm(m.get_audio_features(**x)) @ te.T)
        d = dict(zip(tk, s.mean(0).tolist())); mx = dict(zip(tk, s.max(0)[0].tolist())); n = os.path.basename(f)[:-4]; k = re.match(r'(.+?)_(turbo|xl)_', n)[1]
        r = dict(name=n, style=d[k], fun=d['fun'] - d['serious'], sung=max((s[:, tk.index('sung')] - s[:, tk.index('inst')]).tolist()), clean=d['clean'] - d['messy']); R.append(r)
        print(f"{n:34s} style {r['style']:+.2f}  fun {r['fun']:+.2f}  sung {r['sung']:+.2f}  clean {r['clean']:+.2f}", flush=True)
json.dump(R, open(sys.argv[1] + '/judge.json', 'w'), indent=1)
