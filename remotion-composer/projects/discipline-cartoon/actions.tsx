import React from "react";
import { Camera, LightPool, Vignette, Room, C, INK, SW, lerp, ease, Sky } from "./art";
import { TheoPuppet, TheoPose } from "./rig";
import { MorningLight } from "./act2";
import { ShotProps } from "./shots";

// Reusable full-body action loops for Theo (side view, facing right). Approved hair/glasses/hoodie come from the rig.
// Each loop is a pure function of a phase (0..1 per cycle) -> placement + pose, so it can be dropped into any shot.
const R = Math.PI / 180;
const UPPER = 80, FORE = 74, LEG = 158;
type Place = { x: number; y: number; rot: number; pose: TheoPose };

// 2-link IK in world space for an arm: returns local [shoulder, elbow] angles for TheoPuppet (angles from "down", + = forward),
// given torso rotation rot (deg, clockwise), shoulder world point S and hand target H. bendBack: elbow points toward -x.
export const armIK = (rot: number, S: [number, number], H: [number, number], bendBack = true): [number, number] => {
  const dx = H[0] - S[0], dy = H[1] - S[1];
  const d = Math.min(UPPER + FORE - 0.5, Math.max(12, Math.hypot(dx, dy)));
  const a = Math.atan2(dx, dy) / R;                                     // world angle of S->H (from down, + toward +x)
  const b = Math.acos((UPPER * UPPER + d * d - FORE * FORE) / (2 * UPPER * d)) / R;
  const up = bendBack ? a + b : a - b;                                  // upper-arm world angle
  const E: [number, number] = [S[0] + Math.sin(up * R) * UPPER, S[1] + Math.cos(up * R) * UPPER];
  const fore = Math.atan2(H[0] - E[0], H[1] - E[1]) / R;
  return [up + rot, fore - up];                                         // local = world + rot
};
const rotPt = (p: [number, number], rot: number): [number, number] => {
  const c = Math.cos(rot * R), s = Math.sin(rot * R);
  return [p[0] * c - p[1] * s, p[0] * s + p[1] * c];
};

// PUSH-UP: toes pinned at (fx, floor); body pivots; hands planted on the floor under the shoulders.
// depth 0 = arms extended (up), 1 = chest near the floor (down).
export const pushUp = (fx: number, floor: number, depth: number): Place => {
  const rot = lerp(60, 77, depth);                                      // body angle from vertical (clockwise = leaning forward)
  // legs straight back along the body: hip = toes + LEG along the body axis
  const hip: [number, number] = [fx + Math.sin(rot * R) * LEG, floor - 6 - Math.cos(rot * R) * LEG];
  const shF = rotPt([22, -172], rot), shB = rotPt([-14, -170], rot);
  const SF: [number, number] = [hip[0] + shF[0], hip[1] + shF[1]], SB: [number, number] = [hip[0] + shB[0], hip[1] + shB[1]];
  const handX = hip[0] + rotPt([18, -150], rot)[0];                    // hands plant a little behind the shoulders
  const armF = armIK(rot, SF, [handX + 8, floor - 14], true);
  const armB = armIK(rot, SB, [handX - 10, floor - 14], true);
  return { x: hip[0], y: hip[1], rot, pose: { lean: 0, headTilt: -rot * 0.55, armF, armB, legF: [0, 0], legB: [3, 0], handF: "open" } };
};
export const pushUpDepth = (t: number, reps: number, strength = 1) => {   // t 0..1 over the shot -> depth with reps down/up cycles
  if (reps <= 0) return 0;
  const k = Math.min(1, t * 1.08) * reps;
  return Math.pow(0.5 - 0.5 * Math.cos(k * 2 * Math.PI), 0.9) * strength;
};

// RUN: classic cartoon run cycle; ph advances 1 per stride pair.
export const runPose = (ph: number, energy = 1): { pose: TheoPose; bob: number } => {
  const a = ph * 2 * Math.PI, s = Math.sin(a), c = Math.cos(a);
  const legF: [number, number] = [38 * s * energy + 8, -(18 + 62 * Math.max(0, c)) * energy];
  const legB: [number, number] = [-38 * s * energy + 8, -(18 + 62 * Math.max(0, -c)) * energy];
  return {
    pose: { lean: 12 * energy, headTilt: -6, armF: [-40 * s * energy + 10, 88], armB: [40 * s * energy + 10, 88], legF, legB, handF: "fist" },
    bob: -12 * Math.abs(c) * energy,
  };
};

