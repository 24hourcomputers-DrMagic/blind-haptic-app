#!/usr/bin/env python3
"""Generate short monophonic/stereo earcon WAV files for Haptic Letters.

Quadrant cues are stereo-panned to match the 2x4 home keyboard:
  Q1 Q2 Q3 Q4  (top row, left to right)    — brighter, slightly louder
  Q5 Q6 Q7 Q8  (bottom row, left to right) — darker, slightly quieter

Pan uses equal-power stereo (not HRTF). This is bundled, works fully offline,
and does not need a native spatializer. Playback is strongest on headphones.
See src/sounds/spatial.ts for the pan table and documented limits.
"""

from __future__ import annotations

import math
import struct
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets" / "cues"
SR = 22050

# equal-power pan: -1 left, 0 center, +1 right
QUADRANT_PAN = {
    1: -1.00,
    2: -0.33,
    3: 0.33,
    4: 1.00,
    5: -1.00,
    6: -0.33,
    7: 0.33,
    8: 1.00,
}

# top row is treated as "higher"; bottom as "lower"
QUADRANT_ELEVATION = {
    1: "top",
    2: "top",
    3: "top",
    4: "top",
    5: "bottom",
    6: "bottom",
    7: "bottom",
    8: "bottom",
}


def envelope(i: int, n: int, attack: float = 0.02, release: float = 0.08) -> float:
    t = i / SR
    dur = n / SR
    a = min(attack, dur * 0.3)
    r = min(release, dur * 0.4)
    if t < a and a > 0:
        return t / a
    if t > dur - r and r > 0:
        return max(0.0, (dur - t) / r)
    return 1.0


def tone_samples(freq: float, duration: float, volume: float = 0.45, slide: float | None = None, brightness: float = 1.0):
    n = int(SR * duration)
    samples = []
    harmonic = 0.15 * brightness
    for i in range(n):
        t = i / SR
        f = freq if slide is None else freq + (slide - freq) * (i / max(n - 1, 1))
        val = math.sin(2 * math.pi * f * t)
        val += harmonic * math.sin(2 * math.pi * f * 2 * t)
        samples.append(val * volume * envelope(i, n))
    return samples


def silence(duration: float):
    return [0.0] * int(SR * duration)


def concat(*parts):
    out = []
    for p in parts:
        out.extend(p)
    return out


def equal_power_gains(pan: float) -> tuple[float, float]:
    # pan in [-1, 1] → angle in [0, pi/2]
    clamped = max(-1.0, min(1.0, pan))
    angle = (clamped + 1.0) * (math.pi / 4.0)
    return math.cos(angle), math.sin(angle)


def to_stereo(mono, pan: float, elevation: str = "center"):
    left_g, right_g = equal_power_gains(pan)
    # Elevation is not representable in stereo pan alone. Approximate:
    # top = slightly louder; bottom = slightly quieter and already darker tones.
    elev = 1.06 if elevation == "top" else 0.88 if elevation == "bottom" else 1.0
    left = []
    right = []
    for s in mono:
        left.append(s * left_g * elev)
        right.append(s * right_g * elev)
    return left, right


def write_wav_stereo(name: str, left, right) -> int:
    n = min(len(left), len(right))
    path = OUT / f"{name}.wav"
    with wave.open(str(path), "w") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        frames = bytearray()
        for i in range(n):
            l = max(-1.0, min(1.0, left[i]))
            r = max(-1.0, min(1.0, right[i]))
            frames += struct.pack("<hh", int(l * 32767), int(r * 32767))
        w.writeframes(bytes(frames))
    return path.stat().st_size


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)

    # Mono sources for quadrant earcons (same rhythms as the original map)
    quadrant_mono = {
        1: tone_samples(261.63, 0.22, brightness=1.15),
        2: concat(tone_samples(329.63, 0.09, brightness=1.15), silence(0.07), tone_samples(329.63, 0.09, brightness=1.15)),
        3: tone_samples(392.00, 0.24, slide=523.25, brightness=1.15),
        4: tone_samples(523.25, 0.24, slide=349.23, brightness=1.15),
        5: concat(
            tone_samples(220.00, 0.07, brightness=0.7),
            silence(0.05),
            tone_samples(220.00, 0.07, brightness=0.7),
            silence(0.05),
            tone_samples(220.00, 0.07, brightness=0.7),
        ),
        6: concat(tone_samples(293.66, 0.20, brightness=0.7), silence(0.06), tone_samples(293.66, 0.08, brightness=0.7)),
        7: concat(tone_samples(349.23, 0.08, brightness=0.7), silence(0.06), tone_samples(349.23, 0.20, brightness=0.7)),
        8: concat(tone_samples(440.00, 0.12, brightness=0.7), silence(0.04), tone_samples(659.25, 0.16, brightness=0.7)),
    }

    cues_centered = {
        "action-yes": concat(tone_samples(523.25, 0.09), tone_samples(659.25, 0.16)),
        "action-no": tone_samples(196.00, 0.28, slide=130.81),
        "action-next": concat(tone_samples(392.00, 0.08), silence(0.04), tone_samples(493.88, 0.12)),
        "action-skip": tone_samples(698.46, 0.10),
        "action-back": concat(tone_samples(329.63, 0.10), silence(0.04), tone_samples(220.00, 0.16)),
        "action-repeat": concat(tone_samples(440.00, 0.10), silence(0.08), tone_samples(440.00, 0.10)),
        "action-hint": concat(tone_samples(784.00, 0.08, volume=0.35), silence(0.03), tone_samples(1046.50, 0.14, volume=0.35)),
        "action-home": concat(tone_samples(523.25, 0.07), tone_samples(392.00, 0.07), tone_samples(329.63, 0.07), tone_samples(261.63, 0.12)),
        "state-welcome": concat(tone_samples(261.63, 0.10), tone_samples(329.63, 0.10), tone_samples(392.00, 0.10), tone_samples(523.25, 0.20)),
        "state-question": concat(tone_samples(392.00, 0.10, slide=494.00), silence(0.05), tone_samples(494.00, 0.10, slide=392.00)),
        "state-correct": concat(tone_samples(523.25, 0.08), tone_samples(659.25, 0.08), tone_samples(783.99, 0.18)),
        "state-incorrect": concat(tone_samples(233.08, 0.14), silence(0.04), tone_samples(207.65, 0.22)),
        "state-complete": concat(
            tone_samples(392.00, 0.08), tone_samples(523.25, 0.08),
            tone_samples(659.25, 0.08), tone_samples(783.99, 0.22),
        ),
        "state-listen-start": tone_samples(880.00, 0.07, volume=0.35),
        "state-listen-stop": tone_samples(392.00, 0.07, volume=0.3),
        "state-error": concat(tone_samples(150.00, 0.08, volume=0.4), silence(0.04), tone_samples(150.00, 0.16, volume=0.4)),
        "state-explore": tone_samples(610.00, 0.05, volume=0.25),
    }

    sizes = {}
    for index, mono in quadrant_mono.items():
        left, right = to_stereo(mono, QUADRANT_PAN[index], QUADRANT_ELEVATION[index])
        sizes[f"quadrant-{index}"] = write_wav_stereo(f"quadrant-{index}", left, right)

    for name, mono in cues_centered.items():
        left, right = to_stereo(mono, 0.0, "center")
        sizes[name] = write_wav_stereo(name, left, right)

    print(f"wrote {len(sizes)} stereo cues to {OUT}")
    for key, value in sizes.items():
        print(f"  {key}: {value} bytes")
    print("total", sum(sizes.values()))


if __name__ == "__main__":
    main()
