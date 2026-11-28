import React from "react";
import { Pt } from "./core";
import { Human, HumanHeadOnly, HumanSpec, View, Pose, ExprName, INK, SW, groundOf, rigHuman } from "./human";

// VERONICA — the Gen Z new hire (22). Original design: high ponytail with pink-dyed tips and a lilac
// scrunchie, curtain bangs, wireless earbuds, oversized lilac knit, light wide-leg jeans, chunky sneakers.
// The youngest and smallest of the team. Same rig, face muscles, expressions, poses and pose check as everyone.

export const VERONICA_COLORS = {
  skin: "#F3CBA5", skinShade: "#DFAF88", hair: "#3A2420", hairShade: "#5E3D32", brow: "#24150F",
  top: "#B79CE0", topShade: "#9A7FC8", topDark: "#7E64AC",
  pants: "#8FB0D8", pantsShade: "#7598C2", shoe: "#FFFFFF", shoeShade: "#E4E4EC", lanyard: "#F49AC2",
  mouth: "#6A1E2C", tongue: "#E07A8A", blush: "#F28C9A", tear: "#9FD3F0",
};
const H = VERONICA_COLORS;
const TIP = "#F49AC2";
const SCRUNCHIE = "#C9A0F0";

// Ponytail: full near the scrunchie, tapering to a pink-dyed tip. tie = scrunchie position.
const TAIL: Record<View, { tie: Pt; body: string; tip: string; strands: string }> = {
  front: {
    tie: [22, -136],
    body: "M10,-150 C90,-152 150,-92 146,10 C144,70 128,122 104,174 C100,150 104,110 100,70 C96,10 70,-60 20,-112 Z",
    tip: "M144,62 C140,104 126,140 104,174 C100,150 103,112 100,66 Q122,74 144,62 Z",
    strands: "M60,-110 C100,-80 118,-30 116,30 M84,-120 C126,-80 134,-10 128,50",
  },
  tq: {
    tie: [-62, -120],
    body: "M-50,-134 C-130,-132 -172,-72 -166,24 C-162,80 -146,130 -122,178 C-118,152 -122,114 -118,76 C-114,20 -96,-50 -56,-100 Z",
    tip: "M-164,62 C-160,108 -144,144 -122,178 C-118,152 -121,114 -118,68 Q-140,76 -164,62 Z",
    strands: "M-96,-104 C-130,-74 -146,-24 -144,34 M-74,-118 C-118,-96 -150,-40 -154,20",
  },
  side: {
    tie: [-72, -112],
    body: "M-60,-128 C-150,-120 -190,-52 -182,40 C-178,94 -160,140 -138,186 C-134,160 -138,124 -136,86 C-132,30 -112,-40 -70,-90 Z",
    tip: "M-180,72 C-176,114 -160,152 -138,186 C-134,160 -137,124 -136,80 Q-158,88 -180,72 Z",
    strands: "M-104,-96 C-140,-64 -158,-10 -156,46 M-84,-110 C-130,-90 -164,-30 -168,30",
  },
};
// Smooth cap pulled back into the ponytail, with a parting.
const CAP: Record<View, string> = {
  front: "M-100,-4 C-108,-90 -50,-130 0,-131 C50,-130 108,-90 100,-4 C92,-40 70,-60 40,-62 C22,-62 8,-70 0,-84 C-8,-70 -22,-62 -40,-62 C-70,-60 -92,-40 -100,-4 Z",
  tq: "M-100,16 C-120,-80 -40,-133 22,-128 C80,-122 108,-74 100,-14 C90,-44 72,-62 46,-64 C34,-64 24,-72 20,-86 C10,-70 -6,-62 -26,-60 C-56,-56 -84,-30 -100,16 Z",
  side: "M-94,40 C-118,-30 -84,-120 10,-126 C66,-126 100,-86 94,-40 C78,-62 58,-70 40,-66 C20,-62 0,-52 -14,-36 C-30,-20 -40,4 -46,26 C-56,40 -74,46 -94,40 Z",
};
// Curtain bangs framing the face (end above/around the cheekbones, never over the brows' centre).
const BANGS: Record<View, string[]> = {
  front: [
    "M-2,-82 C-40,-74 -74,-44 -88,8 C-90,30 -86,44 -80,54 C-76,20 -62,-22 -30,-58 Z",
    "M2,-82 C40,-74 74,-44 88,8 C90,30 86,44 80,54 C76,20 62,-22 30,-58 Z",
  ],
  tq: [
    "M18,-86 C-20,-80 -56,-56 -72,-12 C-76,10 -74,26 -68,36 C-62,4 -46,-30 -12,-60 Z",
    "M22,-86 C60,-78 90,-50 98,0 C100,22 96,38 90,48 C88,14 76,-26 48,-58 Z",
  ],
  side: ["M40,-70 C10,-64 -6,-40 -12,-6 C-14,14 -10,30 -4,40 C0,10 12,-24 44,-50 Z"],
};
const EARBUD: Record<View, Pt[]> = { front: [[-102, 16], [102, 16]], tq: [[-96, 16]], side: [[-20, 18]] };

export const VERONICA: HumanSpec = {
  id: "veronica",
  colors: VERONICA_COLORS,
  dims: { upper: 76, fore: 70, thigh: 80, shin: 76, headR: 100, handR: 16 },
  top: "sweater",
  glasses: false,
  freckles: false,
  lashes: true,
  hairBack: (v) => {
    const t = TAIL[v];
    return (
      <g>
        <path d={t.body} fill={H.hair} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
        <path d={t.tip} fill={TIP} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        <path d={t.strands} fill="none" stroke={H.hairShade} strokeWidth={4} strokeLinecap="round" />
        <circle cx={t.tie[0]} cy={t.tie[1]} r={17} fill={SCRUNCHIE} stroke={INK} strokeWidth={5} />
        <path d={`M${t.tie[0] - 9},${t.tie[1] - 4} q9,-8 18,0`} fill="none" stroke="#A47FD8" strokeWidth={3} strokeLinecap="round" />
      </g>
    );
  },
  hairFront: (v) => (
    <g>
      <path d={CAP[v]} fill={H.hair} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
      <path d={v === "side" ? "M-50,-100 Q0,-122 50,-110" : v === "tq" ? "M-50,-108 Q0,-124 50,-110" : "M-56,-106 Q-20,-124 -6,-120"} fill="none" stroke={H.hairShade} strokeWidth={6} strokeLinecap="round" />
      {BANGS[v].map((d, i) => <path key={i} d={d} fill={H.hair} stroke={INK} strokeWidth={5} strokeLinejoin="round" />)}
      {EARBUD[v].map(([x, y], i) => (
        <g key={`e${i}`}>
          <rect x={x - 3.5} y={y + 2} width={7} height={18} rx={3.5} fill="#FFFFFF" stroke={INK} strokeWidth={3} />
          <circle cx={x} cy={y} r={8} fill="#FFFFFF" stroke={INK} strokeWidth={3} />
        </g>
      ))}
    </g>
  ),
};

export const VERONICA_GROUND = groundOf(VERONICA);
export const rigVeronica = (p: Pose) => rigHuman(VERONICA, p);

type CharProps = Omit<React.ComponentProps<typeof Human>, "spec">;
export const Veronica: React.FC<CharProps> = (p) => <Human spec={VERONICA} {...p} />;
export const VeronicaHead: React.FC<{ view: View; expr: ExprName; talk?: number; look?: Pt; blink?: boolean }> = (p) => <HumanHeadOnly spec={VERONICA} {...p} />;
