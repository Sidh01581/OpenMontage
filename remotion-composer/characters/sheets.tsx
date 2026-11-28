import React from "react";
import { Human, HumanHeadOnly, HumanSpec, rigHuman, EXPRESSIONS, ExprName, groundOf, INK } from "./human";
import { PoseEntry } from "./poses";

type SheetProps = { spec: HumanSpec; name: string };

const FONT = "Helvetica, Arial, sans-serif";
const BG = "#F3EEE4";

const Page: React.FC<{ title: string; sub: string; children: React.ReactNode }> = ({ title, sub, children }) => (
  <svg width={1920} height={1080} viewBox="0 0 1920 1080" xmlns="http://www.w3.org/2000/svg">
    <rect width={1920} height={1080} fill={BG} />
    <text x={60} y={78} fontFamily={FONT} fontSize={44} fontWeight={700} fill={INK}>{title}</text>
    <text x={60} y={118} fontFamily={FONT} fontSize={24} fill="#6B6358">{sub}</text>
    {children}
  </svg>
);

// Turnaround: front, 3/4 and side, both directions, with proportion guides.
export const CharTurnaround: React.FC<SheetProps> = ({ spec, name }) => {
  const GROUND = groundOf(spec);
  const s = 1.15, base = 960; // hip y so feet sit on the base line
  const hipY = base - GROUND * s;
  const guides: [string, number][] = [["head top", -382], ["eyes", -274], ["shoulders", -160], ["hips", 0], ["knees", 82], ["ground", GROUND]];
  const views: { label: string; view: "front" | "tq" | "side"; facing: "right" | "left" }[] = [
    { label: "SIDE  (left)", view: "side", facing: "left" },
    { label: "3/4  (left)", view: "tq", facing: "left" },
    { label: "FRONT", view: "front", facing: "right" },
    { label: "3/4  (right)", view: "tq", facing: "right" },
    { label: "SIDE  (right)", view: "side", facing: "right" },
  ];
  return (
    <Page title={`${name} — turnaround`} sub="One rig, three views. Left-facing views are exact mirrors. Head ≈ 1/3 of height.">
      {guides.map(([n, yy]) => (
        <g key={n}>
          <line x1={60} y1={hipY + yy * s} x2={1860} y2={hipY + yy * s} stroke="#D3C8B8" strokeWidth={2} strokeDasharray="10 8" />
          <text x={1860} y={hipY + yy * s - 8} textAnchor="end" fontFamily={FONT} fontSize={18} fill="#A2978A">{n}</text>
        </g>
      ))}
      {views.map((v, i) => {
        const x = 230 + i * 365;
        const a: [number, number] = v.view === "front" ? [-8, 6] : [6, 8];
        const b: [number, number] = v.view === "front" ? [8, -6] : [-4, 10];
        return (
          <g key={i}>
            <Human spec={spec} x={x} y={hipY} s={s} facing={v.facing} expr="neutral" look={v.view === "front" ? [0, 0] : [0.4, 0]}
              pose={{ view: v.view, armA: { fk: a }, armB: { fk: b }, legA: v.view === "front" ? [2, 0] : [3, -2], legB: v.view === "front" ? [-2, 0] : [-5, -2] }} />
            <text x={x} y={1030} textAnchor="middle" fontFamily={FONT} fontSize={24} fontWeight={700} fill={INK}>{v.label}</text>
          </g>
        );
      })}
    </Page>
  );
};

// Expressions: every expression in 3/4 and front.
export const CharExpressions: React.FC<SheetProps> = ({ spec, name }) => {
  const names = Object.keys(EXPRESSIONS) as ExprName[];
  return (
    <Page title={`${name} — expressions`} sub="Built from real facial muscle combinations: real smiles lift the cheeks, anger furrows and narrows, sadness lifts the inner brows, doubt raises one brow.">
      {names.map((n, i) => {
        const col = i % 6, row = Math.floor(i / 6);
        const x = 190 + col * 305, y = 250 + row * 290;
        return (
          <g key={n}>
            <g transform={`translate(${x - 50} ${y}) scale(0.72)`}><HumanHeadOnly spec={spec} view="tq" expr={n} look={[0.35, 0]} /></g>
            <g transform={`translate(${x + 82} ${y + 40}) scale(0.42)`}><HumanHeadOnly spec={spec} view="front" expr={n} look={[0, 0]} /></g>
            <text x={x} y={y + 116} textAnchor="middle" fontFamily={FONT} fontSize={24} fontWeight={700} fill={INK}>{n}</text>
          </g>
        );
      })}
    </Page>
  );
};

// Poses: every named pose with its automatic QA result.
export const CharPoseSheet: React.FC<SheetProps & { poses: Record<string, PoseEntry>; joints?: boolean }> = ({ spec, name, poses, joints = false }) => {
  const GROUND = groundOf(spec);
  const entries = Object.entries(poses);
  const s = 0.5;
  return (
    <Page title={`${name} — pose library`} sub={`${entries.length} poses built from real body-language cues. Green = passed the automatic pose check (attached joints, elbows/knees in range, hands reach targets).`}>
      {entries.map(([name, e], i) => {
        const col = i % 10, row = Math.floor(i / 10);
        const cx = 112 + col * 188, base = 500 + row * 450;
        const hipY = e.seated ? base - 112 * s : base - GROUND * s;
        const issues = rigHuman(spec, e.pose).issues;
        const ok = issues.length === 0;
        return (
          <g key={name}>
            <rect x={cx - 90} y={base - 340} width={180} height={420} rx={14} fill="#FBF8F2" stroke={ok ? "#5BAF6A" : "#E0533D"} strokeWidth={4} />
            {e.seated && <rect x={cx - 64 * s} y={hipY + 6 * s} width={120 * s} height={(112 - 6) * s} rx={6} fill="#B9A9C9" stroke={INK} strokeWidth={3} />}
            {e.desk && <rect x={cx + 50 * s} y={hipY - 96 * s} width={120 * s} height={16} rx={4} fill="#A0784F" stroke={INK} strokeWidth={3} />}
            <Human spec={spec} x={cx - 10} y={hipY} s={s} pose={e.pose} expr={e.expr} look={e.look} blink={e.blink} showJoints={joints} />
            <text x={cx} y={base + 40} textAnchor="middle" fontFamily={FONT} fontSize={19} fontWeight={700} fill={INK}>{name}</text>
            <text x={cx} y={base + 64} textAnchor="middle" fontFamily={FONT} fontSize={14} fill={ok ? "#3E8A4C" : "#C2412E"}>{ok ? "✓ " + e.note : "⚠ " + issues[0]}</text>
          </g>
        );
      })}
    </Page>
  );
};

