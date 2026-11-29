import React from "react";
import { Audio, Composition, staticFile, useCurrentFrame } from "remotion";
import { ShareFrame, FPS, Cue } from "./scene";
import { DesignState, STATES } from "./designsheet";
import SAMPLE_CUE from "./cues/sample.json";
import SAMPLE_CLIPS from "./vo_clips_sample.json";
import FILM_CUE from "./cues/film.json";
import FILM_CLIPS from "./vo_clips_film.json";

// SCREEN SHARE. — audio: voices + SFX + diegetic game audio from projects/screen-share/assets/audio/build_track.py
// (render with --public-dir=projects/screen-share/public). Sample = Aiden's share -> game -> freeze (approval gate).
type P = { aspect: "9:16" | "16:9"; cue: Cue; clips: React.ComponentProps<typeof ShareFrame>["clips"]; audio: string };
const Film: React.FC<P> = ({ aspect, cue, clips, audio }) => (
  <>
    <ShareFrame frame={useCurrentFrame()} aspect={aspect} cue={cue} clips={clips} />
    <Audio src={staticFile(audio)} />
  </>
);
const sample = { cue: SAMPLE_CUE as Cue, clips: SAMPLE_CLIPS as P["clips"], audio: "sample_mix.wav" };
const film = { cue: FILM_CUE as Cue, clips: FILM_CLIPS as P["clips"], audio: "film_mix.wav" };
const FILM_FRAMES = Math.round(FILM_CUE.duration_s * FPS);

const Design: React.FC = () => { const f = useCurrentFrame(); return <DesignState id={STATES[Math.min(f, STATES.length - 1)]} frame={10} />; };
export const Root: React.FC = () => (
  <>
    <Composition id="Share-Design" component={Design} durationInFrames={STATES.length} fps={FPS} width={1080} height={1920} />
    <Composition id="Share-Short" component={Film} durationInFrames={FILM_FRAMES} fps={FPS} width={1080} height={1920} defaultProps={{ aspect: "9:16" as const, ...film }} />
    <Composition id="Share-Wide" component={Film} durationInFrames={FILM_FRAMES} fps={FPS} width={1920} height={1080} defaultProps={{ aspect: "16:9" as const, ...film }} />
    <Composition id="Share-Sample" component={Film} durationInFrames={Math.round(SAMPLE_CUE.duration_s * FPS)} fps={FPS} width={1080} height={1920}
      defaultProps={{ aspect: "9:16" as const, ...sample }} />
  </>
);
