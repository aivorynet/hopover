"""Music bed for the Hopover master trailer, made in code (no samples, no licence questions).
Copied from the JAI trailer; only the section times changed.

120 BPM, one bar = 2 s, so the sections land on the cuts of the master (cuts/master.js):
  0-10 s    what + choose : pad + plucked arpeggio, hats from 4 s, a riser into the wipe at 10 s
  10-14 s   pairing code  : kick, bass, sidechained pad
  14-20.5 s moving, done  : full groove with clap, a riser into the break
  20.5-26 s free          : break, no drums, half-time plucks
  26-30 s   end           : one chord hit, rings out
Usage: python music.py out/music-master.wav [--bpm 120] [--dur 30]
Output: 48 kHz stereo 16-bit WAV, peak -1 dBFS (mix.mjs sets the level).
"""
import sys, wave
import numpy as np
from scipy.signal import butter, sosfilt

SR = 48000
out = sys.argv[1] if len(sys.argv) > 1 else "out/music-master.wav"
BPM = 120.0
DUR = 30.0
BEAT = 60.0 / BPM
BAR = 4 * BEAT
N = int(SR * DUR)
rng = np.random.default_rng(7)
L = np.zeros(N)
R = np.zeros(N)
KL = np.zeros(N)   # kick bus: not ducked
KR = np.zeros(N)


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def add(sig, t0, gain=1.0, pan=0.0, kick_bus=False):
    i = int(t0 * SR)
    if i >= N:
        return
    s = sig[: N - i] * gain
    bl, br = (KL, KR) if kick_bus else (L, R)
    bl[i:i + len(s)] += s * np.sqrt(0.5 * (1 - pan))
    br[i:i + len(s)] += s * np.sqrt(0.5 * (1 + pan))


def lp(x, f, order=2):
    return sosfilt(butter(order, f, "low", fs=SR, output="sos"), x)


def hp(x, f, order=2):
    return sosfilt(butter(order, f, "high", fs=SR, output="sos"), x)


def env(n, a, d_tau):
    t = np.arange(n) / SR
    e = np.exp(-t / d_tau)
    na = max(1, int(a * SR))
    e[:na] *= np.linspace(0, 1, na)
    return e


# F major colour: Fmaj9, Am7, Dm9, Bbmaj7(#11-ish) - bright, calm, a little "productive"
CHORDS = [[53, 57, 60, 64, 67], [57, 60, 64, 67, 71], [50, 57, 60, 64, 65], [46, 53, 57, 62, 64]]


def chord_at(t):
    return CHORDS[int(t // BAR) % 4]


def section(t):
    return "write" if t < 10 else "send" if t < 14 else "done" if t < 20.5 else "why" if t < 26 else "end"


# ---- pad: detuned saw-ish partials, low-passed, slow attack; one per bar ----
def pad(notes, length):
    n = int(length * SR)
    t = np.arange(n) / SR
    x = np.zeros(n)
    for m in notes[1:]:
        for det in (-0.08, 0.0, 0.08):
            f = hz(m + det)
            for k in range(1, 6):
                x += np.sin(2 * np.pi * f * k * t + rng.uniform(0, 6.28)) / (k * 1.6)
    x = lp(x, 1600)
    a = np.minimum(1, t / 0.6) * np.minimum(1, (length - t) / 0.4)
    return x * a * 0.018


# ---- pluck: sine + octave, fast decay ----
def pluck(m, tau=0.18):
    n = int(0.9 * SR)
    t = np.arange(n) / SR
    f = hz(m)
    x = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t) + 0.12 * np.sin(2 * np.pi * 3 * f * t)
    return x * env(n, 0.003, tau) * 0.16


def kick():
    n = int(0.45 * SR)
    t = np.arange(n) / SR
    f = 45 + 95 * np.exp(-t / 0.035)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * env(n, 0.001, 0.16) * 0.9


def hat(open_=False):
    n = int((0.18 if open_ else 0.05) * SR)
    x = hp(rng.standard_normal(n), 7000, 4)
    return x * env(n, 0.001, 0.06 if open_ else 0.014) * 0.07


def clap():
    n = int(0.25 * SR)
    x = sosfilt(butter(2, [900, 3200], "band", fs=SR, output="sos"), rng.standard_normal(n))
    e = env(n, 0.001, 0.07)
    for d in (0.0, 0.011, 0.022):  # three hands
        i = int(d * SR)
        e[i:i + 40] += 0.6
    return x * e * 0.18


def bass(m, length):
    n = int(length * SR)
    t = np.arange(n) / SR
    f = hz(m - 12)
    x = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2 * f * t)
    return lp(x, 500) * env(n, 0.004, 0.22) * 0.32


