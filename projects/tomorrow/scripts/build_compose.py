"""TOMORROW compose inputs: audio mix (narration + soft piano + alarm), caption cues (word-timed phrases) and .srt.
Writes remotion-composer/projects/tomorrow/{public/mix.wav, captions.json} and projects/tomorrow/renders/tomorrow.srt"""
import json, subprocess, wave
import numpy as np
from pathlib import Path
ROOT = Path(__file__).resolve().parents[3]
P = ROOT / "projects/tomorrow"; RC = ROOT / "remotion-composer/projects/tomorrow"
SR, LEAD, END = 48000, 6.0, 61.9
T = json.loads((P / "assets/audio/narration_timing.json").read_text())
W = json.loads((P / "assets/audio/narration_words.json").read_text())

def read(path, start=0.0, dur=None):
    cmd = ["ffmpeg", "-v", "error", "-ss", str(start)] + (["-t", str(dur)] if dur else []) + ["-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"]
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32).copy()
def place(buf, x, at):
    i = int(at * SR); j = min(len(buf), i + len(x)); buf[i:j] += x[: j - i]
def env(ts, vs, n):
    return np.interp(np.arange(n) / SR, ts, vs).astype(np.float32)

n = int(SR * END)
vo = np.zeros(n, np.float32); place(vo, read(P / "assets/audio/narration.wav"), LEAD)
mus = np.zeros(n, np.float32); place(mus, read(P / "assets/music/minimal_piano_leberch.mp3", 0, END), 6.3)
mus *= env([0, 6.3, 9.0, END - 5, END], [0, 0, 1, 1, 0], n)
lvl = np.sqrt(np.convolve(vo ** 2, np.ones(2400) / 2400, "same")); talk = np.convolve((lvl > 0.01).astype(np.float32), np.ones(16800) / 16800, "same")
mus *= (1 - 0.35 * np.clip(talk * 1.5, 0, 1)) * 0.5
t = np.arange(int(SR * 5.8)) / SR; ph = t % 1.0   # alarm stops at the press (5.8 s)
on = ((ph < 0.12) | ((ph > 0.2) & (ph < 0.32))).astype(np.float32); e = np.convolve(on, np.ones(240) / 240, "same")
alarm = (0.5 * np.sin(2 * np.pi * 1760 * t) + 0.3 * np.sin(2 * np.pi * 2637 * t)) * e * 0.16
alarm *= env([0, 0.3, 5.75, 5.8], [0.4, 1, 1, 0], len(alarm))
sfx = np.zeros(n, np.float32); place(sfx, alarm.astype(np.float32), 0.0)
click = (np.random.default_rng(1).standard_normal(int(SR * 0.03)) * np.exp(-np.arange(int(SR * 0.03)) / 200)).astype(np.float32) * 0.15
place(sfx, click, 5.8)
mix = vo + mus + sfx; mix /= max(1.0, np.abs(mix).max() / 0.95)
raw = P / "assets/audio/mix_raw.wav"
with wave.open(str(raw), "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
(RC / "public").mkdir(parents=True, exist_ok=True)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(raw), "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", "48000", "-ac", "2", str(RC / "public/mix.wav")], check=True)

# caption cues: each narration line, long lines split into <=7-word phrases at word boundaries (word times from Whisper)
cues = []
for l in T["lines"]:
    ws = [x for x in W if x["line"] == l["id"]]
    text_words = l["text"].split()
    chunks = [text_words] if len(text_words) <= 7 else [text_words[: len(text_words) // 2], text_words[len(text_words) // 2:]]
    k = 0
    for ch in chunks:
        a = ws[min(k, len(ws) - 1)]["s"]; k2 = min(k + len(ch), len(ws)) - 1; b = ws[k2]["e"]; k += len(ch)
        cues.append({"start": round(a + LEAD - 0.05, 2), "end": round(b + LEAD + 0.35, 2), "text": " ".join(ch)})
for i in range(len(cues) - 1):
    cues[i]["end"] = min(cues[i]["end"], cues[i + 1]["start"] - 0.02)
(RC / "captions.json").write_text(json.dumps({"total": END, "cues": cues}, indent=1))
def ts(x):
    h, m, s = int(x // 3600), int(x % 3600 // 60), x % 60
    return f"{h:02d}:{m:02d}:{int(s):02d},{int(round((s - int(s)) * 1000)):03d}"
(P / "renders").mkdir(exist_ok=True)
(P / "renders/tomorrow.srt").write_text("\n".join(f"{i + 1}\n{ts(c['start'])} --> {ts(c['end'])}\n{c['text']}\n" for i, c in enumerate(cues)))
print("cues", len(cues), "mix ok")
