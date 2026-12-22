// Concrete: half-time trap. One huge 808, a cold bell and hats that stutter.

// The 808 is the bass and the kick at once: it follows the bell's key.
const boom = note("<[c2 ~ ~ ~ ~ c2 ~ ~] [ab1 ~ ~ ~ ~ ~ ab1 ~] [f1 ~ ~ ~ ~ f1 ~ ~] [g1 ~ ~ g1 ~ ~ ~ ~]>")
  .sound("sine").penv(18).pdecay(0.05).adsr(0.002, 0.9, 0.25, 0.2).triode(0.7)
  .gain(0.78);
const kick = sound("<[kick808 ~ ~ ~ ~ kick808 ~ ~] [kick808 ~ ~ ~ ~ ~ kick808 ~]>")
  .gain(0.92);

// One clap a bar, right in the middle: that is what makes it feel slow.
const clap = sound("~ ~ cp ~").gain(0.6).room(0.18);
const snare = sound("~ ~ snareElectronic ~").gain(0.42);

// Hats in eights, with rolls that speed up and fall over.
const hats = sound("<[hh*8] [hh*4 hh*4 hh*6 hh*4] [hh*8] [hh*4 hh*2 [hh*8] hh*6]>")
  .accent(rand.range(0.5, 1)).gain(1.46).pan(rand.seed(4).range(0.35, 0.65));

// The cold bell: eight notes, C minor, plenty of echo.
const bell = note("<[c5 ~ eb5 ~ g5 ~ eb5 d5] [c5 ~ eb5 ~ ab5 ~ g5 ~] [c5 ~ eb5 ~ f5 ~ eb5 c5] [b4 ~ d5 ~ g5 ~ f5 d5]>")
  .sound("bell").gain(0.39).delay(0.35, 0.321, 0.4).room(0.3);

const strings = note("<[c3,eb4,g4] [ab2,c4,eb4] [f2,c4,ab4] [g2,b3,d4]>")
  .sound("pad").gain(0.25).lpf(1500).room(0.35).during("4-16");

const vox = note("<~ ~ ~ [~ ~ g4 ~]>").sound("voxEh").gain(0.55).crush(8)
  .delay(0.5, 0.214, 0.5).during("8-16");

export default song({
  title: "Concrete", bpm: 140, bars: 16,
  master: { gain: 1, ceiling: -1 },
}, { bell, boom, clap, 0.2: { kick, hats }, 0.45: { snare, strings }, 0.6: { vox } });
