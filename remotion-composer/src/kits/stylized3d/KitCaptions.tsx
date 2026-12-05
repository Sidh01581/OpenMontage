import React from "react";
import { AbsoluteFill, Audio, interpolate, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { loadSpaceGrotesk } from "../../lib/localFonts";

// Stylized3D room kit — the approved TOMORROW caption style (see kits/stylized3d_room/STYLE_GUIDE.md).
// White Space Grotesk 500 on a dark rounded box, lower third, 0.15 s fade in/out. Sizes scale with the frame
// (46 px at 720p and at 1080p the box keeps the same proportion because fontSize is given relative to height).
// cues: [{start, end, text}] in seconds — produced by kits/stylized3d_room/audio/compose.py (captions.json).
const { fontFamily } = loadSpaceGrotesk(["500"]);
export type Cue = { start: number; end: number; text: string };

export const CAPTION_STYLE = {
  fontSizeOfHeight: 46 / 720,         // 46 px at 720p, 69 px at 1080p
  color: "#F4EFE6",
  box: "rgba(0,0,0,0.78)",
  border: "1px solid rgba(255,255,255,0.16)",
  radius: 12,
  paddingBottomPct: "7%",             // lower third; move the subject up in frame instead of moving captions
  maxWidth: "80%",
  maxWordsPerCue: 7,
};

export const KitCaptions: React.FC<{ cues: Cue[]; position?: "bottom" | "top" }> = ({ cues, position = "bottom" }) => {
  const f = useCurrentFrame(); const { fps, height } = useVideoConfig(); const t = f / fps;
  // back-to-back cues (gap < 0.12 s) switch instantly: no fade-out/fade-in dip, so no faint half-visible captions between phrases
  let i = cues.findIndex((x) => t >= x.start && t < x.end);
  if (i < 0) {   // inside a tiny gap between two touching cues: keep showing the previous one
    i = cues.findIndex((x, k) => k + 1 < cues.length && t >= x.end && t < cues[k + 1].start && cues[k + 1].start - x.end < 0.12);
  }
  if (i < 0) return null;
  const c = cues[i];
  const joinPrev = i > 0 && c.start - cues[i - 1].end < 0.12;
  // full opacity within 2 frames; no fade-out at all (a faint half-visible box is never shown)
  const o = joinPrev ? 1 : interpolate(t, [c.start, c.start + 0.08], [0.35, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const s = height / 720;
  return (
    <AbsoluteFill style={{ justifyContent: position === "bottom" ? "flex-end" : "flex-start", alignItems: "center",
      paddingBottom: position === "bottom" ? CAPTION_STYLE.paddingBottomPct : 0, paddingTop: position === "top" ? "6%" : 0 }}>
      <div style={{ opacity: o, fontFamily: `${fontFamily}, 'Helvetica Neue', sans-serif`, fontWeight: 500,
        fontSize: Math.round(CAPTION_STYLE.fontSizeOfHeight * height), color: CAPTION_STYLE.color,
        background: CAPTION_STYLE.box, border: CAPTION_STYLE.border, borderRadius: CAPTION_STYLE.radius * s,
        padding: `${8 * s}px ${22 * s}px ${10 * s}px`, backdropFilter: "blur(2px)",
        WebkitTextStroke: "1px rgba(0,0,0,0.55)", textShadow: "0 2px 6px rgba(0,0,0,0.9)",
        letterSpacing: 0.5, textAlign: "center", maxWidth: CAPTION_STYLE.maxWidth }}>{c.text}</div>
    </AbsoluteFill>
  );
};

// Full-frame film wrapper: Blender shots video + optional fade + captions + mixed audio.
export const KitFilm: React.FC<{ video: string; audio: string; cues: Cue[]; fadeIn?: number; fadeOut?: number; children?: React.ReactNode }> =
  ({ video, audio, cues, fadeIn = 0.75, fadeOut = 1.5, children }) => {
  const f = useCurrentFrame(); const { fps, durationInFrames } = useVideoConfig();
  const fade = Math.min(interpolate(f, [0, fadeIn * fps], [0, 1], { extrapolateRight: "clamp" }),
                        interpolate(f, [durationInFrames - fadeOut * fps, durationInFrames - 1], [1, 0], { extrapolateLeft: "clamp" }));
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ opacity: fade }}><OffthreadVideo muted src={staticFile(video)} style={{ width: "100%", height: "100%" }} /></AbsoluteFill>
      {children}
      <KitCaptions cues={cues} />
      <Audio src={staticFile(audio)} />
    </AbsoluteFill>
  );
};
