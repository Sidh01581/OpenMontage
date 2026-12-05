# Stylized 3D Room Kit

Reusable assets and code from the approved **TOMORROW** film, so the next stylized-3D video starts from approved parts instead of starting from scratch.
All of it is free and local: Blender 5.x, EEVEE, Kenney Furniture Kit (CC0), Kokoro, and Remotion.

| File | What it is |
|---|---|
| `STYLE_GUIDE.md` | Look, palette, lighting, camera moves, shot lengths, captions, loudness, render settings |
| `NEW_VIDEO_CHECKLIST.md` | The step-by-step process (storyboard → stills → drafts → final) |
| `blender/kit.py` | **The library.** Room, props, hand, lights, cameras and render helpers |
| `blender/example_scene.py` | Starter scene: 3 shots, dawn → morning; copy it for a new project |
| `blender/build_library.py` | Rebuilds the `.blend` library and the preview stills from `kit.py` |
| `assets/stylized3d_room.blend` | Blender library: one collection per asset, marked as assets (Append/Link or Asset Browser) |
| `assets/lighting_presets.json` | `cool_dawn`, `first_light`, `warm_morning` values |
| `assets/kenney_furniture/` | Kenney Furniture Kit OBJ/MTL models + license (CC0) |
| `audio/compose.py` | Narration + music ducking + loudnorm −16 LUFS → mix.wav, captions.json, .srt |
| `previews/` | Every asset rendered in `cool_dawn` and `warm_morning`, plus `contact_sheet.jpg` |
| `remotion-composer/src/kits/stylized3d/KitCaptions.tsx` | Caption style (`<KitCaptions/>`) and film wrapper (`<KitFilm/>`) |

## Assets in `kit.py`

| Asset | Builder | Animation helpers |
|---|---|---|
| Room (walls, window, sky card, bed, nightstand, desk, chair, bookcase, plant, lamp, rug) | `build_room()` → surfaces `MATTRESS`, `STAND_TOP`, `DESK_TOP` | `add_blanket(body=True)` for a sleeper mound |
| Alarm clock (5:30, SNOOZE bar, red OFF button) | `add_clock(room)` | `set_digits(clk, t, on)`, `press_button(btn, t)` |
| Hand + bare forearm (approved simple hand) | `make_hand()` | `press_with_index(hand, point, keys)`, `hold_phone(hand, phone)`, `stroke_thumb()`, `finger()`, `thumb()` |
| Phone (dim screen, feed cards, soft glow) | `add_phone(loc)` | `scroll_feed(phone, t0, t1)` |
| Wall calendar (8 months, day numbers) | `add_calendar()` | `flip_calendar(cal, times)` |
| Laptop (hinged lid, blank doc, cursor) | `add_laptop(room)` | `open_laptop(lt, t0, t1)`, `blink_cursor(lt, t0, t1)` |
| Book (bookmark at page 1, light dust) | `add_book(room)` | `add_motes(center, t0, t1)` for drifting sunbeam dust |
| Sneakers (pair) + dumbbell | `add_sneakers()`, `add_dumbbell()` | – |
| Checklist page (ticked/unticked rows) | `add_plan(rows=...)` | hide `plan["ticks"]` for an untouched copy |
| Lighting | `make_light_rig(room)` | `apply_preset`, `animate_presets`, `add_sun_spot` |
| Cameras / shots | `cam(name, lens, fstop, keys, focus)` | `bind_shots`, `render_shots`, `only_during`, `keyhide_tree` |

## Quick start

```bash
# stills for approval (720p, 96 samples)
caffeinate -i -s /Applications/Blender.app/Contents/MacOS/Blender -b -P kits/stylized3d_room/blender/example_scene.py -- renders/qa --stills
# draft (720p, 24 samples) / final (1080p, 64 samples)
... example_scene.py -- renders/draft
... example_scene.py -- renders/final --final --shots s01,s02
# audio + captions + srt
.venv/bin/python kits/stylized3d_room/audio/compose.py --narration projects/<pid>/assets/audio --music <piano.mp3> \
  --lead 6.0 --end <seconds> --out-public remotion-composer/projects/<pid>/public \
  --captions remotion-composer/projects/<pid>/captions.json --srt projects/<pid>/renders/<pid>.srt
```

In Remotion:

```tsx
import { KitFilm } from "../../src/kits/stylized3d/KitCaptions";
<KitFilm video="shots_draft.mp4" audio="mix.wav" cues={CAPS.cues} />
```

To reuse the `.blend` instead of the code: open `assets/stylized3d_room.blend` and use the Asset Browser, or File → Append → Collection → `AlarmClock`, `Calendar`, and so on. The code path (`kit.py`) is preferred because it keeps animation helpers and exact positions.

Rebuild the library and previews after changing `kit.py`:

```bash
/Applications/Blender.app/Contents/MacOS/Blender -b -P kits/stylized3d_room/blender/build_library.py
```
