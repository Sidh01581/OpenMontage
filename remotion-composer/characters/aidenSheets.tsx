import React from "react";
import { CharTurnaround, CharExpressions, CharPoseSheet } from "./sheets";
import { AIDEN } from "./aiden";
import { AIDEN_POSES } from "./aidenPoses";

export const AidenTurnaround: React.FC = () => <CharTurnaround spec={AIDEN} name="AIDEN" />;
export const AidenExpressions: React.FC = () => <CharExpressions spec={AIDEN} name="AIDEN" />;
export const AidenPoseSheet: React.FC<{ joints?: boolean }> = ({ joints }) => <CharPoseSheet spec={AIDEN} name="AIDEN" poses={AIDEN_POSES} joints={joints} />;
