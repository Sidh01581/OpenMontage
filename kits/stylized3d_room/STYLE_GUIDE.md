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
- **Cue length:** at most 7 words per cue. Longer lines split at the midpoint.
- **Timing:** word-timed from Whisper. Each cue appears 0.05 s before its first word and holds 0.35 s after its last word, with 0.15 s fades.
- **Burn in with Remotion.** The local ffmpeg has no libass. Always ship an `.srt` with the same cues alongside the video.

## 7. Audio

- **Voice:** Kokoro, local. `am_adam` at speed 0.88 for reflective narration. Text exact, verified by Whisper.
- **Music:** soft solo piano (Pixabay, free). It enters about 0.3 s after the first line, sits at 0.5× and ducks a further 35% under speech, with a 5 s fade out.
- **Sound effects:** sparse and literal (alarm beeps that stop on the press, a button click).
- **Loudness target:** **−16 LUFS integrated, −1.5 dBTP true peak, LRA 11**, set with ffmpeg `loudnorm`. Accept anything within ±1 LU (TOMORROW measured −17).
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
