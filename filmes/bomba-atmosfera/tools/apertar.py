"""Encurta pausas da narração usando os tempos das palavras (whisper).
Uso: python tools/apertar.py roteiro.yaml audio/narracao-original.wav audio/narracao.words-original.json audio/narracao.wav"""
import sys, json, re, yaml, numpy as np, soundfile as sf
rot, src, words, out = sys.argv[1:5]
a, sr = sf.read(src, dtype='float32')
w = json.load(open(words)); w = w.get('words', w) if isinstance(w, dict) else w
# primeira palavra de cada seção
cenas = yaml.safe_load(open(rot))['cenas']
secs = set(); i = 0
for c in cenas:
    n = len(c['texto'].split())
    if c.get('secao'): secs.add(i)
    i += n
segs = []; pos = 0
for k in range(len(w) - 1):
    e, s = w[k]['end'], w[k + 1]['start']; g = s - e
    if k + 1 in secs: alvo = 0.45
    elif re.search(r'[.?!:]$', w[k]['text']): alvo = 0.24
    elif re.search(r'[,;]$', w[k]['text']): alvo = 0.14
    else: alvo = 0.10
    if g > alvo + 0.06:
        cut0 = e + max(alvo * 0.6, 0.13); cut1 = s - max(alvo * 0.4, 0.06)
        if cut1 - cut0 < 0.03: continue
        segs.append((pos, int(cut0 * sr))); pos = int(cut1 * sr)
segs.append((pos, len(a)))
fade = int(0.01 * sr); parts = []
for s0, s1 in segs:
    p = a[s0:s1].copy()
    if len(p) > 2 * fade:
        r = np.linspace(0, 1, fade, dtype='float32')
        if p.ndim > 1: r = r[:, None]
        p[:fade] *= r; p[-fade:] *= r[::-1]
    parts.append(p)
o = np.concatenate(parts); sf.write(out, o, sr)
print(f"{len(a)/sr:.1f}s -> {len(o)/sr:.1f}s")
