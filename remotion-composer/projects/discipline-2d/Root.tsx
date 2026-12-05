import React from "react";
import { AbsoluteFill, Audio, Composition, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import { loadSpaceGrotesk } from "../../src/lib/localFonts";
import { KitCaptions, Cue } from "../../src/kits/stylized3d/KitCaptions";
import CAPS from "./captions.json";

// DISCIPLINE BEATS MOTIVATION — 2D section that follows the finished TOMORROW opener.
// Stock (Pixabay, graded cool -> warm) + motion graphics + kit captions + mix.wav. All times in seconds (section time).
const FPS = 24;
const END = 246.8;
const { fontFamily } = loadSpaceGrotesk(["500", "700"]);
const FONT = `${fontFamily}, 'Helvetica Neue', sans-serif`;
const C = { text: "#F4EFE6", dim: "rgba(244,239,230,0.55)", gold: "#F2B45A", blue: "#8FB3FF", red: "#E0695A", coolBg: "#0b1220", warmBg: "#1b120b" };
const XF = 0.4;   // dissolve length between shots

const useT = () => useCurrentFrame() / FPS;
const ramp = (t: number, a: number, b: number, from = 0, to = 1) =>
  interpolate(t, [a, b], [from, to], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
const appear = (t: number, at: number, d = 0.6) => ramp(t, at, at + d);

// ------------------------------------------------------------------ building blocks
const Grade: React.FC<{ tone: "cool" | "warm" }> = ({ tone }) => (
  <>
    <AbsoluteFill style={{ background: tone === "cool" ? "rgba(40,80,160,0.22)" : "rgba(255,150,60,0.16)", mixBlendMode: "soft-light" }} />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(0,0,0,0.55) 100%)" }} />
  </>
);

const Stock: React.FC<{ name: string; dur: number; tone: "cool" | "warm"; from?: number; rate?: number; dim?: number; push?: number }> =
  ({ name, dur, tone, from = 0, rate = 1, dim = 0, push = 0.07 }) => {
  const t = useT();
  const s = 1 + push * (t / dur);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <OffthreadVideo muted src={staticFile(`stock/${name}.mp4`)} startFrom={Math.round(from * FPS)} playbackRate={rate}
        style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${s})`,
          filter: tone === "cool" ? "saturate(0.75) brightness(0.82) contrast(1.05)" : "saturate(0.95) brightness(0.92) contrast(1.04)" }} />
      <Grade tone={tone} />
      {dim > 0 && <AbsoluteFill style={{ background: `rgba(0,0,0,${dim})` }} />}
    </AbsoluteFill>
  );
};

const Bg: React.FC<{ tone: "cool" | "warm" }> = ({ tone }) => {
  const t = useT();
  const g = tone === "cool" ? ["#16233a", C.coolBg] : ["#3a2412", C.warmBg];
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at ${50 + 4 * Math.sin(t * 0.2)}% 38%, ${g[0]} 0%, ${g[1]} 70%)` }} />
  );
};

const Title: React.FC<{ text: string; at?: number; size?: number; top?: string; color?: string; weight?: number; sub?: string }> =
  ({ text, at = 0.2, size = 104, top = "36%", color = C.text, weight = 700, sub }) => {
  const t = useT(); const o = appear(t, at, 0.7);
  return (
    <div style={{ position: "absolute", top, left: 0, right: 0, textAlign: "center", opacity: o, transform: `translateY(${(1 - o) * 24}px)` }}>
      <div style={{ fontFamily: FONT, fontWeight: weight, fontSize: size, color, letterSpacing: 2, textShadow: "0 4px 24px rgba(0,0,0,0.7)" }}>{text}</div>
      {sub && <div style={{ fontFamily: FONT, fontWeight: 500, fontSize: size * 0.32, color: C.dim, marginTop: 14, letterSpacing: 4 }}>{sub}</div>}
    </div>
  );
};

const Credit: React.FC<{ text: string; at?: number }> = ({ text, at = 0.5 }) => {
  const t = useT();
  return <div style={{ position: "absolute", top: 46, right: 60, opacity: appear(t, at) * 0.85, fontFamily: FONT, fontWeight: 500, fontSize: 26, color: C.dim,
    background: "rgba(0,0,0,0.45)", padding: "6px 14px", borderRadius: 8 }}>Source: {text}</div>;
};

