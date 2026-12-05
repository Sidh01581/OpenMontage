# Stylized 3D Room — Style Guide

This is the house look established by **TOMORROW** (approved final: `projects/tomorrow/renders/tomorrow_final_1080p.mp4`).
Every rule here was either approved by the user or fixed after review feedback, so follow it by default and only change it on purpose.

---

## 1. Look

- **Stylized, soft 3D.** Low-poly Kenney furniture (CC0), simple procedural props, rounded bevels, subdivision on organic shapes. No photoreal textures, no realistic humans.
- **One room, many angles.** One bedroom (bed, nightstand, desk, bookcase, window on the left wall). Find variety in camera angles and objects, not new locations.
- **Objects tell the story.** Each narration line gets **its own object** that shows the idea, for example: alarm clock = waking up, dusty sneakers = workout, closed book = skill, blank document = the dream, flipping calendar = time passing, half-ticked plan = knowing vs doing.
- **People: hands only, and simple.** When a person is needed, show a **simple stylized hand plus bare forearm** in one dark-brown skin tone. No faces or full bodies in close-ups. Hands never touch a face, and heads are never tilted. Keep the elbow out of frame because the joint seam shows up close.
- **Clean images.** Screens are dim and soft, never blown out. No grain: the denoiser is always on. No glow spots on fabric. No murky endings.
- **Text in the world is readable.** Calendar months, day numbers, the plan list and the clock digits must all be legible at 720p.

## 2. Color palette

Linear Blender base colors (`kit.py: PALETTE`). The sRGB hex values are a guide only, because lighting and AgX shift what ends up on screen.

| Role | Linear RGB | ≈ Hex |
|---|---|---|
| Walls | 0.36, 0.36, 0.40 | `#A2A2AA` |
| Floor (wood) | 0.20, 0.13, 0.08 | `#7C6550` |
| Trim / window frame | 0.25, 0.17, 0.11 | `#89735D` |
| Blanket (navy) | 0.16, 0.20, 0.32 | `#6F7C99` |
| Skin (only tone) | 0.36, 0.19, 0.11 | `#A2795D` |
| Paper | 0.85, 0.83, 0.78 | `#EDEBE5` |
| Ink | 0.05, 0.05, 0.07 | `#3F3F4B` |
| Accent red (ticks, bookmark, calendar header, OFF) | 0.60, 0.08, 0.06 | `#CB5045` |
| Clock digits (emissive) | 1.0, 0.33, 0.10 | `#FF9B59` |
| Book cover blue | 0.08, 0.14, 0.30 | `#506995` |
| Sneakers / accent stripe | 0.80, 0.79, 0.75 / 0.85, 0.32, 0.08 | `#E7E6E1` / `#ED9950` |

**Color story:** go from **cool blue dawn** (procrastination, darkness) to **warm gold morning** (discipline, action).
- Warm orange appears only as small accents (the clock digits) until the turn.
- Keep saturation low and avoid pure white and pure black.

**Color management:** AgX view transform, look "AgX - Medium High Contrast".

## 3. Lighting presets

There is one rig: sun through the window, a window-fill area light, a room fill, and a clock-glow point light. Choose a preset with `apply_preset(rig, name)`. Blend presets over time with `animate_presets(rig, [(t, name), ...])`. The values are in `assets/lighting_presets.json`.

| Preset | Use | Feel |
|---|---|---|
| `cool_dawn` | Opening, the "excuses" lines, the alarm | Deep blue room, sun off, the clock glows orange |
| `first_light` | Transition (≈ 9–14 s in TOMORROW) | Lilac sky, the first weak warm sun |
| `warm_morning` | Turn and ending | Gold sun at a lower angle sweeps the room, warm fill |

- To show time passing, animate the sun rotation between presets. `warm_morning` already rotates it.
- For a hero close-up ending, add `add_sun_spot(target)`, a warm spot plus bounce. This fixes "murky" endings.
- Light a dark corner with a small warm area light keyed only for that shot. Don't raise the whole room.

## 4. Camera

- **Every shot gets one slow move.** Use two keys 3–5 s apart, with one of these moves:
  - push-in of 5–15 cm,
  - lateral drift of 5–10 cm,
  - slow tilt-up (floor → wall),
  - pull-back (endings only).
- No handheld shake, no whip pans and no cuts inside a shot.
- Lenses:
  - 22–28 mm for wides or overhead,
  - 35–40 mm for mediums or reveals,
  - 45–55 mm for object close-ups.
- Depth of field:
  - f/2.0–2.8 for close-ups,
  - f/3.5–5.6 for wides.
- Always use a **focus empty** on the subject. Key the focus when the subject changes (for example, a closed lid that then opens to a screen). Otherwise the first frame is blurry.
- **Compose for captions.** Keep important objects in the **upper two-thirds** of the frame, because captions sit at the bottom ~20%. Raise the subject or tilt down rather than moving the caption.
- Every shot needs a different angle. Never reuse the same framing twice in one film.
- Proven framings are in `build_library.py → CAMS`.

