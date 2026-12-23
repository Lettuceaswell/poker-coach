#!/usr/bin/python3 -I
"""gen.py <outdir> [--model turbo|xl] [--seeds 11,22] [--only 1,3] [--secs 72]: ACE-Step 1.5 through local ComfyUI.
Writes <track>_<model>_s<seed>.flac. Starts/stops the comfyui unit only if it was not already up."""
import argparse, fcntl, json, os, shutil, subprocess, sys, time, urllib.request
a = argparse.ArgumentParser(); a.add_argument('out'); a.add_argument('--model', default='turbo'); a.add_argument('--seeds', default='11,22')
a.add_argument('--only', default=''); a.add_argument('--secs', type=float, default=72); a = a.parse_args()
URL = 'http://127.0.0.1:8188'; HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.expanduser('~/ComfyUI/output')
UNET, STEPS, CFG = {'turbo': ('acestep_v1.5_turbo.safetensors', 8, 1.0), 'xl': ('acestep_v1.5_xl_sft_bf16.safetensors', 50, 4.0)}[a.model]
LYR = '[Intro - groovy]\n\n[Main Theme - catchy]\n\n[Instrumental]\n\n[Main Theme - catchy]\n\n[Instrumental]'
def http(p, d=None):
    r = urllib.request.Request(URL + p, json.dumps(d).encode() if d is not None else None, {'Content-Type': 'application/json'})
    return json.loads(urllib.request.urlopen(r, timeout=30).read() or b'{}')
def up():
    try: http('/system_stats'); return True
    except Exception: return False
def graph(t, seed, name):
    N = lambda c, **i: {'class_type': c, 'inputs': i}
    return {'1': N('UNETLoader', unet_name=UNET, weight_dtype='default'),
      '2': N('DualCLIPLoader', clip_name1='qwen_0.6b_ace15.safetensors', clip_name2='qwen_4b_ace15.safetensors', type='ace', device='default'),
      '3': N('VAELoader', vae_name='ace_1.5_vae.safetensors'), '4': N('ModelSamplingAuraFlow', model=['1', 0], shift=3.0),
      '5': N('TextEncodeAceStepAudio1.5', clip=['2', 0], tags=t['tags'], lyrics=LYR, seed=seed, bpm=t['bpm'], duration=a.secs, timesignature='4', language='en',
             keyscale=t['key'], generate_audio_codes=True, cfg_scale=2.0, temperature=0.85, top_p=0.9, top_k=0, min_p=0.0),
      '6': N('ConditioningZeroOut', conditioning=['5', 0]), '7': N('EmptyAceStep1.5LatentAudio', seconds=a.secs, batch_size=1),
      '8': N('KSampler', model=['4', 0], seed=seed, steps=STEPS, cfg=CFG, sampler_name='euler', scheduler='simple', positive=['5', 0], negative=['6', 0], latent_image=['7', 0], denoise=1.0),
      '9': N('VAEDecodeAudio', samples=['8', 0], vae=['3', 0]), '10': N('SaveAudio', audio=['9', 0], filename_prefix='menu/' + name)}
os.makedirs(a.out, exist_ok=True); tracks = json.load(open(HERE + '/tracks.json')); only = a.only.split(',') if a.only else None
with open('/tmp/comfy-agent.lock', 'w') as lk:
    fcntl.flock(lk, fcntl.LOCK_EX); mine = not up()
    if mine: subprocess.run(['systemctl', '--user', 'start', 'comfyui'], check=True)
    try:
        t0 = time.time()
        while not up():
            if time.time() - t0 > 180: sys.exit('ComfyUI did not start')
            time.sleep(1)
        jobs = []
        for s in map(int, a.seeds.split(',')):
            for k, t in tracks.items():
                name = f'{k}_{a.model}_s{s}'
                if (only and k[0] not in only) or os.path.exists(f'{a.out}/{name}.flac'): continue
                jobs.append((name, http('/prompt', {'prompt': graph(t, s, name)})['prompt_id']))
        for name, pid in jobs:
            while not (h := http('/history/' + pid)): time.sleep(1)
            h = h[pid]; au = [x for o in h['outputs'].values() for x in o.get('audio', [])]
            if not au: print('FAILED', name, json.dumps(h['status'])[-1500:], flush=True); continue
            shutil.copy(f"{OUT}/{au[0]['subfolder']}/{au[0]['filename']}", f'{a.out}/{name}.flac'); print(f'{time.time()-t0:.0f}s {name}', flush=True)
    finally:
        if mine: subprocess.run(['systemctl', '--user', 'stop', 'comfyui'])
