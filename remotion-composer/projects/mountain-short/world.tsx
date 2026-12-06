import React from "react";

// THE MOUNTAIN THAT DIDN'T MOVE — painterly 2D world (pure SVG). Vertical frame 1080x1920.
// Layers (back -> front): sky gradient + sun glow, far ranges, mist, THE MOUNTAIN (+ trail), mid ridges, foreground rocks/grass, weather.
export const W = 1080, H = 1920;
export const INK = "#151821";
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
export const seg = (f: number, a: number, b: number) => ease((f - a) / (b - a));
const mixHex = (a: string, b: string, t: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return "#" + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, "0")).join("");
};

// ------------------------------------------------------------------ moods (palettes)
export type Mood = "dawn" | "dusk" | "fog" | "rain" | "wind" | "heat" | "doubt" | "warming" | "warm" | "gold";
type Pal = { sky: [string, string, string]; sun: string; sunA: number; far: [string, string]; mist: string; mistA: number; mtn: [string, string]; snow: string; ridge: string; fg: string; grass: string; rim: string };
export const PAL: Record<Mood, Pal> = {
  dawn:    { sky: ["#2C3550", "#7C7F9E", "#E6B9A0"], sun: "#FFD9A8", sunA: 0.35, far: ["#5D6684", "#4A5270"], mist: "#C9C6D4", mistA: 0.45, mtn: ["#6E7488", "#3F4559"], snow: "#E4E6EE", ridge: "#323849", fg: "#1E222E", grass: "#3A4234", rim: "#F2C9A6" },
  dusk:    { sky: ["#1E1C36", "#5A4870", "#C48A86"], sun: "#E8A08A", sunA: 0.22, far: ["#4A4466", "#3A3658"], mist: "#8C84A6", mistA: 0.35, mtn: ["#504C68", "#2E2C44"], snow: "#B9B6CC", ridge: "#26243A", fg: "#16152A", grass: "#2A2A38", rim: "#D9A0A0" },
  fog:     { sky: ["#8E959E", "#B4B8BD", "#CDD0D2"], sun: "#E6E8EA", sunA: 0.2, far: ["#A5ABB2", "#9AA0A8"], mist: "#E2E4E6", mistA: 0.75, mtn: ["#7F8690", "#5D636D"], snow: "#D8DBDF", ridge: "#4F555E", fg: "#2F343B", grass: "#4B5248", rim: "#E6E8EA" },
  rain:    { sky: ["#2E3742", "#4E5864", "#6E7682"], sun: "#AEB6BE", sunA: 0.08, far: ["#55606C", "#4A5460"], mist: "#8A939C", mistA: 0.5, mtn: ["#4E5662", "#30363F"], snow: "#A6ADB5", ridge: "#262B33", fg: "#171B21", grass: "#2E3530", rim: "#B7C2CC" },
  wind:    { sky: ["#3E4656", "#6E7686", "#A8AAB2"], sun: "#D8D6D0", sunA: 0.12, far: ["#636B7A", "#555D6C"], mist: "#B8B6B4", mistA: 0.35, mtn: ["#5E6472", "#3A3F4B"], snow: "#C9CBD1", ridge: "#2C303A", fg: "#1B1E25", grass: "#4A4A3A", rim: "#D6D2C8" },
  heat:    { sky: ["#B8A990", "#D6C6A6", "#EADDC0"], sun: "#FFF1CC", sunA: 0.5, far: ["#BFAE92", "#B09F84"], mist: "#F0E4CC", mistA: 0.4, mtn: ["#9C8E7A", "#74685A"], snow: "#E6DCC8", ridge: "#5C5246", fg: "#3A332A", grass: "#7A6E4E", rim: "#FFF1CC" },
  doubt:   { sky: ["#2A3040", "#59617A", "#8E8FA2"], sun: "#C9C3CC", sunA: 0.1, far: ["#535A70", "#454B60"], mist: "#9C9EB0", mistA: 0.4, mtn: ["#565C70", "#343849"], snow: "#B7BAC6", ridge: "#272B38", fg: "#191C25", grass: "#33382F", rim: "#C8C6D6" },
  warming: { sky: ["#3A3A58", "#8E7C8E", "#E8B48E"], sun: "#FFD0A0", sunA: 0.4, far: ["#6A6680", "#5A566E"], mist: "#D8C2B8", mistA: 0.4, mtn: ["#7A7488", "#484458"], snow: "#EADCD6", ridge: "#363246", fg: "#211E2C", grass: "#4A4632", rim: "#FFD3A6" },
  warm:    { sky: ["#4A3E5A", "#C08A7C", "#F6C890"], sun: "#FFE0A8", sunA: 0.55, far: ["#8A7884", "#7A6A76"], mist: "#F2D2B8", mistA: 0.35, mtn: ["#8E7E86", "#584A56"], snow: "#F6E6D8", ridge: "#3E3442", fg: "#261F2A", grass: "#5E5634", rim: "#FFD9A6" },
  gold:    { sky: ["#5A4060", "#E0906A", "#FFD68A"], sun: "#FFF1C2", sunA: 0.8, far: ["#B07E78", "#9A6E6E"], mist: "#FFE0B8", mistA: 0.4, mtn: ["#A07E78", "#6A4E54"], snow: "#FFF0DC", ridge: "#4A3440", fg: "#2A1E26", grass: "#7A6A36", rim: "#FFE4A8" },
};
export const blendPal = (a: Mood, b: Mood, t: number): Pal => {
  const A = PAL[a], B = PAL[b];
  const m = (x: string, y: string) => mixHex(x, y, t);
  return { sky: [m(A.sky[0], B.sky[0]), m(A.sky[1], B.sky[1]), m(A.sky[2], B.sky[2])], sun: m(A.sun, B.sun), sunA: lerp(A.sunA, B.sunA, t),
    far: [m(A.far[0], B.far[0]), m(A.far[1], B.far[1])], mist: m(A.mist, B.mist), mistA: lerp(A.mistA, B.mistA, t), mtn: [m(A.mtn[0], B.mtn[0]), m(A.mtn[1], B.mtn[1])],
    snow: m(A.snow, B.snow), ridge: m(A.ridge, B.ridge), fg: m(A.fg, B.fg), grass: m(A.grass, B.grass), rim: m(A.rim, B.rim) };
};

