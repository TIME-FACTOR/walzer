// Rainy Tape: lo-fi for late nights. Lazy drums, worn piano, rain on the window.

const changes = "<Dm9 G13 Cmaj9 Am9>";

// The drummer is a little late, on purpose.
const kick = sound("kickSoft ~ [~ kickSoft] ~").gain(0.88).lpf(2400);
const snare = sound("~ snareSoft ~ snareSoft").late(0.008).gain(1.2).lpf(4200)
  .room(0.15);
const hats = sound("hh*8").accent("1 .5 .8 .45").swing(0.3, 4)
  .humanize(0.25).gain(1.9).lpf(6500);

// Worn piano: every chord wobbles like an old cassette.
const piano = chord(changes).voicing("rootless").struct("x@3 [~ x] x@4")
  .sound("grand").vib(0.7, 0.1).lpf(2100).gain(0.4).room(0.25)
  .nudge(rand.range(0, 0.014));

const bass = chord(changes).rootNotes(2).struct("x ~ ~ x ~ x ~ ~")
  .sound("sub").gain(1.24).lpf(420);

// A short tune, played like nobody is listening.
const tune = note(`<[~ a4 c5 e5] [d5@3 b4] [~ g4 b4 d5] [c5@2 a4@2]>`)
  .sound("vibraphone").gain(0.43).lpf(3600).delay(0.3, 0.395, 0.35).room(0.35)
  .nudge(rand.seed(3).range(0, 0.02)).during("4-12");

// The rain: soft noise that never sits still.
const rain = sound("pink*4").adsr(0.2, 0.1, 1, 0.3).hpf(1400)
  .lpf(perlin.range(3200, 6000)).gain(0.45);

export default song({
  title: "Rainy Tape", bpm: 76, bars: 12,
  master: { gain: 1.1, ceiling: -1 },
}, { rain, piano, bass, 0.2: { kick, snare }, 0.4: { hats }, 0.55: { tune } });
