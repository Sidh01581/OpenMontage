import React from "react";
import { HumanSpec, Pose, groundOf, HumanHeadOnly } from "../characters/human";

// OFFICE SET LIBRARY — building blocks for the modern-startup office.
// Every area is a 1920x1080 "world"; cameras frame into it for 16:9 or 9:16.
// Furniture is sized to the character rigs: use seatHip()/standHip() to place characters.

export const INK = "#141018";
export const SW = 6;
export type TimeOfDay = "morning" | "afternoon" | "evening" | "night";

export const OFFICE = {
  wall: "#F2ECE2", wallShade: "#E3DACB", accent: "#9DB89B", accentShade: "#86A284", terracotta: "#E3A07A",
  floor: "#D2C9BB", floorShade: "#BFB5A5", wood: "#C99A6A", woodDark: "#A87A4C", woodLight: "#DDB88C",
  black: "#2A2A32", white: "#FAF8F4", grey: "#9AA0AC", greyLight: "#C9CED6", glass: "#CFE6EE",
  leaf: "#4E9A62", leafDark: "#3A7A4C", pot: "#E3A07A", potWhite: "#F4EFE6", rug: "#D98C6A",
  screen: "#BFE3FF", neon: "#FF5FA2",
  slate: "#5C7896", slateShade: "#4C6684", navy: "#2C3E5C",
};
const O = OFFICE;

// Placement helpers. footY = the floor line the character's shoes rest on.
export const WALL_BASE = 880;   // where the back wall meets the floor
export const CEILING = -240;    // ceiling line (rooms are ~2700 wide; wide shots frame at zoom 0.7)
export const FOOT = 968;        // default floor line for characters and furniture feet
export const seatHip = (spec: HumanSpec, footY = FOOT) => footY - spec.dims.shin - 14; // hip y for the seated poses
export const standHip = (spec: HumanSpec, footY = FOOT) => footY - groundOf(spec) + 10; // hip y for standing poses
// Desk top height used for every desk/table (matches the typing pose's hands for every character).
export const DESK_TOP = FOOT - 78 - 14 - 96;
export const SEAT_TOP = FOOT - 78 - 14 + 8;

// Seated behind a table, facing the camera (Priya's desk, meeting table): hands rest on the table top,
// thighs foreshortened toward the viewer so the legs stay hidden behind the table's front panel.
// Place the character at x = mark, y = seatHip(spec).
export const tableSeatPose = (spec: HumanSpec, opts: { hands?: "table" | "lap"; lean?: number } = {}): Pose => {
  const ty = DESK_TOP - seatHip(spec) + 4;
  const hands = opts.hands ?? "table";
  return {
    view: "front", hip: 0.2, lean: opts.lean ?? 0,
    armA: hands === "table" ? { ik: [-66, ty], hint: [-1, 0.5] } : { fk: [-6, 8] },
    armB: hands === "table" ? { ik: [66, ty], hint: [1, 0.5] } : { fk: [6, -8] },
    legA: [4, 0, 0.3], legB: [-4, 0, 0.3],
  };
};
// Seated in a chair (side/3-4 view), hands resting on the lap.
export const lapSeatPose: Pose = { view: "tq", lean: -2, armA: { ik: [60, -58], hint: [0, 1] }, armB: { ik: [76, -54], hint: [0.3, 1] }, legA: [88, -86], legB: [84, -82] };

// ---------------------------------------------------------------- frames + camera
export type Cam = { cx: number; cy: number; zoom: number };
export const SetFrame: React.FC<{ aspect?: "16:9" | "9:16"; cam?: Cam; children: React.ReactNode }> = ({ aspect = "16:9", cam = { cx: 960, cy: 540, zoom: 1 }, children }) => {
  const [w, h] = aspect === "16:9" ? [1920, 1080] : [1080, 1920];
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} xmlns="http://www.w3.org/2000/svg" style={{ display: "block" }}>
      <rect width={w} height={h} fill={O.wall} />
      <g transform={`translate(${w / 2} ${h / 2}) scale(${cam.zoom}) translate(${-cam.cx} ${-cam.cy})`}>{children}</g>
    </svg>
  );
};

// ---------------------------------------------------------------- room shell
export const RoomShell: React.FC<{ wall?: string; accentFrom?: number; accentTo?: number; accentColor?: string; rug?: [number, number] }> = ({ wall = O.wall, accentFrom, accentTo, accentColor = O.accent, rug }) => (
  <g>
    <rect x={-800} y={-900} width={4600} height={WALL_BASE + 900} fill={wall} />
    {accentFrom !== undefined && accentTo !== undefined && <rect x={accentFrom} y={CEILING} width={accentTo - accentFrom} height={WALL_BASE - CEILING} fill={accentColor} />}
    <rect x={-800} y={WALL_BASE - 26} width={4600} height={26} fill={O.white} stroke={INK} strokeWidth={4} />
    <rect x={-800} y={WALL_BASE} width={4600} height={900} fill={O.floor} />
    {Array.from({ length: 18 }).map((_, i) => <line key={i} x1={-800 + i * 280} y1={WALL_BASE} x2={-1000 + i * 300} y2={1800} stroke={O.floorShade} strokeWidth={3} opacity={0.6} />)}
    <line x1={-800} y1={WALL_BASE} x2={3800} y2={WALL_BASE} stroke={INK} strokeWidth={SW} />
    {rug && <ellipse cx={(rug[0] + rug[1]) / 2} cy={FOOT + 30} rx={(rug[1] - rug[0]) / 2} ry={58} fill={O.rug} stroke={INK} strokeWidth={5} />}
    {/* ceiling */}
    <rect x={-800} y={-900} width={4600} height={660} fill={O.wallShade} opacity={0.45} />
    <line x1={-800} y1={CEILING} x2={3800} y2={CEILING} stroke={INK} strokeWidth={4} opacity={0.5} />
  </g>
);

