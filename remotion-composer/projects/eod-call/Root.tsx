import React from "react";
import { Audio, Composition, staticFile, useCurrentFrame } from "remotion";
import { EodCallFrame, FPS, DURATION } from "./scene";

// Audio: mixed voices + SFX from projects/eod-call/assets/audio/build_track.py (render with --public-dir=projects/eod-call/public)
type P = { audio?: string };
const Vertical: React.FC<P> = ({ audio }) => (
  <>
    <EodCallFrame frame={useCurrentFrame()} aspect="9:16" />
    {audio && <Audio src={staticFile(audio)} />}
  </>
);
const Wide: React.FC<P> = ({ audio }) => (
  <>
    <EodCallFrame frame={useCurrentFrame()} aspect="16:9" />
    {audio && <Audio src={staticFile(audio)} />}
  </>
);

export const Root: React.FC = () => (
  <>
    <Composition id="EodCall-Short" component={Vertical} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} defaultProps={{ audio: "film_mix.wav" }} />
    <Composition id="EodCall-Wide" component={Wide} durationInFrames={DURATION} fps={FPS} width={1920} height={1080} defaultProps={{ audio: "film_mix.wav" }} />
  </>
);
