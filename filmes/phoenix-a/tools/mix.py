"""Mixagem final: vídeo mudo do Remotion + narração (VoiceStudio) + trilha ambiente + efeitos.

Uso (de filmes/phoenix-a):  python3 tools/mix.py build/video.mp4 audio/narracao.wav out/phoenix-a.mp4
"""
import json
import re
import subprocess
import sys
import unicodedata
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
REPO = HERE.parent.parent
TAIL = 3.2


def norm(w):
    w = unicodedata.normalize("NFD", w.lower())
    return re.sub(r"[^a-z0-9]", "", "".join(c for c in w if unicodedata.category(c) != "Mn"))


def run(args):
    r = subprocess.run(args, capture_output=True, text=True)
    if r.returncode:
        sys.exit(f"falhou: {' '.join(args[:6])}...\n{r.stderr[-1500:]}")


def main(video, narr, out):
    tl = json.load(open(HERE / "src" / "timeline.json", encoding="utf-8"))
    lines = {l["id"]: l for l in tl["lines"]}
    B = lambda i: lines[i]["start"]

    def W(i, word):
        k = norm(word)
        for w in lines[i]["words"]:
            if norm(w["w"]).startswith(k):
                return w["s"]
        return lines[i]["start"]

    total = tl["duration"] + TAIL
    # mesmos cortes do filme (src/three/Scenes.tsx) -> whoosh; momentos de impacto -> boom
    cuts = [B("onde"), W("onde", "aglomerado"), B("luz"), B("massa"), B("sgr"), B("curioso"), B("formacao"),
            B("jatos"), W("jatos", "aquecendo"), B("resfria"), B("detalhe"), B("fascinante"), B("final")]
    booms = [0.1, W("nome", "phoenix"), W("cem", "cem"), W("vezes", "dezenas"), B("detalhe"), W("final", "quantos")]
    events = [(t - 0.3, "whoosh") for t in cuts] + [(t, "boom") for t in booms]

    build = HERE / "build"
    build.mkdir(exist_ok=True)
    music = build / "music.wav"
    run(["python3", str(REPO / "tools" / "music.py"), str(music), f"{total + 0.5:.2f}", "dark", "7", "1"])
    whoosh, boom = build / "whoosh.wav", build / "boom.wav"
    run(["ffmpeg", "-y", "-f", "lavfi", "-i", "anoisesrc=d=0.7:c=pink:a=0.7:r=48000",
         "-af", "highpass=f=300,lowpass=f=5000,afade=t=in:d=0.45:curve=exp,afade=t=out:st=0.45:d=0.25,volume=0.9", str(whoosh)])
    run(["ffmpeg", "-y", "-f", "lavfi", "-i", "aevalsrc='0.95*sin(2*PI*(62*t-26*t*t))*exp(-2.2*t)':s=48000:d=2",
         "-af", "lowpass=f=260,volume=1.5", str(boom)])

    args = ["ffmpeg", "-y", "-i", video, "-i", narr, "-i", str(music), "-i", str(whoosh), "-i", str(boom)]
    nw = sum(1 for _, k in events if k == "whoosh")
    nb = len(events) - nw
    f = [
        "[1:a]aresample=48000,loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000,aformat=channel_layouts=stereo,apad,asplit[v][key]",
        f"[2:a]aformat=channel_layouts=stereo,volume=0.42,afade=t=out:st={total - 2.5:.2f}:d=2.5[m0]",
        "[m0][key]sidechaincompress=threshold=0.03:ratio=5:attack=40:release=600[m]",
        f"[3:a]aformat=channel_layouts=stereo,asplit={nw}" + "".join(f"[w{i}]" for i in range(nw)),
        f"[4:a]aformat=channel_layouts=stereo,asplit={nb}" + "".join(f"[b{i}]" for i in range(nb)),
    ]
    labels, iw, ib = [], 0, 0
    for k, (t, kind) in enumerate(events):
        ms = max(0, int(t * 1000))
        src = f"w{iw}" if kind == "whoosh" else f"b{ib}"
        if kind == "whoosh":
            iw += 1
        else:
            ib += 1
        vol = 0.32 if kind == "whoosh" else 0.55
        f.append(f"[{src}]adelay={ms}:all=1,volume={vol}[e{k}]")
        labels.append(f"[e{k}]")
    f.append(f"[v][m]{''.join(labels)}amix=inputs={2 + len(labels)}:duration=first:normalize=0,alimiter=limit=0.95[a]")
    args += ["-filter_complex", ";".join(f), "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
             "-t", f"{total:.2f}", "-movflags", "+faststart", out]
    Path(out).parent.mkdir(parents=True, exist_ok=True)
    run(args)
    print(f"ok -> {out} ({total:.1f}s)")


if __name__ == "__main__":
    main(*sys.argv[1:4])
