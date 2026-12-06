import React from "react";
import { useCurrentFrame } from "remotion";
import { Landscape, PAL, blendPal, Mood, Vignette, Grain, W, H, INK, lerp, ease, seg } from "./world";
import { TheoPuppet, TheoPose, InsertHand, TravelerHead, TRAVELER_OUTFIT } from "./theo/rig";
import { C, Limb, SW } from "./theo/art";
import { Shot, P, mixP, RockSeat, Ground, slopeY, FOOT, climbCycle } from "./theoShots";

// v3 fixes: natural arms (IK to real targets), feet on the ground, cutaways for slips/falls, emotion map, kinder traveler.
export type ShotProps = { frame: number; duration: number };
const UPPER = 80, FORE = 74;
const R = Math.PI / 180;
// 2-link arm IK in TheoPuppet space. target = point in hip space; lean = torso lean (deg). Elbow bends down/back (natural).
export const armTo = (front: boolean, target: [number, number], lean: number, elbowOut = 1): [number, number] => {
  const S: [number, number] = front ? [22, -172] : [-14, -170];
  const c = Math.cos(-lean * R), s = Math.sin(-lean * R);
  const T: [number, number] = [target[0] * c - target[1] * s, target[0] * s + target[1] * c];   // into torso space
  const dx = T[0] - S[0], dy = T[1] - S[1];
  const d = Math.min(UPPER + FORE - 1, Math.max(20, Math.hypot(dx, dy)));
  const a = Math.atan2(dx, dy) / R;
  const b = Math.acos((UPPER * UPPER + d * d - FORE * FORE) / (2 * UPPER * d)) / R;
  const up = a - b * elbowOut;
  const E: [number, number] = [S[0] + Math.sin(up * R) * UPPER, S[1] + Math.cos(up * R) * UPPER];
  const fore = Math.atan2(T[0] - E[0], T[1] - E[1]) / R;
  return [up, fore - up];
};
// knee position (hip space) for a leg pose
const knee = (front: boolean, leg: [number, number]): [number, number] => { const h: [number, number] = front ? [14, -6] : [-14, -6]; return [h[0] + Math.sin(leg[0] * R) * 80, h[1] + Math.cos(leg[0] * R) * 80]; };
// lowest foot (hip space) for a pose -> place the hip so the feet touch groundY
export const footDrop = (pose: TheoPose): number => {
  const f = (h: [number, number], l: [number, number]) => { const k: [number, number] = [h[0] + Math.sin(l[0] * R) * 80, h[1] + Math.cos(l[0] * R) * 80]; return k[1] + Math.cos((l[0] + l[1]) * R) * 78; };
  return Math.max(f([14, -6], pose.legF ?? [6, -4]), f([-14, -6], pose.legB ?? [-6, -2])) + 20;
};
const Svg: React.FC<{ children: React.ReactNode; bg?: string }> = ({ children, bg = "#000" }) => (
  <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} xmlns="http://www.w3.org/2000/svg" style={{ display: "block" }}><rect width={W} height={H} fill={bg} />{children}</svg>
);
const Fin: React.FC<{ frame: number; k?: number; tint?: [string, number] }> = ({ frame, k = 0.45, tint }) => (
  <>{tint && <g style={{ mixBlendMode: "multiply" }}><rect width={W} height={H} fill={tint[0]} opacity={tint[1]} /></g>}<Vignette k={k} /><Grain frame={frame} /></>
);
const shake = (frame: number, at: number, len = 8, amp = 18) => { const k = frame >= at && frame < at + len ? (1 - (frame - at) / len) : 0; return [Math.sin(frame * 3.1) * amp * k, Math.cos(frame * 2.3) * amp * k]; };
const Dust: React.FC<{ x: number; y: number; t: number; n?: number; spread?: number; color?: string }> = ({ x, y, t, n = 7, spread = 1, color = "#C9B8A0" }) => t <= 0 || t >= 1 ? null : (
  <g opacity={1 - t}>{Array.from({ length: n }).map((_, i) => { const a = (i / n) * Math.PI - Math.PI; const r = (30 + i * 8) * spread * ease(t);
    return <circle key={i} cx={x + Math.cos(a) * r * 2.2} cy={y + Math.sin(a) * r * 0.9} r={18 + i * 3 + t * 30} fill={color} opacity={0.55} />; })}</g>
);
const Gravel: React.FC<{ pal: ReturnType<typeof blendPal>; y: number; slope?: number }> = ({ pal, y, slope = 0 }) => (
  <g>
    <path d={`M-200,${y + slope * 200} L1300,${y - slope * 300} L1300,2200 L-200,2200 Z`} fill={pal.fg} stroke={INK} strokeWidth={8} />
    {Array.from({ length: 60 }).map((_, i) => <ellipse key={i} cx={(i * 157) % 1200} cy={y + 60 + ((i * 97) % 700)} rx={10 + (i % 4) * 6} ry={7 + (i % 3) * 3} fill={pal.ridge} stroke={INK} strokeWidth={3} opacity={0.9} />)}
  </g>
);

