import { HUMAN_POSES, PoseEntry } from "./poses";
import { ExprName } from "./human";

// Aiden uses the same body poses as everyone (same acting quality), with expressions tuned to his
// personality: confident, upbeat go-getter, a bit of a show-off, rarely rattled.
const AIDEN_EXPR: Partial<Record<string, ExprName>> = {
  stand: "smile",
  standFront: "grin",
  point: "grin",
  handsOnHips: "grin",
  armsCrossed: "smug",
  typing: "determined",
  walk: "smile",
};

export const AIDEN_POSES: Record<string, PoseEntry> = Object.fromEntries(
  Object.entries(HUMAN_POSES).map(([k, e]) => [k, AIDEN_EXPR[k] ? { ...e, expr: AIDEN_EXPR[k]! } : e]),
);