// deterministic ridge line
const noise = (x: number, seed: number) => Math.sin(x * 0.011 + seed) * 0.5 + Math.sin(x * 0.027 + seed * 2.1) * 0.3 + Math.sin(x * 0.061 + seed * 3.7) * 0.2;
const ridge = (y0: number, amp: number, seed: number, x0 = -600, x1 = 1700, step = 20) => {
  let d = `M${x0},2600 L${x0},${y0 + noise(x0, seed) * amp}`;
  for (let x = x0; x <= x1; x += step) d += ` L${x},${(y0 + noise(x, seed) * amp).toFixed(1)}`;
  return d + ` L${x1},2600 Z`;
};

// ------------------------------------------------------------------ the mountain (huge, layered rock faces, snow cap, a winding trail)
export const MOUNTAIN_PEAK = { x: 560, y: 260 };
const MTN_PATH = "M-420,1900 C-200,1500 0,1200 180,920 C280,760 360,560 470,380 C510,320 540,280 560,260 C590,290 620,330 660,400 C760,560 880,760 1000,960 C1140,1180 1300,1480 1520,1900 Z";
export const TRAIL = "M520,1880 C640,1780 760,1700 700,1600 C640,1500 470,1470 520,1360 C570,1250 760,1230 700,1120 C640,1010 520,990 570,880 C610,790 700,760 660,680 C630,620 590,600 610,540";
export const Mountain: React.FC<{ pal: Pal; trail?: number; markers?: number[] }> = ({ pal, trail = 0, markers = [] }) => (
  <g>
    <defs>
      <linearGradient id="mtnG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={pal.mtn[0]} /><stop offset="1" stopColor={pal.mtn[1]} /></linearGradient>
      <linearGradient id="mtnShade" x1="0" y1="0" x2="1" y2="0"><stop offset="0.45" stopColor="#000" stopOpacity={0} /><stop offset="1" stopColor="#000" stopOpacity={0.28} /></linearGradient>
    </defs>
    <path d={MTN_PATH} fill="url(#mtnG)" />
    {/* shaded right face */}
    <path d="M560,260 C590,290 620,330 660,400 C760,560 880,760 1000,960 C1140,1180 1300,1480 1520,1900 L640,1900 C620,1500 600,1100 590,760 C580,560 570,380 560,260 Z" fill="url(#mtnShade)" />
    {/* rock strata strokes */}
    {[[300, 820, 520, 760], [220, 1060, 470, 1000], [640, 900, 900, 980], [150, 1300, 420, 1240], [720, 1240, 1040, 1320], [380, 600, 520, 560], [620, 620, 780, 700]].map(([x1, y1, x2, y2], i) => (
      <path key={i} d={`M${x1},${y1} Q${(x1 + x2) / 2},${(y1 + y2) / 2 - 30} ${x2},${y2}`} fill="none" stroke={pal.ridge} strokeOpacity={0.35} strokeWidth={6} strokeLinecap="round" />
    ))}
    {/* painterly rock faces: lit (sun side) and shadow planes, gullies with snow streaks */}
    {[["M560,260 L470,380 L400,520 L330,700 L250,900 L470,860 L520,640 Z", 0.16], ["M250,900 L170,1060 L80,1260 L380,1210 L470,860 Z", 0.1], ["M80,1260 L-40,1480 L320,1430 L380,1210 Z", 0.08]].map(([d, o], i) => (
      <path key={`lit${i}`} d={d as string} fill={pal.rim} opacity={o as number} />
    ))}
    {[["M560,260 L660,400 L760,560 L700,820 L590,760 Z", 0.18], ["M760,560 L880,760 L1000,960 L860,1120 L700,820 Z", 0.22], ["M1000,960 L1140,1180 L1300,1480 L1000,1450 L860,1120 Z", 0.25]].map(([d, o], i) => (
      <path key={`sh${i}`} d={d as string} fill="#000" opacity={o as number} />
    ))}
    {[[520, 420, 470, 620], [600, 430, 640, 640], [450, 700, 380, 900], [680, 700, 760, 900]].map(([x1, y1, x2, y2], i) => (
      <path key={`gl${i}`} d={`M${x1},${y1} Q${(x1 + x2) / 2 + (i % 2 ? 20 : -20)},${(y1 + y2) / 2} ${x2},${y2}`} fill="none" stroke={pal.snow} strokeOpacity={0.55} strokeWidth={10 - i} strokeLinecap="round" />
    ))}
    {/* snow cap */}
    <path d="M560,260 C520,300 490,350 450,420 C480,410 500,440 520,420 C540,450 560,410 580,440 C600,410 630,440 660,410 C630,350 600,300 560,260 Z" fill={pal.snow} />
    <rect x={-500} y={1250} width={2100} height={700} fill={pal.mist} opacity={0.18} />
    {trail > 0 && <path d={TRAIL} fill="none" stroke={pal.mist} strokeOpacity={0.55 * trail} strokeWidth={10} strokeLinecap="round" strokeDasharray="22 18" />}
    {markers.map((y, i) => (
      <g key={i} transform={`translate(${y < 1100 ? 640 : 690} ${y})`}>
        <line x1={0} y1={0} x2={0} y2={-46} stroke={INK} strokeWidth={5} />
        <path d="M0,-46 L34,-38 L0,-30 Z" fill={["#D9654A", "#E0A84A", "#9FB4C8", "#C9C6D4"][i % 4]} stroke={INK} strokeWidth={3} />
      </g>
    ))}
  </g>
);

