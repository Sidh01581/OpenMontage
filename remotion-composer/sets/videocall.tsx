import React from "react";
import { Human, HumanSpec, Pose, ExprName } from "../characters/human";
import { Plant, Books, FramedArt, Trophy, RingLight, Mug, OFFICE as O, INK } from "./office";

// WORK-FROM-HOME VIDEO CALL — a generic video-call app (no real brand). Each participant sits in their own
// home background. Tiles support joke states: muted, camera off, frozen, virtual background, tilted camera,
// hand raised, reactions and arm gestures. Layouts: "grid" or "speaker"; aspect "16:9" or "9:16".

export type Home = "bedroom" | "plants" | "pastel" | "gym" | "study";
export type Gesture = "desk" | "wave" | "thumbsUp" | "facepalm" | "coffee" | "headInHands";
export type Participant = {
  spec: HumanSpec;
  name?: string;               // label text (defaults to the character's name)
  home?: Home;                 // background (defaults per character)
  expr?: ExprName; talk?: number; look?: [number, number]; blink?: boolean;
  gesture?: Gesture;           // arm pose (default "desk")
  muted?: boolean;             // red slashed mic on the label
  cameraOff?: boolean;         // dark tile with initials
  frozen?: boolean;            // frozen frame + pixel blocks + "poor connection"
  virtualBg?: "beach" | "space";
  angle?: number;              // tilted camera (degrees)
  zoom?: number;               // camera too close (1 = normal)
  handRaised?: boolean;
  reaction?: "heart" | "thumbs" | "laugh";
  bob?: number;                // vertical body offset in tile px (laugh shakes, nods)
  tilt?: number;               // extra head/torso tilt in degrees
  reactionT?: number;          // 0..1 float-up progress of the reaction emoji (undefined = static)
};

export const DEFAULT_HOME: Record<string, Home> = { theo: "bedroom", dev: "plants", veronica: "pastel", aiden: "gym", priya: "study" };
const nameOf = (p: Participant) => p.name ?? p.spec.id.charAt(0).toUpperCase() + p.spec.id.slice(1);
const FONT = "Helvetica, Arial, sans-serif";

