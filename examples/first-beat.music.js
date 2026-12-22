// My first beat

// The heartbeat: "bd" is a bass drum, "*4" plays it four times a bar.
const kick = sound("bd*4").gain(0.7);

export default song({ title: "My first beat", bpm: 120, bars: 4 }, { kick });