// ---------------------------------------------------------------- window with city view
const SKY: Record<TimeOfDay, [string, string]> = {
  morning: ["#CDE9F6", "#F7E3C2"], afternoon: ["#9FD3F0", "#CFEAF8"], evening: ["#7E64AE", "#F4A876"], night: ["#141A38", "#2A2F5C"],
};
const CITY: Record<TimeOfDay, string> = { morning: "#A9BFCC", afternoon: "#93AEBE", evening: "#5E4E7E", night: "#161A30" };
export const Window: React.FC<{ id: string; x: number; y: number; w: number; h: number; time: TimeOfDay; panes?: number }> = ({ id, x, y, w, h, time, panes = 2 }) => {
  const [top, bot] = SKY[time];
  const bw = w / 9;
  const blds = Array.from({ length: 9 }).map((_, i) => {
    const bh = h * (0.22 + ((i * 37) % 23) / 60);
    return { bx: x + i * bw, bh };
  });
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={top} /><stop offset="1" stopColor={bot} /></linearGradient>
        <clipPath id={`${id}-clip`}><rect x={x} y={y} width={w} height={h} /></clipPath>
      </defs>
      <rect x={x} y={y} width={w} height={h} fill={`url(#${id}-sky)`} />
      <g clipPath={`url(#${id}-clip)`}>
        {time === "morning" && <circle cx={x + w * 0.25} cy={y + h * 0.62} r={h * 0.12} fill="#FFF1C4" />}
        {time === "evening" && <circle cx={x + w * 0.7} cy={y + h * 0.78} r={h * 0.14} fill="#FFC27A" />}
        {time === "night" && <circle cx={x + w * 0.78} cy={y + h * 0.2} r={h * 0.07} fill="#F2EED8" />}
        {blds.map((b, i) => (
          <g key={i}>
            <rect x={b.bx} y={y + h - b.bh} width={bw + 1} height={b.bh} fill={CITY[time]} />
            {time === "night" && Array.from({ length: 6 }).map((_, k) => ((i + k) % 3 !== 0 ? <rect key={k} x={b.bx + 10 + (k % 2) * (bw / 2 - 6)} y={y + h - b.bh + 16 + Math.floor(k / 2) * 30} width={bw / 4} height={12} fill="#FFD77A" opacity={0.85} /> : null))}
          </g>
        ))}
      </g>
      <rect x={x} y={y} width={w} height={h} fill="none" stroke={O.white} strokeWidth={16} />
      {Array.from({ length: panes - 1 }).map((_, i) => <line key={i} x1={x + (w * (i + 1)) / panes} y1={y} x2={x + (w * (i + 1)) / panes} y2={y + h} stroke={O.white} strokeWidth={12} />)}
      <rect x={x} y={y} width={w} height={h} fill="none" stroke={INK} strokeWidth={SW} />
    </g>
  );
};

// ---------------------------------------------------------------- lighting
export type Light = { x: number; y: number; r: number; color?: string };
// Time-of-day grade. Lights (lamps, monitors) punch holes in the night darkness and glow.
export const Lighting: React.FC<{ id: string; time: TimeOfDay; lights?: Light[]; beams?: { x: number; y: number; w: number; h: number }[] }> = ({ id, time, lights = [], beams = [] }) => {
  if (time === "afternoon") return null;
  if (time === "morning")
    return (
      <g>
        {beams.map((b, i) => <path key={i} d={`M${b.x},${b.y} L${b.x + b.w},${b.y} L${b.x + b.w + 520},${FOOT + 120} L${b.x + 380},${FOOT + 120} Z`} fill="#FFF3D2" opacity={0.22} />)}
        <rect x={-900} y={-900} width={4800} height={2700} fill="#FFD9A0" opacity={0.1} />
      </g>
    );
  const dark = time === "night" ? 0.74 : 0.22;
  const tint = time === "night" ? "#0B1030" : "#7A3A5A";
  return (
    <g>
      <defs>
        <radialGradient id={`${id}-hole`}><stop offset="0" stopColor="#000" stopOpacity={1} /><stop offset="0.5" stopColor="#000" stopOpacity={0.6} /><stop offset="1" stopColor="#000" stopOpacity={0} /></radialGradient>
        <mask id={`${id}-mask`} maskUnits="userSpaceOnUse" x={-900} y={-900} width={4800} height={2700}>
          <rect x={-900} y={-900} width={4800} height={2700} fill="#FFF" />
          {lights.map((l, i) => <circle key={i} cx={l.x} cy={l.y} r={l.r} fill={`url(#${id}-hole)`} />)}
        </mask>
        {lights.map((l, i) => (
          <radialGradient key={i} id={`${id}-g${i}`}><stop offset="0" stopColor={l.color ?? "#FFD58A"} stopOpacity={time === "night" ? 0.16 : 0.12} /><stop offset="1" stopColor={l.color ?? "#FFD58A"} stopOpacity={0} /></radialGradient>
        ))}
      </defs>
      {time === "evening" && <rect x={-900} y={-900} width={4800} height={2700} fill="#FF9A62" opacity={0.14} />}
      <rect x={-900} y={-900} width={4800} height={2700} fill={tint} opacity={dark} mask={`url(#${id}-mask)`} />
      {lights.map((l, i) => <circle key={i} cx={l.x} cy={l.y} r={l.r * 0.55} fill={`url(#${id}-g${i})`} />)}
    </g>
  );
};