// ---------------------------------------------------------------- home backgrounds (tile space 640x360)
const HomeBg: React.FC<{ home: Home; id: string }> = ({ home, id }) => {
  if (home === "bedroom")
    return (
      <g>
        <rect width={640} height={360} fill="#E9CFA8" />
        <rect x={420} y={30} width={170} height={150} fill="#A8D8F0" stroke={INK} strokeWidth={5} />
        <line x1={505} y1={30} x2={505} y2={180} stroke="#F4EEE2" strokeWidth={8} />
        <path d="M400,20 C420,90 395,150 415,200 L440,200 C430,150 445,90 430,20 Z" fill="#B5485A" stroke={INK} strokeWidth={4} />
        <g transform="rotate(-4 110 110)"><rect x={50} y={40} width={110} height={140} fill="#6FA8A0" stroke={INK} strokeWidth={5} /><path d="M58,170 L95,100 L115,130 L140,90 L152,170 Z" fill="#F4EEE2" stroke={INK} strokeWidth={3} /></g>
        <rect x={200} y={150} width={160} height={10} fill={O.woodDark} stroke={INK} strokeWidth={3} />
        <g transform="translate(205 150) scale(0.55)"><Books x={0} y={0} n={6} /></g>
      </g>
    );
  if (home === "plants")
    return (
      <g>
        <rect width={640} height={360} fill="#CFE0C8" />
        <g transform="translate(70 330) scale(0.75)"><Plant x={0} footY={0} size={1} /></g>
        <g transform="translate(580 330) scale(0.7)"><Plant x={0} footY={0} size={1} kind="snake" white /></g>
        <g transform="translate(470 120) scale(0.45)"><Plant x={0} footY={0} size={1} kind="succulent" white /></g>
        <rect x={380} y={120} width={150} height={10} fill={O.wood} stroke={INK} strokeWidth={3} />
        {/* guitar on the wall */}
        <g transform="rotate(-18 200 120)">
          <rect x={192} y={20} width={16} height={110} fill={O.woodDark} stroke={INK} strokeWidth={4} />
          <ellipse cx={200} cy={150} rx={42} ry={38} fill="#D98C4A" stroke={INK} strokeWidth={5} />
          <ellipse cx={200} cy={115} rx={30} ry={26} fill="#D98C4A" stroke={INK} strokeWidth={5} />
          <circle cx={200} cy={138} r={10} fill={INK} />
        </g>
      </g>
    );
  if (home === "pastel")
    return (
      <g>
        <rect width={640} height={360} fill="#F2D6E6" />
        <rect y={0} width={640} height={10} fill="#FF7FC0" />
        <rect y={10} width={640} height={30} fill="#FF7FC0" opacity={0.18} />
        <path d="M20,70 Q170,120 320,70 Q470,120 620,70" fill="none" stroke="#7A6A6A" strokeWidth={2} />
        {Array.from({ length: 13 }).map((_, i) => { const x = 20 + i * 50; const y = 70 + Math.sin((i / 12) * Math.PI * 2) * 0 + (i % 6 === 0 ? 0 : 22 - Math.abs(((i % 6) - 3)) * 7); return <circle key={i} cx={x} cy={y} r={6} fill="#FFE9A0" />; })}
        <rect x={430} y={110} width={120} height={150} rx={6} fill="#B79CE0" stroke={INK} strokeWidth={5} />
        <circle cx={490} cy={170} r={34} fill="#F49AC2" stroke={INK} strokeWidth={4} />
        <g transform="translate(110 340) scale(0.9)"><RingLight x={0} y={0} /></g>
      </g>
    );
  if (home === "gym")
    return (
      <g>
        <rect width={640} height={360} fill="#AFC0D2" />
        <rect x={40} y={60} width={130} height={160} fill="#FFFFFF" stroke={INK} strokeWidth={5} />
        <path d="M70,90 L140,90 L150,110 L138,118 L138,200 L72,200 L72,118 L60,110 Z" fill="#2F4A7A" stroke={INK} strokeWidth={4} />
        <text x={105} y={165} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={40} fill="#FFFFFF">23</text>
        <rect x={430} y={190} width={180} height={10} fill={O.black} stroke={INK} strokeWidth={3} />
        <g transform="translate(470 190) scale(0.8)"><Trophy x={0} y={0} /></g>
        <g transform="translate(560 190) scale(0.65)"><Trophy x={0} y={0} /></g>
        {[[440, 300], [560, 300]].map(([x, y], i) => (
          <g key={i}>
            <rect x={x - 6} y={y - 6} width={70} height={12} fill={O.grey} stroke={INK} strokeWidth={3} />
            <rect x={x - 20} y={y - 22} width={18} height={44} rx={4} fill={O.black} stroke={INK} strokeWidth={3} />
            <rect x={x + 66} y={y - 22} width={18} height={44} rx={4} fill={O.black} stroke={INK} strokeWidth={3} />
          </g>
        ))}
      </g>
    );
  // study (Priya): tidy bookshelf, framed certificate, plant, warm lamp
  return (
    <g>
      <rect width={640} height={360} fill="#E4DDD0" />
      <rect x={30} y={20} width={200} height={340} fill={O.woodLight} stroke={INK} strokeWidth={5} />
      {[90, 170, 250].map((y) => <rect key={y} x={30} y={y} width={200} height={10} fill={O.wood} stroke={INK} strokeWidth={3} />)}
      <g transform="translate(40 90) scale(0.7)"><Books x={0} y={0} n={7} /></g>
      <g transform="translate(40 170) scale(0.7)"><Books x={0} y={0} n={5} /></g>
      <g transform="translate(40 250) scale(0.7)"><Books x={0} y={0} n={8} /></g>
      <g transform="translate(450 40) scale(0.6)"><FramedArt x={0} y={0} w={200} h={150} v={0} /></g>
      <rect x={470} y={60} width={80} height={10} rx={3} fill="#3E5878" />
      <g transform="translate(600 330) scale(0.6)"><Plant x={0} footY={0} size={1} /></g>
      <circle cx={490} cy={215} r={55} fill="#FFE2A8" opacity={0.45} />
      <path d="M472,195 L508,195 L518,225 L462,225 Z" fill="#E3A07A" stroke={INK} strokeWidth={4} />
      <line x1={490} y1={225} x2={490} y2={322} stroke={INK} strokeWidth={4} />
      <title>{id}</title>
    </g>
  );
};

