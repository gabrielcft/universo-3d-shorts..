"""Grava a narração inteira com o VoiceStudio (OmniVoice), frase por frase, na voz do narrador do canal.

Para cada frase gera algumas versões, transcreve cada uma com o Whisper e fica com a que tem todas
as palavras do roteiro, sem repetições e com maior confiança. As frases ficam salvas em
audio/frases/<id>.wav (se o processo parar, recomeça de onde parou) e no fim são emendadas com
pausas curtas (maiores no início de cada seção) e transições suaves -> audio/narracao.wav.

Uso (com o vs-venv):
  vs-venv/bin/python tools/narrar.py roteiro.yaml --versoes 2 \
      --voicestudio /home/user/VoiceStudio --referencia /home/user/anima-o-crist-/assets/vozes/narrador.wav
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
NUM = {"um", "uma", "dois", "duas", "tres", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez", "vinte", "trinta",
       "cem", "cento", "mil", "e", "por", "cento"}


def norm(w):
    w = unicodedata.normalize("NFKD", w.lower())
    return re.sub(r"[^a-z0-9]", "", w.encode("ascii", "ignore").decode())


def nota(alvo, ws):
    ditas = [norm(w.word) for w in ws]
    tem_num = any(any(c.isdigit() for c in d) for d in ditas)
    acertos = sum(1 for t in alvo if t in ditas or (tem_num and t in NUM)) / len(alvo)
    extras = max(0, len(ditas) - len(alvo) - 1)  # palavras inventadas
    repet = sum(1 for i in range(1, len(ditas)) if ditas[i] == ditas[i - 1] and ditas[i] not in ("e",))
    media = float(np.mean([w.probability for w in ws])) if ws else 0
    return acertos * media - 0.3 * repet - 0.05 * extras, acertos, repet, " ".join(w.word.strip() for w in ws)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("roteiro")
    ap.add_argument("--versoes", type=int, default=2)
    ap.add_argument("--extra", type=int, default=2, help="versões a mais quando nenhuma acerta 100%")
    ap.add_argument("--voicestudio", required=True)
    ap.add_argument("--referencia", required=True)
    ap.add_argument("--pausa", type=float, default=0.38)
    ap.add_argument("--pausa-secao", type=float, default=0.75)
    args = ap.parse_args()

    rot = yaml.safe_load(open(args.roteiro, encoding="utf-8"))
    pasta = HERE / "audio" / "frases"
    pasta.mkdir(parents=True, exist_ok=True)

    sys.path.insert(0, str(Path(args.voicestudio).resolve()))
    import torch
    from faster_whisper import WhisperModel
    from omnivoice.models.omnivoice import OmniVoice

    model = OmniVoice.from_pretrained("k2-fsa/OmniVoice", device_map="cpu", dtype=torch.float32, allow_tokenizer_fallback=True)
    sr = model.sampling_rate
    ref = Path(args.referencia)
    prompt = model.create_voice_clone_prompt(str(ref), ref_text=ref.with_suffix(".txt").read_text(encoding="utf-8").strip())
    asr = WhisperModel("small", device="cpu", compute_type="int8")
    relatorio = {}
    rel_path = pasta / "relatorio.json"
    if rel_path.exists():
        relatorio = json.load(open(rel_path, encoding="utf-8"))

    for c in rot["cenas"]:
        fid, frase = c["id"], c.get("fala", c["texto"])
        out = pasta / f"{fid}.wav"
        if out.exists():
            continue
        alvo = [norm(w) for w in frase.split()]
        print(f"[{fid}] {frase}", file=sys.stderr, flush=True)
        melhor, best = None, (-9, 0, 0, "")
        v = 0
        while v < args.versoes or (best[1] < 1 and v < args.versoes + args.extra):
            y = model.generate(text=frase, language="pt", voice_clone_prompt=prompt, seed=1200 + v)[0]
            y = y.squeeze().cpu().numpy().astype(np.float32)
            y16 = np.interp(np.arange(0, len(y), sr / 16000), np.arange(len(y)), y).astype(np.float32)
            segs, _ = asr.transcribe(y16, language="pt", word_timestamps=True, beam_size=5)
            r = nota(alvo, [w for s in segs for w in (s.words or [])])
            print(f"  versão {v + 1}: nota {r[0]:.2f} (acerto {r[1]:.0%}, repetições {r[2]}) '{r[3]}'", file=sys.stderr, flush=True)
            if r[0] > best[0]:
                melhor, best = y, r
            v += 1
        # apara silêncio nas pontas, com folga para não cortar o fim da palavra
        idx = np.flatnonzero(np.abs(melhor) > 0.004)
        melhor = melhor[max(0, idx[0] - int(0.04 * sr)):idx[-1] + int(0.25 * sr)].copy()
        f = int(0.02 * sr)
        ramp = np.linspace(0, 1, f, dtype=np.float32)
        melhor[:f] *= ramp; melhor[-f:] *= ramp[::-1]
        sf.write(out, melhor, sr)
        relatorio[fid] = {"nota": round(best[0], 3), "acerto": best[1], "ouvido": best[3]}
        json.dump(relatorio, open(rel_path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    partes = []
    for i, c in enumerate(rot["cenas"]):
        y, _ = sf.read(pasta / f"{c['id']}.wav", dtype="float32")
        if i:
            partes.append(np.zeros(int((args.pausa_secao if c.get("secao") else args.pausa) * sr), np.float32))
        partes.append(y)
    audio = np.concatenate([np.zeros(int(0.15 * sr), np.float32)] + partes + [np.zeros(int(0.3 * sr), np.float32)])
    sf.write(HERE / "audio" / "narracao.wav", audio, sr)
    print(f"pronto: audio/narracao.wav ({len(audio) / sr:.1f}s)", file=sys.stderr)


if __name__ == "__main__":
    main()
