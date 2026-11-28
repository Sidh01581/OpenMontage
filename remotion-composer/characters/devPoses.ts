import { HUMAN_POSES, PoseEntry } from "./poses";
import { ExprName } from "./human";

// Dev uses the same body poses as everyone (same acting quality), with expressions tuned to his
// personality: easygoing and upbeat, quicker to smile, slower to panic.
const DEV_EXPR: Partial<Record<string, ExprName>> = {
  stand: "smile",
  point: "grin",
  walk: "smile",
  typing: "content",
  thinking: "thinking",
};

export const DEV_POSES: Record<string, PoseEntry> = Object.fromEntries(
  Object.entries(HUMAN_POSES).map(([k, e]) => [k, DEV_EXPR[k] ? { ...e, expr: DEV_EXPR[k]! } : e]),
);
