"""Discipline Beats Motivation (2D section) narration: approved script (with the 3 user edits), Kokoro am_adam 0.88 (same as TOMORROW).
Writes vo/<id>.wav, narration.wav, narration_timing.json, then Whisper word timings -> narration_words.json (+ word-for-word check)."""
import json, re, wave, numpy as np
from pathlib import Path
from kokoro_onnx import Kokoro
OUT = Path(__file__).parent; VO = OUT / "vo"; VO.mkdir(exist_ok=True)
VOICE, SPEED, SR = "am_adam", 0.88, 24000
S, P, B = 0.75, 1.2, 1.9   # pause: sentence, beat, section
SCRIPT = [
 ("s1", [("Here's the problem with waiting to feel ready.", P), ("Motivation is a feeling.", S), ("And like every feeling... it comes, and it goes.", P),
         ("It shows up after a great video. On the first day of a new year. On a fresh Monday morning.", S), ("For a few days, everything feels possible.", P),
         ("Then life gets busy. You're tired. It's cold outside.", S), ("And the feeling that got you started quietly fades away.", P),
         ("That's not a flaw in you. That's simply how feelings work.", S), ("They rise... and they fall.", P),
         ("Waiting for motivation is like waiting for perfect weather before you start a long walk.", S),
         ("So if your plan depends on feeling motivated... your plan depends on luck.", B)]),
 ("s2", [("Discipline is different.", S), ("Discipline isn't a mood. It's a system.", S), ("A mood asks: how do I feel today? A system only asks: what time is it?", P),
         ("It's a decision you make once... so you don't have to make it again every morning.", S),
         ("The time is already set. The shoes are already by the door. The plan is already written down.", S),
         ("You don't wait to feel like it. You simply follow what you already decided.", P), ("Research on self-control points the same way.", S),
         ("People who seem to have great willpower often aren't fighting temptation all day.", S), ("They've built habits that make the right choice the easy one.", P),
         ("Motivation gets you started. A system keeps you going.", B)]),
 ("s3", [("Picture two calendars. Same goal. Same month.", S), ("One is full of small ticks. Not perfect. There's a gap here and there.", S), ("The other is empty.", P),
         ("Both people wanted the same thing. The difference isn't talent.", S), ("It's showing up, again and again, until it becomes automatic.", S),
         ("And that takes longer than most people think.", S),
         ("In one small study from University College London, a new daily habit took sixty-six days, on average, to feel automatic.", S),
         ("For some people it was eighteen days. For others, far longer.", S), ("And missing a single day didn't undo the progress.", S),
         ("So don't aim for perfect. Aim for consistent.", B)]),
 ("s4", [("So how do you build it? Make it easy. Four steps.", P),
         ("One. Start tiny.", S), ("Not an hour at the gym. One push-up. Two pages. Five minutes.", S), ("A start so small it feels almost silly to skip.", S),
         ("You're not training your body yet. You're training yourself to show up.", S), ("On low days, tiny still counts. On good days, you can always do more.", P),
         ("Two. Same time, every day.", S), ("Decide exactly when and where. At five-thirty, before coffee, I walk.", S),
         ("When the time is decided in advance, you don't have to argue with yourself.", S), ("The same cue, at the same moment, slowly turns effort into routine.", P),
         ("Three. Remove friction.", S), ("Put the shoes by the door. Lay out your clothes the night before. Leave the book on your pillow. Charge the phone in another room.", S),
         ("Every bit of friction is a reason to quit. So remove the reasons.", S), ("Make the good choice the easiest one... and the easy distraction a little harder.", P),
         ("Four. Track it.", S), ("One tick on a calendar, every day you show up.", S), ("Writing your progress down really does help.", S),
         ("A blank square is a quiet reminder. A row of ticks is proof that you can do this.", S),
         ("And after a few weeks, you won't want to break the chain you can see.", P), ("Start tiny. Same time. Remove friction. Track it.", B)]),
 ("s5", [("So tomorrow, when the alarm goes off at five-thirty... you won't need to feel motivated.", S), ("You'll already know what to do.", P),
         ("Motivation fades. Discipline stays.", P), ("Tomorrow isn't the enemy. A promise with no plan is.", P), ("Don't wait for tomorrow. Start today.", 0.0)]),
]
K = Kokoro(str(Path.home() / ".kokoro/kokoro-v1.0.onnx"), str(Path.home() / ".kokoro/voices-v1.0.bin"))
audio, t, lines = [], 0.0, []
for sec, items in SCRIPT:
    for k, (txt, pause) in enumerate(items):
        lid = f"{sec}_{k + 1:02d}"
        a, _ = K.create(txt, voice=VOICE, speed=SPEED, lang="en-us"); a = np.asarray(a, np.float32)
        nz = np.where(np.abs(a) > 0.01)[0]; a = a[max(0, nz[0] - 240): nz[-1] + 480]
        with wave.open(str(VO / f"{lid}.wav"), "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes())
        lines.append({"id": lid, "section": sec, "text": txt, "start": round(t, 3), "end": round(t + len(a) / SR, 3)})
        audio.append(a); t += len(a) / SR
        if pause: audio.append(np.zeros(int(SR * pause), np.float32)); t += pause
a = np.concatenate(audio)
with wave.open(str(OUT / "narration.wav"), "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes())
json.dump({"voice": VOICE, "speed": SPEED, "duration": round(t, 2), "lines": lines}, open(OUT / "narration_timing.json", "w"), indent=1)
print("duration", round(t, 2), "lines", len(lines), "words", sum(len(l["text"].split()) for l in lines))

# Whisper: word timings per line + word-for-word verification
from faster_whisper import WhisperModel
M = WhisperModel("small.en", device="cpu", compute_type="int8")
norm = lambda s: re.sub(r"[^a-z0-9 ]", "", s.lower().replace("-", " ").replace("five thirty", "530").replace("five-thirty", "530"))
words, bad = [], []
for l in lines:
    segs, _ = M.transcribe(str(VO / f"{l['id']}.wav"), word_timestamps=True, language="en", initial_prompt=l["text"])
    ws = [w for s in segs for w in s.words]
    heard = " ".join(w.word.strip() for w in ws)
    if norm(heard).split() != norm(l["text"]).split():
        bad.append({"id": l["id"], "want": l["text"], "heard": heard})
    tw = l["text"].split()
    for i, w in enumerate(ws):
        words.append({"line": l["id"], "w": tw[i] if len(ws) == len(tw) and i < len(tw) else w.word.strip(), "s": round(l["start"] + w.start, 3), "e": round(l["start"] + w.end, 3)})
json.dump(words, open(OUT / "narration_words.json", "w"))
json.dump(bad, open(OUT / "whisper_check.json", "w"), indent=1)
print("whisper mismatches", len(bad))
for b in bad: print(" ", b["id"], "| want:", b["want"], "| heard:", b["heard"])
