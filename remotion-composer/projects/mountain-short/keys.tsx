import React from "react";
import { Landscape, PAL, Vignette, Grain, W, H, blendPal } from "./world";
import { Climber, ClimberFace, Traveler, TravelerFace, ClimberProfile, TravelerProfile, POSE } from "./characters";

const Svg: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} xmlns="http://www.w3.org/2000/svg" style={{ display: "block" }}>{children}</svg>
);
export const KeyMountain: React.FC<{ frame: number }> = ({ frame }) => (
  <Svg>
    <Landscape pal={PAL.dawn} cam={{ x: 540, y: 1000, z: 1.05 }} frame={frame} sunX={180} sunY={900}>
      <path d="M300,1720 C360,1660 520,1640 640,1670 C700,1690 720,1720 740,1760 L280,1760 Z" fill={PAL.dawn.ridge} />
      <Climber x={500} y={1500} s={0.42} pose={POSE.lookUp} frame={frame} sil={0.82} rim={PAL.dawn.rim} />
    </Landscape>
    <Vignette k={0.5} /><Grain frame={frame} />
  </Svg>
);
export const KeyClimber: React.FC<{ frame: number }> = ({ frame }) => {
  const pal = PAL.doubt;
  return (
    <Svg>
      <Landscape pal={pal} cam={{ x: 520, y: 760, z: 1.3 }} frame={frame} fg={false} mistY={1000} sunX={760} sunY={760} />
      <rect width={W} height={H} fill="#000" opacity={0.15} />
      <ClimberProfile x={430} y={1160} s={1.5} frame={frame} tilt={-14} rim={pal.rim} breath={0.7} />
      <Vignette k={0.6} /><Grain frame={frame} />
    </Svg>
  );
};
export const KeyTraveler: React.FC<{ frame: number }> = ({ frame }) => {
  const pal = blendPal("doubt", "warming", 0.5);
  return (
    <Svg>
      <Landscape pal={pal} cam={{ x: 600, y: 900, z: 1.2 }} frame={frame} fg={false} sunX={820} sunY={700} />
      <rect width={W} height={H} fill="#000" opacity={0.12} />
      <TravelerProfile x={640} y={1040} s={1.45} frame={frame} point={1} rim={pal.rim} />
      <Vignette k={0.55} /><Grain frame={frame} />
    </Svg>
  );
};
export const KeyTravelerWide: React.FC<{ frame: number }> = ({ frame }) => {
  const pal = blendPal("doubt", "warming", 0.4);
  return (
    <Svg>
      <Landscape pal={pal} cam={{ x: 560, y: 1300, z: 1.6 }} frame={frame}>
        <Climber x={430} y={1560} s={0.9} pose={POSE.sit} frame={frame} sil={0.45} rim={pal.rim} />
        <Traveler x={700} y={1580} s={0.95} flip frame={frame} point={1} sil={0.45} rim={pal.rim} />
      </Landscape>
      <Vignette k={0.5} /><Grain frame={frame} />
    </Svg>
  );
};
