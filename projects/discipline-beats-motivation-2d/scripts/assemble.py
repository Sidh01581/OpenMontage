"""Assemble DISCIPLINE BEATS MOTIVATION: TOMORROW (unchanged video stream) + 2D section, full-film audio normalized to -14 LUFS, merged SRT.

  python assemble.py draft   -> renders/discipline_beats_motivation_draft_720p.mp4 (opener scaled to 720p for the draft only)
  python assemble.py final   -> renders/discipline_beats_motivation_1080p.mp4 (opener video stream-copied, not re-encoded) + .srt
"""
import json, re, subprocess, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[3]
P = ROOT / "projects/discipline-beats-motivation-2d"; R = P / "renders"; TMP = P / "renders/_tmp"; TMP.mkdir(parents=True, exist_ok=True)
OPENER = ROOT / "projects/tomorrow/renders/tomorrow_final_1080p.mp4"
OPENER_SRT = ROOT / "projects/tomorrow/renders/tomorrow.srt"
MODE = sys.argv[1] if len(sys.argv) > 1 else "draft"
SECTION = ROOT / ("remotion-composer/out/_disc_section_720.mp4" if MODE == "draft" else "remotion-composer/out/_disc_section_1080.mp4")
OUT = R / ("discipline_beats_motivation_draft_720p.mp4" if MODE == "draft" else "discipline_beats_motivation_1080p.mp4")
TARGET = "I=-14:TP=-1.5:LRA=11"

def run(cmd, capture=False):
    r = subprocess.run([str(c) for c in cmd], capture_output=True, text=True)
    if r.returncode: raise SystemExit(r.stderr[-2000:])
    return r.stderr if capture else r.stdout

def dur(f):
    return float(run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).strip())

d_open = dur(OPENER)
# --- video
if MODE == "draft":
    op = TMP / "opener_720.mp4"
    run(["ffmpeg", "-v", "error", "-y", "-i", OPENER, "-an", "-vf", "scale=1280:720", "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p", "-r", "24", op])
else:
    op = TMP / "opener_v.mp4"
    run(["ffmpeg", "-v", "error", "-y", "-i", OPENER, "-an", "-c:v", "copy", op])           # TOMORROW video, bit-for-bit
sec_v = TMP / f"section_v_{MODE}.mp4"
tb = run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=time_base", "-of", "csv=p=0", op]).strip().split("/")[1].strip(",")
run(["ffmpeg", "-v", "error", "-y", "-i", SECTION, "-an", "-c:v", "copy", "-video_track_timescale", tb, sec_v])   # match the opener's timebase for a clean concat
lst = TMP / f"list_{MODE}.txt"; lst.write_text(f"file '{op}'\nfile '{sec_v}'\n")
vid = TMP / f"video_{MODE}.mp4"
run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", vid])
# --- audio: opener mix + section mix, one two-pass loudnorm over the whole film
a_all = TMP / f"audio_{MODE}.wav"
run(["ffmpeg", "-v", "error", "-y", "-i", OPENER, "-i", SECTION, "-filter_complex",
     f"[0:a]aresample=48000,aformat=channel_layouts=stereo,apad=whole_dur={d_open:.4f}[a0];[1:a]aresample=48000,aformat=channel_layouts=stereo[a1];[a0][a1]concat=n=2:v=0:a=1[a]",
     "-map", "[a]", a_all])
st = run(["ffmpeg", "-hide_banner", "-i", a_all, "-af", f"loudnorm={TARGET}:print_format=json", "-f", "null", "-"], capture=True)
m = json.loads(st[st.rindex("{"): st.rindex("}") + 1])
a_norm = TMP / f"audio_norm_{MODE}.wav"
run(["ffmpeg", "-v", "error", "-y", "-i", a_all, "-af",
     f"loudnorm={TARGET}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true,alimiter=limit=0.79:level=false:attack=2:release=60",
     "-ar", "48000", a_norm])
run(["ffmpeg", "-v", "error", "-y", "-i", vid, "-i", a_norm, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
     "-shortest", "-movflags", "+faststart", OUT])
# --- SRT: TOMORROW cues + section cues shifted by the opener length
def parse(srt):
    out = []
    for b in re.split(r"\n\s*\n", srt.strip()):
        ls = b.strip().splitlines()
        if len(ls) >= 3:
            a, b2 = [sum(float(x) * k for x, k in zip(re.split("[:,]", s.strip())[:3], (3600, 60, 1))) + int(re.split("[:,]", s.strip())[3]) / 1000 for s in ls[1].split("-->")]
            out.append((a, b2, " ".join(ls[2:])))
    return out
def ts(x):
    h, mm, s = int(x // 3600), int(x % 3600 // 60), x % 60
    return f"{h:02d}:{mm:02d}:{int(s):02d},{int(round((s - int(s)) * 1000)) % 1000:03d}"
cues = parse(OPENER_SRT.read_text()) + [(a + d_open, b + d_open, t) for a, b, t in parse((R / "section.srt").read_text())]
srt_path = R / "discipline_beats_motivation.srt"
srt_path.write_text("\n".join(f"{i + 1}\n{ts(a)} --> {ts(b)}\n{t}\n" for i, (a, b, t) in enumerate(cues)))
# --- checks
meas = run(["ffmpeg", "-hide_banner", "-i", OUT, "-af", "ebur128=peak=true", "-f", "null", "-"], capture=True)
I = re.findall(r"I:\s+(-?[\d.]+) LUFS", meas)[-1]; TP = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", meas)[-1]
errs = subprocess.run(["ffmpeg", "-v", "error", "-i", str(OUT), "-f", "null", "-"], capture_output=True, text=True).stderr.strip()
print(json.dumps({"out": str(OUT), "duration": round(dur(OUT), 2), "opener_seconds": round(d_open, 3), "loudness_LUFS": float(I), "true_peak_dBFS": float(TP),
                  "decode_errors": errs[:300] or "none", "srt": str(srt_path), "cues": len(cues)}, indent=1))