// SHADOW BOXING: guard -> jab (front) -> guard -> cross (back). Fists stay at chest height in guard (never touching the face).
export const boxPose = (ph: number, power = 1): TheoPose => {
  const p = ((ph % 1) + 1) % 1;
  const hit = (center: number) => Math.max(0, 1 - Math.abs(p - center) / 0.16);   // 0..1 punch extension around center
  const jab = ease(hit(0.22)), cross = ease(hit(0.72));
  const guardF: [number, number] = [36, 84], guardB: [number, number] = [30, 88];   // fists low at chest height, clear of the face
  const armF: [number, number] = [lerp(guardF[0], 90, jab), lerp(guardF[1], 6, jab)];
  const armB: [number, number] = [lerp(guardB[0], 96, cross), lerp(guardB[1], 2, cross)];
  return { lean: 6 + 8 * cross * power - 2 * jab, headTilt: -4, armF, armB, legF: [18, -12], legB: [-20, -8], handF: "fist", armStretch: 1 + 0.06 * (jab + cross) * power };
};

// ------------------------------------------------------------------ shots built from the loops
const RUG_FLOOR = 900;
export const PushUpShot: React.FC<ShotProps & { reps?: number; sky?: Sky; wide?: boolean; strength?: number; label?: string }> = ({ frame, duration, reps = 1, sky = "morning", wide = false, strength = 1, label }) => {
  const t = frame / duration;
  const done = Math.min(reps, Math.floor(Math.min(1, t * 1.08) * reps + 0.5));   // counts at the bottom of each rep
  const P = pushUp(470, RUG_FLOOR, pushUpDepth(t, reps, strength));
  return (
    <Frame>
      <Camera cx={wide ? lerp(470, 480, ease(t)) : lerp(600, 610, ease(t))} cy={wide ? 640 : lerp(760, 752, ease(t))} zoom={wide ? lerp(1.35, 1.42, ease(t)) : lerp(2.0, 2.12, ease(t))}>
        <Room sky={sky} frame={frame} clockH={5} clockM={40} />
        <TheoPuppet x={P.x} y={P.y} rot={P.rot} pose={P.pose} expr="determined" frame={frame} lookX={10} lookY={4} />
        {sky === "rain" ? <LightPool id="pus" x={360} y={320} r={1500} dark="#0B0A1C" darkness={0.5} /> : <MorningLight id="pus" frame={frame} />}
      </Camera>
      <Vignette id="pusv" strength={0.35} />
      {label && done > 0 && (
        <g transform={`translate(${wide ? 1180 : 1300} 250)`}>
          <circle r={86} fill="#E8B23A" stroke={INK} strokeWidth={7} />
          <text y={30} textAnchor="middle" fontFamily="'Helvetica Neue', Helvetica, Arial, sans-serif" fontWeight={900} fontSize={92} fill={INK}>{done}</text>
          <g transform="translate(0 150)"><rect x={-190} y={-38} width={380} height={64} rx={32} fill="#FFFFFF" stroke={INK} strokeWidth={5} />
            <text y={7} textAnchor="middle" fontFamily="'Helvetica Neue', Helvetica, Arial, sans-serif" fontWeight={800} fontSize={36} fill={INK}>{label}</text></g>
        </g>
      )}
    </Frame>
  );
};

const Frame: React.FC<{ children: React.ReactNode; bg?: string }> = ({ children, bg = "#000" }) => (
  <svg width={1920} height={1080} viewBox="0 0 1920 1080" xmlns="http://www.w3.org/2000/svg" style={{ display: "block" }}>
    <rect width={1920} height={1080} fill={bg} />
    {children}
  </svg>
);

