# EOD. — work-from-home call joke (YouTube Short)

A ~60-second vertical Short (plus a 16:9 version) built in OpenMontage from the shared library: the `characters/` cast
and the `sets/videocall.tsx` call screen. No AI images, no API keys: local Piper voices, locally synthesized SFX, no music.

**Story (revision 2):** the team joins the "Q4 launch sync" and says good morning; Priya welcomes the new hire Aiden and asks
for the project by EOD; Aiden happily agrees to "End of December". Everyone freezes, Dev and Theo react, Veronica laughs on
mute, Priya spells out "End Of DAY", then "5 PM TODAY". Dev roasts Aiden to camera, Theo laughs, Veronica prefers Aiden's
version. Button: "Just confirming… which EOD?" — everyone stares into the lens, freeze frame, hard cut.

Cast / voices (Piper): Priya lessac-medium, Aiden ryan-high, Dev bryce-medium, Theo joe-medium, Veronica amy-medium.

## Files

- `scene.tsx`: the whole timeline as a pure function of the frame. Every beat (expressions, gestures, mute states, layout,
  captions, lip-sync) is anchored to the voice clips in `vo_clips.json`, so re-recording a line re-times everything.
- `vo_clips.json`, `mouth_env.json`: written by `build_track.py` (clip start/end, word times, per-frame mouth envelope at 30 fps).
- `cues/film.json`: clip placement + SFX, written by `layout.py`.
- `Root.tsx` / `index.tsx`: compositions `EodCall-Short` (1080x1920) and `EodCall-Wide` (1920x1080), both with `film_mix.wav`.
- Audio pipeline (in `projects/eod-call/assets/audio/`, gitignored media):
  `make_vo.py` (Piper lines) → `words.py` (faster-whisper check + word times) → `sfx/synth_sfx.py` →
  `layout.py` (timeline, speech at 1.06x to land under 60 s) → `build_track.py film` (mix + envelopes) → `remux_audio.sh`.
  `try_vo.py` retries spellings/takes until Whisper hears the line.

## Rebuild and render

From `OpenMontage` (Piper needs `PATH=.venv/bin:$PATH`):

```bash
export PATH=.venv/bin:$PATH
python projects/eod-call/assets/audio/make_vo.py        # Piper is stochastic: re-check with words.py / try_vo.py
python projects/eod-call/assets/audio/words.py
python projects/eod-call/assets/audio/sfx/synth_sfx.py
python projects/eod-call/assets/audio/layout.py
python projects/eod-call/assets/audio/build_track.py film
```

From `OpenMontage/remotion-composer`:

```bash
npx remotion render projects/eod-call/index.tsx EodCall-Short out/eod_call_short_remotion.mp4 --public-dir=projects/eod-call/public --crf=18
../projects/eod-call/assets/audio/remux_audio.sh out/eod_call_short_remotion.mp4 projects/eod-call/public/film_mix.wav out/eod_call_short.mp4
# same for EodCall-Wide -> out/eod_call_wide.mp4
```

The remux step replaces Remotion's AAC track (which carried ~42 ms of untrimmed encoder delay) with an ffmpeg AAC track
that starts exactly at frame 0; the video stream is copied unchanged.
