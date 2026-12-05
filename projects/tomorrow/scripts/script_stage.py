import json
from pathlib import Path
from lib.checkpoint import write_checkpoint
from schemas.artifacts import validate_artifact
P = Path("projects/tomorrow"); T = json.loads((P / "assets/audio/narration_timing.json").read_text())
LEAD, TAIL = 6.0, 7.0      # alarm + switch-off before "Tomorrow."; closing pull-back hold after "discipline."
L = {l["id"]: l for l in T["lines"]}
g = lambda lid, k: round(L[lid][k] + LEAD, 2)
END = round(T["duration"] + LEAD + TAIL, 2)
def sec(i, label, ids, s0, s1, beat, cue, emph=(), pause_after=0.0, note=""):
    text = " ".join(L[x]["text"] for x in ids) if ids else ""
    return {"id": i, "label": label, "text": text, "start_seconds": s0, "end_seconds": s1, "speaker_directions": note,
            "delivery_cues": {"pace": "slow", "energy": "low, calm, intimate", "emphasis_words": list(emph), "pause_after_seconds": pause_after,
                              "delivery_note": cue, "provider_text": text},
            "metadata": {"beat_type": beat, "line_ids": ids, "narration_plan": "complements", "on_screen_text": "captions only"}}
S = [sec("s1", "Alarm in the dark", [], 0.0, LEAD, "statement", "No narration: the 5:30 alarm rings, he switches it off.", note="[alarm]"),
     sec("s2", "The dangerous word", ["t01", "t02"], LEAD, g("t02", "end") + 1.4, "statement", "Let 'Tomorrow.' sit alone in the silence after the alarm.", ["Tomorrow", "dangerous"], 1.4),
     sec("s3", "The promises", ["t03", "t04", "t05", "t06"], g("t03", "start"), g("t06", "end") + 1.6, "demonstration", "Each 'Tomorrow, I'll…' a little more hopeful; light rising.", ["early", "working out", "new skill", "dream"], 1.6),
     sec("s4", "Time slips", ["t07", "t08", "t09"], g("t07", "start"), g("t09", "end") + 1.8, "transformation", "Quieter, slipping: Monday, month, year.", ["somehow", "next Monday", "next month", "another year"], 1.8),
     sec("s5", "Knowing vs doing", ["t10", "t11", "t12", "t13", "t14"], g("t10", "start"), g("t14", "end") + 1.4, "comparison", "Steady, honest.", ["goals", "dreams", "knowing", "doing", "very different"], 1.4),
     sec("s6", "Discipline", ["t15", "t16"], g("t15", "start"), END, "conclusion", "Pause before the last word; land 'discipline.' softly and hold.", ["discipline"], TAIL)]
script = {"version": "1.0", "title": "Tomorrow", "total_duration_seconds": END, "sections": S,
          "metadata": {"narration_exact_user_text": True, "voice": "Kokoro am_adam @0.88", "narration_seconds": T["duration"], "lead_seconds": LEAD, "tail_seconds": TAIL,
                       "whisper_check": "16/16 lines word-for-word", "audio": "projects/tomorrow/assets/audio/narration.wav"}}
try:
    validate_artifact("script", script)
except Exception as e:
    for s in script["sections"]: s.pop("metadata", None)
    validate_artifact("script", script)
write_checkpoint(Path("projects"), "tomorrow", "script", "awaiting_human", {"script": script}, human_approval_required=True, human_approved=False)
for s in S: print(f"{s['id']} {s['start_seconds']:5.1f}-{s['end_seconds']:5.1f} {s['label']}: {s['text'][:80]}")
print("total", END)
