import React from "react";
import { CharTurnaround, CharExpressions, CharPoseSheet } from "./sheets";
import { PRIYA } from "./priya";
import { PRIYA_POSES } from "./priyaPoses";

export const PriyaTurnaround: React.FC = () => <CharTurnaround spec={PRIYA} name="PRIYA" />;
export const PriyaExpressions: React.FC = () => <CharExpressions spec={PRIYA} name="PRIYA" />;
export const PriyaPoseSheet: React.FC<{ joints?: boolean }> = ({ joints }) => <CharPoseSheet spec={PRIYA} name="PRIYA" poses={PRIYA_POSES} joints={joints} />;
