"""v2.1 audio: new opening (narration + Later's whisper + alarm + quiet sfx) + the unchanged v2 programme shifted by DELTA.
Writes public/mix_v21.wav (relative levels, no loudnorm), captions_open.json, renders/section_v21.srt (full film)."""
import json, re, subprocess, sys, wave, numpy as np
from pathlib import Path
ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "kits/stylized3d_room/audio"))
from compose import build_mix, build_cues, srt
P = ROOT / "projects/discipline-beats-motivation-cartoon"; A = P / "assets/audio"; OP = A / "opening"
RC = ROOT / "remotion-composer/projects/discipline-cartoon"
OLD_NARR = ROOT / "projects/discipline-beats-motivation-2d/assets/audio"
OPEN_END, OLD_START, OLD_END = 33.6, 13.0, 261.5
DELTA = OPEN_END - OLD_START; END = OLD_END + DELTA
SR = 24000
# 1) one narration track: opening (its timing already includes its 1.6 s lead) padded to OPEN_END, then the v2 narration
def read24(p):
    with wave.open(str(p)) as w: return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32767
o = read24(OP / "narration.wav"); main = read24(OLD_NARR / "narration.wav")
o = np.concatenate([o, np.zeros(int(SR * OPEN_END) - len(o), np.float32)])
full = np.concatenate([o, main])
with wave.open(str(A / "narration_v21.wav"), "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(full, -1, 1) * 32767).astype(np.int16).tobytes())
# 2) sfx: new opening events + old v2 events (>= 13 s) shifted by DELTA
S = lambda n: str(A / "sfx" / f"{n}.wav"); L = lambda n: str(ROOT / "projects/later/assets/audio/sfx" / f"{n}.wav")
t = np.arange(int(48000 * 6.3)) / 48000; ph = t % 0.9
on = ((ph < 0.11) | ((ph > 0.18) & (ph < 0.29))).astype(np.float32); e = np.convolve(on, np.ones(240) / 240, "same")
beep = (0.55 * np.sin(2 * np.pi * 1760 * t) + 0.3 * np.sin(2 * np.pi * 2637 * t)) * e
with wave.open(S("alarm_open"), "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(48000); w.writeframes((np.clip(beep, -1, 1) * 32767).astype(np.int16).tobytes())
G, Gs = 0.10, 0.065
new = [{"file": S("alarm_open"), "at": 0.0, "gain": 0.032}, {"file": L("lamp_click"), "at": 6.3, "gain": G},
       {"file": S("whisper"), "at": 7.6, "gain": 0.22},
       {"file": L("laptop_close"), "at": 15.6, "gain": Gs}, {"file": L("drawer_slide_thud"), "at": 16.5, "gain": 0.05},
       {"file": L("mug_scrape"), "at": 18.9, "gain": Gs}] + \
      [{"file": L("marker_squeak"), "at": round(20.4 + (4 + i * 11) / 24, 2), "gain": 0.05} for i in range(4)] + \
      [{"file": L("exhale"), "at": 24.95, "gain": 0.09}, {"file": L("low_swell"), "at": 29.6, "gain": 0.06}]
old = [dict(x, at=round(x["at"] + DELTA, 3)) for x in json.loads((A / "sfx.json").read_text()) if x["at"] >= OLD_START - 0.01]
(A / "sfx_v21.json").write_text(json.dumps(new + old, indent=1))
music = ROOT / "projects/discipline-beats-motivation-2d/assets/music/soft_piano_loop.wav"
build_mix(A / "narration_v21.wav", music, 0.0, END, OPEN_END - 0.6, RC / "public/mix_v21.wav", new + old, normalize=False)
# 3) captions for the opening (burned into the new opening render) + the full-film SRT
OT = json.loads((OP / "narration_timing.json").read_text()); OW = json.loads((OP / "narration_words.json").read_text())
open_cues = build_cues(OT, OW, 0.0, smart=True)
(RC / "captions_open.json").write_text(json.dumps({"total": OPEN_END, "cues": open_cues}, indent=1))
def parse(s):
    out = []
    for b in re.split(r"\n\s*\n", s.strip()):
        ls = b.strip().splitlines()
        if len(ls) >= 3:
            a, b2 = [sum(float(x) * k for x, k in zip(re.split("[:,]", v.strip())[:3], (3600, 60, 1))) + int(re.split("[:,]", v.strip())[3]) / 1000 for v in ls[1].split("-->")]
            out.append({"start": a, "end": b2, "text": " ".join(ls[2:])})
    return out
old_cues = [dict(c, start=round(c["start"] + DELTA, 3), end=round(c["end"] + DELTA, 3)) for c in parse((P / "renders/section.srt").read_text()) if c["start"] >= OLD_START - 0.1]
(P / "renders/section_v21.srt").write_text(srt(open_cues + old_cues))
main_caps = json.loads((RC / "captions.json").read_text())["cues"]
full_caps = open_cues + [dict(c, start=round(c["start"] + DELTA, 3), end=round(c["end"] + DELTA, 3)) for c in main_caps if c["start"] >= OLD_START - 0.1]
(RC / "captions_full.json").write_text(json.dumps({"total": END, "cues": full_caps}, indent=1))
print(json.dumps({"delta": DELTA, "end": END, "open_cues": len(open_cues), "total_cues": len(open_cues) + len(old_cues), "sfx": len(new) + len(old)}))
