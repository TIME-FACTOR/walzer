// The songs that open from Songs: one file each in examples/, with what the sleeve shows.
const sources = import.meta.glob("../../examples/*.music.js", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

/** One song: its code and its sleeve. */
export interface Example {
  id: string;
  title: string;
  /** The style, in words a listener would use. */
  kind: string;
  /** What to listen for. */
  text: string;
  color: string;
  bpm: number;
  /** The song's own drum steps, 16 to a bar, outer ring first; the sleeve draws them. */
  rings: string[];
  source: string;
}

type Sleeve = Pick<Example, "kind" | "text" | "color" | "rings">;

const sleeves: Record<string, Sleeve> = {
  "night-drive": {
    kind: "Synthwave",
    text: "Listen for the bass ducking under every kick.",
    color: "#ff5fa8",
    rings: ["x...x...x...x...", "....x.......x...", "x.x.x.x.x.x.x.x."],
  },
  warehouse: {
    kind: "Techno",
    text: "One bass note. Everything else is patience.",
    color: "#5b8cff",
    rings: ["x...x...x...x...", "..x...x...x...x.", "x.....x.....x..."],
  },
  rooftop: {
    kind: "Deep house",
    text: "The hats arrive a little late. That is the groove.",
    color: "#ffb34d",
    rings: ["x...x...x...x...", "....x.......x...", "x.........x....."],
  },
  "golden-hour": {
    kind: "Amapiano",
    text: "The log drum talks; the keys answer.",
    color: "#ff8a4c",
    rings: ["x.......x.......", "...x..x..x..x...", "xxxxxxxxxxxxxxxx"],
  },
  undercurrent: {
    kind: "Drum & bass",
    text: "Fast drums, slow chords, both at once.",
    color: "#42d99b",
    rings: ["x.........x.....", "....x.......x...", "x.x.x.x.x.x.x.x."],
  },
  concrete: {
    kind: "Trap",
    text: "One clap a bar makes 140 feel like 70.",
    color: "#a78bfa",
    rings: ["x.........x.....", "........x.......", "x.x.x.x.x.x.x.x."],
  },
  "rainy-tape": {
    kind: "Lo-fi",
    text: "The piano wobbles like an old cassette.",
    color: "#8fb8d8",
    rings: ["x.........x.....", "....x.......x...", "x.x.x.x.x.x.x.x."],
  },
  "first-light": {
    kind: "Ambient",
    text: "No drums. Chance picks which notes land.",
    color: "#7fe0e6",
    rings: ["x...............", "x.x.x.x...x...x.", "........x......."],
  },
};

/** The song the guided path writes; it opens from Songs, not as a sleeve. */
export const LESSON = "first-beat";

const order = [...Object.keys(sleeves), LESSON];
const rank = (id: string) => {
  const i = order.indexOf(id);
  return i < 0 ? order.length : i;
};

export const examples: Example[] = Object.entries(sources)
  .map(([path, source]) => {
    const id = /([^/]+)\.music\.js$/.exec(path)![1]!;
    const sleeve = sleeves[id];
    return {
      id,
      source,
      title: /title\s*:\s*["'`]([^"'`]+)["'`]/.exec(source)?.[1] ?? id,
      bpm: Number(/bpm\s*:\s*([\d.]+)/.exec(source)?.[1] ?? 120),
      kind: sleeve?.kind ?? "",
      text: sleeve?.text ?? "",
      color: sleeve?.color ?? "#5b8cff",
      rings: sleeve?.rings ?? [],
    };
  })
  .sort((a, b) => rank(a.id) - rank(b.id) || a.id.localeCompare(b.id));

/** The songs with a sleeve, in the order Songs lists them. */
export const songs = examples.filter((e) => e.id !== LESSON);

export const exampleById = (id: string) => examples.find((e) => e.id === id);
