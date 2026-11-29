import React from "react";
import { VideoCallScreen, Participant } from "../../sets/videocall";
import { PRIYA } from "../../characters/priya";
import { AIDEN } from "../../characters/aiden";
import { VERONICA } from "../../characters/veronica";
import { DEV } from "../../characters/dev";
import { THEO } from "../../characters/theo";
import { GameScreen } from "./game";

// SCREEN SHARE. character_design sheet: the new call states, built only from the shared library + game.tsx.
export const STATES = ["share", "struggle", "frozen_game", "muted_laugh", "vero_frozen", "cams_off"] as const;
const L: [number, number] = [0, -0.25];
const base = (o: Partial<Record<string, Partial<Participant>>> = {}): Participant[] => [
  { spec: PRIYA, expr: "skeptical", look: L, ...o.priya },
  { spec: AIDEN, expr: "grin", look: L, ...o.aiden },
  { spec: VERONICA, expr: "smile", muted: true, look: L, ...o.veronica },
  { spec: DEV, expr: "smile", muted: true, look: L, ...o.dev },
  { spec: THEO, expr: "smile", muted: true, look: L, ...o.theo },
];
const LABEL: Record<string, string> = {
  share: "Screen share: game fills the screen", struggle: "Aiden struggling (leans in, panic)", frozen_game: "Game frozen: Not Responding",
  muted_laugh: "Dev + Theo laugh on mute", vero_frozen: "Veronica: 'my internet—' (frozen)", cams_off: "'Dev?' 'Theo?' cameras off",
};
export const DesignState: React.FC<{ id: (typeof STATES)[number]; frame: number }> = ({ id, frame }) => {
  const GW = 1200, f = frame;
  const game = (o: Partial<React.ComponentProps<typeof GameScreen>> = {}) => <GameScreen GW={GW} t={4 + f / 30} {...o} />;
  const s = {
    share: [base({ priya: { expr: "skeptical" }, aiden: { expr: "grin" } }), game()],
    struggle: [base({ aiden: { expr: "panic", zoom: 1.18, look: [0.3, -0.3] }, priya: { expr: "skeptical" }, dev: { expr: "shocked" }, theo: { expr: "shocked" }, veronica: { expr: "shocked" } }), game({ cursor: [GW - 34, 22], xHover: true, click: 0.4 })],
    frozen_game: [base({ aiden: { expr: "awkward" }, priya: { expr: "skeptical" } }), game({ frozenAt: 4, cursor: [GW - 30, 22] })],
    muted_laugh: [base({ priya: { expr: "angry" }, aiden: { expr: "awkward" }, dev: { expr: "laugh", bob: -4 }, theo: { expr: "laugh", bob: 4 }, veronica: { expr: "awkward" } }), game({ frozenAt: 4 })],
    vero_frozen: [base({ priya: { expr: "skeptical" }, aiden: { expr: "grin" }, veronica: { expr: "panic", muted: false, frozen: true }, dev: { expr: "laugh" }, theo: { expr: "laugh" } }), game({ frozenAt: 4 })],
    cams_off: [base({ priya: { expr: "tired" }, aiden: { expr: "awkward" }, dev: { cameraOff: true }, theo: { cameraOff: true } }).filter((p) => p.spec.id !== "veronica"), game()],
  }[id] as [Participant[], React.ReactNode];
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <VideoCallScreen participants={s[0]} aspect="9:16" layout="grid" activeSpeaker={id === "struggle" ? 1 : undefined} title="Q4 report review" clock="00:17:12"
        share={{ by: "Aiden", content: s[1], ratio: GW / 900 }} />
      <rect x={30} y={1600} width={1020} height={100} rx={18} fill="#000" opacity={0.75} />
      <text x={540} y={1666} textAnchor="middle" fontFamily="Helvetica, Arial" fontWeight={800} fontSize={44} fill="#FFF">{LABEL[id]}</text>
    </svg>
  );
};
