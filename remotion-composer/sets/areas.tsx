import React from "react";
import { HumanSpec, Pose } from "../characters/human";
import {
  TimeOfDay, Cam, Light, RoomShell, Window, Lighting, PendantLamp, Plant, Desk, OfficeChair, MonitorSide,
  Keyboard, Mug, StickyNotes, Headphones, IcedCoffee, RingLight, Shaker, Trophy, Bookshelf, Whiteboard, TVScreen,
  GlassWall, FramedArt, NeonSign, WallClock, Counter, CoffeeMachine, Fridge, WaterCooler, Couch, Books,
  TowerWindowWall, CallScreen, Credenza, MeetingTable, LaptopBack, WaterGlass,
  OFFICE as O, INK, FOOT, WALL_BASE, DESK_TOP, CEILING,
} from "./office";

// The four office areas. Rooms are ~2700 world units wide so the cast has space; wide shots use zoom 0.7.
// Each renders the full set; pass characters as children (drawn after furniture,
// before the time-of-day lighting so night darkens them too). Use each area's MARKS to place characters
// and CAMS for framing (16:9 and 9:16).

type AreaProps = { time: TimeOfDay; lampsOn?: boolean; children?: React.ReactNode; clock?: [number, number] };
const lampsFor = (t: TimeOfDay, override?: boolean) => override ?? (t === "evening" || t === "night");

// ================================================================ OPEN DESKS
export const OPEN_DESKS = [
  { owner: "theo", hipX: 260 },
  { owner: "dev", hipX: 900 },
  { owner: "veronica", hipX: 1540 },
  { owner: "aiden", hipX: 2180 },
] as const;
export const OPEN_MARKS = {
  desks: OPEN_DESKS, // seated typing at hipX, y = seatHip(spec); facing right toward the desk
  aisle: [730, 1370, 2010, 2650], // standing spots between desks (y = standHip(spec))
  front: { footY: 1046 },          // foreground floor line for characters walking/standing in front of the desks
};
export const OPEN_CAMS: Record<string, Cam> = {
  wide: { cx: 1440, cy: 430, zoom: 0.66 },
  ...Object.fromEntries(OPEN_DESKS.map((d) => [`${d.owner}Desk`, { cx: d.hipX + 160, cy: 600, zoom: 1.45 }])),
  ...Object.fromEntries(OPEN_DESKS.map((d) => [`${d.owner}Tall`, { cx: d.hipX + 140, cy: 650, zoom: 1.6 }])),
};

const DeskProps: React.FC<{ owner: string; hipX: number }> = ({ owner, hipX }) => {
  const t = DESK_TOP;
  if (owner === "theo") return <g><Mug x={hipX + 240} y={t} /><StickyNotes x={hipX + 316} y={t - 176} /></g>;
  if (owner === "dev") return <g><Headphones x={hipX + 236} y={t - 8} /><Plant x={hipX + 356} footY={t} size={0.55} kind="succulent" white /></g>;
  if (owner === "veronica") return <g><IcedCoffee x={hipX + 240} y={t} /><RingLight x={hipX + 360} y={t} /></g>;
  return <g><Shaker x={hipX + 240} y={t} /><Trophy x={hipX + 356} y={t} /></g>;
};

export const OpenOffice: React.FC<AreaProps> = ({ time, lampsOn, children, clock = [10, 10] }) => {
  const on = lampsFor(time, lampsOn);
  const wins = [[150, -60, 560, 660], [810, -60, 560, 660], [1470, -60, 560, 660], [2130, -60, 560, 660]] as const;
  const lights: Light[] = [
    ...OPEN_DESKS.map((d) => ({ x: d.hipX + 300, y: DESK_TOP - 120, r: 300, color: "#BFE3FF" })),
    ...(on ? OPEN_DESKS.map((d) => ({ x: d.hipX + 200, y: 300, r: 480 })) : []),
  ];
  return (
    <g>
      <RoomShell />
      {wins.map(([x, y, w, h], i) => <Window key={i} id={`ow${i}`} x={x} y={y} w={w} h={h} time={time} />)}
      <WallClock x={760} y={-150} h={clock[0]} m={clock[1]} r={44} />
      <Plant x={70} footY={WALL_BASE + 30} size={1.2} />
      <Plant x={2780} footY={WALL_BASE + 30} size={1.1} kind="snake" white />
      {OPEN_DESKS.map((d) => <PendantLamp key={d.owner} x={d.hipX + 200} y={150} on={on} />)}
      {OPEN_DESKS.map((d) => <OfficeChair key={d.owner} hipX={d.hipX} />)}
      {OPEN_DESKS.map((d) => (
        <g key={d.owner}>
          <Desk x={d.hipX + 60} />
          <MonitorSide x={d.hipX + 300} />
          <Keyboard x={d.hipX + 96} />
          <DeskProps owner={d.owner} hipX={d.hipX} />
        </g>
      ))}
      {children}
      <Lighting id="open" time={time} lights={lights} beams={wins.map(([x, y, w, h]) => ({ x: x + 60, y: y + h, w: w - 120, h: 0 }))} />
    </g>
  );
};

