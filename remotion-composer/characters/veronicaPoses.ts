import { HUMAN_POSES, PoseEntry } from "./poses";
import { ExprName } from "./human";

// Veronica uses the same body poses as everyone (same acting quality), with expressions tuned to her
// personality: expressive and a little sarcastic, happiest on her phone, visibly bored by spreadsheets.
const VERONICA_EXPR: Partial<Record<string, ExprName>> = {
  stand: "content",
  standFront: "grin",
  point: "grin",
  handsOnHips: "smug",
  phone: "content",
  typing: "blank",
  walk: "content",
};

export const VERONICA_POSES: Record<string, PoseEntry> = Object.fromEntries(
  Object.entries(HUMAN_POSES).map(([k, e]) => [k, VERONICA_EXPR[k] ? { ...e, expr: VERONICA_EXPR[k]! } : e]),
);
