# Menu music (made 2026-12-22; take 2a in the app since v178)

ACE-Step 1.5 (MIT) through local ComfyUI. No paid API; nothing runs on the phone but an MP3.

1. `get-models.sh`: weights, 25 GB, checksummed, into /mnt/g/ai/ComfyUI/models.
2. `tracks.json`: the six briefs. `gen.py <dir> --model turbo|xl --seeds 11,22`: about 17 s (turbo) or 75 s (XL-SFT) a take on the 3060.
3. `loop.py` (ComfyUI venv): cuts a whole-bar loop, blends the seam, levels it (target -18 LUFS). MP3s are padded: loop with
   WebAudio `loopStart = start`, `loopEnd = start + len` (loops.json), never `<audio loop>`, which leaves a gap.
4. `judge.py` (ComfyUI venv, HF_HOME=/mnt/g/ai/hf-cache): CLAP style match and a rough voice flag. It filters; Levi's ear picks.
   `laion/larger_clap_music` scores everything 0 in this venv; `clap-htsat-unfused` passed the noise/speech controls.
5. `page.py <loops> <page dir>` (page.html is the template): take A = best XL, take B = best turbo, into the listening page.

Takes, loops and page: /mnt/g/ai/menu-music.

**Levi's pick (2026-12-25): 2a**, the A take (best XL) of brief 2, `2-jewel-bass` (`/mnt/g/ai/menu-music/page/2a.mp3`, 834 KB). He first said 2b from memory, then corrected it to 2a the same day. In the app since v178 as Home music (`audio/menu.mp3`, `js/sfx.js`).

Taken from others (genre and mood only, no melodies): Fall Guys (funk + future bass), Kahoot lobby (a groove under waiting,
its sheet music is marked 120), stock poker tracks (funky/groovy at 120, or lounge jazz).