const VirtualBg: React.FC<{ kind: "beach" | "space" }> = ({ kind }) =>
  kind === "beach" ? (
    <g>
      <rect width={640} height={360} fill="#8FD3F5" />
      <circle cx={520} cy={70} r={40} fill="#FFE27A" />
      <rect y={210} width={640} height={60} fill="#3FA8D8" />
      <rect y={260} width={640} height={100} fill="#F2D8A0" />
      <path d="M90,270 Q100,170 120,120" fill="none" stroke="#8A5A3A" strokeWidth={14} />
      {[-60, -20, 20, 60].map((a, i) => <ellipse key={i} cx={120} cy={120} rx={70} ry={16} fill="#4E9A62" transform={`rotate(${a} 120 120) translate(40 0)`} />)}
    </g>
  ) : (
    <g>
      <rect width={640} height={360} fill="#141A38" />
      {Array.from({ length: 40 }).map((_, i) => <circle key={i} cx={(i * 97) % 640} cy={(i * 53) % 360} r={i % 5 === 0 ? 3 : 1.6} fill="#FFFFFF" opacity={0.8} />)}
      <circle cx={500} cy={260} r={90} fill="#C9A86A" /><ellipse cx={500} cy={260} rx={150} ry={22} fill="none" stroke="#E8D2A0" strokeWidth={8} />
    </g>
  );

// ---------------------------------------------------------------- tile poses (front view, hip below the desk line)
const TILE_HIP_Y = 330, TILE_SCALE = 0.62;
const gesturePose = (g: Gesture): Pose => {
  const desk = (-8) / TILE_SCALE; // hands resting on the desk edge
  const base: Pose = { view: "front", hip: 0.2, armA: { ik: [-74, desk], hint: [-1, 0.5] }, armB: { ik: [74, desk], hint: [1, 0.5] }, legA: [2, 0], legB: [-2, 0] };
  if (g === "wave") return { ...base, armA: { ik: [-118, -270], hint: [-1, 0.2] }, handA: "open", tilt: -4 };
  if (g === "thumbsUp") return { ...base, armA: { ik: [-110, -170], hint: [-1, 0.3] }, handA: "thumbsUp" };
  if (g === "facepalm") return { ...base, tilt: 10, armA: { ik: [-14, -268], hint: [-0.4, 1] }, handA: "open", allowFace: true };
  if (g === "coffee") return { ...base, armA: { ik: [-34, -168], hint: [-0.6, 1] }, holdA: "mug" };
  if (g === "headInHands") return { ...base, tilt: 8, shrug: 8, armA: { ik: [-60, -250], hint: [-1, 0.6] }, armB: { ik: [60, -250], hint: [1, 0.6] }, handA: "open", handB: "open", allowFace: true };
  return base;
};
export const tilePose = gesturePose;

// ---------------------------------------------------------------- UI glyphs
const Mic: React.FC<{ x: number; y: number; muted?: boolean; s?: number }> = ({ x, y, muted, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-6} y={-14} width={12} height={20} rx={6} fill={muted ? "#FF5A5A" : "#FFFFFF"} />
    <path d="M-10,-2 Q-10,12 0,12 Q10,12 10,-2 M0,12 L0,18" fill="none" stroke={muted ? "#FF5A5A" : "#FFFFFF"} strokeWidth={2.5} />
    {muted && <line x1={-12} y1={16} x2={12} y2={-16} stroke="#FF5A5A" strokeWidth={3.5} strokeLinecap="round" />}
  </g>
);
const Heart: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M0,12 C-30,-8 -16,-30 0,-14 C16,-30 30,-8 0,12 Z" fill="#FF4F7A" stroke={INK} strokeWidth={3} />
);
const Thumbs: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-6} y={-30} width={14} height={26} rx={7} fill="#F5C542" stroke={INK} strokeWidth={3} />
    <rect x={-16} y={-8} width={34} height={28} rx={8} fill="#F5C542" stroke={INK} strokeWidth={3} />
  </g>
);
const Laugh: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <circle r={22} fill="#F5C542" stroke={INK} strokeWidth={3} />
    <path d="M-12,-6 q4,-6 8,0 M4,-6 q4,-6 8,0" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
    <path d="M-12,4 Q0,20 12,4 Z" fill="#5A1E24" stroke={INK} strokeWidth={2.5} />
  </g>
);
const Hand: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r={22} fill="#F5C542" />
    {[-9, -3, 3, 9].map((dx, i) => <rect key={i} x={dx - 2.5} y={-15 + Math.abs(dx) * 0.4} width={5} height={14} rx={2.5} fill="#FFFFFF" />)}
    <rect x={-10} y={-2} width={20} height={14} rx={5} fill="#FFFFFF" />
  </g>
);

