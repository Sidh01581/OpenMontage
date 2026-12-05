import React from "react";
import { Camera, LightPool, Vignette, Room, ChairBack, Desk, Laptop, Lamp, Later, Mochi, Clock, C, INK, SW, lerp, ease, Sky, LIE_AT, BedBlanket } from "./art";
import { TheoPuppet, InsertHand, POSES, mixPose, TheoPose } from "./rig";
import { MorningLight } from "./act2";
import { ShotProps } from "./shots";
import { S32c } from "./act3";
import { LaptopFront } from "./sets";
import { armIK } from "./actions";

// DISCIPLINE BEATS MOTIVATION v2 — new props + new shots in the LATER. style (pure SVG, functions of frame/duration).
const HV = "'Helvetica Neue', Helvetica, Arial, sans-serif";
const Frame: React.FC<{ children: React.ReactNode; bg?: string }> = ({ children, bg = "#000" }) => (
  <svg width={1920} height={1080} viewBox="0 0 1920 1080" xmlns="http://www.w3.org/2000/svg" style={{ display: "block" }}>
    <rect width={1920} height={1080} fill={bg} />
    {children}
  </svg>
);
const seg = (f: number, a: number, b: number) => ease((f - a) / (b - a));
const GOLD = "#E8B23A", GREEN = "#2E8B57";

// ------------------------------------------------------------------ props
// Nightstand right of the bed with a twin-bell alarm clock reading 5:30.
export const Nightstand: React.FC<{ frame: number; ring?: boolean; off?: boolean }> = ({ frame, ring = false, off = false }) => {
  const sh = ring ? Math.sin(frame * 2.2) * 5 : 0;
  return (
    <g transform="translate(28 0)">
      <rect x={652} y={720} width={124} height={140} rx={6} fill={C.wood} stroke={INK} strokeWidth={SW} />
      <line x1={664} y1={790} x2={764} y2={790} stroke={INK} strokeWidth={4} />
      <circle cx={714} cy={756} r={5} fill={INK} /><circle cx={714} cy={824} r={5} fill={INK} />
      <g transform={`translate(${714 + sh} 676) rotate(${sh * 0.8})`}>
        <circle cx={-26} cy={-36} r={13} fill="#C0566A" stroke={INK} strokeWidth={4} />
        <circle cx={26} cy={-36} r={13} fill="#C0566A" stroke={INK} strokeWidth={4} />
        <line x1={-20} y1={40} x2={-28} y2={50} stroke={INK} strokeWidth={6} strokeLinecap="round" />
        <line x1={20} y1={40} x2={28} y2={50} stroke={INK} strokeWidth={6} strokeLinecap="round" />
        <circle cx={0} cy={4} r={40} fill="#C0566A" stroke={INK} strokeWidth={SW} />
        <Clock x={0} y={4} r={30} h={5} m={30} />
        <rect x={-8} y={-50} width={16} height={8} rx={3} fill={off ? "#7DB86A" : "#3A3A44"} stroke={INK} strokeWidth={3} />
      </g>
      {ring && [0, 1, 2].map((i) => (
        <path key={i} d={`M${640 - i * 16},${640 - i * 6} q-10,20 0,40 M${788 + i * 16},${640 - i * 6} q10,20 0,40`} fill="none" stroke={INK} strokeWidth={4} opacity={0.5 + 0.5 * Math.sin(frame * 0.8 + i)} strokeLinecap="round" />
      ))}
    </g>
  );
};

export const EnergyBar: React.FC<{ x: number; y: number; level: number; s?: number }> = ({ x, y, level, s = 1 }) => {
  const L = Math.max(0, Math.min(1, level));
  const col = L > 0.55 ? "#7DB86A" : L > 0.28 ? GOLD : "#E0604A";
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-110} y={-34} width={220} height={68} rx={14} fill="#FFFFFF" stroke={INK} strokeWidth={SW} />
      <rect x={110} y={-14} width={14} height={28} rx={4} fill={INK} />
      <rect x={-98} y={-22} width={196 * L} height={44} rx={8} fill={col} />
      <path d="M-14,-24 L-30,4 L-6,4 L-18,28 L14,-6 L-8,-6 Z" fill="#FFF6D6" stroke={INK} strokeWidth={3} strokeLinejoin="round" opacity={0.95} />
    </g>
  );
};

export const Candle: React.FC<{ x: number; y: number; h: number; frame: number; lit?: number }> = ({ x, y, h, frame, lit = 1 }) => {
  const fl = Math.sin(frame * 0.9) * 3 + Math.sin(frame * 2.1) * 1.5;
  return (
    <g>
      <ellipse cx={x} cy={y} rx={46} ry={10} fill="#C9B79A" stroke={INK} strokeWidth={4} />
      <rect x={x - 22} y={y - h} width={44} height={h} rx={6} fill="#F4EEE2" stroke={INK} strokeWidth={5} />
      <path d={`M${x - 22},${y - h + 10} q8,14 14,2 q6,16 12,0`} fill="none" stroke="#E2D6C0" strokeWidth={4} />
      <line x1={x} y1={y - h} x2={x} y2={y - h - 12} stroke={INK} strokeWidth={4} />
      {lit > 0.02 && (
        <g opacity={lit}>
          <circle cx={x} cy={y - h - 30} r={60 * lit} fill="#FFD36E" opacity={0.18} />
          <path d={`M${x},${y - h - 12} C${x - 14},${y - h - 26} ${x - 6 + fl},${y - h - 52} ${x + fl},${y - h - 62} C${x + 8 + fl},${y - h - 48} ${x + 14},${y - h - 28} ${x},${y - h - 12} Z`} fill="#FFB33A" stroke={INK} strokeWidth={3} />
          <path d={`M${x},${y - h - 16} C${x - 5},${y - h - 26} ${x + fl * 0.5},${y - h - 40} ${x + fl * 0.6},${y - h - 44} C${x + 4},${y - h - 34} ${x + 6},${y - h - 24} ${x},${y - h - 16} Z`} fill="#FFF1B8" />
        </g>
      )}
    </g>
  );
};

// Door on the right wall (open 0..1 swings into the room, light spills in) + optional sneakers on the floor.
export const Door: React.FC<{ open?: number; shoes?: boolean; light?: string }> = ({ open = 0, shoes = true, light = "#FFE3A8" }) => (
  <g>
    <rect x={1824} y={404} width={232} height={456} fill="#5A4030" stroke={INK} strokeWidth={SW} />
    <rect x={1838} y={418} width={204} height={442} fill={open > 0 ? light : "#3A2A20"} />
    {open > 0 && <path d={`M1838,860 L2042,860 L${2042 + 260 * open},1080 L${1838 - 120 * open},1080 Z`} fill={light} opacity={0.35} />}
    <path d={`M1838,418 L${1838 + 204 * (1 - open * 0.75)},${418 - 18 * open} L${1838 + 204 * (1 - open * 0.75)},${860 + 18 * open} L1838,860 Z`} fill="#B98252" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <circle cx={1838 + 180 * (1 - open * 0.75)} cy={650} r={9} fill={GOLD} stroke={INK} strokeWidth={3} />
    {shoes && <Sneakers x={1760} y={856} />}
  </g>
);

export const Sneakers: React.FC<{ x: number; y: number; s?: number; lift?: number }> = ({ x, y, s = 1, lift = 0 }) => (
  <g transform={`translate(${x} ${y - lift}) scale(${s})`}>
    {[0, 1].map((i) => (
      <g key={i} transform={`translate(${i * 74} ${i * 6})`}>
        <path d="M-40,0 L-40,-26 Q-24,-28 -12,-40 L4,-24 Q26,-18 42,-12 Q48,-4 46,4 L-40,4 Z" fill="#FFFFFF" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <path d="M-40,4 L46,4" stroke="#E0806A" strokeWidth={8} />
        <path d="M-14,-30 L-6,-22 M-6,-36 L2,-28" stroke={INK} strokeWidth={3} />
      </g>
    ))}
  </g>
);

const MONTHS = ["JUNE", "JULY"];
// Wall calendar poster: 5x7 grid; ticks(i) -> 0..1 draw progress; blank = pulsing empty square index.
export const CalendarPoster: React.FC<{ x: number; y: number; w?: number; title: string; ticks: (i: number) => number; pulse?: number; frame: number; cells?: number }> =
  ({ x, y, w = 300, title, ticks, pulse = -1, frame, cells = 30 }) => {
  const cw = (w - 40) / 7, top = 70;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={0} y={0} width={w} height={top + 5 * cw + 24} rx={8} fill="#FFFDF6" stroke={INK} strokeWidth={SW} />
      <rect x={0} y={0} width={w} height={54} rx={8} fill="#C0566A" stroke={INK} strokeWidth={SW} />
      <text x={w / 2} y={37} textAnchor="middle" fontFamily={HV} fontWeight={800} fontSize={28} fill="#FFFFFF" letterSpacing={3}>{title}</text>
      {Array.from({ length: cells }).map((_, i) => {
        const cx = 20 + (i % 7) * cw, cy = top + Math.floor(i / 7) * cw;
        const p = ticks(i);
        const pul = i === pulse ? 0.5 + 0.5 * Math.sin(frame * 0.35) : 0;
        return (
          <g key={i}>
            <rect x={cx + 3} y={cy + 3} width={cw - 6} height={cw - 6} rx={5} fill={pul ? `rgba(232,178,58,${0.25 + 0.35 * pul})` : "#F1EBDD"} stroke={i === pulse ? INK : "#C9BFA8"} strokeWidth={i === pulse ? 4 : 2} strokeDasharray={i === pulse ? "8 6" : undefined} />
            {p > 0 && <path d={`M${cx + cw * 0.22},${cy + cw * 0.52} L${cx + cw * 0.42},${cy + cw * 0.74} L${cx + cw * 0.8},${cy + cw * 0.26}`} fill="none" stroke={GREEN} strokeWidth={cw * 0.13} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={cw * 1.2} strokeDashoffset={cw * 1.2 * (1 - p)} />}
          </g>
        );
      })}
    </g>
  );
};

