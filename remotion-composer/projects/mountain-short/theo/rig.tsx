import React from "react";
import { C, INK, SW, Head, Limb, Expr, Pt } from "./art";

// Data-driven full-body Theo. Pure SVG (no Remotion imports).
// Local space: origin = hip center, facing screen right, y down. Units = room px (same scale as the seated rig).
// Angles in degrees measured from "straight down"; positive swings FORWARD (toward +x when facing right).
// The head is the approved Head from art.tsx, never redrawn.

export type TheoPose = {
  lean?: number; // torso rotation about the hip
  headTilt?: number; headDX?: number; headDY?: number;
  armF?: [number, number]; // front arm: shoulder, elbow (elbow is relative to upper arm)
  armB?: [number, number]; // back arm
  legF?: [number, number]; // front leg: hip, knee (relative; negative bends the shin back)
  legB?: [number, number];
  handF?: "fist" | "thumb" | "open";
  armStretch?: number; // squash & stretch on arm length (1 = normal)
  armsBehindHead?: boolean; // draw the front arm behind the head (overhead stretch)
  propF?: "phone" | "marker" | "sheet" | "sneakers" | "staff" | "none";
  propB?: "staff" | "none";
  yaw?: number;   // head yaw: 0 = approved 3/4 head, 1 = side profile matching the side-view body
};

const UPPER = 80, FORE = 74, THIGH = 80, SHIN = 78;
const rad = (d: number) => (d * Math.PI) / 180;
const fk = (o: Pt, deg: number, len: number): Pt => [o[0] + Math.sin(rad(deg)) * len, o[1] + Math.cos(rad(deg)) * len];

// Named pose presets (the pose library). Parts not named fall back to DEFAULT.
export const DEFAULT: Required<Omit<TheoPose, "propF" | "handF" | "armStretch" | "armsBehindHead">> = {
  lean: 0, headTilt: 0, headDX: 0, headDY: 0, armF: [6, 26], armB: [-6, 22], legF: [6, -4], legB: [-6, -2],
};
export const POSES: Record<string, TheoPose> = {
  stand_idle: {},
  stretch_up: { lean: -6, headTilt: -10, headDY: -6, armF: [150, 15], armB: [-150, 0], armStretch: 1.35, armsBehindHead: true, legF: [4, 0], legB: [-4, 0], handF: "fist" },
  thumbs_up: { armF: [70, 70], handF: "thumb" },
  walk_contact_a: { lean: 6, legF: [28, -6], legB: [-24, -10], armF: [-20, 20], armB: [22, 20] },
  walk_contact_b: { lean: 6, legF: [-24, -10], legB: [28, -6], armF: [22, 20], armB: [-20, 20] },
  vacuum_push: { lean: 14, armF: [62, 10], armB: [52, 18], legF: [24, -8], legB: [-18, -12], handF: "fist" },
  reach_board: { lean: 6, armF: [98, 34], armB: [10, 30], headTilt: -6, handF: "fist", propF: "marker" },
  drawer_push: { lean: 10, armF: [78, 4], armB: [64, 10], legF: [14, -4], legB: [-12, -4], handF: "open" },
  phone_hold: { armF: [40, 92], armB: [20, 96], headTilt: 10, headDX: 6, handF: "fist", propF: "phone" },
  sit_low: { lean: -22, legF: [86, -84], legB: [80, -80], armF: [30, 60], armB: [16, 70], headTilt: 6 }, // beanbag
  lie_back_phone: { lean: 0, armF: [110, 30], armB: [100, 36], legF: [6, 0], legB: [-4, 0], handF: "fist", propF: "phone" }, // use rot -90
  stand_small: { armF: [4, 6], armB: [-4, 6], headTilt: -14, headDY: -4 }, // looking up at something huge
  hold_sheet: { armF: [60, 60], armB: [50, 66], propF: "sheet", headTilt: 8 },
};