const Tick: React.FC<{ size: number; color?: string; p?: number }> = ({ size, color = C.gold, p = 1 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40">
    <path d="M8 21 L17 30 L33 11" fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={40} strokeDashoffset={40 * (1 - p)} />
  </svg>
);

// simple line icons (no logos)
const S = { fill: "none", stroke: C.text, strokeWidth: 5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const Icon: React.FC<{ kind: string; size?: number }> = ({ kind, size = 150 }) => {
  const icons: Record<string, React.ReactNode> = {
    play: <><rect x="14" y="26" width="92" height="68" rx="12" {...S} /><path d="M50 44 L74 60 L50 76 Z" {...S} /></>,
    clock: <><circle cx="60" cy="64" r="40" {...S} /><path d="M60 64 L60 40 M60 64 L60 88" {...S} /><path d="M26 30 L38 20 M94 30 L82 20" {...S} /></>,
    shoe: <><path d="M14 80 L14 52 Q30 50 44 40 L58 56 Q80 60 102 66 Q108 72 106 82 Z" {...S} /><path d="M14 88 L106 88" {...S} /><path d="M46 50 L52 56 M52 46 L58 52" {...S} /></>,
    list: <><rect x="24" y="14" width="72" height="92" rx="8" {...S} /><path d="M38 40 L44 46 L54 34 M62 42 L84 42 M38 64 L54 64 M62 64 L84 64 M38 86 L54 86 M62 86 L84 86" {...S} /></>,
    door: <><rect x="34" y="12" width="52" height="96" rx="4" {...S} /><circle cx="76" cy="62" r="3" {...S} /><path d="M6 108 L114 108" {...S} /></>,
    clothes: <><path d="M30 30 L48 20 Q60 30 72 20 L90 30 L100 50 L86 56 L86 98 L34 98 L34 56 L20 50 Z" {...S} /></>,
    book: <><path d="M14 30 Q36 22 60 32 Q84 22 106 30 L106 92 Q84 84 60 94 Q36 84 14 92 Z M60 32 L60 94" {...S} /></>,
    phone: <><rect x="38" y="12" width="44" height="96" rx="8" {...S} /><path d="M54 96 L66 96" {...S} /></>,
  };
  return <svg width={size} height={size} viewBox="0 0 120 120">{icons[kind]}</svg>;
};

const Card: React.FC<{ at: number; children: React.ReactNode; w?: number; h?: number; label?: string; t: number }> = ({ at, children, w = 300, h = 300, label, t }) => {
  const o = appear(t, at, 0.5);
  return (
    <div style={{ width: w, height: h, borderRadius: 24, background: "rgba(255,255,255,0.06)", border: "2px solid rgba(255,255,255,0.14)", display: "flex",
      flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16, opacity: o, transform: `translateY(${(1 - o) * 30}px) scale(${0.94 + 0.06 * o})` }}>
      {children}
      {label && <div style={{ fontFamily: FONT, fontWeight: 500, fontSize: 32, color: C.text, letterSpacing: 1 }}>{label}</div>}
    </div>
  );
};

const Row: React.FC<{ children: React.ReactNode; top?: string; gap?: number }> = ({ children, top = "22%", gap = 48 }) => (
  <div style={{ position: "absolute", top, left: 0, right: 0, display: "flex", justifyContent: "center", gap }}>{children}</div>
);

// ------------------------------------------------------------------ motion graphics
const Wave: React.FC<{ dur: number; decay?: boolean; label?: string }> = ({ dur, decay = false, label = "motivation" }) => {
  const t = useT();
  const draw = ramp(t, 0.1, 2.2);
  const pts: string[] = [];
  for (let i = 0; i <= 200; i++) {
    const x = i / 200; const X = 120 + x * 1680;
    let a = 150 * (decay ? Math.max(0.04, 1 - ramp(t, 0.5, dur - 1.0) * x * 1.6) : 1);
    const Y = 470 - a * Math.sin(x * Math.PI * 4 + t * 0.6);
    pts.push(`${i ? "L" : "M"}${X.toFixed(1)} ${Y.toFixed(1)}`);
  }
  return (
    <AbsoluteFill>
      <Bg tone="cool" />
      <svg width={1920} height={1080} style={{ position: "absolute" }}>
        <path d="M120 470 L1800 470" stroke="rgba(255,255,255,0.12)" strokeWidth={2} strokeDasharray="8 10" />
        <path d={pts.join(" ")} fill="none" stroke={C.blue} strokeWidth={7} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} />
      </svg>
      <div style={{ position: "absolute", left: 130, top: 230, fontFamily: FONT, fontWeight: 500, fontSize: 40, color: C.blue, opacity: appear(t, 0.6), letterSpacing: 3 }}>{label.toUpperCase()}</div>
      <div style={{ position: "absolute", left: 130, top: 690, fontFamily: FONT, fontWeight: 500, fontSize: 30, color: C.dim, opacity: appear(t, 1.2), letterSpacing: 3 }}>TIME →</div>
    </AbsoluteFill>
  );
};

const ThreeMoments: React.FC = () => {
  const t = useT();
  const Big = ({ s }: { s: string }) => <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 64, color: C.text }}>{s}</div>;
  return (
    <AbsoluteFill>
      <Bg tone="cool" />
      <Row top="27%" gap={70}>
        <Card t={t} at={0.6} label="a great video"><Icon kind="play" /></Card>
        <Card t={t} at={2.9} label="a new year"><div style={{ width: 150, height: 150, borderRadius: 14, border: `5px solid ${C.text}`, overflow: "hidden" }}>
          <div style={{ background: C.red, height: 46 }} /><div style={{ textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 60, color: C.text, marginTop: 8 }}>JAN 1</div></div></Card>
        <Card t={t} at={4.6} label="a fresh Monday"><Big s="MON" /></Card>
      </Row>
    </AbsoluteFill>
  );
};