// 66-day poster: 11x6 grid fills to exactly n squares; big counter; optional range bar 18 -> 66 -> far longer.
export const Poster66: React.FC<{ x: number; y: number; n: number; bar?: number }> = ({ x, y, n, bar = 0 }) => {
  const N = Math.max(0, Math.min(66, Math.round(n)));
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={0} y={0} width={640} height={420} rx={10} fill="#FFFDF6" stroke={INK} strokeWidth={SW} />
      {Array.from({ length: 66 }).map((_, i) => (
        <rect key={i} x={26 + (i % 11) * 30} y={30 + Math.floor(i / 11) * 30} width={24} height={24} rx={4} fill={i < N ? GOLD : "#EDE5D2"} stroke={i < N ? INK : "#C9BFA8"} strokeWidth={2} />
      ))}
      <text x={500} y={120} textAnchor="middle" fontFamily={HV} fontWeight={800} fontSize={110} fill={INK}>{N}</text>
      <text x={500} y={162} textAnchor="middle" fontFamily={HV} fontWeight={700} fontSize={26} fill="#5A4A3A">days, on average</text>
      <text x={500} y={196} textAnchor="middle" fontFamily={HV} fontWeight={500} fontSize={20} fill="#7A6A5A">to feel automatic</text>
      {bar > 0 && (
        <g opacity={Math.min(1, bar * 1.5)}>
          {/* range: 18 days ... 66 average ... far longer (open-ended arrow) */}
          <line x1={40} y1={300} x2={40 + 540 * bar} y2={300} stroke={INK} strokeWidth={8} strokeLinecap="round" />
          <circle cx={40} cy={300} r={12} fill={GREEN} stroke={INK} strokeWidth={4} />
          {bar > 0.35 && <circle cx={238} cy={300} r={14} fill={GOLD} stroke={INK} strokeWidth={4} />}
          {bar > 0.95 && <path d="M566,284 L596,300 L566,316 Z" fill={INK} />}
          <text x={22} y={350} textAnchor="start" fontFamily={HV} fontWeight={800} fontSize={30} fill={INK}>18 days</text>
          {bar > 0.35 && <text x={238} y={350} textAnchor="middle" fontFamily={HV} fontWeight={800} fontSize={30} fill="#B8860B">66</text>}
          {bar > 0.95 && <text x={570} y={350} textAnchor="end" fontFamily={HV} fontWeight={800} fontSize={30} fill={INK}>far longer</text>}
        </g>
      )}
    </g>
  );
};

// Four-step board (replaces the whiteboard schedule look): n blocks filled, lit = highlight index.
const STEPS = [["1", "START TINY", "#E0806A"], ["2", "SAME TIME", "#5E7FB8"], ["3", "REMOVE FRICTION", "#7DB86A"], ["4", "TRACK IT", "#8A6FB8"]];
export const StepBoard: React.FC<{ x: number; y: number; fill: number[]; title?: string; lit?: number }> = ({ x, y, fill, title = "4 STEPS", lit = -1 }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={0} y={0} width={620} height={380} rx={10} fill="#FFFFFF" stroke="#9AA3B5" strokeWidth={16} />
    <rect x={0} y={0} width={620} height={380} rx={10} fill="none" stroke={INK} strokeWidth={SW} />
    <text x={310} y={62} textAnchor="middle" fontFamily={HV} fontWeight={800} fontSize={44} fill="#3A2E2A" letterSpacing={4}>{title}</text>
    {STEPS.map(([n, label, col], i) => {
      const v = Math.max(0, Math.min(1, fill[i] ?? 0));
      const yy = 92 + i * 70;
      return (
        <g key={n}>
          <rect x={30} y={yy} width={560} height={56} rx={10} fill="#F1EBDD" stroke="#C9BFA8" strokeWidth={3} />
          <rect x={30} y={yy} width={560 * v} height={56} rx={10} fill={col} stroke={INK} strokeWidth={v > 0 ? 4 : 0} opacity={lit === i ? 1 : 0.92} />
          {v > 0.6 && <text x={60} y={yy + 40} fontFamily={HV} fontWeight={800} fontSize={32} fill="#FFFFFF" opacity={(v - 0.6) / 0.4}>{n}. {label}</text>}
          {lit === i && <rect x={22} y={yy - 8} width={576} height={72} rx={14} fill="none" stroke={GOLD} strokeWidth={6} />}
        </g>
      );
    })}
  </g>
);

const HabitsBoard: React.FC<{ x: number; y: number; reveal: number }> = ({ x, y, reveal }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={0} y={0} width={620} height={300} rx={10} fill="#FFFFFF" stroke="#9AA3B5" strokeWidth={16} />
    <rect x={0} y={0} width={620} height={300} rx={10} fill="none" stroke={INK} strokeWidth={SW} />
    <text x={310} y={130} textAnchor="middle" fontFamily={HV} fontWeight={800} fontSize={74} fill="#2E8B57" opacity={reveal}>HABITS</text>
    <text x={310} y={210} textAnchor="middle" fontFamily={HV} fontWeight={800} fontSize={60} fill={INK} opacity={Math.max(0, reveal * 2 - 1)}>&gt; willpower</text>
  </g>
);


// v2.2: tiny Later reaction gag (small and funny): pops up from behind an edge, wobbles, optional sweat drop.
export const LaterPeek: React.FC<{ x: number; y: number; s: number; frame: number; at?: number; mood?: any; sweat?: boolean; dx?: number }> = ({ x, y, s, frame, at = 6, mood = "confused", sweat = false, dx = 0 }) => {
  const up = seg(frame, at, at + 10);
  const wob = Math.sin(frame * 0.35) * 4 * up;
  return (
    <g opacity={up}>
      <Later x={x + dx * up} y={y + (1 - up) * 60 * s * 3} s={s} mood={mood} frame={frame} tilt={wob} />
      {sweat && <path d={`M${x + 70 * s},${y - 60 * s + (frame % 30) * 0.8} q-8,14 0,20 q8,-6 0,-20 Z`} fill="#8FC8FF" stroke={INK} strokeWidth={2.5} opacity={up} />}
    </g>
  );
};

// ------------------------------------------------------------------ shots
const LIE: TheoPose = { ...POSES.lie_back_phone, propF: "none", armF: [12, 8], armB: [8, 10] };   // arms along the body, hands away from the face

export const AlarmRing: React.FC<ShotProps & { sky?: Sky }> = ({ frame, duration, sky = "dawn" }) => {
  const t = ease(frame / duration);
  return (
    <Frame>
      <Camera cx={lerp(728, 740, t)} cy={lerp(690, 680, t)} zoom={lerp(3.2, 3.5, t)}>
        <Room sky={sky} frame={frame} clockH={5} clockM={30} />
        <Nightstand frame={frame} ring />
        <LightPool id="ar" x={742} y={670} r={900} dark="#1A1630" darkness={sky === "dawn" ? 0.55 : 0.2} glow="#FFE3A8" glowStrength={0.18} glowR={300} />
      </Camera>
      <Vignette id="arv" strength={0.5} />
    </Frame>
  );
};

export const WakeEyes: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  return (
    <Frame>
      <Camera cx={lerp(20, 10, t)} cy={555} zoom={lerp(2.3, 2.5, t)}>
        <Room sky="dawn" frame={frame} clockH={5} clockM={30} />
        <TheoPuppet x={LIE_AT.x} y={LIE_AT.y} rot={LIE_AT.rot} pose={LIE} expr={frame < 10 ? "blank" : "shock"} frame={frame} lookX={12} lookY={-4} eyesClosed={frame < 8} />
        <BedBlanket />
        <Nightstand frame={frame} ring />
        <LightPool id="we" x={140} y={520} r={560} dark="#1A1630" darkness={0.55} glow="#FFE3A8" glowStrength={0.15} glowR={300} />
      </Camera>
      <Vignette id="wev" strength={0.5} />
    </Frame>
  );
};

export const ColdWhisper: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  const nuzzle = seg(frame, 6, 40);
  const whisper = frame > 14 && frame < 44 ? 0.25 + 0.25 * Math.max(0, Math.sin(frame * 0.7)) : 0;
  return (
    <Frame>
      <Camera cx={lerp(0, -15, t)} cy={lerp(545, 555, t)} zoom={lerp(2.4, 2.65, t)}>
        <Room sky="dawn" frame={frame} clockH={5} clockM={31} />
        <TheoPuppet x={LIE_AT.x} y={LIE_AT.y} rot={LIE_AT.rot} pose={LIE} expr={frame > 40 ? "exhausted" : "neutral"} frame={frame} lookX={10} lookY={-6} eyesClosed={frame > 52} />
        <BedBlanket />
        <Later x={lerp(50, 20, nuzzle)} y={lerp(500, 508, nuzzle)} s={0.36} mood="sly" frame={frame} grinOpen={0.4} mouth={whisper} tilt={lerp(0, -16, nuzzle)} />
        <Nightstand frame={frame} off={frame > 46} />
        <LightPool id="cw" x={50} y={510} r={560} dark="#1A1630" darkness={0.5} glow="#E0408A" glowStrength={0.16} glowR={260} />
      </Camera>
      <Vignette id="cwv" strength={0.5} />
    </Frame>
  );
};

const STAND_X = 1100;
export const EnergyStand: React.FC<ShotProps & { level: (f: number) => number }> = ({ frame, duration, level }) => {
  const t = ease(frame / duration);
  return (
    <Frame>
      <Camera cx={lerp(1080, 1100, t)} cy={560} zoom={lerp(1.55, 1.65, t)}>
        <Room sky="morning" frame={frame} clockH={7} clockM={5} />
        <TheoPuppet x={STAND_X} y={780} pose={POSES.stand_idle} expr="smile" frame={frame} lookX={4} lookY={-8} />
        <EnergyBar x={STAND_X + 10} y={300} level={level(frame)} />
        <MorningLight id="es" frame={frame} />
      </Camera>
      <Vignette id="esv" strength={0.3} />
    </Frame>
  );
};

export const EnergyCU: React.FC<ShotProps & { level: (f: number) => number }> = ({ frame, duration, level }) => {
  const t = ease(frame / duration);
  return (
    <Frame>
      <Camera cx={STAND_X + 10} cy={lerp(330, 320, t)} zoom={lerp(3.4, 3.7, t)}>
        <Room sky="morning" frame={frame} clockH={7} clockM={5} />
        <EnergyBar x={STAND_X + 10} y={300} level={level(frame)} />
        <MorningLight id="ec" frame={frame} dust={false} />
      </Camera>
      <Vignette id="ecv" strength={0.35} />
    </Frame>
  );
};

