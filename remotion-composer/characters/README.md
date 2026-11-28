# Character library

The single source of truth for every recurring character. **Videos import characters from here. They never redraw them.**

| Character | Status | File |
| --- | --- | --- |
| Theo | ✅ rebuilt (jointed rig, acting controls, 3 views, 18 expressions, 20 poses) | `theo.tsx`, `theoPoses.ts` |
| Dev | ✅ rebuilt (same rig and acting as Theo; curly red hair, freckles, green sweater) | `dev.tsx`, `devPoses.ts` |
| Priya | ✅ rebuilt (same rig and acting; black bob with bangs, rectangular glasses, teal blazer, a bit taller) | `priya.tsx`, `priyaPoses.ts` |
| Veronica | ✅ new (Gen Z new hire, 22; same rig and acting; ponytail with pink tips, curtain bangs, earbuds, lilac knit, smallest of the team) | `veronica.tsx`, `veronicaPoses.ts` |
| Aiden | ✅ v2 (confident Gen Z sales guy, 24; same rig and acting; fair skin, messy tousled blond shag hair (choppy fringe, highlights, flyaways), silver hoop, oversized charcoal quarter-zip, stone cargos, white sneakers, tallest of the team) | `aiden.tsx`, `aidenPoses.ts` |
| Mochi | ⏳ | |
| Later, What-If | ⏳ | |

Reference sheets in `sheets/`: `<name>_1_turnaround.png`, `<name>_2_expressions.png`, `<name>_3_poses.png`
(`<name>_3_poses_joints.png` shows the joints in pink).

## How the library is built

- `human.tsx` — the shared human rig: skeleton, acting controls, face muscles, 18 expressions, hands, props, pose check. **Every human character uses it**, so they all move and emote with the same quality.
- `poses.ts` — the shared pose library (`HUMAN_POSES`), each pose built from real body-language cues.
- `theo.tsx`, `dev.tsx`, `priya.tsx`, `veronica.tsx`, `aiden.tsx` — a character is only a design spec: colors, proportions, hair, glasses, freckles, clothing.
- `theoPoses.ts`, `devPoses.ts`, `priyaPoses.ts` — the shared poses, with expressions tuned to each personality (Dev smiles more, Priya stays calm, Veronica lights up on her phone and is bored by spreadsheets, Aiden is the confident grinner).
- `sheets.tsx` — generic reference sheets for any character; `theoSheets.tsx`, `devSheets.tsx` use it.

To add a new human character: write a spec like `dev.tsx` (colors, dims, `top`: hoodie | sweater | blazer | quarterzip, `glasses`: false | round | rect, `freckles`, `lashes`, `beard`, `hairFront`, optional `hairBack`), a `<name>Poses.ts`, and a `<name>Sheets.tsx`, then render and review the three sheets.

## Rules for every video (Claude Code: follow these)

1. `import { Theo } from "../../characters/theo"` / `Dev` from `dev` / `Priya` from `priya` / `Veronica` from `veronica` / `Aiden` from `aiden`, with `THEO_POSES` / `DEV_POSES` / `PRIYA_POSES` / `VERONICA_POSES` / `AIDEN_POSES`. Do not copy, fork or hand-draw a character inside a project folder.
2. Start every shot from a named pose in `THEO_POSES`. To make a new pose, write a `Pose` object (angles or hand targets) — never raw path coordinates for limbs.
3. Arms: use `{ ik: [x, y], hint: [dx, dy] }` to put a hand somewhere; `hint` is the direction the elbow points (`[0, 1]` = down, `[-1, 0]` = out to the left). Use `{ fk: [shoulderAngle, elbowBend] }` for relaxed arms.
4. Run the pose check before rendering: `rigTheo(pose).issues` / `rigDev(pose).issues` / `rigPriya(pose).issues` / `rigVeronica(pose).issues` / `rigAiden(pose).issues` must be empty. Add any new reusable pose to `poses.ts` so every character gets it and it appears on the pose sheets.
5. Gaze: pass `look={[x, y]}` (each −1…1). Both pupils always move together.
6. Facing left: `facing="left"` (exact mirror). Views: `front`, `tq` (three-quarter), `side`.
7. Need something the rig can't do (new prop, new hand shape, new outfit)? Add it to the library file, update the sheets, then use it — so every future video gets it too.

## Acting: make every pose read like a real person

Emotion shows in the whole body first and the face second. Every pose in `theoPoses.ts` lists the real body-language cues it uses (`cues`). Use the same controls for new poses:

| Control | What it does | Use it for |
| --- | --- | --- |
| `chest` (-1…1) | collapses the chest and rounds the back, or lifts the chest | sad, tired, defeated (−) / proud, confident, excited (+) |
| `hip` (-1…1) | weight shift onto one leg, upper body counter-balances | almost every standing pose; symmetric stances look stiff |
| `shoulders` [A, B] / `shrug` | raise or drop one or both shoulders | tension, shrugs, awkwardness (one side up), sadness (both down) |
| `lean`, `tilt` | torso lean, extra head tilt | interest (lean in), doubt (head cock), sadness (head down), laughter (head back) |
| `headView` | turn the face to a different view than the body | body 3/4 but face to camera |
| `look` | gaze; the head leads, eyes go where the character is thinking | thinking = up and away, shame = down, lying = sideways |
| hands | `mitt`, `open`, `point`, `fist`, `palmUp`, `thumbsUp` | palms up = honesty/dunno, fists = triumph/anger |

Faces use real muscle combinations: real smiles lift the cheeks (`lower` lid), anger furrows and narrows the eyes, sadness lifts the inner brows, surprise raises the brows and drops the jaw, doubt raises one brow. Pick the closest of the 18 expressions; add a new one to `EXPRESSIONS` rather than improvising per shot.

Checklist for every new pose: Is it asymmetric? Does the chest/shoulder line match the emotion? Is the head angle telling the story? Do the eyes look where the character is thinking? Does `rigTheo(pose).issues` come back empty?

## API

```tsx
<Theo
  pose={THEO_POSES.typing.pose}   // or your own Pose
  expr="determined"               // neutral smile grin laugh content panic shocked sad cry angry determined tired smug skeptical thinking awkward dunno blank
  talk={mouthOpen}                // 0..1 lip-sync amount
  look={[0.8, 0.5]}               // gaze
  blink={false}
  lanyard                         // work ID badge
  x={960} y={700} s={1}           // hip position and scale
  facing="right"
/>
```

Origin is the hip centre. Standing feet sit at `y + GROUND * s`. Seated poses: put the hip at seat height.

## Angle convention

Screen space: 0° = pointing down, +90° = pointing right, 180° = up. `fk` arm angles are relative to the torso (so they follow `lean`); leg angles and IK targets are in Theo's own space (hip origin, facing right).

## Regenerating the sheets

`theoSheets.tsx` exports `TheoTurnaround`, `TheoExpressions`, `TheoPoseSheet`. Render them as Remotion stills, or with any React-to-SVG renderer.

## Locked designs

The designs in this folder are final and approved by the channel owner. Use them as they are in every project:
- **Aiden v2 (locked 2026-11-28):** fair skin, messy tousled blond shag (choppy piecey fringe above the brows, highlights, flyaways), small silver hoop, oversized charcoal quarter-zip, stone cargos, white sneakers. Do not change his hair, skin or outfit, and do not bring back the old design (high-top fade and beard).
- Theo, Dev, Priya and Veronica as shown on their sheets in `sheets/`.

Changing a locked design needs the owner's explicit request. When it changes, update the spec here, re-render its sheets and run the pose check.
