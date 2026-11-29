import React from "react";

// SCREEN SHARE. — the shared screen: an ORIGINAL fictional arcade driving game ("NITRO BLVD") in a desktop window.
// Pure SVG in a 1600x900 box (VideoCallScreen `share.content`). Not modelled on any real game's look, logo or HUD.
// t: game clock (s). frozenAt: the game picture holds at this time and the window shows "(Not Responding)".
const INK = "#141018";
const FONT = "'Helvetica Neue', Arial, sans-serif";
const TOP = 44;                 // window title bar
const HZ = 470;                 // horizon y

const Cursor: React.FC<{ x: number; y: number; wait?: boolean; t: number }> = ({ x, y, wait, t }) => (
  <g transform={`translate(${x} ${y})`}>
    {wait ? (
      <g transform={`rotate(${(t * 540) % 360})`}>
        <circle r={20} fill="none" stroke="#FFFFFF" strokeWidth={8} />
        <path d="M0,-20 A20,20 0 0 1 20,0" fill="none" stroke="#2F8CFF" strokeWidth={8} />
      </g>
    ) : (
      <path d="M0,0 L0,40 L10,30 L18,48 L25,45 L17,27 L31,27 Z" fill="#FFFFFF" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
    )}
  </g>
);

// GW = content width (1600 for 16:9, 1200 for 4:3); everything lays out from it. Cursor coords are in this box.
// drive 0..1: the car speeds off toward the horizon (end gag).
export const GameScreen: React.FC<{ t: number; frozenAt?: number; cursor?: [number, number]; click?: number; xHover?: boolean; drop?: number; GW?: number; drive?: number }> =
  ({ t: tIn, frozenAt, cursor, click = 0, xHover = false, drop = 0, GW = 1600, drive = 0 }) => {
    const VX = GW / 2;
    const frozen = frozenAt !== undefined && tIn >= frozenAt;
    const t = frozen ? frozenAt! : tIn;
    const spd = 2.4;            // world units per second
    const sway = Math.sin(t * 1.3) * 60 + Math.sin(t * 0.47) * 40;
    const kmh = Math.round(176 + Math.sin(t * 0.9) * 14 + Math.sin(t * 2.3) * 4);
    // depth objects: z in (0.15 .. 1], screen y = HZ + 330 * (0.15 / z) ... nearer = lower and bigger
    const zs = (n: number, off: number) => Array.from({ length: n }).map((_, i) => { const z = 1 - (((i / n) + t * spd * 0.12 + off) % 1); return Math.max(0.03, z); });
    const yOf = (z: number) => HZ + (900 - HZ) * (1 - z) ** 2.2;
    return (
      <g>
        <defs>
          <linearGradient id="gsky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2A1856" /><stop offset="0.6" stopColor="#B4407A" /><stop offset="1" stopColor="#FF9A4D" />
          </linearGradient>
          <linearGradient id="groad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3B3550" /><stop offset="1" stopColor="#24202F" />
          </linearGradient>
        </defs>
        {/* sky, sun, far skyline */}
        <rect y={TOP} width={GW} height={HZ - TOP} fill="url(#gsky)" />
        <circle cx={VX} cy={HZ - 40} r={120} fill="#FFD27A" opacity={0.9} />
        {[0, 1, 2, 3, 4].map((k) => <rect key={k} x={VX - 130} y={HZ - 70 + k * 16} width={260} height={6} fill="#B4407A" />)}
        {Array.from({ length: 26 }).map((_, i) => {
          const w = 50 + ((i * 37) % 60), h = 60 + ((i * 53) % 150), x = ((i * 73 - t * 6) % (GW + 100) + GW + 100) % (GW + 100) - 80;
          return <rect key={i} x={x} y={HZ - h} width={w} height={h} fill="#3A2468" opacity={0.85} />;
        })}
        {/* ground + road */}
        <rect y={HZ} width={GW} height={900 - HZ} fill="#1A1626" />
        <path d={`M${VX - 14},${HZ} L${VX + 14},${HZ} L${GW + 300},900 L${-300},900 Z`} fill="url(#groad)" />
        <path d={`M${VX - 14},${HZ} L${-300},900 M${VX + 14},${HZ} L${GW + 300},900`} stroke="#FF4FD8" strokeWidth={6} opacity={0.9} />
        {/* centre dashes */}
        {zs(10, 0).map((z, i) => {
          const y0 = yOf(z), y1 = yOf(Math.max(0.02, z - 0.04));
          const w0 = 2 + 20 * (1 - z) ** 2, w1 = 2 + 20 * (1 - Math.max(0.02, z - 0.04)) ** 2;
          return <path key={i} d={`M${VX - w0},${y0} L${VX + w0},${y0} L${VX + w1},${y1} L${VX - w1},${y1} Z`} fill="#FFE27A" />;
        })}
        {/* buildings + street lights both sides, sliding outward */}
        {zs(7, 0.05).flatMap((z, i) => {
          const y = yOf(z), sc = (1 - z) ** 2.2, off = 40 + 1300 * sc, bh = 40 + 900 * sc, bw = 30 + 520 * sc;
          const col = ["#5B3A8C", "#3E5A9C", "#7A3A78"][i % 3];
          return [-1, 1].map((side) => {
            const x = side < 0 ? VX - off - bw : VX + off;
            return (
              <g key={`${i}${side}`}>
                <rect x={x} y={y - bh} width={bw} height={bh} fill={col} stroke={INK} strokeWidth={2 + 3 * sc} />
                {Array.from({ length: 6 }).map((_, k) => <rect key={k} x={x + bw * (0.1 + (k % 3) * 0.3)} y={y - bh * (0.85 - Math.floor(k / 3) * 0.3)} width={bw * 0.18} height={bh * 0.12} fill={(i + k) % 3 ? "#FFE9A6" : "#6FE3FF"} opacity={0.9} />)}
              </g>
            );
          });
        })}
        {/* the car (rear view), sways across the lane */}
        <g transform={`translate(${VX + sway * (1 - drive)} ${760 - 300 * drive}) scale(${1 - 0.8 * drive})`}>
          <ellipse cx={0} cy={92} rx={230} ry={22} fill="#000" opacity={0.45} />
          <rect x={-215} y={40} width={70} height={56} rx={14} fill="#15121C" />
          <rect x={145} y={40} width={70} height={56} rx={14} fill="#15121C" />
          <path d="M-210,60 L-200,-6 Q-190,-30 -150,-36 L150,-36 Q190,-30 200,-6 L210,60 Q210,78 190,80 L-190,80 Q-210,78 -210,60 Z" fill="#E8344E" stroke={INK} strokeWidth={6} />
          <path d="M-130,-36 L-100,-104 Q-90,-116 -70,-116 L70,-116 Q90,-116 100,-104 L130,-36 Z" fill="#C42740" stroke={INK} strokeWidth={6} />
          <path d="M-104,-44 L-82,-98 L82,-98 L104,-44 Z" fill="#2B2E4A" />
          <path d="M-60,-90 L-30,-56" stroke="#6E7BB8" strokeWidth={8} opacity={0.6} />
          <rect x={-190} y={0} width={110} height={26} rx={8} fill="#FF3B3B" stroke={INK} strokeWidth={4} />
          <rect x={80} y={0} width={110} height={26} rx={8} fill="#FF3B3B" stroke={INK} strokeWidth={4} />
          <rect x={-190} y={0} width={110} height={26} rx={8} fill="#FF8080" opacity={0.35 + 0.25 * Math.sin(t * 9)} />
          <rect x={80} y={0} width={110} height={26} rx={8} fill="#FF8080" opacity={0.35 + 0.25 * Math.sin(t * 9)} />
          <rect x={-60} y={34} width={120} height={30} rx={4} fill="#F4F4F4" stroke={INK} strokeWidth={3} />
          <text x={0} y={57} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={20} fill={INK}>N1TRO</text>
          <ellipse cx={-120} cy={74} rx={16} ry={9} fill="#3A3A44" stroke={INK} strokeWidth={3} />
          <ellipse cx={120} cy={74} rx={16} ry={9} fill="#3A3A44" stroke={INK} strokeWidth={3} />
        </g>
        {/* speed streaks */}
        {Array.from({ length: 10 }).map((_, i) => {
          const a = (i / 10) * Math.PI * 2 + 0.3, r0 = 300 + ((t * 900 + i * 97) % 500);
          return <line key={i} x1={VX + Math.cos(a) * r0} y1={HZ + Math.sin(a) * r0 * 0.6} x2={VX + Math.cos(a) * (r0 + 90)} y2={HZ + Math.sin(a) * (r0 + 90) * 0.6} stroke="#FFFFFF" strokeWidth={3} opacity={0.35} />;
        })}
        {/* HUD: score + combo (top left), speedometer (bottom right), minimap (bottom left) */}
        <g fontFamily={FONT} fontWeight={900}>
          <text x={40} y={TOP + 64} fontSize={40} fill="#FFFFFF" stroke={INK} strokeWidth={6} paintOrder="stroke">SCORE {(128450 + Math.floor(t * 731)).toLocaleString("en-US")}</text>
          <text x={40} y={TOP + 112} fontSize={34} fill="#6FE3FF" stroke={INK} strokeWidth={6} paintOrder="stroke">DRIFT x{3 + Math.floor(t / 3) % 4}</text>
          <g transform={`translate(${GW - 160} 760)`}>
            <circle r={110} fill="#000" opacity={0.55} stroke="#FFFFFF" strokeWidth={4} />
            <path d="M-78,60 A100,100 0 1 1 78,60" fill="none" stroke="#FF4FD8" strokeWidth={10} />
            <line x1={0} y1={0} x2={Math.cos(Math.PI * (0.8 + kmh / 260 * 1.4)) * 80} y2={Math.sin(Math.PI * (0.8 + kmh / 260 * 1.4)) * 80} stroke="#FFE27A" strokeWidth={7} strokeLinecap="round" />
            <text x={0} y={70} textAnchor="middle" fontSize={40} fill="#FFFFFF">{kmh}</text>
            <text x={0} y={98} textAnchor="middle" fontSize={18} fill="#BFC6D6">KM/H</text>
          </g>
          <g transform="translate(150 760)">
            <circle r={105} fill="#1F2A3A" opacity={0.85} stroke="#FFFFFF" strokeWidth={4} />
            <path d={`M-90,${-20 + (t * 30) % 60} L90,${-60 + (t * 30) % 60} M-30,-100 L10,100 M40,-100 L60,100`} stroke="#7F8AA6" strokeWidth={10} />
            <path d="M0,-16 L12,14 L0,6 L-12,14 Z" fill="#FFE27A" stroke={INK} strokeWidth={3} />
          </g>
        </g>
        {frozen && <rect y={TOP} width={GW} height={900 - TOP} fill="#FFFFFF" opacity={0.28} />}
        {/* window chrome */}
        <rect width={GW} height={TOP} fill={frozen ? "#E6E6EA" : "#F2F2F5"} />
        <text x={20} y={30} fontFamily={FONT} fontSize={22} fontWeight={600} fill="#222">{frozen ? "NITRO BLVD (Not Responding)" : "NITRO BLVD"}</text>
        <text x={GW - 160} y={31} fontFamily={FONT} fontSize={24} fill="#333">—</text>
        <rect x={GW - 112} y={12} width={18} height={18} fill="none" stroke="#333" strokeWidth={2.5} />
        <rect x={GW - 60} y={0} width={60} height={TOP} fill={xHover ? "#E5484D" : "transparent"} />
        <path d={`M${GW - 39},13 L${GW - 21},31 M${GW - 21},13 L${GW - 39},31`} stroke={xHover ? "#FFFFFF" : "#333"} strokeWidth={3} strokeLinecap="round" />
        {click > 0 && cursor && <circle cx={cursor[0]} cy={cursor[1]} r={10 + 30 * click} fill="none" stroke="#FFE27A" strokeWidth={5} opacity={1 - click} />}
        {cursor && <Cursor x={cursor[0]} y={cursor[1]} wait={frozen} t={tIn} />}
        {drop > 0 && <rect width={GW} height={900} fill="#000" opacity={drop} />}
      </g>
    );
  };
