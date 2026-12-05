"""TOMORROW narration: the user's text verbatim, Kokoro am_adam at a calm slow pace, natural pauses.
Writes vo/<id>.wav per line, narration.wav and narration_timing.json (times relative to narration start)."""
import json, wave, numpy as np
from pathlib import Path
from kokoro_onnx import Kokoro
OUT = Path(__file__).parent; VO = OUT / "vo"
VOICE, SPEED, SR = "am_adam", 0.88, 24000
# (line id, text) or ("|", pause seconds). Text is exactly the user's narration, split at sentence breaks.
SCRIPT = [("t01", "Tomorrow."), ("|", 2.2),
          ("t02", "It's probably one of the most dangerous words in our lives."), ("|", 1.4),
          ("t03", "Tomorrow, I'll wake up early."), ("|", 0.8),
          ("t04", "Tomorrow, I'll start working out."), ("|", 0.8),
          ("t05", "Tomorrow, I'll learn that new skill."), ("|", 0.8),
          ("t06", "Tomorrow, I'll finally work on the dream I've been putting off for years."), ("|", 1.6),
          ("t07", "And somehow... tomorrow becomes next Monday."), ("|", 0.9),
          ("t08", "Next Monday becomes next month."), ("|", 0.9),
          ("t09", "And before we realize it, another year has passed."), ("|", 1.8),
          ("t10", "We all have goals."), ("|", 0.6), ("t11", "We all have dreams."), ("|", 0.6),
          ("t12", "We all know what we should be doing."), ("|", 1.4),
          ("t13", "But knowing what to do... and actually doing it..."), ("|", 0.7),
          ("t14", "Are two very different things."), ("|", 1.4),
          ("t15", "And the difference between them is"), ("|", 1.4), ("t16", "discipline.")]
K = Kokoro(str(Path.home() / ".kokoro/kokoro-v1.0.onnx"), str(Path.home() / ".kokoro/voices-v1.0.bin"))
audio, t, lines = [], 0.0, []
for lid, txt in SCRIPT:
    if lid == "|":
        n = int(SR * txt); audio.append(np.zeros(n, np.float32)); t += n / SR; continue
    a, _ = K.create(txt, voice=VOICE, speed=SPEED, lang="en-us"); a = np.asarray(a, np.float32)
    nz = np.where(np.abs(a) > 0.01)[0]; a = a[max(0, nz[0] - 240): nz[-1] + 480]
    with wave.open(str(VO / f"{lid}.wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes())
    lines.append({"id": lid, "text": txt, "start": round(t, 3), "end": round(t + len(a) / SR, 3)})
    audio.append(a); t += len(a) / SR
a = np.concatenate(audio)
with wave.open(str(OUT / "narration.wav"), "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes())
json.dump({"voice": VOICE, "speed": SPEED, "duration": round(t, 2), "lines": lines}, open(OUT / "narration_timing.json", "w"), indent=1)
print("duration", round(t, 2))
