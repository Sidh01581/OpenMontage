"""Normalize the rendered Short to -14 LUFS (two-pass linear loudnorm + limiter; video stream copied)."""
import json, re, subprocess, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[3]; R = ROOT / "projects/the-mountain-that-didnt-move/renders"
SRC = ROOT / (sys.argv[1] if len(sys.argv) > 1 else "remotion-composer/out/_mountain_1080.mp4")
OUT = R / (sys.argv[2] if len(sys.argv) > 2 else "the_mountain_that_didnt_move_1080x1920.mp4")
T = "I=-14:TP=-1.5:LRA=11"
def run(c, err=False):
    r = subprocess.run([str(x) for x in c], capture_output=True, text=True)
    if r.returncode: raise SystemExit(r.stderr[-1500:])
    return r.stderr if err else r.stdout
st = run(["ffmpeg", "-hide_banner", "-i", SRC, "-af", f"loudnorm={T}:print_format=json", "-f", "null", "-"], True)
m = json.loads(st[st.rindex("{"): st.rindex("}") + 1])
run(["ffmpeg", "-v", "error", "-y", "-i", SRC, "-map", "0:v:0", "-map", "0:a:0", "-c:v", "copy", "-af",
     f"loudnorm={T}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true,alimiter=limit=0.79:level=false:attack=2:release=60",
     "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", OUT])
meas = run(["ffmpeg", "-hide_banner", "-i", OUT, "-af", "ebur128=peak=true", "-f", "null", "-"], True)
dur = run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", OUT]).strip()
errs = subprocess.run(["ffmpeg", "-v", "error", "-i", str(OUT), "-f", "null", "-"], capture_output=True, text=True).stderr.strip()
print(json.dumps({"out": str(OUT), "duration": float(dur), "LUFS": float(re.findall(r"I:\s+(-?[\d.]+) LUFS", meas)[-1]),
                  "true_peak": float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", meas)[-1]), "decode_errors": errs[:200] or "none"}, indent=1))
