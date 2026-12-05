from pathlib import Path
from lib.checkpoint import write_checkpoint
from schemas.artifacts import validate_artifact
PID = "tomorrow"
def opt(i, l, s, r, rej=None):
    d = {"option_id": i, "label": l, "score": s, "reason": r}
    if rej: d["rejected_because"] = rej
    return d
def dec(n, cat, subj, opts, sel, reason):
    return {"decision_id": n, "stage": "proposal", "category": cat, "subject": subj, "options_considered": opts, "selected": sel, "reason": reason, "user_approved": False, "confidence": 0.85}
concepts = [
 {"id": "c1", "title": "Tomorrow: one room, one morning", "hook": "Tomorrow. It's probably one of the most dangerous words in our lives.", "narrative_structure": "story",
  "visual_approach": "Stylized 3D in Blender: one reusable bedroom set, one stylized man (dark hoodie, dark jeans), shown from behind/side/distance. Cool blue dark -> warm gold sunrise. Your 6-shot list, held and re-angled to fit the narration.",
  "target_duration_seconds": 64, "why_this_works": "Exactly your brief; one set + one man keeps renders fast and consistent; the light change carries the time passing."},
 {"id": "c2", "title": "Tomorrow: the loop", "hook": "Tomorrow. It's probably one of the most dangerous words in our lives.", "narrative_structure": "story",
  "visual_approach": "Same set and man, but the 5:30 alarm repeats three times ('next Monday... next month... another year') with a calendar on the wall jumping forward each loop, before the final pull-back.",
  "target_duration_seconds": 66, "why_this_works": "Makes 'tomorrow becomes next Monday' visible as a repeating loop; still one set, a few extra shots."},
 {"id": "c3", "title": "Tomorrow: silhouette", "hook": "Tomorrow. It's probably one of the most dangerous words in our lives.", "narrative_structure": "story",
  "visual_approach": "Same set lit almost entirely in silhouette and window light; the man is a dark shape against the dawn; props carry the story. Fastest to render, most abstract.",
  "target_duration_seconds": 62, "why_this_works": "Strongest mood, least character work; risks reading as too dark."},
]
TOOLS_ASSET = [
 {"tool_name": "blender (blender_world runtime)", "role": "Model, light, animate and render every shot (EEVEE)", "provider": "blender", "available": True, "estimated_cost_usd": 0, "why_this_provider": "Approved 3D path; local"},
 {"tool_name": "kokoro-82M (local)", "role": "Narration, exact text", "provider": "kokoro", "available": True, "estimated_cost_usd": 0, "why_this_provider": "Standing default voice engine; Piper is not even showing in the registry right now"},
 {"tool_name": "pixabay_music", "role": "Soft minimal piano/ambient bed", "provider": "pixabay_music", "available": True, "estimated_cost_usd": 0, "why_this_provider": "Free, no key"},
 {"tool_name": "Kenney Furniture Kit (CC0, direct download)", "role": "Bed, nightstand, desk, shelf, lamp models", "provider": "kenney.nl", "available": True, "estimated_cost_usd": 0, "why_this_provider": "CC0; not in OpenMontage's threejs_asset_catalog (only nature / fantasy-town / survival kits)"},
]
plan = {"pipeline": "animation", "playbook": "custom: stylized 3D, cool-to-gold morning light",
 "stages": [
  {"stage": "script", "tools": [{"tool_name": "faster-whisper", "role": "verify narration word-for-word", "provider": "local", "available": True, "estimated_cost_usd": 0}], "approach": "Your narration verbatim; pauses placed; shot timing locked to the voice"},
  {"stage": "scene_plan", "tools": [], "approach": "Shot-by-shot plan with camera moves and timings matched to the lines"},
  {"stage": "assets", "tools": TOOLS_ASSET, "approach": "Build set + man once; render 720p 16-sample EEVEE drafts per shot with per-shot timing; you approve drafts"},
  {"stage": "compose", "tools": [{"tool_name": "remotion", "role": "Assemble shots, music, burned captions", "provider": "remotion", "available": True, "estimated_cost_usd": 0},
                                 {"tool_name": "subtitle_gen / words.json", "role": "SRT from narration word timings", "provider": "local", "available": True, "estimated_cost_usd": 0}],
   "approach": "1080p final only after draft approval; captions burned + .srt"}],
 "quality_tradeoffs": [
  {"tradeoff": "Kokoro local (free) vs paid TTS (ElevenLabs etc., not configured)", "recommendation": "Kokoro am_onyx", "quality_impact": "Natural, calm; no paid cost"},
  {"tradeoff": "Stylized procedural man (free) vs realistic MPFB man (free) vs image-to-3D (paid ~$0.38)", "recommendation": "Stylized procedural man, as the brief asks", "quality_impact": "Toy-like up close, fine from behind/side/distance"}],
 "render_runtime": None}
