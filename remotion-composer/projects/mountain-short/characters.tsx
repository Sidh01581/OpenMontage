import React from "react";
import { INK, lerp } from "./world";

// Original characters for THE MOUNTAIN THAT DIDN'T MOVE. Pure SVG.
// Climber: young, rust-red jacket, dark beanie, big olive backpack. Traveler: tall old man, long grey-green coat, wide hat, white beard, staff.
const rad = (d: number) => (d * Math.PI) / 180;
type Pt = [number, number];
const fk = (o: Pt, deg: number, len: number): Pt => [o[0] + Math.sin(rad(deg)) * len, o[1] + Math.cos(rad(deg)) * len];
const mixHex = (a: string, b: string, t: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return "#" + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, "0")).join("");
};
const limb = (a: Pt, b: Pt, c: Pt) => `M${a[0]},${a[1]} L${b[0]},${b[1]} L${c[0]},${c[1]}`;

export type Pose = { lean?: number; head?: number; armF?: [number, number]; armB?: [number, number]; legF?: [number, number]; legB?: [number, number]; hipDrop?: number };
export const POSE: Record<string, Pose> = {
  stand: { lean: 0, head: 0, armF: [8, 8], armB: [-6, 8], legF: [4, 0], legB: [-4, 0] },
  lookUp: { lean: -4, head: -24, armF: [6, 10], armB: [-4, 10], legF: [4, 0], legB: [-4, 0] },
  climbA: { lean: 22, head: -6, armF: [70, 40], armB: [-20, 30], legF: [44, -50], legB: [-14, -10] },
  climbB: { lean: 22, head: -6, armF: [-16, 30], armB: [62, 40], legF: [-10, -12], legB: [42, -52] },
  trudge: { lean: 14, head: 18, armF: [4, 6], armB: [-2, 6], legF: [16, -8], legB: [-14, -6] },
  kneel: { lean: 18, head: 22, armF: [10, 20], armB: [4, 24], legF: [80, -96], legB: [10, -100], hipDrop: 70 },
  sit: { lean: 6, head: -16, armF: [40, 40], armB: [30, 46], legF: [84, -80], legB: [78, -86], hipDrop: 0 },
  slip: { lean: -16, head: -12, armF: [110, 10], armB: [-60, 20], legF: [40, 0], legB: [-24, -30] },
  turnBack: { lean: 6, head: 10, armF: [-6, 8], armB: [4, 8], legF: [-12, -4], legB: [10, -4] },
  strap: { lean: 0, head: 6, armF: [40, 140], armB: [34, 146], legF: [4, 0], legB: [-4, 0] },
  stumble: { lean: 30, head: -4, armF: [96, -10], armB: [20, 40], legF: [30, -30], legB: [-20, -6] },
  triumph: { lean: -2, head: -10, armF: [150, 10], armB: [-150, 0], legF: [6, 0], legB: [-6, 0] },
};
export const mixPose = (a: Pose, b: Pose, t: number): Pose => {
  const l = (x = 0, y = 0) => lerp(x, y, t); const l2 = (x: [number, number] = [0, 0], y: [number, number] = [0, 0]): [number, number] => [l(x[0], y[0]), l(x[1], y[1])];
  return { lean: l(a.lean, b.lean), head: l(a.head, b.head), armF: l2(a.armF, b.armF), armB: l2(a.armB, b.armB), legF: l2(a.legF, b.legF), legB: l2(a.legB, b.legB), hipDrop: l(a.hipDrop, b.hipDrop) };
};

const CLR = { jacket: "#A3462F", jacketD: "#7A3324", pants: "#2E3442", pack: "#55603F", packD: "#3E4730", beanie: "#2B3142", skin: "#D9A884", boot: "#3A2A22" };

