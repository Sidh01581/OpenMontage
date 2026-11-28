import React from "react";
import { Pt, ArmSpec, LegSpec, Limb, solveFK, solveIK, rotAbout, dist, clamp, p3, fk } from "./core";

// SHARED HUMAN RIG — used by every human character (Theo, Dev, Priya, …).
// One rig, three views (front, tq = three-quarter, side), all drawn facing screen-right; facing="left" mirrors.
// Origin = hip centre. Standing feet rest at y = groundOf(spec).

export const INK = "#141018";
export const SW = 6;

export type View = "front" | "tq" | "side";

// Everything that makes one character look different from another. The rig, face muscles,
// expressions, poses and pose check are shared by every human character.
export type HumanColors = {
  skin: string; skinShade: string; hair: string; hairShade: string; brow: string;
  top: string; topShade: string; topDark: string;
  pants: string; pantsShade: string; shoe: string; shoeShade?: string; lanyard: string;
  mouth: string; tongue: string; blush: string; tear: string;
};
export type HumanDims = { upper: number; fore: number; thigh: number; shin: number; headR: number; handR: number };
export type HumanSpec = {
  id: string;
  colors: HumanColors;
  dims: HumanDims;
  top: "hoodie" | "sweater" | "blazer" | "quarterzip";
  glasses: false | "round" | "rect";
  freckles: boolean;
  lashes?: boolean;  // small lash flick at the outer corner of each eye
  beard?: boolean;   // short boxed beard + moustache in the hair colour (leaves skin around the mouth so it stays readable)
  hairBack?: (view: View) => React.ReactNode;  // drawn behind the head (curls, long hair)
  hairFront: (view: View) => React.ReactNode;  // drawn over the head, above the brows
};
export const groundOf = (spec: HumanSpec) => spec.dims.thigh + spec.dims.shin + 12;

const SpecCtx = React.createContext<HumanSpec | null>(null);
const useSpec = () => {
  const s = React.useContext(SpecCtx);
  if (!s) throw new Error("Human parts must be rendered inside <Human spec=...>");
  return s;
};

export type HandShape = "mitt" | "open" | "point" | "fist" | "palmUp" | "thumbsUp";
export type Prop = "phone" | "mug" | "none";
export type ExprName =
  | "neutral" | "smile" | "grin" | "laugh" | "content" | "panic" | "shocked" | "sad" | "cry"
  | "angry" | "determined" | "tired" | "smug" | "skeptical" | "thinking" | "awkward" | "dunno" | "blank";

export type Pose = {
  view: View;
  lean?: number;   // torso lean in degrees (+ = toward facing direction)
  tilt?: number;   // extra head tilt on top of lean
  shrug?: number;  // lift both shoulders (px)
  shoulders?: [number, number]; // lift each shoulder separately (A, B) in px; negative = drop
  chest?: number;  // -1 = collapsed / rounded back (sad, tired) … 0 … +1 = chest out (proud, confident)
  hip?: number;    // weight shift -1 … +1: pelvis tilts, upper body counter-balances (contrapposto)
  headView?: View; // turn the head to a different view than the body (e.g. body 3/4, face to camera)
  armA: ArmSpec;   // A = near arm (tq/side) or screen-left arm (front). fk angles are relative to the torso.
  armB: ArmSpec;   // B = far arm (tq/side) or screen-right arm (front)
  legA: LegSpec;   // world angles from the hip
  legB: LegSpec;
  handA?: HandShape; handB?: HandShape;
  holdA?: Prop; holdB?: Prop;
  behindA?: boolean; behindB?: boolean; // draw this arm behind the torso
  armOrder?: "AB" | "BA";               // front view: which arm is drawn on top (last)
  allowFace?: boolean;                   // hand touching the face is intended (thinking, facepalm)
  armABehindHead?: boolean;              // near arm passes behind the head (hand on the back of the neck)
};

// --------------------------------------------------------------- per-view skeleton anchors
const ANCHORS: Record<View, { shA: Pt; shB: Pt; hipA: Pt; hipB: Pt; neck: Pt }> = {
  front: { shA: [-60, -160], shB: [60, -160], hipA: [-26, -4], hipB: [26, -4], neck: [0, -178] },
  tq:    { shA: [-36, -160], shB: [48, -166], hipA: [-12, -4], hipB: [22, -8], neck: [6, -178] },
  side:  { shA: [4, -160],   shB: [-2, -165], hipA: [2, -4],   hipB: [-6, -8], neck: [6, -178] },
};
const HEAD_ABOVE_NECK = 104;

// --------------------------------------------------------------- rig solve + QA
export type HumanRig = {
  armA: Limb; armB: Limb; legA: Limb; legB: Limb;
  neck: Pt; head: Pt; headRot: number; lean: number; issues: string[];
};

function solveArm(spec: ArmSpec, root: Pt, lean: number, D: HumanDims): Limb {
  if ("fk" in spec) return solveFK(root, spec.fk[0] - lean, spec.fk[1], D.upper, D.fore);
  return solveIK(root, spec.ik, D.upper, D.fore, spec.hint ?? [0, 1]);
}