// ------------------------------------------------------------------ cutaways
// boot sliding on wet gravel (fog), pebbles + dust, quick shake
export const CutBootSlide: React.FC<ShotProps & { mood?: Mood }> = ({ frame, duration, mood = "fog" }) => {
  const p = PAL[mood]; const t = frame / duration;
  const slide = ease(seg(frame, 2, duration * 0.7));
  const [sx, sy] = shake(frame, 4, 8, 16);
  return (<Svg bg={p.mtn[1]}><g transform={`translate(${sx} ${sy}) translate(540 960) scale(${lerp(1.05, 1.12, t)}) translate(-540 -960)`}>
    <rect width={W} height={H} fill={p.mtn[0]} />
    <Gravel pal={p} y={1180} slope={0.18} />
    <g transform={`translate(${lerp(760, 460, slide)} ${lerp(1080, 1190, slide)}) rotate(${lerp(-18, 6, slide)}) scale(1.5)`}>
      <path d="M-60,-700 L60,-700 L70,-40 L-60,-40 Z" fill={C.pants} stroke={INK} strokeWidth={7} />
      <path d="M-90,-60 C-90,-120 80,-120 110,-60 L200,-20 C230,0 220,40 190,44 L-90,44 Z" fill="#FFFFFF" stroke={INK} strokeWidth={7} />
      <path d="M-90,30 L200,30" stroke="#C9C6BE" strokeWidth={10} />
      {[0, 1, 2].map((k) => <line key={k} x1={-20 + k * 30} y1={-96 + k * 8} x2={30 + k * 30} y2={-84 + k * 8} stroke="#C9C6BE" strokeWidth={6} />)}
    </g>
    {Array.from({ length: 9 }).map((_, i) => <circle key={i} cx={lerp(700, 300 - i * 30, slide) + i * 18} cy={1200 + i * 30 * slide + (i % 3) * 20} r={14 - i} fill={p.ridge} stroke={INK} strokeWidth={3} />)}
    <Dust x={620} y={1190} t={seg(frame, 3, duration)} spread={1.4} color={p.mist} />
  </g><Fin frame={frame} tint={["#B8C0C8", 0.15]} /></Svg>);
};
// his hand slaps onto the rock and grips (yellow sleeve)
export const CutHandGrab: React.FC<ShotProps & { mood?: Mood }> = ({ frame, duration, mood = "fog" }) => {
  const p = PAL[mood]; const t = frame / duration;
  const hit = seg(frame, 0, 6);
  const [sx, sy] = shake(frame, 6, 7, 12);
  return (<Svg bg={p.mtn[1]}><g transform={`translate(${sx} ${sy}) translate(540 960) scale(${lerp(1.0, 1.08, t)}) translate(-540 -960)`}>
    <rect width={W} height={H} fill={p.mtn[0]} />
    <path d="M-100,1050 L360,970 L700,1020 L1200,940 L1200,2100 L-100,2100 Z" fill={p.ridge} stroke={INK} strokeWidth={10} />
    <path d="M-100,1050 L360,970 L700,1020 L1200,940" stroke={p.rim} strokeWidth={8} opacity={0.5} fill="none" />
    <g transform={`translate(${lerp(300, 520, hit)} ${lerp(1500, 1010, hit)}) scale(1.8)`}>
      <rect x={-62} y={40} width={124} height={1000} rx={54} fill={C.hoodie} stroke={INK} strokeWidth={7} />
      <rect x={-64} y={34} width={128} height={24} rx={10} fill={C.hoodieShade} stroke={INK} strokeWidth={5} />
      <InsertHand x={0} y={0} s={1.2} r={180} grip={hit < 1 ? "flat" : "curl"} />
    </g>
    <Dust x={520} y={990} t={seg(frame, 6, duration)} n={6} color={p.mist} />
  </g><Fin frame={frame} tint={["#B8C0C8", 0.15]} /></Svg>);
};
// knees hit the ground (wind), dust puff, shake
export const CutKnees: React.FC<ShotProps & { mood?: Mood }> = ({ frame, duration, mood = "wind" }) => {
  const p = PAL[mood]; const t = frame / duration;
  const drop = ease(seg(frame, 0, 7));
  const [sx, sy] = shake(frame, 7, 9, 22);
  return (<Svg bg={p.mtn[1]}><g transform={`translate(${sx} ${sy}) translate(540 960) scale(${lerp(0.92, 0.97, t)}) translate(-360 -520)`}>
    <rect x={-1000} y={-1500} width={3000} height={4000} fill={p.mtn[0]} />
    <Gravel pal={p} y={1260} />
    {[0, 1].map((i) => {
      const kx = 520 + i * 70, ky = lerp(1000, 1250, drop);
      return (
        <g key={i} transform={`translate(${kx} ${ky})`}>
          {/* torso above the hips: yellow hoodie + backpack (head out of frame) */}
          {i === 1 && <g>
            <rect x={-420} y={-1500} width={170} height={360} rx={50} fill="#5A6B44" stroke={INK} strokeWidth={8} transform="rotate(14 -330 -1300)" />
            <path d="M-300,-1700 C-330,-1300 -260,-900 -170,-640 L60,-700 C30,-1000 0,-1400 -20,-1700 Z" fill={C.hoodie} stroke={INK} strokeWidth={8} strokeLinejoin="round" />
            <path d="M-270,-760 L40,-800" stroke={C.hoodieShade} strokeWidth={14} />
            <path d="M-60,-1500 C-40,-1200 -20,-900 0,-760" stroke={C.hoodie} strokeWidth={70} strokeLinecap="round" fill="none" />
          </g>}
          {/* thigh from upper-left down to the knee, shin back along the ground, white shoe */}
          <path d={`M-160,-620 L0,0 L-420,${lerp(-180, 10, drop)}`} fill="none" stroke={i ? C.pants : "#3C3F48"} strokeWidth={150} strokeLinecap="round" strokeLinejoin="round" />
          <path d={`M-160,-620 L0,0 L-420,${lerp(-180, 10, drop)}`} fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" opacity={0.0} />
          <ellipse cx={-470} cy={lerp(-180, 10, drop) + 10} rx={110} ry={50} fill="#FFFFFF" stroke={INK} strokeWidth={8} />
          <circle cx={0} cy={0} r={80} fill={i ? C.pants : "#3C3F48"} stroke={INK} strokeWidth={8} />
        </g>
      );
    })}
    <Dust x={540} y={1270} t={seg(frame, 7, duration)} n={9} spread={1.6} color="#D6D2C8" />
  </g><Fin frame={frame} tint={["#A0A6B6", 0.15]} /></Svg>);
};
// medium: he pushes himself up from his knees (hand on knee), effort -> disappointment
export const PushUpFromKnees: React.FC<ShotProps & { mood?: Mood }> = ({ frame, duration, mood = "wind" }) => {
  const p = PAL[mood]; const t = ease(frame / duration);
  const up = ease(seg(frame, duration * 0.2, duration * 0.9));
  const kneelPose: TheoPose = { ...P.kneel, armF: [0, 0], armB: [6, 20] };
  const standPose: TheoPose = { ...P.stand, lean: 14, headTilt: 14 };
  const base = mixP(kneelPose, standPose, up);
  const kF = knee(true, base.legF as [number, number]);
  base.armF = armTo(true, [kF[0] + 6, kF[1] - 22], base.lean ?? 0);   // hand pushing on the front knee
  const G = 1700, s = 1.9;
  return (<Shot mood={mood} cam={{ x: 520, y: lerp(1240, 1220, t), z: 1.15 }} frame={frame}>
    <Ground pal={p} y0={G} y1={G - 20} />
    <TheoPuppet x={470} y={G - footDrop(base) * s + 10} s={s} pose={base} expr={up < 0.6 ? "effort" : "sad"} frame={frame} lookX={4} lookY={10} backpack gust={0.9} />
  </Shot>);
};

