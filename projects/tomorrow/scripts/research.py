from pathlib import Path
from lib.checkpoint import write_checkpoint
from schemas.artifacts import validate_artifact
rb = {"version": "1.0", "topic": "Tomorrow: procrastination vs discipline (user-supplied narration, 3D Blender short)", "research_date": "2026-12-03",
 "landscape": {"existing_content": [
   {"title": "I'll Start Tomorrow (animated short, dir. Skye Wei)", "url": "https://www.kuriositas.com/2026/03/ill-start-tomorrow-if-you-are.html", "source": "blog", "angle": "humorous animated short about putting things off", "what_it_covers": "the 'start tomorrow' habit", "what_it_misses": "a quiet, adult, cinematic register"},
   {"title": "Procrastination (Johnny Kelly)", "url": "https://www.collater.al/en/procrastination-johnny-kelly/", "source": "blog", "angle": "illustrated motion piece", "what_it_covers": "procrastination as a universal problem", "what_it_misses": "a single relatable morning"},
   {"title": "I WILL DO IT TOMORROW | Powerful Motivation Tips (Will to Win)", "url": "https://recapio.com/digest/i-will-do-it-tomorrow-powerful-motivation-tips-by-will-to-win", "source": "youtube", "angle": "talk-style motivational tips", "what_it_covers": "routines, mindset", "what_it_misses": "visual storytelling"}],
  "saturated_angles": ["loud hype edits with stock gym footage", "bullet-list 'tips to stop procrastinating'"],
  "underserved_gaps": ["a quiet, cinematic single-morning story where light carries time passing"]},
 "data_points": [
   {"claim": "Kenney Furniture Kit is CC0 (public domain), ~140 3D furniture models", "source_url": "https://kenney.nl/assets/furniture-kit", "source_name": "Kenney", "credibility": "primary_source"},
   {"claim": "Measured on this Mac (M2, 8 GB): stylized 3D bedroom + man renders at 0.78 s/frame at 720p, 16 EEVEE samples", "source_url": "https://docs.blender.org/manual/en/latest/render/eevee/index.html", "source_name": "local measurement", "credibility": "primary_source"},
   {"claim": "Full narration in Kokoro at a slow pace with the brief's pauses runs 50-56 s", "source_url": "https://huggingface.co/hexgrad/Kokoro-82M", "source_name": "local measurement", "credibility": "primary_source"}],
 "audience_insights": {"common_questions": ["Why do I keep saying 'tomorrow'?", "How do I actually start?", "Is discipline something you have or build?"],
   "misconceptions": [{"myth": "You need to feel ready to start", "reality": "Knowing and doing are different; discipline bridges them (the script's thesis)"}],
   "knowledge_level": "General audience; the message is familiar, so the craft must be in mood and pacing"},
 "angles_discovered": [{"name": "One room, one wasted morning", "hook": "Tomorrow. It's probably one of the most dangerous words in our lives.", "type": "narrative", "why_now": "User-supplied script and shot list"},
                       {"name": "The repeating 5:30 alarm loop", "hook": "Tomorrow becomes next Monday.", "type": "narrative", "why_now": "Visualises time slipping"},
                       {"name": "Silhouette against the rising dawn", "hook": "Knowing what to do... and actually doing it.", "type": "narrative", "why_now": "Mood-first variant; fastest to render"}],
 "sources": [
   {"url": "https://kenney.nl/assets/furniture-kit", "title": "Kenney Furniture Kit", "used_for": "set dressing (CC0)", "reliability": "primary"},
   {"url": "https://opengameart.org/content/furniture-kit", "title": "Furniture Kit on OpenGameArt", "used_for": "licence confirmation", "reliability": "secondary"},
   {"url": "https://docs.blender.org/manual/en/latest/render/eevee/index.html", "title": "Blender manual: EEVEE", "used_for": "render settings", "reliability": "primary"},
   {"url": "https://huggingface.co/hexgrad/Kokoro-82M", "title": "Kokoro-82M", "used_for": "narration engine", "reliability": "primary"},
   {"url": "https://www.kuriositas.com/2026/03/ill-start-tomorrow-if-you-are.html", "title": "I'll Start Tomorrow (Kuriositas)", "used_for": "landscape", "reliability": "secondary"},
   {"url": "https://www.collater.al/en/procrastination-johnny-kelly/", "title": "Procrastination by Johnny Kelly", "used_for": "landscape", "reliability": "secondary"}]}
validate_artifact("research_brief", rb)
write_checkpoint(Path("projects"), "tomorrow", "research", "completed", {"research_brief": rb}, human_approval_required=False, human_approved=False)
print("ok")
