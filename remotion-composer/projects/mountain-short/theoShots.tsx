import React from "react";
import { Landscape, PAL, blendPal, Mood, Vignette, Grain, Rain, WindStreaks, FogVeil, HeatHaze, W, H, INK, lerp, ease, seg } from "./world";
import { TheoPuppet, TheoPose, TravelerHead, TRAVELER_OUTFIT, InsertHand, TheoBackHead } from "./theo/rig";

// THE MOUNTAIN THAT DIDN'T MOVE (v2): Theo as the climber, the old traveler from the same rig. Pure SVG, (frame, duration) -> frame.
export type ShotProps = { frame: number; duration: number };
type Pal = ReturnType<typeof blendPal>;
const Svg: React.FC<{ children: React.ReactNode; bg?: string }> = ({ children, bg = "#000" }) => (
  <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} xmlns="http://www.w3.org/2000/svg" style={{ display: "block" }}><rect width={W} height={H} fill={bg} />{children}</svg>
);
// mood light on the flat-colored characters: a soft multiply tint + a rim of the mood's light color
export const Tint: React.FC<{ color: string; k: number }> = ({ color, k }) => <rect x={-2000} y={-2000} width={6000} height={6000} fill={color} opacity={k} style={{ mixBlendMode: "multiply" }} />;
const Finish: React.FC<{ frame: number; k?: number }> = ({ frame, k = 0.45 }) => <><Vignette k={k} /><Grain frame={frame} /></>;
export const MOOD_TINT: Record<string, [string, number]> = { dawn: ["#9AA6D0", 0.32], dusk: ["#8E78B0", 0.4], fog: ["#B8C0C8", 0.3], rain: ["#7E8EA6", 0.42], wind: ["#A0A6B6", 0.34], heat: ["#E8D2A6", 0.22],
  doubt: ["#8A92B4", 0.4], warming: ["#D8B0A0", 0.25], warm: ["#FFD6A6", 0.2], gold: ["#FFC886", 0.24] };

// ------------------------------------------------------------------ poses (TheoPuppet angles: from "down", + = forward)
export const P: Record<string, TheoPose> = {
  stand: { lean: 0, headTilt: 0, armF: [8, 10], armB: [-6, 8], legF: [6, -4], legB: [-6, -2] },
  lookUp: { lean: -4, headTilt: -16, headDY: -4, armF: [10, 12], armB: [-6, 10], legF: [6, -4], legB: [-6, -2] },
  climbA: { lean: 20, headTilt: -8, armF: [74, 36], armB: [-24, 30], legF: [56, -66], legB: [-14, -8], handF: "fist" },
  climbB: { lean: 20, headTilt: -8, armF: [-18, 30], armB: [66, 40], legF: [-10, -10], legB: [54, -68], handF: "fist" },
  trudge: { lean: 12, headTilt: 14, armF: [4, 8], armB: [-2, 8], legF: [16, -8], legB: [-14, -6] },
  slip: { lean: -18, headTilt: -10, armF: [112, 26], armB: [-74, 24], legF: [48, -4], legB: [-32, -42], handF: "open", armsBehindHead: true },   // flailing arm drawn behind the head (never across the face)
  kneel: { lean: 22, headTilt: 16, armF: [14, 8], armB: [6, 10], legF: [84, -96], legB: [6, -104] },
  sit: { lean: 6, headTilt: -14, headDY: -4, armF: [44, 44], armB: [34, 52], legF: [84, -86], legB: [80, -82] },
  sitSlump: { lean: 16, headTilt: 12, armF: [30, 40], armB: [24, 46], legF: [84, -86], legB: [80, -82] },
  strap: { lean: 0, headTilt: 6, armF: [26, 128], armB: [20, 134], legF: [6, -4], legB: [-6, -2], handF: "fist" },
  stumble: { lean: 30, headTilt: -4, armF: [92, -12], armB: [18, 40], legF: [34, -36], legB: [-22, -6], handF: "open" },
  viewpoint: { lean: -2, headTilt: -6, armF: [14, 18], armB: [-10, 16], legF: [10, -4], legB: [-10, -2] },
};
export const mixP = (a: TheoPose, b: TheoPose, t: number): TheoPose => {
  const l = (x = 0, y = 0) => lerp(x, y, t);
  const l2 = (x: [number, number] = [0, 0], y: [number, number] = [0, 0]): [number, number] => [l(x[0], y[0]), l(x[1], y[1])];
  return { lean: l(a.lean, b.lean), headTilt: l(a.headTilt, b.headTilt), headDX: l(a.headDX, b.headDX), headDY: l(a.headDY, b.headDY), armF: l2(a.armF, b.armF), armB: l2(a.armB, b.armB),
    legF: l2(a.legF, b.legF), legB: l2(a.legB, b.legB), handF: t < 0.5 ? a.handF : b.handF, propF: t < 0.5 ? a.propF : b.propF };
};
export const climbCycle = (frame: number, speed = 1): TheoPose => { const p = (frame * 0.075 * speed) % 2; const i = Math.floor(p); const k = ease(p - i); return i === 0 ? mixP(P.climbA, P.climbB, k) : mixP(P.climbB, P.climbA, k); };