// Full-body climber (side view, facing right). Origin = hip. Height ~360 px at s=1. sil 0..1 = silhouette amount; rim = rim-light color.
export const Climber: React.FC<{ x: number; y: number; s?: number; flip?: boolean; pose: Pose; frame: number; sil?: number; rim?: string; shade?: string }> =
  ({ x, y, s = 1, flip = false, pose, frame, sil = 0.35, rim = "#F2C9A6", shade = "#1C2030" }) => {
  const P = { ...POSE.stand, ...pose };
  const breathe = Math.sin(frame * 0.12) * 2;
  const c = (k: keyof typeof CLR) => mixHex(CLR[k], shade, sil);
  const hip: Pt = [0, P.hipDrop ?? 0];
  const kneeF = fk(hip, P.legF![0], 82), footF = fk(kneeF, P.legF![0] + P.legF![1], 80);
  const kneeB = fk(hip, P.legB![0], 82), footB = fk(kneeB, P.legB![0] + P.legB![1], 80);
  const body = (dx: number, dy: number, mono?: string) => {
    const col = (k: keyof typeof CLR) => mono ?? c(k);
    return (
      <g transform={`translate(${dx} ${dy})`}>
        {/* back leg */}
        <path d={limb(hip, kneeB, footB)} fill="none" stroke={col("pants")} strokeWidth={30} strokeLinecap="round" strokeLinejoin="round" />
        <ellipse cx={footB[0] + 12} cy={footB[1] + 4} rx={22} ry={11} fill={col("boot")} />
        <g transform={`translate(${hip[0]} ${hip[1]}) rotate(${P.lean})`}>
          {/* back arm */}
          {(() => { const sh: Pt = [-6, -112 + breathe * 0.4]; const el = fk(sh, P.armB![0], 62), ha = fk(el, P.armB![0] + P.armB![1], 58);
            return <g><path d={limb(sh, el, ha)} fill="none" stroke={col("jacketD")} strokeWidth={24} strokeLinecap="round" strokeLinejoin="round" /><circle cx={ha[0]} cy={ha[1]} r={12} fill={col("skin")} /></g>; })()}
          {/* backpack */}
          <rect x={-66} y={-124 + breathe} width={52} height={104} rx={18} fill={col("pack")} />
          <rect x={-60} y={-70 + breathe} width={40} height={28} rx={8} fill={col("packD")} />
          {/* torso (jacket) */}
          <path d={`M-26,6 C-34,-50 -30,${-100 + breathe} -18,${-124 + breathe} C0,${-134 + breathe} 20,${-130 + breathe} 26,${-116 + breathe} C34,-80 32,-30 26,6 Z`} fill={col("jacket")} />
          <path d={`M-10,${-118 + breathe} L-14,-20`} stroke={col("packD")} strokeWidth={6} />
          {/* head */}
          <g transform={`translate(6 ${-150 + breathe}) rotate(${P.head})`}>
            <circle cx={0} cy={0} r={30} fill={col("skin")} />
            <path d="M-31,-4 C-30,-34 30,-38 32,-6 C20,-14 -18,-14 -31,-4 Z" fill={col("beanie")} />
            <rect x={-32} y={-10} width={64} height={10} rx={5} fill={col("beanie")} />
            {!mono && sil < 0.8 && <circle cx={17} cy={4} r={3.2} fill={INK} opacity={1 - sil} />}
          </g>
          {/* front arm */}
          {(() => { const sh: Pt = [10, -110 + breathe * 0.4]; const el = fk(sh, P.armF![0], 62), ha = fk(el, P.armF![0] + P.armF![1], 58);
            return <g><path d={limb(sh, el, ha)} fill="none" stroke={col("jacket")} strokeWidth={26} strokeLinecap="round" strokeLinejoin="round" /><circle cx={ha[0]} cy={ha[1]} r={13} fill={col("skin")} /></g>; })()}
        </g>
        {/* front leg */}
        <path d={limb(hip, kneeF, footF)} fill="none" stroke={col("pants")} strokeWidth={32} strokeLinecap="round" strokeLinejoin="round" />
        <ellipse cx={footF[0] + 12} cy={footF[1] + 4} rx={23} ry={12} fill={col("boot")} />
      </g>
    );
  };
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      {body(-4, -3, rim)}
      {body(0, 0)}
    </g>
  );
};