export const mixPose = (a: TheoPose, b: TheoPose, t: number): TheoPose => {
  const A = { ...DEFAULT, ...a }, B = { ...DEFAULT, ...b };
  const l = (x: number, y: number) => x + (y - x) * t;
  const l2 = (x: [number, number], y: [number, number]): [number, number] => [l(x[0], y[0]), l(x[1], y[1])];
  return {
    lean: l(A.lean, B.lean), headTilt: l(A.headTilt, B.headTilt), headDX: l(A.headDX, B.headDX), headDY: l(A.headDY, B.headDY),
    armF: l2(A.armF, B.armF), armB: l2(A.armB, B.armB), legF: l2(A.legF, B.legF), legB: l2(A.legB, B.legB),
    handF: t < 0.5 ? a.handF : b.handF, propF: t < 0.5 ? a.propF : b.propF,
    armStretch: l(a.armStretch ?? 1, b.armStretch ?? 1), armsBehindHead: t < 0.5 ? a.armsBehindHead : b.armsBehindHead,
  };
};

export const Phone: React.FC<{ x: number; y: number; r?: number; s?: number; glow?: boolean }> = ({ x, y, r = 0, s = 1, glow = true }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
    <rect x={-20} y={-34} width={40} height={68} rx={7} fill="#20222A" stroke={INK} strokeWidth={4} />
    <rect x={-15} y={-28} width={30} height={54} rx={3} fill={glow ? "#7FD4FF" : "#2A3040"} />
  </g>
);

const Hand: React.FC<{ p: Pt; kind?: "fist" | "thumb" | "open"; ang: number; back?: boolean }> = ({ p, kind = "fist", ang, back }) => {
  const col = back ? C.skinShade : C.skin;
  // simple mitten: palm block along the forearm + a visible thumb on the front side
  return (
    <g transform={`translate(${p[0]} ${p[1]}) rotate(${-ang})`}>
      <ellipse cx={13} cy={kind === "open" ? 6 : 2} rx={7} ry={12} fill={col} stroke={INK} strokeWidth={4} transform={`rotate(${kind === "thumb" ? 160 : -28} 13 4)`} />
      <path d={kind === "open" ? "M-14,-10 L-14,20 Q-14,38 0,38 Q14,38 14,20 L14,-10 Z" : "M-15,-10 L-15,14 Q-15,30 0,30 Q15,30 15,14 L15,-10 Z"} fill={col} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      {kind !== "open" && <path d="M-8,16 L8,16" stroke={INK} strokeWidth={2.5} opacity={0.5} />}
    </g>
  );
};

