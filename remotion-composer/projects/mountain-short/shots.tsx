import React from "react";
import { Landscape, PAL, blendPal, Mood, Vignette, Grain, Rain, WindStreaks, FogVeil, HeatHaze, W, H, INK, lerp, ease, seg } from "./world";
import { Climber, ClimberProfile, Traveler, TravelerProfile, POSE, mixPose, Pose } from "./characters";

// All 22 shots of THE MOUNTAIN THAT DIDN'T MOVE. Each is a pure function of (frame, duration). Slow push + parallax on every shot.
export type ShotProps = { frame: number; duration: number };
const Svg: React.FC<{ children: React.ReactNode; bg?: string }> = ({ children, bg = "#000" }) => (
  <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} xmlns="http://www.w3.org/2000/svg" style={{ display: "block" }}><rect width={W} height={H} fill={bg} />{children}</svg>
);
const Finish: React.FC<{ frame: number; k?: number }> = ({ frame, k = 0.5 }) => <><Vignette k={k} /><Grain frame={frame} /></>;
const pal = (m: Mood, to?: Mood, t = 0) => (to ? blendPal(m, to, t) : PAL[m]);
// climbing cycle between climbA / climbB
const climbPose = (frame: number, speed = 1): Pose => { const p = (frame * 0.07 * speed) % 2; const i = Math.floor(p); const k = ease(p - i); return i === 0 ? mixPose(POSE.climbA, POSE.climbB, k) : mixPose(POSE.climbB, POSE.climbA, k); };
const walkPose = (frame: number, base: Pose, speed = 1): Pose => { const s = Math.sin(frame * 0.2 * speed); return { ...base, legF: [base.legF![0] + 18 * s, base.legF![1] - 10 * Math.max(0, s)], legB: [base.legB![0] - 18 * s, base.legB![1] - 10 * Math.max(0, -s)], armF: [base.armF![0] - 12 * s, base.armF![1]], armB: [base.armB![0] + 12 * s, base.armB![1]] }; };
const Slope: React.FC<{ color: string; x0?: number; y0?: number; x1?: number; y1?: number; rim?: string }> = ({ color, x0 = -400, y0 = 1820, x1 = 1500, y1 = 1300, rim }) => (
  <g>
    <path d={`M${x0},${y0} L${x1},${y1} L${x1},2600 L${x0},2600 Z`} fill={color} />
    {rim && <path d={`M${x0},${y0} L${x1},${y1}`} stroke={rim} strokeWidth={5} opacity={0.35} />}
    {Array.from({ length: 9 }).map((_, i) => { const t = i / 8, x = lerp(x0, x1, t), y = lerp(y0, y1, t); return <ellipse key={i} cx={x + 30} cy={y + 30 + (i % 3) * 18} rx={40 + (i % 4) * 14} ry={16} fill="#000" opacity={0.18} />; })}
  </g>
);
const onSlope = (x: number, x0 = -400, y0 = 1820, x1 = 1500, y1 = 1300) => y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);