// Climber close-up (3/4, facing right). expr: tired | frustrated | wonder | determined | calm. look: [dx, dy] pupils.
export const ClimberFace: React.FC<{ x: number; y: number; s?: number; expr: string; look?: Pt; frame: number; rim?: string; light?: string; breath?: number; sweat?: boolean }> =
  ({ x, y, s = 1, expr, look = [6, -4], frame, rim = "#F2C9A6", light = "#000", breath = 0, sweat = false }) => {
  const blink = frame % 96 < 4;
  const lid = { tired: 0.55, frustrated: 0.35, wonder: 0.0, determined: 0.25, calm: 0.3 }[expr] ?? 0.3;
  const brow = { tired: [8, -4], frustrated: [-10, 14], wonder: [-14, -10], determined: [6, 10], calm: [0, 0] }[expr] ?? [0, 0];
  const mouth = { tired: "M40,108 Q62,100 84,110", frustrated: "M42,112 Q64,100 86,112", wonder: "M52,104 Q64,120 78,104 Q64,112 52,104 Z", determined: "M42,104 L84,102", calm: "M44,104 Q64,114 84,104" }[expr] ?? "M44,104 L84,104";
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* jacket collar + strap */}
      <path d="M-230,420 C-200,250 -110,210 0,206 C120,208 210,250 240,420 Z" fill={CLR.jacket} />
      <path d="M-60,212 L-40,420" stroke={CLR.packD} strokeWidth={26} />
      <path d="M-120,250 C-80,200 60,196 120,240 L100,270 C40,236 -60,240 -100,276 Z" fill={CLR.jacketD} />
      {/* neck + head */}
      <rect x={-46} y={140} width={92} height={90} fill="#C99674" />
      <ellipse cx={0} cy={20} rx={150} ry={170} fill={CLR.skin} />
      <ellipse cx={-128} cy={40} rx={26} ry={40} fill="#C99674" />
      {/* rim light on the lit cheek */}
      <path d="M140,-40 C160,20 150,110 100,170" fill="none" stroke={rim} strokeWidth={10} strokeLinecap="round" opacity={0.8} />
      {/* beanie */}
      <path d="M-158,-30 C-160,-190 160,-210 162,-40 C80,-66 -80,-66 -158,-30 Z" fill={CLR.beanie} />
      <rect x={-162} y={-58} width={326} height={50} rx={24} fill="#353C52" />
      <path d="M-100,-150 L-90,-70 M-40,-170 L-36,-66 M20,-174 L22,-66 M80,-160 L82,-70" stroke="#232838" strokeWidth={6} />
      {/* brows */}
      <path d={`M-10,${-14 + brow[0]} Q30,${-30 + brow[0]} 70,${-18 + brow[1]}`} fill="none" stroke="#3A2A22" strokeWidth={12} strokeLinecap="round" />
      <path d={`M96,${-16 + brow[1]} Q116,${-22 + brow[1]} 130,${-12 + brow[1]}`} fill="none" stroke="#3A2A22" strokeWidth={10} strokeLinecap="round" />
      {/* eyes */}
      {[[30, 24, 30], [112, 22, 20]].map(([ex, ey, rx], i) => (
        <g key={i}>
          <ellipse cx={ex} cy={ey} rx={rx} ry={blink ? 3 : 22} fill="#FFFFFF" />
          {!blink && <circle cx={ex + look[0] * (i ? 0.7 : 1)} cy={ey + look[1]} r={i ? 9 : 12} fill="#2A1E1A" />}
          {!blink && lid > 0 && <path d={`M${ex - rx - 2},${ey - 24} L${ex + rx + 2},${ey - 24} L${ex + rx + 2},${ey - 24 + 44 * lid} Q${ex},${ey - 22 + 50 * lid} ${ex - rx - 2},${ey - 24 + 44 * lid} Z`} fill={CLR.skin} />}
        </g>
      ))}
      {/* nose + mouth + stubble */}
      <path d="M78,30 Q100,70 80,82" fill="none" stroke="#B07A5A" strokeWidth={8} strokeLinecap="round" />
      <path d={mouth} fill={expr === "wonder" ? "#5A2A24" : "none"} stroke="#5A2A24" strokeWidth={7} strokeLinecap="round" />
      {Array.from({ length: 22 }).map((_, i) => <circle key={i} cx={-30 + (i % 11) * 14} cy={130 + Math.floor(i / 11) * 14 + (i % 3) * 3} r={2.2} fill="#8A6650" opacity={0.6} />)}
      {sweat && <path d={`M-90,${-10 + (frame % 48) * 1.4} q-10,18 0,26 q10,-8 0,-26 Z`} fill="#BFE0F6" opacity={0.9} />}
      {breath > 0 && <g opacity={breath}>{[0, 1, 2].map((i) => <circle key={i} cx={130 + i * 40 + (frame % 30) * 1.5} cy={104 - i * 14} r={18 + i * 10} fill="#FFFFFF" opacity={0.25 - i * 0.06} />)}</g>}
      <rect x={-400} y={-400} width={800} height={900} fill={light} opacity={0} />
    </g>
  );
};

