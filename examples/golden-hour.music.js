// Golden Hour: amapiano. A log drum that talks, soft keys, shakers all evening.

const changes = "<Ebmaj9 Dm7 Gm9 Gm9>";

const kick = sound("bd:1 ~ bd:1 ~").gain(0.61);

// The engine room: shakers that never stop.
const shaker = sound("shaker*16").accent("1 .45 .75 .5").gain(0.37).pan(0.4);
const rim = sound("rim(3,8,2)").gain(0.97).room(0.2).pan(0.62);
const clap = sound("~ ~ ~ [~ cp]").gain(0.9).room(0.3).during("4-16");

// The log drum: a bass that bends down like a drum. It leads the conversation.
const log = note(`<[~ ~ ~ g2 ~ ~ g2 ~ ~ bb2 ~ ~ g2 ~ ~ ~]
  [~ ~ ~ d3 ~ ~ d3 ~ ~ ~ f2 ~ ~ d3 ~ ~]
  [~ ~ ~ g2 ~ g2 ~ ~ bb2 ~ ~ d3 ~ ~ c3 ~]
  [~ ~ g2 ~ ~ ~ g2 ~ ~ f2 ~ ~ g2 ~ ~ ~]>`)
  .sound("sine").penv(7).pdecay(0.045).triode(0.75)
  .adsr(0.001, 0.26, 0.12, 0.09).lpf(1500).gain(1.01).during("2-16");
const sub = chord(changes).rootNotes(2).sound("sub").gain(0.56);

// Late-night keys: they float over the drums.
const keys = chord(changes).voicing("rootless").struct("~ x ~ [~ x]")
  .sound("keys").gain(0.39).lpf(3000).chorus(0.4).room(0.35)
  .delay(0.3, 0.402, 0.4);

const flute = note("<[d5@2 ~ f5] [c5@3 a4] ~ [bb4 d5 g5 f5]>").sound("triangle")
  .adsr(0.06, 0.2, 0.7, 0.3).vib(4.8, 0.14).noise(0.03).gain(0.79)
  .nudge(rand.range(0, 0.015)).delay(0.35, 0.402, 0.4).room(0.4)
  .during("8-16");

export default song({
  title: "Golden Hour", bpm: 112, bars: 16,
  master: { gain: 1.05, ceiling: -1 },
}, { kick, shaker, keys, 0.2: { log, sub }, 0.45: { rim, clap }, 0.6: { flute } });