// ================================================================ PRIYA'S OFFICE
export const PRIYA_MARKS = {
  priyaSeat: { hipX: 1350 },    // front-facing behind the desk (legs hidden by the desk panel): y = seatHip(spec)
  visitorSeat: { hipX: 780 },   // visitor chair, facing right toward the desk
  door: { hipX: 2380 },         // standing in the doorway (y = standHip(spec))
};
export const PRIYA_CAMS: Record<string, Cam> = {
  wide: { cx: 1400, cy: 430, zoom: 0.68 },
  priya: { cx: 1350, cy: 560, zoom: 1.6 },
  visitor: { cx: 1040, cy: 600, zoom: 1.35 },
  priyaTall: { cx: 1350, cy: 620, zoom: 1.6 },
};
export const PriyaOffice: React.FC<AreaProps> = ({ time, lampsOn, children }) => {
  const on = lampsFor(time, lampsOn);
  const lights: Light[] = [{ x: 1480, y: DESK_TOP - 80, r: 280, color: "#BFE3FF" }, ...(on ? [{ x: 1350, y: 320, r: 600 }, { x: 330, y: 380, r: 340 }] : [])];
  return (
    <g>
      <RoomShell accentFrom={520} accentTo={2060} rug={[880, 1820]} />
      <Window id="pw" x={1000} y={-60} w={700} h={620} time={time} panes={3} />
      <FramedArt x={640} y={60} w={200} h={250} v={1} />
      <Bookshelf x={160} h={660} w={300} />
      <Plant x={1900} footY={WALL_BASE + 40} size={1.3} />
      <GlassWall x={2060} w={760} top={CEILING} door />
      <PendantLamp x={1350} y={180} on={on} />
      {/* executive chair behind Priya, visitor chair facing the desk */}
      <OfficeChair hipX={PRIYA_MARKS.priyaSeat.hipX} facing="front" color="#3A3440" />
      <OfficeChair hipX={PRIYA_MARKS.visitorSeat.hipX} color={O.accentShade} />
      {children}
      <Desk x={1050} w={600} modesty />
      {/* laptop seen from behind, mug, nameplate */}
      <path d={`M1410,${DESK_TOP} L1550,${DESK_TOP} L1542,${DESK_TOP - 110} L1418,${DESK_TOP - 110} Z`} fill={O.greyLight} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      <circle cx={1480} cy={DESK_TOP - 56} r={12} fill={O.white} />
      <Mug x={1180} y={DESK_TOP} color={O.terracotta} steam={time !== "night"} />
      <rect x={1250} y={DESK_TOP - 30} width={120} height={30} rx={4} fill={O.black} stroke={INK} strokeWidth={4} />
      <rect x={1266} y={DESK_TOP - 20} width={88} height={8} rx={3} fill="#E8B23A" />
      <Lighting id="priya" time={time} lights={lights} beams={[{ x: 1060, y: 560, w: 580, h: 0 }]} />
    </g>
  );
};