// Body transform shared by the torso drawing and every anchor on it, so limbs and head stay attached.
export function bodyXf(p: Pose) {
  const c = p.chest ?? 0, h = p.hip ?? 0, lean = p.lean ?? 0;
  const skew = p.view === "front" ? 0 : 9 * c;     // slump pushes the upper torso forward
  const sy = 1 + 0.04 * c;                          // proud = taller, slumped = shorter
  const shiftX = (p.view === "front" ? 12 : 6) * h, counter = -3 * h;
  const tan = Math.tan((skew * Math.PI) / 180);
  const rot = lean + counter;
  const apply = (q: Pt): Pt => rotAbout([q[0] + q[1] * tan + shiftX, q[1] * sy], [0, 0], rot);
  const svg = `rotate(${rot}) translate(${shiftX} 0) matrix(1 0 ${tan} ${sy} 0 0)`;
  return { apply, svg, rot };
}

export function rigHuman(spec: HumanSpec, p: Pose): HumanRig {
  const D = spec.dims;
  const a = ANCHORS[p.view];
  const tilt = p.tilt ?? 0, shrug = p.shrug ?? 0, sh = p.shoulders ?? [0, 0], h = p.hip ?? 0;
  const X = bodyXf(p);
  const lean = X.rot;
  const shA = X.apply([a.shA[0], a.shA[1] - shrug - sh[0]]);
  const shB = X.apply([a.shB[0], a.shB[1] - shrug - sh[1]]);
  const neck = X.apply(a.neck);
  const head = rotAbout(X.apply([a.neck[0], a.neck[1] - HEAD_ABOVE_NECK]), neck, tilt);
  const armA = solveArm(p.armA, shA, lean, D);
  const armB = solveArm(p.armB, shB, lean, D);
  const leg = (s: LegSpec, root: Pt) => solveFK(root, s[0], s[1], D.thigh * (s[2] ?? 1), D.shin);
  const hs = p.view === "front" ? 6 : 3;
  const legA = leg(p.legA, [a.hipA[0], a.hipA[1] + hs * h]);
  const legB = leg(p.legB, [a.hipB[0], a.hipB[1] - hs * h]);

  const issues: string[] = [];
  const checkArm = (name: string, l: Limb, spec: ArmSpec) => {
    if (l.reachErr > 3) issues.push(`${name}: hand ${Math.round(l.reachErr)}px short of its target`);
    if (Math.abs(l.bend) > 165) issues.push(`${name}: elbow folded past 165°`);
    if (p.view === "side" && l.bend < -8) issues.push(`${name}: elbow bends backwards`);
    if ("ik" in spec && (spec.hint ?? [0, 1])[1] > 0.5 && l.mid[1] < l.root[1] - 12 && l.end[1] > l.root[1])
      issues.push(`${name}: elbow points up`);
    if (!p.allowFace && dist(l.end, head) < D.headR * 0.85) issues.push(`${name}: hand overlaps the face`);
  };
  checkArm("near/left arm", armA, p.armA);
  checkArm("far/right arm", armB, p.armB);
  if (p.view !== "front") {
    if (legA.bend > 6) issues.push("near leg: knee bends the wrong way");
    if (legB.bend > 6) issues.push("far leg: knee bends the wrong way");
  }
  return { armA, armB, legA, legB, neck, head, headRot: lean + tilt, lean, issues };
}

// --------------------------------------------------------------- drawing helpers
const Limbo: React.FC<{ l: Limb; color: string; w: number }> = ({ l, color, w }) => (
  <g>
    <path d={p3(l.root, l.mid, l.end)} fill="none" stroke={INK} strokeWidth={w + 12} strokeLinecap="round" strokeLinejoin="round" />
    <path d={p3(l.root, l.mid, l.end)} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
  </g>
);

const HandG: React.FC<{ l: Limb; shape: HandShape; shade?: boolean }> = ({ l, shape, shade }) => {
  const { colors: K, dims: D } = useSpec();
  const c = shade ? K.skinShade : K.skin;
  const [x, y] = l.end;
  if (shape === "point") {
    const tip = fk(l.end, l.fore, 30);
    return (
      <g>
        <path d={`M${x},${y} L${tip[0]},${tip[1]}`} stroke={INK} strokeWidth={20} strokeLinecap="round" />
        <path d={`M${x},${y} L${tip[0]},${tip[1]}`} stroke={c} strokeWidth={10} strokeLinecap="round" />
        <circle cx={x} cy={y} r={D.handR - 1} fill={c} stroke={INK} strokeWidth={5} />
      </g>
    );
  }
  if (shape === "open") {
    const th = fk(l.end, l.fore + 70, 16);
    return (
      <g>
        <circle cx={th[0]} cy={th[1]} r={8} fill={c} stroke={INK} strokeWidth={4} />
        <ellipse cx={x} cy={y} rx={D.handR + 3} ry={D.handR} transform={`rotate(${-l.fore} ${x} ${y})`} fill={c} stroke={INK} strokeWidth={5} />
      </g>
    );
  }
  if (shape === "palmUp") {
    return (
      <g>
        <ellipse cx={x} cy={y - 2} rx={D.handR + 6} ry={D.handR - 5} fill={c} stroke={INK} strokeWidth={5} />
        <circle cx={x + (l.end[0] >= l.mid[0] ? 12 : -12)} cy={y - 12} r={7} fill={c} stroke={INK} strokeWidth={4} />
      </g>
    );
  }
  if (shape === "thumbsUp") {
    return (
      <g>
        <rect x={x - 6} y={y - 36} width={13} height={26} rx={6} fill={c} stroke={INK} strokeWidth={4} />
        <circle cx={x} cy={y} r={D.handR - 1} fill={c} stroke={INK} strokeWidth={5} />
      </g>
    );
  }
  return <circle cx={x} cy={y} r={shape === "fist" ? D.handR - 2 : D.handR} fill={c} stroke={INK} strokeWidth={5} />;
};