export type Outfit = { top?: string; topShade?: string; pants?: string; pantsB?: string; shoe?: string; longCoat?: boolean };
export const TheoPuppet: React.FC<{
  x: number; y: number; s?: number; rot?: number; flip?: boolean;
  pose: TheoPose; expr: Expr; frame: number; lookX?: number; lookY?: number; talk?: number; glassesY?: number; wind?: number; eyesClosed?: boolean;
  backpack?: boolean; gust?: number; outfit?: Outfit; head?: (frame: number) => React.ReactNode; shadow?: boolean; dust?: number;
}> = ({ x, y, s = 1, rot = 0, flip = false, pose, expr, frame, lookX = 6, lookY = 4, talk, glassesY, wind, eyesClosed, backpack = false, gust = 0, outfit, head, shadow = true, dust = 0 }) => {
  const O = { top: C.hoodie, topShade: C.hoodieShade, pants: C.pants, pantsB: "#3C3F48", shoe: "#FFFFFF", longCoat: false, ...(outfit ?? {}) };
  const flap = Math.sin(frame * 0.55) * 8 * gust + Math.sin(frame * 1.3) * 3 * gust;
  const P0 = { ...DEFAULT, ...pose };
  // v2.1 secondary motion: slow head sway + tiny arm drift (never large enough to change the pose or reach the face)
  const sway = Math.sin(frame * 0.055 + x * 0.013) * 2.6 + Math.sin(frame * 0.021) * 1.4;
  const drift = Math.sin(frame * 0.07 + 1.3) * 2.2;
  const P = { ...P0, headTilt: P0.headTilt + sway, armF: [P0.armF[0] + drift, P0.armF[1]] as [number, number], armB: [P0.armB[0] - drift * 0.7, P0.armB[1]] as [number, number] };
  const breathe = Math.sin(frame * 0.12) * 3.2;
  // legs (not affected by lean)
  const hipF: Pt = [14, -6], hipB: Pt = [-14, -6];
  const kneeF = fk(hipF, P.legF[0], THIGH), footF = fk(kneeF, P.legF[0] + P.legF[1], SHIN);
  const kneeB = fk(hipB, P.legB[0], THIGH), footB = fk(kneeB, P.legB[0] + P.legB[1], SHIN);
  // arms in torso space
  const shF: Pt = [22, -172 + breathe * 0.4], shB: Pt = [-14, -170 + breathe * 0.4];
  const k = pose.armStretch ?? 1;
  // hands never come near the face: if a hand would land within reach of the head, swing that arm down until it is clear
  const headC: Pt = [12 + (P.headDX ?? 0), -278 + (P.headDY ?? 0)];
  const clear = (sh: Pt, arm: [number, number]): [number, number] => {
    let a = [...arm] as [number, number];
    for (let i = 0; i < 14 && !pose.armsBehindHead; i++) {
      const el = fk(sh, a[0], UPPER * k), ha = fk(el, a[0] + a[1], FORE * k);
      if (Math.hypot(ha[0] - headC[0], ha[1] - headC[1]) > 158) break;
      a = [a[0] - 9 * Math.sign(a[0] || 1), Math.max(10, a[1] - 6)];
    }
    return a;
  };
  P.armF = clear(shF, P.armF as [number, number]); P.armB = clear(shB, P.armB as [number, number]);
  const elF = fk(shF, P.armF[0], UPPER * k), haF = fk(elF, P.armF[0] + P.armF[1], FORE * k);
  const elB = fk(shB, P.armB[0], UPPER * k), haB = fk(elB, P.armB[0] + P.armB[1], FORE * k);
  const path3 = (a: Pt, b: Pt, c: Pt) => `M${a[0]},${a[1]} L${b[0]},${b[1]} L${c[0]},${c[1]}`;
  const shoe = (f: Pt, deg: number) => (
    <g transform={`translate(${f[0]} ${f[1]}) rotate(${-deg * 0.6})`}>
      <ellipse cx={16} cy={6} rx={34} ry={15} fill={O.shoe} stroke={INK} strokeWidth={SW} />
    </g>
  );
  const prop = (h: Pt, ang: number) => {
    if (P.propF === "phone") return <Phone x={h[0] + 18} y={h[1] - 6} r={-ang * 0.3 - 10} s={0.9} />;
    if (P.propF === "marker") return <rect x={h[0] + 8} y={h[1] - 34} width={12} height={44} rx={4} fill="#5E7FB8" stroke={INK} strokeWidth={4} transform={`rotate(${30} ${h[0]} ${h[1]})`} />;
    if (P.propF === "sneakers") return <g transform={`translate(${h[0] + 6} ${h[1] + 30})`}>{[0, 1].map((i) => <g key={i} transform={`translate(${i * 14 - 20} ${i * 10})`}><path d="M-34,6 L-34,-14 Q-20,-16 -10,-26 L2,-14 Q20,-10 34,-6 Q38,0 36,8 Z" fill="#FFFFFF" stroke={INK} strokeWidth={4} strokeLinejoin="round" /><path d="M-34,10 L36,10" stroke="#E0806A" strokeWidth={6} /></g>)}</g>;
    if (P.propF === "staff") return <line x1={h[0] + 4} y1={h[1] - 70} x2={h[0] + 30} y2={h[1] + 230} stroke="#6B4E36" strokeWidth={14} strokeLinecap="round" />;
    if (P.propF === "sheet") return <g transform={`translate(${h[0] + 14} ${h[1] - 40}) rotate(8)`}><rect x={0} y={0} width={86} height={112} fill="#FFFFFF" stroke={INK} strokeWidth={4} />{[20, 36, 52, 68, 84].map((ly) => <line key={ly} x1={12} y1={ly} x2={72} y2={ly} stroke="#9AA3B5" strokeWidth={3} />)}</g>;
    return null;
  };
  const frontArm = (
    <g>
      <Limb d={path3(shF, elF, haF)} color={O.top} w={44} />
      {prop(haF, P.armF[0] + P.armF[1])}
      <Hand p={haF} kind={P.handF} ang={P.armF[0] + P.armF[1]} />
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${flip ? -s : s} ${s})`}>
      {/* contact shadows under both feet + dust where he steps */}
      {shadow && [footB, footF].map((f, i) => <ellipse key={`sh${i}`} cx={f[0] + 16} cy={f[1] + 22} rx={44} ry={9} fill="#000" opacity={0.28} />)}
      {dust > 0.02 && [footF, footB].map((f, i) => <g key={`du${i}`} opacity={dust * (i ? 0.6 : 1)}>{[0, 1, 2].map((j) => <circle key={j} cx={f[0] - 10 - j * 22} cy={f[1] + 14 - j * 6} r={10 + j * 5 + dust * 6} fill="#C9B8A0" opacity={0.45 - j * 0.1} />)}</g>)}
      {/* back leg + back arm */}
      <Limb d={path3(hipB, kneeB, footB)} color={O.pantsB} w={46} />
      {shoe(footB, P.legB[0] + P.legB[1])}
      <g transform={`rotate(${P.lean} 0 0)`}>
        {pose.propB === "staff" && <line x1={haB[0] + 2} y1={haB[1] - 80} x2={haB[0] + 20} y2={haB[1] + 240} stroke="#6B4E36" strokeWidth={14} strokeLinecap="round" />}
        <Limb d={path3(shB, elB, haB)} color={O.topShade} w={40} />
        <Hand p={haB} ang={P.armB[0] + P.armB[1]} back />
      </g>
      {/* front leg */}
      <Limb d={path3(hipF, kneeF, footF)} color={O.pants} w={48} />
      {shoe(footF, P.legF[0] + P.legF[1])}
      <g transform={`rotate(${P.lean} 0 0)`}>
        {/* backpack (behind the torso) */}
        {backpack && <g>
          <rect x={-112} y={-188 + breathe} width={64} height={158} rx={24} fill="#5A6B44" stroke={INK} strokeWidth={SW} />
          <rect x={-104} y={-104 + breathe} width={48} height={44} rx={10} fill="#4A5A36" stroke={INK} strokeWidth={4} />
          <rect x={-100} y={-206 + breathe} width={40} height={22} rx={8} fill="#B5482F" stroke={INK} strokeWidth={4} />
        </g>}
        {/* torso: oversized hoodie (or a long coat for the traveler); the hem flutters in the wind */}
        <path d={O.longCoat
          ? `M-64,96 C-74,-70 -60,${-150 + breathe} -40,${-186 + breathe} C-10,${-200 + breathe} 30,${-200 + breathe} 48,${-184 + breathe} C66,-140 70,-40 ${66 + flap},96 Z`
          : `M-60,6 C-70,-70 -60,${-150 + breathe} -40,${-186 + breathe} C-10,${-200 + breathe} 30,${-200 + breathe} 48,${-184 + breathe} C66,-140 66,-60 58,6 L${-60 - flap},${6 + flap * 0.3} Z`} fill={O.top} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
        {!O.longCoat && <path d="M-58,-4 L56,-4" stroke={O.topShade} strokeWidth={8} />}
        {O.longCoat && <path d="M8,-176 L4,94" stroke={O.topShade} strokeWidth={6} />}
        {!O.longCoat && <path d="M-20,-60 Q8,-52 36,-60" fill="none" stroke={O.topShade} strokeWidth={6} />}
        {!O.longCoat && <path d={`M14,-176 L${10 + flap * 0.6},-130 M26,-176 L${24 + flap * 0.5},-134`} stroke={INK} strokeWidth={3} />}
        <ellipse cx={2} cy={-186 + breathe} rx={50} ry={26} fill={O.topShade} stroke={INK} strokeWidth={SW} />
        {backpack && <path d={`M30,${-184 + breathe} C34,-140 24,-90 4,-40`} fill="none" stroke="#3E4A2E" strokeWidth={12} strokeLinecap="round" />}
        {pose.armsBehindHead && frontArm}
        {/* head (approved art, unchanged): art center (985,425) -> neck + offset */}
        <g transform={`translate(${12 + P.headDX} ${-278 + P.headDY + breathe}) rotate(${P.headTilt}) translate(-985 -425)`}>
          {head ? head(frame) : <Head expr={expr} frame={frame} lookX={lookX} lookY={lookY} talk={talk} glassesY={glassesY} wind={wind} eyesClosed={eyesClosed} yaw={pose.yaw ?? 0.82} />}
        </g>
        {!pose.armsBehindHead && frontArm}
      </g>
    </g>
  );
};

// Back-of-head / over-the-shoulder Theo (shot 14). Origin = head center. Facing away, slightly to the right.
export const TheoBackHead: React.FC<{ x: number; y: number; s?: number; frame: number }> = ({ x, y, s = 1, frame }) => {
  const bounce = Math.sin(frame * 0.25) * 3;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* shoulders + hood */}
      <path d="M-190,260 C-180,170 -120,120 0,118 C120,120 180,170 196,260 Z" fill={C.hoodie} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
      <ellipse cx={0} cy={112} rx={98} ry={40} fill={C.hoodieShade} stroke={INK} strokeWidth={SW} />
      <circle cx={0} cy={0} r={108} fill={C.skin} stroke={INK} strokeWidth={SW} />
      <circle cx={100} cy={14} r={20} fill={C.skin} stroke={INK} strokeWidth={SW} />
      <line x1={104} y1={2} x2={150} y2={-6} stroke={INK} strokeWidth={5} />
      <path d={`M-104,30 C-120,-80 -50,${-112 + bounce} 10,-110 C80,-106 118,-50 98,10 C70,30 40,56 0,58 C-40,58 -80,50 -104,30 Z`} fill={C.hair} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
      <path d="M-40,20 Q0,40 40,22" fill="none" stroke="#3A2416" strokeWidth={5} />
    </g>
  );
};

// Close-up insert hand (the only new detailed drawing of Theo's body). Facing right, palm down.
// Origin = palm center. grip: point (index out), pinch (thumb+index meet), flat, curl.
export const InsertHand: React.FC<{ x: number; y: number; s?: number; r?: number; grip: "point" | "pinch" | "flat" | "curl"; press?: number; frame?: number }> = ({ x, y, s = 1, r = 0, grip, press = 0 }) => {
  const fingers: [number, number, number][] = [[-34, 104, 26], [-11, 116, 27], [12, 110, 26], [33, 88, 23]]; // y, len, width
  const lenFor = (i: number, len: number) => (grip === "flat" ? len : grip === "point" ? (i === 1 ? len : 42) : grip === "pinch" ? (i === 1 ? 92 : 46) : 44);
  const capsule = (y0: number, len: number, w: number, drop: number, key: number) => {
    const d = `M48,${y0} Q${48 + len * 0.6},${y0 + drop * 0.3} ${48 + len},${y0 + drop}`;
    return (
      <g key={key}>
        <path d={d} fill="none" stroke={INK} strokeWidth={w + 10} strokeLinecap="round" />
        <path d={d} fill="none" stroke={C.skin} strokeWidth={w} strokeLinecap="round" />
      </g>
    );
  };
  const thumbEnd: Pt = grip === "pinch" ? [146, -18] : grip === "curl" || grip === "point" ? [78, -24] : [96, -78];
  return (
    <g transform={`translate(${x} ${y + press * 10}) rotate(${r}) scale(${s})`}>
      {/* sleeve cuff */}
      <rect x={-200} y={-66} width={140} height={132} rx={22} fill={C.hoodie} stroke={INK} strokeWidth={SW} />
      {[-170, -145, -120, -95].map((cx) => <line key={cx} x1={cx} y1={-60} x2={cx} y2={60} stroke={C.hoodieShade} strokeWidth={5} />)}
      {/* fingers behind palm, back to front */}
      {[3, 2, 0].map((i) => capsule(fingers[i][0], lenFor(i, fingers[i][1]), fingers[i][2], grip === "flat" ? 6 : grip === "point" ? 26 : 30, i))}
      <ellipse cx={0} cy={0} rx={78} ry={58} fill={C.skin} stroke={INK} strokeWidth={SW} />
      {capsule(fingers[1][0], lenFor(1, fingers[1][1]), fingers[1][2], grip === "point" ? 14 + press * 10 : grip === "pinch" ? -4 : 28, 1)}
      <path d="M-10,-30 Q20,-26 40,-34" fill="none" stroke={C.skinShade} strokeWidth={5} strokeLinecap="round" />
      <path d={`M10,-46 Q60,-70 ${thumbEnd[0]},${thumbEnd[1]}`} fill="none" stroke={INK} strokeWidth={36} strokeLinecap="round" />
      <path d={`M10,-46 Q60,-70 ${thumbEnd[0]},${thumbEnd[1]}`} fill="none" stroke={C.skin} strokeWidth={26} strokeLinecap="round" />
    </g>
  );
};

// ---------------------------------------------------------------- the old traveler's head (same art style and head space as Theo: centre 985,425)
export const TravelerHead: React.FC<{ frame: number; talk?: number; look?: number; raise?: number; yaw?: number }> = ({ frame, talk = 0, look = 6, raise = 0, yaw = 0 }) => {
  // yaw: 0 = original 3/4 head, 1 = side profile facing right (flip the puppet to face left)
  const blink = frame % 104 < 4;
  const BEARD = "#C9C6BE", BEARD_D = "#A9A59C", SKIN = "#E7C3A0";
  const lift = -10 * raise - 3 * Math.sin(frame * 0.08);
  const farO = Math.min(1, Math.max(0, (0.56 - yaw) / 0.06));
  const sq = (cx: number, dx: number, k: number) => `translate(${cx + dx} 0) scale(${k} 1) translate(${-cx} 0)`;
  const farT = sq(960, 44 * yaw, Math.max(0.02, 1 - 0.95 * yaw)), nearT = sq(1030, 34 * yaw, 1 - 0.25 * yaw);
  const earX = 902 + 56 * yaw;
  const eye = (ex: number, ey: number, i: number) => (
    <g key={i} transform={i ? nearT : farT} opacity={i ? 1 : farO}>
      {blink ? <path d={`M${ex - 16},${ey} q16,8 32,0`} stroke={INK} strokeWidth={5} fill="none" /> : <g>
        <ellipse cx={ex} cy={ey} rx={14} ry={13} fill="#FFFFFF" stroke={INK} strokeWidth={4} />
        <circle cx={ex + look * 0.6} cy={ey} r={6.5} fill={INK} /><circle cx={ex + look * 0.6 - 2} cy={ey - 2.5} r={2} fill="#FFFFFF" />
        {/* smiling lower lid: warm, kind eyes */}
        <path d={`M${ex - 16},${ey + 8} Q${ex},${ey + 1} ${ex + 16},${ey + 8} L${ex + 16},${ey + 16} L${ex - 16},${ey + 16} Z`} fill={SKIN} />
        <path d={`M${ex - 15},${ey + 8} Q${ex},${ey + 1} ${ex + 15},${ey + 8}`} stroke={INK} strokeWidth={4} fill="none" />
      </g>}
      {[0, 1, 2].map((c) => <path key={c} d={`M${ex + (i ? 18 : -18)},${ey - 4 + c * 7} l${i ? 11 : -11},${-4 + c * 5}`} stroke="#B48A6A" strokeWidth={3} />)}
      {/* expressive bushy brows: arch and lift */}
      <path d={`M${ex - 26},${ey - 22 + lift + (i ? 2 : 0)} Q${ex},${ey - 40 + lift} ${ex + 26},${ey - 26 + lift}`} stroke={BEARD} strokeWidth={13} fill="none" strokeLinecap="round" />
    </g>
  );
  return (
    <g>
      {yaw < 0.5 && <circle cx={earX} cy={438} r={20} fill={SKIN} stroke={INK} strokeWidth={SW} />}
      <circle cx={985} cy={425} r={104} fill={SKIN} stroke={INK} strokeWidth={SW} />
      {yaw >= 0.5 && <g>
        <path d={`M${earX + 6},420 C${earX - 22},412 ${earX - 24},468 ${earX + 4},466`} fill={SKIN} stroke={INK} strokeWidth={5} strokeLinecap="round" />
        <path d={`M${earX + 2},432 C${earX - 10},432 ${earX - 10},452 ${earX + 2},452`} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
      </g>}
      {/* beard + mustache + smile shift toward the facing side and narrow in profile */}
      <g transform={sq(1000, 44 * yaw, 1 - 0.3 * yaw)}>
        <path d="M910,452 C900,560 950,640 1010,660 C1070,640 1096,560 1086,452 C1060,500 1030,512 1000,512 C966,512 936,496 910,452 Z" fill={BEARD} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
        {[952, 990, 1030, 1062].map((bx, i) => <path key={i} d={`M${bx},${528 + (i % 2) * 10} q${4 - i * 2},50 ${-6 + i * 3},100`} fill="none" stroke={BEARD_D} strokeWidth={5} />)}
        <path d={`M992,${498 + talk * 4} Q1016,${514 + talk * 10} 1044,${498 + talk * 4}`} fill={talk > 0.1 ? "#5A1E24" : "none"} stroke={INK} strokeWidth={5} strokeLinecap="round" />
        <path d="M950,486 C978,470 1030,470 1062,486 C1040,496 1000,494 950,486 Z" fill="#B8B4AA" stroke={INK} strokeWidth={4} />
      </g>
      {yaw > 0.4
        ? <path d={`M${1078 + 8 * yaw},404 Q${1112 + 10 * yaw},436 ${1076 + 8 * yaw},458`} fill={SKIN} stroke={INK} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
        : <path d={`M${1052 + 40 * yaw},424 q18,20 -2,38`} fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />}
      <ellipse cx={952} cy={462} rx={14} ry={8} fill="#F08A8A" opacity={0.3 * farO} /><ellipse cx={1064 + 6 * yaw} cy={458} rx={11} ry={7} fill="#F08A8A" opacity={0.3} />
      {[[960, 412], [1030, 408]].map(([ex, ey], i) => eye(ex, ey, i))}
      <path d="M846,336 Q985,300 1132,330 Q1100,350 985,346 Q880,350 846,336 Z" fill="#5A4C40" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
      <path d="M908,334 C904,250 1066,240 1070,330 Z" fill="#6A5A4C" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
      <path d="M908,318 C960,306 1020,306 1068,316" stroke="#3E342C" strokeWidth={14} fill="none" />
    </g>
  );
};
export const TRAVELER_OUTFIT: Outfit = { top: "#6B7A64", topShade: "#55624F", pants: "#4A4740", pantsB: "#3E3B35", shoe: "#5A4636", longCoat: true };
