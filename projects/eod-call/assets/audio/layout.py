"""Lay the revision-2 lines end to end with hand-set gaps -> remotion-composer/projects/eod-call/cues/film.json.
Usage: python layout.py"""
import json
from pathlib import Path
HERE = Path(__file__).parent
RC = HERE.parents[3] / "remotion-composer/projects/eod-call"
TEMPO = 1.06                     # all speech played 6% faster (pitch kept) so the film lands under 60 s
dur = {k: v["duration"] / TEMPO for k, v in json.loads((HERE / "vo/vo_log.json").read_text()).items()}
words = json.loads((HERE / "vo/words.json").read_text())
START = 2.75                     # after the 5 joins (0, .6, 1.2, 1.8, 2.4)
# (clip, gap before it)
SEQ = [("P1", 0), ("D1", .2), ("T1", .15), ("V1", .15), ("P2", .3), ("A1", .25),
       ("P3", .4), ("A2", .3), ("P4", .25), ("A3a", .3), ("A3b", .1),
       ("D2a", 1.6),             # frozen silence (crickets)
       ("D2b", .4), ("T2", .25),
       ("P5a", 1.2),             # Veronica laughs on mute
       ("P5b", .45), ("A4a", .3), ("A4b", .2), ("D3", .25),
       ("P6", .45), ("A5", .3), ("D4", .3), ("T3", .25), ("V2", .25),
       ("P7", .4), ("A6a", .3), ("A6b", .35)]
HOLD = 1.5                       # final freeze frame
t = START; vo = []
for cid, gap in SEQ:
    t += gap; vo.append({"id": cid, "at": round(t, 2)}); t += dur[cid]
end = round(t + HOLD, 2)
at = {v["id"]: v["at"] for v in vo}; E = lambda c: at[c] + dur[c]
sfx = [{"name": "join_chime", "at": j, "gain": 0.45} for j in (0, .6, 1.2, 1.8, 2.4)]
sfx += [{"name": "unmute_click", "at": round(at[c] - .2, 2), "gain": 0.5} for c in ("D1", "T1", "V1")]
sfx += [{"name": "crickets", "at": round(E("A3b") + .15, 2), "gain": 0.35, "dur": 1.45, "fade": 0.3}]
vl = round(E("T2") + .1, 2)      # Veronica's muted laugh
sfx += [{"name": "veronica_giggle", "at": vl, "gain": 0.32, "dur": 1.2, "fade": 0.3}, {"name": "emoji_pop", "at": vl + .1, "gain": 0.5}]
sfx += [{"name": "record_scratch", "at": round(at["P5b"] - .45, 2), "gain": 0.5},
        {"name": "bonk", "at": round(at["P5b"] + words["P5b"][-1]["s"] / TEMPO, 2), "gain": 0.45}]  # on "DAY"
sfx += [{"name": "emoji_pop", "at": round(at["A6b"] + .1, 2), "gain": 0.5}]
cue = {"duration_s": end, "tempo": TEMPO, "beats": {"veronica_laugh": vl, "freeze": round(E("A6b") + .35, 2)}, "vo": vo, "sfx": sfx}
(RC / "cues/film.json").write_text(json.dumps(cue, indent=1))
print(f"duration {end} s; freeze at {cue['beats']['freeze']}")
for v in vo: print(f"  {v['id']:4s} {v['at']:6.2f}-{v['at'] + dur[v['id']]:6.2f}")
