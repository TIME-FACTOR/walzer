// Sounds: everything a song can play without the internet, grouped by what it is for, and
// the artist's own files. Press a name to hear it; Add writes a part that uses it.
import {
  addMine,
  hostSounds,
  mine,
  removeMine,
  type HostSound,
  type MySound,
} from "./mine.ts";

export interface Sound {
  name: string;
  label: string;
  /** The pattern Add writes; a sound without notes is hit, not tuned. */
  part: string;
  /** What Hear plays: one hit or one note. */
  hear: string;
}

const hit = (name: string, label: string, pattern: string): Sound => ({
  name,
  label,
  part: `sound("${pattern.replaceAll("@", name)}").gain(0.7)`,
  hear: `sound("${name}").gain(0.9)`,
});
const tuned = (
  name: string,
  label: string,
  notes: string,
  gain: number,
  note = "c4",
): Sound => ({
  name,
  label,
  part: `note("${notes}").sound("${name}").gain(${gain})`,
  hear: `note("${note} ~").sound("${name}").gain(${Math.min(1.4, gain * 1.3).toFixed(2)})`,
});

export const shelves: { title: string; sounds: Sound[] }[] = [
  {
    title: "Kicks and snares",
    sounds: [
      hit("bd", "Kick, tight", "@*4"),
      hit("kick", "Kick, club", "@*4"),
      hit("kick808", "Kick, 808", "@ ~ ~ @ ~ ~ @ ~"),
      hit("kickSoft", "Kick, soft", "@ ~ [~ @] ~"),
      hit("sd", "Snare", "~ @ ~ @"),
      hit("snareSoft", "Snare, brushed", "~ @ ~ @"),
      hit("snareElectronic", "Snare, electronic", "~ @ ~ @"),
      hit("cp", "Clap", "~ @ ~ @"),
      hit("snap", "Finger snap", "~ @ ~ @"),
    ],
  },
  {
    title: "Hats, cymbals, percussion",
    sounds: [
      hit("hh", "Closed hat", "@*8"),
      hit("oh", "Open hat", "[~ @]*4"),
      hit("shaker", "Shaker", "@*16"),
      hit("tb", "Tambourine", "@*8"),
      hit("rim", "Rim", "@(3,8)"),
      hit("cb", "Cowbell", "@(5,16)"),
      hit("rd", "Ride", "@*4"),
      hit("crash", "Crash", "@ ~ ~ ~"),
      hit("tom", "Tom", "~ ~ ~ [@ @]"),
    ],
  },
  {
    title: "Basses and synths",
    sounds: [
      tuned("bass", "Synth bass", "c2 ~ c2 [~ eb2]", 1.4, "c2"),
      tuned("sub", "Sub bass", "c2 ~ ~ c2", 0.8, "c2"),
      tuned("pluck", "Pluck", "c4 eb4 g4 bb4", 0.7),
      tuned("lead", "Square lead", "c5 ~ eb5 g5", 0.5, "c5"),
      tuned("keys", "Electric keys", "[c4,eb4,g4] ~ [c4,eb4,g4] ~", 0.4),
      tuned("pad", "Wide pad", "[c4,eb4,g4]", 0.25),
      tuned("supersaw", "Supersaw", "[c4,g4] ~ [c4,g4] ~", 0.3),
      tuned("bell", "Glass bell", "c5 ~ g5 ~", 0.4, "c5"),
    ],
  },
  {
    title: "Recorded instruments",
    sounds: [
      tuned("grand", "Grand piano", "c4 eb4 g4 bb4", 0.7),
      tuned("vibraphone", "Vibraphone", "g4 bb4 d5 ~", 0.6, "g4"),
      tuned("marimba", "Marimba", "c4 g4 c5 g4", 0.7),
      tuned("kalimba", "Kalimba", "c5 eb5 g5 ~", 0.7, "c5"),
      tuned("harp", "Concert harp", "c4 g4 c5 eb5", 0.8),
      tuned("warmPad", "Warm strings", "[c4,eb4,g4]", 0.3),
      tuned("brassLead", "Brass", "c4 ~ eb4 ~", 0.5),
      tuned("tubularBells", "Tubular bells", "c5 ~ ~ ~", 0.6, "c5"),
      tuned("timpani", "Timpani", "c2 ~ ~ c2", 0.8, "c2"),
    ],
  },
  {
    title: "Voices and air",
    sounds: [
      tuned("voxAh", "Voice, ah", "c4 ~ eb4 ~", 0.5),
      tuned("voxOo", "Voice, oo", "c4 ~ eb4 ~", 0.5),
      tuned("voxOh", "Voice, oh", "c4 ~ eb4 ~", 0.5),
      tuned("voxEh", "Voice, eh", "c4 ~ eb4 ~", 0.5),
      hit("swoosh", "Swoosh", "~ ~ ~ @"),
      hit("gong", "Gong", "<@ ~ ~ ~>"),
      hit("cymbalSwell", "Cymbal swell", "<~ ~ ~ @>"),
    ],
  },
];