const PropG: React.FC<{ l: Limb; prop: Prop }> = ({ l, prop }) => {
  const [x, y] = l.end;
  if (prop === "phone")
    return (
      <g transform={`translate(${x + 6} ${y - 22}) rotate(-8)`}>
        <rect x={-15} y={-30} width={30} height={54} rx={6} fill="#22242C" stroke={INK} strokeWidth={4} />
        <rect x={-11} y={-25} width={22} height={42} rx={3} fill="#7FD4FF" />
      </g>
    );
  if (prop === "mug")
    return (
      <g transform={`translate(${x + 14} ${y - 14})`}>
        <path d="M14,-10 q16,0 16,14 q0,14 -16,14" fill="none" stroke={INK} strokeWidth={5} />
        <rect x={-16} y={-24} width={32} height={40} rx={5} fill="#F4EEE2" stroke={INK} strokeWidth={5} />
        <path d="M-6,-32 q-6,-10 0,-18 M6,-34 q-6,-10 0,-18" fill="none" stroke="#B9B2A6" strokeWidth={3} strokeLinecap="round" />
      </g>
    );
  return null;
};

const Arm: React.FC<{ l: Limb; far: boolean; hand: HandShape; prop: Prop }> = ({ l, far, hand, prop }) => {
  const { colors: K } = useSpec();
  return (
  <g>
    <Limbo l={l} color={far ? K.topShade : K.top} w={far ? 38 : 42} />
    <HandG l={l} shape={hand} shade={far} />
    <PropG l={l} prop={prop} />
  </g>
  );
};

const Leg: React.FC<{ l: Limb; far: boolean; view: View }> = ({ l, far, view }) => {
  const { colors: K } = useSpec();
  const [x, y] = l.end;
  return (
    <g>
      <Limbo l={l} color={far ? K.pantsShade : K.pants} w={46} />
      {view === "front"
        ? <ellipse cx={x} cy={y + 8} rx={26} ry={14} fill={K.shoe} stroke={INK} strokeWidth={SW} />
        : <ellipse cx={x + 16} cy={y + 8} rx={34} ry={14} fill={far ? (K.shoeShade ?? "#E6E6EA") : K.shoe} stroke={INK} strokeWidth={SW} />}
    </g>
  );
};

// --------------------------------------------------------------- torso
const TORSO: Record<View, { body: string; pocket?: string; collar: [number, number, number, number]; hood?: [number, number, number, number] }> = {
  front: {
    body: "M-56,2 C-64,-60 -72,-128 -64,-158 Q-52,-184 0,-186 Q52,-184 64,-158 C72,-128 64,-60 56,2 Z",
    pocket: "M-36,-26 L-28,-72 L28,-72 L36,-26",
    collar: [0, -180, 46, 20],
  },
  tq: {
    body: "M-46,2 C-58,-70 -60,-138 -48,-162 Q-30,-186 10,-188 Q54,-184 64,-158 C70,-118 62,-50 52,2 Z",
    pocket: "M-18,-26 L-12,-72 L32,-70 L40,-26",
    collar: [8, -180, 40, 18],
    hood: [-26, -178, 30, 22],
  },
  side: {
    body: "M-36,2 C-46,-70 -42,-140 -30,-166 Q-14,-188 12,-186 Q36,-180 42,-150 C50,-110 46,-50 38,2 Z",
    collar: [8, -180, 26, 16],
    hood: [-22, -176, 26, 22],
  },
};