// ------------------------------------------------------------------ props
export const RockSeat: React.FC<{ x: number; y: number; s?: number; pal: Pal }> = ({ x, y, s = 1, pal }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-230,120 C-240,20 -170,-60 -40,-70 C80,-76 200,-40 230,60 L240,140 L-240,140 Z" fill={pal.ridge} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    <path d="M-180,-20 C-120,-56 -40,-62 40,-58" stroke={pal.rim} strokeWidth={6} opacity={0.45} fill="none" />
    <path d="M-120,40 L-60,30 M40,20 L110,34" stroke={INK} strokeOpacity={0.3} strokeWidth={5} />
  </g>
);
export const Ground: React.FC<{ pal: Pal; y0: number; y1: number; x0?: number; x1?: number }> = ({ pal, y0, y1, x0 = -500, x1 = 1600 }) => (
  <g>
    <path d={`M${x0},${y0} L${x1},${y1} L${x1},3000 L${x0},3000 Z`} fill={pal.fg} stroke={INK} strokeWidth={6} />
    <path d={`M${x0},${y0} L${x1},${y1}`} stroke={pal.rim} strokeWidth={6} opacity={0.35} />
    {Array.from({ length: 10 }).map((_, i) => { const t = i / 9; return <ellipse key={i} cx={lerp(x0, x1, t) + 40} cy={lerp(y0, y1, t) + 40 + (i % 3) * 26} rx={34 + (i % 4) * 12} ry={13} fill="#000" opacity={0.2} />; })}
  </g>
);
export const slopeY = (x: number, x0: number, y0: number, x1: number, y1: number) => y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
// feet are ~158 px below the hip at s=1 when standing
export const FOOT = 158;

// ------------------------------------------------------------------ key stills for the user check
const Moody: React.FC<{ mood: Mood; to?: Mood; t?: number; cam: { x: number; y: number; z: number }; frame: number; fg?: boolean; mountain?: boolean; sunX?: number; sunY?: number; trail?: number;
  over?: React.ReactNode; children: React.ReactNode; weather?: React.ReactNode }> = ({ mood, to, t = 0, cam, frame, fg = false, mountain = true, sunX, sunY, trail, over, children, weather }) => {
  const pal = to ? blendPal(mood, to, t) : PAL[mood];
  const tint = MOOD_TINT[t > 0.5 && to ? to : mood];
  return (
    <Svg>
      <Landscape pal={pal} cam={cam} frame={frame} fg={fg} mountain={mountain} sunX={sunX} sunY={sunY} trail={trail}>{children}</Landscape>
      {weather}
      <g style={{ mixBlendMode: "multiply" }}><rect width={W} height={H} fill={tint[0]} opacity={tint[1] * 0.55} /></g>
      {over}
      <Finish frame={frame} />
    </Svg>
  );
};
export const KeySlip: React.FC<{ frame: number }> = ({ frame }) => {
  const pal = PAL.fog;
  const x = 520, y = slopeY(x, -500, 1700, 1600, 1160);
  return (<Moody mood="fog" cam={{ x: 560, y: 1150, z: 1.05 }} frame={frame} weather={<FogVeil frame={frame} k={0.6} />}>
    <Ground pal={pal} y0={1700} y1={1160} />
    <TheoPuppet x={x} y={y - FOOT * 1.9 + 40} s={1.9} rot={-6} pose={P.slip} expr="shock" frame={frame} lookX={4} lookY={-6} backpack gust={0.4} />
    {Array.from({ length: 6 }).map((_, i) => <circle key={i} cx={x + 60 - i * 30} cy={y + 20 + i * 24} r={12 - i} fill={pal.ridge} stroke={INK} strokeWidth={3} />)}
  </Moody>);
};
export const KeySit: React.FC<{ frame: number }> = ({ frame }) => {
  const pal = PAL.doubt;
  return (<Moody mood="doubt" cam={{ x: 540, y: 1000, z: 1.2 }} frame={frame} sunX={760} sunY={760}>
    <Ground pal={pal} y0={1720} y1={1640} />
    <RockSeat x={470} y={1560} s={1.25} pal={pal} />
    <TheoPuppet x={470} y={1474} s={1.75} pose={P.sit} expr="exhausted" frame={frame} lookX={8} lookY={-10} backpack gust={0.5} />
  </Moody>);
};
export const KeyTurn: React.FC<{ frame: number }> = ({ frame }) => {
  const pal = blendPal("doubt", "warming", 0.6);
  return (<Moody mood="doubt" to="warming" t={0.6} cam={{ x: 540, y: 900, z: 1.3 }} frame={frame} sunX={300} sunY={820}>
    <Ground pal={pal} y0={1760} y1={1700} />
    {/* medium close: he has just turned to look back down the trail (now facing left), wonder on his face */}
    <TheoPuppet x={560} y={1620} s={2.7} flip pose={{ ...P.stand, headTilt: 6 }} expr="relieved" frame={frame} lookX={8} lookY={6} backpack gust={0.5} />
  </Moody>);
};
export const KeyViewpoint: React.FC<{ frame: number }> = ({ frame }) => {
  const pal = PAL.gold;
  return (<Moody mood="gold" cam={{ x: 540, y: 1100, z: 1.05 }} frame={frame} mountain={false} sunX={760} sunY={1020}>
    <circle cx={760} cy={1020} r={100} fill="#FFF4D0" opacity={0.95} />
    <path d="M-400,1560 L560,1560 C620,1550 680,1556 720,1590 L780,1680 L780,3000 L-400,3000 Z" fill={pal.fg} stroke={INK} strokeWidth={6} />
    <path d="M-400,1560 L560,1560 C620,1550 680,1556 720,1590" stroke={pal.rim} strokeWidth={7} opacity={0.7} fill="none" />
    <TheoPuppet x={380} y={1560 - FOOT * 1.6} s={1.6} pose={P.viewpoint} expr="relieved" frame={frame} lookX={10} lookY={-2} backpack gust={0.8} />
  </Moody>);
};
export const KeyTraveler: React.FC<{ frame: number }> = ({ frame }) => {
  const pal = blendPal("doubt", "warming", 0.4);
  const point: TheoPose = { lean: 2, headTilt: 0, armF: [86, 4], armB: [-8, 14], legF: [6, -4], legB: [-6, -2], handF: "open", armsBehindHead: true };   // arm behind the beard, pointing back down the trail
  return (<Moody mood="doubt" to="warming" t={0.4} cam={{ x: 520, y: 960, z: 1.15 }} frame={frame} sunX={820} sunY={760}>
    <Ground pal={pal} y0={1780} y1={1720} />
    {/* medium shot, waist up: he faces Theo (left) and points back down the trail; staff in his other hand */}
    <line x1={760} y1={980} x2={800} y2={1900} stroke="#6B4E36" strokeWidth={22} strokeLinecap="round" />
    <TheoPuppet x={640} y={1640} s={2.6} flip pose={point} expr="smile" frame={frame} outfit={TRAVELER_OUTFIT} head={(f) => <TravelerHead frame={f} look={6} />} gust={0.5} />
  </Moody>);
};