// Running in place on a simple sunrise path with parallax speed lines (camera tracks him).
export const RunShot: React.FC<ShotProps & { energy?: number; sky?: "dawn" | "morning" }> = ({ frame, duration, energy = 1 }) => {
  const t = frame / duration;
  const ph = frame / (14 / Math.max(0.6, energy));
  const { pose, bob } = runPose(ph, energy);
  const scroll = (frame * 22 * energy) % 400;
  return (
    <Frame bg="#F6C9A0">
      <Camera cx={lerp(930, 940, ease(t))} cy={lerp(560, 552, ease(t))} zoom={lerp(1.7, 1.78, ease(t))}>
        <rect x={-200} y={-200} width={2400} height={900} fill="#F6C9A0" />
        <circle cx={1500} cy={520} r={120} fill="#FFE3A8" stroke={INK} strokeWidth={SW} />
        <path d="M-200,640 Q300,560 700,620 T1600,600 T2300,620 L2300,760 L-200,760 Z" fill="#9CC0A8" stroke={INK} strokeWidth={SW} />
        <rect x={-200} y={760} width={2400} height={600} fill="#C9A46A" />
        <line x1={-200} y1={760} x2={2200} y2={760} stroke={INK} strokeWidth={SW} />
        {Array.from({ length: 8 }).map((_, i) => <rect key={i} x={((i * 400 - scroll * 1.6) % 2800) - 200} y={830} width={150} height={16} rx={8} fill="#B08A52" />)}
        {Array.from({ length: 6 }).map((_, i) => <line key={`s${i}`} x1={((i * 360 - scroll * 2.4) % 2400) + 40} y1={520 + i * 40} x2={((i * 360 - scroll * 2.4) % 2400) + 180} y2={520 + i * 40} stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" opacity={0.6} />)}
        <TheoPuppet x={920} y={622 + bob} pose={pose} expr="determined" frame={frame} lookX={12} lookY={2} />
      </Camera>
      <Vignette id="runv" strength={0.3} />
    </Frame>
  );
};

export const BoxShot: React.FC<ShotProps & { power?: number; speed?: number; sky?: Sky }> = ({ frame, duration, power = 1, speed = 1, sky = "morning" }) => {
  const t = frame / duration;
  const ph = frame / (26 / speed);
  const bounce = Math.abs(Math.sin(frame * 0.4 * speed)) * 6;
  const pose = boxPose(ph, power);
  const punch = Math.max(Math.abs(pose.armF![1] - 84) / 78, Math.abs(pose.armB![1] - 88) / 86);
  return (
    <Frame>
      <Camera cx={lerp(1000, 1012, ease(t))} cy={lerp(600, 590, ease(t))} zoom={lerp(1.7, 1.8, ease(t))}>
        <Room sky={sky} frame={frame} clockH={5} clockM={45} />
        <TheoPuppet x={980} y={780 - bounce} pose={pose} expr="determined" frame={frame} lookX={12} lookY={0} />
        {punch > 0.8 && <g opacity={(punch - 0.8) * 5}>{[0, 1, 2].map((i) => <line key={i} x1={1220 + i * 10} y1={560 + i * 22} x2={1290 + i * 10} y2={560 + i * 22} stroke={INK} strokeWidth={5} strokeLinecap="round" />)}</g>}
        <MorningLight id="box" frame={frame} />
      </Camera>
      <Vignette id="boxv" strength={0.3} />
    </Frame>
  );
};

// Door opens; Theo jogs out into the sunrise (run loop translating through the door).
export const DoorJog: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = frame / duration;
  const open = ease(Math.min(1, t / 0.3));
  const x = lerp(1560, 2150, Math.max(0, (t - 0.18) / 0.82));
  const { pose, bob } = runPose(frame / 13, 0.9);
  const reach: TheoPose = { lean: 4, armF: [88, 6], armB: [-6, 10], legF: [6, -4], legB: [-6, -2], handF: "open" };
  const p = t < 0.22 ? reach : pose;
  return (
    <Frame>
      <Camera cx={lerp(1800, 1870, ease(t))} cy={600} zoom={lerp(1.75, 1.85, ease(t))}>
        <Room sky="dawn" frame={frame} clockH={5} clockM={48} />
        <g>
          <rect x={1824} y={404} width={232} height={456} fill="#5A4030" stroke={INK} strokeWidth={SW} />
          <rect x={1838} y={418} width={204} height={442} fill="#FFD08A" />
          <circle cx={1940} cy={560} r={70} fill="#FFF1C0" opacity={0.7 * open} />
          <path d={`M1838,860 L2042,860 L${2042 + 260 * open},1080 L${1838 - 120 * open},1080 Z`} fill="#FFE3A8" opacity={0.4 * open} />
          <path d={`M1838,418 L${1838 + 204 * (1 - open * 0.75)},${418 - 18 * open} L${1838 + 204 * (1 - open * 0.75)},${860 + 18 * open} L1838,860 Z`} fill="#B98252" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
        </g>
        <g opacity={x > 2040 ? Math.max(0, 1 - (x - 2040) / 90) : 1}>
          <TheoPuppet x={t < 0.22 ? 1640 : x} y={790 + (t < 0.22 ? 0 : bob)} pose={p} expr="grin" frame={frame} lookX={12} lookY={0} />
        </g>
        <LightPool id="dj" x={1940} y={640} r={1500} dark="#FF9A4A" darkness={0.1} glow="#FFE3A8" glowStrength={0.4 * open} glowR={700} />
      </Camera>
      <Vignette id="djv" strength={0.3} />
    </Frame>
  );
};
