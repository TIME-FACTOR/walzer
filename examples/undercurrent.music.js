// Undercurrent: liquid drum and bass. Fast drums, slow chords.

const changes = "<Bm9 Gmaj9 Em9 F#m7>/2";

// The classic two-step: kick, snare, late kick, snare.
const kick = sound("bd ~ ~ ~ ~ bd ~ ~").gain(0.63);
const snare = sound("~ sd:1 ~ sd:1").gain(0.84).transient(0.2);

// Ghost notes: the quiet hits that make it roll.
const ghosts = sound("~ ~ ~ sd:2 ~ ~ sd:2 ~ ~ sd:2 ~ ~ ~ ~ ~ sd:2")
  .gain(0.18).hpf(300).during("4-16");
const hats = sound("hh*16").accent("1 .4 .7 .4").humanize(0.2).gain(1.47);
const ride = sound("rd*8").accent("1 .5").gain(1.19).during("8-16");

// Long, warm bass notes that slide between the drums.
const bass = note("<[b1@5 b1@3] [b1@6 a1@2] [g1@5 g1@3] [g1@8] [e1@5 e1@3] [e1@6 g1@2] [f#1@5 f#1@3] [a1@8]>")
  .sound("sine").triode(0.6).adsr(0.01, 0.2, 0.85, 0.12).lpf(520).gain(0.53)
  .duck(0.35, 0.1);

const pad = chord(changes).voicing().sound("warmPad").adsr(0.5, 0.8, 0.8, 1.6)
  .hpf(180).gain(0.18).chorus(0.3).room(0.4);

// Rain-drop piano, scattered by chance.
const keys = chord(changes).voicing("rootless").anchor("f#5")
  .arp("0 ~ 2 ~ 3 1 ~ 2").prob(0.8).sound("grand").gain(0.56)
  .accent(rand.range(0.6, 1)).delay(0.4, 0.262, 0.5).room(0.35);

const vox = note("<~ ~ [f#5@3 e5] ~ ~ ~ [d5@3 c#5] ~>").sound("voxAh")
  .gain(0.4).hpf(350).delay(0.45, 0.349, 0.5).room(0.5).during("8-16");

export default song({
  title: "Undercurrent", bpm: 172, bars: 16,
  master: { gain: 1, ceiling: -1 },
}, { pad, kick, snare, 0.2: { bass, hats }, 0.4: { keys, ghosts }, 0.55: { ride, vox } });
