// Original instrumental music for Lemma's videos, synthesised in plain JavaScript (no samples, no
// third-party music, nothing to license). Instagram's API can't attach library songs, so the music
// is baked into the MP4 and the publisher can post it on its own.
//
// Two moods, both 120 BPM so one bar is exactly 2 seconds (the reels' clock ticks land on beats):
//   calm    lo-fi study beat: soft electric piano, round bass, quiet kick and rim, a sparse melody.
//           Used under the countdown reels (reel.mjs), so it stays out of the way of the ticks.
//   launch  brighter electronic beat for the launch reel: piano stabs, four-on-the-floor kick,
//           claps, off-beat hats, a lead hook; drums drop in after two bars and leave for the end card.
// The seed changes the melody, so each reel sounds a little different.
//
// Library: renderMusic({ seconds, mood, seed }) -> { sr, L, R }; writeWav(path, music).
// CLI (from the repo root): node social/scripts/music.mjs <out.wav> <seconds> [calm|launch] [seed]

import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const SR = 48000;
const BPM = 120;
const BEAT = 60 / BPM; // 0.5 s
const BAR = 4 * BEAT; // 2 s

const hz = (m) => 440 * 2 ** ((m - 69) / 12);

function rng(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seedOf(text) {
  let h = 2166136261;
  for (const ch of String(text)) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  return h >>> 0;
}

// Chords as MIDI notes (bass root first). calm: Fmaj7 Em7 Dm7 Cmaj7; launch: Am F C G.
const PROG = {
  calm: [
    [41, 57, 60, 64, 69],
    [40, 55, 59, 62, 67],
    [38, 53, 57, 60, 65],
    [36, 55, 59, 64, 67],
  ],
  launch: [
    [45, 57, 60, 64, 69],
    [41, 57, 60, 65, 69],
    [48, 55, 60, 64, 67],
    [43, 55, 59, 62, 67],
  ],
};
const SCALE = [69, 72, 74, 76, 79, 81, 84]; // A minor pentatonic around A4..C6

export function renderMusic({ seconds, mood = 'calm', seed = 1 }) {
  const n = Math.ceil(seconds * SR);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  const rand = rng(seed);
  const noise = rng(seed ^ 0x9e3779b9);
  const launch = mood === 'launch';
  const prog = PROG[launch ? 'launch' : 'calm'];
  const bars = Math.ceil(seconds / BAR);
  // launch: drums from bar 2 (4 s) until the last two bars; calm: drums from bar 1 all the way
  const drumsOn = (bar) => (launch ? bar >= 2 && bar < bars - 2 : bar >= 1 || seconds < 6);

  // add a voice: fn(tau) -> sample, from time `at` for `len` seconds, panned (-1 left .. 1 right)
  const add = (at, len, gain, pan, fn) => {
    const s0 = Math.max(0, Math.round(at * SR));
    const s1 = Math.min(n, Math.round((at + len) * SR));
    const gl = gain * Math.cos(((pan + 1) * Math.PI) / 4);
    const gr = gain * Math.sin(((pan + 1) * Math.PI) / 4);
    for (let i = s0; i < s1; i++) {
      const v = fn((i - s0) / SR);
      L[i] += v * gl;
      R[i] += v * gr;
    }
  };
  const env = (tau, attack, decay) => Math.min(1, tau / attack) * Math.exp(-decay * tau);

  // electric piano: sine with soft bell partials and a slow tremolo
  const keys = (f, gain, pan, len, decay) => (at) =>
    add(at, len, gain, pan, (tau) => {
      const w = 2 * Math.PI * f * tau;
      const bell =
        0.22 * Math.sin(2 * w) * Math.exp(-6 * tau) + 0.06 * Math.sin(3.01 * w) * Math.exp(-9 * tau);
      return (Math.sin(w) + bell) * env(tau, 0.006, decay) * (1 - 0.08 * Math.sin(2 * Math.PI * 4.5 * tau));
    });

  const kick = (at, gain) => {
    let ph = 0;
    add(at, 0.45, gain, 0, (tau) => {
      ph += (2 * Math.PI * (44 + 90 * Math.exp(-32 * tau))) / SR;
      return Math.sin(ph) * Math.exp(-8 * tau);
    });
  };
  const hiss = (at, len, gain, pan, decay) => {
    let prev = 0;
    add(at, len, gain, pan, (tau) => {
      const x = noise() * 2 - 1;
      const y = x - prev; // crude high-pass
      prev = x;
      return y * Math.exp(-decay * tau);
    });
  };
  const snare = (at, gain) => {
    hiss(at, 0.3, gain, 0.1, launch ? 16 : 26);
    add(at, 0.2, gain * 0.5, 0, (tau) => Math.sin(2 * Math.PI * 185 * tau) * Math.exp(-28 * tau));
  };

  for (let bar = 0; bar < bars; bar++) {
    const t = bar * BAR;
    const [root, ...chord] = prog[bar % prog.length];
    const last = bar === bars - 1;

    // keys: calm holds the chord with a re-strike on the "and" of 2; launch plays syncopated stabs
    const hits = launch ? [0, 0.75, 1.5, 2.5, 3.25] : [0, 1.5];
    for (const b of last ? [0] : hits)
      chord.forEach((m, k) => {
        keys(
          hz(m) * (1 + (k - 2) * 0.0007),
          launch ? 0.055 : 0.06,
          (k - 2) * 0.25,
          last ? BAR : 1.6,
          launch ? 2.6 : 1.1,
        )(t + b * BEAT + k * (launch ? 0 : 0.012));
      });

    // bass: root on 1, a passing octave/fifth later in the bar
    const bassAt = launch ? [0, 1.5, 2, 3.5] : [0, 2.5];
    for (const [j, b] of (last ? [0] : bassAt).entries()) {
      const f = hz(root + (launch && j === 2 ? 12 : 0) + (!launch && j === 1 ? 7 : 0));
      add(t + b * BEAT, last ? BAR : 0.9, launch ? 0.3 : 0.26, 0, (tau) => {
        const w = 2 * Math.PI * f * tau;
        return (Math.sin(w) + 0.25 * Math.sin(2 * w)) * env(tau, 0.01, launch ? 3 : 2.2);
      });
    }

    if (drumsOn(bar)) {
      if (launch) {
        for (let b = 0; b < 4; b++) kick(t + b * BEAT, 0.7);
        snare(t + BEAT, 0.28);
        snare(t + 3 * BEAT, 0.28);
        for (let e = 0; e < 8; e++)
          hiss(t + e * BEAT * 0.5, 0.08, e % 2 ? 0.14 : 0.05, e % 2 ? 0.35 : -0.35, 55);
      } else {
        kick(t, 0.45);
        kick(t + 1.75 * BEAT, 0.3);
        snare(t + BEAT, 0.1);
        snare(t + 3 * BEAT, 0.1);
      }
    }

    // melody: one phrase per two bars on the pentatonic scale, stepping near the last note
    if (bar % 2 === 0 && !last && (launch ? bar >= 2 && bar < bars - 2 : true)) {
      let idx = Math.floor(rand() * 4) + 1;
      for (let s = 0; s < 16; s++) {
        const on = s === 0 || rand() < (launch ? 0.42 : 0.24);
        if (!on) continue;
        idx = Math.max(0, Math.min(SCALE.length - 1, idx + Math.floor(rand() * 5) - 2));
        const f = hz(SCALE[idx] + (launch ? 0 : -12));
        add(t + s * BEAT * 0.5, 0.9, launch ? 0.07 : 0.05, launch ? 0.2 : -0.2, (tau) => {
          const w = 2 * Math.PI * f * tau;
          return (
            (Math.sin(w) + 0.3 * Math.sin(2 * w) * Math.exp(-10 * tau)) * env(tau, 0.004, launch ? 5 : 4)
          );
        });
      }
    }
  }

  // master: warm one-pole low-pass, sidechain-ish pump on launch, soft clip, fades, normalise
  const cut = launch ? 9000 : 5200;
  const a = Math.exp((-2 * Math.PI * cut) / SR);
  let pl = 0,
    pr = 0,
    peak = 0;
  for (let i = 0; i < n; i++) {
    const tt = i / SR;
    pl = (1 - a) * L[i] + a * pl;
    pr = (1 - a) * R[i] + a * pr;
    let g = Math.min(1, tt / 0.3) * Math.min(1, (seconds - tt) / 0.8);
    if (launch) g *= 1 - 0.25 * Math.exp(-10 * (tt % BEAT));
    L[i] = Math.tanh(pl * g * 1.4);
    R[i] = Math.tanh(pr * g * 1.4);
    peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  }
  const k = peak > 0 ? 0.89 / peak : 1;
  for (let i = 0; i < n; i++) {
    L[i] *= k;
    R[i] *= k;
  }
  return { sr: SR, L, R };
}

export function writeWav(path, { sr, L, R }) {
  const n = L.length;
  const buf = Buffer.alloc(44 + n * 4);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + n * 4, 4);
  buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(sr, 24);
  buf.writeUInt32LE(sr * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i])) * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i])) * 32767), 46 + i * 4);
  }
  writeFileSync(path, buf);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const [out, secs, mood = 'calm', seed = '1'] = process.argv.slice(2);
  if (!out || !secs) {
    console.error('usage: node social/scripts/music.mjs <out.wav> <seconds> [calm|launch] [seed]');
    process.exit(1);
  }
  writeWav(out, renderMusic({ seconds: Number(secs), mood, seed: Number(seed) }));
  console.log(`wrote ${out}`);
}
