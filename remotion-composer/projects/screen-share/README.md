# SCREEN SHARE. — screen sharing gone wrong (YouTube Short)

A 51-second vertical Short (plus 16:9), built from the shared `characters/` cast and `sets/videocall.tsx`, which gains an
opt-in `share` layout for this film. Aiden shares his screen and the team sees a driving game. He can't close it, the game
freezes, Priya busts him, Dev and Theo laugh on mute, and Aiden blames Veronica, whose internet conveniently dies. Then
"…Dev?" "Theo?" and both cameras go off while the game unfreezes and the car speeds away.

- The game "NITRO BLVD" (`game.tsx`) is an original, fictional arcade driver drawn in SVG. It is not modelled on any real game.
- Voices: **Kokoro-82M** (local, Apache-2.0): Priya af_heart, Aiden am_puck, Dev am_michael, Theo am_fenrir, Veronica af_bella.
- No music score: diegetic game audio + UI/SFX, synthesized locally.

## Files

- `scene.tsx`: timeline as a pure function of the frame, anchored to `vo_clips_<cue>.json` and the cue's `beats`.
- `game.tsx`: the shared-screen game window (`GW` = 1200 for the 4:3 vertical share, 1600 for 16:9).
- `designsheet.tsx`: `Share-Design`, the character_design states sheet.
- `Root.tsx`: `Share-Short`, `Share-Wide`, `Share-Sample`, `Share-Design`.
- Audio pipeline (`projects/screen-share/assets/audio/`, media gitignored):
  - `make_vo.py`: Kokoro, via `kokoro_wav()`.
  - `words.py`, `try_vo.py`: Whisper check and spelling retries.
  - `prosody.py`: pitch and range check.
  - `cut_v2b.py`: Veronica's cut-off line.
  - `sfx/synth_sfx.py`, then `layout.py sample|film`, then `build_track.py <cue>`.
  - `remux_audio.sh`: replaces Remotion's AAC with ffmpeg AAC so the audio starts at frame 0.

## Rebuild and render

```bash
# from OpenMontage (Kokoro model files in ~/.kokoro; pip install kokoro-onnx)
export PATH=.venv/bin:$PATH
python projects/screen-share/assets/audio/make_vo.py && python projects/screen-share/assets/audio/words.py
python projects/screen-share/assets/audio/cut_v2b.py
python projects/screen-share/assets/audio/sfx/synth_sfx.py
python projects/screen-share/assets/audio/layout.py film && python projects/screen-share/assets/audio/build_track.py film
# from OpenMontage/remotion-composer
npx remotion render projects/screen-share/index.tsx Share-Short out/_ss.mp4 --public-dir=projects/screen-share/public --crf=18
../projects/screen-share/assets/audio/remux_audio.sh out/_ss.mp4 projects/screen-share/public/film_mix.wav out/screen_share_short.mp4
```