// ================================================================== the full film (v2, Theo)
const tintFor = (mood: Mood, to?: Mood, t = 0) => MOOD_TINT[to && t > 0.5 ? to : mood];
export const Shot: React.FC<{ mood: Mood; to?: Mood; t?: number; cam: { x: number; y: number; z: number }; frame: number; mountain?: boolean; sunX?: number; sunY?: number; trail?: number; markers?: number[];
  weather?: React.ReactNode; children: React.ReactNode; vig?: number; fg?: boolean }> = ({ mood, to, t = 0, cam, frame, mountain = true, sunX, sunY, trail, markers, weather, children, vig = 0.45, fg = false }) => {
  const pal = to ? blendPal(mood, to, t) : PAL[mood];
  const tint = tintFor(mood, to, t);
  return (
    <Svg>
      <Landscape pal={pal} cam={cam} frame={frame} fg={fg} mountain={mountain} sunX={sunX} sunY={sunY} trail={trail} markers={markers}>{children}</Landscape>
      {weather}
      <g style={{ mixBlendMode: "multiply" }}><rect width={W} height={H} fill={tint[0]} opacity={tint[1] * 0.55} /></g>
      <Finish frame={frame} k={vig} />
    </Svg>
  );
};
export const walkCycle = (frame: number, base: TheoPose, speed = 1): TheoPose => {
  const s = Math.sin(frame * 0.22 * speed);
  return { ...base, legF: [(base.legF ?? [6, -4])[0] + 22 * s, (base.legF ?? [6, -4])[1] - 14 * Math.max(0, s)], legB: [(base.legB ?? [-6, -2])[0] - 22 * s, (base.legB ?? [-6, -2])[1] - 14 * Math.max(0, -s)],
    armF: [(base.armF ?? [8, 10])[0] - 14 * s, (base.armF ?? [8, 10])[1]], armB: [(base.armB ?? [-6, 8])[0] + 14 * s, (base.armB ?? [-6, 8])[1]] };
};
const pal = (m: Mood, to?: Mood, t = 0) => (to ? blendPal(m, to, t) : PAL[m]);
export const Theo: React.FC<{ x: number; y: number; s: number; pose: TheoPose; expr: any; frame: number; flip?: boolean; rot?: number; lookX?: number; lookY?: number; gust?: number; eyesClosed?: boolean }> =
  ({ x, y, s, pose, expr, frame, flip, rot, lookX = 8, lookY = 0, gust = 0.5, eyesClosed }) => (
  <TheoPuppet x={x} y={y} s={s} flip={flip} rot={rot} pose={pose} expr={expr} frame={frame} lookX={lookX} lookY={lookY} backpack gust={gust} eyesClosed={eyesClosed} />
);
export const Breath: React.FC<{ x: number; y: number; frame: number; on?: boolean }> = ({ x, y, frame, on = true }) => on ? (
  <g opacity={0.5 + 0.5 * Math.sin(frame * 0.12)}>{[0, 1].map((i) => <ellipse key={i} cx={x + i * 30 + (frame % 40) * 1.2} cy={y - i * 12} rx={22 + i * 10} ry={14 + i * 6} fill="#FFFFFF" opacity={0.22} />)}</g>) : null;
