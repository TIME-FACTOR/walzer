// "Your first beat": eight steps from one drum to a finished loop. Every step writes real
// code into the editor while the loop keeps playing, then offers changes to try on it.

export interface Step {
  title: string;
  say: string;
  code: string;
  tries: { label: string; find: string; put: string }[];
}

const kick = `// The heartbeat: "bd" is a bass drum, "*4" plays it four times a bar.
const kick = sound("bd*4").gain(0.7);
`;
const clap = `
// The answer: a clap on 2 and 4. "~" is silence.
const clap = sound("~ cp ~ cp").gain(0.8).room(0.2);
`;
const hats = `
// The motion: a hat between every kick.
const hats = sound("[~ hh]*4").gain(1.5);
`;
const bass = `
// The weight: four bass notes, named like piano keys.
const bass = note("a1 ~ a1 [~ c2]").sound("bass").gain(1.4);
`;
const chords = (extra = "") => `
// The color: one chord a bar, four chords in turn.
const keys = chord("<Am7 Fmaj7 Cmaj7 G>").voicing().sound("keys").gain(0.4)${extra};
`;
const song = (parts: string) => `
export default song({ title: "My first beat", bpm: 120, bars: 4 }, ${parts});
`;
const space = `
  .struct("x ~ ~ x ~ ~ x ~").delay(0.4).room(0.3)`;

const top = "// My first beat\n\n";

export const steps: Step[] = [
  {
    title: "Start with a heartbeat",
    say: "One line is already music. The text in quotes is one bar, read left to right.",
    code: top + kick + song("{ kick }"),
    tries: [
      { label: "Twice as many", find: "bd*4", put: "bd*8" },
      { label: "A skip in the step", find: "bd*4", put: "bd ~ [~ bd] bd" },
    ],
  },
  {
    title: "Answer it",
    say: "A squiggle is silence. Silence, clap, silence, clap: that is the backbeat of most songs you know.",
    code: top + kick + clap + song("{ kick, clap }"),
    tries: [
      { label: "Snare instead", find: "~ cp ~ cp", put: "~ sd ~ sd" },
      { label: "One extra clap", find: "~ cp ~ cp", put: "~ cp ~ [cp cp]" },
    ],
  },
  {
    title: "Fill the gaps",
    say: "Brackets squeeze several things into one step. Here: silence, then a hat, four times.",
    code: top + kick + clap + hats + song("{ kick, clap, hats }"),
    tries: [
      { label: "Rush it", find: "[~ hh]*4", put: "hh*16" },
      {
        label: "Let it swing",
        find: ".gain(1.5)",
        put: ".gain(1.5).swing(0.3)",
      },
    ],
  },
  {
    title: "Give it weight",
    say: "Now notes instead of drums. a1 is a low A. The bass leaves room for the kick.",
    code: top + kick + clap + hats + bass + song("{ kick, clap, hats, bass }"),
    tries: [
      { label: "Walk around", find: "a1 ~ a1 [~ c2]", put: "a1 c2 [d2 e2] g1" },
      {
        label: "Make it buzz",
        find: '.sound("bass")',
        put: '.sound("sawtooth").lpf(500)',
      },
    ],
  },
  {
    title: "Color it",
    say: "You write the chord's name; SoundScrypt finds the notes. Pointy brackets mean one per bar.",
    code:
      top +
      kick +
      clap +
      hats +
      bass +
      chords() +
      song("{ kick, clap, hats, bass, keys }"),
    tries: [
      { label: "Sadder", find: "Am7 Fmaj7 Cmaj7 G", put: "Am9 Em7 Fmaj7 Em7" },
      {
        label: "On a real piano",
        find: '.sound("keys").gain(0.4)',
        put: '.sound("grand").gain(0.7)',
      },
    ],
  },
  {
    title: "Put it in a room",
    say: "The same chords, now with a rhythm, an echo and a room around them. Each dot adds one idea.",
    code:
      top +
      kick +
      clap +
      hats +
      bass +
      chords(space) +
      song("{ kick, clap, hats, bass, keys }"),
    tries: [
      { label: "Underwater", find: ".delay(0.4)", put: ".lpf(500).delay(0.4)" },
      { label: "Lost in echo", find: ".delay(0.4)", put: ".delay(0.8)" },
    ],
  },
  {
    title: "Make it build",
    say: "Numbers in the last line say when a part joins. Drag Intensity from 0 to 100 and hear the song arrive.",
    code:
      top +
      kick +
      clap +
      hats +
      bass +
      chords(space) +
      song("{ kick, 0.25: { hats }, 0.5: { bass, clap }, 0.75: { keys } }"),
    tries: [
      { label: "Speed it up", find: "bpm: 120", put: "bpm: 134" },
      { label: "Slow it down", find: "bpm: 120", put: "bpm: 92" },
    ],
  },
];

export class Lesson {
  private at = -1;
  constructor(
    private host: HTMLElement,
    private code: {
      text(): string;
      /** Replaces the song's code with `text`, lighting what changed. */
      morph(text: string): void;
      close(): void;
    },
  ) {}

  get open() {
    return this.at >= 0;
  }

  go(step: number) {
    this.at = Math.max(0, Math.min(steps.length, step));
    const now = steps[this.at];
    if (now) this.code.morph(now.code);
    this.render();
  }

  end() {
    this.at = -1;
    this.host.hidden = true;
    this.host.replaceChildren();
  }

  render() {
    const step = steps[this.at];
    this.host.hidden = false;
    const el = <K extends keyof HTMLElementTagNameMap>(
      tag: K,
      className = "",
      text = "",
    ) => {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (text) node.textContent = text;
      return node;
    };
    const dots = el("div", "lesson-dots");
    steps.forEach((s, i) => {
      const dot = el("button", "lesson-dot");
      dot.type = "button";
      dot.setAttribute("aria-label", `Step ${i + 1}: ${s.title}`);
      if (i === this.at) dot.setAttribute("aria-current", "step");
      dot.classList.toggle("done", i < this.at);
      dot.onclick = () => this.go(i);
      dots.append(dot);
    });
    const leave = el("button", "lesson-leave", "Leave");
    leave.type = "button";
    leave.onclick = () => this.code.close();
    const head = el("div", "lesson-head");
    head.append(dots, leave);
    const title = el(
      "h2",
      "",
      step ? step.title : "That is a song. It is yours.",
    );
    const say = el(
      "p",
      "",
      step
        ? step.say
        : "Pick any part under the timeline and ask “What if”. Open Sounds to add your own recordings. Export sends the loop to AGENT DAW.",
    );
    const row = el("div", "lesson-row");
    for (const t of step?.tries ?? []) {
      const button = el("button", "lesson-try", t.label);
      button.type = "button";
      const on = this.code.text().includes(t.put);
      button.setAttribute("aria-pressed", String(on));
      button.onclick = () => {
        const text = this.code.text();
        const now = text.includes(t.put);
        const next = now
          ? text.replace(t.put, t.find)
          : text.replace(t.find, t.put);
        if (next !== text) this.code.morph(next);
        this.render();
      };
      row.append(button);
    }
    const next = el(
      "button",
      "lesson-next",
      !step ? "Done" : this.at === steps.length - 1 ? "Finish" : "Next",
    );
    next.type = "button";
    next.onclick = () => (step ? this.go(this.at + 1) : this.code.close());
    row.append(next);
    this.host.replaceChildren(head, title, say, row);
  }
}
