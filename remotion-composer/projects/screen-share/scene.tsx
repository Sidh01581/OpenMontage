import React from "react";
import { VideoCallScreen, Participant } from "../../sets/videocall";
import { ExprName } from "../../characters/human";
import { PRIYA } from "../../characters/priya";
import { AIDEN } from "../../characters/aiden";
import { VERONICA } from "../../characters/veronica";
import { DEV } from "../../characters/dev";
import { THEO } from "../../characters/theo";
import MOUTH from "./mouth_env.json";
import { GameScreen } from "./game";

// SCREEN SHARE. — Aiden shares his screen; it's a game. Pure SVG: frame in, picture out.
// Every beat is anchored to the voice clips of the chosen cue (vo_clips_<cue>.json from build_track.py) and the
// cue's beats (share_on, clicks, freeze, …). Beats whose clips aren't in the cue (sample) never fire.
export const FPS = 30;
type Clip = { id: string; who: string; at: number; end: number; words: [number, string][] };
export type Cue = { duration_s: number; beats: Record<string, number | number[]> };

const COLOR: Record<string, string> = { priya: "#5FC9B8", aiden: "#7FA8F0", dev: "#7FE08A", theo: "#FFC93C", veronica: "#D9A6FF" };
const GROUPS = [["P1"], ["D1"], ["T1"], ["V1"], ["P2"], ["A1"], ["P3a", "P3b"], ["A2"], ["A3a", "A3b"], ["A4"], ["P4a", "P4b"], ["A5"],
  ["D2"], ["T2"], ["A6"], ["V2a", "V2b"], ["P5a"], ["P5b"]];
const MUFFLED = new Set(["D2", "T2"]);   // said on mute: viewers hear it muffled, the call doesn't
const NEVER = 1e9;

const mouthEnv = (id: string, f: number) => {
  const e = (MOUTH as Record<string, number[]>)[id];
  if (!e) return 0;
  const at = (k: number) => (k >= 0 && k < e.length ? e[k] : 0);
  return at(f - 1) * 0.25 + at(f) * 0.5 + at(f + 1) * 0.25;
};
const blinkAt = (f: number, seed: number) => (f + seed * 37) % 96 < 4;
const laughBob = (f: number, seed: number) => Math.round(Math.sin((f + seed * 5) * 1.1) * 5);
const in_ = (t: number, a: number, b: number) => t >= a && t < b;

