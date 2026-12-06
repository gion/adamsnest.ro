"""Build a tap chart for the rhythm game from Demucs stems.

usage: python tools/mai-mult-chart.py OUT.json lane=path.wav [lane=path.wav ...]
Onsets per stem by spectral flux, gated by the stem's own loudness (so a lane
only has notes while that member actually plays), thinned per lane and overall.
"""
import json
import sys

import numpy as np
import soundfile as sf
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import stft

SR = 22050
HOP = 256
FPS = SR / HOP

# Per-lane tuning: minimum gap between notes (s) and flux band (Hz).
LANES = {
    'andrei': dict(gap=0.9, band=(30, 8000), w=0.6),
    'razvan-m': dict(gap=0.85, band=(30, 400)),
    'vlad': dict(gap=0.6, band=(150, 6000)),
    'razvan-r': dict(gap=0.6, band=(150, 5000)),
    'gion': dict(gap=0.6, band=(150, 5000)),
}
GLOBAL_GAP = 0.28  # no two notes closer than this, any lanes
MAX_PER_SEC = 1.35  # overall density cap per 4 s window
SNAP = 2  # subdivisions per beat notes snap to (2 = eighths)


def load(path):
    x, sr = sf.read(path, always_2d=True)
    x = x.mean(axis=1)
    if sr != SR:
        n = int(len(x) * SR / sr)
        x = np.interp(np.linspace(0, len(x) - 1, n), np.arange(len(x)), x)
    return x


def onsets(x, band, gap):
    f, _, Z = stft(x, fs=SR, nperseg=1024, noverlap=1024 - HOP, boundary=None)
    m = np.log1p(100 * np.abs(Z[(f >= band[0]) & (f <= band[1])]))
    flux = np.maximum(0, np.diff(m, axis=1)).sum(axis=0)
    flux = np.concatenate([[0], flux])
    flux /= flux.max() + 1e-9
    # loudness gate: stem must be reasonably present
    rms = np.sqrt(uniform_filter1d(x ** 2, size=HOP * 8)[::HOP][: len(flux)])
    rms = np.pad(rms, (0, max(0, len(flux) - len(rms))))
    db = 20 * np.log10(rms + 1e-9)
    gate = db > (np.percentile(db, 95) - 20)
    thr = uniform_filter1d(flux, size=int(FPS * 1.5)) * 1.5 + 0.06
    peaks = (flux == maximum_filter1d(flux, size=int(FPS * 0.1))) & (flux > thr) & gate
    idx = np.nonzero(peaks)[0]
    times, strength = idx / FPS, flux[idx]
    out = []
    for t, s in sorted(zip(times, strength), key=lambda p: -p[1]):
        if all(abs(t - o[0]) >= gap for o in out):
            out.append((t, s))
    return sorted(out)


def onset_env(x):
    f, _, Z = stft(x, fs=SR, nperseg=1024, noverlap=1024 - HOP, boundary=None)
    m = np.log1p(100 * np.abs(Z))
    e = np.concatenate([[0], np.maximum(0, np.diff(m, axis=1)).sum(axis=0)])
    e -= uniform_filter1d(e, size=int(FPS))
    return np.maximum(e, 0) / (e.std() + 1e-9)


def beats(x):
    """Ellis-style DP beat tracker on the drum stem's onset envelope."""
    env = onset_env(x)
    lags = np.arange(int(FPS * 60 / 180), int(FPS * 60 / 70))
    ac = np.array([np.dot(env[:-l], env[l:]) for l in lags])
    bpm_w = np.exp(-0.5 * (np.log2(60 * FPS / lags / 110)) ** 2)  # prefer ~110 bpm
    period = lags[np.argmax(ac * bpm_w)]
    n = len(env)
    score = env.copy()
    back = np.full(n, -1)
    tight = 100.0
    for i in range(n):
        lo, hi = i - 2 * period, i - period // 2
        if lo < 0:
            continue
        prev = np.arange(lo, hi)
        pen = -tight * np.log((i - prev) / period) ** 2
        cand = score[prev] + pen
        j = np.argmax(cand)
        score[i] = env[i] + cand[j]
        back[i] = prev[j]
    i = int(np.argmax(score[-period * 2:]) + n - period * 2)
    out = []
    while i >= 0:
        out.append(i)
        i = back[i]
    b = np.array(out[::-1]) / FPS
    print('tempo', round(60 * FPS / period, 1), 'bpm,', len(b), 'beats')
    return b


def grid(b):
    g = [b[0]]
    for a, c in zip(b[:-1], b[1:]):
        for k in range(1, SNAP + 1):
            g.append(a + (c - a) * k / SNAP)
    return np.array(g)


def main():
    out_path, specs = sys.argv[1], sys.argv[2:]
    stems = dict(spec.split('=', 1) for spec in specs)
    G = grid(beats(load(stems['andrei'])))
    cands = []
    for spec in specs:
        lane, path = spec.split('=', 1)
        cfg = LANES[lane]
        for t, s in onsets(load(path), cfg['band'], cfg['gap']):
            if t > 1.0:
                j = np.argmin(np.abs(G - t))
                if abs(G[j] - t) < 0.09:
                    on_beat = j % SNAP == 0
                    cands.append((float(G[j]), s * cfg.get('w', 1) * (1.3 if on_beat else 1), lane))
    # strongest first, respect global gap + density
    chosen = []
    times = []
    for t, s, lane in sorted(cands, key=lambda c: -c[1]):
        if any(abs(t - u) < GLOBAL_GAP for u in times):
            continue
        if sum(1 for u in times if abs(t - u) < 2) >= MAX_PER_SEC * 4:
            continue
        chosen.append((round(t, 3), lane))
        times.append(t)
    chosen.sort()
    chart = {lane: [t for t, l in chosen if l == lane] for lane in LANES}
    json.dump({'notes': [[t, l] for t, l in chosen]}, open(out_path, 'w'))
    print(len(chosen), {k: len(v) for k, v in chart.items()}, 'last', chosen[-1][0] if chosen else None)


if __name__ == '__main__':
    main()
