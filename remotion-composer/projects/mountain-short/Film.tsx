import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, interpolate } from "remotion";
import * as S from "./shots";
import CAPS from "./captions.json";

export const FPS = 24, END = 59.0;
type Cmp = React.FC<S.ShotProps>;
// shot list (film seconds) — every shot <= 4 s
export const SHOTS: [number, number, Cmp][] = [
  [0.0, 2.4, S.S01], [2.4, 4.6, S.S02], [4.6, 6.8, S.S03], [6.8, 9.3, S.S04], [9.3, 12.4, S.S05], [12.4, 13.5, S.S06], [13.5, 14.8, S.S07],
  [14.8, 18.4, S.S08], [18.4, 21.0, S.S09], [21.0, 23.2, S.S10], [23.2, 25.6, S.S11], [25.6, 28.8, S.S12], [28.8, 30.6, S.S13], [30.6, 32.2, S.S14],
  [32.2, 33.0, S.S15a], [33.0, 33.8, S.S15b], [33.8, 34.6, S.S15c], [34.6, 35.4, S.S15d], [35.4, 36.2, S.S15e],
  [36.2, 38.6, S.S16], [38.6, 40.4, S.S17], [40.4, 43.6, S.S18], [43.6, 47.0, S.S19], [47.0, 50.2, S.S20], [50.2, 53.4, S.S21], [53.4, 55.6, S.S22], [55.6, END, S.S22b],
];
// S22 runs 5.6 s but is one slow continuous push with the final text taking over at 55.6 s (two beats: 53.4-55.6, 55.6-59.0)
const Live: React.FC<{ C: Cmp; duration: number }> = ({ C, duration }) => <C frame={useCurrentFrame()} duration={duration} />;
const HV = "'Helvetica Neue', Helvetica, Arial, sans-serif";
type Word = { w: string; s: number; e: number }; type Cue = { start: number; end: number; text: string; words: Word[] };

// Shorts captions: big white bold words on a dark box, the spoken word in gold. Safe area: y 1080-1430 (clear of the bottom 20%), x 60-900 (clear of the right rail).
export const Captions: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const cues = (CAPS as any).cues as Cue[];
  const c = cues.find((x) => t >= x.start && t < x.end);
  if (!c) return null;
  const pop = interpolate(t, [c.start, c.start + 0.1], [0.92, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", left: 60, width: 840, top: 1130, display: "flex", justifyContent: "center" }}>
      <div style={{ transform: `scale(${pop})`, background: "rgba(10,12,18,0.78)", borderRadius: 26, padding: "18px 30px 22px", textAlign: "center",
        fontFamily: HV, fontWeight: 900, fontSize: 76, lineHeight: 1.12, letterSpacing: 0.5, maxWidth: 840 }}>
        {(() => { let k = -1; c.words.forEach((w, i) => { if (t >= w.s - 0.04) k = i; }); return c.words.map((w, i) => {
          const on = i === k;
          return <span key={i} style={{ color: on ? "#FFC94A" : "#FFFFFF", textShadow: "0 3px 10px rgba(0,0,0,0.8)", WebkitTextStroke: "2px rgba(0,0,0,0.6)" }}>{w.w}{i < c.words.length - 1 ? " " : ""}</span>;
        }); })()}
      </div>
    </div>
  );
};

// Final on-screen text (last ~3.4 s), large, inside the safe area
export const FinalText: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const a = interpolate(t, [55.6, 56.1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const b = interpolate(t, [56.4, 56.9], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const c = interpolate(t, [57.3, 57.8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  if (a <= 0) return null;
  const line = (o: number, txt: string, size: number, color: string, top: number, ls = 2) => (
    <div style={{ position: "absolute", left: 50, width: 860, top, textAlign: "center", opacity: o, transform: `translateY(${(1 - o) * 20}px)`, fontFamily: HV, fontWeight: 900,
      fontSize: size, color, letterSpacing: ls, lineHeight: 1.05, textShadow: "0 6px 30px rgba(0,0,0,0.85)", WebkitTextStroke: "2px rgba(20,12,8,0.6)" }}>{txt}</div>
  );
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: "rgba(10,6,4,0.35)", opacity: a }} />
      {line(a, "THE MOUNTAIN", 104, "#FFFFFF", 470)}
      {line(a, "DIDN'T MOVE.", 104, "#FFFFFF", 585)}
      {line(b, "YOU GREW", 116, "#FFC94A", 760)}
      {line(b, "STRONGER.", 116, "#FFC94A", 885)}
      {line(c, "THE TURNING POINT", 50, "#F6E8D0", 1080, 10)}
    </AbsoluteFill>
  );
};

export const Film: React.FC = () => {
  const f = useCurrentFrame(), total = Math.round(END * FPS);
  const fade = Math.min(interpolate(f, [0, 10], [0, 1], { extrapolateRight: "clamp" }), interpolate(f, [total - 14, total - 1], [1, 0], { extrapolateLeft: "clamp" }));
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ opacity: fade }}>
        {SHOTS.map(([a, b, C], i) => {
          const from = Math.round(a * FPS), dur = Math.max(1, Math.round(b * FPS) - from);
          return <Sequence key={i} from={from} durationInFrames={dur}><Live C={C} duration={dur} /></Sequence>;
        })}
        <FinalText />
      </AbsoluteFill>
      <Captions />
      <Audio src={staticFile("mix.wav")} />
    </AbsoluteFill>
  );
};