// ------------------------------------------------------------------ (b) sitting on the rock: hands on knees, tired/frustrated looking up -> quiet sadness
export const SitRock: React.FC<ShotProps & { variant?: "look" | "sad" }> = ({ frame, duration, variant = "look" }) => {
  const p = PAL.doubt; const t = ease(frame / duration);
  const look = variant === "look" ? 1 - seg(frame, duration * 0.7, duration) : 0;
  const base: TheoPose = { ...P.sit, lean: lerp(16, 6, look), headTilt: lerp(14, -16, look), headDY: -4, legF: [84, -92], legB: [78, -88] };
  const kF = knee(true, base.legF as [number, number]), kB = knee(false, base.legB as [number, number]);
  base.armF = armTo(true, [kF[0] - 4, kF[1] - 18], base.lean ?? 0);
  base.armB = armTo(false, [kB[0] - 12, kB[1] - 20], base.lean ?? 0);
  base.handF = "fist";
  const expr = look > 0.5 ? "weary" : "sad";   // tired and sad, not angry
  return (<Shot mood="doubt" cam={{ x: 540, y: lerp(1010, 990, t), z: lerp(1.18, 1.24, t) }} frame={frame} sunX={760} sunY={760}>
    <Ground pal={p} y0={1720} y1={1640} />
    <RockSeat x={470} y={1540} s={1.25} pal={p} />
    <TheoPuppet x={470} y={1450} s={1.75} pose={base} expr={expr as any} frame={frame} lookX={8} lookY={look > 0.5 ? -12 : 10} backpack gust={0.5} shadow={false} />
  </Shot>);
};

// ------------------------------------------------------------------ (c) turning to look back: surprised -> wide eyes -> slow wonder; colors begin to warm
export const TurnLookBack: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  const turn = seg(frame, duration * 0.18, duration * 0.36);
  const expr = turn < 0.05 ? "frustrated" : turn < 1 ? "shock" : frame < duration * 0.55 ? "shock" : "wonder";
  const pose: TheoPose = { ...P.stand, headTilt: lerp(-8, 8, turn), armF: [10, 30], armB: [-4, 26] };
  return (<Shot mood="doubt" to="warming" t={lerp(0.5, 0.75, t)} cam={{ x: 540, y: lerp(920, 900, t), z: lerp(1.25, 1.34, t) }} frame={frame} sunX={300} sunY={820}>
    <Ground pal={blendPal("doubt", "warming", 0.6)} y0={1780} y1={1760} />
    <g transform={`translate(560 0) scale(${lerp(1, -1, turn)} 1) translate(-560 0)`}>
      <TheoPuppet x={560} y={1770 - footDrop(pose) * 2.5} s={2.5} pose={pose} expr={expr as any} frame={frame} lookX={8} lookY={expr === "wonder" ? 10 : 2} backpack gust={0.5} />
    </g>
  </Shot>);
};

// ------------------------------------------------------------------ (d) the viewpoint finish: steps onto the ledge, eyes OPEN to the sunrise, wide relieved smile
export const ViewpointFinish: React.FC<ShotProps> = ({ frame, duration }) => {
  const p = PAL.gold; const t = ease(frame / duration);
  const walk = 1 - seg(frame, duration * 0.3, duration * 0.4);
  const st = Math.sin(frame * 0.24);
  const walkPose: TheoPose = { ...P.stand, lean: 6, legF: [6 + 22 * st, -4 - 14 * Math.max(0, st)], legB: [-6 - 22 * st, -2 - 14 * Math.max(0, -st)], armF: [-14 * st, 28], armB: [14 * st, 24] };
  const open = seg(frame, duration * 0.45, duration * 0.65);
  const arrive: TheoPose = { ...P.stand, lean: -4, headTilt: -8, armF: [lerp(10, 20, open), lerp(28, 34, open)], armB: [lerp(-6, -24, open), lerp(24, 22, open)] };
  const pose = walk > 0 ? mixP(arrive, walkPose, walk) : arrive;
  const x = lerp(170, 360, Math.min(1, frame / (duration * 0.38)));
  const G = 1600, s = 1.9;
  return (<Shot mood="gold" cam={{ x: 520, y: lerp(1060, 1040, t), z: lerp(1.12, 1.18, t) }} frame={frame} mountain={false} sunX={800} sunY={1000}>
    <circle cx={800} cy={1000} r={110} fill="#FFF4D0" opacity={0.95} />
    <path d="M-400,1600 L620,1600 C680,1590 740,1596 780,1630 L840,1720 L840,3000 L-400,3000 Z" fill={p.fg} stroke={INK} strokeWidth={6} />
    <TheoPuppet x={x} y={G - footDrop(pose) * s} s={s} pose={pose} expr={walk > 0.5 ? "determined" : "joy"} frame={frame} lookX={10} lookY={-4} backpack gust={1} dust={walk > 0 ? Math.max(0, Math.cos(frame * 0.24)) * 0.8 : 0} />
  </Shot>);
};

// ------------------------------------------------------------------ test clips (5 s each)
type Cmp = React.FC<ShotProps>;
const seq = (parts: [number, Cmp][], frame: number) => {   // run shots back to back inside one clip
  let a = 0;
  for (const [len, C] of parts) { if (frame < a + len) return <C frame={frame - a} duration={len} />; a += len; }
  const [len, C] = parts[parts.length - 1]; return <C frame={len - 1} duration={len} />;
};
export const TestFall: React.FC<{ frame: number }> = ({ frame }) => seq([[18, CutBootSlide], [16, CutHandGrab], [26, (p) => <CutKnees {...p} />], [60, PushUpFromKnees]], frame);
export const TestSit: React.FC<{ frame: number }> = ({ frame }) => seq([[72, SitRock], [48, (p) => <SitRock {...p} variant="sad" />]], frame);
export const TestTurn: React.FC<{ frame: number }> = ({ frame }) => <TurnLookBack frame={frame} duration={120} />;
export const TestView: React.FC<{ frame: number }> = ({ frame }) => <ViewpointFinish frame={frame} duration={120} />;

// ================================================================== v3 full film
import { OTS, Breath, walkCycle, T15d, T15e } from "./theoShots";
const G0 = 1720;
const Theo3: React.FC<{ x: number; ground: number; s: number; pose: TheoPose; expr: any; frame: number; flip?: boolean; lookX?: number; lookY?: number; gust?: number; dust?: number; wind?: number }> =
  ({ x, ground, s, pose, expr, frame, flip, lookX = 8, lookY = 0, gust = 0.5, dust = 0, wind = 0 }) => (
  <TheoPuppet x={x} y={ground - footDrop(pose) * s + 8} s={s} flip={flip} pose={pose} expr={expr} frame={frame} lookX={lookX} lookY={lookY} backpack gust={gust} dust={dust} wind={wind} />
);
const STRAPS: TheoPose = { ...P.stand, armF: [12, 94], armB: [8, 100], handF: "fist" };   // hands on the straps at chest height, well below the chin   // hands on the backpack straps (chest height)
// S1 — hopeful, looking up, hands on his straps (low angle, the mountain towers)
export const V01: React.FC<ShotProps> = ({ frame, duration }) => { const t = ease(frame / duration);
  return (<Shot mood="dawn" cam={{ x: 560, y: lerp(820, 790, t), z: lerp(1.3, 1.37, t) }} frame={frame} sunX={180} sunY={900}>
    <Theo3 x={600} ground={1570} s={2.0} pose={mixP(STRAPS, { ...STRAPS, headTilt: -16, headDY: -4 }, seg(frame, 6, 26))} expr={frame > 24 ? "determined" : "hopeful"} frame={frame} lookX={8} lookY={-12} wind={3} />
    <Breath x={790} y={640} frame={frame} on={frame > 30} />
  </Shot>); };