// over-the-shoulder: back of Theo's head + hoodie + backpack straps, large in the lower-left corner
export const OTS: React.FC<{ frame: number; x?: number; y?: number; s?: number }> = ({ frame, x = 300, y = 1520, s = 2.1 }) => (
  <g>
    <TheoBackHead x={x} y={y} s={s} frame={frame} />
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-150,150 C-140,200 -130,240 -128,262" stroke="#3E4A2E" strokeWidth={16} strokeLinecap="round" fill="none" />
      <path d="M150,150 C142,200 132,240 130,262" stroke="#3E4A2E" strokeWidth={16} strokeLinecap="round" fill="none" />
      <rect x={-120} y={170} width={240} height={110} rx={30} fill="#5A6B44" stroke={INK} strokeWidth={6} />
    </g>
  </g>
);

// 1 — low angle: the mountain towers; Theo, large in the foreground, looks up
export const T01: React.FC<ShotProps> = ({ frame, duration }) => { const t = ease(frame / duration);
  return (<Shot mood="dawn" cam={{ x: 560, y: lerp(820, 780, t), z: lerp(1.3, 1.38, t) }} frame={frame} sunX={180} sunY={900}>
    <Theo x={lerp(600, 610, t)} y={1250} s={2.0} pose={mixP(P.stand, P.lookUp, seg(frame, 8, 30))} expr={frame > 26 ? "determined" : "neutral"} frame={frame} lookX={8} lookY={-10} />
    <Breath x={790} y={640} frame={frame} on={frame > 30} />
  </Shot>); };
// 2 — over the shoulder: the trail ahead climbs into the mountain
export const T02: React.FC<ShotProps> = ({ frame, duration }) => { const t = ease(frame / duration);
  return (<Shot mood="dawn" cam={{ x: lerp(620, 600, t), y: lerp(1080, 1040, t), z: lerp(1.45, 1.55, t) }} frame={frame} sunX={180} sunY={900} trail={0.8} fg>
    <g transform={`translate(${lerp(0, -10, t)} 0)`}><OTS frame={frame} x={330} y={1380} s={1.7} /></g>
  </Shot>); };
// 3 — evening: he trudges back down, head low
export const T03: React.FC<ShotProps> = ({ frame, duration }) => { const t = frame / duration, p = pal("dusk");
  const x = lerp(700, 470, t);
  return (<Shot mood="dusk" cam={{ x: lerp(560, 520, ease(t)), y: 1060, z: 1.15 }} frame={frame} sunX={900} sunY={1050}>
    <Ground pal={p} y0={1640} y1={1840} />
    <Theo x={x} y={slopeY(x, -500, 1640, 1600, 1840) - FOOT * 1.6} s={1.6} flip pose={walkCycle(frame, P.trudge, 0.7)} expr="sad" frame={frame} lookX={4} lookY={10} />
  </Shot>); };
// 4 — fog: climbing, then a slip on wet rock
export const T04: React.FC<ShotProps> = ({ frame, duration }) => { const t = frame / duration, p = pal("fog");
  const sl = seg(frame, duration * 0.6, duration * 0.74);
  const x = lerp(400, 560, Math.min(1, t / 0.6)) - sl * 50;
  const y = slopeY(x, -500, 1700, 1600, 1160);
  return (<Shot mood="fog" cam={{ x: 560, y: lerp(1170, 1130, ease(t)), z: 1.05 }} frame={frame} weather={<FogVeil frame={frame} k={0.6} />} markers={[900]}>
    <Ground pal={p} y0={1700} y1={1160} />
    <Theo x={x} y={y - FOOT * 1.9 + 40 + sl * 30} s={1.9} rot={-6 * sl} pose={sl > 0 ? mixP(climbCycle(frame), P.slip, sl) : climbCycle(frame)} expr={sl > 0.3 ? "shock" : "determined"} frame={frame} lookX={6} lookY={-6} />
    {sl > 0.2 && Array.from({ length: 6 }).map((_, i) => <circle key={i} cx={x + 60 - i * 30} cy={y + 20 + sl * i * 30} r={12 - i} fill={p.ridge} stroke={INK} strokeWidth={3} />)}
  </Shot>); };