// ---------------------------------------------------------------- furniture + props
export const PendantLamp: React.FC<{ x: number; y?: number; on: boolean }> = ({ x, y = 210, on }) => (
  <g>
    <line x1={x} y1={CEILING} x2={x} y2={y - 40} stroke={INK} strokeWidth={4} />
    <path d={`M${x - 56},${y} Q${x - 50},${y - 52} ${x},${y - 54} Q${x + 50},${y - 52} ${x + 56},${y} Z`} fill={O.black} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    <ellipse cx={x} cy={y + 2} rx={22} ry={8} fill={on ? "#FFF1B8" : "#E8E2D4"} stroke={INK} strokeWidth={3} />
  </g>
);

export const Plant: React.FC<{ x: number; footY?: number; size?: number; kind?: "monstera" | "snake" | "succulent"; white?: boolean }> = ({ x, footY = FOOT, size = 1, kind = "monstera", white = false }) => {
  const s = size;
  const pot = white ? O.potWhite : O.pot;
  const leaf = (lx: number, ly: number, r: number, a: number, k: number) => (
    <g key={k} transform={`translate(${lx} ${ly}) rotate(${a})`}>
      <ellipse cx={0} cy={-r} rx={r * 0.62} ry={r} fill={k % 2 ? O.leafDark : O.leaf} stroke={INK} strokeWidth={4} />
      <path d={`M0,0 L0,${-r * 1.7}`} stroke={INK} strokeWidth={2.5} opacity={0.6} />
      {kind === "monstera" && <path d={`M${-r * 0.62},${-r} L${-r * 0.2},${-r * 0.9} M${r * 0.62},${-r * 1.2} L${r * 0.2},${-r * 1.05}`} stroke={O.wall} strokeWidth={4} />}
    </g>
  );
  return (
    <g transform={`translate(${x} ${footY}) scale(${s})`}>
      {kind === "snake"
        ? [-20, -6, 8, 20].map((dx, i) => <path key={i} d={`M${dx},-90 Q${dx + (i % 2 ? 10 : -10)},-200 ${dx + (i - 1.5) * 6},-${250 + (i % 2) * 30} Q${dx + 12},-200 ${dx + 14},-90 Z`} fill={i % 2 ? O.leafDark : O.leaf} stroke={INK} strokeWidth={4} />)
        : kind === "succulent"
        ? [-28, -14, 0, 14, 28].map((a, i) => leaf(0, -44, 18, a * 2.2, i))
        : [[-40, -150, 44, -30], [30, -170, 48, 25], [-6, -200, 52, -4], [-56, -110, 36, -55], [52, -120, 38, 50]].map(([lx, ly, r, a], i) => leaf(lx, ly, r, a, i))}
      {kind !== "succulent" && <path d="M0,-90 L0,-200" stroke={O.leafDark} strokeWidth={5} />}
      <path d={kind === "succulent" ? "M-30,-44 L30,-44 L24,0 L-24,0 Z" : "M-46,-92 L46,-92 L36,0 L-36,0 Z"} fill={pot} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    </g>
  );
};

// Desk with hairpin legs. x = left edge, w = width.
export const Desk: React.FC<{ x: number; w?: number; topY?: number; footY?: number; modesty?: boolean }> = ({ x, w = 320, topY = DESK_TOP, footY = FOOT, modesty = false }) => (
  <g>
    {modesty
      ? <rect x={x + 10} y={topY + 18} width={w - 20} height={footY - topY + 40} rx={6} fill={O.woodDark} stroke={INK} strokeWidth={SW} />
      : [x + 24, x + w - 24].map((lx, i) => <path key={i} d={`M${lx - 10},${topY + 16} L${lx},${footY} L${lx + 10},${topY + 16}`} fill="none" stroke={O.black} strokeWidth={7} strokeLinejoin="round" />)}
    <rect x={x} y={topY} width={w} height={20} rx={5} fill={O.wood} stroke={INK} strokeWidth={SW} />
  </g>
);

// Office chair for a character facing right, seated at hipX. Draw BEFORE the character.
export const OfficeChair: React.FC<{ hipX: number; footY?: number; color?: string; facing?: "right" | "left" | "front" }> = ({ hipX, footY = FOOT, color = O.black, facing = "right" }) => {
  const seatY = footY - 78 - 14 + 8;
  const f = facing === "left" ? -1 : 1;
  if (facing === "front")
    return (
      <g>
        <rect x={hipX - 82} y={seatY - 210} width={164} height={200} rx={34} fill={color} stroke={INK} strokeWidth={SW} />
        <rect x={hipX - 74} y={seatY} width={148} height={22} rx={10} fill={color} stroke={INK} strokeWidth={SW} />
        <line x1={hipX} y1={seatY + 22} x2={hipX} y2={footY - 14} stroke={INK} strokeWidth={10} />
        <path d={`M${hipX - 60},${footY} L${hipX},${footY - 14} L${hipX + 60},${footY}`} fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" />
      </g>
    );
  return (
    <g transform={`translate(${hipX} 0) scale(${f} 1)`}>
      <rect x={-92} y={seatY - 190} width={36} height={190} rx={16} fill={color} stroke={INK} strokeWidth={SW} />
      <rect x={-80} y={seatY} width={170} height={24} rx={10} fill={color} stroke={INK} strokeWidth={SW} />
      <line x1={0} y1={seatY + 24} x2={0} y2={footY - 14} stroke={INK} strokeWidth={10} />
      <path d={`M-64,${footY} L0,${footY - 14} L64,${footY}`} fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" />
      <circle cx={-64} cy={footY} r={7} fill={INK} /><circle cx={64} cy={footY} r={7} fill={INK} />
    </g>
  );
};

