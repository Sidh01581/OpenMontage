"""Rough prosody check (numpy autocorrelation F0): mean pitch (Hz), pitch range (semitones, 10-90 pct), voiced time.
Upbeat reads = higher mean + wider range; confused/struggling = lower, flatter, slower. Usage: python prosody.py a.wav ..."""
import sys, wave, numpy as np
def f0_track(p):
    w = wave.open(p); sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float)
    if w.getnchannels() > 1: x = x.reshape(-1, w.getnchannels()).mean(1)
    hop, win = int(sr * 0.01), int(sr * 0.04); f0 = []
    for i in range(0, len(x) - win, hop):
        s = x[i:i + win] - x[i:i + win].mean()
        if np.sqrt((s ** 2).mean()) < 300: continue
        ac = np.correlate(s, s, "full")[win - 1:]; lo, hi = int(sr / 350), int(sr / 70)
        k = lo + np.argmax(ac[lo:hi])
        if ac[k] > 0.45 * ac[0]: f0.append(sr / k)
    return np.array(f0), len(x) / sr
for p in sys.argv[1:]:
    f, d = f0_track(p)
    if len(f) < 5: print(p, "no voiced frames"); continue
    st = 12 * np.log2(np.percentile(f, 90) / np.percentile(f, 10))
    print(f"{p:28s} mean {np.median(f):6.1f} Hz  range {st:4.1f} st  dur {d:4.2f}s")