const MoodSystem: React.FC = () => {
  const t = useT(); const strike = ramp(t, 0.9, 1.5);
  return (
    <AbsoluteFill>
      <Bg tone="warm" />
      <div style={{ position: "absolute", top: "24%", left: 0, right: 0, display: "flex", justifyContent: "center", gap: 160, alignItems: "center" }}>
        <div style={{ position: "relative", fontFamily: FONT, fontWeight: 700, fontSize: 120, color: C.dim, opacity: appear(t, 0.1) }}>
          MOOD<div style={{ position: "absolute", left: -10, top: "52%", height: 10, width: `${strike * 105}%`, background: C.red, borderRadius: 5 }} />
        </div>
        <div style={{ textAlign: "center", opacity: appear(t, 1.6) }}>
          <div style={{ display: "flex", gap: 14, justifyContent: "center", marginBottom: 18 }}>
            {[0, 1, 2].map((i) => <div key={i} style={{ width: 70, height: 70, borderRadius: 12, background: C.gold, opacity: appear(t, 1.8 + i * 0.3, 0.4),
              transform: `translateY(${(1 - appear(t, 1.8 + i * 0.3, 0.4)) * -40}px)` }} />)}
          </div>
          <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 120, color: C.gold }}>SYSTEM</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const FeelVsTime: React.FC = () => {
  const t = useT(); const a = appear(t, 0.3), b = appear(t, 2.6);
  const pts = Array.from({ length: 80 }, (_, i) => `${i ? "L" : "M"}${60 + i * 7} ${150 - 70 * Math.sin(i / 6 + t * 1.2) * Math.cos(i / 17)}`).join(" ");
  const ang = 180 + 6 * 30; // 5:30 -> minute hand at 180deg, hour hand between 5 and 6
  return (
    <AbsoluteFill>
      <Bg tone="warm" />
      <div style={{ position: "absolute", top: "14%", left: 0, right: 0, display: "flex", justifyContent: "center", gap: 120 }}>
        <div style={{ width: 640, textAlign: "center", opacity: a }}>
          <svg width={640} height={300}><path d={pts} fill="none" stroke={C.blue} strokeWidth={6} strokeLinecap="round" /></svg>
          <div style={{ fontFamily: FONT, fontWeight: 500, fontSize: 48, color: C.blue }}>"How do I feel today?"</div>
          <div style={{ fontFamily: FONT, fontSize: 30, color: C.dim, marginTop: 10, letterSpacing: 4 }}>A MOOD</div>
        </div>
        <div style={{ width: 640, textAlign: "center", opacity: b }}>
          <svg width={300} height={300} viewBox="0 0 300 300">
            <circle cx="150" cy="150" r="120" fill="none" stroke={C.gold} strokeWidth={8} />
            {Array.from({ length: 12 }, (_, i) => <line key={i} x1="150" y1="40" x2="150" y2="56" stroke={C.gold} strokeWidth={6} transform={`rotate(${i * 30} 150 150)`} />)}
            <line x1="150" y1="150" x2="150" y2="62" stroke={C.text} strokeWidth={8} strokeLinecap="round" transform={`rotate(180 150 150)`} />
            <line x1="150" y1="150" x2="150" y2="90" stroke={C.text} strokeWidth={10} strokeLinecap="round" transform={`rotate(${165} 150 150)`} />
            <circle cx="150" cy="150" r="9" fill={C.text} />
          </svg>
          <div style={{ fontFamily: FONT, fontWeight: 500, fontSize: 48, color: C.gold }}>"What time is it?"</div>
          <div style={{ fontFamily: FONT, fontSize: 30, color: C.dim, marginTop: 10, letterSpacing: 4 }}>A SYSTEM</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const ThreeTiles: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT();
  return (
    <AbsoluteFill>
      <Stock name="alarm" dur={dur} tone="warm" from={4} dim={0.5} />
      <Row top="25%" gap={60}>
        <Card t={t} at={0.4} label="time: set"><Icon kind="clock" /></Card>
        <Card t={t} at={2.3} label="shoes: by the door"><Icon kind="shoe" /></Card>
        <Card t={t} at={4.1} label="plan: written"><Icon kind="list" /></Card>
      </Row>
    </AbsoluteFill>
  );
};

const HabitsText: React.FC = () => {
  const t = useT();
  return (
    <AbsoluteFill>
      <Bg tone="warm" />
      <Title text="Self-control research" at={0.4} size={60} top="22%" color={C.dim} weight={500} />
      <div style={{ position: "absolute", top: "38%", left: 0, right: 0, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 120, letterSpacing: 2 }}>
        <span style={{ color: C.gold, opacity: appear(t, 4.2) }}>Habits</span>
        <span style={{ color: C.text, opacity: appear(t, 6.0) }}>{"  >  "}</span>
        <span style={{ color: C.dim, opacity: appear(t, 6.0), textDecoration: t > 7 ? "line-through" : "none" }}>willpower</span>
      </div>
      <Credit text="Galla & Duckworth (2015)" at={0.8} />
    </AbsoluteFill>
  );
};

const MonthGrid: React.FC<{ fill: (d: number) => number; title: string; tone: string; glow?: number }> = ({ fill, title, tone, glow = 0 }) => (
  <div style={{ padding: 28, borderRadius: 22, background: "rgba(255,255,255,0.05)", border: `2px solid ${glow ? C.gold : "rgba(255,255,255,0.14)"}`,
    boxShadow: glow ? `0 0 ${40 * glow}px rgba(242,180,90,${0.45 * glow})` : "none" }}>
    <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 34, color: tone, textAlign: "center", marginBottom: 16, letterSpacing: 3 }}>{title}</div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 74px)", gap: 8 }}>
      {Array.from({ length: 30 }, (_, d) => (
        <div key={d} style={{ width: 74, height: 62, borderRadius: 8, background: "rgba(255,255,255,0.07)", position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <span style={{ position: "absolute", top: 3, left: 6, fontFamily: FONT, fontSize: 15, color: C.dim }}>{d + 1}</span>
          {fill(d) > 0 && <Tick size={48} p={fill(d)} />}
        </div>
      ))}
    </div>
  </div>
);

const TwoCalendars: React.FC = () => {
  const t = useT();
  const gaps = new Set([9, 20]);
  const fill = (d: number) => (gaps.has(d) ? 0 : ramp(t, 4.4 + d * 0.13, 4.4 + d * 0.13 + 0.35));
  const emptyPulse = t > 8.8 && t < 11 ? 0.5 + 0.5 * Math.sin((t - 8.8) * 5) : 0;
  return (
    <AbsoluteFill>
      <Bg tone="warm" />
      <Title text="SAME GOAL · SAME MONTH" at={0.3} size={46} top="7%" color={C.dim} weight={500} />
      <div style={{ position: "absolute", top: "16%", left: 0, right: 0, display: "flex", justifyContent: "center", gap: 90, opacity: appear(t, 0.2) }}>
        <MonthGrid fill={fill} title="CALENDAR A" tone={C.gold} glow={ramp(t, 15.5, 16.5)} />
        <div style={{ opacity: 1 - 0.4 * emptyPulse }}><MonthGrid fill={() => 0} title="CALENDAR B" tone={C.dim} /></div>
      </div>
    </AbsoluteFill>
  );
};

const SixtySix: React.FC = () => {
  const t = useT();
  const n = Math.round(ramp(t, 0.6, 7.2, 0, 66));
  const bar = appear(t, 9.1, 0.8);
  return (
    <AbsoluteFill>
      <Bg tone="warm" />
      <div style={{ position: "absolute", top: "9%", left: 0, right: 0, display: "flex", justifyContent: "center", alignItems: "center", gap: 80 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(11, 48px)", gap: 7 }}>
          {Array.from({ length: 66 }, (_, i) => <div key={i} style={{ width: 48, height: 48, borderRadius: 7, background: i < n ? C.gold : "rgba(255,255,255,0.08)", opacity: i < n ? 0.9 : 1 }} />)}
        </div>
        <div style={{ fontFamily: FONT, color: C.text, textAlign: "left" }}>
          <div style={{ fontWeight: 700, fontSize: 150, lineHeight: 1 }}>{n}</div>
          <div style={{ fontWeight: 500, fontSize: 44, color: C.gold }}>days, on average</div>
          <div style={{ fontWeight: 500, fontSize: 30, color: C.dim, marginTop: 8 }}>for a daily habit to feel automatic</div>
        </div>
      </div>
      <div style={{ position: "absolute", top: "62%", left: 300, right: 300, opacity: bar }}>
        <div style={{ height: 8, borderRadius: 4, background: `linear-gradient(90deg, ${C.gold}, rgba(242,180,90,0.1))`, width: `${bar * 100}%` }} />
        <div style={{ display: "flex", justifyContent: "space-between", fontFamily: FONT, fontSize: 34, color: C.text, marginTop: 14 }}>
          <span>18 days</span><span style={{ color: C.gold }}>66</span><span style={{ color: C.dim }}>far longer →</span>
        </div>
      </div>
      <Credit text="Lally et al. (2010), University College London" at={0.6} />
    </AbsoluteFill>
  );
};

const MissedDay: React.FC = () => {
  const t = useT();
  return (
    <AbsoluteFill>
      <Bg tone="warm" />
      <div style={{ position: "absolute", top: "30%", left: 0, right: 0, display: "flex", justifyContent: "center", gap: 12 }}>
        {Array.from({ length: 14 }, (_, i) => {
          const miss = i === 6; const p = miss ? 0 : ramp(t, 0.3 + i * 0.18, 0.6 + i * 0.18);
          return <div key={i} style={{ width: 92, height: 92, borderRadius: 12, background: "rgba(255,255,255,0.07)", display: "flex", alignItems: "center", justifyContent: "center",
            border: miss ? `3px dashed ${C.dim}` : "none" }}>{p > 0 && <Tick size={66} p={p} />}</div>;
        })}
      </div>
      <Title text="One missed day isn't the end." at={2.6} size={60} top="52%" color={C.text} weight={500} />
    </AbsoluteFill>
  );
};

const StepHead: React.FC<{ n: string; title: string; tone?: "warm" | "cool" }> = ({ n, title }) => {
  const t = useT(); const o = appear(t, 0.1, 0.6);
  return (
    <div style={{ position: "absolute", top: "12%", left: 0, right: 0, display: "flex", justifyContent: "center", alignItems: "center", gap: 36, opacity: o, transform: `translateY(${(1 - o) * 20}px)` }}>
      <div style={{ width: 150, height: 150, borderRadius: 75, background: C.gold, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT, fontWeight: 700, fontSize: 96, color: C.warmBg }}>{n}</div>
      <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 92, color: C.text, letterSpacing: 2 }}>{title}</div>
    </div>
  );
};

const Chip: React.FC<{ at: number; text: string }> = ({ at, text }) => {
  const t = useT(); const o = appear(t, at, 0.45);
  return <div style={{ opacity: o, transform: `scale(${0.9 + 0.1 * o})`, fontFamily: FONT, fontWeight: 700, fontSize: 56, color: C.warmBg, background: C.gold, padding: "18px 38px", borderRadius: 60 }}>{text}</div>;
};

const Step1: React.FC = () => (
  <AbsoluteFill><Bg tone="warm" /><StepHead n="1" title="START TINY" />
    <Row top="45%" gap={40}><Chip at={3.4} text="1 push-up" /><Chip at={4.5} text="2 pages" /><Chip at={5.4} text="5 minutes" /></Row></AbsoluteFill>
);

const Step2: React.FC = () => {
  const t = useT(); const o = appear(t, 3.2, 0.7);
  return (
    <AbsoluteFill><Bg tone="warm" /><StepHead n="2" title="SAME TIME, EVERY DAY" />
      <div style={{ position: "absolute", top: "42%", left: 0, right: 0, display: "flex", justifyContent: "center", opacity: o, transform: `translateY(${(1 - o) * 24}px)` }}>
        <div style={{ display: "flex", gap: 30, alignItems: "center", fontFamily: FONT, fontSize: 56, color: C.text, background: "rgba(255,255,255,0.07)", border: "2px solid rgba(255,255,255,0.16)", borderRadius: 24, padding: "30px 50px" }}>
          <span>At <b style={{ color: C.gold }}>5:30</b>, before coffee</span><span style={{ color: C.gold, fontSize: 64 }}>→</span><span><b>I walk.</b></span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Step3: React.FC = () => {
  const t = useT(); const away = ramp(t, 9.4, 10.4);
  return (
    <AbsoluteFill><Bg tone="warm" /><StepHead n="3" title="REMOVE FRICTION" />
      <Row top="38%" gap={44}>
        <Card t={t} at={2.8} w={300} h={300} label="shoes by the door"><Icon kind="door" /></Card>
        <Card t={t} at={4.7} w={300} h={300} label="clothes laid out"><Icon kind="clothes" /></Card>
        <Card t={t} at={6.6} w={300} h={300} label="book on the pillow"><Icon kind="book" /></Card>
        <div style={{ transform: `translateX(${away * 700}px)`, opacity: 1 - away }}><Card t={t} at={8.4} w={300} h={300} label="phone: other room"><Icon kind="phone" /></Card></div>
      </Row>
    </AbsoluteFill>
  );
};

const Step4: React.FC = () => {
  const t = useT();
  return (
    <AbsoluteFill><Bg tone="warm" /><StepHead n="4" title="TRACK IT" />
      <div style={{ position: "absolute", top: "37%", left: 0, right: 0, display: "flex", justifyContent: "center", opacity: appear(t, 1.8) }}>
        <MonthGrid fill={(d) => (d < 21 ? ramp(t, 2.4 + d * 0.22, 2.7 + d * 0.22) : 0)} title="THIS MONTH" tone={C.gold} />
      </div>
    </AbsoluteFill>
  );
};

const Chain: React.FC = () => {
  const t = useT(); const N = 18;
  return (
    <AbsoluteFill><Bg tone="warm" />
      <div style={{ position: "absolute", top: "30%", left: 0, right: 0, display: "flex", justifyContent: "center", gap: 0, alignItems: "center" }}>
        {Array.from({ length: N }, (_, i) => {
          const p = i === N - 1 ? ramp(t, 3.0, 3.6) : ramp(t, 4.8 + i * 0.2, 5.1 + i * 0.2) * (i < N - 1 ? 1 : 0);
          const filled = i === N - 1 ? p : p;
          return <React.Fragment key={i}>
            {i > 0 && <div style={{ width: 14, height: 6, background: filled > 0.5 ? C.gold : "rgba(255,255,255,0.15)" }} />}
            <div style={{ width: 80, height: 80, borderRadius: 12, background: "rgba(255,255,255,0.07)", border: i === N - 1 && p < 0.5 ? `3px dashed ${C.dim}` : "none",
              display: "flex", alignItems: "center", justifyContent: "center" }}>{filled > 0 && <Tick size={58} p={filled} />}</div>
          </React.Fragment>;
        })}
      </div>
      <Title text="proof that you can do this" at={2.2} size={58} top="50%" color={C.text} weight={500} />
    </AbsoluteFill>
  );
};

const Recap: React.FC = () => {
  const t = useT();
  const items = [["1", "Start tiny", 0.5], ["2", "Same time", 1.5], ["3", "Remove friction", 2.4], ["4", "Track it", 3.1]] as const;
  return (
    <AbsoluteFill><Bg tone="warm" />
      <Row top="30%" gap={36}>
        {items.map(([n, s, at]) => (
          <Card key={n} t={t} at={at} w={360} h={260}>
            <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 90, color: C.gold }}>{n}</div>
            <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 44, color: C.text }}>{s}</div>
          </Card>
        ))}
      </Row>
    </AbsoluteFill>
  );
};

