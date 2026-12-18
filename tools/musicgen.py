"""Gera trilhas por seção com MusicGen (facebook/musicgen-small, CPU).
Uso: python tools/musicgen.py pasta_saida  (lê CUES abaixo ou um json com [{"id","prompt","dur","seeds"}])"""
import json, sys, time, torch, numpy as np, scipy.io.wavfile as w
from pathlib import Path
from transformers import AutoProcessor, MusicgenForConditionalGeneration
torch.set_num_threads(4)
out = Path(sys.argv[1]); cues = json.load(open(sys.argv[2]))
model_id = sys.argv[3] if len(sys.argv) > 3 else "facebook/musicgen-small"
p = AutoProcessor.from_pretrained(model_id); m = MusicgenForConditionalGeneration.from_pretrained(model_id)
sr = m.config.audio_encoder.sampling_rate
for c in cues:
    for s in c.get("seeds", [1]):
        f = out / f"{c['id']}-{s}.wav"
        if f.exists(): continue
        torch.manual_seed(s); t = time.time()
        x = p(text=[c["prompt"]], padding=True, return_tensors="pt")
        a = m.generate(**x, max_new_tokens=int(c.get("dur", 30) * 50), do_sample=True, guidance_scale=3.5)
        w.write(f, sr, a[0, 0].numpy().astype(np.float32))
        print(f.name, f"{time.time()-t:.0f}s", flush=True)