export const V02: React.FC<ShotProps> = ({ frame, duration }) => { const t = ease(frame / duration);
  return (<Shot mood="dawn" cam={{ x: lerp(620, 600, t), y: lerp(1080, 1040, t), z: lerp(1.45, 1.55, t) }} frame={frame} sunX={180} sunY={900} trail={0.8} fg>
    <OTS frame={frame} x={330} y={1380} s={1.7} />
  </Shot>); };
// evening: trudging back down, defeated (tears)
export const V03: React.FC<ShotProps> = ({ frame, duration }) => { const t = frame / duration, p = PAL.dusk; const x = lerp(700, 470, t);
  const pose = walkCycle(frame, { ...P.trudge, armF: [6, 22], armB: [-4, 20] }, 0.7);
  return (<Shot mood="dusk" cam={{ x: lerp(560, 520, ease(t)), y: 1060, z: 1.15 }} frame={frame} sunX={900} sunY={1050}>
    <Ground pal={p} y0={1640} y1={1840} />
    <Theo3 x={x} ground={slopeY(x, -500, 1640, 1600, 1840)} s={1.6} flip pose={pose} expr="sad" frame={frame} lookX={4} lookY={10} dust={Math.max(0, Math.cos(frame * 0.154)) * 0.5} />
  </Shot>); };
// S2 — effort climbing (fog)
export const V04a: React.FC<ShotProps> = ({ frame, duration }) => { const t = frame / duration, p = PAL.fog; const x = lerp(400, 540, t);
  const pose = climbCycle(frame);
  return (<Shot mood="fog" cam={{ x: 560, y: lerp(1170, 1140, ease(t)), z: 1.05 }} frame={frame} markers={[900]}>
    <Ground pal={p} y0={1700} y1={1160} />
    <Theo3 x={x} ground={slopeY(x, -500, 1700, 1600, 1160)} s={1.9} pose={pose} expr="effort" frame={frame} lookX={8} lookY={-6} dust={Math.max(0, Math.sin(frame * 0.47)) * 0.6} />
  </Shot>); };
// rain: effort into the slope, he stops -> disappointment
export const V05: React.FC<ShotProps> = ({ frame, duration }) => { const t = frame / duration, p = PAL.rain;
  const stop = seg(frame, duration * 0.62, duration * 0.78); const x = lerp(300, 470, Math.min(1, t / 0.62));
  const go = walkCycle(frame, { ...P.trudge, lean: 24, armF: [10, 30], armB: [-4, 26] }, 0.55);
  const pose = stop > 0 ? mixP(go, { ...P.trudge, lean: 8, headTilt: 22, armF: [4, 20], armB: [-4, 18] }, stop) : go;
  return (<Shot mood="rain" cam={{ x: 540, y: 1120, z: 1.08 }} frame={frame}>
    <Ground pal={p} y0={1760} y1={1480} />
    <g transform={`translate(760 ${slopeY(760, -500, 1760, 1600, 1480)})`}><line x1={0} y1={0} x2={0} y2={-150} stroke={INK} strokeWidth={10} /><path d="M0,-150 L74,-130 L0,-110 Z" fill="#9FB4C8" stroke={INK} strokeWidth={5} /></g>
    <Theo3 x={x} ground={slopeY(x, -500, 1760, 1600, 1480)} s={1.8} pose={pose} expr={stop > 0.3 ? "weary" : "effort"} frame={frame} lookX={6} lookY={stop > 0.3 ? 10 : 2} gust={0.8} />
  </Shot>); };
// S3 — close-up, frustrated, looking up: "Why won't you get any easier?"
export const V10: React.FC<ShotProps> = ({ frame, duration }) => { const t = ease(frame / duration);
  const pose: TheoPose = { ...P.sit, lean: 4, headTilt: -18, headDY: -4, armF: [26, 40], armB: [18, 44] };
  return (<Shot mood="doubt" cam={{ x: 600, y: 700, z: lerp(1.5, 1.58, t) }} frame={frame} sunX={760} sunY={700} vig={0.55}>
    <TheoPuppet x={lerp(520, 532, t)} y={1170} s={2.2} pose={pose} expr={frame > 14 ? "frustrated" : "exhausted"} frame={frame} lookX={8} lookY={-12} backpack gust={0.6} shadow={false} wind={2} />
  </Shot>); };
// wide, quiet sadness: small on the rock
export const V11: React.FC<ShotProps> = ({ frame, duration }) => { const t = ease(frame / duration), p = PAL.doubt;
  const base: TheoPose = { ...P.sit, lean: 16, headTilt: 14, legF: [84, -92], legB: [78, -88] };
  const kF = knee(true, base.legF as [number, number]), kB = knee(false, base.legB as [number, number]);
  base.armF = armTo(true, [kF[0] - 4, kF[1] - 18], 16); base.armB = armTo(false, [kB[0] - 12, kB[1] - 20], 16);
  return (<Shot mood="doubt" cam={{ x: 460, y: lerp(945, 930, t), z: lerp(1.05, 1.09, t) }} frame={frame} vig={0.6}>
    <Ground pal={p} y0={1760} y1={1740} />
    <RockSeat x={300} y={1660} s={0.75} pal={p} />
    <TheoPuppet x={300} y={1608} s={1.05} pose={base} expr="sad" frame={frame} lookX={6} lookY={10} backpack gust={0.6} shadow={false} />
  </Shot>); };
