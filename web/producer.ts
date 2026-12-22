// Producer's side of the window. Agent One's Producer bot calls window.SoundScrypt (through
// AGENT DAW's bridge); every call says what it does in the strip above the code, and every
// answer says what really happened, compile errors included.

export interface TrackState {
  name: string;
  drum: boolean;
  joinsAt: number;
  muted: boolean;
  moves: string[];
}
export interface StudioState {
  title: string;
  song: string;
  code: string;
  playing: boolean;
  status: string;
  error: string | null;
  bpm: number | null;
  bars: number | null;
  intensity: number;
  tracks: TrackState[];
}

/** What became of a change; `silent` names sounds that did not load. */
export interface Verdict {
  ok: boolean;
  error?: string;
  tracks?: string[];
  warnings?: string[];
  silent?: string[];
}

export interface StudioApi {
  version: 2;
  state(): StudioState;
  setCode(
    code: string,
    options?: { say?: string; play?: boolean; typed?: boolean },
  ): Promise<Verdict>;
  addPart(part: {
    name: string;
    code: string;
    say?: string;
  }): Promise<Verdict & { name?: string }>;
  whatIf(
    track: string,
    move: string,
    on?: boolean,
  ): { ok: boolean; error?: string; moves?: string[] };
  transport(mode: "play" | "restart" | "stop"): { ok: boolean };
  intensity(value: number): Promise<{ ok: boolean; intensity: number }>;
  load(name: string): {
    ok: boolean;
    error?: string;
    selected?: string;
    songs?: string[];
  };
  mix(track: string, mode: "mute" | "solo"): { ok: boolean; error?: string };
  export(kind: "wav" | "json" | "daw"): { ok: boolean };
  say(text: string): void;
  /** Sounds the host adds, one file per variant; songs can use them from then on. */
  addSound(sound: { name: string; label: string; files: Blob[] }): void;
  reference(): {
    songs: string[];
    sounds: string[];
    mySounds: string[];
    chips: string[];
    moves: string[];
    language: string;
  };
}

/** Enough of the language for a bot to write a correct song without guessing. */
export const LANGUAGE = `A song: const kick = sound("bd*4").gain(0.7); … export default song({ title: "Name", bpm: 120, bars: 8 }, { kick, 0.5: { hats } });
Tracks grouped under a number join at that intensity (0-1). bars is the loop length. No imports are needed.
Start a part: sound("bd ~ sd ~") drums; note("c3 e3 g3") pitches; chord("<Dm7 G7>").voicing() chords; degree("0 2 4").scale("C4:minor"); rom("chip-id", "0 ~ 1 ~") slices of a Chip Vault chip.
In quotes: a b c share one bar; ~ rest; [a b] share a step; <a b> one per bar; a*2 repeat; a@3 longer; a!3 again; a? sometimes; [a,b] together; bd(3,8) spread; bd:2 variant.
Time: .fast(2) .slow(2) .swing(0.2, 8) .during("4-8") .late(0.01) .nudge(rand.range(0, 0.01)).
Rhythm: .struct("x ~ x x") .arp("0 1 2") .ply(2) .rev() .prob(0.7) .every(4, p => p.fast(2)).
Sound: .sound("bass") .gain(0.8) .adsr(0.01, 0.2, 0.5, 0.3) .lpf(800) .hpf(200) .drive(0.3) .crush(6) .pan(0.3) .delay(0.4) .room(0.3) .chorus(0.3) .duck(0.4).
Values may be numbers, "0.5 0.8" strings, or signals: sine.slow(8).range(300, 2000), rand, perlin, saw.
Levels: drums 0.5-0.9; pitched synths (sawtooth, bass) 1-1.8; keys 0.3-0.45; pads 0.15-0.35; hats 1-1.9. Leave one comment line above each part that says in plain words what it does.`;

/** The strip above the code: who is working, and the last few things they did. */
export class ProducerStrip {
  private lines: { text: string; at: string }[] = [];
  private timer: ReturnType<typeof setTimeout> | undefined;
  constructor(private host: HTMLElement) {
    host.addEventListener("click", (e) => {
      if ((e.target as HTMLElement).closest("[data-hide]")) this.hide();
    });
  }

  hide() {
    this.host.hidden = true;
  }

  say(text: string) {
    const at = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
    this.lines = [...this.lines, { text, at }].slice(-4);
    this.host.hidden = false;
    this.host.dataset.busy = "true";
    clearTimeout(this.timer);
    this.timer = setTimeout(() => delete this.host.dataset.busy, 2400);
    const list = document.createElement("ol");
    for (const line of this.lines) {
      const item = document.createElement("li");
      const time = document.createElement("time");
      time.textContent = line.at;
      item.append(time, line.text);
      list.append(item);
    }
    const head = document.createElement("p");
    head.className = "producer-head";
    head.innerHTML = `<i aria-hidden="true"></i><strong>Producer</strong><button type="button" data-hide aria-label="Hide Producer’s steps">Hide</button>`;
    this.host.replaceChildren(head, list);
    list.scrollTop = list.scrollHeight;
  }
}
