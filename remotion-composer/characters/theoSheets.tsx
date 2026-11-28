import React from "react";
import { CharTurnaround, CharExpressions, CharPoseSheet } from "./sheets";
import { THEO } from "./theo";
import { THEO_POSES } from "./theoPoses";

export const TheoTurnaround: React.FC = () => <CharTurnaround spec={THEO} name="THEO" />;
export const TheoExpressions: React.FC = () => <CharExpressions spec={THEO} name="THEO" />;
export const TheoPoseSheet: React.FC<{ joints?: boolean }> = ({ joints }) => <CharPoseSheet spec={THEO} name="THEO" poses={THEO_POSES} joints={joints} />;
