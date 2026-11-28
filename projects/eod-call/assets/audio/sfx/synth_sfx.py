"""EOD. sound effects, synthesized locally (no music, no paid SFX). Uses LATER's primitives.
Run (from repo root, PATH=.venv/bin:$PATH): python projects/eod-call/assets/audio/sfx/synth_sfx.py"""
import subprocess, sys
from pathlib import Path
import numpy as np

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parents[3] / "later/assets/audio/sfx"))
sys.path.insert(0, str(HERE.parent))
import synth_library as L  # noqa: E402

L.OUT = HERE
SR = L.SR


def join_chime():
    """Video-call 'X joined': two soft rising bell notes (E6 -> A6)."""
    out = np.zeros(int(SR * 0.7))
    bell = ((1, 1.0), (2.0, 0.25), (3.01, 0.08))
    L.place(out, 0.55 * L.tone(1318.5, 0.35, 0.12, partials=bell, a=0.004), 0.0)
    L.place(out, 0.6 * L.tone(1760.0, 0.55, 0.2, partials=bell, a=0.004), 0.11)
    return out


def emoji_pop():
    """Reaction emoji: short bubbly upward blip + tiny click."""
    n = int(SR * 0.12); t = np.arange(n) / SR
    f = 420 + 900 * (t / t[-1]) ** 0.6
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * L.env(n, 0.002, 0.035)
    return 0.7 * x


def unmute_click():
    """Soft UI click when a mic unmutes."""
    return 0.6 * L.click(freq=1800, dur=0.04, body=0.6, noise=0.3, dec=0.008)


def record_scratch():
    """Needle drag: noisy band sweep down then up (vinyl 'wicka'), ends abruptly."""
    n = int(SR * 0.42); t = np.arange(n) / SR
    rate = np.interp(t, [0, 0.16, 0.30, 0.42], [1.6, 0.35, 1.3, 0.2])
    ph = np.cumsum(rate) / SR
    tone = np.sin(2 * np.pi * 380 * ph * 3) * 0.5 + np.sign(np.sin(2 * np.pi * 190 * ph * 3)) * 0.15
    grit = L.band(n, 600, 4500, seed=3) * 0.55
    x = (tone + grit) * (0.4 + 0.6 * rate / rate.max()) * L.env(n, 0.004, 0.03)
    return x


def bonk():
    """Cartoon bonk: hollow wood knock with a quick pitch drop."""
    n = int(SR * 0.45); t = np.arange(n) / SR
    f = 520 * np.exp(-t * 5) + 180
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)
    x += 0.35 * np.sin(2 * np.pi * np.cumsum(f * 2.7) / SR) * np.exp(-t * 18)
    knock = L.band(int(SR * 0.03), 800, 3000, seed=9) * L.env(int(SR * 0.03), 0.0005, 0.01)
    x[: len(knock)] += 0.6 * knock
    return x


def giggle(model, ph, out_name, pitch=0.0):
    """Muffled giggle through a muted mic: Piper phoneme 'hee-hee', band-limited and dulled."""
    import make_vo as M
    raw = HERE / f"{out_name}_raw.wav"
    M.ph_wav(model, ph, 0.75, raw)
    k = 2 ** (pitch / 12)
    af = (f"asetrate=22050*{k:.4f},aresample=22050,atempo={1 / k:.4f}," if pitch else "") + \
         "highpass=f=250,lowpass=f=900,lowpass=f=900,aecho=0.6:0.4:18:0.25,volume=0.9,aresample=44100"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(raw), "-af", af, "-ac", "1", str(HERE / f"{out_name}.wav")], check=True)
    raw.unlink()


if __name__ == "__main__":
    L.write("join_chime", join_chime())
    L.write("emoji_pop", emoji_pop())
    L.write("record_scratch", record_scratch())
    L.write("unmute_click", unmute_click())
    L.write("bonk", bonk())
    giggle("en_US-bryce-medium", ["hˈiː hiː hiː", "hˈɪ hɪ hɪ hɪ", "hˈiː hiː"], "giggle_dev", pitch=1)
    giggle("en_US-joe-medium", ["hˈɛ hɛ hɛ hɛ", "hˈiː hiː hiː"], "giggle_theo", pitch=0.5)
    giggle("en_US-amy-medium", ["hˈiː hiː hiː hiː", "hˈɪ hɪ hɪ"], "veronica_giggle", pitch=1)
    print("ok")
