import React from "react";
import { Pt } from "./core";
import { Human, HumanHeadOnly, HumanSpec, View, Pose, ExprName, INK, SW, groundOf, rigHuman } from "./human";

// AIDEN — the team's confident Gen Z sales guy (24). Original design: fair skin, messy, tousled blond shag (choppy
// piecey fringe, wispy ends over the ears), small silver hoop in one ear, oversized charcoal quarter-zip, baggy
// stone cargos, chunky white sneakers. Same rig, face muscles, expressions, poses and pose check as everyone.

export const AIDEN_COLORS = {
  skin: "#F7D6BE", skinShade: "#E6BB9E", hair: "#EDCB78", hairShade: "#C9A24E", brow: "#9C7634",
  top: "#3B414B", topShade: "#2F343C", topDark: "#23272E",
  pants: "#BDB49C", pantsShade: "#A59C84", shoe: "#FFFFFF", shoeShade: "#E2E2EA", lanyard: "#3E6FD8",
  mouth: "#6A2028", tongue: "#E07A84", blush: "#F29A8E", tear: "#9FD3F0",
};
const H = AIDEN_COLORS;

// ---------------------------------------------------------------- HAIR: messy, tousled blond shag.
// One silhouette with an irregular, choppy outer edge (pointed tips at random lengths), a piecey fringe that
// stops just above the brows, wispy ends over the ears, a darker under-layer peeking out, chunky highlights,
// strand lines and flyaways. Deterministic (seeded), so every frame is identical.
const HL = "#FFEAB0";
const rng = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// Choppy edge along an ellipse arc from a0 to a1 (degrees, y up): alternating tips and valleys.
const choppy = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n: number, seed: number, tip = 0.13, lean = 4): Pt[] => {
  const r = rng(seed), pts: Pt[] = [];
  for (let i = 0; i <= n * 2; i++) {
    const t = i / (n * 2), isTip = i % 2 === 1;
    const a = ((a0 + (a1 - a0) * t) + (isTip ? lean * (r() + 0.5) : 0)) * Math.PI / 180;
    const k = isTip ? 1 + tip * (0.55 + r()) : 0.97 + 0.03 * r();
    const p: Pt = [cx + Math.cos(a) * rx * k, cy - Math.sin(a) * ry * k];
    if (isTip) TIPS.add(p);
    pts.push(p);
  }
  return pts;
};
// Piecey fringe between two x's: tips hang to tipY, valleys at valY, swept sideways by `sweep`.
const fringe = (x0: number, x1: number, n: number, tipY: number, valY: number, sweep: number, seed: number): Pt[] => {
  const r = rng(seed), pts: Pt[] = [];
  for (let i = 0; i <= n * 2; i++) {
    const t = i / (n * 2), x = x0 + (x1 - x0) * t;
    const p: Pt = i % 2 === 1 ? [x + sweep, tipY + (r() - 0.5) * 14] : [x, valY + (r() - 0.5) * 10];
    if (i % 2 === 1) TIPS.add(p);
    pts.push(p);
  }
  return pts;
};
const poly = (pts: Pt[]) => "M" + pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" L") + " Z";
const f1 = (n: number) => n.toFixed(1);
const TIPS = new WeakSet<Pt>();   // points created as lock tips by choppy()/fringe()
// Brush-stroke outline: the edge into a lock tip bows one way, the edge out of it bows back (a hooked, swept
// point), so locks read as hair flowing in one direction rather than scallops or zigzags.
const soft = (pts: Pt[], bulge = 0.22): string => {
  let d = `M${f1(pts[0][0])},${f1(pts[0][1])}`;
  for (let i = 1; i <= pts.length; i++) {
    const a = pts[i - 1], b = pts[i % pts.length];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const k = TIPS.has(b) ? bulge : TIPS.has(a) ? -bulge * 0.35 : 0.04;
    const cx = (a[0] + b[0]) / 2 + dy * k, cy = (a[1] + b[1]) / 2 - dx * k;
    d += ` Q${f1(cx)},${f1(cy)} ${f1(b[0])},${f1(b[1])}`;
  }
  return d + " Z";
};

// Tapered piece (for highlights and wisps).
const piece = (p0: Pt, p1: Pt, p2: Pt, w: number): string => {
  const N = 12, L: Pt[] = [], R: Pt[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, u = 1 - t;
    const x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], y = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1];
    const dx = 2 * u * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]), dy = 2 * u * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
    const len = Math.hypot(dx, dy) || 1, hw = (w / 2) * Math.pow(1 - t, 0.8);
    L.push([x - dy / len * hw, y + dx / len * hw]); R.push([x + dy / len * hw, y - dx / len * hw]);
  }
  return poly([...L, ...R.reverse()]);
};
const q = (p0: Pt, p1: Pt, p2: Pt) => `M${p0[0]},${p0[1]} Q${p1[0]},${p1[1]} ${p2[0]},${p2[1]}`;