// 5 — rain: bent into the slope, a low marker just past the trailhead; he stops
export const T05: React.FC<ShotProps> = ({ frame, duration }) => { const t = frame / duration, p = pal("rain");
  const stop = seg(frame, duration * 0.65, duration * 0.8);
  const x = lerp(300, 470, Math.min(1, t / 0.65));
  return (<Shot mood="rain" cam={{ x: 540, y: 1120, z: 1.08 }} frame={frame} weather={<Rain frame={frame} />}>
    <Ground pal={p} y0={1760} y1={1480} />
    <g transform={`translate(760 ${slopeY(760, -500, 1760, 1600, 1480)})`}><line x1={0} y1={0} x2={0} y2={-150} stroke={INK} strokeWidth={10} /><path d="M0,-150 L74,-130 L0,-110 Z" fill="#9FB4C8" stroke={INK} strokeWidth={5} /></g>
    <Theo x={x} y={slopeY(x, -500, 1760, 1600, 1480) - FOOT * 1.8} s={1.8} pose={stop > 0 ? mixP(walkCycle(frame, { ...P.trudge, lean: 24 }, 0.55), { ...P.trudge, lean: 10, headTilt: 22 }, stop) : walkCycle(frame, { ...P.trudge, lean: 24 }, 0.55)}
      expr="exhausted" frame={frame} lookX={6} lookY={6} gust={0.8} />
  </Shot>); };
// 6 — wind: he falls to his knees
export const T06: React.FC<ShotProps> = ({ frame, duration }) => { const t = frame / duration, p = pal("wind");
  const k = seg(frame, 2, duration * 0.55);
  return (<Shot mood="wind" cam={{ x: 520, y: lerp(1320, 1300, t), z: 1.2 }} frame={frame} weather={<WindStreaks frame={frame} />}>
    <Ground pal={p} y0={1720} y1={1700} />
    <Theo x={470} y={1720 - FOOT * 2.0 + k * 110} s={2.0} pose={mixP(P.trudge, P.kneel, k)} expr="sad" frame={frame} lookX={4} lookY={10} gust={1} />
  </Shot>); };
// 7 — heat: he turns back
export const T07: React.FC<ShotProps> = ({ frame, duration }) => { const t = frame / duration, p = pal("heat");
  const turn = seg(frame, 0, duration * 0.4);
  const x = lerp(560, 470, seg(frame, duration * 0.4, duration));
  return (<Shot mood="heat" cam={{ x: 540, y: 1350, z: 1.12 }} frame={frame} sunX={700} sunY={500} weather={<HeatHaze frame={frame} />}>
    <Ground pal={p} y0={1720} y1={1700} />
    <g transform={`translate(${x} ${1720 - FOOT * 1.8}) scale(${lerp(1, -1, turn)} 1)`}><Theo x={0} y={0} s={1.8} pose={walkCycle(frame, P.trudge, 0.6)} expr="exhausted" frame={frame} lookX={4} lookY={8} /></g>
  </Shot>); };
// 8 — the trail with flags at different heights; Theo, head down, at the bottom
export const T08: React.FC<ShotProps> = ({ frame, duration }) => { const t = ease(frame / duration), p = pal("doubt");
  return (<Shot mood="doubt" cam={{ x: 600, y: lerp(980, 945, t), z: lerp(1.35, 1.42, t) }} frame={frame} trail={1} markers={[880, 1240, 1480, 1080]}>
    <Ground pal={p} y0={1760} y1={1720} />
    <Theo x={720} y={1740 - FOOT * 1.05} s={1.05} pose={{ ...P.trudge, headTilt: 22 }} expr="sad" frame={frame} lookX={4} lookY={10} />
  </Shot>); };
// 9 — he sits on a rock, exhausted, and looks up
export const T09: React.FC<ShotProps> = ({ frame, duration }) => { const t = ease(frame / duration), p = pal("doubt");
  return (<Shot mood="doubt" cam={{ x: 540, y: lerp(1010, 990, t), z: lerp(1.18, 1.24, t) }} frame={frame} sunX={760} sunY={760}>
    <Ground pal={p} y0={1720} y1={1640} />
    <RockSeat x={470} y={1540} s={1.25} pal={p} />
    <Theo x={470} y={1454} s={1.75} pose={mixP(P.sitSlump, P.sit, seg(frame, 10, 34))} expr="exhausted" frame={frame} lookX={8} lookY={-10} />
    <Breath x={640} y={950} frame={frame} />
  </Shot>); };
// 10 — close-up: "Why won't you get any easier?"
export const T10: React.FC<ShotProps> = ({ frame, duration }) => { const t = ease(frame / duration);
  return (<Shot mood="doubt" cam={{ x: 600, y: 700, z: lerp(1.5, 1.58, t) }} frame={frame} sunX={760} sunY={700} vig={0.55}>
    <Theo x={lerp(520, 532, t)} y={1170} s={2.2} pose={{ ...P.sit, headTilt: -18 }} expr={frame > 20 ? "overwhelmed" : "anxious"} frame={frame} lookX={8} lookY={-12} gust={0.6} />
  </Shot>); };