// ================================================================ MEETING ROOM
// Glass-tower windows on the left, slate-blue wall, big video-call TV on a floating shelf, white table.
export const MEETING_MARKS = {
  backSeats: [{ hipX: 820 }, { hipX: 1180 }, { hipX: 1540 }], // front-facing behind the table (tableSeatPose), y = seatHip(spec)
  leftEnd: { hipX: 330 },     // chair at the window end, facing right toward the screen
  presenter: { hipX: 1990 },  // standing under the TV, body toward it, face to the room (use PRESENTER_POSE; y = standHip(spec))
};
// Presenting: body turned to the screen, far arm pointing up at it, face turned to the room.
export const PRESENTER_POSE: Pose = {
  view: "tq", headView: "front", chest: 0.4, hip: 0.4,
  armA: { fk: [10, 14] }, armB: { fk: [138, 6] }, handB: "point",
  legA: [10, -14], legB: [-4, 0],
};
export const MEETING_CAMS: Record<string, Cam> = {
  wide: { cx: 1440, cy: 430, zoom: 0.68 },
  table: { cx: 1120, cy: 580, zoom: 1.1 },
  presenter: { cx: 2060, cy: 460, zoom: 1.2 },
  screen: { cx: 2240, cy: 230, zoom: 2.0 },
  centerTall: { cx: 1180, cy: 620, zoom: 1.6 },
  presenterTall: { cx: 1980, cy: 520, zoom: 1.4 },
};
export const MeetingRoom: React.FC<AreaProps & { screen?: "call" | "slide" | "off"; guests?: HumanSpec[] }> = ({ time, lampsOn, children, screen = "call", guests = [] }) => {
  const on = lampsFor(time, lampsOn);
  const lights: Light[] = [
    { x: 2240, y: 230, r: 420, color: "#BFD8FF" },
    ...(on ? [{ x: 1180, y: 300, r: 760 }, { x: 1900, y: 320, r: 460 }] : []),
  ];
  return (
    <g>
      <RoomShell accentFrom={900} accentTo={2700} accentColor={O.slate} />
      <TowerWindowWall id="mtw" x={0} w={900} time={time} />
      <FramedArt x={1060} y={20} w={150} h={200} v={1} />
      {/* recessed ceiling light strips */}
      {[1000, 1600].map((lx) => <rect key={lx} x={lx} y={CEILING - 14} width={420} height={14} rx={4} fill={on ? "#FFF1B8" : "#E8E4DA"} stroke={INK} strokeWidth={3} />)}
      <CallScreen x={1920} y={40} w={640} h={360} mode={time === "night" && !on ? "off" : screen} guests={guests} />
      <Credenza x={1860} w={760} y={620} />
      <OfficeChair hipX={MEETING_MARKS.leftEnd.hipX} color={O.navy} />
      {MEETING_MARKS.backSeats.map((s) => <OfficeChair key={s.hipX} hipX={s.hipX} facing="front" color={O.navy} />)}
      {children}
      <MeetingTable x={540} w={1300} />
      <LaptopBack x={720} />
      <LaptopBack x={1430} w={110} />
      <Plant x={1160} footY={DESK_TOP} size={0.5} kind="succulent" white />
      <WaterGlass x={1010} /><WaterGlass x={1660} />
      <Mug x={900} y={DESK_TOP} color={O.navy} steam={false} />
      <rect x={1260} y={DESK_TOP - 6} width={110} height={6} rx={2} fill="#2A2A32" />
      {/* frosted glass edge in the foreground */}
      <rect x={2640} y={CEILING} width={300} height={1400} fill={O.glass} opacity={0.32} />
      <line x1={2640} y1={CEILING} x2={2640} y2={1400} stroke={O.black} strokeWidth={10} />
      <rect x={2640} y={440} width={300} height={44} fill={O.white} opacity={0.45} />
      <Lighting id="meet" time={time} lights={lights} beams={[{ x: 120, y: WALL_BASE - 80, w: 660, h: 0 }]} />
    </g>
  );
};

// ================================================================ BREAK ROOM
export const BREAK_MARKS = {
  coffee: { hipX: 640 },   // standing at the coffee machine, facing left (y = standHip(spec))
  cooler: { hipX: 1720 },  // standing by the water cooler, facing right
  couch: [{ hipX: 2140 }, { hipX: 2340 }], // seated on the couch (y = COUCH_HIP), facing left/front
};
export const COUCH_HIP = FOOT - 130 - 8;
export const BREAK_CAMS: Record<string, Cam> = {
  wide: { cx: 1420, cy: 430, zoom: 0.68 },
  coffee: { cx: 560, cy: 560, zoom: 1.45 },
  cooler: { cx: 2000, cy: 600, zoom: 1.3 },
  coffeeTall: { cx: 560, cy: 640, zoom: 1.6 },
};
export const BreakRoom: React.FC<AreaProps> = ({ time, lampsOn, children }) => {
  const on = lampsFor(time, lampsOn);
  const lights: Light[] = [
    { x: 820, y: 80, r: 320, color: "#FF5FA2" },
    ...(on ? [{ x: 1860, y: 320, r: 440 }, { x: 2240, y: 340, r: 440 }, { x: 420, y: 560, r: 300 }] : []),
  ];
  return (
    <g>
      <RoomShell accentFrom={1640} accentTo={3000} />
      <Window id="bw" x={1900} y={-60} w={520} h={460} time={time} panes={2} />
      <Counter x={240} w={1180} />
      <NeonSign x={720} y={110} on={time !== "afternoon"} />
      <CoffeeMachine x={420} y={680} />
      <Mug x={600} y={680} color={O.terracotta} steam={false} />
      <Mug x={650} y={680} color={O.accentShade} steam={false} />
      <ellipse cx={940} cy={672} rx={70} ry={14} fill={O.white} stroke={INK} strokeWidth={4} />
      {[[910, 652, "#E3A07A"], [942, 646, "#E8B23A"], [972, 654, "#9DB89B"]].map(([x, y, c], i) => <circle key={i} cx={x as number} cy={y as number} r={20} fill={c as string} stroke={INK} strokeWidth={4} />)}
      <Books x={1160} y={680} n={3} />
      <Fridge x={1440} />
      <Plant x={100} footY={FOOT} size={1.15} kind="snake" />
      <PendantLamp x={1860} y={170} on={on} />
      <PendantLamp x={2240} y={190} on={on} />
      <WaterCooler x={1860} />
      <Couch x={1990} w={480} />
      <Plant x={2700} footY={WALL_BASE + 30} size={1.15} />
      {children}
      <Lighting id="break" time={time} lights={lights} beams={[{ x: 1960, y: 400, w: 400, h: 0 }]} />
    </g>
  );
};

export const AREAS = { OpenOffice, PriyaOffice, MeetingRoom, BreakRoom };
