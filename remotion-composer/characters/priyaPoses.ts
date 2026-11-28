import { HUMAN_POSES, PoseEntry } from "./poses";
import { ExprName } from "./human";

// Priya uses the same body poses as everyone (same acting quality), with expressions tuned to her
// personality: calm and composed (rarely flustered), warm when she smiles, dry when she doubts.
const PRIYA_EXPR: Partial<Record<string, ExprName>> = {
  stand: "content",
  standFront: "smile",
  point: "neutral",
  handsOnHips: "smile",
  typing: "neutral",
  walk: "content",
};

export const PRIYA_POSES: Record<string, PoseEntry> = Object.fromEntries(
  Object.entries(HUMAN_POSES).map(([k, e]) => [k, PRIYA_EXPR[k] ? { ...e, expr: PRIYA_EXPR[k]! } : e]),
);
