// All sound goes through one analyser, so the bars on screen can follow it:
// audio file or generated beat -> analyser -> speakers
let analyser = null;

/** Call this only after a click: browsers block sound before one. */
export function getAnalyser() {
  if (!analyser) {
    const context = new AudioContext();
    analyser = context.createAnalyser();
    analyser.connect(context.destination);
  }
  analyser.context.resume();
  return analyser;
}

const connected = new WeakSet();

/** Sends an <audio> element through the analyser. Each can only be joined once. */
export function connectAudio(audio) {
  const output = getAnalyser();
  if (connected.has(audio)) return;
  output.context.createMediaElementSource(audio).connect(output);
  connected.add(audio);
}

/** Beats per minute for each energy. Hardstyle is usually around 150. */
export const TEMPO = { 1: 70, 2: 90, 3: 120, 4: 140, 5: 150 };
const MELODY = [220, 262, 330, 392, 330, 262]; // notes in hertz, for calm songs

/** One sound: a wave that slides between two pitches while it fades out. */
function playNote(output, { type, from, to = from, at, length, volume }) {
  const { context } = output;
  const wave = new OscillatorNode(context, { type, frequency: from });
  const fade = new GainNode(context, { gain: volume });
  wave.frequency.setValueAtTime(from, at);
  wave.frequency.exponentialRampToValueAtTime(to, at + length / 3);
  fade.gain.setValueAtTime(volume, at);
  fade.gain.exponentialRampToValueAtTime(0.001, at + length);
  wave.connect(fade).connect(output);
  wave.start(at);
  wave.stop(at + length);
}

/** Plays a beat that suits the energy. Returns a function that stops it. */
export function startBeat(energy) {
  const speakers = getAnalyser();
  const { context } = speakers;
  const output = new GainNode(context, { gain: 0.5 });
  output.connect(speakers);

  const beatSec = 60 / TEMPO[energy];
  let nextBeat = context.currentTime + 0.05;
  let count = 0;

  // Timers can be late, so notes are booked ahead on the audio clock instead.
  const bookNotes = () => {
    nextBeat = Math.max(nextBeat, context.currentTime);
    while (nextBeat < context.currentTime + 1.5) {
      // Kick drum: a low wave that drops quickly in pitch.
      playNote(output, { type: 'sine', from: 60 + energy * 25, to: 45, at: nextBeat, length: 0.35, volume: 0.15 + energy * 0.13 });
      if (energy >= 3) {
        // Bass between the kicks, which gives hardstyle its bounce.
        playNote(output, { type: 'sawtooth', from: 55, at: nextBeat + beatSec / 2, length: beatSec / 2, volume: energy * 0.06 });
      } else {
        playNote(output, { type: 'triangle', from: MELODY[count % MELODY.length], at: nextBeat, length: beatSec * 1.5, volume: 0.25 });
      }
      nextBeat += beatSec;
      count += 1;
    }
  };
  bookNotes();
  const timer = setInterval(bookNotes, 250);

  return () => {
    clearInterval(timer);
    output.disconnect(); // also silences the notes already booked
  };
}
