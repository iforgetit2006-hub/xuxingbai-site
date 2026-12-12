import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const SAMPLE_RATE = 22050;
const DURATION = 16;
const TOTAL_SAMPLES = SAMPLE_RATE * DURATION;
const outputDir = path.resolve("media/music");

const note = (midi) => 440 * 2 ** ((midi - 69) / 12);

function envelope(time, start, duration, attack = 0.08, release = 0.35) {
  const local = time - start;
  if (local < 0 || local > duration) return 0;
  const fadeIn = Math.min(1, local / attack);
  const fadeOut = Math.min(1, (duration - local) / release);
  return Math.max(0, Math.min(fadeIn, fadeOut));
}

function writeWav(samples) {
  const dataLength = samples.length * 2;
  const buffer = Buffer.alloc(44 + dataLength);
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataLength, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataLength, 40);
  for (let index = 0; index < samples.length; index += 1) {
    const value = Math.max(-1, Math.min(1, samples[index]));
    buffer.writeInt16LE(Math.round(value * 32767), 44 + index * 2);
  }
  return buffer;
}

function renderTrack(kind) {
  const samples = new Float32Array(TOTAL_SAMPLES);
  const chords =
    kind === "weekend"
      ? [[48, 55, 60, 64], [45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59]]
      : [[48, 55, 59, 64], [45, 52, 55, 60], [41, 48, 52, 57], [43, 50, 55, 59]];
  for (let index = 0; index < TOTAL_SAMPLES; index += 1) {
    const time = index / SAMPLE_RATE;
    const chordIndex = Math.floor(time / 4) % chords.length;
    const chord = chords[chordIndex];
    let value = 0;
    for (const [voice, midi] of chord.entries()) {
      const frequency = note(midi);
      value +=
        Math.sin(Math.PI * 2 * frequency * time + voice * 0.25) *
        (kind === "weekend" ? 0.075 : 0.052);
    }
    if (kind === "night") {
      const beat = Math.floor(time / 0.5);
      const local = time - beat * 0.5;
      const melody = [72, 76, 79, 74, 71, 76, 81, 79][beat % 8];
      const pluck = Math.exp(-local * 4.2);
      value += Math.sin(Math.PI * 2 * note(melody) * local) * pluck * 0.2;
    } else if (kind === "weekend") {
      const beat = Math.floor(time / 0.545);
      const local = time - beat * 0.545;
      const kick = Math.exp(-local * 18) * Math.sin(Math.PI * 2 * (72 - local * 35) * local);
      value += kick * 0.16;
      const melody = [72, 74, 76, 79, 76, 74][beat % 6];
      value +=
        Math.sin(Math.PI * 2 * note(melody) * local) *
        Math.exp(-local * 7) *
        0.09;
    } else {
      const bell = [67, 71, 74, 76, 74, 71][Math.floor(time / 2) % 6];
      const local = time % 2;
      value +=
        Math.sin(Math.PI * 2 * note(bell) * local) *
        Math.exp(-local * 3.4) *
        0.11;
    }
    const fade = envelope(time, 0, DURATION, 0.8, 1.2);
    samples[index] = value * fade;
  }
  return samples;
}

await mkdir(outputDir, { recursive: true });
for (const [kind, fileName] of [
  ["morning", "morning-window.wav"],
  ["night", "night-strings.wav"],
  ["weekend", "weekend-drive.wav"],
]) {
  await writeFile(path.join(outputDir, fileName), writeWav(renderTrack(kind)));
  console.log(fileName);
}
