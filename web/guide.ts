// The guide, inside the window: what SoundScrypt is, how to read a line, every idea with a
// button that plays it, Producer, own sounds, export, shortcuts and what to do about silence.

export const GUIDE_TRIES: Record<string, string> = {
  steps: `sound("bd ~ sd ~")`,
  squeeze: `sound("bd [hh hh] sd [hh hh hh]")`,
  repeat: `sound("hh*8")`,
  turns: `note("<c3 g2 a2 f2>*4").sound("bass").gain(1.4)`,
  together: `note("[c4,e4,g4] ~ [f4,a4,c5] ~").sound("keys").gain(0.4)`,
  spread: `sound("rim(3,8)")`,
  chord: `chord("<Dm9 G13 Cmaj9 Am9>").voicing("rootless").sound("grand").gain(0.7)`,
  filter: `note("c2*8").sound("sawtooth").lpf("<300 700 1500 3000>").gain(1)`,
  space: `note("c5 ~ g5 ~").sound("pluck").delay(0.6).room(0.4).gain(0.7)`,
};

export const ASKS = [
  "Write a dark techno loop at 132 BPM in SoundScrypt and tell me what each part does.",
  "Take the song that is open in SoundScrypt and make the drums swing.",
  "Add a bass line that follows the chords of the song that is open.",
  "Teach me SoundScrypt: change one thing at a time and explain what I hear.",
];

const idea = (id: string, title: string, words: string) => `<li>
  <button type="button" class="guide-play" data-try="${id}" aria-label="Hear it: ${title}"></button>
  <div><strong>${title}</strong><code>${GUIDE_TRIES[id]!.replace(/</g, "&lt;")}</code><p>${words}</p></div></li>`;

export const guideHtml = (mod: string, notices: string) => `
<nav class="guide-nav" aria-label="Guide">
  <a href="#g-start">Start here</a><a href="#g-read">Read a line</a><a href="#g-producer">Work with Producer</a>
  <a href="#g-sounds">Your own sounds</a><a href="#g-out">Take it with you</a><a href="#g-keys">Keys</a><a href="#g-quiet">No sound?</a>
</nav>
<div class="guide-body">
  <section id="g-start">
    <h3>What this is</h3>
    <p>SoundScrypt plays music that is written down in words. Change a word and the loop changes with it, at the next bar, without stopping. You do not need to know code: play a song, press a “What if” button, and watch which word appeared.</p>
    <ol class="guide-steps">
      <li><strong>Pick a song</strong> and press Play. The wheel is one bar; each ring is one part.</li>
      <li><strong>Choose a part</strong> under the wheel and ask “What if”. The new words light up in the code.</li>
      <li><strong>Drag Intensity.</strong> Parts join and leave as it moves.</li>
      <li><strong>Type over anything.</strong> If a line does not work yet, the last version keeps playing.</li>
    </ol>
    <button type="button" class="guide-lesson" data-lesson>Build your first beat</button>
  </section>
  <section id="g-read">
    <h3>Read a line</h3>
    <p>The text in quotes is one bar, read left to right. Everything after a dot changes how it sounds.</p>
    <ul class="guide-ideas">
      ${idea("steps", "Steps", "Four words, four equal steps. A squiggle is silence.")}
      ${idea("squeeze", "Brackets squeeze", "Everything in a bracket shares one step.")}
      ${idea("repeat", "Star repeats", "Eight hats in a bar.")}
      ${idea("turns", "Pointy brackets take turns", "One item per bar, then the next.")}
      ${idea("together", "Commas play together", "Three notes at once is a chord.")}
      ${idea("spread", "Spread them out", "Three hits over eight steps, as evenly as they fit.")}
      ${idea("chord", "Write the chord’s name", "SoundScrypt finds the notes and leads them smoothly.")}
      ${idea("filter", "Dark to bright", "A low number keeps only the low sounds.")}
      ${idea("space", "Echo and room", "Numbers run from 0, dry, to 1, soaked.")}
    </ul>
    <p>Hover any word in the code to see what it does and drag its value.</p>
  </section>
  <section id="g-producer">
    <h3>Work with Producer</h3>
    <p>Producer, the bot in Agent One, can write in this window while you watch. Its words light up as they arrive and its steps are listed above the code. Everything it does can be undone with ${mod} Z. Copy one of these into your chat with Producer:</p>
    <ul class="guide-asks">${ASKS.map((ask) => `<li><button type="button" data-ask="${ask}">${ask}<span>Copy</span></button></li>`).join("")}</ul>
  </section>
  <section id="g-sounds">
    <h3>Your own sounds</h3>
    <p>More than 170 recordings and all the synths come with SoundScrypt and play without internet. To add yours, open Sounds and drop in WAV, AIFF, FLAC, MP3 or M4A files of up to 30 seconds. Each gets a name you can write in any song. The files stay on this computer.</p>
  </section>
  <section id="g-out">
    <h3>Take it with you</h3>
    <p>Export sends the loop to AGENT DAW’s Bounces folder or saves it as a 48 kHz WAV. The recording follows the Intensity you have set. The song data file is for playing the loop inside an app or a game.</p>
  </section>
  <section id="g-keys">
    <h3>Keys</h3>
    <dl class="guide-keys">
      <div><dt><kbd>Space</kbd></dt><dd>Play or pause</dd></div>
      <div><dt><kbd>${mod}</kbd><kbd>↵</kbd></dt><dd>Play from the start, also while typing</dd></div>
      <div><dt><kbd>${mod}</kbd><kbd>.</kbd></dt><dd>Stop</dd></div>
      <div><dt><kbd>←</kbd><kbd>→</kbd></dt><dd>One bar back or on</dd></div>
      <div><dt><kbd>${mod}</kbd><kbd>Z</kbd></dt><dd>Undo, whoever wrote it</dd></div>
      <div><dt><kbd>O</kbd></dt><dd>Songs</dd></div>
      <div><dt><kbd>E</kbd></dt><dd>Show or hide the code</dd></div>
    </dl>
  </section>
  <section id="g-quiet">
    <h3>No sound?</h3>
    <ol class="guide-steps">
      <li>Look at the level beside the wheel. If it moves, SoundScrypt is playing: check your Mac’s volume and which output it uses in System Settings, Sound. SoundScrypt follows the Mac’s output, not the device chosen inside AGENT DAW.</li>
      <li>If it stays still, look for a part with M lit, or raise Intensity.</li>
      <li>A red line under the code names the word that does not work. Undo brings the last version back.</li>
    </ol>
  </section>
  <footer><a href="${notices}" target="_blank" rel="noreferrer">Open-source notices</a></footer>
</div>`;
