"""Transcreve a narração com tempos por palavra (faster-whisper).
Uso: python tools/transcrever.py audio.wav saida.words.json"""
import json, subprocess, sys
import numpy as np
from faster_whisper import WhisperModel
m = WhisperModel(sys.argv[3] if len(sys.argv) > 3 else "small", device="cpu", compute_type="int8")
pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", sys.argv[1], "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True, check=True).stdout
segs, _ = m.transcribe(np.frombuffer(pcm, np.float32), language="pt", word_timestamps=True, vad_filter=False)
words = [{"text": w.word.strip(), "start": round(w.start, 3), "end": round(w.end, 3), "p": round(w.probability, 3)} for s in segs for w in s.words]
json.dump({"words": words}, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(len(words), "palavras")