const TCLR = { coat: "#5D6B5C", coatD: "#46524A", hat: "#4A4038", beard: "#E8E4DC", skin: "#D2A07E", staff: "#6B4E36", scarf: "#8A6A3A" };
// Full-body traveler (side view facing right). pointing 0..1 extends the front arm back down the trail (to the left when flip=false -> points behind him).
export const Traveler: React.FC<{ x: number; y: number; s?: number; flip?: boolean; frame: number; walk?: number; point?: number; sil?: number; rim?: string; shade?: string }> =
  ({ x, y, s = 1, flip = false, frame, walk = 0, point = 0, sil = 0.35, rim = "#F2C9A6", shade = "#1C2030" }) => {
  const c = (k: keyof typeof TCLR) => mixHex(TCLR[k], shade, sil);
  const ph = Math.sin(frame * 0.18) * walk;
  const breathe = Math.sin(frame * 0.1) * 2;
  const fig = (dx: number, dy: number, mono?: string) => {
    const col = (k: keyof typeof TCLR) => mono ?? c(k);
    const armAng = lerp(10 + ph * 10, 98, point);
    const ha = fk([14, -150], armAng, 120);
    return (
      <g transform={`translate(${dx} ${dy})`}>
        {/* staff (back hand) */}
        <line x1={-46} y1={-190} x2={-60 + ph * 6} y2={40} stroke={col("staff")} strokeWidth={10} strokeLinecap="round" />
        {/* legs under the coat */}
        <path d={`M-12,0 L${-16 - ph * 14},40 M12,0 L${16 + ph * 14},40`} stroke={col("coatD")} strokeWidth={22} strokeLinecap="round" />
        {/* long coat */}
        <path d={`M-48,10 C-56,-80 -44,${-170 + breathe} -20,${-200 + breathe} C10,${-212 + breathe} 34,${-206 + breathe} 44,${-186 + breathe} C56,-110 60,-40 54,10 Z`} fill={col("coat")} />
        <path d={`M4,${-196 + breathe} L0,6`} stroke={col("coatD")} strokeWidth={6} />
        <path d={`M-24,${-196 + breathe} Q10,${-182 + breathe} 40,${-194 + breathe}`} stroke={col("scarf")} strokeWidth={16} strokeLinecap="round" fill="none" />
        {/* head: face, beard, hat */}
        <g transform={`translate(10 ${-236 + breathe}) rotate(${-4 + point * 4})`}>
          <ellipse cx={0} cy={0} rx={30} ry={34} fill={col("skin")} />
          <path d="M-22,8 C-26,48 10,70 30,40 C34,24 30,14 26,6 C10,16 -8,16 -22,8 Z" fill={col("beard")} />
          <path d="M-74,-14 L84,-14 L70,-4 L-60,-4 Z" fill={col("hat")} />
          <path d="M-34,-14 C-34,-58 34,-62 36,-14 Z" fill={col("hat")} />
          {!mono && sil < 0.8 && <path d="M12,-2 q6,-4 12,0" stroke={INK} strokeWidth={3} fill="none" opacity={1 - sil} />}
        </g>
        {/* front arm (points when point>0) */}
        <path d={`M14,-150 L${ha[0]},${ha[1]}`} stroke={col("coat")} strokeWidth={24} strokeLinecap="round" />
        <circle cx={ha[0]} cy={ha[1]} r={12} fill={col("skin")} />
      </g>
    );
  };
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      {fig(-4, -3, rim)}
      {fig(0, 0)}
    </g>
  );
};