const Torso: React.FC<{ view: View; lanyard: boolean }> = ({ view, lanyard }) => {
  const spec = useSpec();
  const K = spec.colors;
  const hoodie = spec.top === "hoodie";
  const blazer = spec.top === "blazer";
  const t = TORSO[view];
  const [cx, cy, rx, ry] = t.collar;
  return (
    <g>
      {hoodie && t.hood && <ellipse cx={t.hood[0]} cy={t.hood[1]} rx={t.hood[2]} ry={t.hood[3]} fill={K.topDark} stroke={INK} strokeWidth={SW} />}
      {/* neck rises out of the collar */}
      <path d={`M${cx},${cy + 4} L${cx},${cy - 20}`} stroke={INK} strokeWidth={46} strokeLinecap="round" />
      <path d={`M${cx},${cy + 4} L${cx},${cy - 20}`} stroke={K.skinShade} strokeWidth={34} strokeLinecap="round" />
      <path d={t.body} fill={K.top} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
      {!blazer && spec.top !== "quarterzip" && <path d={`M${cx - rx},${cy} Q${cx},${cy + ry * 2} ${cx + rx},${cy}`} fill={K.topShade} stroke={INK} strokeWidth={5} strokeLinejoin="round" />}
      {blazer && (() => {
        // white shirt V, lapels, two buttons; turns with the torso
        const vx = view === "side" ? cx + 18 : cx + (view === "tq" ? 6 : 0);
        const wl = view === "side" ? 8 : view === "tq" ? rx * 0.62 : rx * 0.72;
        const wr = view === "side" ? 14 : view === "tq" ? rx * 0.82 : rx * 0.72;
        const vy = cy + 74;
        return (
          <g strokeLinejoin="round">
            <path d={`M${vx - wl},${cy + 2} L${vx},${vy} L${vx + wr},${cy + 2} Q${vx},${cy + 16} ${vx - wl},${cy + 2} Z`} fill="#FFFFFF" stroke={INK} strokeWidth={4} />
            <path d={`M${vx - wl - 10},${cy - 2} L${vx - 3},${vy + 2} L${vx - wl * 0.55},${cy + 40} Z`} fill={K.topShade} stroke={INK} strokeWidth={4} />
            <path d={`M${vx + wr + 10},${cy - 2} L${vx + 3},${vy + 2} L${vx + wr * 0.55},${cy + 40} Z`} fill={K.topShade} stroke={INK} strokeWidth={4} />
            {view !== "side" && [vy + 26, vy + 58].map((by) => <circle key={by} cx={vx + 2} cy={by} r={5} fill={K.topDark} stroke={INK} strokeWidth={2.5} />)}
          </g>
        );
      })()}
      {spec.top === "quarterzip" && (() => {
        const zx = view === "side" ? cx + 20 : cx + (view === "tq" ? 8 : 0);
        const w = view === "side" ? rx * 0.9 : rx;
        return (
          <g strokeLinejoin="round">
            <path d={`M${cx - w},${cy - 2} Q${cx},${cy + 12} ${cx + w},${cy - 2} L${cx + w - 4},${cy - 22} Q${cx},${cy - 8} ${cx - w + 4},${cy - 22} Z`} fill={K.top} stroke={INK} strokeWidth={5} />
            {view !== "side" && <path d={`M${zx},${cy + 6} L${zx},${cy + 64}`} stroke={K.topDark} strokeWidth={5} strokeLinecap="round" />}
            {view !== "side" && <rect x={zx - 4} y={cy + 8} width={8} height={16} rx={2} fill="#C9CED6" stroke={INK} strokeWidth={2.5} />}
          </g>
        );
      })()}
      {hoodie && t.pocket && <path d={t.pocket} fill="none" stroke={K.topDark} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />}
      {spec.top === "sweater" && (
        <g>
          <defs><clipPath id={`${spec.id}-${view}-body`}><path d={t.body} /></clipPath></defs>
          <g clipPath={`url(#${spec.id}-${view}-body)`} stroke={K.topShade} strokeWidth={5} opacity={0.75}>
            {[-48, -84, -120].map((yy) => <line key={yy} x1={-90} y1={yy} x2={90} y2={yy + (view === "front" ? 0 : -3)} />)}
          </g>
          <path d={`M${cx - rx},${cy + 2} Q${cx},${cy + ry * 2 + 6} ${cx + rx},${cy + 2}`} fill="none" stroke={K.topDark} strokeWidth={5} />
        </g>
      )}
      {hoodie && view !== "side" && (
        <g stroke={INK} strokeWidth={3} strokeLinecap="round">
          <line x1={cx - 12} y1={cy + 12} x2={cx - 14} y2={cy + 44} />
          <line x1={cx + 12} y1={cy + 12} x2={cx + 14} y2={cy + 40} />
        </g>
      )}
      <path d={view === "front" ? "M-56,-10 L56,-10" : view === "tq" ? "M-46,-10 L52,-10" : "M-37,-10 L38,-10"} stroke={K.topDark} strokeWidth={5} />
      {lanyard && view !== "side" && (
        <g>
          <path d={`M${cx - 16},${cy + 6} Q${cx - 6},${cy + 46} ${cx + (view === "tq" ? 6 : 0)},${cy + 66} Q${cx + 6},${cy + 46} ${cx + 16},${cy + 6}`} fill="none" stroke={K.lanyard} strokeWidth={5} />
          <g transform={`translate(${cx + (view === "tq" ? 6 : 0)} ${cy + 88}) scale(${view === "tq" ? 0.75 : 1} 1)`}>
            <rect x={-18} y={-22} width={36} height={46} rx={4} fill="#FFFFFF" stroke={INK} strokeWidth={4} />
            <rect x={-18} y={-22} width={36} height={12} rx={3} fill={K.lanyard} stroke={INK} strokeWidth={3} />
          </g>
        </g>
      )}
    </g>
  );
};

// --------------------------------------------------------------- head + face
type EyeDef = { c: Pt; rx: number; ry: number; inner: 1 | -1 };
const FACE: Record<View, { eyes: EyeDef[]; ears: Pt[]; earOnTop: boolean; nose: Pt; mouth: Pt; mw: number; temples: Pt[] }> = {
  front: { eyes: [{ c: [-36, 8], rx: 24, ry: 29, inner: 1 }, { c: [36, 8], rx: 24, ry: 29, inner: -1 }], ears: [[-98, 14], [98, 14]], earOnTop: false, nose: [0, 36], mouth: [0, 60], mw: 1, temples: [[-97, 2], [97, 2]] },
  tq:    { eyes: [{ c: [-10, 8], rx: 24, ry: 29, inner: 1 }, { c: [58, 6], rx: 18, ry: 26, inner: -1 }], ears: [[-92, 14]], earOnTop: false, nose: [76, 34], mouth: [44, 60], mw: 0.85, temples: [[-90, 4]] },
  side:  { eyes: [{ c: [54, 6], rx: 17, ry: 26, inner: 1 }], ears: [[-18, 18]], earOnTop: true, nose: [96, 30], mouth: [74, 60], mw: 0.6, temples: [[-6, 6]] },
};

