"""Voice lines for SCREEN SHARE. via the piper_tts tool (cast: Priya lessac, Aiden ryan-high, Dev bryce, Theo joe, Veronica amy).
Usage: python make_vo.py [line_id ...]   (no args = all lines)"""
import subprocess, sys, json
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[4]))
from tools.tool_registry import registry

OUT = Path(__file__).parent / "vo"
N = "loudnorm=I=-16:TP=-1.5"
# Kokoro-82M (local, Apache-2.0; ~/.kokoro) replaced Piper for this film: more human delivery (user, 2026-11-29).
# "kokoro:<voice>" entries use Kokoro; the 2nd value is Kokoro speed (1.0 normal); per-line speed= overrides it.
CAST = {
    "priya":    ("kokoro:af_heart", 1.0, f"highpass=f=80,{N}"),
    "aiden":    ("kokoro:am_puck", 1.0, f"highpass=f=70,{N}"),
    "dev":      ("kokoro:am_michael", 1.0, f"highpass=f=70,{N}"),
    "theo":     ("kokoro:am_fenrir", 1.0, f"highpass=f=70,{N}"),
    "veronica": ("kokoro:af_bella", 1.0, f"highpass=f=80,{N}"),
}
# SCREEN SHARE. script (user, 2026-11-28) + approved ending c1. Split takes (…a/…b) carry the written pauses.
MUFFLE = "lowpass=f=1100,lowpass=f=1100,highpass=f=250,volume=0.7"   # muted-mic voice (viewers hear it, the call doesn't)
LINES = {
    "P1":  dict(role="priya", text="Good morning, everyone! Let's get started."),
    "D1":  dict(role="dev", text="Morning!"),
    "T1":  dict(role="theo", text="Hey guys!"),
    "V1":  dict(role="veronica", text="Good morning!"),
    "P2":  dict(role="priya", text="Aiden, would you mind sharing the report with us? Just share your screen."),
    "A1":  dict(role="aiden", text="Absolutely, Priya! One second."),
    "P3a": dict(role="priya", text="Aiden…", tts="Aiden,", speed=0.9),
    "P3b": dict(role="priya", text="is that our quarterly report?", tts="Is that... our quarterly report?", speed=0.95),
    "A2":  dict(role="aiden", text="Oh… sorry, sorry. Just a second.", tts="Oh... sorry, sorry. Just a second...", speed=0.95),  # flustered
    "A3a": dict(role="aiden", text="Wait…", tts="Wait...", speed=0.9),
    "A3b": dict(role="aiden", text="why isn't this closing?", tts="Why isn't this... closing?", speed=0.92),  # confused
    "A4":  dict(role="aiden", text="Uh… my computer seems to be having a little issue.", tts="Uh... my computer seems to be having... a little issue.", speed=0.92),  # sheepish
    "P4a": dict(role="priya", text="Aiden…", tts="Aiden,", speed=0.85),
    "P4b": dict(role="priya", text="are you playing video games during our meeting?!", tts="Are you playing video games... during our meeting?!"),
    "A5":  dict(role="aiden", text="No, no! I was just testing something!", speed=1.08),  # defensive, fast
    "D2":  dict(role="dev", text="Bro is testing his driving skills!", extra=MUFFLE),
    "T2":  dict(role="theo", text="At least he's got good graphics!", extra=MUFFLE),
    "A6":  dict(role="aiden", text="Actually, Veronica will share her screen!"),
    "V2a": dict(role="veronica", text="Me?!", tts="Me?!"),
    "V2b": dict(role="veronica", text="Oh… I think… my internet—", tts="Oh... I think... my internet is", speed=1.05),  # cut mid-sentence in cut_v2b()
    "P5a": dict(role="priya", text="…Dev?", tts="Dev?", speed=0.9),
    "P5b": dict(role="priya", text="Theo?", tts="Theo?", speed=0.9),
}

_KOKORO = None
def kokoro_wav(voice, text, speed, out):
    """Kokoro-82M via kokoro-onnx (model files in ~/.kokoro)."""
    global _KOKORO
    import wave, numpy as np
    from kokoro_onnx import Kokoro
    if _KOKORO is None:
        _KOKORO = Kokoro(str(Path.home() / ".kokoro/kokoro-v1.0.onnx"), str(Path.home() / ".kokoro/voices-v1.0.bin"))
    a, sr = _KOKORO.create(text, voice=voice, speed=speed, lang="en-us")
    with wave.open(str(out), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes())
    return sr


def ph_wav(model, ph, ls, out):
    """ph: list of phoneme chunks (espeak IPA); joined with short gaps."""
    import wave, numpy as np
    from piper import PiperVoice, SynthesisConfig
    v = PiperVoice.load(str(Path.home() / ".piper/models" / f"{model}.onnx"))
    sr = v.config.sample_rate; parts = []
    for chunk in ph:
        a = np.asarray(v.phoneme_ids_to_audio(v.phonemes_to_ids(list(chunk)), SynthesisConfig(length_scale=ls)), float)
        parts += [a, np.zeros(int(sr * 0.08))]
    a = np.concatenate(parts)
    with wave.open(str(out), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes())


def main(ids):
    registry.discover()
    tts = registry._tools["piper_tts"]
    log = {}
    for lid in ids:
        L = LINES[lid]; role, text = L["role"], L["text"]
        model, ls, post = CAST[role]
        tts_text = L.get("tts") or text
        ls = L.get("ls") or ls
        ss = L.get("ss", 0.2)
        trim = "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.04,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.04,areverse"
        if L.get("extra"):
            trim = trim + "," + L["extra"]
        raw = OUT / f"{lid}_raw.wav"
        sr_in = 22050
        if model.startswith("kokoro:"):
            ls = L.get("speed", ls)
            sr_in = kokoro_wav(model.split(":", 1)[1], tts_text, ls, raw)
        elif L.get("ph"):  # direct phoneme synthesis (Dev's voice can't laugh from text)
            ph_wav(model, L["ph"], ls, raw)
        else:
            r = tts.execute({"text": tts_text, "model": model, "length_scale": ls, "sentence_silence": ss, "output_path": str(raw)})
            if not r.success:
                raise SystemExit(f"{lid}: {r.error}")
        if L.get("pitch"):
            k = 2 ** (L["pitch"] / 12)
            post = f"asetrate={sr_in}*{k:.4f},aresample={sr_in},atempo={1 / k:.4f}," + post
        out = OUT / f"{lid}.wav"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(raw), "-af",
                        f"{post},{trim},aresample=44100", "-ac", "1", str(out)], check=True)
        d = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(out)]))
        log[lid] = {"role": role, "model": model, "length_scale": ls, "text": text, "tts_text": tts_text, "duration": round(d, 3)}
        print(f"{lid} {role:12s} {d:5.2f}s  {text}")
    p = OUT / "vo_log.json"
    old = json.loads(p.read_text()) if p.exists() else {}
    old.update(log); p.write_text(json.dumps(old, indent=2))

if __name__ == "__main__":
    main(sys.argv[1:] or list(LINES))