export const CandleDesk: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  const k = frame / duration;
  return (
    <Frame>
      <Camera cx={lerp(1400, 1420, t)} cy={500} zoom={lerp(2.3, 2.45, t)}>
        <Room sky="rain" frame={frame} clockH={9} clockM={40} />
        <Desk /><Laptop screenOn={false} />
        <Candle x={1530} y={592} h={lerp(70, 20, k)} frame={frame} lit={1 - seg(frame, duration * 0.8, duration)} />
        <EnergyBar x={1240} y={420} level={lerp(0.55, 0.06, k)} s={0.7} />
        <LightPool id="cd" x={1530} y={520} r={760} dark="#0B0A1C" darkness={0.86} glow="#FFC870" glowStrength={0.35 * (1 - seg(frame, duration * 0.8, duration))} glowR={380} />
      </Camera>
      <Vignette id="cdv" strength={0.6} />
    </Frame>
  );
};

export const RainWindowCU: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  return (
    <Frame>
      <Camera cx={360} cy={lerp(330, 320, t)} zoom={lerp(2.6, 2.8, t)}>
        <Room sky="rain" frame={frame} clockH={8} clockM={10} />
        <Mochi x={420} y={470} s={0.45} frame={frame} pose="sit" mood="closed" />
        <LightPool id="rw" x={360} y={320} r={900} dark="#0B0A1C" darkness={0.55} />
      </Camera>
      <Vignette id="rwv" strength={0.5} />
    </Frame>
  );
};

export const TheoAtWindow: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  return (
    <Frame>
      <Camera cx={lerp(520, 540, t)} cy={520} zoom={lerp(1.7, 1.8, t)}>
        <Room sky="rain" frame={frame} clockH={8} clockM={12} />
        <TheoPuppet x={640} y={820} flip pose={{ ...POSES.stand_idle, headTilt: -4 }} expr="sad" frame={frame} lookX={-6} lookY={-6} />
        <LightPool id="tw" x={360} y={320} r={1300} dark="#0B0A1C" darkness={0.6} glow="#7F9FD4" glowStrength={0.18} glowR={500} />
      </Camera>
      <Vignette id="twv" strength={0.5} />
    </Frame>
  );
};

export const ClockCU530: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  return (
    <Frame>
      <Camera cx={1700} cy={252} zoom={lerp(4.6, 5.0, t)}>
        <Room sky="dawn" frame={frame} clockH={5} clockM={30} />
        <LightPool id="cc" x={1700} y={252} r={700} dark="#FF9A4A" darkness={0.12} glow="#FFE3A8" glowStrength={0.2} glowR={300} />
      </Camera>
      <Vignette id="ccv" strength={0.4} />
    </Frame>
  );
};

export const PlanWrite: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  return (
    <Frame>
      <Camera cx={lerp(1150, 1170, t)} cy={560} zoom={lerp(1.9, 2.0, t)}>
        <Room sky="morning" frame={frame} clockH={7} clockM={0} />
        <Desk /><Lamp on={false} />
        <TheoPuppet x={1180} y={780} pose={POSES.hold_sheet} expr="focused" frame={frame} lookX={10} lookY={6} />
        <MorningLight id="pw" frame={frame} />
      </Camera>
      <Vignette id="pwv" strength={0.3} />
    </Frame>
  );
};

export const ShoesByDoor: React.FC<ShotProps & { sky?: Sky }> = ({ frame, duration, sky = "morning" }) => {
  const t = ease(frame / duration);
  return (
    <Frame>
      <Camera cx={lerp(1860, 1880, t)} cy={lerp(820, 810, t)} zoom={lerp(2.6, 2.8, t)}>
        <Room sky={sky} frame={frame} clockH={7} clockM={0} />
        <Door shoes />
        <MorningLight id="sd" frame={frame} dust={false} />
      </Camera>
      <Vignette id="sdv" strength={0.35} />
    </Frame>
  );
};

export const ChecklistWall: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  return (
    <Frame>
      <Camera cx={lerp(905, 915, t)} cy={lerp(400, 392, t)} zoom={lerp(2.8, 3.0, t)}>
        <Room sky="morning" frame={frame} clockH={7} clockM={0} />
        <g transform="translate(760 250) scale(0.55)">
          <rect x={-20} y={-20} width={560} height={440} fill="#E8D5B0" stroke={INK} strokeWidth={SW} />
          {/* reuse the LATER checklist look */}
          <rect x={0} y={0} width={520} height={400} fill="#FFFFFF" stroke={INK} strokeWidth={SW} />
          {["Wake 5:30", "1 push-up", "Walk"].map((s, i) => (
            <g key={s}>
              <rect x={40} y={70 + i * 110} width={64} height={64} rx={6} fill="none" stroke={INK} strokeWidth={5} />
              <text x={140} y={118 + i * 110} fontFamily={HV} fontWeight={700} fontSize={48} fill="#3A2E2A">{s}</text>
            </g>
          ))}
        </g>
        <MorningLight id="cl" frame={frame} dust={false} />
      </Camera>
      <Vignette id="clv" strength={0.3} />
    </Frame>
  );
};

const WALK = [POSES.walk_contact_a, POSES.walk_contact_b];
const walkPose = (frame: number): TheoPose => {
  const ph = (frame / 9) % 2; const i = Math.floor(ph); const k = ph - i;
  return mixPose(WALK[i % 2], WALK[(i + 1) % 2], ease(k));
};
export const WalkToDoor: React.FC<ShotProps & { from?: number; to?: number; door?: number; expr?: any }> = ({ frame, duration, from = 1250, to = 1700, door = 0, expr = "determined" }) => {
  const t = frame / duration;
  const x = lerp(from, to, t);
  return (
    <Frame>
      <Camera cx={lerp(from + 160, to + 60, ease(t))} cy={560} zoom={1.45}>
        <Room sky="morning" frame={frame} clockH={5} clockM={40} />
        <Door shoes={false} open={door * seg(frame, duration * 0.5, duration)} />
        <TheoPuppet x={x} y={780} pose={{ ...walkPose(frame), propF: "sneakers" }} expr={expr} frame={frame} lookX={10} lookY={2} />
        <MorningLight id="wd" frame={frame} />
      </Camera>
      <Vignette id="wdv" strength={0.3} />
    </Frame>
  );
};

export const WalkPastLater: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = frame / duration;
  return (
    <Frame>
      <Camera cx={lerp(1250, 1400, ease(t))} cy={600} zoom={1.7}>
        <Room sky="morning" frame={frame} clockH={5} clockM={42} />
        <Desk /><Lamp on={false} />
        <Later x={1460} y={540} s={0.42} mood="confused" frame={frame} phone={0.6} />
        <TheoPuppet x={lerp(1050, 1650, t)} y={780} pose={walkPose(frame)} expr="determined" frame={frame} lookX={10} lookY={2} />
        <MorningLight id="wp" frame={frame} />
      </Camera>
      <Vignette id="wpv" strength={0.3} />
    </Frame>
  );
};

export const HabitsBoardShot: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  return (
    <Frame>
      <Camera cx={lerp(950, 960, t)} cy={lerp(470, 460, t)} zoom={lerp(1.9, 2.0, t)}>
        <Room sky="afternoon" frame={frame} clockH={4} clockM={10} />
        <HabitsBoard x={650} y={300} reveal={seg(frame, 10, 40)} />
        <MorningLight id="hb" frame={frame} dust={false} />
      </Camera>
      <Vignette id="hbv" strength={0.3} />
    </Frame>
  );
};

// Calendar wall: two posters (same goal, same month)
const LEFT_TICK = (i: number) => (i === 9 || i === 20 ? 0 : 1);
const CalWall: React.FC<{ frame: number; leftTicks: (i: number) => number; pulseRight?: number; laterPeek?: number }> = ({ frame, leftTicks, pulseRight = -1, laterPeek = 0 }) => (
  <g>
    <rect x={560} y={130} width={700} height={420} fill={C.wall} />
    <CalendarPoster x={590} y={150} w={300} title="A · JUNE" ticks={leftTicks} frame={frame} />
    <CalendarPoster x={930} y={150} w={300} title="B · JUNE" ticks={() => 0} pulse={pulseRight} frame={frame} />
    {laterPeek > 0 && <Later x={1262} y={lerp(560, 470, laterPeek)} s={0.32} mood="sly" frame={frame} />}
  </g>
);
export const CalWallWide: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  return (
    <Frame>
      <Camera cx={lerp(900, 910, t)} cy={lerp(360, 350, t)} zoom={lerp(1.95, 2.05, t)}>
        <Room sky="morning" frame={frame} clockH={7} clockM={0} />
        <CalWall frame={frame} leftTicks={(i) => LEFT_TICK(i) * seg(frame, 20 + i * 1.2, 28 + i * 1.2) * 0} />
        <LaterPeek x={1190} y={430} s={0.26} frame={frame} at={14} mood="sly" />
        <MorningLight id="cw1" frame={frame} dust={false} />
      </Camera>
      <Vignette id="cw1v" strength={0.3} />
    </Frame>
  );
};
export const CalLeftCU: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  return (
    <Frame>
      <Camera cx={740} cy={lerp(330, 320, t)} zoom={lerp(3.0, 3.2, t)}>
        <Room sky="morning" frame={frame} clockH={7} clockM={0} />
        <CalWall frame={frame} leftTicks={(i) => LEFT_TICK(i) * seg(frame, 4 + i * 2.4, 10 + i * 2.4)} />
        <LaterPeek x={912} y={392} s={0.17} frame={frame} at={30} mood="frown" sweat />
      </Camera>
      <Vignette id="clcv" strength={0.3} />
    </Frame>
  );
};
export const CalRightCU: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  return (
    <Frame>
      <Camera cx={1100} cy={lerp(330, 340, t)} zoom={lerp(3.0, 3.15, t)}>
        <Room sky="morning" frame={frame} clockH={7} clockM={0} />
        <CalWall frame={frame} leftTicks={LEFT_TICK} laterPeek={seg(frame, 6, 24)} />
      </Camera>
      <Vignette id="crcv" strength={0.35} />
    </Frame>
  );
};
export const TheoLooksCalendars: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  return (
    <Frame>
      <Camera cx={lerp(880, 900, t)} cy={480} zoom={lerp(1.55, 1.62, t)}>
        <Room sky="morning" frame={frame} clockH={7} clockM={0} />
        <CalWall frame={frame} leftTicks={LEFT_TICK} />
        <LaterPeek x={910} y={560} s={0.24} frame={frame} at={8} mood="confused" />
        <TheoPuppet x={1380} y={820} flip pose={{ ...POSES.stand_small, headTilt: -10 + Math.sin(frame * 0.2) * 3 }} expr="focused" frame={frame} lookX={-8} lookY={-8} />
        <MorningLight id="tl" frame={frame} />
      </Camera>
      <Vignette id="tlv" strength={0.3} />
    </Frame>
  );
};

