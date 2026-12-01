/**
 * Generates the app's sound effects as small mono WAV files in assets/sounds.
 * Everything is synthesised here, so there are no third-party audio licences.
 *
 * Run: node scripts/make-sounds.ts
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const RATE = 22050;
const OUT = fileURLToPath(new URL('../assets/sounds/', import.meta.url));

type Note = { freq: number; start: number; length: number; gain: number; bend?: number };

/** Mixes sine-plus-overtone notes with a quick attack and exponential decay. */
function render(notes: Note[], seconds: number): Float32Array {
  const out = new Float32Array(Math.round(RATE * seconds));
  for (const n of notes) {
    const first = Math.round(n.start * RATE);
    const count = Math.round(n.length * RATE);
    let phase = 0;
    for (let i = 0; i < count && first + i < out.length; i++) {
      const t = i / RATE;
      const freq = n.freq * (1 + (n.bend ?? 0) * (t / n.length));
      phase += (2 * Math.PI * freq) / RATE;
      const attack = Math.min(1, t / 0.004);
      const decay = Math.exp((-5 * t) / n.length);
      const tone = Math.sin(phase) + 0.35 * Math.sin(2 * phase) + 0.12 * Math.sin(3 * phase);
      out[first + i] += n.gain * attack * decay * tone;
    }
  }
  // Normalise so the loudest point is at 80% to avoid clipping.
  const peak = out.reduce((m, v) => Math.max(m, Math.abs(v)), 0) || 1;
  for (let i = 0; i < out.length; i++) out[i] = (out[i] / peak) * 0.8;
  return out;
}

function wav(samples: Float32Array): Buffer {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((v, i) => data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), i * 2));
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(RATE, 24);
  header.writeUInt32LE(RATE * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

const sounds: Record<string, { notes: Note[]; seconds: number }> = {
  // A soft upward "pop" for buttons and tabs.
  tap: { notes: [{ freq: 520, start: 0, length: 0.07, gain: 1, bend: 0.6 }], seconds: 0.08 },
  // Two bright bell notes for the price appearing.
  coin: {
    notes: [
      { freq: 1318.5, start: 0, length: 0.12, gain: 0.8 },
      { freq: 1975.5, start: 0.07, length: 0.35, gain: 1 },
    ],
    seconds: 0.45,
  },
  // A rising major arpeggio for a finished bill or a new streak day.
  success: {
    notes: [
      { freq: 523.25, start: 0, length: 0.14, gain: 0.8 },
      { freq: 659.25, start: 0.09, length: 0.14, gain: 0.85 },
      { freq: 783.99, start: 0.18, length: 0.16, gain: 0.9 },
      { freq: 1046.5, start: 0.27, length: 0.4, gain: 1 },
    ],
    seconds: 0.72,
  },
};

mkdirSync(OUT, { recursive: true });
for (const [name, { notes, seconds }] of Object.entries(sounds)) {
  const file = wav(render(notes, seconds));
  writeFileSync(OUT + name + '.wav', file);
  console.log(`${name}.wav  ${(file.length / 1024).toFixed(1)} KB`);
}