// S4 — the traveler arrives (staff on his far side); Theo sits, hands on knees, sad
// head and body face the same way (puppet flipped to face Theo / the trail); eyes look forward
const TRAVH = (f: number, talk = 0, raise = 0, yaw = 0.78) => <TravelerHead frame={f} talk={talk} raise={raise} look={7} yaw={yaw} />;
export const V12: React.FC<ShotProps> = ({ frame, duration }) => { const t = frame / duration, p = blendPal("doubt", "warming", 0.2);
  const arrive = seg(frame, 0, duration * 0.7); const tx = lerp(1060, 780, arrive);
  const sit: TheoPose = { ...P.sit, lean: 12, headTilt: lerp(12, -6, seg(frame, duration * 0.6, duration)), legF: [84, -92], legB: [78, -88] };
  const kF = knee(true, sit.legF as [number, number]), kB = knee(false, sit.legB as [number, number]);
  sit.armF = armTo(true, [kF[0] - 4, kF[1] - 18], 12); sit.armB = armTo(false, [kB[0] - 12, kB[1] - 20], 12);
  const tStand: TheoPose = { ...P.stand, propB: "staff", armB: [-6, 4], armF: [8, 24] };
  return (<Shot mood="doubt" to="warming" t={0.2} cam={{ x: 600, y: 1410, z: lerp(1.08, 1.12, ease(t)) }} frame={frame}>
    <Ground pal={p} y0={1760} y1={1740} />
    <RockSeat x={340} y={1610} s={1.0} pal={p} />
    <TheoPuppet x={340} y={1540} s={1.4} pose={sit} expr={arrive > 0.8 ? "anxious" : "sad"} frame={frame} lookX={10} lookY={0} backpack gust={0.5} shadow={false} />
    <TheoPuppet x={tx} y={1752 - footDrop(tStand) * 1.55 + 8} s={1.55} flip pose={arrive < 1 ? walkCycle(frame, tStand, 0.6) : tStand} expr="smile" frame={frame}
      outfit={TRAVELER_OUTFIT} head={(f) => TRAVH(f)} gust={0.4} dust={arrive < 1 ? Math.max(0, Math.cos(frame * 0.132)) * 0.5 : 0} />
  </Shot>); };
// traveler medium: kind, warm; brows lift and he points down the trail on "Look back."
export const V13: React.FC<ShotProps> = ({ frame, duration }) => { const t = ease(frame / duration);
  const pt = seg(frame, 8, 20);
  const talk = frame > 14 && frame < 34 ? 0.5 + 0.5 * Math.sin(frame * 0.8) : 0;
  const pose: TheoPose = { lean: 2, headTilt: 0, armF: [lerp(14, 84, pt), lerp(24, 8, pt)], armB: [-6, 4], legF: [6, -4], legB: [-6, -2], handF: "open", armsBehindHead: true, propB: "staff" };
  return (<Shot mood="doubt" to="warming" t={0.45} cam={{ x: 520, y: 960, z: lerp(1.15, 1.22, t) }} frame={frame} sunX={820} sunY={760}>
    <TheoPuppet x={640} y={1640} s={2.6} flip pose={pose} expr="smile" frame={frame} outfit={TRAVELER_OUTFIT} head={(f) => TRAVH(f, talk, seg(frame, 10, 18))} gust={0.5} shadow={false} />
  </Shot>); };
// turning to look back: smooth crossfade turn (no squash), surprise -> wide eyes -> awe; the world warms toward gold
// back view used for the middle of the turn (same hip space as TheoPuppet). u: -1 = facing right-away ... 0 = back to camera ... +1 = facing left-away.
// The backpack slides across his back (always behind him, toward camera); feet pivot under him.
const TheoTurnBack: React.FC<{ x: number; y: number; s: number; u: number; frame: number; footY: number }> = ({ x, y, s, u, frame, footY }) => {
  const a = 1 - Math.abs(u), w = lerp(118, 176, a), br = Math.sin(frame * 0.12) * 3;
  const hx = -12 * u, legX = 10 + 14 * a;
  const foot = (fx: number) => <ellipse cx={fx - 16 * u} cy={footY + 6} rx={lerp(34, 22, a)} ry={15} fill="#FFFFFF" stroke={INK} strokeWidth={SW} />;
  const side = -Math.sign(u || -1);   // the side his face is on (+1 right, -1 left)
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {[-1, 1].map((k) => <ellipse key={k} cx={k * legX + 8} cy={footY + 22} rx={44} ry={9} fill="#000" opacity={0.28} />)}
      <Limb d={`M${-legX},-6 L${-legX - 2},${footY / 2} L${-legX},${footY}`} color="#3C3F48" w={46} />
      <Limb d={`M${legX},-6 L${legX + 2},${footY / 2} L${legX},${footY}`} color={C.pants} w={48} />
      {foot(-legX)}{foot(legX)}
      {/* arms hanging at his sides */}
      {[-1, 1].map((k) => <g key={k}><Limb d={`M${k * (w / 2 - 14)},${-170 + br} L${k * (w / 2 + 2)},-92 L${k * (w / 2 - 4)},-16`} color={k === side ? C.hoodie : C.hoodieShade} w={42} />
        <circle cx={k * (w / 2 - 4)} cy={-8} r={20} fill={C.skin} stroke={INK} strokeWidth={5} /></g>)}
      {/* hoodie from behind */}
      <path d={`M${-w / 2},6 C${-w / 2 - 8},-80 ${-w / 2 + 4},${-160 + br} ${-w / 2 + 24},${-188 + br} C-20,${-200 + br} 20,${-200 + br} ${w / 2 - 24},${-188 + br} C${w / 2 - 4},${-160 + br} ${w / 2 + 8},-80 ${w / 2},6 Z`} fill={C.hoodie} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
      <path d={`M${-w / 2 + 2},-4 L${w / 2 - 2},-4`} stroke={C.hoodieShade} strokeWidth={8} />
      {/* head from behind: hair, both ears, a sliver of the face and glasses arm on the side he is turning to */}
      <g transform={`translate(${hx} -278)`}>
        {[-1, 1].map((k) => <circle key={k} cx={k * 100} cy={14} r={18} fill={C.skin} stroke={INK} strokeWidth={SW} />)}
        <circle cx={0} cy={0} r={108} fill={C.skin} stroke={INK} strokeWidth={SW} />
        <line x1={side * 96} y1={2} x2={side * (100 + 50 * Math.abs(u))} y2={-4} stroke={INK} strokeWidth={5} opacity={Math.min(1, Math.abs(u) * 2)} />
        <path d="M-108,24 C-122,-84 -50,-114 6,-112 C80,-108 122,-52 108,22 C78,40 40,58 0,60 C-40,60 -82,50 -108,24 Z" fill={C.hair} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
        <path d="M-40,22 Q0,42 40,24" fill="none" stroke="#3A2416" strokeWidth={5} />
        <ellipse cx={0} cy={118} rx={lerp(70, 96, a)} ry={36} fill={C.hoodieShade} stroke={INK} strokeWidth={SW} />
      </g>
      {/* backpack on his back, sliding across as he rotates */}
      <g transform={`translate(${80 * u} 0)`}>
        {[-1, 1].map((k) => <path key={k} d={`M${k * lerp(18, 50, a)},${-196 + br} L${k * lerp(20, 58, a)},-150`} stroke="#3E4A2E" strokeWidth={14} strokeLinecap="round" />)}
        <rect x={-lerp(34, 74, a)} y={-196 + br} width={lerp(68, 148, a)} height={168} rx={30} fill="#5A6B44" stroke={INK} strokeWidth={SW} />
        <rect x={-lerp(24, 54, a)} y={-110 + br} width={lerp(48, 108, a)} height={52} rx={12} fill="#4A5A36" stroke={INK} strokeWidth={4} />
        <rect x={-lerp(20, 40, a)} y={-214 + br} width={lerp(40, 80, a)} height={24} rx={8} fill="#B5482F" stroke={INK} strokeWidth={4} />
      </g>
    </g>
  );
};
// "He turned around.": a whole-body turn (~10 frames): head leads (2f), body rotates away through a back view with the
// backpack swinging across his back (5f), then settles facing back down the trail with a small overshoot; eyes track the turn.
export const V14: React.FC<ShotProps> = ({ frame, duration }) => { const t = ease(frame / duration);
  const S = 3;                                     // turn starts
  const pose: TheoPose = { ...P.stand, armF: [10, 30], armB: [-4, 26] };
  const fd = footDrop(pose), y = 1770 - fd * 2.5, sc = 2.5;
  const warm = lerp(0.5, 0.95, seg(frame, S + 6, duration));
  const exprBack = frame < S + 12 ? "shock" : frame < S + 24 ? "wonder" : "awe";
  const back = frame >= S + 2 && frame < S + 7;
  const lead = seg(frame, S, S + 2);               // anticipation: eyes and head lead
  const k = frame - (S + 7);                       // settle with a small overshoot
  const over = k >= 0 ? -9 * Math.exp(-k / 2.2) * Math.cos(k * 1.1) : 0;
  return (<Shot mood="doubt" to="warming" t={warm} cam={{ x: 540, y: lerp(920, 900, t), z: lerp(1.25, 1.34, t) }} frame={frame} sunX={300} sunY={820}>
    <Ground pal={blendPal("doubt", "warming", warm)} y0={1780} y1={1760} />
    {frame < S + 2 && <TheoPuppet x={560} y={y} s={sc} pose={{ ...pose, lean: -3 * lead, headTilt: -6 + 6 * lead, yaw: 0.82 + 0.15 * lead }} expr={lead > 0.4 ? "shock" : "frustrated"}
      frame={frame} lookX={lerp(8, -9, lead)} lookY={0} backpack gust={0.5} wind={2} />}
    {back && <TheoTurnBack x={560} y={y} s={sc} u={lerp(-0.85, 0.85, (frame - (S + 2)) / 4)} frame={frame} footY={fd - 20} />}
    {frame >= S + 7 && <TheoPuppet x={560} y={y} s={sc} flip pose={{ ...pose, lean: over * 0.6, headTilt: lerp(2, 8, seg(frame, S + 14, S + 30)) + over, yaw: 0.72 }}
      expr={exprBack} frame={frame} lookX={8} lookY={lerp(4, 12, seg(frame, S + 10, S + 26))} backpack gust={0.5} wind={2} />}
  </Shot>); };