// 11 — wide and quiet: the rock, the boy, the silent mountain
export const T11: React.FC<ShotProps> = ({ frame, duration }) => { const t = ease(frame / duration), p = pal("doubt");
  return (<Shot mood="doubt" cam={{ x: 460, y: lerp(945, 930, t), z: lerp(1.05, 1.09, t) }} frame={frame} weather={<WindStreaks frame={frame} k={0.4} />} vig={0.6}>
    <Ground pal={p} y0={1760} y1={1740} />
    <RockSeat x={300} y={1660} s={0.75} pal={p} />
    <Theo x={300} y={1608} s={1.05} pose={P.sitSlump} expr="exhausted" frame={frame} lookX={6} lookY={8} />
  </Shot>); };
// 12 — the old traveler walks in and stops beside him
const TRAV = (f: number, talk = 0) => <TravelerHead frame={f} talk={talk} look={-2} />;
export const T12: React.FC<ShotProps> = ({ frame, duration }) => { const t = frame / duration, p = pal("doubt", "warming", 0.2);
  const arrive = seg(frame, 0, duration * 0.7);
  const walking = arrive < 1;
  const tx = lerp(1060, 760, arrive);
  return (<Shot mood="doubt" to="warming" t={0.2} cam={{ x: 600, y: 1410, z: lerp(1.08, 1.12, ease(t)) }} frame={frame}>
    <Ground pal={p} y0={1760} y1={1740} />
    <RockSeat x={340} y={1610} s={1.0} pal={p} />
    <Theo x={340} y={1540} s={1.4} pose={mixP(P.sitSlump, { ...P.sit, headTilt: -4 }, seg(frame, duration * 0.6, duration))} expr="exhausted" frame={frame} lookX={10} lookY={0} />
    <TheoPuppet x={tx} y={1750 - FOOT * 1.55} s={1.55} flip pose={walking ? walkCycle(frame, { ...P.stand, propF: "staff", armF: [26, 0] }, 0.6) : { ...P.stand, propF: "staff", armF: [26, 0] }} expr="smile" frame={frame}
      outfit={TRAVELER_OUTFIT} head={(f) => TRAV(f)} gust={0.4} />
  </Shot>); };
// 13 — traveler medium shot: "Look back." He points down the trail.
export const T13: React.FC<ShotProps> = ({ frame, duration }) => { const t = ease(frame / duration);
  const pt = seg(frame, 8, 20);
  const talk = frame > 14 && frame < 34 ? 0.5 + 0.5 * Math.sin(frame * 0.8) : 0;
  const pose: TheoPose = { lean: 2, headTilt: 0, armF: [lerp(14, 86, pt), lerp(10, 4, pt)], armB: [-8, 14], legF: [6, -4], legB: [-6, -2], handF: "open", armsBehindHead: true };
  return (<Shot mood="doubt" to="warming" t={0.45} cam={{ x: 520, y: 960, z: lerp(1.15, 1.22, t) }} frame={frame} sunX={820} sunY={760}>
    <line x1={760} y1={980} x2={800} y2={1900} stroke="#6B4E36" strokeWidth={22} strokeLinecap="round" />
    <TheoPuppet x={640} y={1640} s={2.6} flip pose={pose} expr="smile" frame={frame} outfit={TRAVELER_OUTFIT} head={(f) => TRAV(f, talk)} gust={0.5} />
  </Shot>); };
// 14 — Theo turns to look back: his face turns from the mountain to the trail, shock melting into wonder
export const T14: React.FC<ShotProps> = ({ frame, duration }) => { const t = ease(frame / duration);
  const turn = seg(frame, 4, 16);
  return (<Shot mood="doubt" to="warming" t={lerp(0.55, 0.7, t)} cam={{ x: 540, y: 900, z: lerp(1.28, 1.35, t) }} frame={frame} sunX={300} sunY={820}>
    <g transform={`translate(560 0) scale(${lerp(1, -1, turn)} 1) translate(-560 0)`}>
      <Theo x={560} y={1600} s={2.7} pose={{ ...P.stand, headTilt: lerp(-10, 6, turn) }} expr={turn < 1 ? "shock" : frame > 26 ? "relieved" : "shock"} frame={frame} lookX={8} lookY={4} />
    </g>
  </Shot>); };