const Callback: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <OffthreadVideo muted src={staticFile("callback.mp4")} style={{ width: "100%", height: "100%", transform: `scale(${1 + 0.03 * t / dur})` }} />
    </AbsoluteFill>
  );
};

const EndCard: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT();
  const l1 = Math.min(appear(t, 0.5), 1 - ramp(t, 3.6, 4.1));
  const l2 = Math.min(appear(t, 4.3), 1 - ramp(t, 8.0, 8.5));
  const l3 = appear(t, 8.9, 0.8);
  const line = (o: number, s: React.ReactNode, size = 84) => (
    <div style={{ position: "absolute", top: "33%", left: 0, right: 0, textAlign: "center", opacity: o, transform: `translateY(${(1 - o) * 18}px)`, fontFamily: FONT, fontWeight: 700, fontSize: size, color: C.text, textShadow: "0 4px 30px rgba(0,0,0,0.8)" }}>{s}</div>
  );
  return (
    <AbsoluteFill>
      <Stock name="sunrise" dur={dur} tone="warm" rate={0.95} push={0.05} />
      {line(l1, <>Motivation fades. <span style={{ color: C.gold }}>Discipline stays.</span></>)}
      {line(l2, <>Tomorrow isn't the enemy.<br /><span style={{ color: C.gold }}>A promise with no plan is.</span></>)}
      {line(l3, <>Don't wait for tomorrow.<br /><span style={{ color: C.gold }}>Start today.</span></>, 104)}
    </AbsoluteFill>
  );
};

const FadeBlack: React.FC<{ start: number; end: number }> = ({ start, end }) => {
  const t = useT(); return <AbsoluteFill style={{ background: "#000", opacity: ramp(t, start, end) * 0.9 }} />;
};
const Consistent: React.FC = () => {
  const t = useT();
  return <><Bg tone="warm" /><div style={{ position: "absolute", top: "33%", left: 0, right: 0, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 120 }}>
    <span style={{ color: C.gold, opacity: appear(t, 1.8) }}>CONSISTENT</span><span style={{ color: C.text, opacity: appear(t, 1.8) }}>{" > "}</span>
    <span style={{ color: C.dim, opacity: appear(t, 0.3) }}>PERFECT</span></div></>;
};

// ------------------------------------------------------------------ shot list (section time, seconds) — cut points sit in the pauses between narration lines
type Shot = { a: number; b: number; el: (dur: number) => React.ReactNode };
const T = (text: string, at = 0.3, size = 96) => <Title text={text} at={at} size={size} top="34%" />;
const SHOTS: Shot[] = [
  { a: 0.0, b: 4.2, el: (d) => <><Stock name="rain" dur={d} tone="cool" />{T("WAITING TO FEEL READY", 1.0)}</> },
  { a: 4.2, b: 7.0, el: (d) => <><Stock name="candle" dur={d} tone="cool" from={2} />{T("MOTIVATION IS A FEELING", 0.5, 88)}</> },
  { a: 7.0, b: 10.7, el: (d) => <Wave dur={d} /> },
  { a: 10.7, b: 17.2, el: () => <ThreeMoments /> },
  { a: 17.2, b: 20.6, el: (d) => <Stock name="sparkler" dur={d} tone="cool" from={4} /> },
  { a: 20.6, b: 25.0, el: (d) => <><Stock name="rain" dur={d} tone="cool" from={9} dim={0.15} />
      <Title text="busy" at={0.6} size={70} top="24%" color={C.dim} weight={500} /><Title text="tired" at={1.6} size={70} top="36%" color={C.dim} weight={500} /><Title text="cold" at={2.6} size={70} top="48%" color={C.dim} weight={500} /></> },
  { a: 25.0, b: 29.0, el: (d) => <Stock name="embers" dur={d} tone="cool" from={2} /> },
  { a: 29.0, b: 35.8, el: (d) => <Wave dur={d} decay /> },
  { a: 35.8, b: 42.0, el: (d) => <Stock name="road" dur={d} tone="cool" from={3} /> },
  { a: 42.0, b: 47.9, el: (d) => <><Stock name="candle_low" dur={d} tone="cool" from={6} /><FadeBlack start={d - 1.6} end={d} /></> },
  { a: 47.9, b: 50.7, el: (d) => <><Stock name="sunrise" dur={d} tone="warm" />{T("DISCIPLINE", 0.4, 130)}</> },
  { a: 50.7, b: 53.9, el: () => <MoodSystem /> },
  { a: 53.9, b: 59.3, el: () => <FeelVsTime /> },
  { a: 59.3, b: 64.6, el: (d) => <Stock name="writing" dur={d} tone="warm" from={1} /> },
  { a: 64.6, b: 70.9, el: (d) => <ThreeTiles dur={d} /> },
  { a: 70.9, b: 76.0, el: (d) => <Stock name="coffee" dur={d} tone="warm" from={1} /> },
  { a: 76.0, b: 88.7, el: () => <HabitsText /> },
  { a: 88.7, b: 94.0, el: (d) => <Stock name="dominoes" dur={d} tone="warm" rate={0.9} /> },
  { a: 94.0, b: 113.9, el: () => <TwoCalendars /> },
  { a: 113.9, b: 116.9, el: (d) => <Stock name="hourglass" dur={d} tone="warm" from={3} /> },
  { a: 116.9, b: 129.9, el: () => <SixtySix /> },
  { a: 129.9, b: 133.7, el: () => <MissedDay /> },
  { a: 133.7, b: 138.2, el: () => <Consistent /> },
  { a: 138.2, b: 142.5, el: (d) => <><Stock name="mountain" dur={d} tone="warm" from={2} /><Title text="MAKE IT EASY" at={1.6} size={110} top="30%" sub="4 STEPS" /></> },
  { a: 142.5, b: 153.0, el: () => <Step1 /> },
  { a: 153.0, b: 162.4, el: (d) => <><Stock name="plant" dur={d} tone="warm" from={2} /><Title text="show up" at={1.0} size={80} top="16%" color={C.gold} /></> },
  { a: 162.4, b: 170.3, el: () => <Step2 /> },
  { a: 170.3, b: 180.5, el: (d) => <Stock name="alarm" dur={d} tone="warm" from={14} /> },
  { a: 180.5, b: 191.1, el: () => <Step3 /> },
  { a: 191.1, b: 201.3, el: (d) => <Stock name="shoes" dur={d} tone="warm" rate={0.95} /> },
  { a: 201.3, b: 209.9, el: () => <Step4 /> },
  { a: 209.9, b: 220.0, el: () => <Chain /> },
  { a: 220.0, b: 224.8, el: () => <Recap /> },
  { a: 224.8, b: 233.5, el: (d) => <Callback dur={d} /> },
  { a: 233.5, b: END, el: (d) => <EndCard dur={d} /> },
];

const Section: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS;
  const fade = Math.min(ramp(t, 0.5, 1.2), 1 - ramp(t, END - 1.5, END - 0.05));
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ opacity: fade }}>
        {SHOTS.map((s, i) => {
          const from = Math.round(s.a * FPS); const dur = Math.round((s.b - s.a + (i < SHOTS.length - 1 ? XF : 0)) * FPS);
          return (
            <Sequence key={i} from={from} durationInFrames={dur}>
              <Dissolve first={i === 0}>{s.el(s.b - s.a)}</Dissolve>
            </Sequence>
          );
        })}
      </AbsoluteFill>
      <KitCaptions cues={CAPS.cues as Cue[]} />
      <Audio src={staticFile("mix.wav")} />
    </AbsoluteFill>
  );
};

const Dissolve: React.FC<{ first: boolean; children: React.ReactNode }> = ({ first, children }) => {
  const t = useT();
  return <AbsoluteFill style={{ opacity: first ? 1 : ramp(t, 0, XF) }}>{children}</AbsoluteFill>;
};

export const Root: React.FC = () => (
  <>
    <Composition id="DisciplineSection" component={Section} durationInFrames={Math.round(END * FPS)} fps={FPS} width={1920} height={1080} />
  </>
);
