// Rooftop: deep house at golden hour. Warm keys, a round bass, a shuffle in the hats.

const changes = "<Fm9 Bbm9 Eb9 Abmaj9>";

const kick = sound("bd:1*4").gain(0.61);
const clap = sound("~ cp ~ cp").gain(0.59).room(0.22);

// The shuffle: the second hat of each pair arrives a little late.
const hats = sound("[hh hh oh hh]*4").accent(".6 .35 1 .45").swing(0.22, 8)
  .gain(0.98).release(0.07).cut(1);
const shaker = sound("shaker*16").accent("1 .4 .7 .4").swing(0.22, 8).gain(0.33)
  .pan(0.65);

// The keys push ahead of the beat, then leave space.
const keys = chord(changes).voicing("rootless").struct("[x ~ ~ x] ~ [~ x] ~")
  .sound("keys").gain(0.34).lpf(2600).chorus(0.35).room(0.3)
  .delay(0.25, 0.369, 0.35);

// The bass answers the keys.
const bass = note(`<[f1 ~ ~ f1 ~ ab1 ~ c2] [bb1 ~ ~ bb1 ~ db2 ~ f1]
  [eb2 ~ ~ eb2 ~ g1 ~ bb1] [ab1 ~ ~ ab1 ~ c2 ~ eb2]>`).sound("sub").lpf(700)
  .triode(0.4).gain(0.81).duck(0.3, 0.12);

// A few high notes, far away.
const bells = note("<[~ c5 ~ eb5] ~ [~ g5 ~ f5] [eb5 ~ c5 ~]>")
  .sound("vibraphone").gain(0.33).delay(0.4, 0.369, 0.4).room(0.4)
  .during("4-16");

const vox = note("<[~ ~ ~ c5] ~ ~ [~ ~ eb5 ~]>").sound("voxOo").gain(0.5)
  .hpf(400).delay(0.45, 0.246, 0.5).room(0.5).during("8-16");

export default song({
  title: "Rooftop", bpm: 122, bars: 16,
  master: { gain: 1, ceiling: -1 },
}, { kick, keys, bass, 0.25: { clap, hats }, 0.5: { shaker, bells, vox } });