// 15d — his hands gripping rock (Theo's yellow sleeves)
export const T15d: React.FC<ShotProps> = ({ frame, duration }) => { const t = ease(frame / duration), p = pal("doubt", "warming", 0.9);
  const grip = seg(frame, 2, 10);
  return (<Svg bg="#3A3440"><g transform={`translate(540 960) scale(${lerp(1.0, 1.08, t)}) translate(-540 -960)`}>
    <rect width={W} height={H} fill={p.mtn[1]} />
    <path d="M-100,1060 L320,980 L640,1030 L1200,950 L1200,2000 L-100,2000 Z" fill={p.ridge} stroke={INK} strokeWidth={8} />
    <path d="M-100,1060 L320,980 L640,1030 L1200,950" stroke={p.rim} strokeWidth={8} opacity={0.6} fill="none" />
    {[[330, 1000, -10], [700, 1040, 10]].map(([hx, hy, r], i) => (
      <g key={i} transform={`translate(0 ${(1 - grip) * 30})`}>
        <rect x={hx - 66} y={hy + 30} width={132} height={900} rx={56} fill="#E8B23A" stroke={INK} strokeWidth={8} />
        <rect x={hx - 70} y={hy + 24} width={140} height={44} rx={18} fill="#C9922A" stroke={INK} strokeWidth={6} />
        <InsertHand x={hx} y={hy} s={1.15} r={180 + (r as number)} grip="curl" />
      </g>
    ))}
  </g><g style={{ mixBlendMode: "multiply" }}><rect width={W} height={H} fill="#D8B0A0" opacity={0.15} /></g><Finish frame={frame} /></Svg>); };
// 15e — his feet planted on the slope (Theo's white sneakers, gray pants)
export const T15e: React.FC<ShotProps> = ({ frame, duration }) => { const t = ease(frame / duration), p = pal("warming", "warm", 0.3);
  return (<Svg bg="#3A3440"><g transform={`translate(540 960) scale(${lerp(1.05, 1.12, t)}) translate(-540 -960)`}>
    <rect width={W} height={H} fill={p.mtn[0]} />
    <path d="M-100,1500 L1200,1340 L1200,2000 L-100,2000 Z" fill={p.ridge} stroke={INK} strokeWidth={8} />
    {[[380, 1470, -4], [720, 1430, 5]].map(([lx, ly, r], i) => (
      <g key={i} transform={`translate(${lx} ${ly}) rotate(${r})`}>
        <rect x={-64} y={-1500} width={128} height={1440} rx={54} fill={i ? "#4A4D57" : "#3C3F48"} stroke={INK} strokeWidth={8} />
        <ellipse cx={30} cy={-30} rx={130} ry={56} fill="#FFFFFF" stroke={INK} strokeWidth={8} />
        <path d="M-90,-6 L150,-6" stroke="#E0806A" strokeWidth={10} />
      </g>
    ))}
  </g><Finish frame={frame} /></Svg>); };
// 16 — over the shoulder at the mountain again: the same mountain, warmer light
export const T16: React.FC<ShotProps> = ({ frame, duration }) => { const t = ease(frame / duration);
  return (<Shot mood="warming" to="warm" t={0.5} cam={{ x: 520, y: lerp(980, 950, t), z: lerp(1.12, 1.2, t) }} frame={frame} sunX={200} sunY={820} trail={1} fg>
    <OTS frame={frame} x={760} y={1440} s={1.8} />
  </Shot>); };
// 17 — "But he had." his face, determined, lit warm
export const T17: React.FC<ShotProps> = ({ frame, duration }) => { const t = ease(frame / duration);
  return (<Shot mood="warm" cam={{ x: 540, y: 860, z: lerp(1.3, 1.38, t) }} frame={frame} sunX={820} sunY={800} vig={0.4}>
    <Theo x={lerp(560, 572, t)} y={1620} s={2.8} pose={{ ...P.stand, headTilt: -6 }} expr="determined" frame={frame} lookX={8} lookY={-4} gust={0.6} />
  </Shot>); };
// 18 — he stands and tightens his backpack straps
export const T18: React.FC<ShotProps> = ({ frame, duration }) => { const t = ease(frame / duration), p = pal("warm");
  const up = seg(frame, 0, duration * 0.35);
  const tug = Math.max(0, Math.sin(frame * 0.5)) * seg(frame, duration * 0.4, duration * 0.9);
  const pose = up < 1 ? mixP(P.sit, P.stand, up) : { ...P.strap, armF: [26, 128 - tug * 18] as [number, number], armB: [20, 134 - tug * 16] as [number, number] };
  return (<Shot mood="warm" cam={{ x: 540, y: lerp(1050, 1020, t), z: lerp(1.15, 1.2, t) }} frame={frame} sunX={760} sunY={900}>
    <Ground pal={p} y0={1720} y1={1690} />
    <RockSeat x={300} y={1600} s={1.0} pal={p} />
    <Theo x={lerp(330, 470, up)} y={lerp(1530, 1710 - FOOT * 1.8, up)} s={1.8} pose={pose} expr="determined" frame={frame} lookX={8} lookY={0} />
  </Shot>); };
