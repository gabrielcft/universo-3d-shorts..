"""Mixagem final: vídeo mudo do Remotion + narração + trilha por seção (MusicGen) + efeitos sonoros.

Uso (de filmes/bomba-atmosfera, com o python que tem numpy/scipy):
    python tools/mix.py build/video.mp4 audio/narracao.wav out/bomba-atmosfera.mp4

- Efeitos: roteiro em src/sfx.ts (mesmos instantes do vídeo), arquivos em public/sfx.
- Trilha: audio/musica/<secao>-<seed>.wav (tools/musicgen.py); escolhe a versão com mais batida,
  emenda cada seção nos marcos da história (com cortes secos nos impactos) e repete em loop com crossfade.
- A música abaixa sozinha quando a voz fala (sidechain).
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
import scipy.io.wavfile as wavfile

HERE = Path(__file__).resolve().parent.parent
SR = 48000


def run(args, **kw):
    r = subprocess.run(args, capture_output=True, **kw)
    if r.returncode:
        sys.exit(f"falhou: {' '.join(map(str, args[:6]))}...\n{r.stderr[-1500:]}")
    return r


def load(path):
    raw = run(["ffmpeg", "-v", "quiet", "-i", str(path), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"]).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()


def fade(x, a, b):
    n = len(x)
    if a: k = min(n, int(a * SR)); x[:k] *= np.linspace(0, 1, k)[:, None]
    if b: k = min(n, int(b * SR)); x[n - k:] *= np.linspace(1, 0, k)[:, None]
    return x


def place(bus, x, t, gain):
    i = int(round(t * SR))
    if i < 0: x = x[-i:]; i = 0
    n = min(len(x), len(bus) - i)
    if n > 0: bus[i:i + n] += x[:n] * gain


def beatiness(x):
    """força média de ataques (fluxo espectral) — versão com mais 'pegada'"""
    m = x.mean(1)
    hop, win = 1024, 2048
    fr = np.lib.stride_tricks.sliding_window_view(m, win)[::hop] * np.hanning(win)
    s = np.abs(np.fft.rfft(fr, axis=1))
    flux = np.maximum(0, np.diff(s, axis=0)).sum(1)
    return float(flux.mean() / (s.mean() + 1e-9))


def looped(x, dur, xf=1.5):
    """repete x até durar dur segundos (crossfade de xf s nas emendas)"""
    n, k = int(dur * SR), int(xf * SR)
    out = np.zeros((n + len(x), 2), np.float32)
    pos = 0
    while pos < n:
        seg = x.copy()
        if pos: seg[:k] *= np.linspace(0, 1, k)[:, None]
        seg[-k:] *= np.linspace(1, 0, k)[:, None]
        out[pos:pos + len(seg)] += seg
        pos += len(seg) - k
    return out[:n]


def main(video, narr, out):
    build = HERE / "build"
    build.mkdir(exist_ok=True)
    run(["npx", "esbuild", "tools/sfx_cli.ts", "--bundle", "--platform=node", f"--outfile={build / 'sfx.cjs'}", "--log-level=warning"], cwd=HERE)
    plan = json.loads(run(["node", str(build / "sfx.cjs")], cwd=HERE).stdout)
    total = plan["total"]
    N = int((total + 1) * SR)

    # ---- efeitos ----
    bus = np.zeros((N, 2), np.float32)
    cache = {}
    for c in plan["cues"]:
        f = c["f"]
        if f.startswith("@sine:"):
            hz = float(f.split(":")[1]); d = c.get("len", 2.0)
            tt = np.arange(int(d * SR)) / SR
            x = np.stack([np.sin(2 * np.pi * hz * tt)] * 2, 1).astype(np.float32)
        else:
            if f not in cache: cache[f] = load(HERE / "public" / "sfx" / f"{f}.wav")
            x = cache[f].copy()
            if c.get("len"): x = x[: int(c["len"] * SR)]
        if c.get("fade"): x = fade(x, min(0.3, c["fade"]), c["fade"])
        place(bus, x, c["t"], c["v"])
    peak = np.abs(bus).max()
    if peak > 0.95: bus *= 0.95 / peak
    wavfile.write(build / "sfx.wav", SR, bus)

    # ---- trilha por seção ----
    mdir = HERE / "audio" / "musica"
    pick = {}
    for sec in {m[0] for m in plan["music"]}:
        takes = sorted(mdir.glob(f"{sec}-*.wav"))
        scored = [(beatiness(load(p)), p) for p in takes]
        pick[sec] = max(scored)[1]
        print(f"trilha {sec}: {pick[sec].name}  ({', '.join(f'{p.name}={s:.2f}' for s, p in scored)})")
    music = np.zeros((N, 2), np.float32)
    marks = plan["music"] + [["fim", total]]
    for (sec, a), (_, b) in zip(marks[:-1], marks[1:]):
        x = load(pick[sec])
        x /= max(1e-6, np.sqrt((x ** 2).mean())) / 0.12          # mesmo volume médio em todas as seções
        seg = looped(x, b - a + 0.6)
        seg = fade(seg, 0.08 if a > 0 else 0.6, 0.6)
        place(music, seg, a, 1.0)
    music = fade(music[: int(total * SR)], 0, 2.5)
    wavfile.write(build / "music.wav", SR, music)

    # ---- mix final ----
    f = (
        "[1:a]aresample=48000,loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000,aformat=channel_layouts=stereo,apad,asplit[v][key];"
        "[2:a]aformat=channel_layouts=stereo,volume=0.55[m0];"
        "[m0][key]sidechaincompress=threshold=0.04:ratio=4:attack=30:release=500[m];"
        "[3:a]aformat=channel_layouts=stereo,volume=0.9[s];"
        f"[v][m][s]amix=inputs=3:normalize=0:duration=first,atrim=0:{total:.2f},alimiter=limit=0.95[a]"
    )
    run(["ffmpeg", "-y", "-i", video, "-i", narr, "-i", str(build / "music.wav"), "-i", str(build / "sfx.wav"),
         "-filter_complex", f, "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", out])
    print(f"ok -> {out} ({total:.1f}s, {len(plan['cues'])} efeitos)")


if __name__ == "__main__":
    main(*sys.argv[1:4])