type ExprCfg = {
  brow: string; mouth: string; pupil: number;
  lid: number;     // upper lid coverage 0..1 (sleepy, smug, sad)
  lower?: number;  // lower lid / cheek push 0..1 (real smiles, squints)
  eyes: "open" | "happy" | "squeeze";
  sweat?: boolean; tears?: boolean; bags?: boolean; blush?: boolean; furrow?: boolean;
};
// Each expression follows real facial muscle combinations, not just a mouth swap:
// a real smile raises the cheeks (lower lids up); anger pulls the brows down and together (furrow) and narrows the eyes;
// sadness lifts the inner brows; surprise raises the brows and drops the jaw; doubt raises one brow.
export const EXPRESSIONS: Record<ExprName, ExprCfg> = {
  neutral:    { brow: "neutral", mouth: "line", pupil: 10, lid: 0.05, eyes: "open" },
  smile:      { brow: "soft", mouth: "smile", pupil: 10, lid: 0, lower: 0.2, eyes: "open", blush: true },
  grin:       { brow: "raised", mouth: "grin", pupil: 10, lid: 0, lower: 0.3, eyes: "open", blush: true },
  laugh:      { brow: "raised", mouth: "laugh", pupil: 10, lid: 0, eyes: "happy", blush: true },
  content:    { brow: "soft", mouth: "sideSmile", pupil: 9, lid: 0.3, lower: 0.2, eyes: "open", blush: true },
  panic:      { brow: "worried", mouth: "open", pupil: 4.5, lid: 0, eyes: "open", sweat: true },
  shocked:    { brow: "raised", mouth: "o", pupil: 4.5, lid: 0, eyes: "open" },
  sad:        { brow: "worried", mouth: "frown", pupil: 9, lid: 0.25, eyes: "open" },
  cry:        { brow: "worried", mouth: "wail", pupil: 9, lid: 0, eyes: "squeeze", tears: true },
  angry:      { brow: "angry", mouth: "grimace", pupil: 7, lid: 0.18, lower: 0.15, eyes: "open", furrow: true },
  determined: { brow: "angryLite", mouth: "pressed", pupil: 9, lid: 0.14, lower: 0.08, eyes: "open", furrow: true },
  tired:      { brow: "droop", mouth: "line", pupil: 8, lid: 0.5, eyes: "open", bags: true },
  smug:       { brow: "smug", mouth: "smirk", pupil: 9, lid: 0.36, lower: 0.1, eyes: "open" },
  skeptical:  { brow: "oneUp", mouth: "smirkDown", pupil: 9, lid: 0.22, lower: 0.18, eyes: "open" },
  thinking:   { brow: "oneUpLite", mouth: "pressedSide", pupil: 9, lid: 0.08, eyes: "open" },
  awkward:    { brow: "worried", mouth: "grimace", pupil: 8, lid: 0, eyes: "open", sweat: true },
  dunno:      { brow: "raised", mouth: "frownSmall", pupil: 9, lid: 0, eyes: "open" },
  blank:      { brow: "neutral", mouth: "line", pupil: 6, lid: 0.22, eyes: "open" },
};
// per eye: [outer dy, inner dy]; negative = raised. Second entry = second eye.
const BROWS: Record<string, [[number, number], [number, number]]> = {
  neutral: [[0, 0], [0, 0]], soft: [[-3, -4], [-3, -4]], raised: [[-13, -14], [-13, -14]],
  worried: [[6, -14], [6, -14]], angry: [[-6, 12], [-6, 12]], angryLite: [[-2, 7], [-2, 7]],
  smug: [[-12, -8], [0, 2]], oneUp: [[-15, -11], [3, 8]], oneUpLite: [[-9, -7], [1, 4]], droop: [[7, -2], [7, -2]],
};

// Beard shapes per view: jaw band (stops below the mouth) + moustache (stops above it).
const BEARD: Record<View, string[]> = {
  front: [
    "M-94,26 C-82,70 -42,98 0,100 C42,98 82,70 94,26 C80,58 50,78 0,80 C-50,78 -80,58 -94,26 Z",
    "M-24,46 Q0,37 24,46 Q0,53 -24,46 Z",
  ],
  tq: [
    "M-82,40 C-62,78 -8,98 40,92 C74,84 95,62 99,30 C86,58 64,74 40,78 C0,80 -52,64 -82,40 Z",
    "M22,46 Q44,37 66,46 Q44,53 22,46 Z",
  ],
  side: [
    "M-30,94 C0,101 50,91 74,68 C84,58 90,50 93,38 C82,54 64,66 44,72 C16,78 -10,74 -28,62 Z",
    "M62,46 Q80,39 94,46 Q80,51 62,46 Z",
  ],
};

