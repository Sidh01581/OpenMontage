import React from "react";
import { CharTurnaround, CharExpressions, CharPoseSheet } from "./sheets";
import { VERONICA } from "./veronica";
import { VERONICA_POSES } from "./veronicaPoses";

export const VeronicaTurnaround: React.FC = () => <CharTurnaround spec={VERONICA} name="VERONICA" />;
export const VeronicaExpressions: React.FC = () => <CharExpressions spec={VERONICA} name="VERONICA" />;
export const VeronicaPoseSheet: React.FC<{ joints?: boolean }> = ({ joints }) => <CharPoseSheet spec={VERONICA} name="VERONICA" poses={VERONICA_POSES} joints={joints} />;
