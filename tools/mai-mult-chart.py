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
    'andrei': dict(gap=0.7, band=(30, 8000)),
    'razvan-m': dict(gap=0.65, band=(30, 400)),
    'vlad': dict(gap=0.45, band=(150, 6000)),
    'razvan-r': dict(gap=0.45, band=(150, 5000)),
    'gion': dict(gap=0.45, band=(150, 5000)),
}
GLOBAL_GAP = 0.16  # no two notes closer than this, any lanes
MAX_PER_SEC = 2.1  # overall density cap per 4 s window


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


def main():
    out_path, specs = sys.argv[1], sys.argv[2:]
    cands = []
    for spec in specs:
        lane, path = spec.split('=', 1)
        cfg = LANES[lane]
        for t, s in onsets(load(path), cfg['band'], cfg['gap']):
            if t > 1.0:
                cands.append((t, s, lane))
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