// ------------------------------------------------------------------ landscape: sky + far ranges + mist + mountain + ridges + foreground, with parallax
export type Cam = { x: number; y: number; z: number };
export const Landscape: React.FC<{ pal: Pal; cam: Cam; frame: number; mountain?: boolean; trail?: number; markers?: number[]; sunX?: number; sunY?: number; fg?: boolean; mistY?: number; children?: React.ReactNode; front?: React.ReactNode }> =
  ({ pal, cam, frame, mountain = true, trail = 0, markers, sunX = 820, sunY = 520, fg = true, mistY = 1180, children, front }) => {
  // each layer moves with the camera by its depth factor (0 = sky, 1 = subject plane)
  const L = (d: number, kids: React.ReactNode) => (
    <g transform={`translate(${W / 2} ${H / 2}) scale(${1 + (cam.z - 1) * d}) translate(${-W / 2 - (cam.x - W / 2) * d} ${-H / 2 - (cam.y - H / 2) * d})`}>{kids}</g>
  );
  const drift = frame * 0.35;
  return (
    <g>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={pal.sky[0]} /><stop offset="0.55" stopColor={pal.sky[1]} /><stop offset="1" stopColor={pal.sky[2]} />
        </linearGradient>
        <radialGradient id="sunG" cx={sunX} cy={sunY} r={620} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={pal.sun} stopOpacity={pal.sunA} /><stop offset="0.35" stopColor={pal.sun} stopOpacity={pal.sunA * 0.35} /><stop offset="1" stopColor={pal.sun} stopOpacity={0} />
        </radialGradient>
        <linearGradient id="mist" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={pal.mist} stopOpacity={0} /><stop offset="0.5" stopColor={pal.mist} stopOpacity={pal.mistA} /><stop offset="1" stopColor={pal.mist} stopOpacity={0} />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={W} height={H} fill="url(#sky)" />
      {L(0.05, <rect x={-500} y={-500} width={2100} height={2900} fill="url(#sunG)" />)}
      {L(0.08, <g opacity={pal.sunA * 0.5}>{[-30, -12, 8, 26].map((a, i) => <path key={i} d={`M${sunX},${sunY} L${sunX + Math.sin((a - 6) * Math.PI / 180) * 2400},${sunY - Math.cos((a - 6) * Math.PI / 180) * 2400} L${sunX + Math.sin((a + 6) * Math.PI / 180) * 2400},${sunY - Math.cos((a + 6) * Math.PI / 180) * 2400} Z`} fill={pal.sun} opacity={0.12} />)}</g>)}
      {L(0.15, <path d={ridge(1020, 140, 1.3)} fill={pal.far[0]} />)}
      {L(0.25, <path d={ridge(1160, 110, 4.1)} fill={pal.far[1]} />)}
      {L(0.3, <rect x={-600 + (drift % 400)} y={mistY - 160} width={2600} height={320} fill="url(#mist)" />)}
      {mountain && L(0.55, <Mountain pal={pal} trail={trail} markers={markers} />)}
      {L(0.62, <rect x={-800 - (drift * 1.6 % 600)} y={mistY + 220} width={2800} height={260} fill="url(#mist)" opacity={0.8} />)}
      {L(0.8, <path d={ridge(1560, 90, 7.7)} fill={pal.ridge} />)}
      {L(1.0, <g>{children}</g>)}
      {fg && L(1.25, <g><path d={ridge(1760, 70, 2.2)} fill={pal.fg} />{Array.from({ length: 26 }).map((_, i) => {
        const x = -200 + i * 60, y = 1760 + noise(x, 2.2) * 70;
        return <path key={i} d={`M${x},${y + 6} q${4 + (i % 3) * 3},-${36 + (i % 4) * 10} ${10 + Math.sin(frame * 0.08 + i) * 6},-${50 + (i % 5) * 8}`} fill="none" stroke={pal.grass} strokeWidth={5} strokeLinecap="round" />;
      })}</g>)}
      {front}
    </g>
  );
};

