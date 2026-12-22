// Warehouse: peak-time techno. One bass note, a hypnotic stab and a lot of patience.

// The floor: a hard kick, gone for one bar before everything returns.
const kick = sound("kick*4").shape(0.22).gain(0.5).during("0-15 15.75-16");

// The rumble: the kick's shadow, low and dark between the beats.
const rumble = note("[~ e1 e1 e1]*4").sound("sine").distort(0.8, 0.6)
  .adsr(0.004, 0.1, 0.5, 0.05).lpf(150).gain(0.85).during("0-15");

// Off-beat open hat: this is what makes people move.
const openHat = sound("[~ oh]*4").gain(1.34).release(0.09).hpf(500)
  .during("4-15");

// Sixteen quiet ticks, never quite the same twice.
const ticks = sound("hh*16").accent(rand.range(0.35, 1)).hpf(5000).gain(1.12)
  .pan(rand.seed(2).range(0.3, 0.7));

const clap = sound("~ cp ~ cp").gain(0.61).room(0.25).during("8-15");

// The stab: three hits spread over eight steps, turning under a filter.
const stab = note("[e3,g3,b3,d4](3,8)").sound("sawtooth").unison(2).detune(0.12)
  .adsr(0.002, 0.14, 0, 0.06).lpf(perlin.slow(2).range(500, 2600), 6)
  .gain(1.02).delay(0.5, 0.336, 0.55).room(0.3);

// The rise: noise that climbs for two bars, then the drop.
const rise = sound("white*16").hpf(saw.slow(2).exp(400, 9000))
  .adsr(0.01, 0.1, 0.6, 0.08).gain(saw.slow(2).range(0, 0.9)).during("14-16");

export default song({
  title: "Warehouse", bpm: 134, bars: 16,
  master: { gain: 1, ceiling: -1 },
}, { kick, ticks, stab, 0.25: { rumble, openHat }, 0.5: { clap, rise } });
