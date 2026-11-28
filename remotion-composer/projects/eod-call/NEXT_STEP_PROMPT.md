Paste this into Claude Code from the OpenMontage folder:

---

Finish the YouTube Short in `remotion-composer/projects/eod-call/`. Read AGENT_GUIDE.md first and follow its pipeline rules (character-animation pipeline, approval gates, preflight).

The animation, timing and captions are done in `scene.tsx`. Keep the look exactly as it is: use the shared `characters/` and `sets/videocall.tsx` and don't redraw anyone. Aiden's v2 design is locked (see characters/README.md). Add:

1. **Voices**, using the TTS provider that preflight finds (as in projects/we-need-to-talk):
   - Priya: calm, professional, slightly impatient woman. Line 1: "Aiden, we should finish this by EOD." Line 3: "EOD means… END. OF. THE. DAY.", flat and annoyed, one word at a time with pauses.
   - Aiden: upbeat, overconfident young guy. "Sure! We have a lot of time. We'll definitely get it done by… end of December."
   - Re-time the word timestamps in `LINES` (scene.tsx) to the real audio, and drive `talk` from the audio's mouth envelope, as in projects/we-need-to-talk (mouth_env.json).
2. **Sound effects:** a join chime on each "joined" toast, a soft pop on each emoji reaction, a muffled giggle only when Dev and Theo's mics go red, and a record-scratch or "bonk" on "END. OF. THE. DAY." No music.
3. Render `EodCall-Short` to `out/eod_call_short.mp4`, check it plays with audio in sync, then render `EodCall-Wide` too.