// "But he had." calm resolve (not angry), warm
export const V17: React.FC<ShotProps> = ({ frame, duration }) => { const t = ease(frame / duration);
  return (<Shot mood="warm" cam={{ x: 540, y: 860, z: lerp(1.3, 1.38, t) }} frame={frame} sunX={820} sunY={800} vig={0.4}>
    <TheoPuppet x={lerp(560, 572, t)} y={1620} s={2.8} pose={{ ...STRAPS, headTilt: -4, yaw: 0.35 }} expr="calm" frame={frame} lookX={8} lookY={-4} backpack gust={0.6} shadow={false} wind={3} />
  </Shot>); };
// S5 — he stands and tightens the straps (calm resolve)
export const V18: React.FC<ShotProps> = ({ frame, duration }) => { const t = ease(frame / duration), p = PAL.warm;
  const up = seg(frame, 0, duration * 0.35);
  const tug = Math.max(0, Math.sin(frame * 0.5)) * seg(frame, duration * 0.4, duration * 0.9);
  const sit: TheoPose = { ...P.sit, lean: 10, legF: [84, -92], legB: [78, -88] };
  const kF = knee(true, sit.legF as [number, number]); sit.armF = armTo(true, [kF[0] - 4, kF[1] - 18], 10);
  const strap: TheoPose = { ...STRAPS, armF: [20, 118 - tug * 16], armB: [14, 124 - tug * 14] };
  const pose = up < 1 ? mixP(sit, P.stand, up) : strap;
  return (<Shot mood="warm" cam={{ x: 540, y: lerp(1050, 1020, t), z: lerp(1.15, 1.2, t) }} frame={frame} sunX={760} sunY={900}>
    <Ground pal={p} y0={1720} y1={1690} />
    <RockSeat x={300} y={1600} s={1.0} pal={p} />
    <TheoPuppet x={lerp(330, 470, up)} y={up < 1 ? lerp(1530, 1705 - footDrop(P.stand) * 1.8, up) : 1705 - footDrop(strap) * 1.8} s={1.8} pose={pose} expr={up < 1 ? "calm" : "determined"} frame={frame} lookX={8} lookY={0} backpack gust={0.6} />
  </Shot>); };
// confident climbing (two angles around a small stumble cutaway)
export const V19a: React.FC<ShotProps> = ({ frame, duration }) => { const t = frame / duration, p = blendPal("warm", "gold", 0.2); const x = lerp(260, 520, t);
  return (<Shot mood="warm" to="gold" t={0.2} cam={{ x: lerp(460, 560, ease(t)), y: lerp(1160, 1100, ease(t)), z: 1.05 }} frame={frame} sunX={820} sunY={760}>
    <Ground pal={p} y0={1760} y1={1220} />
    <Theo3 x={x} ground={slopeY(x, -500, 1760, 1600, 1220)} s={1.8} pose={climbCycle(frame, 1.3)} expr="determined" frame={frame} lookX={8} lookY={-4} dust={Math.max(0, Math.sin(frame * 0.61)) * 0.6} />
  </Shot>); };
export const V19b: React.FC<ShotProps> = ({ frame, duration }) => { const t = frame / duration, p = blendPal("warm", "gold", 0.35); const x = lerp(180, 560, t);
  return (<Shot mood="warm" to="gold" t={0.35} cam={{ x: lerp(420, 600, ease(t)), y: lerp(1000, 940, ease(t)), z: 1.2 }} frame={frame} sunX={860} sunY={720}>
    <Ground pal={p} y0={1640} y1={1060} />
    <Theo3 x={x} ground={slopeY(x, -500, 1640, 1600, 1060)} s={1.7} pose={climbCycle(frame, 1.4)} expr="smile" frame={frame} lookX={10} lookY={-6} dust={Math.max(0, Math.sin(frame * 0.66)) * 0.6} />
  </Shot>); };
