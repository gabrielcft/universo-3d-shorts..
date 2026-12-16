"""Mixagem final: vídeo mudo do Remotion + narração (ElevenLabs) + trilha ambiente + efeitos.

Uso (de filmes/estrela-neutrons):  python3 tools/mix.py build/video.mp4 audio/narracao.wav out/estrela-neutrons.mp4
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
    E = lambda i: lines[i]["end"]
    boom_t = B("supernova") + 0.25
    # mesmos cortes do filme (src/three/Scenes.tsx) -> whoosh; impactos -> boom; checks e passos -> sino
    cuts = [W("precisar", "explosão"), B("avental"), B("ingred"), B("ing2"), B("ing3"), B("ing4"), B("atencao"), B("cozinhar"),
            B("problema"), B("importante"), B("neutrons"), B("supernova"), B("estabiliza"), B("resultado"), B("acucar"),
            B("tamanho"), B("pronta"), B("pulsar"), B("saber")]
    booms = [0.1, W("precisar", "explosão"), W("gravidade", "agir"), E("desaba"), boom_t, W("acucar", "bilhão")]
    dings = [E(i) - 0.2 for i in ("ing1", "ing2", "ing3", "ing4")] + [B("cozinhar"), B("estabiliza"), B("pronta"), W("apetite", "bom")]
    events = [(t - 0.3, "whoosh") for t in cuts] + [(t, "boom") for t in booms] + [(t, "ding") for t in dings]

    build = HERE / "build"
    build.mkdir(exist_ok=True)
    music = build / "music.wav"
    run(["python3", str(REPO / "tools" / "music.py"), str(music), f"{total + 0.5:.2f}", "cosmos", "11", "1"])
    whoosh, boom, ding = build / "whoosh.wav", build / "boom.wav", build / "ding.wav"
    run(["ffmpeg", "-y", "-f", "lavfi", "-i", "anoisesrc=d=0.7:c=pink:a=0.7:r=48000",
         "-af", "highpass=f=300,lowpass=f=5000,afade=t=in:d=0.45:curve=exp,afade=t=out:st=0.45:d=0.25,volume=0.9", str(whoosh)])
    run(["ffmpeg", "-y", "-f", "lavfi", "-i", "aevalsrc='0.95*sin(2*PI*(62*t-26*t*t))*exp(-2.2*t)':s=48000:d=2",
         "-af", "lowpass=f=260,volume=1.5", str(boom)])
    run(["ffmpeg", "-y", "-f", "lavfi", "-i", "aevalsrc='(0.6*sin(2*PI*1568*t)+0.3*sin(2*PI*2349*t)+0.15*sin(2*PI*3136*t))*exp(-7*t)':s=48000:d=0.9",
         "-af", "volume=0.8", str(ding)])

    args = ["ffmpeg", "-y", "-i", video, "-i", narr, "-i", str(music), "-i", str(whoosh), "-i", str(boom), "-i", str(ding)]
    nw = sum(1 for _, k in events if k == "whoosh")
    nb = sum(1 for _, k in events if k == "boom")
    nd = sum(1 for _, k in events if k == "ding")
    f = [
        "[1:a]aresample=48000,loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000,aformat=channel_layouts=stereo,apad,asplit[v][key]",
        f"[2:a]aformat=channel_layouts=stereo,volume=0.42,afade=t=out:st={total - 2.5:.2f}:d=2.5[m0]",
        "[m0][key]sidechaincompress=threshold=0.03:ratio=5:attack=40:release=600[m]",
        f"[3:a]aformat=channel_layouts=stereo,asplit={nw}" + "".join(f"[w{i}]" for i in range(nw)),
        f"[4:a]aformat=channel_layouts=stereo,asplit={nb}" + "".join(f"[b{i}]" for i in range(nb)),
        f"[5:a]aformat=channel_layouts=stereo,asplit={nd}" + "".join(f"[d{i}]" for i in range(nd)),
    ]
    labels, cnt = [], {"whoosh": 0, "boom": 0, "ding": 0}
    for k, (t, kind) in enumerate(events):
        ms = max(0, int(t * 1000))
        src = kind[0] + str(cnt[kind])
        cnt[kind] += 1
        vol = {"whoosh": 0.32, "boom": 0.55, "ding": 0.22}[kind]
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