// ------------------------------------------------------------------ weather overlays (screen space)
export const Rain: React.FC<{ frame: number; k?: number }> = ({ frame, k = 1 }) => (
  <g opacity={0.55 * k}>{Array.from({ length: 90 }).map((_, i) => {
    const x = (i * 97 + frame * 9) % (W + 200) - 100, y = (i * 211 + frame * 52) % (H + 200) - 100;
    return <line key={i} x1={x} y1={y} x2={x - 14} y2={y + 60} stroke="#C8D2DC" strokeWidth={3} strokeLinecap="round" />;
  })}</g>
);
export const WindStreaks: React.FC<{ frame: number; k?: number }> = ({ frame, k = 1 }) => (
  <g opacity={0.5 * k}>{Array.from({ length: 22 }).map((_, i) => {
    const y = (i * 137) % H, x = (i * 331 + frame * 40) % (W + 600) - 300;
    return <path key={i} d={`M${x},${y} q120,-14 240,0`} fill="none" stroke="#E8E4DA" strokeWidth={4} strokeLinecap="round" />;
  })}</g>
);
export const FogVeil: React.FC<{ frame: number; k?: number }> = ({ frame, k = 1 }) => (
  <g opacity={k}>{[0, 1, 2].map((i) => <ellipse key={i} cx={(i * 420 + frame * (1 + i)) % (W + 800) - 300} cy={700 + i * 420} rx={700} ry={180} fill="#E6E8EA" opacity={0.32} />)}</g>
);
export const HeatHaze: React.FC<{ frame: number }> = ({ frame }) => (
  <g opacity={0.35}>{Array.from({ length: 8 }).map((_, i) => <path key={i} d={`M0,${1300 + i * 70} q270,${Math.sin(frame * 0.2 + i) * 14} 540,0 t540,0`} fill="none" stroke="#FFF6DE" strokeWidth={6} />)}</g>
);
export const Vignette: React.FC<{ k?: number }> = ({ k = 0.55 }) => (
  <g><defs><radialGradient id="vig" cx={W / 2} cy={H / 2} r={1250} gradientUnits="userSpaceOnUse"><stop offset="0.5" stopColor="#000" stopOpacity={0} /><stop offset="1" stopColor="#000" stopOpacity={k} /></radialGradient></defs>
    <rect width={W} height={H} fill="url(#vig)" /></g>
);
export const Grain: React.FC<{ frame: number }> = ({ frame }) => (
  <g opacity={0.05}>{Array.from({ length: 60 }).map((_, i) => <circle key={i} cx={(i * 173 + frame * 37) % W} cy={(i * 389 + frame * 53) % H} r={2} fill="#FFF" />)}</g>
);
