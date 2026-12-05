"""Proposal + script + scene_plan checkpoints (user approved all three together with 3 edits, 2026-12-05)."""
import json, shutil
from pathlib import Path
from lib.checkpoint import write_checkpoint
from schemas.artifacts import validate_artifact
PID = "discipline-beats-motivation-2d"; P = Path("projects") / PID
OPEN = 61.917
# research brief: same research as the (unused) 3D attempt
rb = json.loads((Path("projects/discipline-beats-motivation-3d/checkpoint_research.json")).read_text())["artifacts"]["research_brief"]
validate_artifact("research_brief", rb)
write_checkpoint(Path("projects"), PID, "research", "completed", {"research_brief": rb}, human_approval_required=False, human_approved=False)

def opt(i, l, s, r, rej=None):
    d = {"option_id": i, "label": l, "score": s, "reason": r}
    if rej: d["rejected_because"] = rej
    return d
def dec(n, stage, cat, subj, opts, sel, reason):
    return {"decision_id": n, "stage": stage, "category": cat, "subject": subj, "options_considered": opts, "selected": sel, "reason": reason, "user_approved": True, "confidence": 0.85}
concepts = [
 {"id": "c1", "title": "Discipline Beats Motivation (TOMORROW opener + 2D)", "hook": "Here's the problem with waiting to feel ready.", "narrative_structure": "story",
  "visual_approach": "TOMORROW unchanged as the first 62 s, then kinetic text, simple icons/motion graphics and graded Pixabay stock (objects/nature, no faces); payoff reuses TOMORROW's own OFF-press frames",
  "target_duration_seconds": 309, "why_this_works": "User's structure; fastest path, no Blender"},
 {"id": "c2", "title": "Calendars after the steps", "hook": "Here's the problem with waiting to feel ready.", "narrative_structure": "story",
  "visual_approach": "Same, with the two calendars moved after the four steps as their result", "target_duration_seconds": 309, "why_this_works": "Calendars become the payoff of the steps"},
 {"id": "c3", "title": "All-typography", "hook": "Motivation is a feeling.", "narrative_structure": "story",
  "visual_approach": "Kinetic typography only, no stock", "target_duration_seconds": 300, "why_this_works": "Cleanest, but loses the cool-to-warm mood of the opener"}]
tools = [{"tool_name": "kokoro-82M (local)", "role": "Narration", "provider": "kokoro", "available": True, "estimated_cost_usd": 0, "why_this_provider": "Same narrator as TOMORROW; no paid TTS configured"},
         {"tool_name": "pixabay_video", "role": "Stock clips", "provider": "pixabay", "available": True, "estimated_cost_usd": 0, "why_this_provider": "Free, configured"},
         {"tool_name": "pixabay_music (Soft Piano, leberch)", "role": "Music bed", "provider": "pixabay_music", "available": True, "estimated_cost_usd": 0, "why_this_provider": "Free, same family as TOMORROW's music"}]
plan = {"pipeline": "animated-explainer", "playbook": "custom: dark calm, cool->warm grade, Space Grotesk, kit captions",
 "stages": [{"stage": "script", "tools": [{"tool_name": "faster-whisper", "role": "word-for-word check + word timings", "provider": "local", "available": True, "estimated_cost_usd": 0}], "approach": "Approved script, Kokoro am_adam 0.88"},
            {"stage": "assets", "tools": tools, "approach": "Narration, stock by ID, callback frames from TOMORROW's existing renders"},
            {"stage": "compose", "tools": [{"tool_name": "remotion", "role": "Section composition + captions", "provider": "remotion", "available": True, "estimated_cost_usd": 0}], "approach": "720p draft, 1080p final, opener stream-copied, -14 LUFS"}],
 "quality_tradeoffs": [{"tradeoff": "Kokoro (free) vs paid TTS (not configured)", "recommendation": "Kokoro am_adam", "quality_impact": "Matches the opener's narrator"}], "render_runtime": "remotion"}
cost = {"total_estimated_usd": 0, "budget_verdict": "no_budget_set", "line_items": [{"tool": t, "operation": o, "estimated_usd": 0} for t, o in
        (("kokoro", "narration"), ("pixabay_video", "15 stock clips"), ("pixabay_music", "music bed"), ("remotion", "compose"))]}
pp = {"version": "1.0", "concept_options": concepts, "selected_concept": {"concept_id": "c1", "rationale": "User approved", "modifications": [
        "Lally line: 'In one small study from University College London...'", "Ending: 'Tomorrow isn't the enemy. A promise with no plan is.'", "Shot plan ends where the narration ends"]},
      "production_plan": plan, "cost_estimate": cost, "approval": {"status": "approved_with_changes", "user_notes": "Approved with 3 edits; render draft + final without stopping", "approved_budget_usd": 0}}