## 5. Shot lengths (24 fps)

| Shot type | Length |
|---|---|
| Object shot (one narration line) | **3–5 s** |
| Establishing / room wide | 4–5 s |
| Hand action (press, open) | 3–4.5 s; the action lands on the key word |
| Time-passing sequence (calendar flips) | 5–6 s, about 1 flip per 1–1.5 s, each flip 0.75 s |
| Split / comparison | 6 s, with a slow 2 s dissolve into the split |
| Ending hero shot | 6–7 s, slow pull-back, then a 1.5 s fade to black |
| Never | under 2 s, or the same shot repeated |

- Start the film about 6 s before the first narration line (a cold open with sound).
- End about 7 s after the last line.

## 6. Captions

The component is `remotion-composer/src/kits/stylized3d/KitCaptions.tsx` (`<KitCaptions cues/>` or the full `<KitFilm/>`).

- **Font:** Space Grotesk 500, color `#F4EFE6`.
- **Size:** 46 px at 720p, 69 px at 1080p (6.4% of frame height).
- **Box:** `rgba(0,0,0,0.78)`, 1 px border `rgba(255,255,255,0.16)`, radius 12, padding 8/22/10, light text shadow and stroke.
- Use **the same box on every line**, including one-word lines.
- **Position:** lower third, 7% from the bottom, max width 80%.
- **Cue length:** at most 7 words per cue. Use `compose.py --smart-split`, which breaks at sentence ends first, then at commas or ellipses, and only then at the midpoint.
- **Timing:** word-timed from Whisper. Each cue appears 0.05 s before its first word and holds 0.35 s after its last word.
- **Opacity:** a cue reaches full opacity within 2 frames and **never fades out**. Back-to-back cues switch instantly. A half-faded box at a cut reads as broken, so `KitCaptions` does this for you.
- **Burn in with Remotion.** The local ffmpeg has no libass. Always ship an `.srt` with the same cues alongside the video.

## 7. Audio

- **Voice:** Kokoro, local. `am_adam` at speed 0.88 for reflective narration. Text exact, verified by Whisper.
- **Music:** soft solo piano (Pixabay, free). It enters about 0.3 s after the first line, sits at 0.5× and ducks a further 35% under speech, with a 5 s fade out.
- **Sound effects:** sparse and literal (alarm beeps that stop on the press, a button click).
- **Loudness target:** **−16 LUFS integrated** by default, or **−14 LUFS** when the user asks (Discipline Beats Motivation). Peaks at or below **−1.5 dBTP**, LRA 11. Accept anything within ±1 LU (TOMORROW measured −17, DBM v2 −14.3).
- **Normalize once, linearly, on the finished film.** Build the mix with `compose.py --no-loudnorm`, then run a two-pass `loudnorm … linear=true` followed by `alimiter=limit=0.79`. Single-pass (dynamic) loudnorm lifts quiet passages: in DBM v2 it pushed the cold-open alarm and whisper up to narration level.
- **Effect levels under the voice:** effects at a gain of 0.06–0.10 (−20 to −24 dB), the alarm at 0.03, and a character whisper at about 0.22–0.26. Each should land 6–10 dB under the narration, measured on the final file with `volumedetect` over each window. Check that a whispered line is still intelligible with Whisper.
- Mix at 48 kHz stereo. Mux the final file as AAC 192 kb/s.
- Build it with `kits/stylized3d_room/audio/compose.py`.

## 8. Render settings

| | Stills (approval) | Draft | Final |
|---|---|---|---|
| Engine | EEVEE | EEVEE | EEVEE |
| Resolution | 1280×720 | 1280×720 | 1920×1080 |
| Samples | 96 | 24 | 64 |
| Denoiser | on (compositor) | on | on |
| Speed (M-series Mac) | about 3 s / still | about 0.75–1.0 s / frame | about 2.8–4.7 s / frame |
| Time for 60 s of film | – | about 24 min | about 1 h 40 min |

- Wrap long renders in `caffeinate -i -s`. Without it, macOS sleep made one TOMORROW draft take 7 h instead of 22 min.
- Any render over 2 h goes in **batches** (`--shots a,b,c`), with a report after each batch.
- Encode frames with `ffmpeg -framerate 24 -i f_%04d.png -c:v libx264 -crf 16 (draft) / 14 (final) -pix_fmt yuv420p`.
- Then render in Remotion (`--crf 20` draft / `16` final) and remux the audio with `-c:v copy -c:a aac -b:a 192k -movflags +faststart`.
- For split screens or a second variant of a shot, render it at an **offset time range** (for example t+100 s) in the same Blender file, then composite it in Remotion.