// ---------------------------------------------------------------- one tile
export const CallTile: React.FC<{ p: Participant; x: number; y: number; w: number; i: number; active?: boolean; hPx?: number }> = ({ p, x, y, w, i, active, hPx }) => {
  const s = w / 640, h = hPx ? Math.max(200, hPx / s) : 360;
  const k = Math.max(1, h / 360); // taller tile: scale the camera picture up and crop the sides (like a phone app)
  const cam = `translate(320 ${h}) scale(${k}) translate(-320 -360)`;
  const cid = `vc-${i}-${p.spec.id}`;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <defs><clipPath id={cid}><rect width={640} height={h} rx={14} /></clipPath></defs>
      <g clipPath={`url(#${cid})`}>
        {p.cameraOff ? (
          <g>
            <rect width={640} height={h} fill="#2A2E38" />
            <circle cx={320} cy={h / 2 - 10} r={70} fill={p.spec.colors.top} />
            <text x={320} y={h / 2 + 14} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={64} fill="#FFFFFF">{nameOf(p).slice(0, 1)}</text>
          </g>
        ) : (
          <g transform={cam}><g transform={`rotate(${p.angle ?? 0} 320 180) translate(320 180) scale(${(p.zoom ?? 1) * (1 + Math.abs(p.angle ?? 0) / 28)}) translate(-320 -180)`}>
            {p.virtualBg ? <VirtualBg kind={p.virtualBg} /> : <HomeBg home={p.home ?? DEFAULT_HOME[p.spec.id] ?? "study"} id={cid} />}
            <Human spec={p.spec} pose={{ ...gesturePose(p.gesture ?? "desk"), tilt: (gesturePose(p.gesture ?? "desk").tilt ?? 0) + (p.tilt ?? 0) }} expr={p.expr ?? "neutral"} talk={p.talk ?? 0} look={p.look ?? [0, 0]} blink={p.blink}
              x={320} y={TILE_HIP_Y + (p.bob ?? 0)} s={TILE_SCALE} />
            {/* desk edge + laptop glow on the face */}
            <rect x={-200} y={322} width={1040} height={80} fill={O.wood} stroke={INK} strokeWidth={5} />
            {p.gesture !== "coffee" && <g transform="translate(560 322) scale(0.7)"><Mug x={0} y={0} steam={false} /></g>}
            <rect width={640} height={360} fill="#BFE3FF" opacity={0.06} />
          </g></g>
        )}
        {p.frozen && (
          <g>
            <rect width={640} height={h} fill="#5A6A7A" opacity={0.25} />
            {Array.from({ length: 22 + Math.round((h - 360) / 30) }).map((_, k) => <rect key={k} x={(k * 131) % 600} y={(k * 71) % (h - 30)} width={28 + (k % 3) * 14} height={22 + (k % 2) * 14} fill={["#7A8A9A", "#B9C2D3", "#4A5260"][k % 3]} opacity={0.7} />)}
            <rect x={200} y={20} width={240} height={40} rx={20} fill="#000" opacity={0.6} />
            <text x={320} y={47} textAnchor="middle" fontFamily={FONT} fontSize={20} fill="#FFFFFF">Poor connection…</text>
          </g>
        )}
      </g>
      {active && <rect width={640} height={h} rx={14} fill="none" stroke="#F5C542" strokeWidth={10} />}
      <rect width={640} height={h} rx={14} fill="none" stroke="#000" strokeWidth={2} opacity={0.6} />
      {/* name label */}
      <rect x={14} y={h - 54} width={Math.min(420, 70 + nameOf(p).length * 15)} height={40} rx={8} fill="#000" opacity={0.6} />
      <Mic x={38} y={h - 34} muted={p.muted} s={0.9} />
      <text x={58} y={h - 26} fontFamily={FONT} fontSize={24} fontWeight={600} fill="#FFFFFF">{nameOf(p)}</text>
      {p.handRaised && <Hand x={44} y={44} />}
      {p.reaction && (() => {
        const t = p.reactionT;
        const dy = t === undefined ? 0 : -t * 120, op = t === undefined ? 1 : Math.max(0, Math.min(1, t * 6, (1 - t) * 3));
        return (<g opacity={op} transform={`translate(0 ${dy})`}>
          {p.reaction === "heart" && <Heart x={590} y={60 + (t === undefined ? 0 : 200)} s={1.4} />}
          {p.reaction === "thumbs" && <Thumbs x={590} y={70 + (t === undefined ? 0 : 200)} s={1.3} />}
          {p.reaction === "laugh" && <Laugh x={590} y={60 + (t === undefined ? 0 : 200)} s={1.4} />}
        </g>);
      })()}
    </g>
  );
};