// 1 — wide dawn: the huge mountain, tiny climber at its foot
export const S01: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration), p = PAL.dawn;
  return (<Svg><Landscape pal={p} cam={{ x: 540, y: lerp(1000, 980, t), z: lerp(1.03, 1.12, t) }} frame={frame} sunX={180} sunY={900}>
    <path d="M300,1720 C360,1660 520,1640 640,1670 C700,1690 720,1720 740,1760 L280,1760 Z" fill={p.ridge} />
    <Climber x={500} y={1500} s={0.42} pose={mixPose(POSE.stand, POSE.lookUp, seg(frame, 10, 40))} frame={frame} sil={0.82} rim={p.rim} />
  </Landscape><Finish frame={frame} /></Svg>);
};
// 2 — low angle: he looks up, breathes in, starts to climb
export const S02: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration), p = PAL.dawn;
  const go = seg(frame, duration * 0.55, duration);
  const pose = go > 0 ? mixPose(POSE.lookUp, climbPose(frame), go) : POSE.lookUp;
  const x = lerp(330, 420, go);
  return (<Svg><Landscape pal={p} cam={{ x: lerp(520, 540, t), y: lerp(980, 940, t), z: lerp(1.25, 1.33, t) }} frame={frame} sunX={180} sunY={900} fg={false}>
    <Slope color={p.fg} rim={p.rim} />
    <Climber x={x} y={onSlope(x) - 160} s={1.1} pose={pose} frame={frame} sil={0.55} rim={p.rim} />
    {frame > 8 && frame < 36 && <g opacity={Math.sin(((frame - 8) / 28) * Math.PI)}>{[0, 1].map((i) => <ellipse key={i} cx={x + 70 + i * 26 + frame} cy={onSlope(x) - 330 - i * 10} rx={20 + i * 8} ry={14} fill="#FFF" opacity={0.25} />)}</g>}
  </Landscape><Finish frame={frame} /></Svg>);
};
// 3 — evening: he trudges back down, head low
export const S03: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = frame / duration, p = PAL.dusk;
  const x = lerp(760, 520, t);
  return (<Svg><Landscape pal={p} cam={{ x: lerp(620, 560, ease(t)), y: 1000, z: lerp(1.25, 1.3, ease(t)) }} frame={frame} sunX={900} sunY={1050} fg={false}>
    <Slope color={p.fg} rim={p.rim} />
    <Climber x={x} y={onSlope(x) - 160} s={1.0} flip pose={walkPose(frame, POSE.trudge, 0.8)} frame={frame} sil={0.7} rim={p.rim} />
  </Landscape><Finish frame={frame} k={0.6} /></Svg>);
};
// 4 — fog: halfway up, then his foot slips on wet rock
export const S04: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = frame / duration, p = PAL.fog;
  const slip = seg(frame, duration * 0.62, duration * 0.78);
  const x = lerp(380, 560, Math.min(1, t / 0.62)) - slip * 60;
  const pose = slip > 0 ? mixPose(climbPose(frame), POSE.slip, slip) : climbPose(frame);
  return (<Svg><Landscape pal={p} cam={{ x: lerp(500, 540, ease(t)), y: 980, z: lerp(1.3, 1.38, ease(t)) }} frame={frame} fg={false} markers={[900]}>
    <Slope color={p.fg} rim={p.rim} />
    <Climber x={x} y={onSlope(x) - 160 + slip * 30} s={1.0} pose={pose} frame={frame} sil={0.6} rim={p.rim} />
    {slip > 0.2 && Array.from({ length: 6 }).map((_, i) => <circle key={i} cx={x + 40 - i * 20 - slip * 60} cy={onSlope(x) - 10 + slip * (40 + i * 30)} r={8 - i} fill={p.ridge} />)}
  </Landscape><FogVeil frame={frame} k={0.9} /><Finish frame={frame} k={0.45} /></Svg>);
};
// 5 — rain: bent forward, struggling uphill; a low marker barely past the trailhead; he stops
export const S05: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = frame / duration, p = PAL.rain;
  const stop = seg(frame, duration * 0.65, duration * 0.8);
  const x = lerp(300, 470, Math.min(1, t / 0.65));
  const pose = stop > 0 ? mixPose(walkPose(frame, POSE.trudge, 0.6), { ...POSE.trudge, head: 30 }, stop) : walkPose(frame, { ...POSE.trudge, lean: 26 }, 0.6);
  return (<Svg><Landscape pal={p} cam={{ x: lerp(480, 520, ease(t)), y: 1020, z: lerp(1.3, 1.36, ease(t)) }} frame={frame} fg={false} markers={[1500]}>
    <Slope color={p.fg} rim={p.rim} />
    <g transform="translate(640 0)"><line x1={0} y1={onSlope(640) - 10} x2={0} y2={onSlope(640) - 110} stroke={INK} strokeWidth={8} /><path d={`M0,${onSlope(640) - 110} L56,${onSlope(640) - 96} L0,${onSlope(640) - 82} Z`} fill="#9FB4C8" stroke={INK} strokeWidth={4} /></g>
    <Climber x={x} y={onSlope(x) - 160} s={1.0} pose={pose} frame={frame} sil={0.62} rim={p.rim} />
  </Landscape><Rain frame={frame} /><Finish frame={frame} k={0.55} /></Svg>);
};
// 6 — wind: he falls to his knees
export const S06: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = frame / duration, p = PAL.wind;
  const k = seg(frame, 2, duration * 0.6);
  return (<Svg><Landscape pal={p} cam={{ x: 520, y: lerp(1060, 1040, t), z: lerp(1.6, 1.68, ease(t)) }} frame={frame} fg={false}>
    <Slope color={p.fg} rim={p.rim} />
    <Climber x={480} y={onSlope(480) - 160} s={1.05} pose={mixPose(POSE.trudge, POSE.kneel, k)} frame={frame} sil={0.6} rim={p.rim} />
  </Landscape><WindStreaks frame={frame} /><Finish frame={frame} /></Svg>);
};
// 7 — heat: he turns back
export const S07: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = frame / duration, p = PAL.heat;
  const turn = seg(frame, 0, duration * 0.4);
  const x = lerp(560, 480, seg(frame, duration * 0.4, duration));
  return (<Svg><Landscape pal={p} cam={{ x: 540, y: 1000, z: lerp(1.35, 1.42, ease(t)) }} frame={frame} fg={false} sunX={700} sunY={500}>
    <Slope color={p.fg} rim={p.rim} />
    <g transform={`translate(${x} ${onSlope(x) - 160}) scale(${lerp(1, -1, turn)} 1)`}><Climber x={0} y={0} s={1.0} pose={walkPose(frame, POSE.trudge, 0.6)} frame={frame} sil={0.55} rim={p.rim} /></g>
  </Landscape><HeatHaze frame={frame} /><Finish frame={frame} k={0.4} /></Svg>);
};
// 8 — the mountain from the trail: markers at different heights; he's tiny, head down
export const S08: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration), p = PAL.doubt;
  return (<Svg><Landscape pal={p} cam={{ x: 540, y: lerp(1060, 1000, t), z: lerp(1.0, 1.08, t) }} frame={frame} trail={1} markers={[880, 1240, 1480, 1080]}>
    <path d="M360,1720 C420,1680 560,1670 660,1690 L700,1760 L320,1760 Z" fill={p.ridge} />
    <Climber x={510} y={1540} s={0.4} pose={{ ...POSE.trudge, head: 30 }} frame={frame} sil={0.85} rim={p.rim} />
  </Landscape><Finish frame={frame} k={0.6} /></Svg>);
};
// 9 / 10 — doubt close-ups (silhouette profile, looking up at the mountain)
export const S09: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration), p = PAL.doubt;
  return (<Svg><Landscape pal={p} cam={{ x: 520, y: 760, z: lerp(1.25, 1.32, t) }} frame={frame} fg={false} mistY={1000} sunX={760} sunY={760} />
    <rect width={W} height={H} fill="#000" opacity={0.15} />
    <ClimberProfile x={lerp(420, 440, t)} y={840} s={lerp(1.3, 1.38, t)} frame={frame} tilt={-12} rim={p.rim} breath={0.6} />
    <Finish frame={frame} k={0.6} /></Svg>);
};
export const S10: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration), p = PAL.doubt;
  return (<Svg><Landscape pal={p} cam={{ x: 560, y: 700, z: lerp(1.45, 1.52, t) }} frame={frame} fg={false} mistY={1000} sunX={760} sunY={700} />
    <rect width={W} height={H} fill="#000" opacity={0.2} />
    <ClimberProfile x={lerp(360, 380, t)} y={760} s={lerp(1.6, 1.7, t)} frame={frame} tilt={-20} rim={p.rim} breath={frame > 30 ? 0.5 : 0} />
    <Finish frame={frame} k={0.65} /></Svg>);
};
// 11 — wide, quiet: tiny figure on the rock, the silent mountain
const Rock: React.FC<{ x: number; y: number; s?: number; color: string; rim: string }> = ({ x, y, s = 1, color, rim }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M-150,40 C-150,-20 -100,-60 -20,-64 C60,-66 140,-40 150,40 Z" fill={color} /><path d="M-150,40 C-150,-20 -100,-60 -20,-64 C60,-66 140,-40 150,40" fill="none" stroke={rim} strokeWidth={4} opacity={0.4} /></g>
);
export const S11: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration), p = PAL.doubt;
  return (<Svg><Landscape pal={p} cam={{ x: 540, y: 1040, z: lerp(1.0, 1.05, t) }} frame={frame} trail={0.6}>
    <Rock x={520} y={1700} s={0.6} color={p.ridge} rim={p.rim} />
    <Climber x={500} y={1610} s={0.36} pose={POSE.sit} frame={frame} sil={0.85} rim={p.rim} />
  </Landscape><WindStreaks frame={frame} k={0.4} /><Finish frame={frame} k={0.6} /></Svg>);
};
// 12 — the old traveler walks in and stops beside him
export const S12: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = frame / duration, p = pal("doubt", "warming", 0.2);
  const arrive = seg(frame, 0, duration * 0.7);
  return (<Svg><Landscape pal={p} cam={{ x: 560, y: 1300, z: lerp(1.55, 1.62, ease(t)) }} frame={frame}>
    <Rock x={420} y={1640} s={0.9} color={p.ridge} rim={p.rim} />
    <Climber x={430} y={1560} s={0.9} pose={POSE.sit} frame={frame} sil={0.45} rim={p.rim} />
    <Traveler x={lerp(980, 720, arrive)} y={1580} s={0.95} flip frame={frame} walk={1 - seg(frame, duration * 0.6, duration * 0.75)} sil={0.45} rim={p.rim} />
  </Landscape><Finish frame={frame} /></Svg>);
};
// 13 — traveler close-up: "Look back." He points down the trail.
export const S13: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration), p = pal("doubt", "warming", 0.45);
  return (<Svg><Landscape pal={p} cam={{ x: 600, y: 900, z: lerp(1.2, 1.28, t) }} frame={frame} fg={false} sunX={820} sunY={700} />
    <rect width={W} height={H} fill="#000" opacity={0.12} />
    <TravelerProfile x={lerp(640, 660, t)} y={780} s={lerp(1.3, 1.38, t)} frame={frame} point={seg(frame, 10, 26)} rim={p.rim} />
    <Finish frame={frame} k={0.55} /></Svg>);
};
// 14 — he turns around (silhouette profile turns from the mountain to the trail)
export const S14: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration), p = pal("doubt", "warming", 0.6);
  const turn = seg(frame, 6, 22);
  return (<Svg><Landscape pal={p} cam={{ x: 520, y: 820, z: lerp(1.3, 1.36, t) }} frame={frame} fg={false} sunX={300} sunY={820} />
    <rect width={W} height={H} fill="#000" opacity={0.12} />
    <g transform={`translate(540 0) scale(${lerp(1, -1, turn)} 1) translate(-540 0)`}><ClimberProfile x={430} y={840} s={1.4} frame={frame} tilt={lerp(-10, 6, turn)} rim={p.rim} /></g>
    <Finish frame={frame} k={0.55} /></Svg>);
};
// 15a — the winding trail far below (looking down from his height)
export const S15a: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration), p = pal("doubt", "warming", 0.75);
  return (<Svg bg={p.far[1]}>
    <g transform={`translate(540 960) scale(${lerp(1.05, 1.15, t)}) translate(-540 -960)`}>
      <defs><linearGradient id="vg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={p.mist} /><stop offset="0.4" stopColor={p.far[0]} /><stop offset="1" stopColor={p.ridge} /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#vg)" />
      <path d="M560,1920 C300,1700 820,1560 560,1380 C360,1240 700,1140 560,1000 C460,900 640,840 560,760 C500,700 580,660 560,620" fill="none" stroke={p.rim} strokeWidth={26} strokeLinecap="round" opacity={0.75} strokeDasharray={`${seg(frame, 0, duration * 0.8) * 3400} 4000`} />
      {Array.from({ length: 30 }).map((_, i) => <circle key={i} cx={(i * 211) % W} cy={900 + ((i * 137) % 1000)} r={10 + (i % 4) * 4} fill={p.fg} opacity={0.5} />)}
      <rect x={0} y={560} width={W} height={260} fill={p.mist} opacity={0.35} />
    </g><Finish frame={frame} /></Svg>);
};
// 15b — footprints from every attempt
export const S15b: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration), p = pal("doubt", "warming", 0.8);
  return (<Svg bg="#4A4238">
    <g transform={`translate(540 960) scale(${lerp(1.0, 1.1, t)}) translate(-540 -960)`}>
      <rect width={W} height={H} fill="#5E5548" />
      {Array.from({ length: 140 }).map((_, i) => <circle key={i} cx={(i * 97) % W} cy={(i * 233) % H} r={3 + (i % 5)} fill="#3E372E" opacity={0.6} />)}
      {Array.from({ length: 16 }).map((_, i) => {
        const row = i % 4, step = Math.floor(i / 4);
        const x = 260 + row * 160 + (step % 2) * 60, y = 1700 - step * 360 - row * 40;
        return <g key={i} transform={`translate(${x} ${y}) rotate(${-12 + row * 6})`} opacity={0.35 + row * 0.18}>
          <path d="M-26,-60 C-34,-20 -30,30 -16,56 C0,70 18,60 22,30 C28,-10 20,-50 4,-66 C-8,-74 -20,-70 -26,-60 Z" fill="#2E2822" />
          {[-14, -4, 6].map((dx, k) => <line key={k} x1={dx - 6} y1={-40 + k * 24} x2={dx + 14} y2={-40 + k * 24} stroke="#5E5548" strokeWidth={4} />)}
        </g>;
      })}
      <rect width={W} height={H} fill={p.rim} opacity={0.12} />
    </g><Finish frame={frame} k={0.6} /></Svg>);
};
// 15c — the valley, now tiny, far below the clouds
export const S15c: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration), p = pal("doubt", "warming", 0.9);
  return (<Svg><Landscape pal={p} cam={{ x: 540, y: lerp(1500, 1460, t), z: lerp(1.0, 1.06, t) }} frame={frame} mountain={false} sunX={300} sunY={600} mistY={1300}>
    <path d="M-200,1600 C200,1560 600,1640 1300,1580 L1300,1700 L-200,1700 Z" fill={p.far[0]} />
    <path d="M100,1640 C300,1630 500,1660 700,1645" stroke="#9FC3D8" strokeWidth={6} fill="none" opacity={0.8} />
    {Array.from({ length: 14 }).map((_, i) => <rect key={i} x={380 + i * 9} y={1628 - (i % 3) * 3} width={5} height={6} fill="#F2D6A6" opacity={0.8} />)}
  </Landscape><Finish frame={frame} /></Svg>);
};
// 15d — his hands gripping rock, steady
const SKIN = "#D9A884";
export const S15d: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration), p = pal("doubt", "warming", 0.95);
  const grip = seg(frame, 2, 10);
  return (<Svg bg="#3A3440">
    <g transform={`translate(540 960) scale(${lerp(1.0, 1.08, t)}) translate(-540 -960)`}>
      <rect width={W} height={H} fill={p.mtn[1]} />
      <path d="M-100,1100 L300,1010 L620,1060 L1200,980 L1200,2000 L-100,2000 Z" fill={p.ridge} />
      <path d="M-100,1100 L300,1010 L620,1060 L1200,980" stroke={p.rim} strokeWidth={8} opacity={0.6} fill="none" />
      {[[330, 1030], [700, 1070]].map(([hx, hy], i) => (
        <g key={i} transform={`translate(${hx} ${hy + (1 - grip) * 30})`}>
          <rect x={-70} y={40} width={140} height={900} rx={60} fill="#A3462F" />
          <rect x={-74} y={30} width={148} height={46} rx={20} fill="#7A3324" />
          <ellipse cx={0} cy={10} rx={84} ry={58} fill={SKIN} />
          {[-50, -17, 17, 50].map((fx, k) => <path key={k} d={`M${fx},-20 L${fx},-58 Q${fx},-74 ${fx + 6},-74 L${fx + 6},-60`} fill="none" stroke={SKIN} strokeWidth={30} strokeLinecap="round" strokeLinejoin="round" />)}
          {[-50, -17, 17, 50].map((fx, k) => <path key={`n${k}`} d={`M${fx - 12},-40 L${fx + 12},-40`} stroke="#B07A5A" strokeWidth={3} />)}
          <path d="M-70,-10 Q0,-40 70,-10" stroke={p.rim} strokeWidth={5} fill="none" opacity={0.6} />
        </g>
      ))}
    </g><Finish frame={frame} /></Svg>);
};
// 15e — his legs, planted and steady
export const S15e: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration), p = pal("warming", "warm", 0.3);
  return (<Svg bg="#3A3440">
    <g transform={`translate(540 960) scale(${lerp(1.05, 1.12, t)}) translate(-540 -960)`}>
      <rect width={W} height={H} fill={p.mtn[0]} />
      <path d="M-100,1500 L1200,1340 L1200,2000 L-100,2000 Z" fill={p.ridge} />
      <path d="M-100,1500 L1200,1340" stroke={p.rim} strokeWidth={8} opacity={0.6} />
      {[[380, 1470, -4], [720, 1430, 5]].map(([lx, ly, r], i) => (
        <g key={i} transform={`translate(${lx} ${ly}) rotate(${r})`}>
          <rect x={-62} y={-1500} width={124} height={1440} rx={50} fill="#2E3442" />
          <path d="M-62,-1500 L-62,-80" stroke={p.rim} strokeWidth={6} opacity={0.5} />
          <path d="M-96,-90 C-96,-150 70,-150 80,-90 L150,-40 C176,-24 170,20 140,24 L-96,24 Z" fill="#3A2A22" />
          <path d="M-96,-90 C-96,-150 70,-150 80,-90 L150,-40" fill="none" stroke={p.rim} strokeWidth={5} opacity={0.5} />
          {[0, 1, 2].map((k) => <line key={k} x1={-30 + k * 26} y1={-118 + k * 10} x2={20 + k * 26} y2={-104 + k * 10} stroke="#C9A06A" strokeWidth={5} />)}
          <rect x={-100} y={14} width={256} height={24} rx={10} fill="#1E140C" />
        </g>
      ))}
      {Array.from({ length: 12 }).map((_, i) => <ellipse key={i} cx={120 + i * 80} cy={1500 - i * 12 + (i % 3) * 20} rx={14} ry={8} fill="#000" opacity={0.25} />)}
    </g><Finish frame={frame} /></Svg>);
};
// 16 — the mountain again: the same, but warmer light
export const S16: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration), p = pal("warming", "warm", 0.5);
  return (<Svg><Landscape pal={p} cam={{ x: 540, y: lerp(1000, 980, t), z: lerp(1.0, 1.07, t) }} frame={frame} trail={1} sunX={200} sunY={820}>
    <path d="M360,1720 C420,1680 560,1670 660,1690 L700,1760 L320,1760 Z" fill={p.ridge} />
    <Climber x={510} y={1540} s={0.4} pose={POSE.lookUp} frame={frame} sil={0.8} rim={p.rim} />
  </Landscape><Finish frame={frame} k={0.45} /></Svg>);
};
// 17 — his face, determined, lit warm ("But he had.")
export const S17: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration), p = PAL.warm;
  return (<Svg><Landscape pal={p} cam={{ x: 520, y: 780, z: lerp(1.3, 1.38, t) }} frame={frame} fg={false} sunX={820} sunY={800} />
    <rect width={W} height={H} fill="#000" opacity={0.08} />
    <ClimberProfile x={lerp(420, 440, t)} y={820} s={lerp(1.45, 1.55, t)} frame={frame} tilt={-4} rim="#FFD9A0" eye={1} />
    <Finish frame={frame} k={0.45} /></Svg>);
};
// 18 — he stands and tightens his backpack straps
export const S18: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration), p = PAL.warm;
  const up = seg(frame, 0, duration * 0.35), tug = Math.max(0, Math.sin(frame * 0.5)) * seg(frame, duration * 0.4, duration * 0.9);
  const pose = up < 1 ? mixPose(POSE.sit, POSE.stand, up) : { ...POSE.strap, armF: [40, 140 - tug * 20] as [number, number], armB: [34, 146 - tug * 18] as [number, number] };
  return (<Svg><Landscape pal={p} cam={{ x: 520, y: lerp(1340, 1300, t), z: lerp(1.7, 1.78, t) }} frame={frame} sunX={760} sunY={900}>
    <Rock x={420} y={1640} s={0.9} color={p.ridge} rim={p.rim} />
    <Climber x={480} y={lerp(1560, 1500, up)} s={0.95} pose={pose} frame={frame} sil={0.35} rim={p.rim} />
  </Landscape><Finish frame={frame} k={0.4} /></Svg>);
};
// 19 — climbing with confidence; a small stumble, a hand down, keeps going
export const S19: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = frame / duration, p = pal("warm", "gold", 0.25);
  const st = seg(frame, duration * 0.42, duration * 0.52) * (1 - seg(frame, duration * 0.56, duration * 0.68));
  const x = lerp(240, 720, t);
  const pose = st > 0 ? mixPose(climbPose(frame, 1.3), POSE.stumble, st) : climbPose(frame, 1.3);
  return (<Svg><Landscape pal={p} cam={{ x: lerp(420, 640, ease(t)), y: lerp(1020, 900, ease(t)), z: 1.32 }} frame={frame} fg={false} sunX={820} sunY={760}>
    <Slope color={p.fg} rim={p.rim} />
    <Climber x={x} y={onSlope(x) - 160 + st * 18} s={1.0} pose={pose} frame={frame} sil={0.4} rim={p.rim} />
  </Landscape><Finish frame={frame} k={0.4} /></Svg>);
};
// 20 — rising ridge, steady stride, the sky turning gold (camera tracks)
export const S20: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = frame / duration, p = pal("warm", "gold", 0.6);
  const x = lerp(200, 760, t);
  return (<Svg><Landscape pal={p} cam={{ x: lerp(380, 700, ease(t)), y: lerp(900, 800, ease(t)), z: 1.22 }} frame={frame} fg={false} sunX={900} sunY={700}>
    <Slope color={p.fg} rim={p.rim} x0={-400} y0={1700} x1={1500} y1={1000} />
    <Climber x={x} y={onSlope(x, -400, 1700, 1500, 1000) - 160} s={0.85} pose={climbPose(frame, 1.4)} frame={frame} sil={0.55} rim={p.rim} />
  </Landscape><Finish frame={frame} k={0.4} /></Svg>);
};
// 21 — the viewpoint ledge as the sun breaks over the far ranges (not the summit)
export const S21: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration), p = PAL.gold;
  const arrive = seg(frame, 0, duration * 0.55);
  const sunY = lerp(1220, 1040, t);
  return (<Svg><Landscape pal={p} cam={{ x: 520, y: lerp(1160, 1120, t), z: lerp(1.15, 1.22, t) }} frame={frame} mountain={false} sunX={760} sunY={sunY} mistY={1300}>
    <circle cx={760} cy={sunY} r={90} fill="#FFF4D0" opacity={0.95} />
    <path d="M-300,1500 L380,1500 C420,1490 460,1480 500,1500 L560,1560 L560,2600 L-300,2600 Z" fill={p.fg} />
    <path d="M-300,1500 L380,1500 C420,1490 460,1480 500,1500 L560,1560" stroke={p.rim} strokeWidth={6} opacity={0.7} fill="none" />
    <Climber x={lerp(140, 380, arrive)} y={1340} s={0.95} pose={arrive < 1 ? climbPose(frame, 1.2) : mixPose(POSE.stand, POSE.lookUp, seg(frame, duration * 0.6, duration * 0.9))} frame={frame} sil={0.75} rim={p.rim} />
  </Landscape><Finish frame={frame} k={0.35} /></Svg>);
};
// 22 — sunrise wide: his silhouette against the gold; final text from 55.6 s (drawn in the film overlay)
export const S22: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration), p = PAL.gold;
  return (<Svg><Landscape pal={p} cam={{ x: 540, y: lerp(950, 935, t), z: lerp(1.0, 1.05, t) }} frame={frame} mountain={false} sunX={700} sunY={1000} mistY={1300}>
    <circle cx={700} cy={1000} r={110} fill="#FFF4D0" opacity={0.95} />
    <path d="M-300,1560 L420,1560 C460,1550 500,1545 540,1560 L600,1620 L600,2600 L-300,2600 Z" fill={p.fg} />
    <Climber x={380} y={1430} s={0.8} pose={mixPose(POSE.stand, POSE.triumph, seg(frame, 10, 50) * 0.35)} frame={frame} sil={0.92} rim={p.rim} />
  </Landscape><Finish frame={frame} k={0.35} /></Svg>);
};
// 22b — wider sunrise for the final text (3.4 s): the ledge drops away, the sun high over the ranges
export const S22b: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration), p = PAL.gold;
  return (<Svg><Landscape pal={p} cam={{ x: 560, y: lerp(1150, 1120, t), z: lerp(0.92, 0.97, t) }} frame={frame} mountain={false} sunX={700} sunY={940} mistY={1300}>
    <circle cx={700} cy={940} r={120} fill="#FFF4D0" opacity={0.95} />
    <path d="M-300,1600 L420,1600 C460,1590 500,1585 540,1600 L600,1660 L600,2600 L-300,2600 Z" fill={p.fg} />
    <Climber x={380} y={1502} s={0.6} pose={mixPose(POSE.stand, POSE.triumph, 0.35)} frame={frame} sil={0.95} rim={p.rim} />
  </Landscape><Finish frame={frame} k={0.35} /></Svg>);
};
