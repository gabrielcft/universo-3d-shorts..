"""Refaz frases da narração com o VoiceStudio (OmniVoice) e encaixa no lugar.

Gera várias versões de cada frase (mesma voz e referência do canal), transcreve cada uma
com o Whisper e escolhe a que tem todas as palavras do roteiro, sem palavras repetidas,
e com a maior confiança. Os limites da frase vêm de src/timeline.json.

Uso (com o vs-venv):
  vs-venv/bin/python tools/refazer.py roteiro.yaml audio/narracao.wav cem quinhentas --versoes 3 \
      --voicestudio /home/user/gabrielcft/voicestudio --referencia /home/user/anima-o-crist-/assets/vozes/narrador.wav
"""
import argparse
import json
import re
import sys
import unicodedata
from pathlib import Path

import numpy as np
import soundfile as sf
import yaml

HERE = Path(__file__).resolve().parent.parent


def norm(w):
    w = unicodedata.normalize("NFKD", w.lower())
    return re.sub(r"[^a-z0-9]", "", w.encode("ascii", "ignore").decode())


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("roteiro"); ap.add_argument("wav"); ap.add_argument("ids", nargs="+")
    ap.add_argument("--versoes", type=int, default=3)
    ap.add_argument("--voicestudio", required=True)
    ap.add_argument("--referencia", required=True)
    args = ap.parse_args()

    rot = yaml.safe_load(open(args.roteiro, encoding="utf-8"))
    texto = {c["id"]: c["texto"] for c in rot["cenas"]}
    tl = json.load(open(HERE / "src" / "timeline.json", encoding="utf-8"))
    ordem = [l["id"] for l in tl["lines"]]
    L = {l["id"]: l for l in tl["lines"]}

    sys.path.insert(0, str(Path(args.voicestudio).resolve()))
    import torch
    from faster_whisper import WhisperModel
    from omnivoice.models.omnivoice import OmniVoice

    model = OmniVoice.from_pretrained("k2-fsa/OmniVoice", device_map="cpu", dtype=torch.float32, allow_tokenizer_fallback=True)
    sr = model.sampling_rate
    ref = Path(args.referencia)
    prompt = model.create_voice_clone_prompt(str(ref), ref_text=ref.with_suffix(".txt").read_text(encoding="utf-8").strip())
    asr = WhisperModel("small", device="cpu", compute_type="int8")
    audio, sr0 = sf.read(args.wav, dtype="float32")
    assert sr0 == sr, (sr0, sr)

    # do fim para o começo, para os tempos das frases anteriores continuarem válidos
    for fid in sorted(args.ids, key=lambda i: -ordem.index(i)):
        frase = texto[fid]
        alvo = [norm(w) for w in frase.split()]
        k = ordem.index(fid)
        # margens: o Whisper marca o fim da palavra um pouco antes do fim real do som,
        # então o corte fica um pouco depois da frase anterior e um pouco antes da seguinte
        a = L[ordem[k - 1]]["end"] + 0.25 if k > 0 else 0.0
        a = min(a, L[fid]["start"] - 0.05)
        b = L[ordem[k + 1]]["start"] - 0.03 if k + 1 < len(ordem) else len(audio) / sr
        antes = max(0.15, L[fid]["start"] - a)
        depois = max(0.35, b - L[fid]["end"])
        print(f"[{fid}] {frase}\n  trecho atual {L[fid]['start']:.2f}-{L[fid]['end']:.2f}s", file=sys.stderr, flush=True)
        melhor, nota_max = None, -1
        for v in range(args.versoes):
            y = model.generate(text=frase, language="pt", voice_clone_prompt=prompt, seed=900 + v)[0]
            y = y.squeeze().cpu().numpy().astype(np.float32)
            y16 = np.interp(np.arange(0, len(y), sr / 16000), np.arange(len(y)), y).astype(np.float32)
            segs, _ = asr.transcribe(y16, language="pt", word_timestamps=True, beam_size=5)
            ws = [w for s in segs for w in (s.words or [])]
            ditas = [norm(w.word) for w in ws]
            # números podem vir em algarismos (500): aceita
            acertos = sum(1 for t in alvo if t in ditas or (t in ("cem", "quinhentas") and any(d.isdigit() for d in ditas))) / len(alvo)
            repet = sum(1 for i in range(1, len(ditas)) if ditas[i] == ditas[i - 1])
            media = float(np.mean([w.probability for w in ws])) if ws else 0
            nota = acertos * media - 0.3 * repet
            print(f"  versão {v + 1}: nota {nota:.2f} (acerto {acertos:.0%}, repetições {repet}) '{' '.join(w.word.strip() for w in ws)}'", file=sys.stderr, flush=True)
            if nota > nota_max:
                melhor, nota_max = y, nota
        idx = np.flatnonzero(np.abs(melhor) > 0.004)
        melhor = melhor[max(0, idx[0] - int(0.04 * sr)):idx[-1] + int(0.3 * sr)].copy()
        ini, fim = int(a * sr), int(b * sr)
        f = int(0.03 * sr)
        ramp = np.linspace(0, 1, f, dtype=np.float32)
        melhor[:f] *= ramp; melhor[-f:] *= ramp[::-1]
        esq, dir_ = audio[:ini].copy(), audio[fim:].copy()
        esq[-f:] *= ramp[::-1]; dir_[:f] *= ramp
        audio = np.concatenate([esq, np.zeros(int(antes * sr), np.float32), melhor, np.zeros(int(depois * sr), np.float32), dir_])
        print(f"  ok: nota {nota_max:.2f} encaixada", file=sys.stderr, flush=True)
    sf.write(args.wav, audio, sr)
    print("pronto:", args.wav, file=sys.stderr)


if __name__ == "__main__":
    main()