validate_artifact("proposal_packet", pp)
log = {"version": "1.0", "project_id": PID, "decisions": [
 dec("d-000", "proposal", "pipeline_selection", "Production pipeline", [opt("animated-explainer", "animated-explainer", 0.9, "2D motion graphics + stock, user asked for the fast 2D pipeline"),
     opt("documentary-montage", "documentary-montage", 0.5, "Stock-led", "Needs corpus retrieval; less control over motion graphics"), opt("animation", "animation (Blender)", 0.2, "", "User: no Blender for new shots")], "animated-explainer", "User brief"),
 dec("d-001", "proposal", "render_runtime_selection", "Render runtime", [opt("remotion", "Remotion", 0.9, "Kit captions, word-timed cues, stock + MG"),
     opt("hyperframes", "HyperFrames", 0.5, "Available", "Caption style and mix would need rebuilding"), opt("ffmpeg", "FFmpeg", 0.2, "", "No libass for burned captions")], "remotion", "Recommended and approved"),
 dec("d-002", "proposal", "voice_selection", "Narrator voice", [opt("am_adam", "Kokoro am_adam @0.88", 0.9, "Same narrator as TOMORROW"),
     opt("paid", "Paid TTS (ElevenLabs etc.)", 0.3, "", "Not configured; paid")], "am_adam", "Best available, matches opener"),
 dec("d-003", "proposal", "music_source", "Music bed", [opt("soft_piano", "Soft Piano (leberch, Pixabay)", 0.85, "Soft, same family as TOMORROW"),
     opt("better_hands", "Better Hands (music_library)", 0.4, "", "License unknown")], "soft_piano", "Approved; looped with an 8 s crossfade to cover 4 min")]}
validate_artifact("decision_log", log)
write_checkpoint(Path("projects"), PID, "proposal", "completed", {"proposal_packet": pp, "decision_log": log}, human_approval_required=True, human_approved=True)

T = json.loads((P / "assets/audio/narration_timing.json").read_text()); LEAD = 1.2
names = {"s1": "Motivation is a feeling", "s2": "Discipline is a system", "s3": "Two calendars", "s4": "Make it easy: four steps", "s5": "Payoff"}
S = []
for sec, label in names.items():
    ls = [l for l in T["lines"] if l["section"] == sec]
    text = " ".join(l["text"] for l in ls)
    S.append({"id": sec, "label": label, "text": text, "start_seconds": round(OPEN + ls[0]["start"] + LEAD, 2), "end_seconds": round(OPEN + ls[-1]["end"] + LEAD, 2),
              "speaker_directions": "calm, low, slow, natural pauses",
              "delivery_cues": {"pace": "slow", "energy": "low, calm", "emphasis_words": [], "pause_after_seconds": 1.9, "delivery_note": "same narrator as TOMORROW", "provider_text": text}})
script = {"version": "1.0", "title": "Discipline Beats Motivation", "total_duration_seconds": round(OPEN + 246.8, 2), "sections": S}
validate_artifact("script", script)
write_checkpoint(Path("projects"), PID, "script", "completed", {"script": script}, human_approval_required=True, human_approved=True)

SH = [(0.0, 4.2, "rain + WAITING TO FEEL READY"), (4.2, 7.0, "candle + MOTIVATION IS A FEELING"), (7.0, 10.7, "MG motivation wave"), (10.7, 17.2, "MG three moments"),
      (17.2, 20.6, "sparkler"), (20.6, 25.0, "rain + busy/tired/cold"), (25.0, 29.0, "embers fading"), (29.0, 35.8, "MG wave decays"), (35.8, 42.0, "empty road"),
      (42.0, 47.9, "candle burned low, fade"), (47.9, 50.7, "sunrise + DISCIPLINE"), (50.7, 53.9, "MG mood vs system"), (53.9, 59.3, "MG feel vs 5:30 clock"),
      (59.3, 64.6, "hand writing"), (64.6, 70.9, "MG three tiles over alarm clock"), (70.9, 76.0, "coffee"), (76.0, 88.7, "MG habits > willpower + credit"),
      (88.7, 94.0, "dominoes"), (94.0, 113.9, "MG two calendars"), (113.9, 116.9, "hourglass"), (116.9, 129.9, "MG 66 days + credit"), (129.9, 133.7, "MG missed day"),
      (133.7, 138.2, "MG consistent > perfect"), (138.2, 142.5, "mountain + MAKE IT EASY"), (142.5, 153.0, "MG step 1"), (153.0, 162.4, "plant + show up"),
      (162.4, 170.3, "MG step 2 if-then"), (170.3, 180.5, "alarm clock"), (180.5, 191.1, "MG step 3 friction tiles"), (191.1, 201.3, "shoes"),
      (201.3, 209.9, "MG step 4 calendar ticks"), (209.9, 220.0, "MG chain"), (220.0, 224.8, "MG recap"), (224.8, 233.5, "TOMORROW callback frames (OFF press)"), (233.5, 246.8, "sunrise end card")]
scenes = [{"id": "op", "type": "animation", "description": "TOMORROW, unchanged", "start_seconds": 0.0, "end_seconds": OPEN, "transition_in": "cut", "transition_out": "fade_out",
           "narrative_role": "establish_context", "hero_moment": True}]
for i, (a, b, d) in enumerate(SH):
    scenes.append({"id": f"sc{i + 1:02d}", "type": "animation" if d.startswith("MG") else "broll", "description": d, "start_seconds": round(OPEN + a, 2),
                   "end_seconds": round(OPEN + b, 2), "transition_in": "dissolve", "transition_out": "dissolve", "narrative_role": "evidence", "hero_moment": i in (18, 20, 33)})
sp = {"version": "1.0", "scenes": scenes, "metadata": {"ends_with_narration": "last word at %.2f s, 2.0 s fade after" % (OPEN + 244.79 + LEAD), "total_seconds": round(OPEN + 246.8, 2)}}
validate_artifact("scene_plan", sp)
write_checkpoint(Path("projects"), PID, "scene_plan", "completed", {"scene_plan": sp}, human_approval_required=True, human_approved=True)
print("ok", len(scenes), "scenes")