/** Every name that ships, so an own file never replaces one by accident. */
export const shippedNames = new Set(
  shelves.flatMap((s) => s.sounds.map((x) => x.name)),
);

export const mySound = (sound: MySound): Sound =>
  sound.seconds > 2.5
    ? // A loop or a phrase plays once a bar; a hit plays on the beat.
      {
        name: sound.name,
        label: sound.name,
        part: `sound("${sound.name}").gain(0.8)`,
        hear: `sound("${sound.name}")`,
      }
    : hit(sound.name, sound.name, "@*4");

const chipSound = (chip: HostSound): Sound => ({
  name: chip.name,
  label: chip.label,
  part: `rom("${chip.name}", "0 ~ 1 ~").gain(0.8)`,
  hear: `rom("${chip.name}", "0 1 2 3")`,
});

export class Sounds {
  constructor(
    private dialog: HTMLDialogElement,
    private act: {
      hear(sound: Sound): void;
      add(sound: Sound): void;
      /** A song may have named the sound before it existed: compile again. */
      changed(): void;
    },
  ) {
    const drop = dialog.querySelector<HTMLElement>(".drop")!;
    const input = dialog.querySelector<HTMLInputElement>("#sound-files")!;
    input.onchange = () => {
      void this.take([...(input.files ?? [])]);
      input.value = "";
    };
    dialog.addEventListener("dragover", (e) => {
      e.preventDefault();
      drop.classList.add("over");
    });
    dialog.addEventListener("dragleave", () => drop.classList.remove("over"));
    dialog.addEventListener("drop", (e) => {
      e.preventDefault();
      drop.classList.remove("over");
      void this.take([...(e.dataTransfer?.files ?? [])]);
    });
    dialog.addEventListener("click", (e) => {
      const button = (e.target as HTMLElement).closest<HTMLButtonElement>(
        "button[data-sound]",
      );
      if (!button) return;
      const sound = this.find(button.dataset.sound!);
      if (button.dataset.do === "remove")
        void removeMine(button.dataset.sound!).then(() => {
          this.act.changed();
          this.render();
        });
      else if (sound && button.dataset.do === "add") {
        this.act.add(sound);
        dialog.close();
      } else if (sound) this.act.hear(sound);
    });
  }

  find(name: string): Sound | undefined {
    const own = mine().find((s) => s.name === name);
    return own
      ? mySound(own)
      : [
          ...hostSounds().map(chipSound),
          ...shelves.flatMap((s) => s.sounds),
        ].find((s) => s.name === name);
  }

  /** Adds dropped files; what could not be read is said by name. */
  async take(files: File[]) {
    const say = this.dialog.querySelector<HTMLElement>("#sound-said")!;
    const problems: string[] = [];
    const added: string[] = [];
    for (const file of files)
      try {
        added.push((await addMine(file, (n) => shippedNames.has(n))).name);
      } catch (error) {
        problems.push((error as Error).message);
      }
    say.textContent = [
      added.length ? `Added ${added.join(", ")}.` : "",
      ...problems,
    ]
      .filter(Boolean)
      .join(" ");
    say.classList.toggle("error", problems.length > 0);
    if (added.length) this.act.changed();
    this.render();
    return { added, problems };
  }

  render() {
    const own = mine();
    const row = (sound: Sound, seconds?: number) => `<li>
      <button type="button" class="sound-hear" data-sound="${sound.name}" data-do="hear"><strong>${sound.label}</strong><code>${sound.name}</code></button>
      <button type="button" class="sound-add" data-sound="${sound.name}" data-do="add" aria-label="Add ${sound.label} to the song">Add</button>
      ${seconds === undefined ? "" : `<button type="button" class="sound-add" data-sound="${sound.name}" data-do="remove" aria-label="Remove ${sound.label} from my sounds">Remove</button>`}
    </li>`;
    this.dialog.querySelector("#my-sounds")!.innerHTML = own.length
      ? `<ul class="sound-list">${own.map((s) => row(mySound(s), s.seconds)).join("")}</ul>`
      : "";
    const chips = hostSounds().map(chipSound);
    this.dialog.querySelector("#shelves")!.innerHTML = [
      ...(chips.length ? [{ title: "Chip Vault", sounds: chips }] : []),
      ...shelves,
    ]
      .map(
        (shelf) =>
          `<section><h3>${shelf.title}</h3><ul class="sound-list">${shelf.sounds.map((s) => row(s)).join("")}</ul></section>`,
      )
      .join("");
  }

  show() {
    this.render();
    if (!this.dialog.open) this.dialog.showModal();
  }
}
