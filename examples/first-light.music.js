// First Light: ambient. No drums at all. Slow chords, a harp and a lot of air.

const changes = "<Dmaj9 Bm9 Gmaj9 A6>/2";

// Breathing chords: the filter opens and closes every four bars.
const pad = chord(changes).voicing().sound("warmPad").adsr(1.4, 1, 0.85, 3)
  .lpf(sine.slow(4).range(900, 3000)).gain(0.35).chorus(0.35).room(0.6)
  .roomsize(3);

const low = chord(changes).rootNotes(2).sound("sine").adsr(0.6, 1, 0.8, 2)
  .gain(0.47);

// Ten notes thrown in the air; chance decides which ones land.
const harp = note("<[d4 a4 e5 f#5 ~ a5 ~ e5] [b3 f#4 c#5 d5 ~ f#5 ~ ~] [g3 d4 a4 b4 ~ d5 ~ f#5] [a3 e4 b4 c#5 ~ e5 ~ ~]>/2")
  .slow(1).prob(0.8).sound("harp").accent(rand.range(0.5, 1)).gain(0.95)
  .delay(0.45, 0.625, 0.5).room(0.55);

const bells = note("<~ [~ a5] ~ [f#5 ~] ~ [~ d6] ~ [e5 ~]>").sound("glass")
  .gain(0.9).pan(perlin.range(0.2, 0.8)).delay(0.5, 0.417, 0.55).room(0.7);

// A voice, somewhere behind the trees.
const voice = note("<f#5 ~ ~ e5 d5 ~ c#5 ~>").sound("voxAh")
  .adsr(0.25, 0.5, 0.8, 1.6).gain(0.27).hpf(300).room(0.7).during("4-16");

export default song({
  title: "First Light", bpm: 72, bars: 16,
  master: { gain: 1.15, ceiling: -1 },
}, { pad, low, 0.2: { harp }, 0.4: { bells }, 0.55: { voice } });
