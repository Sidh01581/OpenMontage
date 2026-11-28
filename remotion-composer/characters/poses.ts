import { Pose, ExprName } from "./human";
import { Pt } from "./core";

// Shared by every human character. Named, QA-checked poses, each built from real body-language cues (listed in `cues`).
// Acting rules used throughout:
//  - Emotion shows in the whole body first, face second: chest, shoulders, head angle, weight.
//  - Asymmetry reads as natural: one shoulder higher, weight on one leg, head tilted.
//  - The head leads: eyes and head turn toward what the character thinks about.
//  - Low energy = collapsed chest, dropped head, limp arms. High energy = chest up, chin up, limbs away from body.
// IK targets are in Theo's hip-origin space (facing right). Seated poses put the hip at seat height.

const SEATED: Pick<Pose, "legA" | "legB"> = { legA: [88, -86], legB: [84, -82] };
const LEGS_EVEN: Pick<Pose, "legA" | "legB"> = { legA: [3, -2], legB: [-5, -2] };
const LEGS_WEIGHT_BACK: Pick<Pose, "legA" | "legB"> = { legA: [10, -14], legB: [-4, 0] }; // weight on far leg, near knee relaxed

export type PoseEntry = { pose: Pose; expr: ExprName; look?: Pt; blink?: boolean; seated?: boolean; desk?: boolean; note: string; cues: string };