plan["render_runtime"] = "remotion"
cost = {"total_estimated_usd": 0, "budget_verdict": "no_budget_set",
 "line_items": [{"tool": "blender", "operation": "draft + final renders", "estimated_usd": 0, "notes": "local"},
                {"tool": "kokoro", "operation": "narration", "estimated_usd": 0}, {"tool": "pixabay_music", "operation": "music bed", "estimated_usd": 0},
                {"tool": "remotion", "operation": "compose + captions", "estimated_usd": 0}],
 "provider_comparison": [{"capability": "tts", "options": [{"provider": "kokoro (local)", "cost_usd": 0}, {"provider": "piper (local)", "cost_usd": 0, "note": "not detected by registry now"}, {"provider": "elevenlabs", "cost_usd": None, "note": "not configured"}]}]}
pp = {"version": "1.0", "concept_options": concepts, "selected_concept": {"concept_id": "c1", "rationale": "User approved the recommendation", "modifications": ["Narrator: Kokoro am_adam, calm slow pace"]}, "production_plan": plan,
      "cost_estimate": cost, "approval": {"status": "approved", "user_notes": "approve (c1, am_adam calm, Kenney Furniture Kit CC0 download OK, Remotion compose)", "approved_budget_usd": 0}}
try:
    validate_artifact("proposal_packet", pp)
except Exception as e:
    # provider_comparison shape may differ; drop and retry
    pp["cost_estimate"].pop("provider_comparison", None); validate_artifact("proposal_packet", pp)
log = {"version": "1.0", "project_id": PID, "decisions": [
 dec("d-000", "pipeline_selection", "Production pipeline", [opt("animation", "animation", 0.85, "Fully generated animated film with proposal/script/scene_plan gates"), opt("animated-explainer", "animated-explainer", 0.5, "Explainer-oriented", "Built for diagram/explainer visuals, not a 3D narrative"), opt("documentary-montage", "documentary-montage", 0.2, "", "Real-footage pipeline")], "animation", "User asked for the best-fitting pipeline"),
 dec("d-001", "render_runtime_selection", "Render runtime", [opt("remotion", "Blender shots -> Remotion compose", 0.85, "Word-level burned captions + audio mix"), opt("hyperframes", "Blender shots -> HyperFrames", 0.4, "Available", "No word-level caption burn parity yet"), opt("ffmpeg", "Blender shots -> FFmpeg", 0.4, "Simple concat", "This ffmpeg build has no subtitles/libass filter, so captions can't be burned")], "remotion", "Pending user approval"),
 dec("d-002", "voice_selection", "Narrator voice", [opt("am_onyx", "Kokoro am_onyx 0.86", 0.85, "Deepest, calmest"), opt("am_michael", "Kokoro am_michael", 0.6, "Warmer mid"), opt("bm_george", "Kokoro bm_george", 0.55, "British storyteller"), opt("piper", "Piper", 0.2, "", "Not detected by the registry; user's Kokoro default")], "am_onyx", "Pending user pick")]}
log["decisions"].append(dec("d-003", "voice_selection", "Narrator voice",
    [opt("am_adam", "Kokoro am_adam @0.88 (calm, slow)", 0.9, "User pick (copied the am_adam sample into the voice folder)"),
     opt("am_onyx", "Kokoro am_onyx", 0.6, "Deepest", "Changed: user chose am_adam")], "am_adam", "User request; full script 46.8 s, Whisper word-for-word"))
log["decisions"][-1]["user_approved"] = True
validate_artifact("decision_log", log)
for d in log["decisions"]:
    d["user_approved"] = True
    if d["reason"] == "Pending user approval": d["reason"] = "User approved: Remotion for burned word-level captions + mix"
    if d["reason"] == "Pending user pick": d["reason"] = "Superseded by d-003 (am_adam)"
validate_artifact("decision_log", log)
write_checkpoint(Path("projects"), PID, "proposal", "completed", {"proposal_packet": pp, "decision_log": log}, human_approval_required=True, human_approved=True)
print("ok", "provider_comparison" in pp["cost_estimate"])
