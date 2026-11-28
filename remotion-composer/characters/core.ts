// Shared skeleton math for every character in the library.
// Angle convention (screen space, SVG y-down): 0 = pointing down, +90 = pointing screen-right,
// 180 = pointing up. fk(o, a, len) walks `len` from `o` in direction a.
// An SVG rotate(θ) (clockwise on screen) turns direction a into a - θ.

export type Pt = [number, number];

export const rad = (d: number) => (d * Math.PI) / 180;
export const deg = (r: number) => (r * 180) / Math.PI;
export const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const fk = (o: Pt, a: number, len: number): Pt => [o[0] + Math.sin(rad(a)) * len, o[1] + Math.cos(rad(a)) * len];
export const angleOf = (a: Pt, b: Pt) => deg(Math.atan2(b[0] - a[0], b[1] - a[1]));
export const norm = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180;
export const rotAbout = (p: Pt, c: Pt, d: number): Pt => {
  const t = rad(d), dx = p[0] - c[0], dy = p[1] - c[1];
  return [c[0] + dx * Math.cos(t) - dy * Math.sin(t), c[1] + dx * Math.sin(t) + dy * Math.cos(t)];
};
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// A solved two-bone limb (upper arm + forearm, or thigh + shin).
export type Limb = { root: Pt; mid: Pt; end: Pt; upper: number; fore: number; bend: number; reachErr: number };

export function solveFK(root: Pt, upper: number, bend: number, l1: number, l2: number): Limb {
  const mid = fk(root, upper, l1);
  const fore = upper + bend;
  return { root, mid, end: fk(mid, fore, l2), upper, fore, bend: norm(bend), reachErr: 0 };
}

// Two-bone IK. `hint` is the direction the elbow/knee should point (e.g. [0,1] = down, [-1,0] = screen-left).
// Of the two mathematical solutions, the one whose middle joint lies furthest along `hint` wins.
// If the target is out of reach the limb stretches toward it and reachErr reports the gap.
export function solveIK(root: Pt, target: Pt, l1: number, l2: number, hint: Pt = [0, 1]): Limb {
  const D = dist(root, target);
  const d = clamp(D, Math.abs(l1 - l2) + 0.5, l1 + l2 - 0.5);
  const base = angleOf(root, target);
  const c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
  const k = deg(Math.acos(c));
  const goal = fk(root, base, d);
  const midline: Pt = [(root[0] + goal[0]) / 2, (root[1] + goal[1]) / 2];
  let best: Limb | null = null;
  let bestScore = -Infinity;
  for (const s of [1, -1]) {
    const upper = base + s * k;
    const mid = fk(root, upper, l1);
    const fore = angleOf(mid, goal);
    const end = fk(mid, fore, l2);
    const score = (mid[0] - midline[0]) * hint[0] + (mid[1] - midline[1]) * hint[1];
    if (score > bestScore) {
      bestScore = score;
      best = { root, mid, end, upper, fore, bend: norm(fore - upper), reachErr: dist(end, target) };
    }
  }
  return best!;
}

export type ArmSpec = { fk: [number, number] } | { ik: Pt; hint?: Pt };
export type LegSpec = [number, number] | [number, number, number]; // thigh angle, knee bend, optional thigh length scale (foreshortening)

// Path through three points, for drawing limbs.
export const p3 = (a: Pt, b: Pt, c: Pt) =>
  `M${a[0].toFixed(1)},${a[1].toFixed(1)} L${b[0].toFixed(1)},${b[1].toFixed(1)} L${c[0].toFixed(1)},${c[1].toFixed(1)}`;