// Top-of-eye lid covering fraction f of the eye's height.
function lidPath(cx: number, cy: number, rx: number, ry: number, f: number) {
  const y0 = cy - ry + 2 * ry * f;
  const w = rx * Math.sqrt(Math.max(0, 1 - ((y0 - cy) / ry) ** 2));
  return `M${cx - w},${y0} A${rx},${ry} 0 ${f > 0.5 ? 1 : 0} 1 ${cx + w},${y0} Z`;
}

// Bottom-of-eye lid (cheek push) covering fraction f from below.
function lowerLidPath(cx: number, cy: number, rx: number, ry: number, f: number) {
  const y0 = cy + ry - 2 * ry * f;
  const w = rx * Math.sqrt(Math.max(0, 1 - ((y0 - cy) / ry) ** 2));
  return `M${cx - w},${y0} A${rx},${ry} 0 ${f > 0.5 ? 1 : 0} 0 ${cx + w},${y0} Z`;
}

const Mouth: React.FC<{ kind: string; c: Pt; mw: number; talk: number }> = ({ kind, c, mw, talk }) => {
  const { colors: K } = useSpec();
  const k = talk > 0.05 && kind !== "laugh" ? "talk" : kind;
  const S = (d: string) => <path d={d} fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />;
  return (
    <g transform={`translate(${c[0]} ${c[1]}) scale(${mw} 1)`}>
      {k === "line" && S("M-16,0 L16,0")}
      {k === "smile" && S("M-21,-4 Q0,16 21,-4")}
      {k === "frown" && S("M-18,8 Q0,-6 18,8")}
      {k === "small" && S("M-14,0 Q0,8 14,-2")}
      {k === "smirk" && S("M-16,4 Q4,8 20,-7")}
      {k === "smirkDown" && S("M-16,0 Q2,-4 18,6")}
      {k === "sideSmile" && S("M-18,-1 Q2,12 20,-5")}
      {k === "pressed" && S("M-15,3 Q0,-1 15,3")}
      {k === "pressedSide" && <g>{S("M-10,2 L14,-1")}{S("M14,-1 L18,-4")}</g>}
      {k === "frownSmall" && S("M-13,7 Q0,-2 13,7")}
      {k === "grin" && (
        <g>
          <path d="M-25,-5 Q0,30 25,-5 Q0,1 -25,-5 Z" fill={K.mouth} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <path d="M-21,-2 Q0,3 21,-2 L19,5 Q0,10 -19,5 Z" fill="#FFFFFF" />
          <ellipse cx={0} cy={14} rx={9} ry={4} fill={K.tongue} />
        </g>
      )}
      {k === "grimace" && (
        <g>
          <rect x={-21} y={-7} width={42} height={18} rx={7} fill="#FFFFFF" stroke={INK} strokeWidth={5} />
          <path d="M-19,2 L19,2 M-8,-6 L-8,10 M4,-6 L4,10" stroke={INK} strokeWidth={2.5} />
        </g>
      )}
      {k === "wail" && <path d="M-20,12 Q0,-14 20,12 Q0,30 -20,12 Z" fill={K.mouth} stroke={INK} strokeWidth={5} strokeLinejoin="round" />}
      {k === "o" && <ellipse cx={0} cy={4} rx={10} ry={13} fill={K.mouth} stroke={INK} strokeWidth={5} />}
      {k === "open" && <ellipse cx={0} cy={4} rx={14} ry={12} fill={K.mouth} stroke={INK} strokeWidth={5} />}
      {k === "talk" && (
        <g>
          <ellipse cx={0} cy={4} rx={13 + talk * 4} ry={4 + talk * 12} fill={K.mouth} stroke={INK} strokeWidth={5} />
          {talk > 0.4 && <ellipse cx={0} cy={6 + talk * 6} rx={7} ry={3 + talk * 3} fill={K.tongue} />}
        </g>
      )}
      {k === "laugh" && (
        <g>
          <path d="M-27,-6 Q0,-3 27,-6 Q23,30 0,32 Q-23,30 -27,-6 Z" fill={K.mouth} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <ellipse cx={0} cy={22} rx={12} ry={6} fill={K.tongue} />
        </g>
      )}
    </g>
  );
};

