// Night Drive: neon synthwave. Four chords, a running bass and a big echoing snare.

const changes = "<Am F C G>";

// The engine: a kick on every beat.
const kick = sound("bd*4").gain(0.63);

// The 80s part: a snare on 2 and 4 in a huge room.
const snare = sound("~ sd ~ sd").gain(0.53).room(0.45).roomsize(1.6);

// Eight hats a bar, every other one softer.
const hats = sound("hh*8").accent("1 .55").gain(1.9).during("4-16");

// The road: eight bass notes a bar that dip out of the kick's way.
const bass = note("<a1 f1 c2 g1>*8").sound("sawtooth").lpf(620, 3, 1.4)
  .lpdecay(0.12).adsr(0.003, 0.16, 0.4, 0.06).gain(1.8).duck(0.5, 0.16);

// Headlights: the same four chords, picked one note at a time.
const arp = chord(changes).voicing().anchor("e5").arp("0 1 2 3 2 1 2 3")
  .sound("pluck").gain(0.73).delay(0.42, 0.216, 0.45).pan("0.3 0.7")
  .during("4-16");

// The sky: wide chords that slowly open up.
const pad = chord(changes).voicing().sound("supersaw").unison(5).detune(0.18)
  .spread(0.8).adsr(0.3, 0.6, 0.7, 0.9).lpf(saw.slow(16).range(500, 3200))
  .gain(0.36).chorus(0.4).duck(0.35, 0.2);

// The tune you hum afterwards.
const lead = note(`<[e5@3 d5 c5@2 a4@2] [c5@3 d5 c5@2 a4@2]
  [g5@3 e5 d5@2 e5@2] [d5@4 b4@4]>`).sound("sawtooth").unison(2).detune(0.08)
  .adsr(0.02, 0.2, 0.7, 0.25).lpf(3400).vib(5, 0.12).gain(1.07)
  .delay(0.35, 0.432, 0.4).room(0.25).during("8-16");

export default song({
  title: "Night Drive", bpm: 104, bars: 16,
  master: { gain: 1, ceiling: -1 },
}, { kick, bass, pad, 0.25: { snare, hats }, 0.5: { arp, lead } });
