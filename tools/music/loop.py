"""loop.py <in.flac...> --out DIR : cut each take into a seamless whole-bar loop, level it, write padded MP3 + JSON.
MP3 adds silence at its ends, so the file is [tail of loop][loop][head of loop]; players loop from `start` for `len` seconds
(any start inside the padding is seamless, because the audio is periodic there). Run with ~/ComfyUI/.venv/bin/python."""
import argparse, json, os, re, subprocess
import numpy as np
from concurrent.futures import ProcessPoolExecutor
SR, HOP, PAD = 48000, 480, 0.25
TR = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tracks.json')))
def load(p):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(r, np.float32).reshape(-1, 2).copy()
def feats(m):
    n = 4096; k = (len(m) - n) // HOP; w = np.hanning(n); S = np.empty((k, 96), np.float32)
    f = np.fft.rfftfreq(n, 1 / SR); e = np.geomspace(40, 14000, 97); idx = np.searchsorted(f, e)
    for i in range(k):
        c = np.concatenate([[0], np.cumsum(np.abs(np.fft.rfft(m[i*HOP:i*HOP+n] * w)) ** 2)])
        S[i] = c[np.maximum(idx[1:], idx[:-1] + 1)] - c[idx[:-1]]
    return np.log1p(1e3 * S / S.max())
def job(a):
    p, out = a; name = os.path.splitext(os.path.basename(p))[0]; tr = TR[re.match(r'(.+?)_(turbo|xl)_', name)[1]]
    x = load(p); m = x.mean(1); F = feats(m); fps = SR / HOP
    on = np.maximum(np.diff(F, axis=0), 0).sum(1); on -= on.mean()
    ac = np.correlate(on, on, 'full')[len(on)-1:]                       # tempo near the asked bpm, from 4..16-beat lags
    bpms = np.arange(tr['bpm'] * .94, tr['bpm'] * 1.06, .02)
    sc = [sum(np.interp(60 / b * k * fps, np.arange(len(ac)), ac) for k in (4, 8, 12, 16)) for b in bpms]; bpm = float(bpms[int(np.argmax(sc))])
    G = F - F.mean(0); W = int(1.5 * fps); best = None
    lo = int(4 * 240 / bpm / 4 * fps)                                    # skip the first 4 beats
    for bars in (24, 20, 16, 12):
        L0 = bars * 240 / bpm * fps
        for L in range(int(L0 - 6), int(L0 + 7)):
            hi = len(G) - L - W - int(2 * fps)
            if hi <= lo + W: continue
            A, B = G[:len(G)-L], G[L:]; cs = lambda v: np.concatenate([[0], np.cumsum(v)])
            ab, aa, bb = cs((A*B).sum(1)), cs((A*A).sum(1)), cs((B*B).sum(1)); s = np.arange(lo + W, hi)
            g = lambda c: c[s + W] - c[s - W]; r = g(ab) / np.sqrt(g(aa) * g(bb) + 1e-9)
            kick = on[s] / (on.max() + 1e-9)                              # start on a hit
            t = r + .06 * kick + .008 * bars; i = int(np.argmax(t))
            if best is None or t[i] > best[0]: best = (float(t[i]), float(r[i]), int(s[i]), L, bars)
    if best is None: return dict(name=name, error='no loop')
    _, sim, s, L, bars = best; s, L = s * HOP + 2048 - 960, L * HOP       # window centre, 20 ms ahead of the hit
    w = 24000; ref = m[s-w:s+w]; seg = m[s+L-w-1440:s+L+w+1440]; n = len(seg) + len(ref)   # sample-exact length, +-30 ms
    cc = np.fft.irfft(np.fft.rfft(seg, n) * np.conj(np.fft.rfft(ref, n)), n)[:2881]; L += int(np.argmax(cc)) - 1440
    M, S = x.mean(1), (x[:, 0] - x[:, 1]) / 2; wd = S.std() / (M.std() + 1e-9)
    if wd > .5: S = S * .5 / wd; x = np.stack([M + S, M - S], 1)         # very wide mixes go thin on a phone's mono speaker
    y = x[s:s+L].copy(); f = int(.04 * SR); t = np.linspace(0, np.pi / 2, f)[:, None]
    y[-f:] = y[-f:] * np.cos(t) + x[s-f:s] * np.sin(t)
    q = int(PAD * SR); z = np.concatenate([y[-q:], y, y[:q]]); raw = f'{out}/{name}.f32'; z.astype(np.float32).tofile(raw)
    src = ['-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', raw]
    e = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', *src, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    I = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', e)[-1]); pk = float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', e)[-1]); gain = min(-18 - I, -1.5 - pk)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', *src, '-af', f'volume={gain}dB', '-c:a', 'libmp3lame', '-b:a', '160k', f'{out}/{name}.mp3'], check=True); os.remove(raw)
    env = np.abs(y).max(1); pts = np.array_split(env, 120); r10 = [float(np.sqrt((c**2).mean())) for c in np.array_split(y.mean(1), 8)]
    mid, side = y.mean(1), (y[:, 0] - y[:, 1]) / 2; sp = np.abs(np.fft.rfft(mid[:2**20])) ** 2; fr = np.fft.rfftfreq(min(len(mid), 2**20), 1/SR); T = sp.sum()
    return dict(name=name, bpm=round(bpm, 2), asked=tr['bpm'], bars=bars, start=PAD, len=L / SR, seam=round(sim, 3), lufs_in=I, gain=round(gain, 1), clipped=float((np.abs(x) > .999).mean()),
        quiet_part=round(min(r10) / max(r10), 2), bass=round(float(sp[fr < 150].sum() / T), 2), air=round(float(sp[fr > 5000].sum() / T), 4), width=round(float(side.std() / (mid.std() + 1e-9)), 2), peaks=[round(float(c.max()), 2) for c in pts])
if __name__ == '__main__':
    os.environ['OMP_NUM_THREADS'] = '1'; a = argparse.ArgumentParser(); a.add_argument('files', nargs='+'); a.add_argument('--out', required=True); a = a.parse_args(); os.makedirs(a.out, exist_ok=True)
    with ProcessPoolExecutor(6) as ex: R = list(ex.map(job, [(f, a.out) for f in a.files]))
    json.dump(R, open(a.out + '/loops.json', 'w'), indent=1)
    for r in R: print({k: v for k, v in r.items() if k != 'peaks'})
