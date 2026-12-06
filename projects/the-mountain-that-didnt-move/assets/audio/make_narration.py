"""Narration: user's script verbatim (one fix: 'strong enough'), Kokoro male, slightly lowered, slow with natural pauses.
Usage: python make_narration.py [voice] [speed] [pitch]  -> narration.wav, narration_timing.json, narration_words.json (Whisper)."""
import json, re, subprocess, sys, wave, numpy as np
from pathlib import Path
from kokoro_onnx import Kokoro
OUT = Path(__file__).parent; VO = OUT / "vo"
VOICE = sys.argv[1] if len(sys.argv) > 1 else "am_onyx"; SPEED = float(sys.argv[2]) if len(sys.argv) > 2 else 0.86
PITCH = float(sys.argv[3]) if len(sys.argv) > 3 else 0.95; SR = 24000
# (scene, id, text, pause after)
S = [(1, "l01", "Every morning, he tried climbing the same mountain.", 0.35), (1, "l02", "And every evening... he came back defeated.", 0.55),
     (2, "l03", "Some days, he climbed halfway.", 0.25), (2, "l04", "Other days, he barely made it past the beginning.", 0.3),
     (2, "l05", "He fell.", 0.25), (2, "l06", "He failed.", 0.3), (2, "l07", "And slowly, he started believing he wasn't strong enough.", 0.55),
     (3, "l08", "One day, he looked at the mountain and said...", 0.3), (3, "l09", "Why won't you get any easier?", 0.45), (3, "l10", "But the mountain never answered.", 0.55),
     (4, "l11", "An old traveler stopped beside him and said...", 0.8), (4, "l12", "Look back.", 0.5), (4, "l13", "He turned around.", 0.25),
     (4, "l14", "And for the first time, he realized how far he had already climbed.", 0.3), (4, "l15", "The mountain hadn't changed.", 0.75), (4, "l16", "But he had.", 0.55),
     (5, "l17", "Every fall had made him stronger.", 0.25), (5, "l18", "Every failure had taught him something.", 0.25), (5, "l19", "And every attempt had brought him closer.", 0.4),
     (5, "l20", "Remember...", 0.35), (5, "l21", "Sometimes life doesn't make the mountain easier to climb.", 0.25), (5, "l22", "It makes you strong enough to reach the top.", 0.0)]
K = Kokoro(str(Path.home() / ".kokoro/kokoro-v1.0.onnx"), str(Path.home() / ".kokoro/voices-v1.0.bin"))
def lower(a):   # pitch down without changing speed: resample trick via ffmpeg (asetrate + atempo)
    raw = OUT / "_tmp_in.wav"; out = OUT / "_tmp_out.wav"
    with wave.open(str(raw), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes())
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(raw), "-af", f"asetrate={SR}*{PITCH},aresample={SR},atempo={1/PITCH:.5f}", str(out)], check=True)
    with wave.open(str(out)) as w: b = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32767
    raw.unlink(); out.unlink(); return b
audio, t, lines = [], 0.0, []
for sc, lid, txt, pause in S:
    a, _ = K.create(txt, voice=VOICE, speed=SPEED, lang="en-us"); a = np.asarray(a, np.float32)
    nz = np.where(np.abs(a) > 0.01)[0]; a = a[max(0, nz[0] - 240): nz[-1] + 480]
    if PITCH != 1.0: a = lower(a)
    with wave.open(str(VO / f"{lid}.wav"), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes())
    lines.append({"id": lid, "scene": sc, "text": txt, "start": round(t, 3), "end": round(t + len(a) / SR, 3)})
    audio.append(a); t += len(a) / SR
    if pause: audio.append(np.zeros(int(SR * pause), np.float32)); t += pause
a = np.concatenate(audio)
with wave.open(str(OUT / "narration.wav"), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes())
json.dump({"voice": VOICE, "speed": SPEED, "pitch": PITCH, "duration": round(t, 2), "lines": lines}, open(OUT / "narration_timing.json", "w"), indent=1)
print("duration", round(t, 2))
from faster_whisper import WhisperModel
M = WhisperModel("small.en", device="cpu", compute_type="int8")
norm = lambda s: re.sub(r"[^a-z0-9 ]", "", s.lower().replace("’", "'").replace("'", ""))
words, bad = [], []
for l in lines:
    segs, _ = M.transcribe(str(VO / f"{l['id']}.wav"), word_timestamps=True, language="en")
    ws = [w for s in segs for w in s.words]; heard = " ".join(w.word.strip() for w in ws)
    if norm(heard).split() != norm(l["text"]).split(): bad.append((l["id"], l["text"], heard))
    tw = l["text"].split()
    for i, w in enumerate(ws):
        words.append({"line": l["id"], "w": tw[i] if len(ws) == len(tw) else w.word.strip(), "s": round(l["start"] + w.start, 3), "e": round(l["start"] + w.end, 3)})
json.dump(words, open(OUT / "narration_words.json", "w"))
print("whisper mismatches", len(bad)); [print("  ", b) for b in bad]
for sc in range(1, 6):
    ls = [l for l in lines if l["scene"] == sc]; print(f"scene {sc}: {ls[0]['start']:.1f}-{ls[-1]['end']:.1f}")
