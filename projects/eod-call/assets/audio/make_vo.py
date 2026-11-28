"""Voice lines for EOD. via the piper_tts tool (cast: Priya lessac, Aiden ryan-high).
Usage: python make_vo.py [line_id ...]   (no args = all lines)"""
import subprocess, sys, json
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[4]))
from tools.tool_registry import registry

OUT = Path(__file__).parent / "vo"
N = "loudnorm=I=-16:TP=-1.5"
CAST = {
    "priya":    ("en_US-lessac-medium", 0.95, f"highpass=f=90,{N}"),
    "aiden":    ("en_US-ryan-high", 0.88, f"highpass=f=80,{N}"),
    "dev":      ("en_US-bryce-medium", 0.9, f"highpass=f=80,bass=g=2,{N}"),
    "theo":     ("en_US-joe-medium", 0.92, f"highpass=f=90,{N}"),
    "veronica": ("en_US-amy-medium", 0.92, f"highpass=f=100,{N}"),
}
# Revision 2 script (61 s). Lines with a written pause are split (…a / …b) and spaced in cues/film.json.
LINES = {
    "P1":  dict(role="priya", text="Good morning, everyone! Let's quickly go over the new project.", ss=0.25),
    "D1":  dict(role="dev", text="Morning!"),
    "T1":  dict(role="theo", text="Hey everyone!"),
    "V1":  dict(role="veronica", text="Good morning!"),
    "P2":  dict(role="priya", text="Aiden, welcome to the team! Hope you're settling in.", ss=0.25),
    "A1":  dict(role="aiden", text="Thanks! Everyone's been super helpful.", ss=0.2),
    "P3":  dict(role="priya", text="Okay, we need to finish the project. Can we get this done by EOD?", tts="Okay, we need to finish the project. Can we get this done by E.O.D.?", ss=0.25),
    "A2":  dict(role="aiden", text="Absolutely! We have plenty of time.", ls=0.85, ss=0.2),
    "P4":  dict(role="priya", text="Great! So we're all aligned?", ss=0.2),
    "A3a": dict(role="aiden", text="Yeah!", ph=["jˈɛːə!"], ls=2.2),  # text spellings come out "Yup"/"No"
    "A3b": dict(role="aiden", text="End of December should be totally doable!", ls=0.85),
    "D2a": dict(role="dev", text="Wait…", tts="Wait.", ls=1.25),
    "D2b": dict(role="dev", text="WHAT?", tts="What?!", ls=0.95),
    "T2":  dict(role="theo", text="Did he just say December?"),
    "P5a": dict(role="priya", text="Aiden…", tts="Aiden.", ls=1.1),
    "P5b": dict(role="priya", text="I meant End Of DAY!", tts="I meant, end of day!"),
    "A4a": dict(role="aiden", text="Ohhh…", ph=["ˈoːːːːː"], ls=2.2, extra="atempo=0.7"),  # Piper caps vowel length; gently stretched
    "A4b": dict(role="aiden", text="I thought you meant End Of December!", ls=0.88),
    "D3":  dict(role="dev", text="I wish!", ls=1.0, extra="volume=0.55,lowpass=f=5000"),
    "P6":  dict(role="priya", text="No, Aiden. We need it by 5 PM TODAY!", tts="No. Aiden. We need it by five P.M. today!", ss=0.2),  # kept take passed Whisper
    "A5":  dict(role="aiden", text="Oh! That's different. I might need some help then.", ss=0.2),
    "D4":  dict(role="dev", text="Someone get this guy a corporate dictionary!"),
    "T3":  dict(role="theo", text="He's been here five minutes and already changed the deadline!", ls=0.88),
    "V2":  dict(role="veronica", text="Honestly, I like his version better.", ls=0.95),
    "P7":  dict(role="priya", text="Okay, let's get back to work. Aiden, can you send the update by EOD?", tts="Okay, let's get back to work. Aiden, can you send the update by E.O.D.?", ss=0.25),
    "A6a": dict(role="aiden", text="Sure! Just confirming…", tts="Shure! Just confirming.", ss=0.1),  # kept take passed Whisper
    "A6b": dict(role="aiden", text="which EOD?", tts="Which EOD?"),  # kept take passed Whisper
}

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
        if L.get("pitch"):
            k = 2 ** (L["pitch"] / 12)
            post = f"asetrate=22050*{k:.4f},aresample=22050,atempo={1 / k:.4f}," + post
        trim = "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.04,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.04,areverse"
        if L.get("extra"):
            trim = trim + "," + L["extra"]
        raw = OUT / f"{lid}_raw.wav"
        if L.get("ph"):  # direct phoneme synthesis (Dev's voice can't laugh from text)
            ph_wav(model, L["ph"], ls, raw)
        else:
            r = tts.execute({"text": tts_text, "model": model, "length_scale": ls, "sentence_silence": ss, "output_path": str(raw)})
            if not r.success:
                raise SystemExit(f"{lid}: {r.error}")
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
