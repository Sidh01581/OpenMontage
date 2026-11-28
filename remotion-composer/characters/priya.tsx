import React from "react";
import { Pt } from "./core";
import { Human, HumanHeadOnly, HumanSpec, View, Pose, ExprName, INK, SW, groundOf, rigHuman } from "./human";

// PRIYA — the boss: calm, composed, warm. Black bob with blunt bangs, rectangular glasses,
// teal blazer over a white shirt, dark trousers and flats. A little taller than Theo and Dev.
// Same rig, face muscles, expressions, poses and pose check as every other human character.

export const PRIYA_COLORS = {
  skin: "#C68A62", skinShade: "#AD7350", hair: "#1E1A24", hairShade: "#3A3344", brow: "#14101A",
  top: "#3E9A94", topShade: "#2F7C77", topDark: "#22605C",
  pants: "#2E3442", pantsShade: "#232836", shoe: "#3A2E34", shoeShade: "#2A2026", lanyard: "#3E6FD8",
  mouth: "#5A1E24", tongue: "#E07A7A", blush: "#D9705A", tear: "#9FD3F0",
};
const H = PRIYA_COLORS;

// Bob silhouette behind the head (shows as volume below and around the face).
const BACK: Record<View, string> = {
  front: "M-116,76 C-130,0 -124,-102 -60,-130 C-20,-142 20,-142 60,-130 C124,-102 130,0 116,76 C102,86 86,84 78,76 L-78,76 C-86,84 -102,86 -116,76 Z",
  tq: "M-120,82 C-136,0 -122,-102 -50,-132 C0,-144 60,-138 98,-110 C126,-72 122,20 110,78 C98,88 86,86 80,78 L-82,82 C-94,90 -110,90 -120,82 Z",
  side: "M-116,84 C-136,0 -112,-112 -30,-138 C40,-148 92,-122 106,-82 L60,-70 C10,-66 -20,-30 -40,20 C-48,50 -54,72 -62,86 C-84,94 -104,94 -116,84 Z",
};
// Cap + blunt bangs + side locks that cover the ears; bangs end above the brows.
const FRONT: Record<View, string> = {
  front: "M-96,72 C-110,20 -112,-60 -96,-96 C-76,-124 -40,-134 0,-134 C40,-134 76,-124 96,-96 C112,-60 110,20 96,72 L74,72 C84,30 88,-20 84,-64 L-84,-64 C-88,-20 -84,30 -74,72 Z",
  tq: "M-100,76 C-118,20 -120,-60 -100,-96 C-78,-126 -34,-136 10,-134 C56,-132 92,-112 102,-76 C110,-30 106,30 96,72 L82,72 C88,30 92,-20 90,-64 L-36,-64 C-54,-58 -64,-32 -68,0 C-72,30 -74,56 -68,76 Z",
  side: "M-100,78 C-122,10 -118,-80 -80,-114 C-50,-136 0,-140 40,-132 C76,-124 98,-96 100,-64 L52,-64 C30,-64 10,-58 -6,-46 C-24,-32 -34,-6 -36,28 C-38,50 -44,68 -50,78 Z",
};

export const PRIYA: HumanSpec = {
  id: "priya",
  colors: PRIYA_COLORS,
  dims: { upper: 80, fore: 74, thigh: 88, shin: 86, headR: 98, handR: 16 },
  top: "blazer",
  glasses: "rect",
  freckles: false,
  lashes: true,
  hairBack: (v) => <path d={BACK[v]} fill={H.hair} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />,
  hairFront: (v) => (
    <g>
      <path d={FRONT[v]} fill={H.hair} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
      {/* soft highlight so the black hair doesn't read as a flat shape */}
      <path d={v === "side" ? "M-60,-100 Q-10,-124 40,-114" : v === "tq" ? "M-56,-104 Q0,-126 56,-112" : "M-60,-108 Q0,-126 60,-108"} fill="none" stroke={H.hairShade} strokeWidth={6} strokeLinecap="round" />
    </g>
  ),
};

export const PRIYA_GROUND = groundOf(PRIYA);
export const rigPriya = (p: Pose) => rigHuman(PRIYA, p);

type CharProps = Omit<React.ComponentProps<typeof Human>, "spec">;
export const Priya: React.FC<CharProps> = (p) => <Human spec={PRIYA} {...p} />;
export const PriyaHead: React.FC<{ view: View; expr: ExprName; talk?: number; look?: Pt; blink?: boolean }> = (p) => <HumanHeadOnly spec={PRIYA} {...p} />;
