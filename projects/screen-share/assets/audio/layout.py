"""Lay out SCREEN SHARE. lines + SFX -> remotion-composer/projects/screen-share/cues/<name>.json.
Usage: python layout.py sample|film"""
import json, sys
from pathlib import Path
HERE = Path(__file__).parent
RC = HERE.parents[3] / "remotion-composer/projects/screen-share"
name = sys.argv[1]
TEMPO = 1.0
dur = {k: v["duration"] / TEMPO for k, v in json.loads((HERE / "vo/vo_log.json").read_text()).items()}
vo, sfx, beats = [], [], {}
t = 0.0
def say(cid, gap):
    global t
    t += gap; vo.append({"id": cid, "at": round(t, 2)}); t += dur[cid]
def fx(name_, at, gain, **k):
    sfx.append({"name": name_, "at": round(at, 2), "gain": gain, **k})

def share_block():
    """Aiden: 'Absolutely…' -> share -> 'is that our quarterly report?' -> clicks -> freeze -> 'little issue'."""
    global t
    say("A1", 0.3)
    beats["share_on"] = round(t + 0.5, 2); t = beats["share_on"]
    fx("share_start", t, 0.5)
    say("P3a", 1.6); say("P3b", 0.3); say("A2", 0.3)
    beats["clicks"] = round(t + 0.1, 2)
    fx("mouse_clicks", beats["clicks"], 0.7, dur=2.4, fade=0.2)          # frantic clicking: two layers, offset
    fx("mouse_clicks", beats["clicks"] + 0.13, 0.5, dur=2.2, fade=0.2)
    say("A3a", 0.9); say("A3b", 0.2)
    beats["freeze"] = round(t + 0.35, 2)
    fx("game_loop", beats["share_on"] + 0.05, 0.4, dur=beats["freeze"] - beats["share_on"] - 0.05, fade=0.01)
    fx("tire_screech", beats["share_on"] + 0.9, 0.3)
    fx("freeze_stutter", beats["freeze"], 0.38, dur=1.0, fade=0.05)
    fx("error_chime", beats["freeze"] + 1.05, 0.4)
    t = beats["freeze"]
    say("A4", 1.4)

def film():
    global t
    beats["joins"] = [0, 0.6, 1.2, 1.8, 2.4]
    for j in beats["joins"]: fx("join_chime", j, 0.45)
    t = 2.8; say("P1", 0)
    for c in ("D1", "T1", "V1"):
        fx("unmute_click", t + 0.2 - 0.25, 0.5); say(c, 0.2)
    say("P2", 0.35)
    share_block()
    say("P4a", 0.6); say("P4b", 0.25); say("A5", 0.25)
    beats["laugh_on"] = round(t + 0.2, 2)
    fx("unmute_click", beats["laugh_on"], 0.45); fx("unmute_click", beats["laugh_on"] + 0.15, 0.45)   # Dev + Theo mute
    fx("giggle_dev", beats["laugh_on"] + 0.15, 0.3); fx("giggle_theo", beats["laugh_on"] + 0.45, 0.26)
    say("D2", 0.75); say("T2", 0.25)
    fx("giggle_dev", t + 0.05, 0.24, dur=1.2, fade=0.4); fx("giggle_theo", t + 0.2, 0.2, dur=1.0, fade=0.4)
    beats["straight_face"] = round(t, 2)
    say("A6", 0.9); say("V2a", 0.25); say("V2b", 0.2)
    beats["vero_freeze"] = round(t - 0.02, 2)
    fx("freeze_stutter", t - 0.02, 0.12, dur=0.35, fade=0.05)
    beats["vero_left"] = round(t + 1.0, 2); fx("leave_blip", beats["vero_left"], 0.5)
    t = beats["vero_left"]
    say("P5a", 1.0); beats["dev_off"] = round(t + 0.3, 2); fx("unmute_click", beats["dev_off"], 0.6)
    say("P5b", 0.7); beats["theo_off"] = round(t + 0.3, 2); fx("unmute_click", beats["theo_off"], 0.6)
    beats["unfreeze"] = round(t + 1.0, 2)
    fx("game_loop", beats["unfreeze"], 0.5, dur=2.0, fade=0.3); fx("tire_screech", beats["unfreeze"] + 0.05, 0.4); fx("horn", beats["unfreeze"] + 0.5, 0.45)
    return round(beats["unfreeze"] + 2.0, 2)

if name == "sample":
    beats["joins"] = [-1, -1, -1, -1, -1]
    share_block()
    end = round(t + 0.9, 2)
else:
    end = film()
cue = {"duration_s": end, "tempo": TEMPO, "beats": beats, "vo": vo, "sfx": sfx}
(RC / "cues").mkdir(exist_ok=True)
(RC / f"cues/{name}.json").write_text(json.dumps(cue, indent=1))
print(f"{name}: {end} s", beats)