// 19 — climbing with confidence; a small stumble, a hand down, keeps going
export const T19: React.FC<ShotProps> = ({ frame, duration }) => { const t = frame / duration, p = pal("warm", "gold", 0.25);
  const st = seg(frame, duration * 0.42, duration * 0.5) * (1 - seg(frame, duration * 0.55, duration * 0.66));
  const x = lerp(260, 700, t);
  const y = slopeY(x, -500, 1760, 1600, 1220);
  return (<Shot mood="warm" to="gold" t={0.25} cam={{ x: lerp(460, 640, ease(t)), y: lerp(1160, 1060, ease(t)), z: 1.05 }} frame={frame} sunX={820} sunY={760}>
    <Ground pal={p} y0={1760} y1={1220} />
    <Theo x={x} y={y - FOOT * 1.8 + 40 + st * 24} s={1.8} pose={st > 0 ? mixP(climbCycle(frame, 1.3), P.stumble, st) : climbCycle(frame, 1.3)} expr={st > 0.4 ? "anxious" : "determined"} frame={frame} lookX={8} lookY={-4} />
  </Shot>); };
// 20 — low angle: he climbs up and past us against a gold sky
export const T20: React.FC<ShotProps> = ({ frame, duration }) => { const t = frame / duration, p = pal("warm", "gold", 0.6);
  const x = lerp(240, 760, t);
  return (<Shot mood="warm" to="gold" t={0.6} cam={{ x: 540, y: lerp(820, 780, ease(t)), z: 1.18 }} frame={frame} mountain={false} sunX={900} sunY={700}>
    <path d={`M-500,1900 L1700,1300 L1700,3000 L-500,3000 Z`} fill={p.fg} stroke={INK} strokeWidth={8} />
    <Theo x={x} y={slopeY(x, -500, 1900, 1700, 1300) - FOOT * 2.3 + 50} s={2.3} pose={climbCycle(frame, 1.4)} expr="determined" frame={frame} lookX={10} lookY={-6} gust={0.8} />
  </Shot>); };
// 21 — the viewpoint ledge as the sun breaks over the far ranges (not the summit)
export const T21: React.FC<ShotProps> = ({ frame, duration }) => { const t = ease(frame / duration), p = PAL.gold;
  const arrive = seg(frame, 0, duration * 0.55);
  const sunY = lerp(1240, 1040, t);
  return (<Shot mood="gold" cam={{ x: 540, y: lerp(1140, 1110, t), z: 1.05 }} frame={frame} mountain={false} sunX={760} sunY={sunY}>
    <circle cx={760} cy={sunY} r={100} fill="#FFF4D0" opacity={0.95} />
    <path d="M-400,1560 L560,1560 C620,1550 680,1556 720,1590 L780,1680 L780,3000 L-400,3000 Z" fill={p.fg} stroke={INK} strokeWidth={6} />
    <Theo x={lerp(120, 380, arrive)} y={1560 - FOOT * 1.6} s={1.6} pose={arrive < 1 ? walkCycle(frame, { ...P.stand, lean: 8 }, 0.8) : mixP(P.stand, P.viewpoint, seg(frame, duration * 0.6, duration * 0.8))}
      expr={arrive < 1 ? "determined" : "relieved"} frame={frame} lookX={10} lookY={-2} gust={0.8} />
  </Shot>); };
// 22 — at the viewpoint: medium shot, wind in his hoodie, the sunrise on his face
export const T22: React.FC<ShotProps> = ({ frame, duration }) => { const t = ease(frame / duration), p = PAL.gold;
  return (<Shot mood="gold" cam={{ x: 520, y: lerp(1060, 1040, t), z: lerp(1.15, 1.2, t) }} frame={frame} mountain={false} sunX={800} sunY={1000}>
    <circle cx={800} cy={1000} r={110} fill="#FFF4D0" opacity={0.95} />
    <path d="M-400,1600 L620,1600 C680,1590 740,1596 780,1630 L840,1720 L840,3000 L-400,3000 Z" fill={p.fg} stroke={INK} strokeWidth={6} />
    <Theo x={400} y={1600 - FOOT * 1.9} s={1.9} pose={P.viewpoint} expr={frame > 20 ? "smile" : "relieved"} frame={frame} lookX={10} lookY={-2} gust={1} />
  </Shot>); };
// 22b — wide sunrise for the final text: Theo smaller on the ledge
export const T22b: React.FC<ShotProps> = ({ frame, duration }) => { const t = ease(frame / duration), p = PAL.gold;
  return (<Shot mood="gold" cam={{ x: 560, y: lerp(1040, 1020, t), z: lerp(0.95, 1.0, t) }} frame={frame} mountain={false} sunX={700} sunY={940} vig={0.35}>
    <circle cx={700} cy={940} r={120} fill="#FFF4D0" opacity={0.95} />
    <path d="M-300,1600 L420,1600 C460,1590 500,1585 540,1600 L600,1660 L600,3000 L-300,3000 Z" fill={p.fg} />
    <Theo x={330} y={1600 - FOOT * 0.6} s={0.6} pose={P.viewpoint} expr="smile" frame={frame} lookX={10} lookY={-2} gust={1} />
  </Shot>); };
