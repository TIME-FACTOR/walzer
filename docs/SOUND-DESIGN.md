# Sound design

How Walzer's example songs are built and mixed. Use this as a starting point when writing new tracks, by hand or with an agent.

## Mixing and arrangement principles

- **Pair recordings with shaped synths.** Acoustic parts use bundled CC0 recordings (VCSL grand piano, marimba, vibraphone, concert harp, Tanzanian kalimba, orchestral percussion, vocal chops), while basses, leads, arps and pads use shaped oscillators (`sawtooth`, `supersaw`, `pulse`, `triangle`, `sine`) with filter envelopes (`lpenv`, `lpdecay`), ladder filter drive (`ftype("ladder").drive(...)`), FM (`fm`, `fmh`), pulse-width modulation (`pw`, `pwsweep`, `pwrate`), `chorus`, `triode` and `tremolo`.
- **Layer and shape drums.** Bundled `uzu-drumkit` hits (`bd`, `sd`, `hh`, `oh`, `cp`, `rim`, `sh`, `tb`) and Sonic Pi recordings (`kick`, `kick808`, `kickSoft`, `snareElectronic`, `snareSoft`) play their natural tails unless gated with `gate`/`release`, and can be shaped with `transient`, `shape`, `hpf`/`lpf` and `cut` groups (closed hats choking open hats).
- **Humanize timing and dynamics.** Example songs use small `swing` grooves, subtle seeded timing and level jitter (`nudge(rand...)`, `accent(rand...)`, `humanize(...)`), and velocity accents so repeating bars breathe instead of sounding grid-locked.
- **Separate registers and voice chords cleanly.** Keep bass below ~130 Hz, chords around 200–600 Hz, and melodies above, with track high-pass filters (`hpf`) keeping pads and keys out of the low end. Hand-spelled 3- or 4-note voicings give tight voice leading; `chord().voicing()` is faster to sketch with.
- **Make space with ducking and buses.** Use `.duck(amount, release)` on basses, pads or arps so they pump under the kick. Share one filtered reverb (`roomsize`, `roomlp`, `roomdim`, `roompredelay`) and tempo-synced delay (`delaysync`, `delayfeedback`) per bus, or isolate a track on its own `.bus(2)`.
- **Subtractive arrangement and headroom.** Reuse parts across the loop with `.during("start-end")` windows, breaks and fills, and tie layers to the intensity groups of `song()`. Level stems with gentle master compression (`master: { ceiling: -1, compressor: { ... } }`) targeting roughly −18 to −16 dBFS RMS and peaks under −1 dBFS.

## Example songs

Each song in [`examples/`](../examples/) loops seamlessly, uses only bundled sounds and has one plain sentence above every part.

- **Night Drive:** synthwave; the bass and pad duck under the kick, the pad's filter opens over 16 bars.
- **Warehouse:** techno; one bass note, a (3,8) stab under a drifting filter, a noise rise into the loop point.
- **Rooftop:** deep house; rootless ninth chords pushed ahead of the beat, swung hats.
- **Golden Hour:** amapiano; a pitch-bent sine as log drum, sixteenth shakers.
- **Undercurrent:** liquid drum and bass; ghost notes, chords that last two bars.
- **Concrete:** half-time trap; an 808 that is kick and bass at once.
- **Rainy Tape:** lo-fi; late snare, a wobbling piano, noise as rain.
- **First Light:** ambient; no drums, `prob()` picks the harp's notes.
- **My first beat:** where the guided path starts.

## Practical notes

- **Sample panning:** Some notes of the bundled grand piano and vibraphone recordings are panned unevenly (the vibraphone shifts noticeably above F#5). Keep single-line melodies in the even range (vibraphone D#4–F#5) or use marimba, harp and kalimba.
- **Saturation:** Native distortion and waveshaping are not oversampled, so watch for aliasing when pushing extreme drive levels at high pitches.