const P66 = { x: 600, y: 140 };
const P66Wall: React.FC<{ frame: number; n: number; bar?: number }> = ({ n, bar = 0 }) => (
  <g><rect x={570} y={110} width={700} height={480} fill={C.wall} /><Poster66 x={P66.x} y={P66.y} n={n} bar={bar} /></g>
);
export const P66Fill: React.FC<ShotProps & { n0?: number; n1?: number }> = ({ frame, duration, n0 = 0, n1 = 40 }) => {
  const t = ease(frame / duration);
  return (
    <Frame>
      <Camera cx={920} cy={lerp(255, 251, t)} zoom={lerp(2.25, 2.35, t)}>
        <Room sky="afternoon" frame={frame} clockH={4} clockM={0} />
        <P66Wall frame={frame} n={lerp(n0, n1, Math.min(1, frame / (duration * 0.92)))} />
        <LaterPeek x={1215} y={520} s={0.2} frame={frame} at={duration * 0.45} mood="frown" sweat />
      </Camera>
      <Vignette id="p6fv" strength={0.3} />
    </Frame>
  );
};
export const P66Wide: React.FC<ShotProps & { n0?: number }> = ({ frame, duration, n0 = 40 }) => {
  const t = ease(frame / duration);
  const n = lerp(n0, 66, Math.min(1, frame / (duration * 0.7)));   // lands exactly on 66 and holds
  return (
    <Frame>
      <Camera cx={lerp(940, 960, t)} cy={345} zoom={lerp(1.55, 1.62, t)}>
        <Room sky="afternoon" frame={frame} clockH={4} clockM={0} />
        <P66Wall frame={frame} n={n} />
        <TheoPuppet x={1420} y={820} flip pose={{ ...POSES.stand_small, headTilt: -10 }} expr="focused" frame={frame} lookX={-8} lookY={-8} />
        <MorningLight id="p6w" frame={frame} />
      </Camera>
      <Vignette id="p6wv" strength={0.3} />
    </Frame>
  );
};
export const P66Range: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  // bar grows: 18 days at once, 66 at 0.35, "far longer" + arrow at the end (> 0.95) — timed to the words
  const bar = lerp(0.05, 1, seg(frame, 4, duration * 0.62));
  return (
    <Frame>
      <Camera cx={920} cy={lerp(352, 348, t)} zoom={lerp(1.72, 1.77, t)}>
        <Room sky="afternoon" frame={frame} clockH={4} clockM={0} />
        <P66Wall frame={frame} n={66} bar={bar} />
        <LaterPeek x={1225} y={545} s={0.2} frame={frame} at={duration * 0.55} mood="confused" />
      </Camera>
      <Vignette id="p6rv" strength={0.3} />
    </Frame>
  );
};
export const MissedDayCU: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  const ticks = (i: number) => (i < 9 ? 1 : i === 9 ? 0 : i < 14 ? seg(frame, 12 + (i - 10) * 8, 20 + (i - 10) * 8) : 0);
  return (
    <Frame>
      <Camera cx={760} cy={lerp(236, 232, t)} zoom={lerp(3.2, 3.35, t)}>
        <Room sky="afternoon" frame={frame} clockH={4} clockM={0} />
        <rect x={560} y={130} width={420} height={420} fill={C.wall} />
        <CalendarPoster x={590} y={150} w={300} title="A · JUNE" ticks={ticks} pulse={9} frame={frame} />
        <LaterPeek x={915} y={300} s={0.18} frame={frame} at={2} mood={frame > 14 ? "frown" : "sly"} />
      </Camera>
      <Vignette id="mdv" strength={0.3} />
    </Frame>
  );
};

export const ThumbsUp: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  const nod = Math.max(0, Math.sin((frame - 16) * 0.5)) * (frame > 16 && frame < 44 ? 7 : 0);
  const p = { ...mixPose(POSES.stand_idle, POSES.thumbs_up, seg(frame, 4, 16)), headTilt: nod };
  return (
    <Frame>
      <Camera cx={lerp(1100, 1110, t)} cy={lerp(560, 540, t)} zoom={lerp(1.9, 2.05, t)}>
        <Room sky="morning" frame={frame} clockH={7} clockM={10} />
        <TheoPuppet x={1100} y={790} pose={p} expr="grin" frame={frame} lookX={2} lookY={0} />
        <MorningLight id="tu" frame={frame} />
      </Camera>
      <Vignette id="tuv" strength={0.3} />
    </Frame>
  );
};

export const StepBoardShot: React.FC<ShotProps & { fill: (f: number) => number[]; title?: string; lit?: (f: number) => number; zoom?: number; later?: [number, number]; laterMood?: any }> =
  ({ frame, duration, fill, title = "4 STEPS", lit = () => -1, later, laterMood = "confused" }) => {
  const zoom = 2.0;
  const t = ease(frame / duration);
  return (
    <Frame>
      <Camera cx={lerp(955, 965, t)} cy={lerp(484, 480, t)} zoom={lerp(zoom, zoom + 0.06, t)}>
        <Room sky="morning" frame={frame} clockH={7} clockM={0} />
        <StepBoard x={650} y={260} fill={fill(frame)} title={title} lit={lit(frame)} />
        {later && <g><Later x={1312} y={lerp(590, 600, t)} s={lerp(later[0], later[1], seg(frame, 6, 20))} mood={laterMood} frame={frame} tilt={Math.sin(frame * 0.3) * 5} />
          {later[1] < later[0] && <path d="M1290,540 q22,-18 44,0" fill="none" stroke={INK} strokeWidth={3} opacity={seg(frame, 6, 20)} />}</g>}
        <MorningLight id="sb" frame={frame} dust={false} />
      </Camera>
      <Vignette id="sbv" strength={0.3} />
    </Frame>
  );
};

// Push-up on the rug (new pose). Body rotated ~78° so it is near-horizontal, face toward the floor, arms straight down.
export const PushUp: React.FC<ShotProps & { sky?: Sky; reps?: number }> = ({ frame, duration, sky = "morning", reps = 1 }) => {
  const t = ease(frame / duration);
  const cyc = reps > 0 ? Math.sin(Math.min(1, frame / (duration * 0.8)) * Math.PI * reps) : 0;
  const down = Math.max(0, cyc);
  const pose: TheoPose = { lean: 0, headTilt: -8, armF: [80, -down * 70], armB: [76, -down * 66], legF: [0, 0], legB: [2, 0], handF: "open" };
  return (
    <Frame>
      <Camera cx={lerp(700, 710, t)} cy={lerp(860, 850, t)} zoom={lerp(1.75, 1.85, t)}>
        <Room sky={sky} frame={frame} clockH={5} clockM={35} />
        <TheoPuppet x={560} y={lerp(888, 920, down)} rot={78} pose={pose} expr="determined" frame={frame} lookX={8} lookY={6} />
        {sky === "rain" ? <LightPool id="pu" x={360} y={320} r={1400} dark="#0B0A1C" darkness={0.55} /> : <MorningLight id="pu" frame={frame} />}
      </Camera>
      <Vignette id="puv" strength={0.35} />
    </Frame>
  );
};
// Fallback: close-up of hands pressing into the rug.
export const PushUpHands: React.FC<ShotProps & { sky?: Sky; reps?: number }> = ({ frame, duration, sky = "morning", reps = 1 }) => {
  const t = ease(frame / duration);
  const cyc = Math.max(0, Math.sin(Math.min(1, frame / (duration * 0.8)) * Math.PI * reps));
  return (
    <Frame bg="#3A2E2A">
      <Camera cx={960} cy={lerp(560, 570, t)} zoom={lerp(1.0, 1.06, t)}>
        <rect x={-200} y={-200} width={2400} height={1600} fill={C.floor} />
        <ellipse cx={960} cy={760} rx={1300} ry={260} fill="#C0566A" stroke={INK} strokeWidth={SW} />
        <ellipse cx={960} cy={760} rx={1180} ry={200} fill="none" stroke="#E07F8E" strokeWidth={8} />
        <InsertHand x={760} y={lerp(640, 690, cyc)} s={1.6} r={90} grip="flat" />
        <InsertHand x={1160} y={lerp(640, 690, cyc)} s={1.6} r={90} grip="flat" />
        {sky === "rain" ? <rect x={-200} y={-200} width={2400} height={1600} fill="#0B0A1C" opacity={0.4} /> : <rect x={-200} y={-200} width={2400} height={1600} fill="#FFE6A8" opacity={0.12} />}
      </Camera>
      <Vignette id="puhv" strength={0.4} />
    </Frame>
  );
};

export const ProudStand: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  return (
    <Frame>
      <Camera cx={lerp(950, 970, t)} cy={560} zoom={lerp(1.5, 1.58, t)}>
        <Room sky="morning" frame={frame} clockH={5} clockM={40} />
        <Later x={300} y={760} s={0.35} mood="dim" frame={frame} opacity={0.85} />
        <TheoPuppet x={1000} y={790} pose={{ ...POSES.stand_idle, headTilt: -4 }} expr="smile" frame={frame} lookX={6} lookY={-2} />
        <MorningLight id="ps" frame={frame} />
      </Camera>
      <Vignette id="psv" strength={0.3} />
    </Frame>
  );
};