// Traveler close-up: hat brim, kind eyes, white beard; his hand points off-frame (dir: -1 left / +1 right).
export const TravelerFace: React.FC<{ x: number; y: number; s?: number; frame: number; point?: number; dir?: number; rim?: string }> = ({ x, y, s = 1, frame, point = 0, dir = -1, rim = "#F2C9A6" }) => {
  const blink = frame % 110 < 4;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-260,460 C-230,270 -120,230 0,226 C120,230 230,270 260,460 Z" fill={TCLR.coat} />
      <path d="M-150,260 Q0,300 150,256 L140,300 Q0,340 -140,304 Z" fill={TCLR.scarf} />
      <ellipse cx={0} cy={30} rx={140} ry={160} fill={TCLR.skin} />
      <path d="M-150,-10 C-170,60 -140,150 -110,190" fill="none" stroke={rim} strokeWidth={9} strokeLinecap="round" opacity={0.7} />
      {/* beard */}
      <path d="M-120,40 C-140,200 -40,300 0,300 C40,300 140,200 120,40 C80,90 40,104 0,104 C-40,104 -80,90 -120,40 Z" fill={TCLR.beard} />
      <path d="M-50,96 Q0,120 50,96 Q20,84 0,94 Q-20,84 -50,96 Z" fill="#F4F1EA" />
      {[[-60, 160], [-20, 200], [30, 190], [70, 150]].map(([bx, by], i) => <path key={i} d={`M${bx},${by} q8,24 0,40`} stroke="#CFC9BE" strokeWidth={4} fill="none" />)}
      {/* eyes: kind, crinkled */}
      {[-52, 52].map((ex, i) => (
        <g key={i}>
          <path d={`M${ex - 26},12 Q${ex},${blink ? 14 : -6} ${ex + 26},12`} fill="none" stroke="#3A2A22" strokeWidth={8} strokeLinecap="round" />
          {!blink && <circle cx={ex + 4} cy={6} r={6} fill="#3A2A22" />}
          <path d={`M${ex + (i ? 30 : -30)},14 l${i ? 14 : -14},6 M${ex + (i ? 30 : -30)},4 l${i ? 14 : -14},-4`} stroke="#A67A5C" strokeWidth={4} />
        </g>
      ))}
      <path d="M-80,-36 Q-52,-52 -24,-40 M24,-40 Q52,-52 80,-36" stroke="#E8E4DC" strokeWidth={12} fill="none" strokeLinecap="round" />
      <path d="M0,20 Q16,56 0,64" stroke="#A67A5C" strokeWidth={7} fill="none" strokeLinecap="round" />
      {/* wide hat */}
      <path d="M-260,-60 Q0,-100 260,-60 Q200,-36 0,-44 Q-200,-36 -260,-60 Z" fill={TCLR.hat} />
      <path d="M-130,-70 C-130,-210 130,-220 132,-70 Z" fill="#564A40" />
      <rect x={-132} y={-96} width={264} height={22} fill="#3A3028" />
      {/* pointing hand + sleeve (comes up from below, never near the face) */}
      {point > 0 && (
        <g transform={`translate(${dir * lerp(120, 300, point)} ${lerp(520, 330, point)}) rotate(${dir * -70})`} opacity={Math.min(1, point * 3)}>
          <rect x={-40} y={0} width={80} height={220} rx={30} fill={TCLR.coat} />
          <ellipse cx={0} cy={-6} rx={36} ry={30} fill={TCLR.skin} />
          <rect x={-10} y={-90} width={22} height={86} rx={11} fill={TCLR.skin} />
        </g>
      )}
    </g>
  );
};

