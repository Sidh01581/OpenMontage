import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, interpolate } from "remotion";
import * as V from "./v3";
import * as T from "./theoShots";
import { S15a, S15b, S15c } from "./shots";
import { Captions, FinalText, FPS, END } from "./Film";

type Cmp = React.FC<{ frame: number; duration: number }>;
const sad: Cmp = (p) => <V.SitRock {...p} variant="sad" />;
const knees: Cmp = (p) => <V.CutKnees {...p} mood="wind" />;
const push: Cmp = (p) => <V.PushUpFromKnees {...p} mood="heat" />;
const skid: Cmp = (p) => <V.CutBootSlide {...p} mood="warm" />;
// same script timing as v1/v2; slips and falls are cutaways; every shot <= 4 s
export const SHOTS3: [number, number, Cmp][] = [
  [0.0, 2.4, V.V01], [2.4, 4.6, V.V02], [4.6, 6.8, V.V03],
  [6.8, 8.0, V.V04a], [8.0, 9.3, V.V04b],
  [9.3, 12.4, V.V05], [12.4, 13.5, V.V06], [13.5, 14.8, push],
  [14.8, 18.4, T.T08], [18.4, 21.0, V.SitRock], [21.0, 23.2, V.V10], [23.2, 25.6, V.V11],
  [25.6, 28.8, V.V12], [28.8, 30.6, V.V13], [30.6, 32.2, V.V14],
  [32.2, 33.0, S15a], [33.0, 33.8, V.FootprintsSand], [33.8, 34.6, V.WonderCU], [34.6, 35.4, S15c], [35.4, 36.2, V.TiltUp],
  [36.2, 38.6, T.T16], [38.6, 40.4, V.V17], [40.4, 43.6, V.V18],
  [43.6, 45.3, V.V19a], [45.3, 47.0, V.V19c], [47.0, 50.2, V.V20],
  [50.2, 53.4, V.V21], [53.4, 55.6, V.V22], [55.6, END, V.V22b],
];
const Live: React.FC<{ C: Cmp; duration: number }> = ({ C, duration }) => <C frame={useCurrentFrame()} duration={duration} />;
export const FilmV3: React.FC = () => {
  const f = useCurrentFrame(), total = Math.round(END * FPS);
  const fade = Math.min(interpolate(f, [0, 10], [0, 1], { extrapolateRight: "clamp" }), interpolate(f, [total - 14, total - 1], [1, 0], { extrapolateLeft: "clamp" }));
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ opacity: fade }}>
        {SHOTS3.map(([a, b, C], i) => { const from = Math.round(a * FPS), dur = Math.max(1, Math.round(b * FPS) - from);
          return <Sequence key={i} from={from} durationInFrames={dur}><Live C={C} duration={dur} /></Sequence>; })}
        <FinalText />
      </AbsoluteFill>
      <Captions />
      <Audio src={staticFile("mix_v4.wav")} />
    </AbsoluteFill>
  );
};
// cover: Theo at the sunrise, eyes open, arms opening, title above
export const CoverV3: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <T.Shot mood="gold" cam={{ x: 540, y: 1040, z: 1.0 }} frame={30} mountain={false} sunX={780} sunY={1060}>
      <circle cx={780} cy={1060} r={240} fill="#FFE9B0" opacity={0.25} /><circle cx={780} cy={1060} r={120} fill="#FFF4D0" opacity={0.95} />
      <path d="M-400,1820 L700,1820 C760,1810 820,1816 860,1850 L920,1940 L920,3000 L-400,3000 Z" fill="#2A1E26" stroke="#151821" strokeWidth={6} />
      <V.CoverTheo />
    </T.Shot>
    <div style={{ position: "absolute", left: 60, width: 840, top: 150, textAlign: "center", fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif", fontWeight: 900,
      lineHeight: 1.04, textShadow: "0 6px 30px rgba(0,0,0,0.85)", WebkitTextStroke: "2px rgba(20,12,8,0.6)" }}>
      <div style={{ fontSize: 112, color: "#FFFFFF" }}>THE MOUNTAIN</div>
      <div style={{ fontSize: 112, color: "#FFFFFF" }}>DIDN'T MOVE.</div>
      <div style={{ fontSize: 44, color: "#FFC94A", letterSpacing: 10, marginTop: 18 }}>THE TURNING POINT</div>
    </div>
  </AbsoluteFill>
);
