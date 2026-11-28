import React from "react";
import { CharTurnaround, CharExpressions, CharPoseSheet } from "./sheets";
import { DEV } from "./dev";
import { DEV_POSES } from "./devPoses";

export const DevTurnaround: React.FC = () => <CharTurnaround spec={DEV} name="DEV" />;
export const DevExpressions: React.FC = () => <CharExpressions spec={DEV} name="DEV" />;
export const DevPoseSheet: React.FC<{ joints?: boolean }> = ({ joints }) => <CharPoseSheet spec={DEV} name="DEV" poses={DEV_POSES} joints={joints} />;