export const HumanHead: React.FC<{ view: View; expr: ExprName; talk?: number; look?: Pt; blink?: boolean }> = ({ view, expr, talk = 0, look = [0.25, 0], blink = false }) => {
  const spec = useSpec();
  const K = spec.colors, D = spec.dims;
  const f = FACE[view], e = EXPRESSIONS[expr];
  const lx = clamp(look[0], -1, 1), ly = clamp(look[1], -1, 1);
  const lens = (ed: EyeDef) => Math.max(ed.rx, ed.ry) + 4;
  const ear = (p: Pt, i: number) => (
    <g key={i}>
      {view === "side"
        ? <path d={`M${p[0] + 6},${p[1] - 20} C${p[0] - 18},${p[1] - 24} ${p[0] - 20},${p[1] + 18} ${p[0] + 4},${p[1] + 20} Z`} fill={K.skin} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
        : <circle cx={p[0]} cy={p[1]} r={19} fill={K.skin} stroke={INK} strokeWidth={SW} />}
      <path d={`M${p[0] - 6},${p[1] - 7} Q${p[0] + 4},${p[1]} ${p[0] - 5},${p[1] + 8}`} fill="none" stroke={view === "side" ? INK : K.skinShade} strokeWidth={view === "side" ? 3 : 4} strokeLinecap="round" />
    </g>
  );
  return (
    <g>
      {spec.hairBack && spec.hairBack(view)}
      {!f.earOnTop && f.ears.map(ear)}
      <circle cx={0} cy={0} r={D.headR} fill={K.skin} stroke={INK} strokeWidth={SW} />
      {view === "side" && <path d="M95,16 Q114,30 96,44" fill={K.skin} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />}
      {f.earOnTop && f.ears.map(ear)}
      {spec.hairFront(view)}
      {spec.beard && BEARD[view].map((d, i) => <path key={`b${i}`} d={d} fill={K.hair} stroke={INK} strokeWidth={3} strokeLinejoin="round" />)}
      {spec.freckles && f.eyes.map((ed, i) => (
        <g key={`fr${i}`} fill={K.hairShade}>
          {[[-10, 0], [2, 6], [12, -2]].map(([dx, dy], j) => <circle key={j} cx={ed.c[0] - ed.inner * 4 + dx * (ed.rx / 24)} cy={ed.c[1] + ed.ry + 18 + dy} r={3} />)}
        </g>
      ))}
      {e.blush && f.eyes.map((ed, i) => <ellipse key={i} cx={ed.c[0] - ed.inner * 6} cy={ed.c[1] + 44} rx={ed.rx * 0.62} ry={8} fill={K.blush} opacity={0.4} />)}
      {/* eyes */}
      {f.eyes.map((ed, i) => {
        const [ex, ey] = ed.c;
        if (blink) return <path key={i} d={`M${ex - ed.rx},${ey + 2} Q${ex},${ey + 12} ${ex + ed.rx},${ey + 2}`} fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />;
        if (e.eyes === "squeeze") return (
          <g key={i}>
            <path d={`M${ex - ed.rx * 0.85},${ey - 2} L${ex + ed.inner * ed.rx * 0.6},${ey + 4} L${ex - ed.rx * 0.85 + 0},${ey + 10}`} fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" transform={ed.inner < 0 ? `translate(${2 * ex} 0) scale(-1 1)` : undefined} />
          </g>
        );
        if (e.eyes === "happy") return <path key={i} d={`M${ex - ed.rx * 0.8},${ey + 8} Q${ex},${ey - 18} ${ex + ed.rx * 0.8},${ey + 8}`} fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" />;
        const pr = e.pupil * (ed.rx / 24);
        const px = ex + lx * ed.rx * 0.42, py = ey + ly * ed.ry * 0.38;
        return (
          <g key={i}>
            <ellipse cx={ex} cy={ey} rx={ed.rx} ry={ed.ry} fill="#FFFFFF" stroke={INK} strokeWidth={4} />
            <circle cx={px} cy={py} r={pr} fill={INK} />
            {pr > 5 && <circle cx={px - pr * 0.35} cy={py - pr * 0.4} r={pr * 0.32} fill="#FFFFFF" />}
            {spec.lashes && (() => {
              const ox = ex - ed.inner * ed.rx * 0.82, oy = ey - ed.ry * 0.62;
              return <path d={`M${ox},${oy} l${-ed.inner * 9},-7 M${ox + ed.inner * 5},${oy - 5} l${-ed.inner * 6},-9`} stroke={INK} strokeWidth={4} strokeLinecap="round" />;
            })()}
            {e.lid > 0 && <path d={lidPath(ex, ey, ed.rx, ed.ry, e.lid)} fill={K.skin} stroke={INK} strokeWidth={4} strokeLinejoin="round" />}
            {(e.lower ?? 0) > 0 && <path d={lowerLidPath(ex, ey, ed.rx, ed.ry, e.lower!)} fill={K.skin} stroke={INK} strokeWidth={4} strokeLinejoin="round" />}
            {e.bags && <path d={`M${ex - ed.rx * 0.8},${ey + ed.ry + 6} Q${ex},${ey + ed.ry + 16} ${ex + ed.rx * 0.8},${ey + ed.ry + 6}`} fill="none" stroke="#9A86A8" strokeWidth={4} strokeLinecap="round" />}
          </g>
        );
      })}
      {/* glasses */}
      {spec.glasses === "round" && f.eyes.map((ed, i) => <circle key={i} cx={ed.c[0]} cy={ed.c[1]} r={lens(ed)} fill="#BFE0FF" fillOpacity={0.12} stroke={INK} strokeWidth={6} />)}
      {spec.glasses === "rect" && f.eyes.map((ed, i) => {
        const w = lens(ed) - 6, h = ed.ry * 0.86;
        return <rect key={i} x={ed.c[0] - w} y={ed.c[1] - h} width={w * 2} height={h * 2} rx={9} fill="#BFE0FF" fillOpacity={0.12} stroke={INK} strokeWidth={6} />;
      })}
      {spec.glasses && f.eyes.length === 2 && (() => {
        const [a, b] = f.eyes;
        const inset = spec.glasses === "rect" ? 6 : 0;
        const x1 = a.c[0] + lens(a) - inset, x2 = b.c[0] - lens(b) + inset, y = (a.c[1] + b.c[1]) / 2 - 2;
        return <path d={`M${x1},${y} Q${(x1 + x2) / 2},${y - 7} ${x2},${y}`} fill="none" stroke={INK} strokeWidth={5} />;
      })()}
      {spec.glasses && f.temples.map((t, i) => {
        const ed = view === "front" ? f.eyes[i] : f.eyes[0];
        const lw = lens(ed) - (spec.glasses === "rect" ? 6 : 0);
        const sx = ed.c[0] + (t[0] < ed.c[0] ? -lw : lw);
        return <line key={i} x1={sx} y1={ed.c[1] - 4} x2={t[0]} y2={t[1]} stroke={INK} strokeWidth={5} strokeLinecap="round" />;
      })}
      {/* brows */}
      {f.eyes.map((ed, i) => {
        const b = BROWS[e.brow][i] ?? BROWS[e.brow][0];
        const [ex, ey] = ed.c, by = ey - ed.ry - 18;
        const xo = ex - ed.inner * ed.rx * 0.9, xi = ex + ed.inner * ed.rx * 0.9;
        return <path key={i} d={`M${xo},${by + b[0]} Q${ex},${by - 6 + (b[0] + b[1]) / 2} ${xi},${by + b[1]}`} fill="none" stroke={K.brow} strokeWidth={8} strokeLinecap="round" />;
      })}
      {e.furrow && f.eyes.length === 2 && (() => {
        const mx = (f.eyes[0].c[0] + f.eyes[1].c[0]) / 2, my = f.eyes[0].c[1] - f.eyes[0].ry - 10;
        return <path d={`M${mx - 5},${my - 8} L${mx - 3},${my + 4} M${mx + 5},${my - 8} L${mx + 3},${my + 4}`} stroke={INK} strokeWidth={3.5} strokeLinecap="round" />;
      })()}
      {view !== "side" && <path d={`M${f.nose[0] - 4},${f.nose[1] - 8} Q${f.nose[0] + 8},${f.nose[1] + 2} ${f.nose[0] - 3},${f.nose[1] + 8}`} fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />}
      <Mouth kind={e.mouth} c={f.mouth} mw={f.mw} talk={talk} />
      {e.sweat && <path d="M82,-58 q-10,18 0,24 q10,-6 0,-24 Z" fill={K.tear} stroke={INK} strokeWidth={3} />}
      {e.tears && f.eyes.map((ed, i) => (
        <path key={i} d={`M${ed.c[0] - 4},${ed.c[1] + ed.ry - 2} Q${ed.c[0] - 8},${ed.c[1] + ed.ry + 30} ${ed.c[0] - 2},${ed.c[1] + ed.ry + 52}`} fill="none" stroke={K.tear} strokeWidth={8} strokeLinecap="round" />
      ))}
    </g>
  );
};

