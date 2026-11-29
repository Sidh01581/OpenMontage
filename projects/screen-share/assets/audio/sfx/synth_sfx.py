"""SCREEN SHARE. sound effects + diegetic game audio, synthesized locally (no music score, no paid SFX).
Reuses LATER's primitives; join chime / unmute click / emoji pop / giggles copied from EOD., mouse clicks from
QUICK SYNC., error chime from LATER. Run (repo root, PATH=.venv/bin:$PATH): python projects/screen-share/assets/audio/sfx/synth_sfx.py"""
import sys
from pathlib import Path
import numpy as np

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parents[3] / "later/assets/audio/sfx"))
import synth_library as L  # noqa: E402

L.OUT = HERE
SR = L.SR


def share_start():
    """'Screen share started': soft two-note descending blip."""
    out = np.zeros(int(SR * 0.5))
    L.place(out, 0.5 * L.tone(988, 0.25, 0.08, partials=((1, 1), (2, 0.2))), 0)
    L.place(out, 0.5 * L.tone(1319, 0.3, 0.1, partials=((1, 1), (2, 0.2))), 0.09)
    return out


def game_loop(dur=12.0):
    """The game on Aiden's PC: revving engine + driving synth loop (128 bpm), arcade-loud."""
    n = int(SR * dur); t = np.arange(n) / SR
    rpm = 95 + 18 * np.sin(2 * np.pi * 0.37 * t) + 8 * np.sin(2 * np.pi * 1.1 * t)
    ph = 2 * np.pi * np.cumsum(rpm) / SR
    engine = 0.35 * (np.sign(np.sin(ph)) * 0.5 + np.sin(2 * ph) * 0.4 + np.sin(3.01 * ph) * 0.2)
    engine += 0.12 * L.band(n, 80, 900, seed=4)
    beat = 60 / 128; out = engine
    music = np.zeros(n)
    bass = [55, 55, 65.4, 49]
    for k in range(int(dur / beat)):
        at = k * beat
        kick = L.tone(60, 0.25, 0.08) * 0.9
        L.place(music, kick, at)
        if k % 2: L.place(music, 0.25 * L.band(int(SR * 0.08), 4000, 9000, seed=k) * L.env(int(SR * 0.08), 0.001, 0.03), at)
        f = bass[(k // 4) % 4]
        nn = int(SR * beat * 0.9); tt = np.arange(nn) / SR
        L.place(music, 0.22 * np.sign(np.sin(2 * np.pi * f * 2 * tt)) * L.env(nn, 0.005, 0.12), at)
        lead = [440, 523, 659, 587][k % 4]
        L.place(music, 0.08 * np.sin(2 * np.pi * lead * tt) * L.env(nn, 0.01, 0.1), at + beat / 2)
    return out + music


def tire_screech():
    n = int(SR * 0.9); t = np.arange(n) / SR
    f = 1900 + 500 * np.sin(2 * np.pi * 7 * t)
    x = 0.4 * np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.5 * L.band(n, 1500, 5000, seed=8)
    return x * L.env(n, 0.03, 0.25)


def leave_blip():
    """'X left the meeting': two soft descending notes."""
    out = np.zeros(int(SR * 0.5))
    L.place(out, 0.5 * L.tone(1047, 0.25, 0.08, partials=((1, 1), (2, 0.2))), 0)
    L.place(out, 0.5 * L.tone(698, 0.35, 0.12, partials=((1, 1), (2, 0.2))), 0.1)
    return out


def horn():
    n = int(SR * 0.7); t = np.arange(n) / SR
    x = sum(np.sign(np.sin(2 * np.pi * f * t)) * a for f, a in ((392, 0.3), (494, 0.25)))
    return x * L.env(n, 0.01, 0.06)


def freeze_stutter(src, dur=1.2, grain=0.075):
    """Frozen PC audio: one short grain of the game loop repeated (the classic stuck-buffer buzz)."""
    g = src[int(SR * 3.0): int(SR * (3.0 + grain))].copy()
    reps = int(dur / grain)
    return np.tile(g, reps) * np.linspace(1, 0.8, reps * len(g))


if __name__ == "__main__":
    L.write("share_start", share_start())
    gl = game_loop()
    L.write("game_loop", gl)
    L.write("tire_screech", tire_screech())
    L.write("horn", horn())
    L.write("leave_blip", leave_blip())
    L.write("freeze_stutter", freeze_stutter(gl))
    print("ok")