export const ShareFrame: React.FC<{ frame: number; aspect?: "16:9" | "9:16"; clips: Clip[]; cue: Cue }> = ({ frame, aspect = "9:16", clips, cue }) => {
  const C = Object.fromEntries(clips.map((c) => [c.id, c])) as Record<string, Clip>;
  const S = (id: string) => C[id]?.at ?? NEVER;
  const E = (id: string) => C[id]?.end ?? NEVER;
  const B = (k: string) => (typeof cue.beats[k] === "number" ? (cue.beats[k] as number) : NEVER);
  const t = frame / FPS;
  const f = frame;
  const [W, H] = aspect === "16:9" ? [1920, 1080] : [1080, 1920];
  const v = aspect === "9:16";

  const JOIN = (cue.beats.joins as number[]) ?? [-1, -1, -1, -1, -1];
  const NAMES = ["Priya", "Aiden", "Veronica", "Dev", "Theo"];
  const veroGone = B("vero_left");
  const inCall = (n: string) => t >= JOIN[NAMES.indexOf(n)] && !(n === "Veronica" && t >= veroGone);

  const share = B("share_on"), clicks = B("clicks"), freeze = B("freeze"), unfreeze = B("unfreeze");
  const sharing = t >= share;
  const gameFrozen = t >= freeze && t < unfreeze;
  const laughOn = B("laugh_on");                          // Dev + Theo mute themselves and crack up
  const LISTEN: [number, number] = sharing ? [0, -0.25] : [0.1, 0.15]; // during the share everyone looks up at the screen

  const speaking = (who: string) => {
    const c = clips.find((c) => c.who === who && f >= c.at * FPS - 1 && f < c.end * FPS + 2);
    return c ? mouthEnv(c.id, Math.round(f - c.at * FPS)) : 0;
  };
  // Dev/Theo/Veronica: unmuted only around their (unmuffled) lines; muffled lines are said on mute
  const OWN: Record<string, string[]> = { dev: ["D1"], theo: ["T1"], veronica: ["V1", "V2a", "V2b"] };
  const muted = (who: string) => !OWN[who].some((id) => in_(t, S(id) - 0.25, E(id) + 0.35));

  // ---- acting (anchored to clips / beats)
  const priyaExpr: ExprName = t < share + 0.5 ? "smile" : t < E("A4") + 0.3 ? "skeptical" : t < E("P4b") ? "shocked"
    : t < S("A6") ? "angry" : t < veroGone ? "skeptical" : "tired";
  // confused + struggling (not having fun): shocked -> panic while clicking -> confused on "why isn't this closing?" -> sheepish
  const aidenExpr: ExprName = t < S("P3a") ? "grin" : t < E("P3b") ? "shocked" : in_(t, S("A3a"), E("A3b") + 0.2) ? "skeptical"
    : t < freeze ? "panic" : t < S("P4a") ? "awkward"
    : t < S("A5") ? "shocked" : t < S("A6") ? "awkward" : t < veroGone ? "grin" : "awkward";
  const devExpr: ExprName = t < share + 0.8 ? "smile" : t < laughOn ? "shocked" : t < veroGone ? "laugh" : "shocked";
  const theoExpr: ExprName = t < share + 0.8 ? "smile" : t < laughOn ? "shocked" : t < veroGone ? "laugh" : "shocked";
  const veroExpr: ExprName = t < share + 0.8 ? "smile" : t < laughOn ? "shocked" : t < S("A6") ? "awkward" : "panic";

  const ps: Participant[] = [];
  if (inCall("Priya")) ps.push({ spec: PRIYA, expr: priyaExpr, talk: speaking("priya"), blink: blinkAt(f, 1), look: LISTEN });
  const struggling = in_(t, clicks, freeze);   // leans in to his screen, jittery, eyes darting
  if (inCall("Aiden")) ps.push({
    spec: AIDEN, expr: aidenExpr, talk: speaking("aiden"), blink: !struggling && blinkAt(f, 2),
    look: struggling ? [Math.sin(t * 9) * 0.4, -0.3] : LISTEN,
    zoom: struggling ? 1 + 0.18 * Math.min(1, (t - clicks) / 0.4) : t >= freeze && t < freeze + 0.4 ? 1.18 - 0.18 * (t - freeze) / 0.4 : 1,
    bob: struggling ? Math.round(Math.sin(f * 2.1) * 3) : 0,
  });
  if (inCall("Veronica")) ps.push({
    spec: VERONICA, expr: veroExpr, talk: speaking("veronica"), blink: blinkAt(f, 3), muted: muted("veronica"), look: LISTEN,
    frozen: in_(t, B("vero_freeze"), veroGone),
  });
  if (inCall("Dev")) ps.push({
    spec: DEV, expr: devExpr, talk: MUFFLED.has("D2") && in_(t, S("D2"), E("D2")) ? speaking("dev") : speaking("dev"), blink: blinkAt(f, 4),
    muted: muted("dev"), look: LISTEN, bob: in_(t, laughOn, veroGone) ? laughBob(f, 1) : 0, cameraOff: t >= B("dev_off"),
  });
  if (inCall("Theo")) ps.push({
    spec: THEO, expr: theoExpr, talk: speaking("theo"), blink: blinkAt(f, 5), muted: muted("theo"), look: LISTEN,
    bob: in_(t, laughOn, veroGone) ? laughBob(f, 3) : 0, cameraOff: t >= B("theo_off"),
  });

  // ---- layout: speaker view on the talker before the share; share layout while sharing
  const idx = (n: string) => ps.findIndex((p) => p.spec.id === n);
  const talker = clips.find((c) => t >= c.at && t < c.end + 0.15)?.who;
  const lastClip = [...clips].reverse().find((c) => t >= c.at - 0.05);
  const active = talker ? idx(talker) : !sharing && lastClip ? idx(lastClip.who) : undefined;
  const mm = Math.floor((17 * 60 + 2 + t) / 60), ss = Math.floor(17 * 60 + 2 + t) % 60;

  // ---- shared screen content: the game window + Aiden's cursor (4:3 in the vertical Short so the game is bigger)
  const GW = v ? 1200 : 1600;
  // game clock: runs from the share, holds while frozen, resumes from the frozen frame after "Theo?"
  const gt = t < unfreeze ? t - share + 3 : freeze - share + 3 + (t - unfreeze);
  const drive = t >= unfreeze + 0.4 ? Math.min(1, ((t - unfreeze - 0.4) / 1.2) ** 2) : 0;
  let cursor: [number, number] | undefined, click = 0, xHover = false;
  if (t >= clicks) {
    const k = t - clicks;
    const X = GW - 30; // the window's close button
    const path: [number, number][] = [[GW * 0.55, 520], [X - 10, 24], [GW * 0.75, 300], [X - 4, 20], [GW * 0.4, 160], [X - 8, 26], [X, 22]];
    const seg = Math.min(path.length - 1.001, k / 0.32);
    const a = path[Math.floor(seg)], b = path[Math.min(path.length - 1, Math.floor(seg) + 1)], u = seg % 1;
    const e = u * u * (3 - 2 * u);
    cursor = t >= freeze ? [X, 22] : [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e];
    click = t < freeze ? ((k % 0.22) / 0.22) : 0;
    xHover = cursor[0] > GW - 60 && cursor[1] < 44;
  }
  const shareContent = sharing ? <GameScreen GW={GW} t={gt} drive={drive} frozenAt={gameFrozen ? freeze - share + 3 : undefined} cursor={cursor} click={click} xHover={xHover} /> : undefined;

  // ---- captions (word by word; muffled lines tagged "(muted)")
  const lines = GROUPS.filter((g) => C[g[0]]).map((g) => ({
    id: g[0], who: C[g[0]].who, from: S(g[0]), to: E(g[g.length - 1]), words: g.flatMap((id) => C[id].words),
  }));
  const li = lines.findIndex((l, k) => t >= l.from && t < Math.min(l.to + 0.6, lines[k + 1]?.from ?? NEVER));
  const line = li >= 0 ? lines[li] : undefined;
  const shown = line ? line.words.filter(([s]) => t >= s).map(([, w]) => w) : [];
  const capFont = v ? 50 : 44, capMax = v ? 24 : 42;
  const capLines: string[] = [];
  shown.forEach((w) => { const last = capLines[capLines.length - 1]; if (!last || (last + " " + w).length > capMax) capLines.push(w); else capLines[capLines.length - 1] = last + " " + w; });
  const capBase = v ? (sharing ? 380 : 760) : sharing ? 260 : H - 150;
  const capY = capBase - (capLines.length - 1) * (capFont + 14);

  // ---- toasts
  const toastAt: [number, string][] = [...JOIN.map((j, i) => [j, `${NAMES[i]} joined`] as [number, string]),
    [share, "Aiden started screen sharing"], [veroGone, "Veronica left the meeting"]];
  const toast = toastAt.filter(([s]) => s >= 0 && t >= s && t < s + 1.4).pop();
  const black = t >= cue.duration_s - 0.12;

  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} xmlns="http://www.w3.org/2000/svg">
      <VideoCallScreen participants={ps} aspect={aspect} layout={sharing ? "grid" : "speaker"} activeSpeaker={active}
        title="Q4 report review" clock={`00:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`}
        share={shareContent ? { by: "Aiden", content: shareContent, ratio: GW / 900 } : undefined} />
      {toast && (
        <g opacity={Math.min(1, (t - toast[0]) * 6, (toast[0] + 1.4 - t) * 4)}>
          <rect x={W / 2 - (v ? 300 : 260)} y={v ? 130 : 80} width={v ? 600 : 520} height={v ? 64 : 52} rx={32} fill="#2B2F38" stroke="#3DBE62" strokeWidth={3} />
          <text x={W / 2} y={v ? 173 : 114} textAnchor="middle" fontFamily="Helvetica, Arial" fontSize={v ? 32 : 26} fill="#FFFFFF">{toast[1]}</text>
        </g>
      )}
      {capLines.length > 0 && line && (
        <g>
          <rect x={v ? 40 : W / 2 - 700} y={capY - capFont - 30} width={v ? W - 80 : 1400} height={capLines.length * (capFont + 14) + 70} rx={20} fill="#000" opacity={0.8} />
          <text x={W / 2} y={capY - capFont / 2 - 10} textAnchor="middle" fontFamily="Helvetica, Arial" fontWeight={700} fontSize={capFont * 0.6} fill={COLOR[line.who]}>
            {line.who.toUpperCase()}{MUFFLED.has(line.id) ? "  (MUTED)" : ""}</text>
          {capLines.map((l, i) => (
            <text key={i} x={W / 2} y={capY + 14 + i * (capFont + 14)} textAnchor="middle" fontFamily="Helvetica, Arial" fontWeight={700} fontSize={capFont} fill={MUFFLED.has(line.id) ? "#C9CCD4" : "#FFFFFF"} fontStyle={MUFFLED.has(line.id) ? "italic" : "normal"}>{l}</text>
          ))}
        </g>
      )}
      {black && <rect width={W} height={H} fill="#000" />}
    </svg>
  );
};
