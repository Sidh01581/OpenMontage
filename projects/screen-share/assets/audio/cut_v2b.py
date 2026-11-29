"""Veronica's connection dies mid-sentence: cut V2b hard right after "internet" (no fade), update vo_log + words.json.
Run after make_vo.py V2b and words.py V2b."""
import json, subprocess
from pathlib import Path
VO = Path(__file__).parent / "vo"
w = json.loads((VO / "words.json").read_text())
end = next(x["e"] for x in w["V2b"] if x["w"].lower().startswith("internet"))
src, tmp = VO / "V2b.wav", VO / "_v2b.wav"
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-t", f"{end - 0.04:.3f}", str(tmp)], check=True)
tmp.replace(src)
w["V2b"] = [x for x in w["V2b"] if x["s"] < end - 0.04]
(VO / "words.json").write_text(json.dumps(w, indent=1))
log = json.loads((VO / "vo_log.json").read_text()); log["V2b"]["duration"] = round(end - 0.04, 3)
(VO / "vo_log.json").write_text(json.dumps(log, indent=2))
print("V2b cut at", round(end - 0.04, 3), [x["w"] for x in w["V2b"]])
