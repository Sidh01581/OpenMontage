import React from "react";
import { AbsoluteFill, Audio, Composition, Sequence, staticFile, useCurrentFrame, interpolate } from "remotion";
import { KitCaptions, Cue } from "../../src/kits/stylized3d/KitCaptions";
import { ShotProps, Shot38, Shot49 } from "./shots";
import { S6, S7, S8, S11, S12, S15, S17, S18a, S18b, S18c } from "./act2";
import { S20, S21, S24a, S28, S29, S30a, S32a, S32b } from "./act3";
import { S38b, S39b } from "./act4";
import { S40a, S41, S43, S44, S45, S47, S49b, S50a, S50b, S51a, S52a, S52b, SEnd } from "./act56";
import * as N from "./dbm";
import * as A from "./actions";
import TIMING from "./narration_timing.json";
import CAPS from "./captions.json";
import WORDS from "./narration_words.json";
import CAPS_FULL from "./captions_full.json";

// DISCIPLINE BEATS MOTIVATION v2 — LATER. style. Hook (0-5 s), cold open (5-13 s), narration from 13 s, "Start now." end card.
const FPS = 24, LEAD = 13.0, END = 261.5, NARR_END = 257.0;
type Cmp = React.FC<ShotProps>;
const P = (C: React.FC<any>, props: Record<string, unknown> = {}): Cmp => (p) => <C {...p} {...props} />;

// narration windows: from the middle of the pause before each line to the middle of the pause after it
const LINES = (TIMING as any).lines as { id: string; start: number; end: number }[];
const W: Record<string, [number, number]> = {};
LINES.forEach((l, i) => {
  const a = i === 0 ? LEAD : (LINES[i - 1].end + l.start) / 2 + LEAD;
  const b = i === LINES.length - 1 ? NARR_END : (l.end + LINES[i + 1].start) / 2 + LEAD;
  W[l.id] = [a, b];
});

