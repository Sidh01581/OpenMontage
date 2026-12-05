# New Video Checklist (stylized 3D room)

Follow AGENT_GUIDE.md and stop at every approval gate. Use free/local tools only, and ask before any paid API.

## 1. Storyboard first
- [ ] Get the narration text approved, then generate it with Kokoro and verify it with Whisper. Lock the line timings before planning shots.
- [ ] Write a shot table with one row per narration line: line → **object** → camera move → length (3–5 s) → lighting preset.
- [ ] **Prefer objects over people.** Each line gets its own object that shows the idea, with no repeated shots and a different angle for every shot.
- [ ] **People = hands only, and simple:** the kit hand plus bare forearm, elbow out of frame. If the shot works without a hand, drop the hand.
- [ ] Plan the color arc from `cool_dawn` to `warm_morning`, and the ending as a bright, warm hero shot.
- [ ] Mark where captions go and keep key objects in the upper two-thirds of the frame.
- [ ] Get the storyboard approved before building anything.

## 2. Approve stills
- [ ] Build the scene from `kits/stylized3d_room/blender/example_scene.py` plus `kit.py`. Add new props to the kit, not to a one-off script.
- [ ] Render **one still per shot** (`--stills`, 720p, 96 samples) at the key moment of each shot, then a contact sheet.
- [ ] Self-check every still before sending:
  - text is readable,
  - nothing floats or intersects,
  - no blur on the subject,
  - no blown-out screen or glow spot,
  - no murky frames,
  - a caption would not cover the subject.
- [ ] Get the stills approved, then fix and re-render only the shots that need it.

## 3. Drafts
- [ ] Run the 720p, 24-sample draft with `caffeinate -i -s`. Report the time per shot and the total.
- [ ] Build the mix, captions and SRT with `audio/compose.py`, then composite with `<KitFilm/>` / `<KitCaptions/>`.
- [ ] Spot-check frames from the assembled draft: transitions, the first and last frame of each shot, and caption overlap.
- [ ] Get the draft approved. Don't change narration timing or voice/music once approved unless asked.

## 4. Final
- [ ] Measure 1080p seconds per frame on 2–3 shots, then **tell the user the estimate before starting**.
- [ ] If it's over 2 hours, render in batches and report when each finishes.
- [ ] Run the 1080p, 64-sample final with the denoiser on, then assemble and remux the audio.
- [ ] Check loudness: about −16 LUFS, peak ≤ −1.5 dBTP.
- [ ] Deliver the final MP4 and SRT paths and the total render time.
- [ ] Commit or push only when the user says yes: sources only, never renders.