// Monitor seen from the side (screen faces left, toward a right-facing seated character).
export const MonitorSide: React.FC<{ x: number; topY?: number; on?: boolean; glow?: string }> = ({ x, topY = DESK_TOP, on = true, glow = O.screen }) => (
  <g>
    <ellipse cx={x} cy={topY - 2} rx={30} ry={7} fill={O.black} stroke={INK} strokeWidth={4} />
    <path d={`M${x},${topY - 4} L${x + 4},${topY - 64}`} stroke={INK} strokeWidth={8} />
    <path d={`M${x - 12},${topY - 46} L${x + 6},${topY - 50} L${x + 16},${topY - 190} L${x - 2},${topY - 186} Z`} fill={O.black} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    {on && <path d={`M${x - 10},${topY - 52} L${x},${topY - 186}`} stroke={glow} strokeWidth={5} strokeLinecap="round" />}
  </g>
);
// Monitor seen from the front (for wide shots behind a front-facing character).
export const MonitorFront: React.FC<{ x: number; topY?: number; content?: "code" | "chart" | "blank" }> = ({ x, topY = DESK_TOP, content = "chart" }) => (
  <g>
    <rect x={x - 14} y={topY - 50} width={28} height={50} fill={O.black} />
    <ellipse cx={x} cy={topY - 2} rx={40} ry={8} fill={O.black} stroke={INK} strokeWidth={4} />
    <rect x={x - 110} y={topY - 190} width={220} height={140} rx={10} fill={O.black} stroke={INK} strokeWidth={5} />
    <rect x={x - 100} y={topY - 180} width={200} height={120} rx={4} fill={O.screen} />
    {content === "chart" && <path d={`M${x - 84},${topY - 80} L${x - 40},${topY - 110} L${x},${topY - 96} L${x + 50},${topY - 150} L${x + 84},${topY - 140}`} fill="none" stroke="#3DBE62" strokeWidth={6} />}
    {content === "code" && [0, 1, 2, 3, 4].map((i) => <rect key={i} x={x - 84 + (i % 2) * 20} y={topY - 168 + i * 20} width={90 + ((i * 29) % 60)} height={8} rx={3} fill={["#7F77DD", "#E3A07A", "#3DBE62"][i % 3]} />)}
  </g>
);
export const Keyboard: React.FC<{ x: number; topY?: number }> = ({ x, topY = DESK_TOP }) => (
  <g>
    <path d={`M${x},${topY - 2} L${x + 96},${topY - 2} L${x + 90},${topY - 10} L${x + 6},${topY - 10} Z`} fill={O.greyLight} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
    <ellipse cx={x + 124} cy={topY - 6} rx={12} ry={6} fill={O.greyLight} stroke={INK} strokeWidth={3} />
  </g>
);
export const Mug: React.FC<{ x: number; y: number; color?: string; steam?: boolean }> = ({ x, y, color = O.white, steam = true }) => (
  <g>
    <path d={`M${x + 14},${y - 26} q16,0 16,12 q0,12 -16,12`} fill="none" stroke={INK} strokeWidth={5} />
    <rect x={x - 16} y={y - 36} width={32} height={36} rx={5} fill={color} stroke={INK} strokeWidth={5} />
    {steam && <path d={`M${x - 6},${y - 46} q-6,-10 0,-18 M${x + 6},${y - 48} q-6,-10 0,-18`} fill="none" stroke="#B9B2A6" strokeWidth={3} strokeLinecap="round" />}
  </g>
);
export const StickyNotes: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g>
    {[["#FFE27A", 0, -4], ["#FF9FB8", 26, 3], ["#9FE3F0", 10, 22]].map(([c, dx, a], i) => (
      <rect key={i} x={x + (dx as number)} y={y + i * 14} width={30} height={30} fill={c as string} stroke={INK} strokeWidth={3} transform={`rotate(${a} ${x + (dx as number) + 15} ${y + i * 14 + 15})`} />
    ))}
  </g>
);
export const Headphones: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g>
    <path d={`M${x - 26},${y} Q${x},${y - 40} ${x + 26},${y}`} fill="none" stroke={INK} strokeWidth={7} />
    <rect x={x - 36} y={y - 10} width={18} height={24} rx={7} fill={O.terracotta} stroke={INK} strokeWidth={4} />
    <rect x={x + 18} y={y - 10} width={18} height={24} rx={7} fill={O.terracotta} stroke={INK} strokeWidth={4} />
  </g>
);
export const IcedCoffee: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g>
    <line x1={x + 4} y1={y - 60} x2={x + 12} y2={y - 84} stroke="#FF8FC0" strokeWidth={6} strokeLinecap="round" />
    <path d={`M${x - 16},${y - 60} L${x + 16},${y - 60} L${x + 12},${y} L${x - 12},${y} Z`} fill="#E8D2B8" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    <rect x={x - 17} y={y - 66} width={34} height={8} rx={3} fill={O.white} stroke={INK} strokeWidth={3} />
  </g>
);
export const RingLight: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g>
    <line x1={x} y1={y} x2={x} y2={y - 120} stroke={INK} strokeWidth={5} />
    <circle cx={x} cy={y - 150} r={34} fill="none" stroke={INK} strokeWidth={14} />
    <circle cx={x} cy={y - 150} r={34} fill="none" stroke="#FFF6E0" strokeWidth={8} />
    <ellipse cx={x} cy={y} rx={22} ry={6} fill={O.black} />
  </g>
);
export const Shaker: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g>
    <rect x={x - 14} y={y - 70} width={28} height={70} rx={8} fill="#3E6FD8" stroke={INK} strokeWidth={4} />
    <rect x={x - 16} y={y - 82} width={32} height={16} rx={5} fill={O.black} stroke={INK} strokeWidth={3} />
  </g>
);
export const Trophy: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g>
    <rect x={x - 20} y={y - 14} width={40} height={14} fill={O.black} stroke={INK} strokeWidth={3} />
    <path d={`M${x - 6},${y - 14} L${x - 6},${y - 30} L${x + 6},${y - 30} L${x + 6},${y - 14}`} fill="#E8B23A" stroke={INK} strokeWidth={3} />
    <path d={`M${x - 22},${y - 70} L${x + 22},${y - 70} Q${x + 20},${y - 30} ${x},${y - 30} Q${x - 20},${y - 30} ${x - 22},${y - 70} Z`} fill="#E8B23A" stroke={INK} strokeWidth={4} />
  </g>
);
export const Books: React.FC<{ x: number; y: number; n?: number }> = ({ x, y, n = 5 }) => (
  <g>
    {Array.from({ length: n }).map((_, i) => {
      const h = 60 + ((i * 17) % 30);
      return <rect key={i} x={x + i * 24} y={y - h} width={22} height={h} fill={["#5E7FB8", "#E3A07A", "#9DB89B", "#E8B23A", "#8A6FB8"][i % 5]} stroke={INK} strokeWidth={3} />;
    })}
  </g>
);
export const Bookshelf: React.FC<{ x: number; footY?: number; w?: number; h?: number }> = ({ x, footY = WALL_BASE + 40, w = 260, h = 520 }) => (
  <g>
    <rect x={x} y={footY - h} width={w} height={h} fill={O.woodLight} stroke={INK} strokeWidth={SW} />
    {[0.25, 0.5, 0.75].map((f, i) => <rect key={i} x={x} y={footY - h * f - 8} width={w} height={14} fill={O.wood} stroke={INK} strokeWidth={4} />)}
    <Books x={x + 20} y={footY - h * 0.75 - 8} n={6} />
    <Books x={x + 40} y={footY - h * 0.5 - 8} n={4} />
    <Plant x={x + w - 50} footY={footY - h * 0.5 - 8} size={0.5} kind="succulent" />
    <Books x={x + 20} y={footY - h * 0.25 - 8} n={8} />
    <Trophy x={x + w / 2} y={footY - 8} />
  </g>
);
export const Whiteboard: React.FC<{ x: number; y: number; w?: number; h?: number }> = ({ x, y, w = 420, h = 260 }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} rx={8} fill={O.white} stroke={O.grey} strokeWidth={12} />
    <rect x={x} y={y} width={w} height={h} rx={8} fill="none" stroke={INK} strokeWidth={5} />
    <path d={`M${x + 40},${y + h - 50} L${x + 120},${y + h - 110} L${x + 190},${y + h - 90} L${x + 290},${y + 70}`} fill="none" stroke="#3DBE62" strokeWidth={7} strokeLinecap="round" />
    <path d={`M${x + 290},${y + 70} l-24,4 m24,-4 l-6,22`} fill="none" stroke="#3DBE62" strokeWidth={7} strokeLinecap="round" />
    <rect x={x + 40} y={y + 36} width={120} height={10} rx={4} fill="#5E7FB8" />
    <rect x={x + 40} y={y + 58} width={80} height={10} rx={4} fill="#E3A07A" />
    <rect x={x + w * 0.35} y={y + h} width={w * 0.3} height={12} fill={O.grey} stroke={INK} strokeWidth={3} />
  </g>
);
export const TVScreen: React.FC<{ x: number; y: number; w?: number; h?: number; on?: boolean }> = ({ x, y, w = 380, h = 220, on = true }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} rx={8} fill={O.black} stroke={INK} strokeWidth={SW} />
    {on && <rect x={x + 12} y={y + 12} width={w - 24} height={h - 24} rx={3} fill="#F4F1EA" />}
    {on && [0.25, 0.45, 0.62, 0.8].map((f, i) => <rect key={i} x={x + 40 + i * ((w - 80) / 4)} y={y + h - 30 - (h - 70) * f} width={(w - 80) / 4 - 16} height={(h - 70) * f} fill={["#9DB89B", "#5E7FB8", "#E3A07A", "#3DBE62"][i]} />)}
  </g>
);
export const GlassWall: React.FC<{ x: number; w: number; footY?: number; top?: number; door?: boolean }> = ({ x, w, footY = WALL_BASE, top = 40, door = false }) => (
  <g>
    <rect x={x} y={top} width={w} height={footY - top} fill={O.glass} opacity={0.35} />
    <rect x={x} y={(top + footY) / 2 - 20} width={w} height={40} fill={O.white} opacity={0.55} />
    {Array.from({ length: Math.max(1, Math.round(w / 220)) + 1 }).map((_, i, arr) => {
      const mx = x + (w * i) / (arr.length - 1);
      return <line key={i} x1={mx} y1={top} x2={mx} y2={footY} stroke={O.black} strokeWidth={8} />;
    })}
    <line x1={x} y1={top} x2={x + w} y2={top} stroke={O.black} strokeWidth={8} />
    {door && <rect x={x + w - 26} y={(top + footY) / 2 + 30} width={10} height={70} rx={4} fill={O.greyLight} stroke={INK} strokeWidth={3} />}
    <path d={`M${x + 30},${top + 40} L${x + 90},${top + 140} M${x + 54},${top + 40} L${x + 100},${top + 116}`} stroke={O.white} strokeWidth={5} opacity={0.7} />
  </g>
);
export const FramedArt: React.FC<{ x: number; y: number; w?: number; h?: number; v?: number }> = ({ x, y, w = 160, h = 200, v = 0 }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} fill={O.white} stroke={INK} strokeWidth={SW} />
    <rect x={x + 14} y={y + 14} width={w - 28} height={h - 28} fill={["#F3D9B5", "#CFE3D0", "#E8D2F0"][v % 3]} />
    <circle cx={x + w * 0.38} cy={y + h * 0.4} r={w * 0.18} fill={["#E3A07A", "#5E7FB8", "#FF8FC0"][v % 3]} />
    <path d={`M${x + 14},${y + h - 14} L${x + w * 0.5},${y + h * 0.5} L${x + w - 14},${y + h - 14} Z`} fill={["#9DB89B", "#E3A07A", "#7F77DD"][v % 3]} />
  </g>
);
export const NeonSign: React.FC<{ x: number; y: number; on: boolean }> = ({ x, y, on }) => (
  <g>
    {on && <path d={`M${x},${y} q30,-50 60,0 t60,0 t60,0`} fill="none" stroke={O.neon} strokeWidth={26} opacity={0.25} strokeLinecap="round" />}
    <path d={`M${x},${y} q30,-50 60,0 t60,0 t60,0`} fill="none" stroke={on ? O.neon : "#C98AA6"} strokeWidth={9} strokeLinecap="round" />
    <path d={`M${x + 200},${y - 30} l14,-14 m-14,14 l14,14`} stroke={on ? O.neon : "#C98AA6"} strokeWidth={8} strokeLinecap="round" />
  </g>
);
export const WallClock: React.FC<{ x: number; y: number; h: number; m: number; r?: number }> = ({ x, y, h, m, r = 46 }) => {
  const ma = (m / 60) * Math.PI * 2 - Math.PI / 2, ha = ((h % 12) / 12 + m / 720) * Math.PI * 2 - Math.PI / 2;
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={O.white} stroke={INK} strokeWidth={SW} />
      <line x1={x} y1={y} x2={x + Math.cos(ha) * r * 0.5} y2={y + Math.sin(ha) * r * 0.5} stroke={INK} strokeWidth={6} strokeLinecap="round" />
      <line x1={x} y1={y} x2={x + Math.cos(ma) * r * 0.75} y2={y + Math.sin(ma) * r * 0.75} stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <circle cx={x} cy={y} r={4} fill={INK} />
    </g>
  );
};
export const Counter: React.FC<{ x: number; w: number; footY?: number }> = ({ x, w, footY = WALL_BASE + 30 }) => {
  const topY = footY - 230;
  return (
    <g>
      <rect x={x} y={topY + 20} width={w} height={footY - topY - 20} fill={O.accent} stroke={INK} strokeWidth={SW} />
      {Array.from({ length: Math.floor(w / 120) }).map((_, i) => (
        <g key={i}>
          <rect x={x + 10 + i * 120} y={topY + 36} width={108} height={footY - topY - 52} rx={6} fill={O.accentShade} stroke={INK} strokeWidth={4} />
          <rect x={x + 54 + i * 120} y={topY + 50} width={20} height={6} rx={3} fill={O.white} stroke={INK} strokeWidth={2} />
        </g>
      ))}
      <rect x={x - 10} y={topY} width={w + 20} height={24} rx={4} fill={O.woodLight} stroke={INK} strokeWidth={SW} />
      {/* wall cabinets */}
      <rect x={x} y={topY - 420} width={w} height={150} fill={O.white} stroke={INK} strokeWidth={SW} />
      {Array.from({ length: Math.floor(w / 150) }).map((_, i) => <line key={i} x1={x + (i + 1) * 150} y1={topY - 420} x2={x + (i + 1) * 150} y2={topY - 270} stroke={INK} strokeWidth={4} />)}
    </g>
  );
};
export const CoffeeMachine: React.FC<{ x: number; y: number; on?: boolean }> = ({ x, y, on = true }) => (
  <g>
    <rect x={x - 60} y={y - 170} width={120} height={170} rx={12} fill={O.black} stroke={INK} strokeWidth={SW} />
    <rect x={x - 40} y={y - 150} width={80} height={36} rx={6} fill="#3A3A44" />
    <circle cx={x + 28} cy={y - 132} r={6} fill={on ? "#FF5A5A" : "#6A6A70"} />
    <rect x={x - 16} y={y - 100} width={32} height={20} fill="#55555E" />
    <Mug x={x} y={y - 6} steam={on} />
  </g>
);
export const Fridge: React.FC<{ x: number; footY?: number }> = ({ x, footY = WALL_BASE + 30 }) => (
  <g>
    <rect x={x} y={footY - 420} width={190} height={420} rx={14} fill={O.white} stroke={INK} strokeWidth={SW} />
    <line x1={x} y1={footY - 290} x2={x + 190} y2={footY - 290} stroke={INK} strokeWidth={5} />
    <rect x={x + 20} y={footY - 380} width={10} height={60} rx={4} fill={O.grey} />
    <rect x={x + 20} y={footY - 260} width={10} height={90} rx={4} fill={O.grey} />
    <StickyNotes x={x + 100} y={footY - 380} />
  </g>
);
export const WaterCooler: React.FC<{ x: number; footY?: number }> = ({ x, footY = FOOT }) => (
  <g>
    <rect x={x - 46} y={footY - 260} width={92} height={260} rx={10} fill={O.white} stroke={INK} strokeWidth={SW} />
    <rect x={x - 20} y={footY - 200} width={40} height={14} rx={4} fill="#5E7FB8" stroke={INK} strokeWidth={3} />
    <path d={`M${x - 40},${footY - 262} Q${x - 46},${footY - 380} ${x},${footY - 386} Q${x + 46},${footY - 380} ${x + 40},${footY - 262} Z`} fill="#9FD3F0" opacity={0.85} stroke={INK} strokeWidth={5} />
    <ellipse cx={x} cy={footY - 330} rx={20} ry={30} fill="#FFFFFF" opacity={0.5} />
  </g>
);
export const Couch: React.FC<{ x: number; w?: number; footY?: number }> = ({ x, w = 420, footY = FOOT }) => (
  <g>
    <rect x={x} y={footY - 230} width={w} height={130} rx={26} fill={O.accentShade} stroke={INK} strokeWidth={SW} />
    <rect x={x + 30} y={footY - 130} width={w - 60} height={70} rx={18} fill={O.accent} stroke={INK} strokeWidth={SW} />
    <rect x={x - 10} y={footY - 160} width={56} height={120} rx={20} fill={O.accentShade} stroke={INK} strokeWidth={SW} />
    <rect x={x + w - 46} y={footY - 160} width={56} height={120} rx={20} fill={O.accentShade} stroke={INK} strokeWidth={SW} />
    <rect x={x + 30} y={footY - 60} width={14} height={60} fill={O.black} />
    <rect x={x + w - 44} y={footY - 60} width={14} height={60} fill={O.black} />
    <rect x={x + 80} y={footY - 200} width={90} height={70} rx={16} fill={O.terracotta} stroke={INK} strokeWidth={4} transform={`rotate(-8 ${x + 125} ${footY - 165})`} />
  </g>
);