export const CalStreak3: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  const ticks = (i: number) => (i < 3 ? seg(frame, 10 + i * 30, 18 + i * 30) : 0);
  const show = Math.min(2, Math.floor(frame / 30));
  return (
    <Frame>
      <Camera cx={760} cy={lerp(300, 292, t)} zoom={lerp(3.4, 3.6, t)}>
        <Room sky="dawn" frame={frame} clockH={5} clockM={30} />
        <rect x={560} y={130} width={460} height={420} fill={C.wall} />
        <CalendarPoster x={590} y={150} w={300} title="JULY" ticks={ticks} frame={frame} />
        <g transform="translate(960 200)">
          <rect x={-60} y={-40} width={120} height={70} rx={12} fill="#20222A" stroke={INK} strokeWidth={4} />
          <text x={0} y={10} textAnchor="middle" fontFamily={HV} fontWeight={800} fontSize={40} fill="#FF7A5A" opacity={frame % 30 < 22 ? 1 : 0.3}>5:30</text>
          <text x={0} y={60} textAnchor="middle" fontFamily={HV} fontWeight={700} fontSize={22} fill="#5A4A3A">DAY {show + 1}</text>
        </g>
      </Camera>
      <Vignette id="c3v" strength={0.3} />
    </Frame>
  );
};

export const ClothesChair: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  return (
    <Frame>
      <Camera cx={lerp(890, 900, t)} cy={lerp(660, 650, t)} zoom={lerp(3.0, 3.2, t)}>
        <Room sky="night" frame={frame} clockH={9} clockM={30} />
        <ChairBack />
        <g transform="translate(895 690)">
          <rect x={-80} y={-20} width={160} height={26} rx={8} fill="#4A4D57" stroke={INK} strokeWidth={4} />
          <rect x={-74} y={-44} width={148} height={28} rx={8} fill={C.hoodie} stroke={INK} strokeWidth={4} />
          <path d="M-40,-44 Q0,-30 40,-44" fill="none" stroke={C.hoodieShade} strokeWidth={4} />
          <rect x={-60} y={-62} width={120} height={20} rx={6} fill="#FFFFFF" stroke={INK} strokeWidth={4} />
        </g>
        <LightPool id="cc2" x={895} y={640} r={700} dark="#0B0A1C" darkness={0.65} glow="#FFC870" glowStrength={0.25} glowR={300} />
      </Camera>
      <Vignette id="cc2v" strength={0.45} />
    </Frame>
  );
};

export const BookPillow: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  return (
    <Frame>
      <Camera cx={lerp(-110, -100, t)} cy={lerp(625, 617, t)} zoom={lerp(3.4, 3.6, t)}>
        <Room sky="night" frame={frame} clockH={9} clockM={32} />
        <g transform="translate(-112 584) rotate(-8)">
          <rect x={-46} y={-16} width={92} height={22} rx={4} fill="#5E7FB8" stroke={INK} strokeWidth={4} />
          <rect x={-42} y={-12} width={84} height={6} fill="#F4EEE2" />
          <rect x={20} y={-30} width={10} height={20} fill="#E0604A" stroke={INK} strokeWidth={2} />
        </g>
        <LightPool id="bp" x={-110} y={600} r={700} dark="#0B0A1C" darkness={0.6} glow="#FFC870" glowStrength={0.22} glowR={300} />
      </Camera>
      <Vignette id="bpv" strength={0.45} />
    </Frame>
  );
};

// Theo bends at the door and comes up holding the sneakers (new pose), then the door opens.
export const DoorPickUp: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  const bend = seg(frame, 6, 30) * (1 - seg(frame, 40, 62));
  const pose = mixPose({ ...POSES.stand_idle, armF: [30, 20] }, { lean: 48, headTilt: 10, armF: [20, 10], armB: [10, 10], legF: [10, -16], legB: [-8, -14] }, bend);
  const holding = frame > 34;
  return (
    <Frame>
      <Camera cx={lerp(1760, 1780, t)} cy={600} zoom={lerp(1.9, 2.0, t)}>
        <Room sky="dawn" frame={frame} clockH={5} clockM={45} />
        <Door shoes={!holding} open={seg(frame, duration * 0.62, duration)} />
        <TheoPuppet x={1640} y={820} pose={{ ...pose, propF: holding ? "sneakers" : "none" }} expr="determined" frame={frame} lookX={10} lookY={bend > 0.3 ? 10 : 0} />
        <MorningLight id="dp" frame={frame} dust={false} />
      </Camera>
      <Vignette id="dpv" strength={0.3} />
    </Frame>
  );
};
// Fallback: hand lifts the sneakers off the floor by the door.
export const ShoesLift: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  const lift = seg(frame, 14, 40) * 120;
  return (
    <Frame>
      <Camera cx={lerp(1800, 1810, t)} cy={lerp(790, 760, t)} zoom={lerp(2.9, 3.1, t)}>
        <Room sky="dawn" frame={frame} clockH={5} clockM={45} />
        <Door shoes={false} open={seg(frame, duration * 0.6, duration)} />
        <Sneakers x={1760} y={856} lift={lift} />
        <InsertHand x={1790} y={lerp(700, 790, seg(frame, 0, 14)) - lift} s={0.5} r={80} grip="pinch" />
        <MorningLight id="sl" frame={frame} dust={false} />
      </Camera>
      <Vignette id="slv" strength={0.3} />
    </Frame>
  );
};

export const TickCalendar: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  const scrub = Math.sin(frame * 0.9) * 5 * (frame > 18 && frame < 40 ? 1 : 0);
  const pose: TheoPose = { ...POSES.reach_board, armF: [98 + scrub * 0.6, 34 - scrub] };
  const ticks = (i: number) => (i < 11 ? 1 : i === 11 ? seg(frame, 20, 40) : 0);
  return (
    <Frame>
      <Camera cx={lerp(780, 800, t)} cy={lerp(520, 510, t)} zoom={lerp(1.75, 1.85, t)}>
        <Room sky="morning" frame={frame} clockH={5} clockM={50} />
        <rect x={680} y={300} width={360} height={340} fill={C.wall} />
        <CalendarPoster x={700} y={320} w={300} title="JULY" ticks={ticks} frame={frame} />
        <TheoPuppet x={712} y={745} pose={pose} expr="smile" frame={frame} lookX={10} lookY={-4} />
        <MorningLight id="tc" frame={frame} />
      </Camera>
      <Vignette id="tcv" strength={0.3} />
    </Frame>
  );
};

export const BlankToRow: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  const half = duration * 0.45;
  const ticks = (i: number) => (i < 14 ? 1 : i < 21 ? seg(frame, half + (i - 14) * 6, half + 8 + (i - 14) * 6) : 0);
  return (
    <Frame>
      <Camera cx={760} cy={lerp(300, 306, t)} zoom={lerp(3.5, 3.3, t)}>
        <Room sky="morning" frame={frame} clockH={7} clockM={0} />
        <rect x={560} y={130} width={420} height={420} fill={C.wall} />
        <CalendarPoster x={590} y={150} w={300} title="JULY" ticks={ticks} pulse={frame < half ? 14 : -1} frame={frame} />
      </Camera>
      <Vignette id="brv" strength={0.3} />
    </Frame>
  );
};

export const ChainWide: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  return (
    <Frame>
      <Camera cx={lerp(820, 860, t)} cy={lerp(380, 400, t)} zoom={lerp(2.6, 2.2, t)}>
        <Room sky="morning" frame={frame} clockH={7} clockM={0} />
        <rect x={560} y={130} width={760} height={460} fill={C.wall} />
        <CalendarPoster x={590} y={150} w={300} title="JULY" ticks={() => 1} frame={frame} cells={31} />
        <CalendarPoster x={930} y={150} w={300} title="AUGUST" ticks={(i) => (i < 20 ? seg(frame, i * 1.6, i * 1.6 + 6) : 0)} frame={frame} cells={31} />
        <MorningLight id="chw" frame={frame} dust={false} />
      </Camera>
      <Vignette id="chwv" strength={0.3} />
    </Frame>
  );
};

export const AlarmOffHand: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  const reach = seg(frame, 0, 16);
  const press = seg(frame, 16, 21) * (1 - seg(frame, 26, 32));
  const off = frame >= 20;
  return (
    <Frame>
      <Camera cx={lerp(728, 740, t)} cy={lerp(660, 650, t)} zoom={lerp(3.4, 3.6, t)}>
        <Room sky="morning" frame={frame} clockH={5} clockM={30} />
        <Nightstand frame={frame} ring={!off} off={off} />
        <InsertHand x={lerp(588, 718, reach)} y={lerp(560, 600, reach) + press * 6} s={0.5} r={30} grip="point" press={press} />
        <MorningLight id="ao" frame={frame} dust={false} />
      </Camera>
      <Vignette id="aov" strength={0.35} />
    </Frame>
  );
};

export const SitUpSmile: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  const SIT: TheoPose = { lean: 4, legF: [84, -86], legB: [80, -82], armF: [20, 40], armB: [14, 50] };
  return (
    <Frame>
      <Camera cx={lerp(480, 500, t)} cy={600} zoom={lerp(2.0, 2.1, t)}>
        <Room sky="morning" frame={frame} clockH={5} clockM={31} />
        <TheoPuppet x={520} y={720} pose={SIT} expr={frame > 10 ? "grin" : "smile"} frame={frame} lookX={8} lookY={0} />
        <Nightstand frame={frame} off />
        <MorningLight id="su" frame={frame} />
      </Camera>
      <Vignette id="suv" strength={0.3} />
    </Frame>
  );
};

export const DoorSunrise: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  return (
    <Frame>
      <Camera cx={lerp(1780, 1820, t)} cy={600} zoom={lerp(1.8, 1.9, t)}>
        <Room sky="dawn" frame={frame} clockH={5} clockM={50} />
        <Door shoes={false} open={0.3 + 0.7 * seg(frame, 0, duration * 0.7)} light="#FFD08A" />
        <TheoPuppet x={1660} y={820} pose={{ ...POSES.stand_idle, propF: "sneakers", armF: [30, 30] }} expr="grin" frame={frame} lookX={10} lookY={0} />
        <LightPool id="ds" x={1940} y={640} r={1400} dark="#FF9A4A" darkness={0.12} glow="#FFE3A8" glowStrength={0.35} glowR={700} />
      </Camera>
      <Vignette id="dsv" strength={0.3} />
    </Frame>
  );
};

// ------------------------------------------------------------------ NEW OPENING (v2.1)

