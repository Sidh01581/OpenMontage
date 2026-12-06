import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, interpolate } from "remotion";
import * as T from "./theoShots";
import { S15a, S15b, S15c } from "./shots";
import { Captions, FinalText, FPS, END } from "./Film";

type Cmp = React.FC<{ frame: number; duration: number }>;
// v2 (Theo): same script timing and shot boundaries as v1; every shot <= 4 s
export const SHOTS2: [number, number, Cmp][] = [
  [0.0, 2.4, T.T01], [2.4, 4.6, T.T02], [4.6, 6.8, T.T03], [6.8, 9.3, T.T04], [9.3, 12.4, T.T05], [12.4, 13.5, T.T06], [13.5, 14.8, T.T07],
  [14.8, 18.4, T.T08], [18.4, 21.0, T.T09], [21.0, 23.2, T.T10], [23.2, 25.6, T.T11], [25.6, 28.8, T.T12], [28.8, 30.6, T.T13], [30.6, 32.2, T.T14],
  [32.2, 33.0, S15a], [33.0, 33.8, S15b], [33.8, 34.6, S15c], [34.6, 35.4, T.T15d], [35.4, 36.2, T.T15e],
  [36.2, 38.6, T.T16], [38.6, 40.4, T.T17], [40.4, 43.6, T.T18], [43.6, 47.0, T.T19], [47.0, 50.2, T.T20], [50.2, 53.4, T.T21], [53.4, 55.6, T.T22], [55.6, END, T.T22b],
];
const Live: React.FC<{ C: Cmp; duration: number }> = ({ C, duration }) => <C frame={useCurrentFrame()} duration={duration} />;
export const FilmTheo: React.FC = () => {
  const f = useCurrentFrame(), total = Math.round(END * FPS);
  const fade = Math.min(interpolate(f, [0, 10], [0, 1], { extrapolateRight: "clamp" }), interpolate(f, [total - 14, total - 1], [1, 0], { extrapolateLeft: "clamp" }));
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ opacity: fade }}>
        {SHOTS2.map(([a, b, C], i) => {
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

// Cover frame (no captions): Theo at the sunrise viewpoint + the title
export const CoverTheo: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <T.Shot mood="gold" cam={{ x: 540, y: 1040, z: 1.0 }} frame={30} mountain={false} sunX={780} sunY={1080}>
      <circle cx={780} cy={1080} r={120} fill="#FFF4D0" opacity={0.95} />
      <path d="M-400,1820 L700,1820 C760,1810 820,1816 860,1850 L920,1940 L920,3000 L-400,3000 Z" fill="#2A1E26" stroke="#151821" strokeWidth={6} />
      <T.Theo x={390} y={1820 - T.FOOT * 1.55} s={1.55} pose={T.P.viewpoint} expr="smile" frame={30} lookX={10} lookY={-2} gust={1} />
    </T.Shot>
    <div style={{ position: "absolute", left: 60, width: 840, top: 150, textAlign: "center", fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif", fontWeight: 900,
      lineHeight: 1.04, textShadow: "0 6px 30px rgba(0,0,0,0.85)", WebkitTextStroke: "2px rgba(20,12,8,0.6)" }}>
      <div style={{ fontSize: 112, color: "#FFFFFF" }}>THE MOUNTAIN</div>
      <div style={{ fontSize: 112, color: "#FFFFFF" }}>DIDN'T MOVE.</div>
      <div style={{ fontSize: 44, color: "#FFC94A", letterSpacing: 10, marginTop: 18 }}>THE TURNING POINT</div>
    </div>
  </AbsoluteFill>
);
