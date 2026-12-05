"""Normalize the rendered film's audio to -14 LUFS (two-pass loudnorm + limiter, video stream copied) and write the SRT."""
import json, re, shutil, subprocess, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[3]; P = ROOT / "projects/discipline-beats-motivation-cartoon"; R = P / "renders"
MODE = sys.argv[1] if len(sys.argv) > 1 else "draft"
SRC = ROOT / {"draft": "remotion-composer/out/_dbmv2_720.mp4", "final": "remotion-composer/out/_dbmv2_1080.mp4", "v21": "remotion-composer/out/_dbmv21_full_1080.mp4"}[MODE]
OUT = R / ("discipline_beats_motivation_v2_draft_720p.mp4" if MODE == "draft" else "discipline_beats_motivation_v2_1080p.mp4")
SRT_SRC = R / ("section_v21.srt" if MODE == "v21" else "section.srt")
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
shutil.copy(SRT_SRC, R / "discipline_beats_motivation_v2.srt")
meas = run(["ffmpeg", "-hide_banner", "-i", OUT, "-af", "ebur128=peak=true", "-f", "null", "-"], True)
I = re.findall(r"I:\s+(-?[\d.]+) LUFS", meas)[-1]; TP = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", meas)[-1]
dur = run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", OUT]).strip()
print(json.dumps({"out": str(OUT), "duration": float(dur), "LUFS": float(I), "true_peak": float(TP), "srt": str(R / "discipline_beats_motivation_v2.srt")}, indent=1))
