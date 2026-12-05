import json
from pathlib import Path
from lib.checkpoint import write_checkpoint
from schemas.artifacts import validate_artifact
P = Path("projects/tomorrow"); T = json.loads((P / "assets/audio/narration_timing.json").read_text())
LEAD, END = 6.0, 61.9
L = {l["id"]: (round(l["start"] + LEAD, 2), round(l["end"] + LEAD, 2)) for l in T["lines"]}
# (id, brief shot #, start, end, setup, subject + motion, framing, camera, light, narration line ids)
SH = [
 ("sh01", 1, 0.0, 4.6, "A", "Alarm clock on the nightstand reads 5:30 AM and rings (shakes, orange digits). The man is a still dark shape under the blanket behind it.",
  "Medium-wide: clock FG right, bed + sleeping shape MG, window BG", "Low, eye level with the nightstand; 35mm; slow push-in toward the clock; shallow DOF on the clock", "Dark: cool blue moonlight, warm glow from the digits", []),
 ("sh02", 2, 4.6, 9.0, "B", "From behind his head and shoulder: his hand comes out from under the blanket, reaches over and switches the alarm off (5.5 s); digits dim; silence; the hand slides back.",
  "Over-the-shoulder from behind (no face): back of head + shoulder FG, arm + clock MG", "Static with a slight handheld drift; 50mm; focus on the hand/clock", "Dark blue; clock glow dies", ["t01"]),
 ("sh03", 3, 9.0, 13.5, "C", "The window: first light. The sky outside shifts from deep blue toward pale gold; a faint light shaft starts to form on the floor.",
  "Wide from the room toward the window; bed edge FG left", "Slow lateral track right; 28mm", "Cool blue -> first warmth", ["t02"]),
 ("sh04", 3, 13.5, 20.5, "C", "Sunlight slowly fills the room: a warm shaft crawls across the floor and up onto the bed; dust motes drift in the beam.",
  "Medium: light shaft on floor/bed, window edge BG", "Slow tilt up from floor to bed; 35mm", "Blue -> gold, rising", ["t03", "t04", "t05"]),
 ("sh05", 4, 20.5, 27.6, "D", "He lies in bed scrolling on his phone; phone glow on him; thumb scrolls; morning light rising behind.",
  "From behind and above his head (no face): phone screen + hand FG/MG, blanket, window light BG", "Slow push-in; 50mm; DOF on the phone", "Phone glow (cool white) + rising gold", ["t06", "t07"]),
 ("sh06", 5, 27.6, 29.6, "E", "Glimpse: workout plan on the wall/desk, a checklist with only the first boxes ticked.", "Close-up insert", "Slow push; 50mm, shallow DOF", "Gold morning", ["t07"]),
 ("sh07", 4, 29.6, 30.3, "D2", "Back on the phone glow (side angle).", "Medium side view at mattress level, distance (no face detail)", "Static", "Gold", []),
 ("sh08", 5, 30.3, 32.3, "E", "Glimpse: an untouched book on the shelf, bookmark at page one, dust in the light.", "Close-up insert", "Slow lateral slide", "Gold", ["t08"]),
 ("sh09", 4, 32.3, 33.2, "D", "Phone glow, thumb still scrolling.", "Behind-the-head (no face)", "Static", "Gold", []),
 ("sh10", 5, 33.2, 35.2, "E", "Glimpse: the laptop sitting closed on the desk in a bar of sunlight.", "Close-up insert", "Slow push", "Gold", ["t09"]),
 ("sh11", 3, 35.2, 37.7, "C", "The whole room in full morning light; he hasn't moved. Time has passed.", "Wide", "Static hold", "Full warm gold", []),
 ("sh12", 4, 37.7, 44.6, "F", "High angle over the foot of the bed: him lying on his side with the phone, sun across the blanket.", "High-angle medium-wide from behind/side (no face)", "Very slow crane down; 35mm", "Warm gold", ["t10", "t11", "t12"]),
 ("sh13", 4, 44.6, 51.0, "G", "'Knowing vs doing': the closed laptop and running shoes sharp in the FG, him in bed soft in the BG; focus racks from the laptop to him on 'actually doing it'.",
  "FG laptop/shoes, BG man in bed", "Rack focus; 50mm; static", "Warm gold", ["t13", "t14"]),
 ("sh14", 6, 51.0, 61.9, "H", "Final: he's still in bed scrolling. The camera slowly pulls back through the room; 'discipline.' lands at 54.1 s; hold; fade to black over the last 1.5 s.",
  "Medium-wide -> wide; him small in the frame", "Slow dolly back; 35mm -> wide", "Warm gold, quiet", ["t15", "t16"]),
]
scenes, setups = [], {}
for sid, brief, s0, s1, setup, subj, frame, cam, light, lines in SH:
    narr = " ".join(next(l["text"] for l in T["lines"] if l["id"] == x) for x in lines)
    scenes.append({"id": sid, "type": "animation", "description": subj, "start_seconds": s0, "end_seconds": round(s1, 2),
                   "framing": frame, "movement": cam, "transition_in": "fade_in" if sid == "sh01" else "cut", "transition_out": "fade_out" if sid == "sh14" else "cut",
                   "narrative_role": {1: "establish_context", 2: "introduce_subject", 3: "transition", 4: "build_tension", 5: "evidence", 6: "resolution"}[brief],
                   "hero_moment": sid in ("sh02", "sh14"),
                   "overlay_notes": f"captions (burned, bottom centre): {narr}" if narr else "no captions",
                   "shot_intent": f"Brief shot {brief}; light: {light}"})
    setups.setdefault(setup, 0); setups[setup] += 1
frames = round(END * 24)
plan = {"version": "1.0", "scenes": scenes, "metadata": {
    "animation_mode": "3d_blender_stylized", "render_runtime": "remotion (compose) / blender eevee (shots)",
    "set": "one bedroom (Kenney CC0 Furniture Kit + simple walls/window), one stylized man (dark hoodie, dark jeans), one light rig animated cool blue -> warm gold",
    "camera_setups": sorted(setups), "transitions": "hard cuts; fade in/out at the ends only",
    "captions": "burned, word-timed phrases, bottom centre + .srt",
    "music": "soft minimal piano/ambient, enters after the alarm (~6 s), low under the voice, fades with the picture",
    "render_estimate": {"draft_720p_16spp_seconds_per_frame": 0.78, "total_frames": frames, "draft_minutes": round(frames * 0.78 / 60 + len(SH) * 0.25, 1),
                        "final_1080p_estimate_minutes": "90-120 (to be measured on one frame before committing)"},
    "total_seconds": END}}
validate_artifact("scene_plan", plan)
write_checkpoint(Path("projects"), "tomorrow", "scene_plan", "awaiting_human", {"scene_plan": plan}, human_approval_required=True, human_approved=False)
for s in scenes: print(f"{s['id']} {s['start_seconds']:5.1f}-{s['end_seconds']:5.1f} ({s['end_seconds']-s['start_seconds']:.1f}s) {s['description'][:70]}")
print(plan["metadata"]["render_estimate"])
