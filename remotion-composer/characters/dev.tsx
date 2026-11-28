import React from "react";
import { Pt } from "./core";
import { Human, HumanHeadOnly, HumanSpec, View, Pose, ExprName, INK, SW, groundOf, rigHuman } from "./human";

// DEV — Theo's upbeat coworker: curly red hair, freckles, no glasses, green ribbed sweater, navy trousers.
// Same rig, face muscles, expressions, poses and pose check as Theo (shared human rig).

export const DEV_COLORS = {
  skin: "#F2D0B0", skinShade: "#DDB28E", hair: "#C8552A", hairShade: "#A84420", brow: "#7A2C10",
  top: "#4E9A5A", topShade: "#3C7C46", topDark: "#2F6338",
  pants: "#3A4466", pantsShade: "#2C3452", shoe: "#FFFFFF", lanyard: "#D8484A",
  mouth: "#5A1E24", tongue: "#E07A7A", blush: "#F08A8A", tear: "#9FD3F0",
};
const H = DEV_COLORS;

// Curls: [angle range (radians from +x, SVG y-down), count] for the ring behind the head, per view.
const RING: Record<View, [number, number, number]> = {
  front: [Math.PI * 1.0, Math.PI * 2.0, 10],
  tq: [Math.PI * 0.82, Math.PI * 1.86, 10],
  side: [Math.PI * 0.6, Math.PI * 1.74, 10],
};
const FRINGE: Record<View, Pt[]> = {
  front: [[-66, -78], [-30, -90], [8, -92], [46, -86], [76, -70]],
  tq: [[-40, -86], [-4, -94], [32, -92], [64, -80], [88, -60]],
  side: [[6, -96], [40, -90], [70, -72]],
};
// Base cap (hidden mostly under the curls) so no skin shows between them.
const CAP: Record<View, string> = {
  front: "M-102,-6 C-110,-96 -40,-132 6,-126 C68,-122 110,-76 102,-8 C86,-50 50,-72 6,-70 C-40,-70 -84,-46 -102,-6 Z",
  tq: "M-102,22 C-124,-80 -40,-134 22,-126 C80,-120 110,-74 100,-16 C84,-56 50,-74 14,-72 C-28,-70 -70,-44 -88,-6 Z",
  side: "M-94,48 C-120,-30 -86,-122 10,-126 C68,-126 100,-86 94,-40 C78,-70 40,-82 6,-72 C-20,-60 -36,-30 -40,4 C-44,26 -60,46 -94,48 Z",
};

const curl = (x: number, y: number, r: number, k: string | number) => (
  <g key={k}>
    <circle cx={x} cy={y} r={r} fill={H.hair} stroke={INK} strokeWidth={SW} />
    <path d={`M${x - r * 0.35},${y + r * 0.1} q${r * 0.3},${-r * 0.45} ${r * 0.55},${-r * 0.05}`} fill="none" stroke={H.hairShade} strokeWidth={4} strokeLinecap="round" />
  </g>
);

export const DEV: HumanSpec = {
  id: "dev",
  colors: DEV_COLORS,
  dims: { upper: 80, fore: 74, thigh: 84, shin: 80, headR: 100, handR: 17 },
  top: "sweater",
  glasses: false,
  freckles: true,
  hairBack: (v) => {
    const [a0, a1, n] = RING[v];
    return (
      <g>
        {Array.from({ length: n }).map((_, i) => {
          const a = a0 + ((a1 - a0) * i) / (n - 1);
          const R = 96 + (i % 2) * 6;
          return curl(Math.cos(a) * R, Math.sin(a) * R + 4, 32 + (i % 3) * 4, i);
        })}
      </g>
    );
  },
  hairFront: (v) => (
    <g>
      <path d={CAP[v]} fill={H.hair} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
      {FRINGE[v].map(([x, y], i) => curl(x, y, 25 + (i % 2) * 3, `f${i}`))}
    </g>
  ),
};

export const DEV_GROUND = groundOf(DEV);
export const rigDev = (p: Pose) => rigHuman(DEV, p);

type CharProps = Omit<React.ComponentProps<typeof Human>, "spec">;
export const Dev: React.FC<CharProps> = (p) => <Human spec={DEV} {...p} />;
export const DevHead: React.FC<{ view: View; expr: ExprName; talk?: number; look?: Pt; blink?: boolean }> = (p) => <HumanHeadOnly spec={DEV} {...p} />;