// low angle against the gold sky (confidence)
export const V20: React.FC<ShotProps> = ({ frame, duration }) => { const t = frame / duration, p = blendPal("warm", "gold", 0.6); const x = lerp(240, 760, t);
  return (<Shot mood="warm" to="gold" t={0.6} cam={{ x: 540, y: lerp(820, 780, ease(t)), z: 1.18 }} frame={frame} mountain={false} sunX={900} sunY={700}>
    <path d="M-500,1900 L1700,1300 L1700,3000 L-500,3000 Z" fill={p.fg} stroke={INK} strokeWidth={8} />
    <Theo3 x={x} ground={slopeY(x, -500, 1900, 1700, 1300)} s={2.3} pose={climbCycle(frame, 1.4)} expr="smile" frame={frame} lookX={10} lookY={-6} gust={0.8} wind={3} />
  </Shot>); };
// arriving: the last steps onto the ledge (hopeful, relieved brows), the sun starting to break
export const V21: React.FC<ShotProps> = ({ frame, duration }) => { const t = ease(frame / duration), p = PAL.gold;
  const x = lerp(120, 380, Math.min(1, frame / (duration * 0.85)));
  const st = Math.sin(frame * 0.24);
  const pose: TheoPose = { ...P.stand, lean: 6, legF: [6 + 22 * st, -4 - 14 * Math.max(0, st)], legB: [-6 - 22 * st, -2 - 14 * Math.max(0, -st)], armF: [-14 * st, 28], armB: [14 * st, 24] };
  const sunY = lerp(1260, 1120, t);
  return (<Shot mood="gold" cam={{ x: 540, y: lerp(1140, 1110, t), z: 1.05 }} frame={frame} mountain={false} sunX={760} sunY={sunY}>
    <circle cx={760} cy={sunY} r={100} fill="#FFF4D0" opacity={0.95} />
    <path d="M-400,1560 L560,1560 C620,1550 680,1556 720,1590 L780,1680 L780,3000 L-400,3000 Z" fill={p.fg} stroke={INK} strokeWidth={6} />
    <Theo3 x={x} ground={1560} s={1.6} pose={pose} expr="hopeful" frame={frame} lookX={10} lookY={-4} gust={0.8} wind={3} dust={Math.max(0, Math.cos(frame * 0.24)) * 0.6} />
  </Shot>); };
// at the viewpoint: deep breath, arms opening wide, eyes OPEN to the sunrise, wide relieved smile; the sun visibly rises
const openArms = (k: number, breath: number): TheoPose => ({ ...P.stand, lean: -4 - breath * 4, headTilt: -8 - breath * 4, headDY: -breath * 6,
  armF: [lerp(10, 104, k), lerp(28, 8, k)], armB: [lerp(-6, -100, k), lerp(24, 8, k)], handF: "open" });   // arms open wide (front arm forward-up, back arm back-up)
export const V22: React.FC<ShotProps> = ({ frame, duration }) => { const t = ease(frame / duration), p = PAL.gold;
  const breath = Math.sin(seg(frame, 0, duration * 0.6) * Math.PI);
  const open = seg(frame, duration * 0.35, duration * 0.85);
  const sunY = lerp(1080, 960, t);
  return (<Shot mood="gold" cam={{ x: 520, y: lerp(1060, 1050, t), z: lerp(1.18, 1.12, t) }} frame={frame} mountain={false} sunX={800} sunY={sunY}>
    <circle cx={800} cy={sunY} r={230} fill="#FFE9B0" opacity={0.25} /><circle cx={800} cy={sunY} r={110} fill="#FFF4D0" opacity={0.95} />
    <path d="M-400,1600 L620,1600 C680,1590 740,1596 780,1630 L840,1720 L840,3000 L-400,3000 Z" fill={p.fg} stroke={INK} strokeWidth={6} />
    <Theo3 x={400} ground={1600} s={1.9} pose={openArms(open, breath)} expr={open > 0.3 ? "joy" : "hopeful"} frame={frame} lookX={10} lookY={-6} gust={1} wind={5} />
  </Shot>); };
// wide pull-back for the final text: the landscape revealed, the sun higher, arms open
export const V22b: React.FC<ShotProps> = ({ frame, duration }) => { const t = ease(frame / duration), p = PAL.gold;
  const sunY = lerp(960, 860, t);
  return (<Shot mood="gold" cam={{ x: 560, y: lerp(1060, 1000, t), z: lerp(1.08, 0.86, t) }} frame={frame} mountain={false} sunX={700} sunY={sunY} vig={0.35}>
    <circle cx={700} cy={sunY} r={260} fill="#FFE9B0" opacity={0.25} /><circle cx={700} cy={sunY} r={120} fill="#FFF4D0" opacity={0.95} />
    <path d="M-600,1600 L420,1600 C460,1590 500,1585 540,1600 L600,1660 L600,3200 L-600,3200 Z" fill={p.fg} />
    <Theo3 x={330} ground={1600} s={0.7} pose={openArms(1, 0)} expr="joy" frame={frame} lookX={10} lookY={-4} gust={1} wind={5} />
  </Shot>); };
export const CoverTheo: React.FC = () => <Theo3 x={390} ground={1820} s={1.55} pose={openArms(0.7, 0)} expr="joy" frame={30} lookX={10} lookY={-4} gust={1} wind={5} />;


// ================================================================== v4: no limb-only shots
// fog slip, full body: leaning back, arms out, boot sliding on gravel, dust, camera shake
export const V04b: React.FC<ShotProps> = ({ frame, duration }) => { const t = frame / duration, p = PAL.fog;
  const sl = ease(seg(frame, 4, 14)); const x = lerp(520, 470, sl);
  const climb = climbCycle(frame);
  const slipPose: TheoPose = { lean: -16, headTilt: -8, armF: [96, 10], armB: [-92, 12], legF: [52, -6], legB: [-26, -30], handF: "open" };
  const pose = sl > 0 ? mixP(climb, slipPose, sl) : climb;
  const [sx, sy] = shake(frame, 8, 8, 14);
  const gy = slopeY(x, -500, 1700, 1600, 1160);
  return (<g transform={`translate(${sx} ${sy})`}><Shot mood="fog" cam={{ x: 560, y: lerp(1150, 1130, ease(t)), z: 1.05 }} frame={frame} markers={[900]}>
    <Ground pal={p} y0={1700} y1={1160} />
    <Theo3 x={x} ground={gy + sl * 10} s={1.9} pose={pose} expr={sl > 0.3 ? "shock" : "effort"} frame={frame} lookX={6} lookY={-6} gust={0.7} />
    {sl > 0.1 && Array.from({ length: 7 }).map((_, i) => <circle key={i} cx={x + 120 - i * 34} cy={gy + 10 + sl * i * 26} r={13 - i} fill={p.ridge} stroke={INK} strokeWidth={3} />)}
    <Dust x={x + 110} y={gy + 4} t={seg(frame, 6, duration)} n={7} spread={1.1} color={p.mist} />
  </Shot></g>); };