// Snooze: hand reaches in at dawn and presses the bar on top of the clock; ringing stops.
export const SnoozeHand: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  const reach = seg(frame, 0, 14);
  const press = seg(frame, 14, 18) * (1 - seg(frame, 24, 30));
  const pressed = frame >= 17;
  return (
    <Frame>
      <Camera cx={lerp(728, 740, t)} cy={lerp(660, 650, t)} zoom={lerp(3.4, 3.6, t)}>
        <Room sky="dawn" frame={frame} clockH={5} clockM={30} />
        <Nightstand frame={frame} ring={!pressed} off={pressed} />
        <InsertHand x={lerp(588, 718, reach)} y={lerp(560, 600, reach) + press * 6} s={0.5} r={30} grip="flat" press={press} />
        <LightPool id="sz" x={742} y={670} r={900} dark="#1A1630" darkness={0.5} glow="#FFE3A8" glowStrength={0.16} glowR={300} />
      </Camera>
      <Vignette id="szv" strength={0.5} />
    </Frame>
  );
};

// Laptop open on a course page; the lid closes slowly.
export const LaptopCourse: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  const open = 1 - 0.92 * seg(frame, duration * 0.35, duration * 0.95);
  const h = 560 * open, top = 760 - h;
  return (
    <Frame bg="#2A2236">
      <Camera cx={960} cy={lerp(520, 540, t)} zoom={lerp(1.0, 1.06, t)}>
        <rect x={-200} y={-200} width={2400} height={1600} fill="#3A3046" />
        <rect x={-200} y={800} width={2400} height={600} fill={C.wood} />
        <LaptopFront frame={frame} open={open} mode="doc" lines={0} />
        {open > 0.3 && (
          <g opacity={Math.min(1, (open - 0.3) * 3)}>
            <rect x={630} y={top + 28} width={660} height={Math.max(0, h - 56)} rx={6} fill="#FFFFFF" />
            <rect x={660} y={top + 50} width={600} height={46} rx={8} fill="#5E7FB8" />
            <text x={680} y={top + 82} fontFamily={HV} fontWeight={800} fontSize={26} fill="#FFFFFF">Course · Lesson 1 of 24</text>
            <rect x={660} y={top + 112} width={380} height={Math.max(0, Math.min(230, h - 190))} rx={8} fill="#20222A" />
            {h > 300 && <path d={`M820,${top + 192} L880,${top + 227} L820,${top + 262} Z`} fill="#FFFFFF" />}
            {[0, 1, 2, 3].map((i) => h > 190 + i * 40 && <rect key={i} x={1060} y={top + 120 + i * 40} width={190} height={22} rx={5} fill="#E2E5EC" />)}
            {h > 420 && <rect x={660} y={top + 360} width={600} height={14} rx={7} fill="#E2E5EC" />}
            {h > 420 && <rect x={660} y={top + 360} width={24} height={14} rx={7} fill="#7DB86A" />}
          </g>
        )}
        <rect x={-200} y={-200} width={2400} height={1600} fill="#1A1630" opacity={0.25 * seg(frame, duration * 0.4, duration)} />
      </Camera>
      <Vignette id="lcv" strength={0.5} />
    </Frame>
  );
};

// Fridge open: salad bowl at the front; his hand reaches past it for a bag of chips.
export const FridgeCU: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  const reach = seg(frame, 8, 40);
  const grab = seg(frame, 40, 60);
  return (
    <Frame bg="#1E2230">
      <Camera cx={960} cy={lerp(540, 530, t)} zoom={lerp(1.0, 1.05, t)}>
        <rect x={-200} y={-200} width={2400} height={1600} fill="#DCE6D2" />
        <rect x={420} y={40} width={1080} height={1000} rx={30} fill="#F4F2EC" stroke={INK} strokeWidth={SW} />
        <rect x={470} y={90} width={980} height={900} rx={18} fill="#EAF6FF" stroke={INK} strokeWidth={5} />
        <rect x={470} y={90} width={980} height={900} rx={18} fill="#FFFBE0" opacity={0.35} />
        {[380, 640].map((y) => <rect key={y} x={480} y={y} width={960} height={14} fill="#C9D6E0" stroke={INK} strokeWidth={4} />)}
        {/* top shelf: milk + jars */}
        <rect x={560} y={210} width={90} height={170} rx={10} fill="#FFFFFF" stroke={INK} strokeWidth={5} />
        <rect x={700} y={290} width={110} height={90} rx={12} fill="#E0806A" stroke={INK} strokeWidth={5} />
        {/* the salad, front and centre */}
        <path d="M760,630 C760,560 1140,560 1140,630 Z" fill="#7DB86A" stroke={INK} strokeWidth={5} />
        {[800, 860, 930, 1000, 1070].map((x, i) => <circle key={x} cx={x} cy={575 + (i % 2) * 10} r={26} fill={i % 2 ? "#9CCB6A" : "#5FA04A"} stroke={INK} strokeWidth={4} />)}
        <circle cx={900} cy={565} r={14} fill="#E0604A" stroke={INK} strokeWidth={3} /><circle cx={1010} cy={560} r={12} fill="#E0604A" stroke={INK} strokeWidth={3} />
        <path d="M740,630 L1160,630 L1120,654 L780,654 Z" fill="#FFFFFF" stroke={INK} strokeWidth={5} />
        {/* the snack: bag of chips at the side */}
        <g transform={`translate(${1290 - grab * 260} ${560 - grab * 120}) rotate(${-8 + grab * 8})`}>
          <path d="M-60,-80 L60,-80 L66,70 L-66,70 Z" fill="#E8B23A" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <circle cx={0} cy={0} r={30} fill="#E0604A" stroke={INK} strokeWidth={4} />
          <path d="M-60,-80 L-50,-92 L-36,-80 L-22,-92 L-8,-80 L6,-92 L20,-80 L34,-92 L48,-80 L60,-92" fill="none" stroke={INK} strokeWidth={4} />
        </g>
        {/* bottom drawer */}
        <rect x={520} y={700} width={880} height={240} rx={14} fill="#DDEBF2" stroke={INK} strokeWidth={5} />
        <InsertHand x={lerp(260, 1150, reach) - grab * 260} y={lerp(700, 560, reach) - grab * 120} s={1.3} r={-12} grip={reach > 0.9 ? "curl" : "flat"} />
        <rect x={-200} y={-200} width={2400} height={1600} fill="#FFFBE0" opacity={0.1} />
      </Camera>
      <Vignette id="frv" strength={0.45} />
    </Frame>
  );
};

// Wall list: four goals; "tomorrow" is scrawled next to each one, one by one.
export const WallList: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  const items = ["Wake up early", "Work out", "Learn a skill", "Eat healthy"];
  return (
    <Frame>
      <Camera cx={lerp(950, 960, t)} cy={lerp(470, 464, t)} zoom={lerp(1.85, 1.92, t)}>
        <Room sky="dusk" frame={frame} clockH={9} clockM={0} />
        <rect x={600} y={200} width={720} height={420} fill={C.wall} />
        <g transform="translate(660 230) rotate(-1.5)">
          <rect x={0} y={0} width={600} height={360} fill="#FFFFFF" stroke={INK} strokeWidth={SW} />
          <rect x={270} y={-18} width={60} height={30} fill="#F2D68A" opacity={0.9} />
          {items.map((s, i) => {
            const y = 70 + i * 76;
            const w = seg(frame, 3 + i * 9, 10 + i * 9);   // all four written by ~1.5 s
            return (
              <g key={s}>
                <rect x={30} y={y - 30} width={36} height={36} rx={5} fill="none" stroke={INK} strokeWidth={4} />
                <text x={86} y={y} fontFamily={HV} fontWeight={700} fontSize={36} fill="#3A2E2A">{s}</text>
                <g transform={`translate(${360} ${y - 4}) rotate(-6)`}>
                  <clipPath id={`wl${i}`}><rect x={-6} y={-40} width={250 * w} height={60} /></clipPath>
                  <text x={0} y={0} clipPath={`url(#wl${i})`} fontFamily="'Marker Felt', 'Comic Sans MS', cursive" fontWeight={700} fontSize={40} fill="#C0392B">tomorrow</text>
                </g>
              </g>
            );
          })}
        </g>
        <LightPool id="wl" x={960} y={400} r={1100} dark="#2A1838" darkness={0.35} />
      </Camera>
      <Vignette id="wlv" strength={0.45} />
    </Frame>
  );
};

// Night: Theo lies in the dark, phone glow on his face, heavy and sad.
export const NightPhone: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  return (
    <Frame>
      <Camera cx={lerp(330, 315, t)} cy={lerp(585, 592, t)} zoom={lerp(2.6, 2.85, t)}>
        <Room sky="night" frame={frame} clockH={11} clockM={48} />
        {/* fallback: arms down, the phone is held out of frame; only its glow lights his face (no hand near the face) */}
        <TheoPuppet x={LIE_AT.x} y={LIE_AT.y} rot={LIE_AT.rot} pose={LIE} expr="sad" frame={frame} lookX={8} lookY={-8} />
        <BedBlanket />
        <LightPool id="np" x={300} y={540} r={360} dark="#070A24" darkness={0.95} glow="#7FD4FF" glowStrength={0.42} glowR={240} />
      </Camera>
      <Vignette id="npv" strength={0.65} />
    </Frame>
  );
};

// Beat of silence: lying in the dark, eyes open, staring at the ceiling; very slow push.
export const CeilingStare: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  return (
    <Frame>
      <Camera cx={lerp(290, 285, t)} cy={lerp(600, 596, t)} zoom={lerp(3.0, 3.4, t)}>
        <Room sky="night" frame={frame} clockH={0} clockM={12} />
        <TheoPuppet x={LIE_AT.x} y={LIE_AT.y} rot={LIE_AT.rot} pose={LIE} expr="blank" frame={frame} lookX={-2} lookY={-10} />
        <BedBlanket />
        <LightPool id="cs" x={160} y={420} r={420} dark="#070A24" darkness={0.93} glow="#8FA8E8" glowStrength={0.1} glowR={220} />
      </Camera>
      <Vignette id="csv" strength={0.7} />
    </Frame>
  );
};
export { S32c };

