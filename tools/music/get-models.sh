#!/bin/bash
# ACE-Step 1.5 weights (MIT) for ComfyUI, from Comfy-Org's Hugging Face repo. Resumable; checks SHA-256.
set -euo pipefail
B=https://huggingface.co/Comfy-Org/ace_step_1.5_ComfyUI_files/resolve/main/split_files
M=/mnt/g/ai/ComfyUI/models
get() { f="$M/$1"; mkdir -p "$(dirname "$f")"
  if [ ! -f "$f" ]; then curl -fL --retry 8 --retry-all-errors -C - -sS -o "$f.part" "$B/$1"
    echo "$2  $f.part" | sha256sum -c - && mv "$f.part" "$f"; fi; echo "OK $1"; }
get vae/ace_1.5_vae.safetensors 6de92e3a862acd287e08b024ac90f0783a8635451b728721a33ff03565bcb2bb
get text_encoders/qwen_0.6b_ace15.safetensors fd4590c82153b8ddb67e15a2e7aaa8afa8b83a858c8a9b82a4831063156aa7a7
get diffusion_models/acestep_v1.5_turbo.safetensors 3f6e0797fad420a39bd33979eb6e840e30989e34a3794e843d23b60ec6e422d7
get text_encoders/qwen_4b_ace15.safetensors ffe5ffb855086c2ab55e467e9859fb01894781020a0376484dd19de166b79873
get diffusion_models/acestep_v1.5_xl_sft_bf16.safetensors 3c05ae268353b3540fb1fd7db4fd77ffbda9802ec641b624e15648e030ecf3ce
echo ALL DONE