---

## 9. Lessons from Discipline Beats Motivation v2 (cartoon, Dec 2026)

These came from seven rounds of user review on the LATER.-style cartoon (`remotion-composer/projects/discipline-cartoon/`, `projects/discipline-beats-motivation-cartoon/`). They apply to any character video, 2D or 3D.

### Characters: always visible, always moving
- **No hand-only shots.** A floating hand doing an action (pressing the alarm, grabbing a snack, ticking a box, holding a mug) was rejected every time. Show a **medium shot with the character's face, torso and arm** doing the action. A close-up of the hand of about 1 s is fine *after* the medium shot, never on its own.
- **Use IK to make contact.** Place the hand on the target with a two-joint arm solver (`armIK` in `actions.tsx`), rather than guessing joint angles. If the body can't reach the target, move the body or the prop: for example, Theo sits on the bed edge next to the nightstand.
- **Constant small movement in every shot:** breathing bob, blinks, slow head sway and slight arm drift, built into the rig so every shot gets it for free. Add **gestures on key words**: point at the clock on "what time is it?", raise a hand on "four steps", shrug, nod, count. A character standing still while the narrator talks reads as "just listening".
- **Show real action, not symbols.** When the script says push-up, run or train, show a full-body side view of it. `actions.tsx` has reusable loops: `pushUp` (toes pinned, hands planted under the shoulders), `runPose` (cartoon run), and `boxPose` (jab and cross with the guard low). Render a 5 s test clip of a new loop before using it.
- **Make effort legible.** A push-up on a "low day" looked like a collapse until it got a rep counter ("1 · tiny still counts").
- **Fallback rule:** if a new full-body pose looks off in the draft, switch to a simple close-up (hands on the rug, shoes being lifted) and tell the user which shot and why. Don't keep reworking it.

### Anatomy rules (in addition to `character-pose-feedback`)
- **Hands never touch the face.** Check gestures, boxing guards (keep fists at chest height), raised arms and phone holds in a close-up crop. Draw the arm in front of the body, angled forward rather than straight up.
- **Drinks stay below the chin.** A sip is shown as lifting the mug to just under the chin, and the user confirmed this. Phones are held out or off-frame, with only their glow on the face.
- **Keep the approved character design** (Theo's reference-sheet hair, no top spike) in every shot, including copied older rigs. Swap the hair in the copy, never in the source project.

### Sets and props
- **Proportion the set to the big-headed character.** The original bed read as toy-sized. Make furniture about 1.5× and give the bed a headboard, mattress, pillow and blanket. Rest the head on the pillow using one shared lying placement (`LIE_AT`), so every bed shot matches.
- **A change to a shared set element** (bed, room, nightstand) touches most shots. In Remotion, render the whole film again: about 4 min at 1080p for 4:42. It's cheaper and cleaner than stitching old and new renders, which also caused a timebase mismatch once.

### The antagonist (Later the blob)
- **Use the antagonist through the middle,** not only at the start and end. Small, funny reaction gags work: peeking from behind a poster, a sweat drop, a confused or worried face, shrinking a little with each step the hero completes. Keep it small and cute, not scary.

### Openings and pacing
- **A text-only hook was replaced** by a story cold open: alarm, snooze, a whispered "tomorrow…", a quick list of postponed goals, one emotional close-up, then the antagonist's grin. End the opening with a short silent beat before the main narration.
- **Don't repeat a shot.** If a later line would reuse an opening shot, use a different angle or pose (the beanbag close-up became a wide shot).
- **Keep a static info graphic short,** for example the 66-day grid. Cut to the character reacting to it: looking up and counting.
- **Shot length:** no shot over 5 s. Montages of 0.8–1 s cuts (calendar day → action → calendar day → stronger action) carry "doing it again and again".

### Text on screen
- **Credits must be readable on a phone:** about 72 px at 1080p, white on a dark box. If a full credit wraps and covers the subject, shorten it on screen and keep the full form in `description.txt`, for example "Lally et al. (2010), UCL".
- **Keep the subject clear of captions and credits.** Credits take the top ~130 px and captions the bottom ~20%. Reframe posters, boards and lists so nothing important sits under either. Every label must sit fully inside its card, without clipping.
- **Animated reveals finish while the line is on screen.** For example, all four "tomorrow"s are written before the "gets pushed to tomorrow" caption ends.

### Process that saved iterations
- **Check frames yourself before showing the user.** After every draft, pull one still per shot (contact sheets of 30) and check them for hands on faces, captions covering subjects, clipped labels, dark or empty frames, and props in the wrong place.
- **Type-checking isn't enough.** `tsc` didn't catch a missing import in a copied file, and the 1080p render failed on it. Render a still of every changed shot before the full render.
- **Never edit the source project.** Copy the rig, sets and shots into the new project folder, and note in the description which original project they came from.
