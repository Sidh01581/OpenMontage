"""Audio + captions for THE MOUNTAIN THAT DIDN'T MOVE.
mix.wav (narration from LEAD, 'Emotional Cinematic' by AtlasAudio ducked under the voice, quiet SFX; no loudnorm -> finalize does -14 LUFS linear),
captions.json (Shorts chunks <= 4 words with per-word times for the highlight), renders/the_mountain_that_didnt_move.srt"""
import json, sys, wave, numpy as np
from pathlib import Path
ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "kits/stylized3d_room/audio"))
from compose import build_mix, srt
P = ROOT / "projects/the-mountain-that-didnt-move"; A = P / "assets/audio"; S = A / "sfx"
RC = ROOT / "remotion-composer/projects/mountain-short"
LEAD, END = 0.6, 59.0
SR = 48000
rng = np.random.default_rng(7)
def save(name, x):
    with wave.open(str(S / f"{name}.wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
def step():   # one gravel footstep: short filtered noise crunch
    n = int(SR * 0.16); t = np.arange(n) / SR
    x = rng.standard_normal(n) * np.exp(-t * 34)
    x = np.convolve(x, np.ones(6) / 6, "same"); return (x / np.abs(x).max() * 0.9).astype(np.float32)
def steps(count, gap):
    out = np.zeros(int(SR * (count * gap + 0.3)), np.float32)
    for i in range(count):
        s = step() * (0.8 + 0.2 * rng.random()); a = int(SR * i * gap); out[a:a + len(s)] += s
    return out
save("steps_slow", steps(4, 0.55)); save("steps_steady", steps(6, 0.42)); save("steps_climb", steps(8, 0.4))
n = int(SR * 0.7); t = np.arange(n) / SR   # rock slip: gravel slide + a few pebbles
slide = rng.standard_normal(n) * np.exp(-t * 4) * (0.5 + 0.5 * np.sin(t * 60))
for k in range(5):
    a = int(SR * (0.15 + k * 0.1)); p = step()[: int(SR * 0.08)] * 0.7; slide[a:a + len(p)] += p
save("rock_slip", (slide / np.abs(slide).max() * 0.9).astype(np.float32))
L = lambda n: str(S / f"{n}.wav")
sfx = [
 {"file": L("wind"), "at": 0.0, "gain": 0.035}, {"file": L("exhale"), "at": 2.9, "gain": 0.05}, {"file": L("steps_slow"), "at": 3.6, "gain": 0.05},
 {"file": L("steps_slow"), "at": 4.8, "gain": 0.04}, {"file": L("steps_climb"), "at": 6.8, "gain": 0.045}, {"file": L("rock_slip"), "at": 8.45, "gain": 0.07},
 {"file": L("rain"), "at": 9.3, "gain": 0.05}, {"file": L("steps_slow"), "at": 9.5, "gain": 0.04}, {"file": L("wind"), "at": 12.3, "gain": 0.06},
 {"file": L("thump"), "at": 13.0, "gain": 0.07}, {"file": L("exhale"), "at": 18.7, "gain": 0.06}, {"file": L("wind"), "at": 23.2, "gain": 0.06},
 {"file": L("steps_slow"), "at": 25.7, "gain": 0.04}, {"file": L("low_swell"), "at": 29.0, "gain": 0.08}, {"file": L("shimmer_grow"), "at": 38.4, "gain": 0.05},
 {"file": L("steps_climb"), "at": 43.7, "gain": 0.05}, {"file": L("steps_steady"), "at": 47.1, "gain": 0.045}, {"file": L("shimmer_grow"), "at": 50.3, "gain": 0.07},
]
music = P / "assets/music/cand2.mp3"
build_mix(A / "narration.wav", music, LEAD, END, 0.0, RC / "public/mix.wav", sfx, normalize=False)
# MUSIC_V4 (user: "background music is too loud sometimes, add only when required"): no music in scenes 1-3;
# it enters softly when the traveler arrives (25.6 s) and builds to the sunrise; lower bed, stronger ducking under the voice.
import compose
compose.MUSIC_BED, compose.DUCK = 0.36, 0.5
build_mix(A / "narration.wav", music, LEAD, END, 24.8, RC / "public/mix_v4.wav", sfx, normalize=False)
# captions: chunks of <= 4 words, split at punctuation; each word keeps its time for the highlight
T = json.loads((A / "narration_timing.json").read_text()); Wd = json.loads((A / "narration_words.json").read_text())
chunks = []
for l in T["lines"]:
    ws = [w for w in Wd if w["line"] == l["id"]]
    phrases, cur = [], []
    for i, w in enumerate(ws):   # 1) split at punctuation
        cur.append(w)
        if w["w"].endswith((",", ".", "?", "...", "!")) or i == len(ws) - 1: phrases.append(cur); cur = []
    for ph in phrases:            # 2) split long phrases into even groups of <= 4 words
        k = -(-len(ph) // 4); size = -(-len(ph) // k)
        for j in range(0, len(ph), size): chunks.append({"line": l["id"], "words": ph[j:j + size]})
cues = []
for c in chunks:
    w0, w1 = c["words"][0], c["words"][-1]
    words = [{"w": ("YOU" if w["w"].lower() == "you" and c["line"] == "l22" else w["w"]), "s": round(w["s"] + LEAD, 3), "e": round(w["e"] + LEAD, 3)} for w in c["words"]]
    cues.append({"start": round(w0["s"] + LEAD - 0.05, 3), "end": round(w1["e"] + LEAD + 0.3, 3), "text": " ".join(x["w"] for x in words), "words": words})
for i in range(len(cues) - 1):
    cues[i]["end"] = min(cues[i]["end"], cues[i + 1]["start"] - 0.02)
(RC / "captions.json").write_text(json.dumps({"total": END, "cues": cues}, indent=1))
(P / "renders/the_mountain_that_didnt_move.srt").write_text(srt(cues))
print("cues", len(cues), "max words", max(len(c["words"]) for c in cues))