// ---------------------------------------------------------------- meeting-room pieces (glass-tower view, video call)
const TOWERS: [number, number, number][] = [
  // [x offset 0..1, width 0..1, height 0..1]
  [0.0, 0.16, 0.62], [0.13, 0.12, 0.86], [0.27, 0.18, 0.7], [0.43, 0.1, 0.95], [0.52, 0.17, 0.58], [0.68, 0.14, 0.8], [0.81, 0.19, 0.66],
];
const TOWER_COL: Record<TimeOfDay, [string, string]> = {
  morning: ["#8FB0C8", "#B9D2E2"], afternoon: ["#6F98BC", "#A7C6DE"], evening: ["#5A4E80", "#8A6E96"], night: ["#141A30", "#232A48"],
};
// Floor-to-ceiling window wall with a dense glass-tower skyline.
export const TowerWindowWall: React.FC<{ id: string; x: number; w: number; time: TimeOfDay; top?: number; bottom?: number; panes?: number }> = ({ id, x, w, time, top = CEILING, bottom = WALL_BASE, panes = 3 }) => {
  const h = bottom - top;
  const [top1, bot1] = SKY[time];
  const [tc, tl] = TOWER_COL[time];
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={top1} /><stop offset="1" stopColor={bot1} /></linearGradient>
        <clipPath id={`${id}-clip`}><rect x={x} y={top} width={w} height={h} /></clipPath>
      </defs>
      <rect x={x} y={top} width={w} height={h} fill={`url(#${id}-sky)`} />
      <g clipPath={`url(#${id}-clip)`}>
        {time === "night" && <circle cx={x + w * 0.82} cy={top + h * 0.12} r={h * 0.04} fill="#F2EED8" />}
        {time === "evening" && <circle cx={x + w * 0.3} cy={top + h * 0.55} r={h * 0.07} fill="#FFC27A" />}
        {TOWERS.map(([ox, ow, oh], i) => {
          const tx = x + ox * w, tw = ow * w, th = oh * h, ty = bottom - th;
          const rows = Math.floor(th / 34), cols = Math.max(2, Math.floor(tw / 30));
          return (
            <g key={i}>
              <rect x={tx} y={ty} width={tw} height={th} fill={i % 2 ? tc : tl} />
              {i === 3 && <line x1={tx + tw / 2} y1={ty} x2={tx + tw / 2} y2={ty - 60} stroke={tc} strokeWidth={5} />}
              {Array.from({ length: cols - 1 }).map((_, c) => <line key={`c${c}`} x1={tx + ((c + 1) * tw) / cols} y1={ty} x2={tx + ((c + 1) * tw) / cols} y2={bottom} stroke={time === "night" ? "#0E1224" : "#FFFFFF"} strokeWidth={2} opacity={0.35} />)}
              {Array.from({ length: rows }).map((_, r) => <line key={`r${r}`} x1={tx} y1={ty + r * 34} x2={tx + tw} y2={ty + r * 34} stroke={time === "night" ? "#0E1224" : "#FFFFFF"} strokeWidth={2} opacity={0.3} />)}
              {time === "night" && Array.from({ length: rows * cols }).map((_, k) => ((k * 7 + i * 3) % 5 < 2 ? <rect key={`l${k}`} x={tx + (k % cols) * (tw / cols) + 4} y={ty + Math.floor(k / cols) * 34 + 6} width={tw / cols - 8} height={20} fill="#FFD77A" opacity={0.8} /> : null))}
            </g>
          );
        })}
        {/* reflection streaks */}
        {[0.18, 0.55].map((f, i) => <path key={i} d={`M${x + w * f},${top} L${x + w * f + 60},${top} L${x + w * f - 120},${bottom} L${x + w * f - 180},${bottom} Z`} fill="#FFFFFF" opacity={time === "night" ? 0.04 : 0.1} />)}
      </g>
      {Array.from({ length: panes + 1 }).map((_, i) => <rect key={i} x={x + (w * i) / panes - 9} y={top} width={18} height={h} fill={O.greyLight} stroke={INK} strokeWidth={4} />)}
      <rect x={x} y={bottom - 70} width={w} height={14} fill={O.greyLight} stroke={INK} strokeWidth={3} />
    </g>
  );
};

