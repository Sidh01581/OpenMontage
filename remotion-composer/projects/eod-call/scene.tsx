import React from "react";
import { VideoCallScreen, Participant } from "../../sets/videocall";
import { ExprName } from "../../characters/human";
import { PRIYA } from "../../characters/priya";
import { AIDEN } from "../../characters/aiden";
import { VERONICA } from "../../characters/veronica";
import { DEV } from "../../characters/dev";
import { THEO } from "../../characters/theo";
import MOUTH from "./mouth_env.json";
import CLIPS_JSON from "./vo_clips.json";
import CUE from "./cues/film.json";

// "EOD" (revision 2, ~60 s) — work-from-home call joke. Pure SVG: frame in, picture out (Root.tsx feeds Remotion's frame).
// Every beat is anchored to the real voice clips (vo_clips.json, written by projects/eod-call/assets/audio/build_track.py),
// so re-recording a line re-times the acting, captions and lip-sync automatically.
export const FPS = 30;
export const DURATION = Math.round(CUE.duration_s * FPS);
const sec = (f: number) => f / FPS;

type Clip = { id: string; who: string; at: number; end: number; words: [number, string][] };
const CLIPS = CLIPS_JSON as Clip[];
const C = Object.fromEntries(CLIPS.map((c) => [c.id, c])) as Record<string, Clip>;
const S = (id: string) => C[id].at;   // clip start (s)
const E = (id: string) => C[id].end;  // clip end (s)
const in_ = (t: number, a: number, b: number) => t >= a && t < b;

// ---- caption lines: clips that belong to one spoken line (split takes are joined back together)
const COLOR: Record<string, string> = { priya: "#5FC9B8", aiden: "#7FA8F0", dev: "#7FE08A", theo: "#FFC93C", veronica: "#D9A6FF" };
const GROUPS = [["P1"], ["D1"], ["T1"], ["V1"], ["P2"], ["A1"], ["P3"], ["A2"], ["P4"], ["A3a", "A3b"], ["D2a", "D2b"], ["T2"],
  ["P5a", "P5b"], ["A4a", "A4b"], ["D3"], ["P6"], ["A5"], ["D4"], ["T3"], ["V2"], ["P7"], ["A6a", "A6b"]];
type Line = { who: string; color: string; from: number; to: number; words: [number, string][] };
const LINES: Line[] = GROUPS.map((g) => ({
  who: C[g[0]].who.charAt(0).toUpperCase() + C[g[0]].who.slice(1), color: COLOR[C[g[0]].who],
  from: S(g[0]), to: E(g[g.length - 1]), words: g.flatMap((id) => C[id].words),
}));
// caption stays up until the next line starts (max 0.6 s after the line ends)
const lineAt = (t: number) => {
  const i = LINES.findIndex((l, k) => t >= l.from && t < Math.min(l.to + 0.6, LINES[k + 1]?.from ?? 1e9));
  return i >= 0 ? LINES[i] : undefined;
};

// ---- lip-sync: `talk` follows the clip's audio envelope (mouth_env.json, one value per frame at 30 fps)
const mouth = (id: string, f: number) => {
  const e = (MOUTH as Record<string, number[]>)[id];
  if (!e) return 0;
  const at = (k: number) => (k >= 0 && k < e.length ? e[k] : 0);
  return at(f - 1) * 0.25 + at(f) * 0.5 + at(f + 1) * 0.25;
};
const speaking = (who: string, frame: number) => {
  const c = CLIPS.find((c) => c.who === who && frame >= c.at * FPS - 1 && frame < c.end * FPS + 2);
  return c ? mouth(c.id, Math.round(frame - c.at * FPS)) : 0;
};
const blinkAt = (f: number, seed: number) => (f + seed * 37) % 96 < 4;
const laughBob = (f: number, seed: number) => Math.round(Math.sin((f + seed * 5) * 1.1) * 5);

// ---- beats
const JOINS: [number, string][] = [[0, "Priya"], [0.6, "Aiden"], [1.2, "Veronica"], [1.8, "Dev"], [2.4, "Theo"]];
const FREEZE1: [number, number] = [E("A3b") + 0.1, S("D2a")];              // everyone freezes after "End of December"
const VLAUGH: [number, number] = [CUE.beats.veronica_laugh, S("P5a")];     // Veronica laughs on mute
const FINAL = CUE.beats.freeze;                                             // freeze frame
// speaker view for these lines; the quick greetings / reactions / "I wish!" play in the grid with the active border
const SPEAKER_VIEW = new Set(["P1", "P2", "A1", "P3", "A2", "P4", "A3a", "P5a", "A4a", "P6", "A5", "D4", "T3", "V2", "P7", "A6a"]);
const OWN_MIC = { dev: ["D1", "D2a", "D2b", "D3", "D4"], theo: ["T1", "T2", "T3"], veronica: ["V1", "V2"] };
// unmuted from just before their first clip in a run to just after it ends
const muted = (who: keyof typeof OWN_MIC, t: number) =>
  !OWN_MIC[who].some((id) => in_(t, S(id) - 0.25, E(id) + 0.35));