// --------------------------------------------------------------- the character
export const Human: React.FC<{
  spec: HumanSpec;
  pose: Pose; expr?: ExprName; talk?: number; look?: Pt; blink?: boolean; lanyard?: boolean;
  x?: number; y?: number; s?: number; facing?: "right" | "left"; showJoints?: boolean;
}> = ({ spec, pose, expr = "neutral", talk = 0, look, blink = false, lanyard = false, x = 0, y = 0, s = 1, facing = "right", showJoints = false }) => {
  const r = rigHuman(spec, pose);
  const v = pose.view;
  const armA = <Arm l={r.armA} far={false} hand={pose.handA ?? "mitt"} prop={pose.holdA ?? "none"} />;
  const armB = <Arm l={r.armB} far={v !== "front"} hand={pose.handB ?? "mitt"} prop={pose.holdB ?? "none"} />;
  const behindB = pose.behindB ?? v !== "front";
  const behindA = pose.behindA ?? false;
  const head = (
    <g transform={`translate(${r.head[0]} ${r.head[1]}) rotate(${r.headRot})`}>
      <HumanHead view={pose.headView ?? v} expr={expr} talk={talk} look={look} blink={blink} />
    </g>
  );
  const a = !behindA && !pose.armABehindHead ? <g key="a">{armA}</g> : null, b = !behindB ? <g key="b">{armB}</g> : null;
  const frontArms = (pose.armOrder ?? "BA") === "BA" ? [b, a] : [a, b];
  return (
    <SpecCtx.Provider value={spec}>
    <g transform={`translate(${x} ${y}) scale(${facing === "left" ? -s : s} ${s})`}>
      {behindB && armB}
      {behindA && armA}
      <Leg l={r.legB} far={v !== "front"} view={v} />
      <Leg l={r.legA} far={false} view={v} />
      <g transform={bodyXf(pose).svg}><Torso view={v} lanyard={lanyard} /></g>
      {pose.armABehindHead && armA}
      {head}
      {frontArms}
      {showJoints && [r.armA, r.armB, r.legA, r.legB].map((l, i) => (
        <g key={i}>{[l.root, l.mid, l.end].map((p, j) => <circle key={j} cx={p[0]} cy={p[1]} r={5} fill="#FF2D6F" />)}</g>
      ))}
    </g>
    </SpecCtx.Provider>
  );
};

// Head only (for close-ups and expression sheets).
export const HumanHeadOnly: React.FC<{ spec: HumanSpec; view: View; expr: ExprName; talk?: number; look?: Pt; blink?: boolean }> = ({ spec, ...rest }) => (
  <SpecCtx.Provider value={spec}><HumanHead {...rest} /></SpecCtx.Provider>
);