// v2.1 emotional close-up: Theo sits on the bed edge at night, brows drooping, eyes down; slow push-in (cool blue light).
export const SadCU: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  const SIT: TheoPose = { lean: 8, headTilt: 6, legF: [84, -86], legB: [80, -82], armF: [24, 44], armB: [16, 52] };
  return (
    <Frame>
      <Camera cx={lerp(470, 476, t)} cy={lerp(440, 446, t)} zoom={lerp(2.6, 3.2, t)}>
        <Room sky="night" frame={frame} clockH={11} clockM={52} />
        <TheoPuppet x={440} y={712} pose={SIT} expr="sad" frame={frame} lookX={4} lookY={12} />
        <LightPool id="scu" x={430} y={380} r={520} dark="#070A24" darkness={0.9} glow="#7F9FD4" glowStrength={0.28} glowR={300} />
      </Camera>
      <Vignette id="scuv" strength={0.6} />
    </Frame>
  );
};

// v2.1: lamp light fills the room; the tiny eyes under the bed blink out.
export const LampFlood: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  const on = seg(frame, 14, 30);
  const eyes = 1 - seg(frame, duration * 0.45, duration * 0.62);
  const blink = frame % 40 < 3 ? 0.1 : 1;
  return (
    <Frame>
      <Camera cx={lerp(700, 720, t)} cy={lerp(600, 585, t)} zoom={lerp(1.08, 1.13, t)}>
        <Room sky="dawn" frame={frame} clockH={5} clockM={30} lampOn={on > 0.5} />
        <Desk /><Lamp on={on > 0.3} />
        {/* under the bed: two tiny magenta eyes */}
        <rect x={-240} y={806} width={860} height={52} fill="#1A1424" opacity={0.85 * (1 - on * 0.6)} />
        <g opacity={eyes}>
          <ellipse cx={296} cy={830} rx={17} ry={12 * blink} fill="#FF7AB8" stroke={INK} strokeWidth={3} /><ellipse cx={346} cy={830} rx={17} ry={12 * blink} fill="#FF7AB8" stroke={INK} strokeWidth={3} />
          <circle cx={321} cy={830} r={60} fill="#E0408A" opacity={0.22} />
        </g>
        <LightPool id="lf" x={1500} y={480} r={lerp(500, 2600, on)} dark="#0B0A1C" darkness={lerp(0.85, 0.12, on)} glow="#FFC870" glowStrength={0.35 * on} glowR={lerp(200, 1400, on)} />
      </Camera>
      <Vignette id="lfv" strength={0.35} />
    </Frame>
  );
};

// v2.1 montage: calendar close-up on day N (ticks up to N, the new tick lands).
export const CalDay: React.FC<ShotProps & { day: number }> = ({ frame, duration, day }) => {
  const t = ease(frame / duration);
  const ticks = (i: number) => (i < day - 1 ? 1 : i === day - 1 ? seg(frame, 2, 9) : 0);
  return (
    <Frame>
      <Camera cx={760} cy={lerp(300, 294, t)} zoom={lerp(3.3, 3.45, t)}>
        <Room sky="dawn" frame={frame} clockH={5} clockM={30} />
        <rect x={560} y={130} width={460} height={420} fill={C.wall} />
        <CalendarPoster x={590} y={150} w={300} title={day > 30 ? "AUGUST" : "JULY"} ticks={ticks} frame={frame} cells={31} />
        <g transform="translate(965 220)">
          <rect x={-78} y={-46} width={156} height={92} rx={14} fill="#20222A" stroke={INK} strokeWidth={4} />
          <text x={0} y={14} textAnchor="middle" fontFamily={HV} fontWeight={800} fontSize={44} fill="#FFD36E">DAY {day}</text>
        </g>
      </Camera>
      <Vignette id="cdy" strength={0.3} />
    </Frame>
  );
};

// v2.1 gestures
export const PointClock: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  const up = seg(frame, 4, 16);
  const pose = mixPose(POSES.stand_idle, { ...POSES.stand_idle, armF: [112, -4], handF: "open", headTilt: -10, headDY: -4 }, up);
  return (
    <Frame>
      <Camera cx={lerp(1560, 1580, t)} cy={lerp(480, 460, t)} zoom={lerp(1.7, 1.8, t)}>
        <Room sky="dawn" frame={frame} clockH={5} clockM={30} />
        <TheoPuppet x={1460} y={800} pose={pose} expr="smile" frame={frame} lookX={10} lookY={-10} />
        <MorningLight id="pc" frame={frame} dust={false} />
      </Camera>
      <Vignette id="pcv" strength={0.3} />
    </Frame>
  );
};
export const ShrugEnergy: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  const sh = seg(frame, 8, 18) * (1 - seg(frame, 34, 44));
  const pose = mixPose(POSES.stand_idle, { lean: 0, headTilt: 8, armF: [22, 78], armB: [-18, -70], handF: "open" }, sh);
  return (
    <Frame>
      <Camera cx={lerp(1080, 1100, t)} cy={500} zoom={lerp(1.7, 1.8, t)}>
        <Room sky="morning" frame={frame} clockH={7} clockM={5} />
        <TheoPuppet x={STAND_X} y={780} pose={pose} expr="neutral" frame={frame} lookX={4} lookY={-6} />
        <EnergyBar x={STAND_X + 10} y={300} level={0.5 + 0.42 * Math.sin(frame * 0.13 - 0.6)} />
        <MorningLight id="se" frame={frame} />
      </Camera>
      <Vignette id="sev" strength={0.3} />
    </Frame>
  );
};
export const StepsTheo: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  const raise = seg(frame, 6, 18);
  const nod = Math.max(0, Math.sin((frame - 20) * 0.45)) * (frame > 20 && frame < 48 ? 6 : 0);
  const pose = mixPose(POSES.stand_idle, { ...POSES.stand_idle, armF: [108, -6], handF: "open", headTilt: nod }, raise);
  return (
    <Frame>
      <Camera cx={lerp(1020, 1040, t)} cy={lerp(500, 490, t)} zoom={lerp(1.55, 1.62, t)}>
        <Room sky="morning" frame={frame} clockH={7} clockM={0} />
        <StepBoard x={560} y={250} fill={[0, 0, 0, 0]} />
        <TheoPuppet x={1400} y={800} flip pose={pose} expr="smile" frame={frame} lookX={-8} lookY={-2} />
        <MorningLight id="st" frame={frame} dust={false} />
      </Camera>
      <Vignette id="stv" strength={0.3} />
    </Frame>
  );
};

// v2.2: Theo looks up at the 66-day poster and counts (hand bounces, numbers pop: 64, 65, 66).
export const TheoCount: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  const tap = Math.max(0, Math.sin(frame * 0.42));
  const pose: TheoPose = { ...POSES.stand_idle, armF: [92 + tap * 6, -40 - tap * 8], handF: "open", headTilt: -8 + Math.sin(frame * 0.21) * 3, headDY: -3 };
  const k = Math.min(2, Math.floor(frame / Math.max(1, duration / 3.2)));
  return (
    <Frame>
      <Camera cx={lerp(1010, 1025, t)} cy={lerp(420, 414, t)} zoom={lerp(1.45, 1.5, t)}>
        <Room sky="afternoon" frame={frame} clockH={4} clockM={0} />
        <g><rect x={570} y={110} width={700} height={480} fill={C.wall} /><Poster66 x={600} y={140} n={66} /></g>
        <TheoPuppet x={1420} y={820} flip pose={pose} expr="focused" frame={frame} lookX={-8} lookY={-10} />
        {[0, 1, 2].map((i) => i <= k && (
          <g key={i} opacity={i === k ? 1 : 0} transform={`translate(1290 300) scale(${i === k ? 1.2 : 1})`}>
            <circle r={34} fill="#FFFFFF" stroke={INK} strokeWidth={4} />
            <text y={12} textAnchor="middle" fontFamily={HV} fontWeight={800} fontSize={32} fill={i === 2 ? "#B8860B" : INK}>{64 + i}</text>
          </g>
        ))}
        <MorningLight id="tcn" frame={frame} dust={false} />
      </Camera>
      <Vignette id="tcnv" strength={0.3} />
    </Frame>
  );
};

// ------------------------------------------------------------------ v2.3: medium shots replacing hand-only inserts (Theo's face + torso + arm)
const CLOCK_BTN: [number, number] = [742, 622];   // top button of the nightstand clock (Nightstand is translated +28)
const SITB = { x: 560, y: 712 };                   // sitting on the bed edge next to the nightstand
const sitPoseReaching = (reach: number, frame: number, press: number): TheoPose => {
  const S: [number, number] = [SITB.x + 22, SITB.y - 172 + Math.sin(frame * 0.12) * 3.2 * 0.4];
  const rest: [number, number] = [26, 46];
  const ik = armIK(0, S, [CLOCK_BTN[0] - 4, CLOCK_BTN[1] - 16 + press * 6], false);
  return { lean: 6 + 6 * reach, legF: [84, -86], legB: [80, -82], armF: [lerp(rest[0], ik[0], reach), lerp(rest[1], ik[1], reach)], armB: [14, 52], handF: reach > 0.8 ? "open" : "fist", armStretch: 1 };
};
// Snooze: groggy on the bed edge, slaps the snooze bar, starts to flop back.
export const SnoozeSit: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  const reach = seg(frame, 2, 13) * (1 - seg(frame, 22, 32));
  const press = seg(frame, 12, 15) * (1 - seg(frame, 19, 24));
  const pressed = frame >= 14;
  return (
    <Frame>
      <Camera cx={lerp(640, 650, t)} cy={lerp(560, 556, t)} zoom={lerp(1.9, 2.0, t)}>
        <Room sky="dawn" frame={frame} clockH={5} clockM={30} />
        <TheoPuppet x={SITB.x} y={SITB.y} pose={sitPoseReaching(reach, frame, press)} expr="exhausted" frame={frame} lookX={10} lookY={4} eyesClosed={frame < 6} />
        <Nightstand frame={frame} ring={!pressed} off={pressed} />
        <LightPool id="ss" x={640} y={560} r={700} dark="#1A1630" darkness={0.5} glow="#FFE3A8" glowStrength={0.14} glowR={300} />
      </Camera>
      <Vignette id="ssv" strength={0.45} />
    </Frame>
  );
};
// End: wide awake on the bed edge, presses OFF with a smile.
export const AlarmOffSit: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  const reach = seg(frame, 6, 18) * (1 - seg(frame, 34, 46));
  const press = seg(frame, 17, 20) * (1 - seg(frame, 26, 30));
  const off = frame >= 19;
  return (
    <Frame>
      <Camera cx={lerp(630, 650, t)} cy={lerp(560, 552, t)} zoom={lerp(1.8, 1.9, t)}>
        <Room sky="morning" frame={frame} clockH={5} clockM={30} />
        <TheoPuppet x={SITB.x} y={SITB.y} pose={sitPoseReaching(reach, frame, press)} expr={off ? "grin" : "smile"} frame={frame} lookX={10} lookY={off ? 0 : 4} />
        <Nightstand frame={frame} ring={!off} off={off} />
        <MorningLight id="aos" frame={frame} />
      </Camera>
      <Vignette id="aosv" strength={0.3} />
    </Frame>
  );
};

