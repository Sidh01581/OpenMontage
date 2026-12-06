import React from "react";
import { Composition, useCurrentFrame } from "remotion";
import { KeyMountain, KeyClimber, KeyTraveler, KeyTravelerWide } from "./keys";
import { Film, FPS, END } from "./Film";
import { FilmTheo, CoverTheo } from "./FilmTheo";
import { TestFall, TestSit, TestTurn, TestView, CheckTraveler, CheckTurn } from "./v3";
import { FilmV3, CoverV3 } from "./FilmV3";
import { KeySlip, KeySit, KeyTurn, KeyViewpoint, KeyTraveler } from "./theoShots";

const F = (C: React.FC<{ frame: number }>) => () => <C frame={useCurrentFrame() + 30} />;
const L = (C: React.FC<{ frame: number }>) => () => <C frame={useCurrentFrame()} />;
export const Root: React.FC = () => (
  <>
    <Composition id="CheckTraveler" component={CheckTraveler} durationInFrames={120} fps={24} width={1080} height={1920} />
    <Composition id="CheckTurn" component={CheckTurn} durationInFrames={38} fps={24} width={1080} height={1920} />
    <Composition id="MountainV3" component={FilmV3} durationInFrames={Math.round(END * FPS)} fps={FPS} width={1080} height={1920} />
    <Composition id="CoverV3" component={CoverV3} durationInFrames={1} fps={24} width={1080} height={1920} />
    {([["V3Fall", TestFall], ["V3Sit", TestSit], ["V3Turn", TestTurn], ["V3View", TestView]] as [string, React.FC<{ frame: number }>][]).map(([id, C]) => (
      <Composition key={id} id={id} component={L(C)} durationInFrames={120} fps={24} width={1080} height={1920} />
    ))}
    <Composition id="CoverTheo" component={CoverTheo} durationInFrames={1} fps={24} width={1080} height={1920} />
    <Composition id="MountainTheo" component={FilmTheo} durationInFrames={Math.round(END * FPS)} fps={FPS} width={1080} height={1920} />
    {([["T2Slip", KeySlip], ["T2Sit", KeySit], ["T2Turn", KeyTurn], ["T2Viewpoint", KeyViewpoint], ["T2Traveler", KeyTraveler]] as [string, React.FC<{ frame: number }>][]).map(([id, C]) => (
      <Composition key={id} id={id} component={F(C)} durationInFrames={1} fps={24} width={1080} height={1920} />
    ))}
    <Composition id="Mountain" component={Film} durationInFrames={Math.round(END * FPS)} fps={FPS} width={1080} height={1920} />
    <Composition id="KeyMountain" component={F(KeyMountain)} durationInFrames={1} fps={24} width={1080} height={1920} />
    <Composition id="KeyClimber" component={F(KeyClimber)} durationInFrames={1} fps={24} width={1080} height={1920} />
    <Composition id="KeyTraveler" component={F(KeyTraveler)} durationInFrames={1} fps={24} width={1080} height={1920} />
    <Composition id="KeyTravelerWide" component={F(KeyTravelerWide)} durationInFrames={1} fps={24} width={1080} height={1920} />
  </>
);
