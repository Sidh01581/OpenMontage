import React from "react";
import { Pt } from "./core";
import {
  Human, HumanHeadOnly, HumanSpec, View, Pose, ExprName, INK, SW, groundOf, rigHuman,
} from "./human";

export * from "./human";

// THEO — messy brown hair with a cowlick, round glasses, mustard hoodie.
const HAIR: Record<View, { cap: string; tuft: string }> = {
  front: {
    cap: "M-101,-4 C-112,-92 -42,-130 8,-124 C70,-120 110,-72 101,-6 C86,-50 62,-66 38,-62 C18,-78 -16,-76 -42,-62 C-62,-56 -84,-40 -101,-12 Z",
    tuft: "M0,-122 C6,-148 24,-156 36,-164 C30,-142 22,-130 16,-121",
  },
  tq: {
    cap: "M-100,18 C-122,-80 -40,-132 22,-124 C78,-118 108,-72 100,-14 C82,-56 58,-68 36,-62 C18,-76 -8,-74 -30,-58 C-46,-50 -62,-32 -74,-8 C-82,4 -92,14 -100,18 Z",
    tuft: "M10,-123 C16,-149 34,-157 46,-165 C40,-143 32,-131 26,-122",
  },
  side: {
    cap: "M-92,46 C-118,-30 -84,-118 10,-123 C66,-124 100,-84 94,-38 C80,-62 62,-70 44,-64 C28,-74 6,-72 -10,-58 C-26,-46 -36,-24 -40,4 C-44,24 -58,44 -92,46 Z",
    tuft: "M4,-121 C10,-147 28,-155 40,-163 C34,-141 26,-129 20,-120",
  },
};

export const THEO_COLORS = {
  skin: "#F6E7C8", skinShade: "#E8CFA6", hair: "#4A2E1E", hairShade: "#3A2216", brow: "#2A170C",
  top: "#E8B23A", topShade: "#C9922A", topDark: "#A9771F",
  pants: "#4A4D57", pantsShade: "#3A3D46", shoe: "#FFFFFF", lanyard: "#3E6FD8",
  mouth: "#5A1E24", tongue: "#E07A7A", blush: "#F08A8A", tear: "#9FD3F0",
};

export const THEO: HumanSpec = {
  id: "theo",
  colors: THEO_COLORS,
  dims: { upper: 78, fore: 72, thigh: 82, shin: 78, headR: 100, handR: 17 },
  top: "hoodie",
  glasses: "round",
  freckles: false,
  hairFront: (v) => (
    <g>
      <path d={HAIR[v].cap} fill={THEO_COLORS.hair} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
      <path d={HAIR[v].tuft} fill={THEO_COLORS.hair} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    </g>
  ),
};

export const GROUND = groundOf(THEO);
export const rigTheo = (p: Pose) => rigHuman(THEO, p);

type CharProps = Omit<React.ComponentProps<typeof Human>, "spec">;
export const Theo: React.FC<CharProps> = (p) => <Human spec={THEO} {...p} />;
export const TheoHead: React.FC<{ view: View; expr: ExprName; talk?: number; look?: Pt; blink?: boolean }> = (p) => <HumanHeadOnly spec={THEO} {...p} />;