type HairView = { front: string; under: string; shine: string[]; strands: string[]; fly: string[] };
const HAIR: Record<View, HairView> = {
  front: {
    front: soft([
      ...choppy(0, -14, 114, 130, 214, -34, 9, 7, 0.12, 9),
      [104, 90], [96, 70], [95, 30], [91, -8], [86, -38],
      ...fringe(84, -84, 5, -62, -100, -14, 11),
      [-86, -38], [-91, -8], [-95, 30], [-97, 70], [-106, 92],
    ]),
    under: soft([...choppy(0, -10, 122, 140, 222, -42, 7, 23, 0.1, -8), [0, 40]], 0.16),
    shine: [piece([-6, -128], [-44, -126], [-70, -98], 16), piece([10, -126], [44, -122], [62, -100], 13), piece([-60, -110], [-84, -90], [-92, -60], 10)],
    strands: [q([-10, -104], [-50, -96], [-66, -70]), q([16, -106], [50, -98], [62, -72]), q([-96, -40], [-104, 10], [-106, 60]), q([98, -40], [104, 10], [104, 60]), q([-30, -112], [-80, -96], [-100, -56])],
    fly: [q([-104, -100], [-130, -122], [-146, -108]), q([60, -130], [80, -156], [102, -150]), q([116, -50], [138, -56], [146, -40])],
  },
  tq: {
    front: soft([
      ...choppy(-14, -14, 116, 132, 220, -30, 9, 31, 0.12, 9),
      [106, 66], [100, 36], [100, 0], [96, -34],
      ...fringe(92, -68, 5, -62, -100, -14, 37),
      [-72, -36], [-82, 0], [-88, 40], [-94, 80], [-112, 100],
    ]),
    under: soft([...choppy(-16, -10, 124, 142, 228, -36, 7, 41, 0.1, -8), [0, 40]], 0.16),
    shine: [piece([14, -130], [-30, -128], [-62, -100], 16), piece([28, -128], [62, -120], [80, -96], 12), piece([-60, -104], [-90, -84], [-100, -50], 10)],
    strands: [q([10, -106], [-34, -98], [-54, -70]), q([34, -106], [66, -96], [76, -72]), q([-90, -30], [-100, 20], [-104, 70]), q([-30, -114], [-80, -96], [-102, -56])],
    fly: [q([-112, -96], [-140, -116], [-156, -100]), q([40, -132], [60, -158], [84, -154])],
  },
  side: {
    front: soft([
      ...choppy(-20, -14, 116, 134, 232, 12, 9, 53, 0.12, 10),
      ...fringe(98, 44, 2, -58, -88, -12, 59),
      [34, -52], [6, -40], [-26, -16], [-40, 20], [-46, 62], [-70, 98], [-92, 112],
    ]),
    under: soft([...choppy(-24, -10, 124, 144, 238, 20, 7, 61, 0.1, -8), [0, 30]], 0.16),
    shine: [piece([20, -134], [-30, -130], [-70, -100], 16), piece([-70, -96], [-104, -60], [-112, -10], 12)],
    strands: [q([10, -110], [-50, -100], [-84, -60]), q([-40, -100], [-100, -60], [-110, 20]), q([-60, -40], [-80, 20], [-80, 80]), q([40, -100], [70, -94], [86, -72])],
    fly: [q([-118, -80], [-146, -96], [-160, -80]), q([0, -140], [20, -164], [44, -160])],
  },
};
const HOOP: Record<View, Pt | null> = { front: null, tq: null, side: [-18, 46] };

export const AIDEN: HumanSpec = {
  id: "aiden",
  colors: AIDEN_COLORS,
  dims: { upper: 82, fore: 76, thigh: 88, shin: 86, headR: 100, handR: 18 },
  top: "quarterzip",
  glasses: false,
  freckles: false,
  beard: false,
  hairBack: (v) => <path d={HAIR[v].under} fill={H.hairShade} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />,
  hairFront: (v) => {
    const h = HAIR[v], hoop = HOOP[v];
    return (
      <g>
        {hoop && <circle cx={hoop[0]} cy={hoop[1]} r={9} fill="none" stroke="#C9CED8" strokeWidth={4} />}
        <path d={h.front} fill={H.hair} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
        {h.shine.map((d, i) => <path key={i} d={d} fill={HL} opacity={0.9} />)}
        {h.strands.map((d, i) => <path key={`s${i}`} d={d} fill="none" stroke={H.hairShade} strokeWidth={4} strokeLinecap="round" />)}
        {h.fly.map((d, i) => <path key={`f${i}`} d={d} fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />)}
      </g>
    );
  },
};

export const AIDEN_GROUND = groundOf(AIDEN);
export const rigAiden = (p: Pose) => rigHuman(AIDEN, p);

type CharProps = Omit<React.ComponentProps<typeof Human>, "spec">;
export const Aiden: React.FC<CharProps> = (p) => <Human spec={AIDEN} {...p} />;
export const AidenHead: React.FC<{ view: View; expr: ExprName; talk?: number; look?: Pt; blink?: boolean }> = (p) => <HumanHeadOnly spec={AIDEN} {...p} />;
