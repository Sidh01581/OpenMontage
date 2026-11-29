"""Try spellings/takes for a line until faster-whisper hears the target words. Piper output is stochastic.
Usage: python try_vo.py LINE_ID "target words" "spelling 1" "spelling 2" ... [--ls 1.0] [--reps 3]
Keeps the first passing take (shortest if --shortest) and updates make_vo.LINES[...]['tts'] in vo_log.json."""
import re, sys, json, shutil
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import make_vo as M
from faster_whisper import WhisperModel

args = sys.argv[1:]
ls = None; reps = 3; maxdur = None
if "--ls" in args: i = args.index("--ls"); ls = float(args[i + 1]); del args[i:i + 2]
if "--reps" in args: i = args.index("--reps"); reps = int(args[i + 1]); del args[i:i + 2]
if "--max" in args: i = args.index("--max"); maxdur = float(args[i + 1]); del args[i:i + 2]
lid, target, cands = args[0], args[1], args[2:]
norm = lambda s: re.sub(r"[^a-z ]", "", s.lower().replace("-", " ")).split()
m = WhisperModel("base.en", device="cpu", compute_type="int8")
for c in cands:
    for r in range(reps):
        M.LINES[lid]["tts"] = c
        if ls: M.LINES[lid]["ls"] = ls
        M.main([lid])
        wav = M.OUT / f"{lid}.wav"
        segs, _ = m.transcribe(str(wav), language="en")
        heard = " ".join(s.text for s in segs)
        d = json.loads((M.OUT / "vo_log.json").read_text())[lid]["duration"]
        ok = norm(heard) == norm(target) and (maxdur is None or d <= maxdur)
        print(f"  [{c!r} take {r}] heard {heard!r} {d}s -> {'PASS' if ok else 'no'}")
        if ok:
            print("PASS", lid, repr(c), ls); sys.exit(0)
print("FAIL", lid); sys.exit(1)