const steps = (k: number, grow = true) => (f: number) => [0, 1, 2, 3].map((i) => (i < k - 1 ? 1 : i === k - 1 ? (grow ? Math.min(1, f / 14) : 1) : 0));
const PLAN: [string | [number, number], Cmp[]][] = [
  [[0, 2.5], [S32b]],
  [[2.5, 5.0], [S11]],
  [[5.0, 7.6], [P(N.AlarmRing)]],
  [[7.6, 10.0], [N.WakeEyes]],
  [[10.0, 13.0], [N.ColdWhisper]],
  ["s1_01", [S18c]],   // v2.1: different angle from the opening's beanbag shot
  ["s1_02", [P(N.EnergyStand, { level: () => 1 })]],
  ["s1_03", [P(N.EnergyCU, { level: (f: number) => 0.55 + 0.4 * Math.sin(f * 0.09) })]],
  ["s1_04", [S15, S7]],
  ["s1_05", [S6]],
  ["s1_06", [Shot38]],
  ["s1_07", [N.CandleDesk]],
  ["s1_08", [S39b]],
  ["s1_09", [N.ShrugEnergy]],   // v2.1: shrug reaction
  ["s1_10", [N.RainWindowCU, N.TheoAtWindow]],
  ["s1_11", [S32a, S38b]],
  ["s2_01", [P(A.BoxShot, { power: 1 })]],   // v2.1: shadow-boxing beat
  ["s2_02", [S29]],
  ["s2_03", [S24a, N.PointClock]],   // v2.1: points at the clock
  ["s2_04", [N.PlanWrite, S40a]],
  ["s2_05", [P(N.AlarmRing, { sky: "morning" }), N.ShoesByDoor, N.ChecklistWall]],
  ["s2_06", [P(N.WalkToDoor, { from: 1150, to: 1450 }), P(N.WalkToDoor, { from: 1450, to: 1700, door: 1 })]],
  ["s2_07", [N.HabitsBoardShot]],
  ["s2_08", [S44, S21]],
  ["s2_09", [N.PensDesk]],   // v2.3: medium shot (was hand-only)
  ["s2_10", [Shot49, S49b]],
  ["s3_01", [N.CalWallWide]],
  ["s3_02", [N.CalLeftCU]],
  ["s3_03", [N.CalRightCU]],
  ["s3_04", [N.TheoLooksCalendars]],
  ["s3_05", [S20, N.CalStreak3]],   // v2.3: no hand-only timer insert
  ["s3_06", [S30a]],
  ["s3_07", [P(N.P66Fill, { n0: 0, n1: 66 }), N.TheoCount]],   // v2.2: less grid time, Theo counts
  ["s3_08", [N.P66Range]],
  ["s3_09", [N.MissedDayCU]],
  ["s3_10", [N.ThumbsUp]],
  ["s4_01", [N.StepsTheo]],   // v2.1: raises a hand, nods
  ["s4_02", [P(N.StepBoardShot, { fill: steps(1), lit: () => 0, later: [0.36, 0.3], laterMood: "confused" })]],
  ["s4_03", [P(A.PushUpShot, { reps: 1 })]],   // v2.1: full-body side-view push-up
  ["s4_04", [S18b]],
  ["s4_05", [N.ProudStand]],
  ["s4_06", [P(A.PushUpShot, { sky: "rain", reps: 1, wide: true, label: "tiny still counts" }), P(A.PushUpShot, { sky: "morning", reps: 3, wide: true, label: "good day: more" })]],
  ["s4_07", [P(N.StepBoardShot, { fill: steps(2), lit: () => 1, later: [0.3, 0.24], laterMood: "frown" })]],
  ["s4_08", [P(N.AlarmRing, { sky: "morning" }), N.MugDesk, P(N.WalkToDoor, { from: 1250, to: 1520, expr: "smile" })]],
  ["s4_09", [S41, N.WalkPastLater]],
  ["s4_10", [P(N.CalDay, { day: 2 }), P(A.PushUpShot, { reps: 1, strength: 0.8 }), P(N.CalDay, { day: 12 }), P(A.RunShot, { energy: 1.05 }), P(N.CalDay, { day: 30 }), P(A.BoxShot, { power: 1.3, speed: 1.4 })]],   // v2.1 montage, stronger each time
  ["s4_11", [P(N.StepBoardShot, { fill: steps(3), lit: () => 2, later: [0.24, 0.18], laterMood: "scared" })]],
  ["s4_12", [P(N.ShoesByDoor, { sky: "night" }), N.ClothesChair, N.BookPillow, S47]],
  ["s4_13", [S12]],
  ["s4_14", [N.ShoesHold, A.DoorJog]],   // v2.1: he opens the door and jogs out into the sunrise
  ["s4_15", [P(N.StepBoardShot, { fill: steps(4), lit: () => 3, later: [0.18, 0.12], laterMood: "dim" })]],
  ["s4_16", [N.TickCalendar]],
  ["s4_17", [N.ListTick]],   // v2.3: Theo ticks the wall list (was hand-only)
  ["s4_18", [N.BlankToRow, N.ChainWide]],
  ["s4_19", [S50a]],
  ["s4_20", [P(N.StepBoardShot, { fill: () => [1, 1, 1, 1], lit: (f: number) => Math.min(3, Math.floor(f / 18)), title: "4 STEPS" })]],
  ["s5_01", [P(N.AlarmRing, { sky: "morning" }), N.AlarmOffSit]],   // v2.3: sits up, presses OFF, smiles
  ["s5_02", [N.DoorSunrise]],
  ["s5_03", [S50b]],
  ["s5_04", [N.LampFlood, P(N.StepBoardShot, { fill: () => [1, 1, 1, 1], title: "THE PLAN" })]],   // v2.1: clearer lamp shot
  ["s5_05", [S51a]],
  [[NARR_END, END], [SEnd]],
];

