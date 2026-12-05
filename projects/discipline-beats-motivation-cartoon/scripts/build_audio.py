"""DBM v2 audio: Later's whisper (Kokoro af_nicole, pitched down), alarm beeps, LATER. sfx placed on shot events,
then kit compose.py -> mix.wav (narration from 13 s + soft piano + sfx, all sfx well below the voice) + captions.json + section srt."""
import json, subprocess, wave, numpy as np
from pathlib import Path
ROOT = Path(__file__).resolve().parents[3]
P = ROOT / "projects/discipline-beats-motivation-cartoon"; A = P / "assets/audio"; SFX = A / "sfx"
LATER_SFX = ROOT / "projects/later/assets/audio/sfx"
RC = ROOT / "remotion-composer/projects/discipline-cartoon"
NARR = ROOT / "projects/discipline-beats-motivation-2d/assets/audio"
LEAD, END, NARR_END = 13.0, 261.5, 257.0
SR = 48000

# 1) Later's whisper "tomorrow..."
from kokoro_onnx import Kokoro
K = Kokoro(str(Path.home() / ".kokoro/kokoro-v1.0.onnx"), str(Path.home() / ".kokoro/voices-v1.0.bin"))
a, sr = K.create("tomorrow...", voice="af_nicole", speed=0.8, lang="en-us"); a = np.asarray(a, np.float32)
nz = np.where(np.abs(a) > 0.01)[0]; a = a[max(0, nz[0] - 200): nz[-1] + 2400]
raw = SFX / "whisper_raw.wav"
with wave.open(str(raw), "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes())
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(raw), "-af", f"asetrate={sr}*0.88,aresample={SR},aecho=0.6:0.4:60:0.25,highpass=f=120",
                str(SFX / "whisper.wav")], check=True)

# 2) alarm: two-tone beeps from 5.0 s until the click at 11.9 s (Nightstand switch in ColdWhisper)
t = np.arange(int(SR * 6.9)) / SR; ph = t % 0.9
on = ((ph < 0.11) | ((ph > 0.18) & (ph < 0.29))).astype(np.float32); e = np.convolve(on, np.ones(240) / 240, "same")
beep = (0.55 * np.sin(2 * np.pi * 1760 * t) + 0.3 * np.sin(2 * np.pi * 2637 * t)) * e
with wave.open(str(SFX / "alarm.wav"), "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(beep, -1, 1) * 32767).astype(np.int16).tobytes())
beep2 = beep[: int(SR * 1.9)]
with wave.open(str(SFX / "alarm_short.wav"), "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(beep2, -1, 1) * 32767).astype(np.int16).tobytes())

# 3) shot windows (same formula as Root.tsx)
T = json.loads((NARR / "narration_timing.json").read_text())["lines"]
W = {}
for i, l in enumerate(T):
    a0 = LEAD if i == 0 else (T[i - 1]["end"] + l["start"]) / 2 + LEAD
    b0 = NARR_END if i == len(T) - 1 else (l["end"] + T[i + 1]["start"]) / 2 + LEAD
    W[l["id"]] = (a0, b0)
part = lambda lid, k, n: W[lid][0] + (W[lid][1] - W[lid][0]) * k / n
L = lambda n: str(LATER_SFX / f"{n}.wav")
S = lambda n: str(SFX / f"{n}.wav")
G_SFX, G_SOFT = 0.10, 0.065
ev = [
 (L("later_whoosh"), 0.05, G_SFX), (L("title_hit"), 2.6, 0.08),
 (S("alarm"), 5.0, 0.032), (S("whisper"), 10.6, 0.26), (L("lamp_click"), 11.9, G_SFX),
 (L("note_slap"), part("s1_04", 1, 2) + 1.2, G_SOFT),
 (L("timelapse_whoosh"), W["s1_07"][0] + 0.2, G_SOFT),
 (L("lamp_click"), W["s2_01"][0] + 1.0, G_SFX),
 (L("marker_squeak"), W["s2_02"][0] + 0.6, G_SOFT),
 (L("clock_tick_13s"), part("s2_03", 1, 2), 0.08),
 (L("later_whoosh"), W["s3_01"][0] + 0.05, G_SOFT),
 (L("clock_spin"), W["s3_05"][0], G_SOFT), (L("timer_crank"), part("s3_05", 1, 2) + 0.3, G_SOFT),
 (L("shimmer_grow"), W["s3_07"][0] + 0.2, G_SOFT),
 (L("pencil_tick"), W["s3_09"][0] + 1.0, G_SFX),
 (L("later_whoosh"), W["s4_01"][0] + 0.05, G_SOFT),
 (L("pen_slide_click"), W["s4_02"][0] + 0.1, G_SFX), (L("thump"), W["s4_03"][0] + 1.6, G_SOFT),
 (L("pen_slide_click"), W["s4_07"][0] + 0.1, G_SFX), (S("alarm_short"), W["s4_08"][0] + 0.1, 0.025),
 (L("notif_pop"), W["s4_09"][0] + 0.4, G_SOFT),
 (L("pen_slide_click"), W["s4_11"][0] + 0.1, G_SFX), (L("drawer_slide_thud"), part("s4_12", 3, 4) + 0.6, G_SFX),
 (L("pen_slide_click"), W["s4_15"][0] + 0.1, G_SFX), (L("marker_squeak"), W["s4_16"][0] + 0.9, G_SOFT),
 (L("pencil_tick"), W["s4_17"][0] + 1.0, G_SFX),
 (L("pencil_tick"), part("s4_18", 0, 2) + 1.6, G_SOFT),
 (L("shimmer_shrink"), W["s4_19"][0] + 0.3, G_SOFT),
 (S("alarm_short"), W["s5_01"][0], 0.025), (L("lamp_click"), part("s5_01", 1, 3) + 20 / 24, G_SFX),
 (L("shimmer_shrink"), W["s5_03"][0] + 0.2, G_SFX), (L("lamp_click"), W["s5_04"][0] + 1.0, G_SOFT),
 (L("title_hit"), NARR_END + 0.3, 0.07),
]
sfx = [{"file": f, "at": round(at, 3), "gain": g} for f, at, g in ev]
(A / "sfx.json").write_text(json.dumps(sfx, indent=1))
music = ROOT / "projects/discipline-beats-motivation-2d/assets/music/soft_piano_loop.wav"
subprocess.run([str(ROOT / ".venv/bin/python"), str(ROOT / "kits/stylized3d_room/audio/compose.py"), "--narration", str(NARR), "--music", str(music),
                "--lead", str(LEAD), "--end", str(END), "--music-start", "4.8", "--out-public", str(RC / "public"), "--captions", str(RC / "captions.json"),
                "--srt", str(P / "renders/section.srt"), "--sfx", str(A / "sfx.json"), "--smart-split", "--no-loudnorm"], check=True)
print("events", len(sfx))
