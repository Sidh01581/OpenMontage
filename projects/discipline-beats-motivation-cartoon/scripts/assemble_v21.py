"""v2.1 = new opening render (0-35.75 s) + the unchanged v2 render from 13.0 s, with the rebuilt mix, -14 LUFS (two-pass linear + limiter).
  python assemble_v21.py draft   -> renders/discipline_beats_motivation_v21_draft_first60s_720p.mp4 (first 60 s)
  python assemble_v21.py final   -> renders/discipline_beats_motivation_v2_1080p.mp4 (+ .srt)   [replaces the v2 final]"""
import json, re, shutil, subprocess, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[3]; P = ROOT / "projects/discipline-beats-motivation-cartoon"; R = P / "renders"; O = ROOT / "remotion-composer/out"
MODE = sys.argv[1] if len(sys.argv) > 1 else "draft"
OPEN_END, OLD_START = 35.75, 13.0
res = "720" if MODE == "draft" else "1080"
opening, old = O / f"_dbmv21_open_{res}.mp4", O / f"_dbmv2_{res}.mp4"
OUT = R / ("discipline_beats_motivation_v21_draft_first60s_720p.mp4" if MODE == "draft" else "discipline_beats_motivation_v2_1080p.mp4")
mix = ROOT / "remotion-composer/projects/discipline-cartoon/public/mix_v21.wav"
T = "I=-14:TP=-1.5:LRA=11"
def run(c, err=False):
    r = subprocess.run([str(x) for x in c], capture_output=True, text=True)
    if r.returncode: raise SystemExit(r.stderr[-1500:])
    return r.stderr if err else r.stdout
limit = ["-t", "60"] if MODE == "draft" else []
crf = "18" if MODE == "draft" else "15"
vid = O / f"_dbmv21_video_{res}.mp4"
run(["ffmpeg", "-v", "error", "-y", "-i", opening, "-i", old, "-filter_complex",
     f"[0:v]setpts=PTS-STARTPTS[a];[1:v]trim=start={OLD_START},setpts=PTS-STARTPTS[b];[a][b]concat=n=2:v=1:a=0,fps=24[v]",
     "-map", "[v]"] + limit + ["-c:v", "libx264", "-crf", crf, "-preset", "medium", "-pix_fmt", "yuv420p", vid])
st = run(["ffmpeg", "-hide_banner", "-i", mix, "-af", f"loudnorm={T}:print_format=json", "-f", "null", "-"], True)
m = json.loads(st[st.rindex("{"): st.rindex("}") + 1])
run(["ffmpeg", "-v", "error", "-y", "-i", vid, "-i", mix, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-af",
     f"loudnorm={T}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true,alimiter=limit=0.79:level=false:attack=2:release=60",
     "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-shortest", "-movflags", "+faststart", OUT])
out = {"out": str(OUT)}
if MODE == "final":
    shutil.copy(R / "section_v21.srt", R / "discipline_beats_motivation_v2.srt"); out["srt"] = str(R / "discipline_beats_motivation_v2.srt")
    meas = run(["ffmpeg", "-hide_banner", "-i", OUT, "-af", "ebur128=peak=true", "-f", "null", "-"], True)
    out["LUFS"] = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", meas)[-1]); out["true_peak"] = float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", meas)[-1])
    out["decode_errors"] = subprocess.run(["ffmpeg", "-v", "error", "-i", str(OUT), "-f", "null", "-"], capture_output=True, text=True).stderr.strip()[:200] or "none"
out["duration"] = float(run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", OUT]).strip())
print(json.dumps(out, indent=1))
