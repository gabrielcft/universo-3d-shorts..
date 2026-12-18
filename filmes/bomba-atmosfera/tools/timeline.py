"""Gera src/timeline.json: cada frase do roteiro com início, fim e o tempo de cada palavra.

As palavras exibidas vêm do ROTEIRO (com a grafia certa para a legenda) e os tempos vêm
da transcrição do Whisper (alinhamento por sequência, tolerante a pequenas diferenças).

Uso: python3 tools/timeline.py roteiro.yaml audio/narracao.words.json src/timeline.json
"""
import difflib
import json
import re
import sys
import unicodedata

import yaml

# grafia fonética usada só para a voz -> grafia exibida na legenda
DISPLAY = {"Fínix": "Phoenix", "Á": "A", "Á.": "A.", "Á,": "A,", "Á!": "A!", "Á?": "A?"}


def norm(w):
    w = unicodedata.normalize("NFD", w.lower())
    w = "".join(c for c in w if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]", "", w)


def display(w):
    for a, b in DISPLAY.items():
        if w == a:
            return b
        if w.startswith("Fínix"):
            return w.replace("Fínix", "Phoenix")
    return w


def main(roteiro, words_json, out):
    r = yaml.safe_load(open(roteiro, encoding="utf-8"))
    heard = json.load(open(words_json, encoding="utf-8"))["words"]
    tokens = []  # (linha, palavra)
    for i, c in enumerate(r["cenas"]):
        for w in c["texto"].split():
            tokens.append((i, w))
    a = [norm(w) for _, w in tokens]
    b = [norm(w["text"]) for w in heard]
    times = [None] * len(tokens)
    sm = difflib.SequenceMatcher(a=a, b=b, autojunk=False)
    for op, a0, a1, b0, b1 in sm.get_opcodes():
        if op == "equal":
            for k in range(a1 - a0):
                times[a0 + k] = (heard[b0 + k]["start"], heard[b0 + k]["end"])
        elif op == "replace" and b1 > b0:
            # distribui o trecho ouvido entre as palavras do roteiro
            s, e = heard[b0]["start"], heard[b1 - 1]["end"]
            n = a1 - a0
            for k in range(n):
                times[a0 + k] = (s + (e - s) * k / n, s + (e - s) * (k + 1) / n)
    # preenche lacunas por interpolação
    for i, t in enumerate(times):
        if t is None:
            prev = next((times[j] for j in range(i - 1, -1, -1) if times[j]), (0.0, 0.0))
            nxt = next((times[j] for j in range(i + 1, len(times)) if times[j]), None)
            s = prev[1]
            e = nxt[0] if nxt else s + 0.3
            times[i] = (s, max(s + 0.05, e - 0.01))
    missing = sum(1 for op in sm.get_opcodes() if op[0] != "equal")
    lines = []
    for i, c in enumerate(r["cenas"]):
        ws = [(w, times[k]) for k, (li, w) in enumerate(tokens) if li == i]
        lines.append({
            "id": c["id"],
            "start": round(ws[0][1][0], 3),
            "end": round(ws[-1][1][1], 3),
            "words": [{"w": display(w), "s": round(t[0], 3), "e": round(t[1], 3)} for w, t in ws],
        })
    dur = max(heard[-1]["end"], lines[-1]["end"])
    json.dump({"duration": round(dur, 3), "lines": lines}, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"{len(lines)} frases, {len(tokens)} palavras, {missing} trechos diferentes do roteiro, {dur:.1f}s -> {out}")


if __name__ == "__main__":
    main(*sys.argv[1:4])
