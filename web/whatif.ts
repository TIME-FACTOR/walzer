// "What if…": one-tap experiments on one part. Each writes one method into the code, which
// is the whole lesson: the listener hears what the word they just saw does.
import { hasTrackCall, toggleTrackCall } from "../src/ui/source-edit.ts";
import type { SongView } from "../src/ui/view.ts";

export interface Move {
  id: string;
  label: string;
  /** The code it writes. */
  call: string;
  /** What to listen for, after "hats: ". */
  hear: string;
}

const both: Move[] = [
  {
    id: "faster",
    label: "went twice as fast",
    call: "fast(2)",
    hear: "two rounds fit in every bar now",
  },
  {
    id: "slower",
    label: "went half as fast",
    call: "slow(2)",
    hear: "one round takes two bars now",
  },
  {
    id: "echo",
    label: "echoed",
    call: "delay(0.6)",
    hear: "every note comes back, quieter each time",
  },
  {
    id: "backwards",
    label: "ran backwards",
    call: "rev()",
    hear: "each bar plays from its end to its start",
  },
];
const drums: Move[] = [
  {
    id: "stutter",
    label: "stuttered",
    call: "ply(2)",
    hear: "every hit lands twice",
  },
  {
    id: "chance",
    label: "left it to chance",
    call: "prob(0.6)",
    hear: "some hits stay away; the holes are the groove",
  },
  {
    id: "cathedral",
    label: "played in a hall",
    call: "room(0.6)",
    hear: "the same drum, in a much bigger room",
  },
  {
    id: "crunch",
    label: "got crunchy",
    call: "crush(5)",
    hear: "fewer bits, like an old sampler",
  },
];
const tones: Move[] = [
  {
    id: "darker",
    label: "went dark",
    call: "lpf(400)",
    hear: "the filter keeps only what lies under 400 Hz",
  },
  {
    id: "octave-up",
    label: "rose an octave",
    call: "transpose(12)",
    hear: "twelve semitones higher, the same tune",
  },
  {
    id: "octave-down",
    label: "sank an octave",
    call: "transpose(-12)",
    hear: "twelve semitones lower, the same tune",
  },
  {
    id: "dreamy",
    label: "got dreamy",
    call: "room(0.8)",
    hear: "mostly the room now, hardly the note",
  },
  {
    id: "pulse",
    label: "pulsed",
    call: "tremolo(7, 0.8)",
    hear: "the loudness opens and closes seven times a second",
  },
];

/**
 * Whether a part sounds different played backwards; four even kicks do not. Places are
 * compared on a sixteenth grid, because swing and loose timing are applied after the turn.
 */
function turns(view: SongView, track: number) {
  const bar = view.seconds / Math.max(1, view.bars);
  const bars = new Map<number, { step: number; end: number; what: string }[]>();
  for (const e of view.events) {
    if (e.track !== track) continue;
    const at = Math.floor(e.time / bar + 1e-6);
    const step = Math.floor((e.time / bar - at) * 16 + 0.1);
    const long = Math.max(1, Math.round((e.duration / bar) * 16));
    const list = bars.get(at) ?? [];
    list.push({ step, end: 16 - step - long, what: `${e.midi} ${e.sound}` });
    bars.set(at, list);
  }
  for (const notes of bars.values()) {
    // One long note or chord a bar has no order to turn around.
    if (new Set(notes.map((n) => n.step)).size < 2) continue;
    const there = notes.map((n) => `${n.step} ${n.what}`).sort();
    const back = notes.map((n) => `${n.end} ${n.what}`).sort();
    if (there.join() !== back.join()) return true;
  }
  return false;
}

/** The experiments that can be heard on this part. */
export const movesFor = (view: SongView, track: number): Move[] =>
  [...both, ...(isDrum(view, track) ? drums : tones)].filter(
    (move) => move.id !== "backwards" || turns(view, track),
  );
export const allMoves: readonly Move[] = [...both, ...drums, ...tones];
export const moveById = (id: string) => allMoves.find((m) => m.id === id);

export const isDrum = (view: SongView, track: number) =>
  !!view.events.find((e) => e.track === track)?.drum;

export class WhatIf {
  private view: SongView | undefined;
  private colors: string[] = [];
  track = "";

  constructor(
    private host: HTMLElement,
    private code: {
      text(): string;
      /** Writes the edit, lights it and makes sure it can be heard. */
      write(
        changes: { from: number; to: number; insert: string }[],
        said: string,
      ): void;
      refuse(reason: string): void;
    },
  ) {
    host.addEventListener("click", (event) => {
      const button = (event.target as HTMLElement).closest<HTMLButtonElement>(
        "[data-move]",
      );
      const move = button && moveById(button.dataset.move!);
      if (move) this.run(move);
    });
  }

  setScore(view: SongView, colors: string[]) {
    this.view = view;
    this.colors = colors;
    if (!view.tracks.some((t) => t.name === this.track))
      // Hats and tunes change most audibly; the kick is a poor first experiment.
      this.track =
        view.tracks.find((t) => /hat|lead|arp|keys|harp|bell/i.test(t.name))
          ?.name ??
        view.tracks[0]?.name ??
        "";
    this.render();
  }

  pick(track: string) {
    if (!this.view?.tracks.some((t) => t.name === track)) return;
    this.track = track;
    this.render();
  }

  /** Runs a move by hand or for Producer; `on` leaves out the toggle. */
  run(move: Move, track = this.track, on?: boolean) {
    const text = this.code.text();
    const has = hasTrackCall(text, track, move.call);
    if (on !== undefined && on === has) return true;
    try {
      const changes = toggleTrackCall(text, track, move.call);
      this.code.write(
        changes,
        has
          ? `${track}: .${move.call} is gone again.`
          : `${track}: ${move.hear}.`,
      );
    } catch (error) {
      this.code.refuse((error as Error).message);
      return false;
    }
    this.render();
    return true;
  }

  render() {
    const view = this.view;
    if (!view || !this.track) return this.host.replaceChildren();
    const index = view.tracks.findIndex((t) => t.name === this.track);
    const text = this.code.text();
    this.host.style.setProperty(
      "--track-color",
      this.colors[index % this.colors.length] ?? "",
    );
    const title = document.createElement("p");
    title.className = "whatif-title";
    title.append("What if ");
    const name = document.createElement("strong");
    name.textContent = this.track;
    title.append(name, "…");
    const chips = document.createElement("div");
    chips.className = "whatif-moves";
    for (const move of movesFor(view, index)) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.move = move.id;
      button.setAttribute(
        "aria-pressed",
        String(hasTrackCall(text, this.track, move.call)),
      );
      const label = document.createElement("span");
      label.textContent = move.label;
      const code = document.createElement("code");
      code.textContent = `.${move.call}`;
      button.append(label, code);
      chips.append(button);
    }
    this.host.replaceChildren(title, chips);
  }
}
