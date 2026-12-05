"""Stylized3D room kit — audio mix + captions + SRT for a narrated film (generalised from TOMORROW).

Inputs (from the usual Kokoro narration step):
  narration.wav, narration_timing.json ({"lines": [{"id", "text", ...}]}), narration_words.json ([{"line", "s", "e", ...}])
Outputs:
  <out_public>/mix.wav            narration + music (ducked under speech) + optional sfx, loudnorm -16 LUFS / -1.5 dBTP
  <captions_json>                 {"total": END, "cues": [{start, end, text}]} for <KitCaptions/>
  <srt>                           same cues as .srt

Usage:
  python kits/stylized3d_room/audio/compose.py --narration DIR --music FILE --lead 6.0 --end 61.9 \
      --music-start 6.3 --out-public remotion-composer/projects/<pid>/public \
      --captions remotion-composer/projects/<pid>/captions.json --srt projects/<pid>/renders/<pid>.srt [--sfx sfx.json]
  sfx.json (optional): [{"file": "click.wav", "at": 5.8, "gain": 0.5}]
"""
import argparse, json, subprocess, wave
from pathlib import Path
import numpy as np

SR = 48000
LOUDNESS = "loudnorm=I=-16:TP=-1.5:LRA=11"     # house loudness target (YouTube/web)
MUSIC_BED = 0.5                                 # music level relative to narration before ducking
DUCK = 0.35                                     # extra dip while someone is speaking
MAX_WORDS = 7                                   # caption cue length

def read(path, start=0.0, dur=None):
    cmd = ["ffmpeg", "-v", "error", "-ss", str(start)] + (["-t", str(dur)] if dur else []) + ["-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"]
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32).copy()

def place(buf, x, at):
    i = int(at * SR); j = min(len(buf), i + len(x))
    if j > i: buf[i:j] += x[: j - i]

def env(ts, vs, n):
    return np.interp(np.arange(n) / SR, ts, vs).astype(np.float32)

def build_mix(narration, music, lead, end, music_start, out_wav, sfx=(), normalize=True):
    n = int(SR * end)
    vo = np.zeros(n, np.float32); place(vo, read(narration), lead)
    mix = vo.copy()
    if music:
        mus = np.zeros(n, np.float32); place(mus, read(music, 0, end), music_start)
        mus *= env([0, music_start, music_start + 2.7, end - 5, end], [0, 0, 1, 1, 0], n)
        lvl = np.sqrt(np.convolve(vo ** 2, np.ones(2400) / 2400, "same"))
        talk = np.convolve((lvl > 0.01).astype(np.float32), np.ones(16800) / 16800, "same")
        mix += mus * (1 - DUCK * np.clip(talk * 1.5, 0, 1)) * MUSIC_BED
    for s in sfx:
        place(mix, read(s["file"]) * float(s.get("gain", 1.0)), float(s["at"]))
    mix /= max(1.0, np.abs(mix).max() / 0.95)
    raw = Path(out_wav).with_suffix(".raw.wav"); Path(out_wav).parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(raw), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
    af = ["-af", LOUDNESS] if normalize else []   # normalize=False: keep relative levels; do a linear two-pass loudnorm on the final film instead
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(raw)] + af + ["-ar", "48000", "-ac", "2", str(out_wav)], check=True)
    raw.unlink()

def smart_chunks(tw, max_words=MAX_WORDS):
    """Split a line's words at sentence ends first, then at commas/ellipses/colons, then in halves, until every chunk fits."""
    def split(ws, marks):
        out, cur = [], []
        for w in ws:
            cur.append(w)
            if w.endswith(marks): out.append(cur); cur = []
        if cur: out.append(cur)
        return out
    def fit(ws):
        if len(ws) <= max_words: return [ws]
        for marks in ((".", "?", "!"), (",", "...", ":", ";")):
            parts = split(ws, marks)
            if len(parts) > 1:
                merged = []
                for p in parts:   # glue very short pieces onto the previous one when it still fits
                    if merged and len(merged[-1]) + len(p) <= max_words: merged[-1] = merged[-1] + p
                    else: merged.append(p)
                if len(merged) > 1: return [c for m in merged for c in fit(m)]
        h = (len(ws) + 1) // 2
        return fit(ws[:h]) + fit(ws[h:])
    return fit(tw)

def build_cues(timing, words, lead, smart=False):
    cues = []
    for l in timing["lines"]:
        ws = [x for x in words if x["line"] == l["id"]]
        tw = l["text"].split()
        if smart: chunks = smart_chunks(tw)
        else: chunks = [tw] if len(tw) <= MAX_WORDS else [tw[: len(tw) // 2], tw[len(tw) // 2:]]
        k = 0
        for ch in chunks:
            a = ws[min(k, len(ws) - 1)]["s"]; b = ws[min(k + len(ch), len(ws)) - 1]["e"]; k += len(ch)
            cues.append({"start": round(a + lead - 0.05, 2), "end": round(b + lead + 0.35, 2), "text": " ".join(ch)})
    for i in range(len(cues) - 1):
        cues[i]["end"] = min(cues[i]["end"], cues[i + 1]["start"] - 0.02)
    return cues

def srt(cues):
    def ts(x):
        h, m, s = int(x // 3600), int(x % 3600 // 60), x % 60
        return f"{h:02d}:{m:02d}:{int(s):02d},{int(round((s - int(s)) * 1000)):03d}"
    return "\n".join(f"{i + 1}\n{ts(c['start'])} --> {ts(c['end'])}\n{c['text']}\n" for i, c in enumerate(cues))

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--narration", required=True, help="folder with narration.wav, narration_timing.json, narration_words.json")
    ap.add_argument("--music"); ap.add_argument("--music-start", type=float, default=None)
    ap.add_argument("--lead", type=float, default=0.0); ap.add_argument("--end", type=float, required=True)
    ap.add_argument("--out-public", required=True); ap.add_argument("--captions", required=True); ap.add_argument("--srt", required=True)
    ap.add_argument("--sfx"); ap.add_argument("--smart-split", action="store_true", help="split captions at sentence/comma breaks (max 7 words)")
    ap.add_argument("--no-loudnorm", action="store_true", help="skip the single-pass loudnorm (it lifts quiet passages); normalize the final film linearly instead")
    a = ap.parse_args()
    N = Path(a.narration)
    sfx = json.loads(Path(a.sfx).read_text()) if a.sfx else []
    build_mix(N / "narration.wav", a.music, a.lead, a.end, a.music_start if a.music_start is not None else a.lead + 0.3, Path(a.out_public) / "mix.wav", sfx, normalize=not a.no_loudnorm)
    cues = build_cues(json.loads((N / "narration_timing.json").read_text()), json.loads((N / "narration_words.json").read_text()), a.lead, smart=a.smart_split)
    Path(a.captions).parent.mkdir(parents=True, exist_ok=True); Path(a.captions).write_text(json.dumps({"total": a.end, "cues": cues}, indent=1))
    Path(a.srt).parent.mkdir(parents=True, exist_ok=True); Path(a.srt).write_text(srt(cues))
    print("cues", len(cues), "mix ->", Path(a.out_public) / "mix.wav")