// Fridge (medium): Theo at the open fridge, eyes on the salad, then guiltily grabs the chips.
export const FridgeMed: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  const grab = seg(frame, duration * 0.5, duration * 0.8);
  const S: [number, number] = [760 + 22, 840 - 172];
  const chips: [number, number] = [lerp(1010, 905, grab), lerp(600, 640, grab)];
  const ik = armIK(0, S, [chips[0] - 10, chips[1] + 6], false);
  const reach = seg(frame, duration * 0.3, duration * 0.5);
  const pose: TheoPose = { lean: 4, armF: [lerp(10, ik[0], reach), lerp(10, ik[1], reach)], armB: [-6, 8], legF: [6, -4], legB: [-6, -2], handF: "fist" };
  return (
    <Frame bg="#DCE6D2">
      <Camera cx={lerp(880, 890, t)} cy={lerp(560, 552, t)} zoom={lerp(1.7, 1.78, t)}>
        <rect x={-200} y={-300} width={2400} height={1400} fill="#DCE6D2" />
        <rect x={-200} y={860} width={2400} height={500} fill="#B9A88A" />
        <line x1={-200} y1={860} x2={2200} y2={860} stroke={INK} strokeWidth={SW} />
        {/* fridge body + open door */}
        <rect x={900} y={260} width={340} height={600} rx={20} fill="#F4F2EC" stroke={INK} strokeWidth={SW} />
        <rect x={920} y={280} width={300} height={560} rx={12} fill="#EAF6FF" stroke={INK} strokeWidth={4} />
        <rect x={920} y={280} width={300} height={560} rx={12} fill="#FFFBE0" opacity={0.4} />
        {[440, 600].map((y) => <rect key={y} x={924} y={y} width={292} height={10} fill="#C9D6E0" stroke={INK} strokeWidth={3} />)}
        <path d="M1240,270 L1360,300 L1360,830 L1240,850 Z" fill="#F4F2EC" stroke={INK} strokeWidth={SW} />
        {/* salad on the middle shelf (front), chips on the right */}
        <path d="M960,600 C960,556 1110,556 1110,600 Z" fill="#7DB86A" stroke={INK} strokeWidth={4} />
        {[985, 1020, 1060, 1090].map((x, i) => <circle key={x} cx={x} cy={568 + (i % 2) * 6} r={14} fill={i % 2 ? "#9CCB6A" : "#5FA04A"} stroke={INK} strokeWidth={3} />)}
        <g transform={`translate(${chips[0]} ${chips[1]}) rotate(${-8 + grab * 14})`}>
          <path d="M-26,-44 L26,-44 L30,36 L-30,36 Z" fill="#E8B23A" stroke={INK} strokeWidth={4} />
          <circle cx={0} cy={-2} r={13} fill="#E0604A" stroke={INK} strokeWidth={3} />
        </g>
        <TheoPuppet x={760} y={840} pose={pose} expr={grab > 0.3 ? "guilty" : "neutral"} frame={frame} lookX={grab > 0.3 ? -4 : 10} lookY={grab > 0.3 ? 2 : 8} />
        <rect x={-200} y={-300} width={2400} height={1400} fill="#FFFBE0" opacity={0.08} />
      </Camera>
      <Vignette id="fmv" strength={0.35} />
    </Frame>
  );
};

// Desk medium shots (seated Theo, same layout as LATER. S40a)
const DESK_SIT = { x: 880, y: 705 };
const deskShoulder = (frame: number): [number, number] => [DESK_SIT.x + 22, DESK_SIT.y - 172 + Math.sin(frame * 0.12) * 1.3];
export const MugDesk: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  const lift = seg(frame, 6, 22) * (1 - seg(frame, duration - 14, duration - 2));
  const mug: [number, number] = [lerp(1080, 985, lift), lerp(572, 548, lift)];   // rim stays below the chin
  const ik = armIK(4, deskShoulder(frame), [mug[0] - 26, mug[1] + 10], false);
  const pose: TheoPose = { lean: 4, legF: [84, -86], legB: [80, -82], armF: ik, armB: [14, 50], handF: "fist", headTilt: 4 * lift };
  return (
    <Frame>
      <Camera cx={lerp(940, 960, t)} cy={lerp(520, 512, t)} zoom={lerp(1.75, 1.85, t)}>
        <Room sky="dawn" frame={frame} clockH={5} clockM={36} />
        <ChairBack /><Desk />
        <TheoPuppet x={DESK_SIT.x} y={DESK_SIT.y} pose={pose} expr="smile" frame={frame} lookX={8} lookY={8} />
        <g transform={`translate(${mug[0]} ${mug[1]})`}>
          <rect x={-26} y={-34} width={52} height={50} rx={8} fill="#5E7FB8" stroke={INK} strokeWidth={4} />
          <path d="M26,-22 q22,4 0,24" fill="none" stroke={INK} strokeWidth={5} />
          {[0, 1].map((i) => <path key={i} d={`M${-8 + i * 14},-44 q-8,-16 0,-30`} fill="none" stroke="#FFFFFF" strokeWidth={4} opacity={0.55 + 0.3 * Math.sin(frame * 0.2 + i)} />)}
        </g>
        <MorningLight id="md" frame={frame} />
      </Camera>
      <Vignette id="mdv2" strength={0.3} />
    </Frame>
  );
};
export const PensDesk: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  const k = Math.min(5, frame / Math.max(1, duration / 6));
  const cols = ["#D94B4B", "#E8913A", "#E8B23A", "#7DB86A", "#5E7FB8"];
  const handX = 1030 + Math.min(4, Math.floor(k)) * 24;
  const ik = armIK(4, deskShoulder(frame), [handX - 18, 566 + Math.sin(frame * 0.6) * 3], false);
  const pose: TheoPose = { lean: 6, legF: [84, -86], legB: [80, -82], armF: ik, armB: [14, 50], handF: "fist", headTilt: 6 };
  return (
    <Frame>
      <Camera cx={lerp(960, 975, t)} cy={lerp(540, 532, t)} zoom={lerp(1.85, 1.95, t)}>
        <Room sky="afternoon" frame={frame} clockH={3} clockM={10} />
        <ChairBack /><Desk />
        {cols.map((c, i) => {
          const aligned = Math.min(1, Math.max(0, k - i));
          return <rect key={c} x={1030 + i * 24} y={lerp(560 + (i % 2) * 8, 548, aligned)} width={14} height={40} rx={4} fill={c} stroke={INK} strokeWidth={3}
            transform={`rotate(${lerp((i % 2 ? 18 : -14), 0, aligned)} ${1037 + i * 24} ${568})`} />;
        })}
        <TheoPuppet x={DESK_SIT.x} y={DESK_SIT.y} pose={pose} expr="focused" frame={frame} lookX={10} lookY={10} />
        <MorningLight id="pd" frame={frame} />
      </Camera>
      <Vignette id="pdv" strength={0.3} />
    </Frame>
  );
};
// Wall checklist (medium): Theo ticks the next box with a marker (reach_board pose, same layout as TickCalendar).
export const ListTick: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  const scrub = Math.sin(frame * 0.9) * 5 * (frame > 8 && frame < 26 ? 1 : 0);
  const pose: TheoPose = { ...POSES.reach_board, armF: [98 + scrub * 0.6, 34 - scrub] };
  const draw = seg(frame, 8, 26);
  return (
    <Frame>
      <Camera cx={lerp(870, 885, t)} cy={lerp(500, 492, t)} zoom={lerp(1.7, 1.8, t)}>
        <Room sky="morning" frame={frame} clockH={6} clockM={5} />
        <g transform="translate(842 322) scale(0.62)">
          <rect x={0} y={0} width={520} height={400} fill="#FFFFFF" stroke={INK} strokeWidth={SW} />
          {["Wake 5:30", "1 push-up", "Walk"].map((txt, i) => {
            const ty = 70 + i * 110; const p = i < 2 ? 1 : draw;
            return (<g key={txt}>
              <rect x={40} y={ty} width={64} height={64} rx={6} fill="none" stroke={INK} strokeWidth={5} />
              <text x={130} y={ty + 46} fontFamily={HV} fontWeight={700} fontSize={46} fill="#3A2E2A">{txt}</text>
              {p > 0 && <path d="M50,32 L68,52 L100,10" transform={`translate(0 ${ty})`} fill="none" stroke="#2E8B57" strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={90} strokeDashoffset={90 * (1 - p)} />}
            </g>);
          })}
        </g>
        <TheoPuppet x={712} y={745} pose={pose} expr="smile" frame={frame} lookX={10} lookY={-4} />
        <MorningLight id="lt" frame={frame} />
      </Camera>
      <Vignette id="ltv" strength={0.3} />
    </Frame>
  );
};
// Door (medium): Theo holds his sneakers by the closed door (before he jogs out).
export const ShoesHold: React.FC<ShotProps> = ({ frame, duration }) => {
  const t = ease(frame / duration);
  const up = seg(frame, 4, 16);
  return (
    <Frame>
      <Camera cx={lerp(1760, 1780, t)} cy={600} zoom={lerp(1.8, 1.9, t)}>
        <Room sky="dawn" frame={frame} clockH={5} clockM={46} />
        <Door shoes={false} open={0} />
        <TheoPuppet x={1640} y={820} pose={mixPose({ ...POSES.stand_idle, propF: "sneakers", armF: [20, 20] }, { ...POSES.stand_idle, propF: "sneakers", armF: [40, 50] }, up)} expr="determined" frame={frame} lookX={10} lookY={2} />
        <MorningLight id="sh" frame={frame} dust={false} />
      </Camera>
      <Vignette id="shv" strength={0.3} />
    </Frame>
  );
};