// A video-call tile: a character's head and shoulders, or an initials avatar.
const TILE_BG = ["#E9DCC8", "#D5E3EA", "#E6DDEE", "#DDE8D8", "#F0DCD2", "#D8DCE6"];
const CallTile: React.FC<{ x: number; y: number; w: number; h: number; i: number; guest?: HumanSpec; initials?: string }> = ({ x, y, w, h, i, guest, initials }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} rx={6} fill={TILE_BG[i % 6]} />
    {guest ? (
      <g>
        <defs><clipPath id={`tile-${i}-${guest.id}`}><rect x={x} y={y} width={w} height={h} rx={6} /></clipPath></defs>
        <g clipPath={`url(#tile-${i}-${guest.id})`}>
          <ellipse cx={x + w / 2} cy={y + h + h * 0.05} rx={w * 0.34} ry={h * 0.32} fill={guest.colors.top} stroke={INK} strokeWidth={4} />
          <g transform={`translate(${x + w / 2} ${y + h * 0.5}) scale(${h / 330})`}><HumanHeadOnly spec={guest} view="front" expr="smile" look={[0, 0]} /></g>
        </g>
      </g>
    ) : (
      <g>
        <circle cx={x + w / 2} cy={y + h / 2} r={h * 0.24} fill={["#5E7FB8", "#E3A07A", "#7F77DD", "#3E9A94"][i % 4]} />
        <text x={x + w / 2} y={y + h / 2 + h * 0.08} textAnchor="middle" fontFamily="Helvetica, Arial, sans-serif" fontWeight={700} fontSize={h * 0.22} fill="#FFFFFF">{initials ?? "?"}</text>
      </g>
    )}
    <rect x={x + 8} y={y + h - 26} width={w * 0.4} height={18} rx={9} fill="#000" opacity={0.35} />
  </g>
);

