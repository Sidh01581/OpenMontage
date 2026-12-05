import React from "react";
import { AbsoluteFill, Audio, Composition, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import { loadSpaceGrotesk } from "../../src/lib/localFonts";
import CAPS from "./captions.json";

// TOMORROW — Blender shots (public/shots.mp4) + narration/music mix (public/mix.wav) + burned word-timed captions.
// Build inputs: projects/tomorrow/scripts/build_compose.py; render with --public-dir=projects/tomorrow/public
const FPS = 24;
const { fontFamily } = loadSpaceGrotesk(["500"]);
type Cue = { start: number; end: number; text: string };

const Captions: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS;
  const c = (CAPS.cues as Cue[]).find((x) => t >= x.start && t < x.end);
  if (!c) return null;
  const o = Math.min(interpolate(t, [c.start, c.start + 0.15], [0, 1], { extrapolateRight: "clamp" }), interpolate(t, [c.end - 0.15, c.end], [1, 0], { extrapolateLeft: "clamp" }));
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: "7%" }}>
      <div style={{ opacity: o, fontFamily: `${fontFamily}, 'Helvetica Neue', sans-serif`, fontWeight: 500, fontSize: 46, color: "#F4EFE6",
        background: "rgba(0,0,0,0.78)", border: "1px solid rgba(255,255,255,0.16)", padding: "8px 22px 10px", borderRadius: 12, backdropFilter: "blur(2px)",
        WebkitTextStroke: "1px rgba(0,0,0,0.55)", textShadow: "0 2px 6px rgba(0,0,0,0.9)",
        letterSpacing: 0.5, textAlign: "center", maxWidth: "80%" }}>{c.text}</div>
    </AbsoluteFill>
  );
};

const Split: React.FC<{ main: string; planB: string }> = ({ main, planB }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [12, 60], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });   // slow dissolve
  const half: React.CSSProperties = { position: "absolute", top: 0, width: "50%", height: "100%", overflow: "hidden" };
  const vid: React.CSSProperties = { position: "absolute", top: 0, left: "-50%", width: "200%", height: "100%", objectFit: "cover" };
  return (
    <AbsoluteFill style={{ opacity: o }}>
      <div style={{ ...half, left: 0 }}><OffthreadVideo muted src={staticFile(main)} startFrom={Math.round(44.4 * FPS)} style={vid} /></div>
      <div style={{ ...half, left: "50%" }}><OffthreadVideo muted src={staticFile(planB)} style={vid} /></div>
      <div style={{ position: "absolute", left: "50%", top: 0, width: 3, height: "100%", background: "rgba(0,0,0,0.55)", transform: "translateX(-1px)" }} />
    </AbsoluteFill>
  );
};

const Film: React.FC<{ video: string }> = ({ video }) => {
  const f = useCurrentFrame(); const total = Math.round(CAPS.total * FPS);
  const fade = Math.min(interpolate(f, [0, 18], [0, 1], { extrapolateRight: "clamp" }), interpolate(f, [total - 36, total - 1], [1, 0], { extrapolateLeft: "clamp" }));
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ opacity: fade }}><OffthreadVideo muted src={staticFile(video)} style={{ width: "100%", height: "100%" }} /></AbsoluteFill>
      {/* "knowing what to do... and actually doing it": the ticked plan dissolves into a split, the untouched copy on the right */}
      <Sequence from={Math.round(44.4 * FPS)} durationInFrames={Math.round(6.2 * FPS)}>
        <Split main={video} planB={video.replace("shots_", "planB_")} />
      </Sequence>
      <Captions />
      <Audio src={staticFile("mix.wav")} />
    </AbsoluteFill>
  );
};

export const Root: React.FC = () => (
  <>
    <Composition id="Tomorrow-Draft" component={Film} durationInFrames={Math.round(CAPS.total * FPS)} fps={FPS} width={1280} height={720} defaultProps={{ video: "shots_draft.mp4" }} />
    <Composition id="Tomorrow" component={Film} durationInFrames={Math.round(CAPS.total * FPS)} fps={FPS} width={1920} height={1080} defaultProps={{ video: "shots_final.mp4" }} />
  </>
);