def riser(t0, t1):
    n = int((t1 - t0) * SR)
    t = np.arange(n) / SR
    x = hp(rng.standard_normal(n), 2500, 2)
    return x * (t / t[-1]) ** 2.2 * 0.08


kicks = []
nbars = int(DUR // BAR) + 1
for b in range(nbars):
    tb = b * BAR
    sec = section(tb + 0.01)
    notes = chord_at(tb)
    if sec != "end":
        add(pad(notes, BAR + 0.3), tb, 1.0, -0.2)
        add(pad(notes, BAR + 0.3), tb + 0.01, 0.9, 0.25)
    for s in range(8):                      # eighth notes
        t = tb + s * BEAT / 2
        if t >= DUR or section(t) == "end":
            continue
        sc = section(t)
        arp = [notes[2], notes[3], notes[4], notes[3] + 12, notes[2] + 12, notes[4], notes[3], notes[1] + 12]
        if sc == "why" and s % 2:
            continue                        # half time in the break
        add(pluck(arp[s] + 12, 0.16), t, 0.9 if sc != "why" else 1.1, [-0.5, 0.5][s % 2])
        add(pluck(arp[s] + 12, 0.16), t + 0.75 * BEAT, 0.22, [0.6, -0.6][s % 2])   # dotted-eighth echo
        if t >= 4 and sc in ("write", "send", "done") and s % 2 == 1:
            add(hat(), t, 1.0, 0.3)
        if sc in ("send", "done"):
            add(bass(notes[0], BEAT / 2), t, 1.0 if s % 2 == 0 else 0.7, 0)
            if s % 2 == 0:
                add(kick(), t, 1.0, 0, kick_bus=True)
                kicks.append(t)
            if sc == "done" and s in (2, 6):
                add(clap(), t, 1.0, -0.1)
            if s == 7:
                add(hat(True), t, 1.0, -0.3)

add(riser(8.0, 10.0), 8.0, 1.0, 0)
add(riser(19.0, 20.5), 19.0, 0.6, 0)

# end: one chord hit + kick at 26 s, rings out
end_t = 26.0
add(kick(), end_t, 1.0, 0, kick_bus=True)
for m in [41, 53, 57, 60, 64, 67, 72]:
    n = int(4 * SR)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * hz(m) * t) + 0.3 * np.sin(2 * np.pi * 2 * hz(m) * t)
    add(lp(x, 2500) * env(n, 0.004, 1.2) * 0.07, end_t, 1.0, rng.uniform(-0.5, 0.5))

# sidechain: duck everything but the kick a little after each kick (pump)
duck = np.ones(N)
for k in kicks:
    i = int(k * SR)
    n = min(int(0.3 * SR), N - i)
    duck[i:i + n] = np.minimum(duck[i:i + n], 1 - 0.45 * np.exp(-np.arange(n) / SR / 0.09))
L *= duck
R *= duck
L += KL
R += KR

# fade out the last 0.8 s, normalise to -1 dBFS
fade = np.ones(N)
fn = int(0.8 * SR)
fade[-fn:] = np.linspace(1, 0, fn)
L *= fade
R *= fade
peak = max(np.abs(L).max(), np.abs(R).max())
g = 10 ** (-1 / 20) / peak
pcm = (np.stack([L, R], 1) * g * 32767).astype(np.int16)
with wave.open(out, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print(out, f"{DUR} s, {len(kicks)} kicks")