// "He fell.": full-body drop to his knees (wind), dust + shake
export const V06: React.FC<ShotProps> = ({ frame, duration }) => { const t = frame / duration, p = PAL.wind;
  const k = ease(seg(frame, 2, 11));
  const pose = mixP({ ...P.trudge, armF: [6, 22], armB: [-4, 20] }, { ...P.kneel, armF: [16, 14], armB: [8, 16] }, k);
  const [sx, sy] = shake(frame, 11, 9, 20);
  return (<g transform={`translate(${sx} ${sy})`}><Shot mood="wind" cam={{ x: 520, y: lerp(1320, 1300, t), z: 1.2 }} frame={frame}>
    <Ground pal={p} y0={1720} y1={1700} />
    <Theo3 x={470} ground={1712} s={2.0} pose={pose} expr={k > 0.6 ? "sad" : "effort"} frame={frame} lookX={4} lookY={10} gust={1} wind={4} />
    <Dust x={560} y={1712} t={seg(frame, 10, duration)} n={9} spread={1.5} color="#D6D2C8" />
  </Shot></g>); };
// clear footprints in sand along the trail (every attempt, overlapping)
export const FootprintsSand: React.FC<ShotProps> = ({ frame, duration }) => { const t = ease(frame / duration);
  const print = (x: number, y: number, r: number, o: number, k: number) => (
    <g key={k} transform={`translate(${x} ${y}) rotate(${r})`} opacity={o}>
      <path d="M-30,-70 C-40,-24 -36,34 -18,64 C0,80 22,68 26,34 C32,-12 24,-58 6,-76 C-8,-86 -24,-82 -30,-70 Z" fill="#B8915E" />
      {[-40, -18, 4, 26, 48].map((ty, j) => <rect key={j} x={-22} y={ty} width={40} height={8} rx={3} fill="#A07A48" />)}
      <path d="M-30,-70 C-40,-24 -36,34 -18,64" fill="none" stroke="#8E6A3C" strokeWidth={3} />
    </g>
  );
  const prints: React.ReactNode[] = [];
  let k = 0;
  for (let pass = 0; pass < 3; pass++) for (let i = 0; i < 8; i++) {
    const y = 1980 - i * 260 - pass * 40, x = 540 + Math.sin(i * 0.6 + pass) * 90 + (i % 2 ? 70 : -70) + pass * 24;
    prints.push(print(x, y, -8 + (i % 2) * 10 + pass * 4, 0.55 + pass * 0.15, k++));
  }
  return (<Svg bg="#D9B98A"><g transform={`translate(540 960) scale(${lerp(1.0, 1.1, t)}) translate(-540 ${-960 + lerp(0, 60, t)})`}>
    <rect x={-200} y={-200} width={1500} height={2400} fill="#D9B98A" />
    {Array.from({ length: 120 }).map((_, i) => <circle key={i} cx={(i * 97) % 1100} cy={(i * 233) % 2100} r={2 + (i % 4)} fill="#C4A170" opacity={0.6} />)}
    <path d="M540,2100 C420,1600 660,1200 520,700 C440,400 600,100 540,-100" stroke="#C9A676" strokeWidth={300} fill="none" opacity={0.5} />
    {prints}
  </g><Fin frame={frame} tint={["#FFD6A6", 0.12]} /></Svg>);
};
// wonder close-up during the montage: eyes wide on the trail below, mouth softening into awe; warm light
export const WonderCU: React.FC<ShotProps> = ({ frame, duration }) => { const t = ease(frame / duration);
  return (<Shot mood="warming" to="warm" t={lerp(0.3, 0.6, t)} cam={{ x: 560, y: 820, z: lerp(1.35, 1.45, t) }} frame={frame} sunX={300} sunY={800} vig={0.45}>
    <TheoPuppet x={560} y={1620} s={2.7} flip pose={{ ...P.stand, headTilt: 8, armF: [10, 30], armB: [-4, 26], yaw: 0.3 }} expr={frame < 8 ? "wonder" : "awe"} frame={frame} lookX={8} lookY={12} backpack gust={0.5} shadow={false} wind={3} />
  </Shot>); };
// "he had already climbed": low angle tilting up from his boots to his face, high on the mountain
export const TiltUp: React.FC<ShotProps> = ({ frame, duration }) => { const t = ease(frame / duration), p = blendPal("warming", "warm", 0.35);
  const pose: TheoPose = { ...STRAPS, headTilt: -6 };
  return (<Shot mood="warming" to="warm" t={0.35} cam={{ x: 520, y: lerp(1620, 980, t), z: 2.0 }} frame={frame} sunX={300} sunY={700}>
    <Ground pal={p} y0={1760} y1={1740} />
    <Theo3 x={500} ground={1752} s={1.7} pose={pose} expr="calm" frame={frame} lookX={8} lookY={-6} wind={3} />
  </Shot>); };
// confident climbing with a tiny full-body stumble he catches (scene 5)
export const V19c: React.FC<ShotProps> = ({ frame, duration }) => { const t = frame / duration, p = blendPal("warm", "gold", 0.3); const x = lerp(220, 560, t);
  const st = seg(frame, duration * 0.4, duration * 0.48) * (1 - seg(frame, duration * 0.52, duration * 0.62));
  const stumble: TheoPose = { lean: 26, headTilt: -2, armF: [70, 10], armB: [16, 30], legF: [34, -36], legB: [-20, -6], handF: "open" };
  const pose = st > 0 ? mixP(climbCycle(frame, 1.35), stumble, st) : climbCycle(frame, 1.35);
  return (<Shot mood="warm" to="gold" t={0.3} cam={{ x: lerp(420, 600, ease(t)), y: lerp(1040, 980, ease(t)), z: 1.15 }} frame={frame} sunX={860} sunY={720}>
    <Ground pal={p} y0={1700} y1={1120} />
    <Theo3 x={x} ground={slopeY(x, -500, 1700, 1600, 1120)} s={1.75} pose={pose} expr={st > 0.3 ? "effort" : "smile"} frame={frame} lookX={10} lookY={-6} dust={Math.max(0, Math.sin(frame * 0.63)) * 0.6 + st} />
  </Shot>); };

export const CheckTraveler: React.FC = () => { const f = useCurrentFrame();
  return f < 77 ? <V12 frame={f} duration={77} /> : <V13 frame={f - 77} duration={43} />; };
export const CheckTurn: React.FC = () => { const f = useCurrentFrame(); return <V14 frame={f} duration={38} />; };