export const HUMAN_POSES: Record<string, PoseEntry> = {
  stand: {
    pose: { view: "tq", hip: 0.4, armA: { fk: [6, 10] }, armB: { fk: [-4, 12] }, ...LEGS_WEIGHT_BACK },
    expr: "neutral", look: [0.4, 0], note: "idle, 3/4",
    cues: "weight on one leg, slight hip shift, arms relaxed with soft elbows",
  },
  standFront: {
    pose: { view: "front", hip: 0.5, shoulders: [0, 3], armA: { fk: [-8, 8] }, armB: { fk: [8, -8] }, legA: [4, -6], legB: [-1, 0] },
    expr: "smile", look: [0, 0], note: "idle, front",
    cues: "contrapposto: weight on one leg, opposite shoulder a touch higher",
  },
  wave: {
    pose: { view: "tq", headView: "tq", tilt: -4, chest: 0.3, shoulders: [8, 0], armA: { ik: [-104, -280], hint: [-1, 0.4] }, armB: { fk: [-4, 12] }, ...LEGS_EVEN, handA: "open" },
    expr: "grin", look: [0, 0], note: "hello",
    cues: "waving shoulder lifts, chest open, chin slightly up, real smile (cheeks up)",
  },
  point: {
    pose: { view: "tq", lean: 4, chest: 0.4, armA: { fk: [94, 4] }, armB: { fk: [-6, 14] }, legA: [14, -6], legB: [-8, 0], handA: "point" },
    expr: "determined", look: [1, -0.1], note: "look at this",
    cues: "body leans toward the point, front knee eases forward, eyes follow the finger",
  },
  handsOnHips: {
    pose: { view: "tq", chest: 1, hip: 0.6, tilt: -5, armA: { ik: [-28, -36], hint: [-1, -0.1] }, armB: { ik: [46, -40], hint: [1, -0.1] }, ...LEGS_WEIGHT_BACK },
    expr: "smug", look: [0.2, 0], note: "confident",
    cues: "chest out, chin up, weight on one hip, elbows wide",
  },
  thinking: {
    pose: { view: "tq", tilt: 9, chest: -0.2, armA: { ik: [40, -194], hint: [0, 1] }, armB: { ik: [-4, -128], hint: [0.6, 1] }, behindB: false, ...LEGS_WEIGHT_BACK, allowFace: true },
    expr: "thinking", look: [0.7, -0.8], note: "hand to chin",
    cues: "other arm across the body supports the elbow, head tilts, eyes look up and away",
  },
  facepalm: {
    pose: { view: "tq", lean: 8, tilt: 16, chest: -0.6, armA: { ik: [66, -258], hint: [0, 1] }, armB: { ik: [46, -40], hint: [1, -0.1] }, ...LEGS_WEIGHT_BACK, allowFace: true, handA: "open" },
    expr: "tired", blink: true, note: "not again",
    cues: "head drops into the palm, chest sinks, other hand on hip",
  },
  shrug: {
    pose: { view: "front", tilt: -9, shrug: 16, hip: -0.4, armA: { ik: [-122, -134], hint: [0.3, 1] }, armB: { ik: [122, -134], hint: [-0.3, 1] }, legA: [2, 0], legB: [-4, -6], handA: "palmUp", handB: "palmUp" },
    expr: "dunno", look: [0, 0], note: "who knows",
    cues: "shoulders up to the ears, elbows tucked, palms up, head tilted, brows up + mouth corners down",
  },
  celebrate: {
    pose: { view: "front", tilt: -7, chest: 1, armA: { ik: [-112, -300], hint: [-1, 0] }, armB: { ik: [112, -300], hint: [1, 0] }, legA: [6, 0], legB: [-6, 0], handA: "fist", handB: "fist" },
    expr: "laugh", note: "yes!",
    cues: "fists up in a V, chest lifted, chin up",
  },
  armsCrossed: {
    pose: { view: "front", hip: 0.6, tilt: 4, chest: 0.3, armA: { ik: [34, -104], hint: [-1, 0.4] }, armB: { ik: [-38, -116], hint: [1, 0.4] }, legA: [4, -6], legB: [-1, 0], armOrder: "BA" },
    expr: "skeptical", look: [-0.2, 0], note: "unimpressed",
    cues: "arms locked across the chest, weight on one leg, head cocked, one brow up",
  },
  awkward: {
    pose: { view: "tq", tilt: -7, shoulders: [12, 0], chest: -0.2, armA: { ik: [-62, -238], hint: [-0.6, -0.8] }, armB: { fk: [-4, 12] }, ...LEGS_EVEN, allowFace: true, armABehindHead: true },
    expr: "awkward", look: [-0.5, 0.2], note: "uh… sorry",
    cues: "hand rubs the back of the neck, that shoulder rises, eyes slide away, teeth-clenched smile",
  },
  laughing: {
    pose: { view: "tq", tilt: -12, chest: 0.4, shrug: 8, armA: { ik: [20, -70], hint: [-0.5, 1] }, armB: { fk: [-10, 20] }, ...LEGS_EVEN },
    expr: "laugh", note: "cracking up",
    cues: "head thrown back, shoulders bounce up, hand on the belly",
  },
  sad: {
    pose: { view: "tq", lean: 4, tilt: 15, chest: -1, shoulders: [-4, -4], armA: { fk: [12, 4] }, armB: { fk: [2, 6] }, legA: [2, 0], legB: [-3, 0] },
    expr: "sad", look: [0.2, 0.8], note: "down",
    cues: "collapsed chest, shoulders dropped and forward, head hangs, arms limp, eyes down",
  },
  phone: {
    pose: { view: "tq", lean: 4, tilt: 20, chest: -0.5, armA: { ik: [64, -130], hint: [0, 1] }, armB: { ik: [72, -124], hint: [0.4, 1] }, behindB: false, ...LEGS_WEIGHT_BACK, holdA: "phone" },
    expr: "blank", look: [0.3, 0.9], note: "scrolling",
    cues: "text-neck: head bent down, shoulders rounded, both hands on the phone",
  },
  walk: {
    pose: { view: "tq", lean: 3, armA: { fk: [-20, 16] }, armB: { fk: [20, 18] }, legA: [24, -10], legB: [-18, -30] },
    expr: "neutral", look: [0.6, 0], note: "walk, phase 1/4",
    cues: "arms swing opposite to the legs, slight forward lean",
  },
  typing: {
    pose: { view: "tq", lean: 12, chest: -0.2, shrug: 4, armA: { ik: [118, -100], hint: [0, 1] }, armB: { ik: [140, -108], hint: [0, 1] }, ...SEATED },
    expr: "determined", look: [0.8, 0.5], seated: true, desk: true, note: "focused work",
    cues: "leans into the screen, shoulders slightly tense, eyes on the screen",
  },
  holdMug: {
    pose: { view: "tq", lean: -4, chest: 0.2, armA: { ik: [58, -150], hint: [0, 1] }, armB: { ik: [72, -142], hint: [0.3, 1] }, behindB: false, ...SEATED, holdA: "mug" },
    expr: "content", look: [0.5, 0.1], seated: true, note: "coffee break",
    cues: "leans back relaxed, both hands cup the mug, soft half-closed eyes",
  },
  slump: {
    pose: { view: "tq", lean: 16, tilt: 16, chest: -1, armA: { ik: [104, -92], hint: [0, 1] }, armB: { ik: [124, -96], hint: [0, 1] }, ...SEATED },
    expr: "sad", look: [0.5, 0.7], seated: true, desk: true, note: "defeated",
    cues: "rounded back, head heavy and forward, forearms dead on the desk",
  },
  panicDesk: {
    pose: { view: "tq", lean: 4, shrug: 10, armA: { ik: [-80, -290], hint: [-1, 0.3] }, armB: { ik: [100, -296], hint: [1, 0.3] }, ...SEATED, allowFace: true },
    expr: "panic", look: [0.7, 0], seated: true, desk: true, note: "hands on head",
    cues: "hands grab the sides of the head, elbows wide, shoulders up, tiny pupils",
  },
  cryDesk: {
    pose: { view: "tq", lean: 14, tilt: 14, chest: -0.8, shrug: 6, armA: { ik: [58, -238], hint: [0, 1] }, armB: { ik: [84, -232], hint: [0.3, 1] }, behindB: false, ...SEATED, allowFace: true, handA: "open", handB: "open" },
    expr: "cry", seated: true, desk: true, note: "crying into hands",
    cues: "face sinks into both hands, shoulders hunched and shaking, back rounded",
  },
};