// ------------------------------------------------------------------ cinematic silhouette close-ups (rim-lit profiles, facing right)
// Climber profile: beanie, brow, nose, lips, chin, neck, jacket collar + backpack strap. headTilt: + looks down, - looks up.
export const ClimberProfile: React.FC<{ x: number; y: number; s?: number; frame: number; tilt?: number; rim?: string; body?: string; breath?: number; eye?: number }> =
  ({ x, y, s = 1, frame, tilt = 0, rim = "#F2C9A6", body = "#151821", breath = 0, eye = 1 }) => {
  const b = Math.sin(frame * 0.1) * 3;
  const head = "M-140,-110 C-150,-200 -40,-250 60,-235 C120,-220 150,-170 140,-110 C138,-80 148,-60 152,-44 C160,-20 186,-2 192,12 C196,20 182,24 166,28 C170,36 174,44 168,50 C176,58 172,66 162,70 C164,82 166,96 154,108 C136,128 108,142 84,150 C70,160 64,176 66,200 L66,260 L-72,260 L-70,180 C-110,160 -150,90 -152,10 C-154,-40 -150,-80 -140,-110 Z";
  const face = "M140,-110 C138,-80 148,-60 152,-44 C160,-20 186,-2 192,12 C196,20 182,24 166,28 C170,36 174,44 168,50 C176,58 172,66 162,70 C164,82 166,96 154,108 C136,128 108,142 84,150 C70,160 64,176 66,200";
  const beanie = "M-156,-96 C-160,-236 130,-262 150,-112 C60,-136 -60,-132 -156,-96 Z";
  return (
    <g transform={`translate(${x} ${y + b}) scale(${s})`}>
      {/* shoulders + jacket + strap */}
      <path d="M-420,560 C-400,330 -230,250 -60,236 L120,232 C260,250 360,330 380,560 Z" fill={body} />
      <path d="M-420,560 C-400,330 -230,250 -60,236 L120,232 C260,250 360,330 380,560" fill="none" stroke={rim} strokeWidth={7} opacity={0.55} />
      <path d="M-160,262 L-120,560" stroke="#262B38" strokeWidth={40} />
      <g transform={`rotate(${tilt} 0 120)`}>
        <path d={head} fill={body} />
        <path d={face} fill="none" stroke={rim} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
        <path d={beanie} fill="#232838" />
        <rect x={-160} y={-118} width={312} height={34} rx={16} fill="#2B3142" transform="rotate(-4 0 -100)" />
        <path d={beanie} fill="none" stroke={rim} strokeWidth={6} opacity={0.6} />
        <path d="M70,-62 Q100,-74 128,-62" fill="none" stroke={rim} strokeWidth={5} opacity={0.5} />
        {/* eye glint */}
        <ellipse cx={116} cy={-38} rx={9} ry={5 * eye} fill={rim} opacity={0.9} />
      </g>
      {breath > 0 && <g opacity={breath}>{[0, 1, 2].map((i) => <ellipse key={i} cx={230 + i * 46 + (frame % 36) * 1.6} cy={70 - i * 16} rx={30 + i * 14} ry={20 + i * 10} fill="#FFFFFF" opacity={0.22 - i * 0.06} />)}</g>}
    </g>
  );
};
// Traveler profile: wide hat, long beard, coat collar; arm points back (to the left = down the trail) when point > 0.
export const TravelerProfile: React.FC<{ x: number; y: number; s?: number; frame: number; point?: number; rim?: string; body?: string }> =
  ({ x, y, s = 1, frame, point = 0, rim = "#F2C9A6", body = "#151821" }) => {
  const b = Math.sin(frame * 0.09) * 3;
  const head = "M-120,-100 C-130,-190 -20,-230 70,-214 C120,-200 140,-160 132,-104 C130,-76 140,-58 146,-42 C156,-18 184,6 190,24 C194,34 178,38 160,40 C166,52 170,62 162,68 C190,120 176,220 120,290 C90,330 40,340 10,316 C-10,296 -10,260 0,230 L-60,230 C-120,170 -140,60 -138,0 C-138,-40 -130,-74 -120,-100 Z";
  const face = "M132,-104 C130,-76 140,-58 146,-42 C156,-18 184,6 190,24 C194,34 178,38 160,40 C166,52 170,62 162,68 C190,120 176,220 120,290 C90,330 40,340 10,316";
  const ang = lerp(10, 112, point);
  const arm = fk([-150, 330], -ang, 260);
  return (
    <g transform={`translate(${x} ${y + b}) scale(${s})`}>
      <path d="M-400,600 C-380,360 -220,290 -60,280 L120,276 C260,290 360,360 380,600 Z" fill={body} />
      <path d="M-400,600 C-380,360 -220,290 -60,280" fill="none" stroke={rim} strokeWidth={7} opacity={0.5} />
      {/* pointing arm: from the shoulder, back down the trail (left) */}
      {point > 0 && <g><path d={`M-150,330 L${arm[0]},${arm[1]}`} stroke={body} strokeWidth={84} strokeLinecap="round" />
        <path d={`M-150,330 L${arm[0]},${arm[1]}`} stroke={rim} strokeWidth={6} strokeLinecap="round" opacity={0.4} transform="translate(0 -40)" />
        <circle cx={arm[0]} cy={arm[1]} r={40} fill={body} /><path d={`M${arm[0]},${arm[1]} l${-Math.sin(rad(ang)) * 70},${Math.cos(rad(ang)) * 70}`} stroke={body} strokeWidth={22} strokeLinecap="round" /></g>}
      <path d={head} fill={body} />
      <path d={face} fill="none" stroke={rim} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
      {[0, 1, 2, 3].map((i) => <path key={i} d={`M${150 - i * 22},${90 + i * 18} q${-6 + i * 2},70 ${-26 + i * 4},140`} fill="none" stroke={rim} strokeWidth={3} opacity={0.35} />)}
      {/* wide brim hat */}
      <path d="M-260,-120 Q-20,-170 290,-110 Q240,-90 20,-100 Q-200,-92 -260,-120 Z" fill={body} />
      <path d="M-100,-118 C-100,-260 140,-270 150,-112 Z" fill={body} />
      <path d="M-260,-120 Q-20,-170 290,-110" fill="none" stroke={rim} strokeWidth={6} opacity={0.7} />
      <ellipse cx={112} cy={-30} rx={8} ry={4} fill={rim} opacity={0.85} />
      <path d="M78,-56 Q104,-66 126,-54" fill="none" stroke={rim} strokeWidth={5} opacity={0.6} />
    </g>
  );
};