export const EodCallFrame: React.FC<{ frame: number; aspect?: "16:9" | "9:16" }> = ({ frame, aspect = "9:16" }) => {
  const tReal = sec(frame);
  const t = Math.min(tReal, FINAL);           // freeze frame: the picture holds at FINAL
  const f = Math.round(t * FPS);
  const [W, H] = aspect === "16:9" ? [1920, 1080] : [1080, 1920];
  const v = aspect === "9:16";
  const still = in_(t, ...FREEZE1) || t >= FINAL - 0.05;   // no blinks / bobs while frozen
  const blink = (seed: number) => !still && blinkAt(f, seed);
  const stare = t >= FINAL - 0.4;                           // everyone turns to the lens
  const LISTEN: [number, number] = [0.1, 0.15];

  const inCall = (n: string) => JOINS.some(([s, m]) => m === n && t >= s);
  const after = (id: string) => t >= S(id);

  // ---- acting per beat (anchored to clips)
  const priyaExpr: ExprName = stare ? "blank" : t < S("P3") ? "smile" : t < E("P3") ? "determined" : t < S("A2") ? "neutral"
    : t < S("A3b") ? "smile" : t < FREEZE1[0] ? "skeptical" : t < S("D2a") ? "shocked" : t < S("A4a") ? "angry" : t < S("D3") ? "skeptical"
    : t < S("P6") ? "tired" : t < S("A5") ? "angry" : t < S("P7") ? "tired" : "tired";
  const aidenExpr: ExprName = stare ? "grin" : t < S("P3") ? "grin" : t < S("A2") ? "neutral" : t < S("P6") ? "grin"
    : t < S("A5") ? "shocked" : t < S("P7") ? "awkward" : t < S("A6a") ? "smile" : "grin";
  const devExpr: ExprName = stare ? "blank" : t < FREEZE1[0] ? "smile" : t < S("A4a") ? "shocked" : t < S("P6") ? "tired"
    : t < S("D4") ? "neutral" : t < S("T3") ? "smug" : t < S("V2") ? "laugh" : t < S("P7") ? "smile" : "neutral";
  const theoExpr: ExprName = stare ? "blank" : t < S("T1") - 0.3 ? "neutral" : t < FREEZE1[0] ? "smile" : t < S("T2") ? "shocked"
    : t < S("P5b") ? "skeptical" : t < S("D4") ? "neutral" : t < S("V2") ? "laugh" : t < S("P7") ? "smile" : "neutral";
  const veroExpr: ExprName = stare ? "blank" : t < S("V1") - 0.3 ? "content" : t < FREEZE1[0] ? "smile" : t < VLAUGH[0] ? "shocked"
    : t < S("P5b") ? "laugh" : t < S("V2") ? "smile" : t < S("P7") ? "content" : "neutral";
  const look = (lens: boolean): [number, number] => (stare || lens ? [0, 0] : LISTEN);
  const floatT = (t0: number, len = 1.6) => (in_(t, t0, t0 + len) ? (t - t0) / len : undefined);

  const ps: Participant[] = [];
  if (inCall("Priya")) ps.push({
    spec: PRIYA, expr: priyaExpr, talk: speaking("priya", f), blink: blink(1), look: look(false),
    gesture: in_(t, S("D2a") + 0.2, S("P5a") - 0.1) ? "facepalm" : "desk",
  });
  if (inCall("Aiden")) {
    const lt = floatT(S("A6b") + 0.1);
    ps.push({
      spec: AIDEN, expr: aidenExpr, talk: speaking("aiden", f), blink: blink(2), look: look(false),
      gesture: in_(t, S("A2") + 0.1, E("A2") + 0.5) ? "thumbsUp" : "desk",
      reaction: lt !== undefined || t >= FINAL ? "laugh" : undefined, reactionT: t >= FINAL ? 0.35 : lt,
    });
  }
  if (inCall("Veronica")) {
    const lt = floatT(VLAUGH[0] + 0.1);
    ps.push({
      spec: VERONICA, expr: veroExpr, talk: speaking("veronica", f), blink: blink(3), muted: muted("veronica", t), look: look(false),
      bob: in_(t, ...VLAUGH) && !still ? laughBob(f, 2) : 0,
      reaction: lt !== undefined ? "laugh" : undefined, reactionT: lt,
    });
  }
  if (inCall("Dev")) ps.push({
    spec: DEV, expr: devExpr, talk: speaking("dev", f), blink: blink(4), muted: muted("dev", t),
    look: in_(t, S("D3") - 0.2, E("D3") + 0.4) ? [0.15, 0.6] : look(in_(t, S("D4") - 0.3, E("D4") + 0.3)),
    bob: in_(t, S("T3"), S("V2")) && !still ? laughBob(f, 1) : 0,
  });
  if (inCall("Theo")) ps.push({
    spec: THEO, expr: theoExpr, talk: speaking("theo", f), blink: blink(5), muted: muted("theo", t), look: look(false),
    bob: in_(t, S("D4") + 0.8, S("V2")) && !still ? laughBob(f, 3) : 0,
  });

  // ---- camera: speaker view on the current line's talker when that line is a speaker-view line, else the grid
  const idx = (n: string) => ps.findIndex((p) => p.spec.id === n.toLowerCase());
  const line = lineAt(t);
  const curClip = [...CLIPS].reverse().find((c) => t >= c.at - 0.05);
  const curGroup = curClip ? GROUPS.find((g) => g.includes(curClip.id))! : undefined;
  const speakerView = t < FINAL - 0.4 && !in_(t, ...FREEZE1) && !in_(t, ...VLAUGH) && !!curGroup && SPEAKER_VIEW.has(curGroup[0]);
  const talker = CLIPS.find((c) => t >= c.at && t < c.end + 0.15)?.who;
  const active = speakerView ? idx(curClip!.who) : talker ? idx(talker) : undefined;
  const mm = Math.floor((42 * 60 + 13 + t) / 60), ss = Math.floor(42 * 60 + 13 + t) % 60;

  // ---- caption
  const shown = line && t < FINAL ? line.words.filter(([s]) => t >= s).map(([, w]) => w) : [];
  const capFont = v ? 52 : 46, capMax = v ? 22 : 40;
  const capLines: string[] = [];
  shown.forEach((w) => { const last = capLines[capLines.length - 1]; if (!last || (last + " " + w).length > capMax) capLines.push(w); else capLines[capLines.length - 1] = last + " " + w; });
  // vertical: subtitles sit in the lower part of the big speaker tile (never over the small tiles); grid: above the toolbar
  const capY = v ? (speakerView ? 760 : 1640) - (capLines.length - 1) * (capFont + 14) : H - 110 - 40 - capLines.length * (capFont + 12);

  // ---- "X joined" toast
  const toast = JOINS.filter(([s]) => t >= s && t < s + 1.0).pop();
  const black = tReal >= CUE.duration_s - 0.12;   // hard cut to black on the last frames

  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} xmlns="http://www.w3.org/2000/svg">
      <VideoCallScreen participants={ps} aspect={aspect} layout={speakerView ? "speaker" : "grid"} activeSpeaker={active}
        title="Q4 launch sync" clock={`00:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`} />
      {toast && (
        <g opacity={Math.min(1, (t - toast[0]) * 6, (toast[0] + 1.0 - t) * 4)}>
          <rect x={W / 2 - (v ? 200 : 170)} y={v ? 130 : 80} width={v ? 400 : 340} height={v ? 64 : 52} rx={32} fill="#2B2F38" stroke="#3DBE62" strokeWidth={3} />
          <text x={W / 2} y={v ? 173 : 114} textAnchor="middle" fontFamily="Helvetica, Arial" fontSize={v ? 32 : 26} fill="#FFFFFF">{toast[1]} joined</text>
        </g>
      )}
      {capLines.length > 0 && line && (
        <g>
          <rect x={v ? 40 : W / 2 - 700} y={capY - capFont - 30} width={v ? W - 80 : 1400} height={capLines.length * (capFont + 14) + 70} rx={20} fill="#000" opacity={0.78} />
          <text x={W / 2} y={capY - capFont / 2 - 10} textAnchor="middle" fontFamily="Helvetica, Arial" fontWeight={700} fontSize={capFont * 0.6} fill={line.color}>{line.who.toUpperCase()}</text>
          {capLines.map((l, i) => (
            <text key={i} x={W / 2} y={capY + 14 + i * (capFont + 14)} textAnchor="middle" fontFamily="Helvetica, Arial" fontWeight={700} fontSize={capFont} fill="#FFFFFF">{l}</text>
          ))}
        </g>
      )}
      {black && <rect width={W} height={H} fill="#000" />}
    </svg>
  );
};