export const SHOTS: { a: number; b: number; C: Cmp; key: string }[] = [];
PLAN.forEach(([w, list], gi) => {
  const [a, b] = typeof w === "string" ? W[w] : w;
  list.forEach((C, k) => SHOTS.push({ a: a + ((b - a) * k) / list.length, b: a + ((b - a) * (k + 1)) / list.length, C, key: `${gi}_${k}` }));
});

const Live: React.FC<{ C: Cmp; duration: number }> = ({ C, duration }) => <C frame={useCurrentFrame()} duration={duration} />;

// ------------------------------------------------------------------ overlays (hook lines, credits, chips) — large enough for phones
const HV = "'Helvetica Neue', Helvetica, Arial, sans-serif";
const Fade: React.FC<{ a: number; b: number; children: React.ReactNode }> = ({ a, b, children }) => {
  const t = useCurrentFrame() / FPS;
  const o = interpolate(t, [a, a + 0.25, b - 0.25, b], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return o > 0 ? <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill> : null;
};
const HookLine: React.FC<{ text: string }> = ({ text }) => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <div style={{ fontFamily: HV, fontWeight: 800, fontSize: 92, color: "#F4EEE2", textAlign: "center", maxWidth: 1500, lineHeight: 1.1,
      textShadow: "0 6px 30px rgba(0,0,0,0.9)", background: "rgba(0,0,0,0.45)", padding: "24px 48px", borderRadius: 24 }}>{text}</div>
  </AbsoluteFill>
);
const Credit: React.FC<{ text: string }> = ({ text }) => (
  <div style={{ position: "absolute", top: 40, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
    <div style={{ fontFamily: HV, fontWeight: 700, fontSize: 72, lineHeight: 1.15, color: "#FFFFFF", background: "rgba(0,0,0,0.8)", padding: "16px 40px", borderRadius: 20,
      border: "1px solid rgba(255,255,255,0.2)", maxWidth: 1640, textAlign: "center" }}>Source: {text}</div>
  </div>
);
const Chips: React.FC<{ at: number[] }> = ({ at }) => {
  const t = useCurrentFrame() / FPS;
  return (
    <div style={{ position: "absolute", top: 70, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 36 }}>
      {["1 push-up", "2 pages", "5 minutes"].map((s, i) => {
        const o = interpolate(t, [at[i], at[i] + 0.3], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        return <div key={s} style={{ opacity: o, transform: `scale(${0.85 + 0.15 * o})`, fontFamily: HV, fontWeight: 800, fontSize: 60, color: "#3A2E2A",
          background: "#E8B23A", border: "5px solid #141018", padding: "14px 36px", borderRadius: 60 }}>{s}</div>;
      })}
    </div>
  );
};
const Film: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    {SHOTS.map((s) => {
      const from = Math.round(s.a * FPS), dur = Math.max(1, Math.round(s.b * FPS) - from);
      return (
        <Sequence key={s.key} from={from} durationInFrames={dur}>
          <Live C={s.C} duration={dur} />
        </Sequence>
      );
    })}
    <Fade a={0.15} b={2.5}><HookLine text="You don't need more motivation." /></Fade>
    <Fade a={2.6} b={4.95}><HookLine text="You need a system." /></Fade>
    <Fade a={W["s2_07"][0] + 0.1} b={W["s2_08"][1] - 0.1}><Credit text="Galla & Duckworth (2015)" /></Fade>
    <Fade a={W["s3_07"][0] + 0.1} b={W["s3_09"][1] - 0.1}><Credit text="Lally et al. (2010), UCL" /></Fade>
    <Fade a={W["s4_03"][0]} b={W["s4_03"][1]}><Chips at={CHIP_AT} /></Fade>
    <KitCaptions cues={(CAPS as any).cues as Cue[]} />
    <Audio src={staticFile("mix.wav")} />
  </AbsoluteFill>
);
const word = (line: string, w: string) => {
  const x = (WORDS as any[]).find((k) => k.line === line && k.w.toLowerCase().startsWith(w));
  return x ? x.s + LEAD : LINES.find((l) => l.id === line)!.start + LEAD;
};
const CHIP_AT = [word("s4_03", "one"), word("s4_03", "two"), word("s4_03", "five")];


// ------------------------------------------------------------------ v2.1: new ~36 s opening (replaces the text hook + cold open). Rendered on its own and
// joined to the unchanged v2 render from 13.0 s onward (see projects/discipline-beats-motivation-cartoon/scripts/assemble_v21.py).
export const OPEN_END = 33.6;
const DELTA = OPEN_END - LEAD;
const OPEN_SHOTS: [number, number, Cmp][] = [
  [0.0, 2.6, P(N.AlarmRing)], [2.6, 5.6, N.WakeEyes], [5.6, 7.0, N.SnoozeSit], [7.0, 9.3, N.ColdWhisper],
  [9.3, 10.9, P(N.ShoesByDoor, { sky: "dawn" })], [10.9, 12.6, S18a], [12.6, 16.4, N.LaptopCourse], [16.4, 19.4, N.FridgeMed], [19.4, 20.4, P(N.FridgeCU, {})],
  [20.4, 24.8, N.WallList], [24.8, 29.6, N.SadCU], [29.6, OPEN_END, S32b],
];
// v2.1 full film: new opening + every v2 shot from 13.0 s shifted by DELTA (one render, so the new bed is in every shot).
const MAIN = SHOTS.filter((x) => x.a >= LEAD - 1e-6).map((x) => ({ ...x, a: x.a + DELTA, b: x.b + DELTA }));
const SW_ = (id: string): [number, number] => [W[id][0] + DELTA, W[id][1] + DELTA];
const FilmV21: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    {OPEN_SHOTS.map(([a, b, C], i) => {
      const from = Math.round(a * FPS), dur = Math.max(1, Math.round(b * FPS) - from);
      return <Sequence key={`o${i}`} from={from} durationInFrames={dur}><Live C={C} duration={dur} /></Sequence>;
    })}
    {MAIN.map((x) => {
      const from = Math.round(x.a * FPS), dur = Math.max(1, Math.round(x.b * FPS) - from);
      return <Sequence key={x.key} from={from} durationInFrames={dur}><Live C={x.C} duration={dur} /></Sequence>;
    })}
    <Fade a={SW_("s2_07")[0] + 0.1} b={SW_("s2_08")[1] - 0.1}><Credit text="Galla & Duckworth (2015)" /></Fade>
    <Fade a={SW_("s3_07")[0] + 0.1} b={SW_("s3_09")[1] - 0.1}><Credit text="Lally et al. (2010), UCL" /></Fade>
    <Fade a={SW_("s4_03")[0]} b={SW_("s4_03")[1]}><Chips at={CHIP_AT.map((x) => x + DELTA)} /></Fade>
    <KitCaptions cues={(CAPS_FULL as any).cues as Cue[]} />
    <Audio src={staticFile("mix_v21.wav")} />
  </AbsoluteFill>
);

const T5 = 5 * FPS;
export const Root: React.FC = () => (
  <>
    <Composition id="TestPushUp" component={() => <Live C={P(A.PushUpShot, { reps: 3, wide: true })} duration={T5} />} durationInFrames={T5} fps={FPS} width={1920} height={1080} />
    <Composition id="TestRun" component={() => <Live C={A.RunShot} duration={T5} />} durationInFrames={T5} fps={FPS} width={1920} height={1080} />
    <Composition id="TestBox" component={() => <Live C={A.BoxShot} duration={T5} />} durationInFrames={T5} fps={FPS} width={1920} height={1080} />
    <Composition id="DBMv21" component={FilmV21} durationInFrames={Math.round((END + DELTA) * FPS)} fps={FPS} width={1920} height={1080} />
    <Composition id="DBMv2" component={Film} durationInFrames={Math.round(END * FPS)} fps={FPS} width={1920} height={1080} />
  </>
);