// Large wall TV: a 3x2 video call (guests = characters, the rest initials) or a slide with a chart.
export const CallScreen: React.FC<{ x: number; y: number; w?: number; h?: number; mode?: "call" | "slide" | "off"; guests?: HumanSpec[] }> = ({ x, y, w = 640, h = 360, mode = "call", guests = [] }) => {
  const pad = 16, tw = (w - pad * 4) / 3, th = (h - pad * 3 - 24) / 2;
  const initials = ["MK", "SR", "JL", "AN", "TP", "RB"];
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={10} fill={O.black} stroke={INK} strokeWidth={SW} />
      {mode === "call" && (
        <g>
          <rect x={x + 8} y={y + 8} width={w - 16} height={h - 16} rx={4} fill="#1E2430" />
          {Array.from({ length: 6 }).map((_, i) => (
            <CallTile key={i} i={i} x={x + pad + (i % 3) * (tw + pad)} y={y + pad + 24 + Math.floor(i / 3) * (th + pad)} w={tw} h={th} guest={guests[i]} initials={initials[i]} />
          ))}
          {[0, 1, 2].map((k) => <circle key={k} cx={x + w - 30 - k * 18} cy={y + 24} r={5} fill="#FFFFFF" opacity={0.7} />)}
        </g>
      )}
      {mode === "slide" && (
        <g>
          <rect x={x + 12} y={y + 12} width={w - 24} height={h - 24} rx={3} fill="#F4F1EA" />
          <rect x={x + 44} y={y + 40} width={w * 0.4} height={14} rx={6} fill="#2C3E5C" />
          {[0.3, 0.5, 0.66, 0.86].map((f, i) => <rect key={i} x={x + 60 + i * ((w - 120) / 4)} y={y + h - 40 - (h - 120) * f} width={(w - 120) / 4 - 20} height={(h - 120) * f} fill={["#9DB89B", "#5E7FB8", "#E3A07A", "#3DBE62"][i]} />)}
        </g>
      )}
    </g>
  );
};
export const Credenza: React.FC<{ x: number; w: number; y: number }> = ({ x, w, y }) => (
  <g>
    <rect x={x} y={y} width={w} height={56} rx={6} fill="#3E5878" stroke={INK} strokeWidth={SW} />
    <line x1={x + w / 3} y1={y + 8} x2={x + w / 3} y2={y + 48} stroke={INK} strokeWidth={3} opacity={0.5} />
    <line x1={x + (2 * w) / 3} y1={y + 8} x2={x + (2 * w) / 3} y2={y + 48} stroke={INK} strokeWidth={3} opacity={0.5} />
    <Plant x={x + w * 0.62} footY={y} size={0.5} kind="succulent" white />
    <rect x={x + w * 0.78} y={y - 22} width={90} height={22} rx={5} fill={O.black} stroke={INK} strokeWidth={3} />
    <rect x={x + w * 0.16} y={y - 64} width={20} height={64} rx={4} fill="#DCE8EE" stroke={INK} strokeWidth={3} opacity={0.9} />
  </g>
);
// White meeting table with a dark centre strip; front panel hides seated legs.
export const MeetingTable: React.FC<{ x: number; w: number; topY?: number; footY?: number }> = ({ x, w, topY = DESK_TOP, footY = FOOT }) => (
  <g>
    <rect x={x + 30} y={topY + 18} width={w - 60} height={footY - topY + 40} rx={6} fill="#E4E6EA" stroke={INK} strokeWidth={SW} />
    <rect x={x + 30} y={topY + 18} width={w - 60} height={18} fill="#C9CED6" />
    <rect x={x} y={topY} width={w} height={22} rx={5} fill="#F7F7F5" stroke={INK} strokeWidth={SW} />
    <rect x={x + 60} y={topY + 6} width={w - 120} height={8} rx={3} fill="#3A3F4A" />
  </g>
);
// Open laptop seen from behind (lid toward camera).
export const LaptopBack: React.FC<{ x: number; topY?: number; w?: number }> = ({ x, topY = DESK_TOP, w = 120 }) => (
  <g>
    <path d={`M${x},${topY} L${x + w},${topY} L${x + w - 6},${topY - w * 0.72} L${x + 6},${topY - w * 0.72} Z`} fill="#5A606C" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    <circle cx={x + w / 2} cy={topY - w * 0.38} r={8} fill="#9AA0AC" />
  </g>
);
export const WaterGlass: React.FC<{ x: number; y?: number }> = ({ x, y = DESK_TOP }) => (
  <g>
    <path d={`M${x - 12},${y - 44} L${x + 12},${y - 44} L${x + 10},${y} L${x - 10},${y} Z`} fill="#DCEFF6" opacity={0.85} stroke={INK} strokeWidth={3} />
    <rect x={x - 10} y={y - 26} width={20} height={24} fill="#9FD3F0" opacity={0.6} />
  </g>
);
