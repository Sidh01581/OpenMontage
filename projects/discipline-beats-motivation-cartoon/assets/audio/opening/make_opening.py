"""New ~40 s opening narration: Kokoro am_adam 0.88 (same as the rest), per-line wavs + timing + Whisper word timings/check."""
import json, re, wave, numpy as np
from pathlib import Path
from kokoro_onnx import Kokoro
OUT = Path(__file__).parent; VO = OUT / "vo"
VOICE, SPEED, SR = "am_adam", 0.88, 24000
LEAD = 1.6                     # alarm rings first
SCRIPT = [("o1", "Five thirty a.m. He promised himself he'd wake up early.", 3.6),   # gap: snooze + Later's whisper
          ("o2", "Tomorrow, I'll start working out.", 1.9), ("o3", "Tomorrow, I'll learn that new skill.", 2.0),
          ("o4", "Tomorrow, I'll start eating healthy.", 2.0), ("o5", "And somehow, every one of them... gets pushed to tomorrow.", 1.9),
          ("o6", "By the end of the day, nothing has changed. Except how he feels.", 2.3), ("o7", "Sound familiar?", 0.0)]
SHOWN = {"o1": "5:30 a.m. He promised himself he'd wake up early."}   # caption text (digits) vs spoken text
K = Kokoro(str(Path.home() / ".kokoro/kokoro-v1.0.onnx"), str(Path.home() / ".kokoro/voices-v1.0.bin"))
audio = [np.zeros(int(SR * LEAD), np.float32)]; t = LEAD; lines = []
for lid, txt, pause in SCRIPT:
    a, _ = K.create(txt, voice=VOICE, speed=SPEED, lang="en-us"); a = np.asarray(a, np.float32)
    nz = np.where(np.abs(a) > 0.01)[0]; a = a[max(0, nz[0] - 240): nz[-1] + 480]
    with wave.open(str(VO / f"{lid}.wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes())
    lines.append({"id": lid, "text": SHOWN.get(lid, txt), "spoken": txt, "start": round(t, 3), "end": round(t + len(a) / SR, 3)})
    audio.append(a); t += len(a) / SR
    if pause: audio.append(np.zeros(int(SR * pause), np.float32)); t += pause
a = np.concatenate(audio)
with wave.open(str(OUT / "narration.wav"), "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes())
json.dump({"voice": VOICE, "speed": SPEED, "lead_included": LEAD, "duration": round(t, 3), "lines": lines}, open(OUT / "narration_timing.json", "w"), indent=1)
from faster_whisper import WhisperModel
M = WhisperModel("small.en", device="cpu", compute_type="int8")
norm = lambda s: re.sub(r"[^a-z0-9 ]", "", s.lower().replace("-", " ").replace("5:30", "five thirty").replace("a.m.", "am"))
words, bad = [], []
for l in lines:
    segs, _ = M.transcribe(str(VO / f"{l['id']}.wav"), word_timestamps=True, language="en")
    ws = [w for s in segs for w in s.words]; heard = " ".join(w.word.strip() for w in ws)
    if norm(heard).split() != norm(l["spoken"]).split(): bad.append((l["id"], l["spoken"], heard))
    tw = l["text"].split()
    if len(ws) != len(tw):
        key = lambda x: re.sub(r"[^a-z0-9]", "", x.lower())
        merged, j = [], 0
        for wtext in tw:
            target, acc, s0, e0 = key(wtext), "", None, None
            while j < len(ws) and len(acc) < len(target):
                acc += key(ws[j].word); s0 = ws[j].start if s0 is None else s0; e0 = ws[j].end; j += 1
            merged.append((wtext, s0, e0))
        for wtext, s0, e0 in merged:
            words.append({"line": l["id"], "w": wtext, "s": round(l["start"] + s0, 3), "e": round(l["start"] + e0, 3)})
        continue
    for i, w in enumerate(ws):
        words.append({"line": l["id"], "w": tw[i] if len(ws) == len(tw) else w.word.strip(), "s": round(l["start"] + w.start, 3), "e": round(l["start"] + w.end, 3)})
json.dump(words, open(OUT / "narration_words.json", "w"))
print("duration", round(t, 2), "| whisper mismatches", len(bad))
for b in bad: print("  ", b)
