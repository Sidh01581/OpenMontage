# Office set library (modern startup)

The single source of truth for where the cast works. **Videos use these areas; they never redraw the office.**

| Area | Component | What's there |
| --- | --- | --- |
| Open desks | `OpenOffice` | 4 personalised workstations (Theo, Dev, Veronica, Aiden), big windows, pendant lamps, plants |
| Priya's office | `PriyaOffice` | Sage accent wall, window, bookshelf, executive desk, visitor chair, glass wall + door |
| Meeting room | `MeetingRoom` | Floor-to-ceiling glass-tower windows, slate-blue wall, big wall TV (`screen="call"` with `guests={[VERONICA]}` on the video call, `"slide"` or `"off"`), floating shelf, white table, navy chairs, frosted glass edge |
| Break room | `BreakRoom` | Sage counter + coffee machine, fridge, water cooler, couch, neon squiggle |

Every area has four lighting states: `time="morning" | "afternoon" | "evening" | "night"` (lamps switch on in the evening and at night; override with `lampsOn`).

Reference sheets in `sheets/`: `<area>_1_times.png` (4 times of day), `<area>_2_cast.png` (cast placed for scale, day/night/medium), `<area>_3_vertical.png` (9:16 framing).

## Rules for every video (Claude Code: follow these)

1. `import { OpenOffice, OPEN_MARKS, OPEN_CAMS } from "../../sets/areas"` (and the same for the other areas). Do not copy or redraw office furniture inside a project folder.
2. Put characters **inside** the area as children — they are drawn after the furniture and before the lighting, so night darkens them too:
   ```tsx
   <SetFrame aspect="9:16" cam={OPEN_CAMS.theoTall}>
     <OpenOffice time="night">
       <Theo x={OPEN_MARKS.desks[0].hipX} y={seatHip(THEO)} pose={THEO_POSES.typing.pose} expr="panic" />
     </OpenOffice>
   </SetFrame>
   ```
3. Place characters with the marks and helpers, never by eye:
   - seated at a desk/chair: `y = seatHip(spec)` (chair and desk heights are built from the rigs, so typing hands land on the keyboard)
   - standing: `y = standHip(spec)` (or `standHip(spec, OPEN_MARKS.front.footY)` for the foreground)
   - behind Priya's desk or the meeting table, facing camera: `pose = tableSeatPose(spec)` — legs stay hidden behind the table panel
   - in a chair with hands on the lap: `pose = lapSeatPose`
   - on the break-room couch: `y = COUCH_HIP`
   - presenting at the meeting-room TV: `MEETING_MARKS.presenter` with `PRESENTER_POSE` (body to the screen, finger on it, face to the room)
4. Frame with the area's `CAMS` (`wide`, per-person mediums, and `…Tall` presets for 9:16). Add a new camera preset to `areas.tsx` rather than hand-tuning numbers per shot.
5. New furniture or props go into `office.tsx` and get added to an area, so every video gets them.

## Seating (continuity)

Theo — window desk on the far left · Dev — next to Theo · Veronica — third desk (newest hire) · Aiden — nearest the door.
Priya's glass office looks out over the desks.

## Scale

Rooms are ~2700 world units wide (characters at scale 1); wide shots use zoom ≈ 0.68, mediums ≈ 1.4–1.6, vertical shots 1.6.

## Work-from-home video call — `videocall.tsx`

A generic video-call app screen (no real brand: never add Zoom/Meet/Teams logos or names). Everyone joins from home.

```tsx
import { VideoCallScreen, Participant } from "../../sets/videocall";
const people: Participant[] = [
  { spec: PRIYA, expr: "smile", talk: mouth },          // talk = lip-sync 0..1 per frame
  { spec: AIDEN, muted: true, talk: 0.8, gesture: "thumbsUp", name: "Aiden (muted)" },
  { spec: VERONICA, virtualBg: "beach", reaction: "heart" },
  { spec: DEV, expr: "laugh", gesture: "coffee", reaction: "laugh" },
  { spec: THEO, expr: "panic", frozen: true, angle: -12, zoom: 1.25, handRaised: true },
];
<VideoCallScreen participants={people} layout="grid" aspect="16:9" activeSpeaker={1} title="Weekly team sync" clock="00:42:13" />
```

- **layout**: `"grid"` (everyone) or `"speaker"` (big active speaker + strip). **aspect**: `"16:9"` or `"9:16"` (Shorts; odd counts put the first person full-width).
- **activeSpeaker**: index that gets the yellow talking border (and the big tile in speaker view).
- **Homes** (defaults): Theo = bedroom, Dev = plants + guitar, Veronica = pastel room + ring light, Aiden = home gym, Priya = tidy study. Override with `home`.
- **gesture**: `desk` · `wave` · `thumbsUp` · `facepalm` · `coffee` · `headInHands` — all pass `rigHuman` QA for every character. Don't hand-write arm targets in tiles; add a new gesture here and run `sets/callPreview.tsx` until it prints `pose check: all clean`.
- **Joke states**: `muted` (red slashed mic), `cameraOff` (initial bubble), `frozen` (pixel blocks + "Poor connection…"), `virtualBg: "beach" | "space"`, `angle` (crooked camera, auto-fills the frame), `zoom` (camera way too close), `handRaised`, `reaction: "heart" | "thumbs" | "laugh"`.
- For a single close-up tile inside another scene, use `<CallTile p={...} x y w i />` directly.
- Reference: `sheets/videocall_*.png` (screens, gestures sheet, joke-states sheet).