// ---------------------------------------------------------------- whole screen
const ToolBtn: React.FC<{ x: number; y: number; label: string; icon: React.ReactNode; s: number }> = ({ x, y, label, icon, s }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {icon}
    <text x={0} y={42} textAnchor="middle" fontFamily={FONT} fontSize={18} fill="#D8DCE4">{label}</text>
  </g>
);

export const VideoCallScreen: React.FC<{
  participants: Participant[]; layout?: "grid" | "speaker"; aspect?: "16:9" | "9:16";
  activeSpeaker?: number; title?: string; clock?: string; selfMuted?: boolean;
  align?: "center" | "top";    // kept for compatibility; 9:16 now always fills the screen
  // opt-in screen share (SCREEN SHARE.): the shared content (drawn in a 1600x900 box) takes the main area and the
  // participants move to a strip (9:16: 2-column grid under the share; 16:9: column on the right). Omit = old layouts.
  // ratio: shared content width/height (content is drawn in a (900*ratio) x 900 box; default 16:9). 9:16 uses 3 columns.
  share?: { by: string; content: React.ReactNode; ratio?: number };
}> = ({ participants, layout = "grid", aspect = "16:9", activeSpeaker, title = "Weekly team sync", clock = "00:42:13", selfMuted = false, align = "center", share }) => {
  const [W, H] = aspect === "16:9" ? [1920, 1080] : [1080, 1920];
  const topH = aspect === "16:9" ? 64 : 110, barH = aspect === "16:9" ? 110 : 170;
  const gap = aspect === "16:9" ? 24 : 20;
  const areaY = topH + gap, areaH = H - topH - barH - gap * 2;
  const n = participants.length;
  const tiles: { x: number; y: number; w: number; i: number; h?: number }[] = [];
  let shareBox: { x: number; y: number; w: number; h: number } | undefined;
  const bannerH = aspect === "16:9" ? 40 : 54;
  if (share && aspect === "9:16") {
    shareBox = { x: gap, y: areaY + bannerH + 8, w: W - 2 * gap, h: (W - 2 * gap) / (share.ratio ?? 16 / 9) };
    const cols = n > 4 ? 3 : 2, top = shareBox.y + shareBox.h + gap, rows = Math.ceil(n / cols), tw = (W - gap * (cols + 1)) / cols;
    const rh = (H - barH - gap - top - gap * (rows - 1)) / rows;
    participants.forEach((_, i) => tiles.push({ x: gap + (i % cols) * (tw + gap), y: top + Math.floor(i / cols) * (rh + gap), w: tw, i, h: rh }));
  } else if (share) {
    // strip of tiles sized so all of them fit the height; share box keeps the content's exact aspect (no cropping)
    const sgap = gap * 0.6, sh = Math.min(186, (areaH - sgap * (n - 1)) / Math.max(1, n)), sw = sh / 0.5625;
    const r = share.ratio ?? 16 / 9;
    let bh = areaH - bannerH - 8, bw = bh * r;
    if (bw > W - 3 * gap - sw) { bw = W - 3 * gap - sw; bh = bw / r; }
    const x0 = (W - (bw + gap + sw)) / 2;
    shareBox = { x: x0, y: areaY + bannerH + 8, w: bw, h: bh };
    participants.forEach((_, i) => tiles.push({ x: x0 + bw + gap, y: areaY + i * (sh + sgap), w: sw, i }));
  } else if (aspect === "9:16") {
    // VERTICAL: tiles fill the whole screen. Rows of 1 or 2; a full-width row (speaker / odd first person) is taller.
    const order = layout === "speaker" ? [activeSpeaker ?? 0, ...participants.map((_, i) => i).filter((i) => i !== (activeSpeaker ?? 0))] : participants.map((_, i) => i);
    const rows: number[][] = [];
    if (n <= 3) order.forEach((i) => rows.push([i]));                       // 1–3 people: stacked full-width
    else if (n % 2 === 1 || layout === "speaker") { rows.push([order[0]]); for (let k = 1; k < order.length; k += 2) rows.push(order.slice(k, k + 2)); }
    else for (let k = 0; k < order.length; k += 2) rows.push(order.slice(k, k + 2));
    const weight = (r: number[], ri: number) => (r.length === 1 && rows.length > 1 && ri === 0 ? (layout === "speaker" ? 1.7 : 1.3) : 1);
    const totalW = rows.reduce((a, r, ri) => a + weight(r, ri), 0);
    const avail = areaH - gap * (rows.length - 1);
    let yy = areaY;
    rows.forEach((r, ri) => {
      const rh = avail * weight(r, ri) / totalW;
      const tw = r.length === 1 ? W - 2 * gap : (W - gap * 3) / 2;
      r.forEach((i, c) => tiles.push({ x: gap + c * (tw + gap), y: yy, w: tw, i, h: rh }));
      yy += rh + gap;
    });
  } else if (layout === "speaker") {
    const sp = activeSpeaker ?? 0;
    const others = participants.map((_, i) => i).filter((i) => i !== sp);
    const tw = 300, th = tw * 0.5625;
    others.forEach((i, k) => tiles.push({ x: (W - (others.length * (tw + gap) - gap)) / 2 + k * (tw + gap), y: areaY, w: tw, i }));
    const bigH = areaH - th - gap, bigW = Math.min(W - 2 * gap, bigH / 0.5625);
    tiles.push({ x: (W - bigW) / 2, y: areaY + th + gap, w: bigW, i: sp });
  } else {
    const cols = n <= 4 ? 2 : 3;
    const rows = Math.ceil(n / cols);
    const tw = Math.min((W - gap * (cols + 1)) / cols, (areaH - gap * (rows - 1)) / rows / 0.5625);
    const th = tw * 0.5625;
    const gridH = rows * th + (rows - 1) * gap;
    for (let r = 0; r < rows; r++) {
      const inRow = Math.min(cols, n - r * cols);
      const rowW = inRow * tw + (inRow - 1) * gap;
      for (let c = 0; c < inRow; c++) tiles.push({ x: (W - rowW) / 2 + c * (tw + gap), y: areaY + (areaH - gridH) / 2 + r * (th + gap), w: tw, i: r * cols + c });
    }
  }
  const bs = aspect === "16:9" ? 1 : 1.15;
  const btns: [string, React.ReactNode][] = [
    [selfMuted ? "Unmute" : "Mute", <Mic x={0} y={0} muted={selfMuted} s={1.2} />],
    ["Stop video", <g><rect x={-18} y={-12} width={26} height={22} rx={4} fill="#FFFFFF" /><path d="M8,-4 L20,-12 L20,10 L8,2 Z" fill="#FFFFFF" /></g>],
    ["Share", <g><rect x={-18} y={-14} width={36} height={26} rx={4} fill="none" stroke="#3DBE62" strokeWidth={3} /><path d="M0,6 L0,-8 M-7,-1 L0,-8 L7,-1" fill="none" stroke="#3DBE62" strokeWidth={3} /></g>],
    ["People", <g><circle cx={-8} cy={-6} r={7} fill="#FFFFFF" /><circle cx={10} cy={-6} r={7} fill="#FFFFFF" /><path d="M-20,12 Q-8,-2 4,12 M-2,12 Q10,-2 22,12" fill="#FFFFFF" /></g>],
    ["Chat", <path d="M-18,-14 L18,-14 L18,8 L-4,8 L-12,16 L-12,8 L-18,8 Z" fill="#FFFFFF" />],
    ["React", <g><circle r={15} fill="none" stroke="#FFFFFF" strokeWidth={3} /><path d="M-7,3 Q0,10 7,3" fill="none" stroke="#FFFFFF" strokeWidth={3} /></g>],
  ];
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} xmlns="http://www.w3.org/2000/svg" style={{ display: "block" }}>
      <rect width={W} height={H} fill="#121418" />
      {/* top bar */}
      <rect width={W} height={topH} fill="#1C1F26" />
      <circle cx={aspect === "16:9" ? 34 : 50} cy={topH / 2} r={aspect === "16:9" ? 9 : 13} fill="#3DBE62" />
      <text x={aspect === "16:9" ? 56 : 80} y={topH / 2 + (aspect === "16:9" ? 8 : 12)} fontFamily={FONT} fontSize={aspect === "16:9" ? 24 : 34} fontWeight={600} fill="#E8EAF0">{title}</text>
      <text x={W - (aspect === "16:9" ? 40 : 50)} y={topH / 2 + (aspect === "16:9" ? 8 : 12)} textAnchor="end" fontFamily={FONT} fontSize={aspect === "16:9" ? 24 : 34} fill="#9AA0AC">{clock}</text>
      {share && shareBox && (
        <g>
          <rect x={shareBox.x} y={shareBox.y - bannerH - 8} width={shareBox.w} height={bannerH} rx={bannerH / 2} fill="#1E3A2A" />
          <circle cx={shareBox.x + bannerH * 0.6} cy={shareBox.y - 8 - bannerH / 2} r={bannerH * 0.18} fill="#3DBE62" />
          <text x={shareBox.x + bannerH} y={shareBox.y - 8 - bannerH / 2 + bannerH * 0.18} fontFamily={FONT} fontSize={bannerH * 0.5} fontWeight={600} fill="#BFF0CF">{`You are viewing ${share.by}'s screen`}</text>
          <svg x={shareBox.x} y={shareBox.y} width={shareBox.w} height={shareBox.h} viewBox={`0 0 ${900 * (share.ratio ?? 16 / 9)} 900`} preserveAspectRatio="xMidYMid slice">{share.content}</svg>
          <rect x={shareBox.x} y={shareBox.y} width={shareBox.w} height={shareBox.h} fill="none" stroke="#3DBE62" strokeWidth={6} />
        </g>
      )}
      {tiles.map((t) => participants[t.i] && <CallTile key={t.i} p={participants[t.i]} x={t.x} y={t.y} w={t.w} i={t.i} hPx={t.h} active={t.i === activeSpeaker} />)}
      {/* toolbar */}
      <rect y={H - barH} width={W} height={barH} fill="#1C1F26" />
      {btns.map(([label, icon], k) => {
        const span = aspect === "16:9" ? 150 : W / 7;
        const x0 = aspect === "16:9" ? W / 2 - span * 3 : span / 2;
        return <ToolBtn key={label} x={x0 + k * span} y={H - barH / 2 - (aspect === "16:9" ? 12 : 20)} label={label} icon={icon} s={bs} />;
      })}
      {(() => {
        const lw = aspect === "16:9" ? 170 : 126, lh = aspect === "16:9" ? 52 : 60;
        const cx = aspect === "16:9" ? W - 125 : W - W / 14, cy = H - barH / 2;
        return (<g>
          <rect x={cx - lw / 2} y={cy - lh / 2} width={lw} height={lh} rx={12} fill="#E5484D" />
          <text x={cx} y={cy + (aspect === "16:9" ? 8 : 10)} textAnchor="middle" fontFamily={FONT} fontSize={aspect === "16:9" ? 24 : 28} fontWeight={700} fill="#FFFFFF">Leave</text>
        </g>);
      })()}
    </svg>
  );
};
