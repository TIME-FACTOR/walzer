import "./style.css";
import "./studio.css";
import "./console.css";
import "./hud.css";
import { bindStudio, trackColor } from "./studio.ts";
import {
  WasmPlayer,
  exportTail,
  wasmModule,
  type LiveUpdate,
} from "../src/backends/wasm.ts";
import {
  AssetLoader,
  packedScore,
  prepareScore,
  decodeWithWebAudio,
  type LoadProgress,
  type Prepared,
} from "../src/backends/assets.ts";
import { checkCompiled, type CompiledScore } from "../src/score/check.ts";
import { sampleMaps, samplePacks } from "../src/score/packs.ts";
import {
  OPT_IN,
  isUnverifiedSource,
  type GatedPack,
} from "../src/score/opt-in.ts";
import {
  loadSampleMaps,
  loadSamplePacks,
  missingSampleMaps,
} from "../src/score/load-packs.ts";
import { intensityGain, songView, type SongView } from "../src/ui/view.ts";
import { createEditor, type SourceSnapshot } from "../src/ui/editor.ts";
import { Visualizer } from "../src/ui/visualizer.ts";
import { Arrangement } from "../src/ui/arrangement.ts";
import {
  setTrackGain,
  setTrackWindows,
  trackEditable,
  trackWindows,
  type SourceChange,
} from "../src/ui/source-edit.ts";
import { examples, exampleById, LESSON, songs } from "../src/ui/examples.ts";
import { addTrack } from "../src/ui/source-edit.ts";
import { BeatWheel, sleeve } from "./deck.ts";
import { GUIDE_TRIES, guideHtml } from "./guide.ts";
import { Lesson } from "./lesson.ts";
import {
  addHostSound,
  hostSounds,
  fetchWithMine,
  isMine,
  loadMine,
  mine,
  mineForCompiler,
} from "./mine.ts";
import { LANGUAGE, ProducerStrip, type StudioApi } from "./producer.ts";
import { shelves, Sounds } from "./sounds.ts";
import { allMoves, isDrum, moveById, movesFor, WhatIf } from "./whatif.ts";
import { IntensitySlider } from "../src/ui/intensity.ts";
import { SandboxedCompiler } from "./sandbox.ts";
import { audioFolder } from "./audio.ts";
import { icons } from "./icons.ts";
import { setPlayback } from "../src/ui/notation-help.ts";

let colors: string[] = [];
const mac = /Mac|iPhone|iPad/.test(navigator.platform);
const mod = mac ? "⌘" : "Ctrl";
const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const app = document.querySelector<HTMLDivElement>("#app")!;
app.innerHTML = `
  <div class="shell">
  <header class="topbar a-head">
    <a class="brand ao-lockup" href="${import.meta.env.BASE_URL}" aria-label="Agent One · SoundScrypt, reload">
      <span class="ao-lockup-symbol" aria-hidden="true"></span>
      <span class="ao-lockup-wordmark" aria-hidden="true"></span>
      <span class="ao-lockup-rule" aria-hidden="true"></span>
      <span class="a-mark" aria-hidden="true">SOUNDSCRYPT</span>
    </a>
    <nav class="rooms" id="rooms" aria-label="Studio windows" hidden>
      <button type="button" data-room="daw">AGENT DAW</button>
      <button type="button" data-room="soundscrypt" aria-current="page">SoundScrypt</button>
      <button type="button" data-room="agent-rack">Agent Rack</button>
    </nav>
    <span id="room-status" role="status"></span>
    <button id="open-library" class="now-playing" aria-haspopup="dialog" aria-controls="library" aria-keyshortcuts="O" title="Songs (O)">
      <span class="now-label">Song</span><span class="library-title" id="library-title">Songs</span>${icons.caret}
    </button>
    <div class="topbar-actions">
      <button id="open-sounds" class="head-button" type="button" aria-haspopup="dialog">Sounds</button>
      <button id="open-guide" class="head-button" type="button" aria-haspopup="dialog">Guide</button>
      <details class="menu" id="export-menu">
        <summary class="head-button">Export ${icons.caret}</summary>
        <div class="menu-panel" role="group" aria-label="Export">
          <button id="export-daw" type="button" hidden><strong>Send to AGENT DAW</strong><span>A WAV in its Bounces folder</span></button>
          <button id="export-wav" type="button" aria-label="Export WAV"><strong>Save a WAV</strong><span>One loop, 48 kHz stereo</span></button>
          <button id="export-score" type="button" aria-label="Export JSON"><strong>Save the song data</strong><span>To play the loop in an app or a game</span></button>
        </div>
      </details>
    </div>
  </header>
  <dialog id="library" class="sheet songs-sheet" aria-labelledby="library-label">
    <div class="sheet-head">
      <h2 id="library-label">Press one. Then change it.</h2>
      <button id="close-library" class="sheet-close" aria-label="Close songs" title="Close (Esc)">${icons.close}</button>
    </div>
    <ul class="sleeves" aria-label="Songs">${songs
      .map(
        (e) =>
          `<li><button type="button" class="sleeve" data-example="${e.id}" style="--song:${e.color}" aria-label="Play ${escapeHtml(`${e.title}, ${e.kind}, ${e.bpm} BPM`)}">${sleeve(e.rings, e.color)}<span class="sleeve-kind">${escapeHtml(e.kind)} · ${e.bpm}</span><strong>${escapeHtml(e.title)}</strong><span class="sleeve-text">${escapeHtml(e.text)}</span></button></li>`,
      )
      .join("")}</ul>
    <div class="doors">
      <button type="button" class="door" data-lesson><strong>Build your first beat</strong><span>Seven small steps, about three minutes. You will hear every word you add.</span></button>
      <button type="button" class="door" data-guide="g-producer"><strong>Have Producer write one</strong><span>Ask in Agent One and watch it write here, part by part.</span></button>
    </div>
  </dialog>
  <dialog id="sounds" class="sheet sounds-sheet" aria-labelledby="sounds-label">
    <div class="sheet-head">
      <h2 id="sounds-label">Sounds</h2>
      <p>Press a name to hear it. Add writes a part that plays it.</p>
      <button class="sheet-close" data-close aria-label="Close sounds" title="Close (Esc)">${icons.close}</button>
    </div>
    <div class="sheet-body">
      <section>
        <h3>Yours</h3>
        <label class="drop"><input id="sound-files" type="file" accept="audio/*,.wav,.aif,.aiff,.flac,.mp3,.m4a,.ogg" multiple /><span><strong>Drop your samples here</strong> or choose files. They stay on this computer.</span></label>
        <p id="sound-said" role="status"></p>
        <div id="my-sounds"></div>
      </section>
      <div id="shelves"></div>
    </div>
  </dialog>
  <dialog id="guide" class="sheet guide-sheet" aria-labelledby="guide-label">
    <div class="sheet-head">
      <h2 id="guide-label">Guide</h2>
      <button class="sheet-close" data-close aria-label="Close guide" title="Close (Esc)">${icons.close}</button>
    </div>
    ${guideHtml(mod, `${import.meta.env.BASE_URL}THIRD_PARTY_NOTICES.txt`)}
  </dialog>
  <main class="studio" id="studio">
    <section class="editor-pane panel" aria-labelledby="filename">
      <div class="pane-bar">
        <button id="code-toggle" class="icon-button code-toggle" aria-expanded="true" aria-controls="editor-host" aria-keyshortcuts="E" aria-label="Hide code" title="Hide code (E)">${icons.sidebar}</button>
        <span class="file"><span id="filename">composition.music.js</span><span id="dirty" class="dirty" hidden>edited</span></span>
        <span class="pane-tools">
          <span id="compile-state" class="compile-state" data-state="idle" aria-live="off"></span>
          <button class="text-button" id="style-module" aria-pressed="false" title="Show every word of the code, also the parts SoundScrypt shortens to a label">All code</button>
          <span class="history" role="group" aria-label="History">
            <button id="undo" class="text-button icon-only" aria-label="Undo" aria-keyshortcuts="${mac ? "Meta+Z" : "Control+Z"}" title="Undo (${mod}+Z)" disabled>${icons.undo}</button>
            <button id="redo" class="text-button icon-only" aria-label="Redo" aria-keyshortcuts="${mac ? "Meta+Shift+Z" : "Control+Shift+Z Control+Y"}" title="Redo (${mod}+Shift+Z)" disabled>${icons.redo}</button>
          </span>
          <button id="revert" class="text-button" hidden>Revert</button>
        </span>
      </div>
      <div id="producer" class="producer" role="log" aria-label="Producer’s steps" hidden></div>
      <div id="lesson" class="lesson" role="region" aria-label="Your first beat" hidden></div>
      <div id="editor-host" class="editor-host"></div>
      <div id="editor-error" class="editor-error" hidden></div>
    </section>

    <section class="deck panel" aria-labelledby="title">
      <div class="wheel">
        <canvas id="wheel" aria-hidden="true"></canvas>
        <button id="play" class="wheel-play" aria-keyshortcuts="Control+Enter Meta+Enter"><span class="play-icon" aria-hidden="true">${icons.play}${icons.pause}${icons.loading}</span><span class="play-label sr-only">Play</span></button>
      </div>
      <div class="deck-info">
        <h1 id="title">Loading…</h1>
        <p id="status" class="deck-status" role="status" aria-live="polite"></p>
        <div class="deck-clock">
          <div class="clock" role="timer" aria-label="Playback position"><span id="position">0:00</span><span class="clock-frac" id="position-frac" aria-hidden="true">.00</span></div>
          <button id="stop" class="stop" aria-label="Stop playback" aria-keyshortcuts="Control+. Meta+." title="Stop">${icons.stop}</button>
        </div>
        <dl class="metrics">
          <div><dt>Bar</dt><dd id="bar-beat">01.1</dd></div>
          <div><dt>BPM</dt><dd id="tempo">–</dd></div>
          <div><dt>Bars</dt><dd id="bars">–</dd></div>
          <div><dt>Length</dt><dd id="duration">0:00</dd></div>
          <div class="metric-loop" data-empty="true"><dt>Round</dt><dd id="loop-count">–</dd></div>
        </dl>
        <div class="intensity">
          <div class="intensity-head">
            <label for="intensity">Intensity</label>
            <output id="intensity-value" for="intensity">70<span>%</span></output>
          </div>
          <div class="slider">
            <input id="intensity" aria-label="Intensity" type="range" min="0" max="100" value="70" title="Parts join as this rises. Double-click to reset." />
            <div class="slider-marks" id="intensity-marks"></div>
          </div>
        </div>
      </div>
      <div class="display" aria-label="Audio display" role="group">
        <div class="viz" id="viz">
          <canvas id="viz-static" aria-hidden="true"></canvas>
          <canvas id="viz-live" role="img" aria-label="Audio display"></canvas>
        </div>
        <div class="viz-meter" aria-hidden="true">
          <span class="meter"><span id="viz-meter-fill"></span></span>
          <span id="viz-db">−∞ dB</span>
        </div>
      </div>
    </section>

    <section class="arrangement panel" aria-label="Arrangement">
      <span id="waveform-status" class="sr-only" role="status"></span>
      <span id="note-count" class="sr-only"></span><span id="tracks" class="sr-only"></span>
      <div class="arr-body">
        <ol id="track-labels" class="lanes" aria-label="Tracks"></ol>
        <div class="roll-wrap"><canvas id="roll" role="img" aria-label="Arrangement timeline"></canvas><div id="playhead" class="playhead" hidden></div></div>
      </div>
    </section>
    <section id="whatif" class="whatif panel" aria-label="What if"></section>
  </main>
  </div>`;

bindStudio();
const $ = <T extends HTMLElement>(id: string) =>
  document.getElementById(id) as T;
const play = $<HTMLButtonElement>("play"),
  studio = $("studio"),
  intensityInput = $<HTMLInputElement>("intensity");

// The open song, the intensity and the unsaved edits outlive a reload (#10). Each draft
// keeps the example source it was edited from, so a changed example (a new release of
// the hosted page, a file rewritten on the dev server) is not hidden behind an old draft.
const sessionKey = "walzer:session";
interface Session {
  exampleId?: unknown;
  intensity?: unknown;
  drafts?: Record<string, { text?: unknown; base?: unknown }>;
}
function loadSession(): Session {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(sessionKey) ?? "{}");
    return value && typeof value === "object" ? value : {};
  } catch {
    return {};
  }
}
const session = loadSession();
/** Nobody has opened a song here yet: Songs greets them. */
const firstVisit = session.exampleId === undefined;
/** The song the editor opens with: the one open before a reload, else the first. */
function startExample() {
  const id = session.exampleId;
  if (typeof id === "string" && exampleById(id)) return id;
  return examples[0]?.id ?? "composition";
}
const savedIntensity = session.intensity;

let score: SongView | undefined,
  player: WasmPlayer | undefined,
  playing = false,
  // Held in place: still a live session, so edits and seeks apply to it.
  paused = false,
  loading = false,
  // Where Play starts while stopped (seconds within the loop); set by clicking the timeline.
  cue = 0,
  intensity =
    typeof savedIntensity === "number" &&
    savedIntensity >= 0 &&
    savedIntensity <= 1
      ? savedIntensity
      : 0.7,
  currentExample = startExample(),
  generation = 0,
  lastClock = "",
  lastLoop = "";
let renderWorker: Worker | undefined, audioContext: AudioContext | undefined;
const drafts = new Map<string, string>();
for (const [id, draft] of Object.entries(session.drafts ?? {})) {
  const base = exampleById(id)?.source;
  if (
    base !== undefined &&
    draft?.base === base &&
    typeof draft.text === "string"
  )
    drafts.set(id, draft.text);
}
function saveSession() {
  const saved: Session["drafts"] = {};
  for (const [id, text] of drafts)
    saved[id] = { text, base: exampleById(id)?.source };
  try {
    localStorage.setItem(
      sessionKey,
      JSON.stringify({ exampleId: currentExample, intensity, drafts: saved }),
    );
  } catch {}
}

type StatusKind = "idle" | "busy" | "playing" | "error";
const status = (text: string, kind: StatusKind = "idle") => {
  $("status").textContent = text;
  $("status").classList.toggle("error", kind === "error");
  document.body.dataset.state = kind;
};
const time = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${Math.floor(seconds % 60)
    .toString()
    .padStart(2, "0")}`;
const message = (error: unknown) =>
  error instanceof Error ? error.message : String(error);
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
/** The compiler's warnings, shortened for the status line (all of them in its tooltip). */
function warningText(warnings: readonly string[]) {
  $("status").title = warnings.join("\n");
  if (!warnings.length) return "";
  return ` ⚠ ${warnings[0]}${warnings.length > 1 ? ` (+${warnings.length - 1} more)` : ""}`;
}

/* ---------- Samples: fetched on demand, decoded once per session ---------- */

// Samples are fetched when a song needs them (from web/audio.ts's folder) and kept in
// Cache Storage across visits.
const loader = new AssetLoader({
  base: import.meta.env.BASE_URL,
  decode: decodeWithWebAudio,
  cache: "walzer-samples",
  audio: audioFolder,
  fetch: fetchWithMine,
});
const progressText = (p: LoadProgress) =>
  `Loading samples… ${p.done}/${p.total}${p.bytes > 1e6 ? ` · ${(p.bytes / 1e6).toFixed(1)} MB` : ""}`;
/**
 * The score with its samples. Samples that fail to load are dropped with their events, so
 * the rest still plays; `report` shows progress for samples fetched from the network.
 */
async function withSamples(
  compiled: CompiledScore,
  report?: (text: string) => void,
  ids?: string[],
): Promise<Prepared> {
  let shown = false;
  const started = performance.now();
  const loaded = await loader.load(compiled.sources, ids, (p) => {
    // Bundled files arrive at once; only network loads that take a moment are announced.
    if (!report || !p.remote || p.done === p.total) return;
    if (shown || performance.now() - started > 150) {
      shown = true;
      report(progressText(p));
    }
  });
  const prepared = prepareScore(compiled, loaded);
  if (prepared.missing.length)
    console.warn("Samples not loaded:", prepared.failed);
  return prepared;
}
/**
 * The song's samples in the order it first plays them from `from` seconds, and those it
 * plays within `ahead` seconds: playback waits only for these.
 */
function firstUse(compiled: CompiledScore, from: number, ahead: number) {
  const { score, sources } = compiled;
  const length = score.seconds;
  const wait = new Map<string, number>();
  for (const e of score.events) {
    const src = e.src as { sample?: string; wavetable?: string };
    const id = src.sample ?? src.wavetable;
    if (!id || !sources[id]) continue;
    const after = (((e.t - from) % length) + length) % length;
    if (!(wait.get(id)! <= after)) wait.set(id, after);
  }
  const order = [...wait].sort((a, b) => a[1] - b[1]).map(([id]) => id);
  for (const id of Object.keys(sources)) if (!wait.has(id)) order.push(id);
  return { order, soon: order.filter((id) => wait.get(id)! < ahead) };
}
/** A note for exports whose audio includes sources without a verified licence. */
function unverifiedText(prepared: Prepared) {
  const names = Object.entries(prepared.score.assets ?? {})
    .filter(
      ([id, asset]) =>
        prepared.samples[id] &&
        !isMine(id) &&
        isUnverifiedSource({ license: asset.license ?? "" }, id),
    )
    .map(([, asset]) => asset.name);
  if (!names.length) return "";
  const shown = names.slice(0, 3).join(", ") + (names.length > 3 ? ", …" : "");
  return ` It contains audio without a verified licence (${shown}): do not share or ship it.`;
}
function missingText(prepared: Prepared) {
  const names = prepared.missing;
  if (!names.length) return "";
  const shown = names.slice(0, 3).join(", ") + (names.length > 3 ? ", …" : "");
  return ` Could not load ${plural(names.length, "sample")} (${shown}); playing the rest.`;
}

/* ---------- Editor ---------- */

const editor = createEditor($("editor-host"), {
  onChange: edited,
  onRun: () => void start(),
  onStop: () => halt(),
  onHistory: showHistory,
  onPaste: (before) =>
    (pasted = { text: editor.text(), before, needed: lastNeeds }),
});
/** Labels stand in for `const kick =`: a song reads as a list of parts. */
const allCodeKey = "walzer:all-code";
let allCode = false;
const showAllCode = (all: boolean) => {
  allCode = all;
  editor.labels(!all);
  $("style-module").setAttribute("aria-pressed", String(all));
  try {
    localStorage.setItem(allCodeKey, all ? "1" : "0");
  } catch {}
};
$("style-module").onclick = () => showAllCode(!allCode);
Object.assign(editor.view.contentDOM, {
  studioEditor: { view: editor.view },
});
/** The opt-in packs the latest compiled code needed (`needsOptIn`). */
let lastNeeds: readonly GatedPack[] = [];
/**
 * The code right after a paste, until its compile shows which opt-in packs it needs, with
 * the code before the paste and the packs that code needed.
 */
let pasted:
  { text: string; before: string; needed: readonly GatedPack[] } | undefined;
/**
 * The opt-in packs that the paste which produced `text` newly requires: `needs` minus
 * what the code needed before. Empty for any other text; forgets the paste once its
 * compile arrived or the code moved on.
 */
function pasteNeeds(text: string, needs: readonly GatedPack[]): GatedPack[] {
  if (!pasted) return [];
  const hit = pasted.text === text;
  const added = hit ? needs.filter((p) => !pasted!.needed.includes(p)) : [];
  if (hit || pasted.text !== editor.text()) pasted = undefined;
  return added;
}
/**
 * Pasted code that names Dirt-Samples or drum machines pack sounds gets the line that
 * loads the pack (src/ui/opt-in.ts), as one undoable edit, unless the code changed since.
 */
async function addOptIns(text: string, packs: readonly GatedPack[]) {
  const { optInEdits } = await import("../src/ui/opt-in.ts");
  if (editor.text() !== text) return;
  const edits = optInEdits(text, packs);
  if (!edits.length) return;
  editor.apply(edits, { reveal: false, userEvent: "input.optin" });
  const names = packs.map((p) => OPT_IN[p].title).join(" and ");
  status(
    `Added the line that loads ${names} for the pasted code. Those sounds are fetched at runtime and have no verified licence: do not ship them.`,
  );
}
function showHistory() {
  const { undo, redo } = editor.history();
  $<HTMLButtonElement>("undo").disabled = !undo;
  $<HTMLButtonElement>("redo").disabled = !redo;
}
function edited() {
  const example = exampleById(currentExample);
  const text = editor.text();
  const dirty = !!example && text !== example.source;
  dirty ? drafts.set(currentExample, text) : drafts.delete(currentExample);
  saveSession();
  setDirty(dirty);
  if (!loading)
    status(
      playing
        ? "Edited. If it compiles, it takes over at an upcoming bar."
        : "Edited. Press Play to hear it.",
      playing ? "playing" : "idle",
    );
  setCompileState("pending");
  whatIf.render();
  // No debounce: the view follows every keystroke that compiles (see preview()).
  void preview();
}
function setDirty(dirty: boolean) {
  $("dirty").hidden = !dirty;
  $("revert").hidden = !dirty;
}
function setCompileState(
  state: "idle" | "pending" | "ok" | "error" | "queued" | "live",
  error?: string,
  bar?: number,
) {
  const el = $("compile-state");
  el.dataset.state = state;
  el.textContent =
    state === "pending"
      ? "checking…"
      : state === "ok"
        ? "compiles"
        : state === "queued"
          ? `next: bar ${bar}`
          : state === "live"
            ? `live from bar ${bar}`
            : state === "error"
              ? playing
                ? "error · still playing last"
                : "error"
              : "";
  const strip = $("editor-error");
  strip.hidden = state !== "error";
  if (error) strip.textContent = error;
}

/* ---------- Compilation (a fresh, pre-started worker per compile) ---------- */

interface Compiled {
  compiled: CompiledScore;
  view: SongView;
  /** The document the score was compiled from; release it once its spans are installed. */
  snapshot: SourceSnapshot;
}
const cancels: Partial<Record<"main" | "preview" | "export", () => void>> = {};
const startCompiler = () => new SandboxedCompiler();
// Scripts may change globals, so each compile gets its own sandboxed worker. The next one is
// started while the editor is idle, taking worker startup off the keystroke-to-view path.
let spareCompiler: SandboxedCompiler | undefined;
function compilerWorker() {
  const worker = spareCompiler ?? startCompiler();
  spareCompiler = undefined;
  setTimeout(() => (spareCompiler ??= startCompiler()));
  return worker;
}
function compileSource(slot: "main" | "preview" | "export" = "main") {
  cancels[slot]?.();
  const snapshot = editor.snapshot();
  const source = snapshot.text;
  const worker = compilerWorker();
  return new Promise<Compiled>((resolve, reject) => {
    const done = () => {
      clearTimeout(timeout);
      worker.terminate();
      if (cancels[slot] === cancel) delete cancels[slot];
    };
    const fail = (error: Error) => {
      editor.release(snapshot);
      reject(error);
    };
    const timeout = setTimeout(() => {
      done();
      fail(
        new Error(
          "Composition took too long to compile. Check for an infinite loop.",
        ),
      );
    }, 4000);
    const cancel = () => {
      done();
      fail(new DOMException("Compilation canceled.", "AbortError"));
    };
    cancels[slot] = cancel;
    worker.onmessage = ({ data }) => {
      done();
      // Replies come from composition code, so they are checked like any untrusted input.
      const reply = data as { error?: unknown };
      if (reply?.error !== undefined)
        return fail(new Error(String(reply.error).slice(0, 500)));
      let compiled: CompiledScore;
      try {
        compiled = checkCompiled(reply, source.length);
      } catch (error) {
        return fail(error as Error);
      }
      // The song names gm_*, VCSL, Dirt or drum-machine sounds: fetch those indexes once
      // and compile again with them.
      const needs =
        compiled.needs?.filter((name) => !samplePacks()[name]) ?? [];
      const maps = missingSampleMaps(compiled.needsMaps);
      if (!needs.length && !maps.length)
        return resolve({ compiled, view: songView(compiled.score), snapshot });
      // A newer compile in this slot cancels the wait like it cancels a compile.
      const wait = () => {
        delete cancels[slot];
        editor.release(snapshot);
        reject(new DOMException("Compilation canceled.", "AbortError"));
      };
      cancels[slot] = wait;
      const settle = (again: boolean) => {
        if (cancels[slot] !== wait) return;
        delete cancels[slot];
        if (!again)
          return resolve({
            compiled,
            view: songView(compiled.score),
            snapshot,
          });
        editor.release(snapshot);
        resolve(compileSource(slot));
      };
      // Sample maps by address are fetched once the code has rested for a second, so
      // typing an address fetches nothing per keystroke; a newer compile takes over.
      const rested = new Promise((done) =>
        setTimeout(done, maps.length ? 1000 : 0),
      );
      const fetchMaps = rested.then(() =>
        cancels[slot] === wait && editor.text() === source
          ? loadSampleMaps(maps)
          : undefined,
      );
      // Offline, the song plays without them (their sounds as sines, with a warning).
      Promise.all([loadSamplePacks(needs), fetchMaps]).then(
        () => settle(true),
        () => settle(false),
      );
    };
    worker.onerror = (e) => {
      done();
      fail(new Error(e.message || "The compiler worker failed to start."));
    };
    worker.postMessage({
      source,
      packs: samplePacks(),
      maps: sampleMaps(),
      mine: mineForCompiler(),
    });
  });
}
const aborted = (error: unknown) =>
  error instanceof DOMException && error.name === "AbortError";
/** Waveforms follow the score once its samples are in; a newer compile supersedes it. */
let audioToken = 0;
function showAudio(value: Compiled) {
  const token = ++audioToken;
  void withSamples(value.compiled).then((prepared) => {
    if (token === audioToken && score === value.view)
      arrangement.setAudio(prepared);
  });
}
// At most one preview compile runs; keystrokes during it coalesce into one follow-up.
let previewing = false,
  previewAgain = false,
  errorTimer: ReturnType<typeof setTimeout> | undefined;
async function preview() {
  if (previewing) {
    previewAgain = true;
    return;
  }
  previewing = true;
  const token = generation,
    text = editor.text();
  try {
    const value = await compileSource("preview");
    const needs = value.compiled.needsOptIn ?? [];
    // The code before a paste may finish compiling only after the paste.
    if (pasted && value.snapshot.text === pasted.before) pasted.needed = needs;
    lastNeeds = needs;
    if (token !== generation || value.snapshot.text !== editor.text()) {
      editor.release(value.snapshot);
      return;
    }
    // The added line starts another compile, which plays the pack's sounds.
    const added = pasteNeeds(value.snapshot.text, needs);
    if (added.length) void addOptIns(value.snapshot.text, added);
    clearTimeout(errorTimer);
    // Code, score and track view stay in step; only audio waits for the next bar.
    if (!loading) {
      showScore(value, !playing);
      showAudio(value);
      shown = value;
    }
    if (playing) return liveUpdate(value);
    editor.release(value.snapshot);
    setCompileState("ok");
    if (!loading) primeSoon(value);
    if (!loading && value.compiled.warnings.length)
      status(`Compiles.${warningText(value.compiled.warnings)}`);
  } catch (error) {
    // A newer draft is already queued; only the current text may report an error.
    if (aborted(error) || token !== generation || text !== editor.text())
      return;
    pasteNeeds(text, []);
    arrangement.clearPending();
    // Half-typed code is usually invalid for a moment; report it only once typing pauses.
    clearTimeout(errorTimer);
    errorTimer = setTimeout(() => {
      if (text !== editor.text()) return;
      setCompileState("error", message(error));
      if (playing)
        status(
          "The edit does not compile yet; the last working version keeps playing.",
          "playing",
        );
    }, 350);
  } finally {
    previewing = false;
    if (previewAgain) {
      previewAgain = false;
      void preview();
    }
  }
}

/* ---------- Live updates and playback highlighting ---------- */

interface Version extends Compiled {
  version: number;
  /** Bar of the loop at which this version took over. */
  bar: number;
  snapshot: SourceSnapshot;
  /** Set once the snapshot was released (its spans are installed or dropped). */
  released?: boolean;
}
/** What is sounding, and replacements the player accepted but has not switched to yet. */
let sounding: Version | undefined;
const queued = new Map<number, Version>();
let swapToken = 0;
function forget(
  entry: { snapshot: SourceSnapshot; released?: boolean } | undefined,
) {
  if (!entry || entry.released) return;
  editor.release(entry.snapshot);
  entry.released = true;
}
function clearLive() {
  swapToken++;
  fills.clear();
  for (const entry of queued.values()) forget(entry);
  queued.clear();
  forget(sounding);
  sounding = undefined;
  highlight.reset(undefined);
  editor.setSourceMap(null);
}
// Each live replacement builds an engine on the audio thread, so send at most one per 150 ms
// and only the newest; it still takes over at the same bar line.
let liveValue: Compiled | undefined,
  liveTimer: ReturnType<typeof setTimeout> | undefined,
  liveBusy = false,
  lastLive = -Infinity;
function liveUpdate(value: Compiled) {
  if (liveValue && liveValue !== value) editor.release(liveValue.snapshot);
  liveValue = value;
  setCompileState("pending");
  if (liveBusy || liveTimer) return;
  liveTimer = setTimeout(
    sendLive,
    Math.max(0, lastLive + 150 - performance.now()),
  );
}
async function sendLive() {
  liveTimer = undefined;
  const value = liveValue;
  liveValue = undefined;
  if (!value) return;
  liveBusy = true;
  lastLive = performance.now();
  try {
    await hotSwap(value);
  } finally {
    liveBusy = false;
    if (liveValue) liveUpdate(liveValue);
  }
}
function clearLiveUpdates() {
  clearTimeout(liveTimer);
  liveTimer = undefined;
  if (liveValue) editor.release(liveValue.snapshot);
  liveValue = undefined;
}
async function hotSwap(value: Compiled) {
  const target = player,
    token = generation,
    id = ++swapToken,
    source = value.snapshot.text;
  setCompileState("pending");
  const entry: Version = { ...value, version: -1, bar: 0 };
  try {
    const prepared = await withSamples(value.compiled, (text) => {
      if (id === swapToken) status(text, "playing");
    });
    if (token !== generation || target !== player || id !== swapToken)
      return forget(entry);
    const update: LiveUpdate = await target!.update(prepared);
    if (token !== generation || target !== player) return forget(entry);
    entry.version = update.version;
    entry.bar = update.bar;
    queued.set(update.version, entry);
    if (id !== swapToken || source !== editor.text()) return;
    setCompileState("queued", undefined, update.bar + 1);
    status(
      `Change compiled. It takes over at bar ${update.bar + 1}.${missingText(prepared)}${warningText(value.compiled.warnings)}`,
      "playing",
    );
  } catch (error) {
    forget(entry);
    if (
      aborted(error) ||
      token !== generation ||
      id !== swapToken ||
      source !== editor.text()
    )
      return;
    setCompileState("error", message(error));
    arrangement.clearPending();
    status(`Could not apply the change: ${message(error)}`, "playing");
  }
}
/** Versions sent only to add samples that arrived after playback started. */
const fills = new Set<number>();
/**
 * Once every sample of the playing song has arrived, hands the complete song to the player;
 * it takes over at the next bar. A live edit sent meanwhile already carries them all.
 */
async function fillIn(
  value: Compiled,
  token: number,
  swap: number,
  all: Promise<Prepared>,
) {
  const prepared = await all;
  const target = player;
  if (token !== generation || swap !== swapToken || !target) return;
  const update = await target.update(prepared);
  if (token !== generation || target !== player) return;
  fills.add(update.version);
  if (score === value.view) arrangement.setAudio(prepared);
  if (swap === swapToken)
    status(
      `Playing. Every sound is in from bar ${update.bar + 1}.${missingText(prepared)}${warningText(value.compiled.warnings)}`,
      "playing",
    );
}
/** Switch views and the highlighted spans when the player reports a new sounding version. */
function followVersion() {
  const version = player?.version() ?? 0;
  if (!sounding || version === sounding.version) return;
  if (fills.delete(version) && !queued.has(version)) {
    // The same code with all of its samples: views and spans stay as they are.
    sounding = { ...sounding, version };
    return;
  }
  const entry = queued.get(version);
  for (const [key, old] of queued)
    if (key <= version) {
      if (key !== version) forget(old);
      queued.delete(key);
    }
  forget(sounding);
  if (entry) {
    sounding = entry;
    // The timeline already shows the edited code; the transport follows what sounds.
    tape.setScore(entry.view);
    visualizer.setScore(entry.view);
    arrangement.setIntensity(intensity);
    if (!queued.size && entry.snapshot.text === editor.text()) {
      setCompileState("live", undefined, entry.bar + 1);
      // A seek while paused switches to the change without playing it yet.
      if (!paused)
        status(`Playing your change from bar ${entry.bar + 1}.`, "playing");
    }
    editor.setSourceMap(entry.snapshot, entry.compiled.spans);
    forget(entry);
  } else {
    // An unknown version (superseded on its way to the player) must not reuse old spans.
    sounding = { ...sounding, version, released: true };
    editor.setSourceMap(null);
  }
  highlight.reset(entry);
}
/** How long a released span takes to go dark. Snapping off at the rate of sixteenth
    notes strobes the editor; a slow fade keeps bright blocks from flickering. */
const FADE_MS = 300;
/** Fade levels are rounded to this many steps, so the editor redraws at most this often per span. */
const FADE_STEPS = 24;
/** Lights the source spans of the events sounding at the playback position. */
class Highlighter {
  /** Spans lit on the last update, and spans released since then that are still fading. */
  private shown = new Map<number, string>();
  private fading = new Map<number, { color: string; at: number }>();
  private entry: Version | undefined;
  private reach = 0.09;
  /** Events whose sound continues past the end of the loop, into the next pass. */
  private wrapping: number[] = [];
  private from = 0;
  private held = false;
  private loop = 0;
  private key = "";
  reset(entry: Version | undefined) {
    this.entry = entry?.compiled.spans.length ? entry : undefined;
    // A version starts notes from its hand-over or the last jump. After a hand-over,
    // earlier held notes belong to the retired version; after a jump they are picked up.
    this.from = player?.since() ?? 0;
    this.held = player?.pickedUp() ?? false;
    this.loop = player?.loops() ?? 0;
    this.wrapping = [];
    this.reach = 0.09;
    if (this.entry) {
      const { score } = this.entry.compiled;
      score.events.forEach((e, i) => {
        this.reach = Math.max(this.reach, Math.min(e.d, score.seconds));
        if (e.t + e.d > score.seconds) this.wrapping.push(i);
      });
    }
    this.shown.clear();
    this.fading.clear();
    if (this.key) editor.setSounding([]);
    this.key = "";
  }
  update(position: number, loop: number) {
    const entry = this.entry;
    if (!entry || editor.view.composing) return;
    if (loop !== this.loop) {
      // A new pass: every event plays, and the last pass's long notes ring into it.
      this.loop = loop;
      this.from = 0;
      this.held = true;
    }
    const { score, events: spansOf } = entry.compiled;
    const events = score.events;
    const lit = new Map<number, string>();
    const light = (i: number) => {
      const event = events[i]!;
      const track = entry.view.tracks[event.track];
      // Layers faded out by intensity or silenced by mute/solo are not sounding.
      if (
        !track ||
        intensityGain(track.intensity, intensity) < 0.05 ||
        arrangement.isSilenced(track.name)
      )
        return;
      for (const span of spansOf[i] ?? [])
        if (!lit.has(span)) lit.set(span, colors[event.track % colors.length]!);
    };
    let lo = 0,
      hi = events.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      events[mid]!.t < position - this.reach ? (lo = mid + 1) : (hi = mid);
    }
    for (let i = lo; i < events.length && events[i]!.t <= position; i++) {
      const e = events[i]!;
      if (e.t < this.from - 1e-6 && !(this.held && e.t + e.d > this.from))
        continue;
      // Short drum hits stay lit long enough to see; held notes for their duration.
      if (position < e.t + Math.max(e.d, 0.09)) light(i);
    }
    if (this.held || loop > 0)
      for (const i of this.wrapping) {
        const e = events[i]!;
        if (position < e.t + e.d - score.seconds) light(i);
      }
    const now = performance.now();
    for (const [span, color] of this.shown)
      if (!lit.has(span)) this.fading.set(span, { color, at: now });
    this.shown = lit;
    const spans = [...lit].map(([span, color]) => ({ span, color, level: 1 }));
    for (const [span, { color, at }] of this.fading) {
      const t = (now - at) / FADE_MS;
      // Smoothstep: no sudden drop as a note ends, and no pop as the glow disappears.
      const level =
        Math.round((1 - t * t * (3 - 2 * t)) * FADE_STEPS) / FADE_STEPS;
      if (lit.has(span) || t >= 1 || level <= 0) this.fading.delete(span);
      else spans.push({ span, color, level });
    }
    const key = spans.map((s) => `${s.span}${s.color}${s.level}`).join(",");
    if (key === this.key) return;
    this.key = key;
    editor.setSounding(spans);
  }
}
const highlight = new Highlighter();

/* ---------- Views ---------- */

const visualizer = new Visualizer($("viz-live"), $("viz-static"), {
  analyser: () => player?.getAnalyser(),
  position: () => player?.position() ?? 0,
});
// Notation hovers follow the playing score's clock.
setPlayback(() =>
  playing && score && player
    ? { seconds: player.position(), bpm: score.bpm }
    : null,
);
const arrangement = new Arrangement(
  $("roll"),
  $("track-labels"),
  $("playhead"),
  $("waveform-status"),
);
/** Timeline edits become ordinary, undoable code edits that compile like typing. */
function editFromArrangement(what: string, changes: () => SourceChange[]) {
  try {
    const text = editor.text();
    const edits = changes().filter(
      (c) => text.slice(c.from, c.to) !== c.insert,
    );
    if (!edits.length) return true;
    editor.apply(edits);
  } catch (error) {
    status(message(error), playing ? "playing" : "error");
    return false;
  }
  status(
    playing
      ? `${what} written to the code. It takes over at the next bar.`
      : `${what} written to the code.`,
    playing ? "playing" : "idle",
  );
  return true;
}
// A gain slider is heard as it moves; the code it writes takes over at the next bar.
arrangement.onLevel = (track, level) => player?.setTrackLevel(track, level);
arrangement.onMix = (silenced, summary) => {
  player?.setMutedTracks(silenced);
  if (summary) status(summary, playing ? "playing" : "idle");
};
arrangement.editing = {
  windows(track) {
    try {
      return trackWindows(editor.text(), track);
    } catch (error) {
      status(message(error), playing ? "playing" : "error");
    }
  },
  setWindows: (track, windows) =>
    editFromArrangement(`Bars of ${track}`, () =>
      setTrackWindows(editor.text(), track, windows),
    ),
  setGain: (track, gain, current) =>
    editFromArrangement(`Gain of ${track}`, () =>
      setTrackGain(editor.text(), track, gain, current),
    ),
  locked: (track) => trackEditable(editor.text(), track),
};
const tape = new BeatWheel($<HTMLCanvasElement>("wheel"), {
  bar: $("bar-beat"),
  frac: $("position-frac"),
});
tape.silent = (track) => {
  const joins = score?.tracks.find((t) => t.name === track)?.intensity ?? 0;
  return (
    arrangement.isSilenced(track) || intensityGain(joins, intensity) < 0.05
  );
};
/** Code an action writes: applied as one undoable edit, lit, and heard. */
function write(changes: SourceChange[], said: string) {
  const at = Math.min(...changes.map((c) => c.from));
  editor.apply(changes, { reveal: false, userEvent: "input.whatif" });
  const first = changes.find((c) => c.from === at)!;
  editor.flash(at, at + Math.max(first.insert.length, 1));
  if (!playing && !loading) void start();
  status(said, "playing");
}
const whatIf = new WhatIf($("whatif"), {
  text: () => editor.text(),
  write,
  refuse: (reason) => status(reason, playing ? "playing" : "error"),
});
const markPicked = () => {
  for (const lane of document.querySelectorAll<HTMLElement>(".lane-label"))
    lane.classList.toggle(
      "is-picked",
      lane.querySelector(".lane-name")?.textContent === whatIf.track,
    );
};
$("track-labels").addEventListener("click", (event) => {
  const target = event.target as HTMLElement;
  if (target.closest("button, input")) return;
  const name = target
    .closest(".lane-label")
    ?.querySelector(".lane-name")?.textContent;
  if (!name) return;
  whatIf.pick(name);
  markPicked();
});
const slider = new IntensitySlider(intensityInput, $("intensity-marks"));
let lastMeter = 0;
/** When the output was last above silence, to notice a song nobody can hear. */
let lastLoud = 0,
  warnedQuiet = false;
visualizer.onLevel = (peak) => {
  const now = performance.now();
  if (peak > 0.0005) {
    lastLoud = now;
    warnedQuiet = false;
  } else if (playing && !paused && !warnedQuiet && now - lastLoud > 5000) {
    warnedQuiet = true;
    status(
      audioContext?.state === "running"
        ? "This part of the song is silent. Raise Intensity or check for a lit M."
        : "Your Mac is holding the sound back. Press Stop, then Play.",
      "error",
    );
  }
  if (now - lastMeter < 100 && peak > 0) return;
  lastMeter = now;
  const db = peak > 0.00001 ? 20 * Math.log10(peak) : -Infinity;
  $("viz-db").textContent = Number.isFinite(db)
    ? `${db.toFixed(1)} dB`
    : "−∞ dB";
  $("viz-meter-fill").style.setProperty(
    "--level",
    String(Math.max(0, Math.min(1, (db + 60) / 60))),
  );
};

/** `transport` also retimes the tape and visualizer; while playing they follow the audio. */
function showScore(compiled: Compiled, transport = true) {
  const value = compiled.view;
  score = value;
  colors = value.tracks.map((_, i) => trackColor(value, i));
  const title = value.title || exampleById(currentExample)?.title || "Untitled";
  for (const id of ["title", "library-title", "filename"])
    $(id).textContent = title;
  $("tempo").textContent = String(value.bpm);
  $("bars").textContent = String(Math.round(value.bars * 1000) / 1000);
  $("tracks").textContent = String(value.tracks.length);
  $("duration").textContent = time(value.seconds);
  $("note-count").textContent =
    `${value.events.length} notes · ${value.tracks.length} layers${value.loop ? " · loops" : ""}`;
  slider.setThresholds(
    value.tracks
      .map((track, i) => ({
        value: track.intensity,
        color: colors[i % colors.length]!,
        name: track.name,
      }))
      .filter((mark) => mark.value > 0),
  );
  arrangement.setScore(value, colors);
  tape.setColors(colors);
  whatIf.setScore(value, colors);
  markPicked();
  editor.setTrackColors(
    Object.fromEntries(
      value.tracks.map((t, i) => [t.name, colors[i % colors.length]!]),
    ),
  );
  if (transport) {
    visualizer.setScore(value);
    tape.setScore(value);
  }
  if (!playing && !loading) showCue();
}

/* ---------- Transport ---------- */

function setPlayButton(state: "idle" | "loading" | "playing" | "paused") {
  play.dataset.state = state;
  $<HTMLButtonElement>("stop").disabled = state === "idle" && !cue;
  play.disabled = state === "loading";
  play.setAttribute("aria-busy", String(state === "loading"));
  play.querySelector(".play-label")!.textContent =
    state === "loading"
      ? "Loading…"
      : state === "playing"
        ? "Pause"
        : state === "paused"
          ? "Resume"
          : "Play";
  play.setAttribute(
    "aria-label",
    state === "playing"
      ? "Pause playback"
      : state === "paused"
        ? "Resume playback"
        : "Play composition",
  );
}
function showLoop(loop: number | undefined) {
  const text = loop === undefined ? "–" : String(loop + 1);
  if (text !== lastLoop) {
    const el = $("loop-count");
    el.textContent = lastLoop = text;
    el.parentElement!.dataset.empty = String(loop === undefined);
  }
}
/** While stopped, park the playhead where Play will start. */
function showCue() {
  if (!score || cue >= score.seconds + score.tail) cue = 0;
  $<HTMLButtonElement>("stop").disabled = !cue;
  $("position").textContent = lastClock = time(cue);
  showLoop(undefined);
  arrangement.setPosition(cue || undefined, false);
  tape.setPosition(cue || undefined);
}
function stop() {
  generation++;
  playing = false;
  paused = false;
  loading = false;
  cue = 0;
  cancels.main?.();
  cancels.preview?.();
  previewAgain = false;
  clearTimeout(errorTimer);
  clearLiveUpdates();
  setCompileState("idle");
  clearLive();
  // The context stays: opening another one costs time at the next Play.
  player?.dispose(false);
  player = undefined;
  setPlayButton("idle");
  showCue();
  visualizer.setActive(false);
  document.body.classList.remove("is-playing");
}
function halt() {
  if (!playing && !loading) return;
  stop();
  status("Stopped.");
  if (shown) void prime(shown);
}
async function pause() {
  const target = player;
  if (!playing || paused || !target) return;
  paused = true;
  setPlayButton("paused");
  // Said now, not once the fade has finished: an edit may report its own status meanwhile.
  status(`Paused at ${time(target.position())}.`);
  try {
    await target.pause();
  } catch (error) {
    if (target === player) status(message(error), "error");
  }
}
async function resume() {
  const target = player;
  if (!playing || !paused || !target) return;
  paused = false;
  setPlayButton("playing");
  try {
    await target.resume();
    if (target === player && !paused) status("Playing.", "playing");
  } catch (error) {
    if (target === player) status(message(error), "error");
  }
}
/** The transport's main key: play when stopped, otherwise pause or resume. */
function playPause() {
  if (loading) return;
  if (!playing) void start();
  else if (paused) void resume();
  else void pause();
}
/** Move the playhead: a jump while playing or paused, the starting point while stopped. */
function seekTo(seconds: number) {
  if (!score || loading) return;
  const end = score.seconds + score.tail;
  const position = Math.max(0, Math.min(seconds, end - 0.05));
  if (!playing || !player) {
    cue = position;
    showCue();
    status(cue ? `Play starts at ${time(cue)}.` : "Press Play.");
    return;
  }
  const target = player;
  const follow = () => {
    if (target !== player) return;
    highlight.reset(sounding);
    if (paused) status(`Paused at ${time(target.position())}.`);
  };
  target.seek(position).then(follow, (error) => {
    if (target === player && !aborted(error))
      status(message(error), paused ? "idle" : "playing");
  });
  follow();
}
/* ---------- Ready before Play ---------- */

// Building a song's engine (its rooms above all) takes the audio thread seconds in WebKit.
// So it is built as soon as a song is open, and Play only has to say go.
interface Primed {
  text: string;
  value: Compiled;
  prepared: Prepared;
  player: WasmPlayer;
}
/** The song on screen, as last compiled. */
let shown: Compiled | undefined;
let primed: Primed | undefined,
  priming = 0;
function dropPrimed() {
  priming++;
  primed?.player.dispose(false);
  primed = undefined;
}
/** The one audio context. Undefined where a page may not start sound before a click. */
async function readyContext() {
  if (!audioContext || audioContext.state === "closed")
    audioContext = new AudioContext({ latencyHint: "interactive" });
  const context = audioContext;
  if (context.state !== "running")
    await Promise.race([
      context.resume().catch(() => {}),
      new Promise((done) => setTimeout(done, 400)),
    ]);
  return (context.state as string) === "running" ? context : undefined;
}
/** While typing, only the version that rests is worth an engine. */
let primeTimer: ReturnType<typeof setTimeout> | undefined;
function primeSoon(value: Compiled) {
  clearTimeout(primeTimer);
  primeTimer = setTimeout(() => void prime(value), 500);
}
async function prime(value: Compiled) {
  dropPrimed();
  if (playing || loading) return;
  const id = priming,
    text = value.snapshot.text;
  const prepared = await withSamples(value.compiled);
  if (id !== priming || playing || loading) return;
  const context = await readyContext();
  if (!context || id !== priming || playing || loading) return;
  const next = new WasmPlayer(context);
  try {
    await next.load(prepared);
  } catch {
    return next.dispose(false);
  }
  if (id !== priming || playing || loading) return next.dispose(false);
  primed = { text, value, prepared, player: next };
  document.body.dataset.primed = text.length ? "true" : "";
}
async function start() {
  // Restarting goes back to the beginning; from a stop, Play starts at the parked playhead.
  const from = playing || loading ? 0 : cue;
  stop();
  const token = generation;
  loading = true;
  const ready =
    primed && primed.text === editor.text() && !from ? primed : undefined;
  if (ready) primed = undefined;
  else dropPrimed();
  setPlayButton("loading");
  status("Getting the song ready…", "busy");
  let compiled = false;
  try {
    // Resume directly in the click/keyboard gesture, before compilation or network awaits.
    if (!audioContext || audioContext.state === "closed")
      audioContext = new AudioContext({ latencyHint: "interactive" });
    const context = audioContext;
    const resumed = context.resume();
    void resumed.catch(() => {});
    if (ready) return await go(ready, resumed, token);
    const value = await compileSource("main");
    if (token !== generation) return editor.release(value.snapshot);
    compiled = true;
    setCompileState("ok");
    showScore(value);
    shown = value;
    sounding = { ...value, version: 0, bar: 0 };
    status("Loading its sounds…", "busy");
    // Start without waiting for every sample: once the sounds of the first
    // seconds are in, play; the rest join at the next bar as they arrive.
    const { order, soon } = firstUse(value.compiled, from, 4);
    const all = withSamples(
      value.compiled,
      (text) => {
        if (token === generation && loading) status(text, "busy");
      },
      order,
    );
    const early = loader
      .load(value.compiled.sources, soon)
      .then(() =>
        prepareScore(value.compiled, loader.available(value.compiled.sources)),
      );
    const swap = swapToken;
    const race = await Promise.race([
      all.then((p) => ({ prepared: p, complete: true })),
      early.then((p) => ({ prepared: p, complete: false })),
    ]);
    const { prepared } = race;
    // Sounds still on their way (failed ones are reported, not waited for).
    const pending = Object.values(prepared.failed).filter(
      (reason) => reason === "not loaded",
    ).length;
    const complete = race.complete || pending === 0;
    if (token !== generation) return;
    if (score === value.view) arrangement.setAudio(prepared);
    const next = new WasmPlayer(context);
    player = next;
    await next.load(prepared);
    if (token !== generation) {
      next.dispose();
      return;
    }
    await resumed;
    next.setControl("intensity", intensity);
    next.setMutedTracks(arrangement.silencedTracks());
    await next.play(from < value.view.seconds + value.view.tail ? from : 0);
    if (token !== generation) {
      next.dispose();
      return;
    }
    playing = true;
    loading = false;
    lastLoud = performance.now();
    setPlayButton("playing");
    document.body.classList.add("is-playing");
    visualizer.setActive(true);
    status(
      complete
        ? `Playing.${missingText(prepared)}${warningText(value.compiled.warnings)}`
        : `Playing. ${plural(pending, "more sound")} loading; they join at a bar line once in.`,
      "playing",
    );
    if (!complete) void fillIn(value, token, swap, all);
    editor.setSourceMap(sounding.snapshot, value.compiled.spans);
    forget(sounding);
    highlight.reset(sounding);
    animate();
    // Edits typed while instruments were loading apply live as well.
    if (editor.text() !== value.snapshot.text) void preview();
  } catch (error) {
    if (token !== generation) return;
    stop();
    if (!compiled) setCompileState("error", message(error));
    status(message(error), "error");
  }
}
/** Plays a song whose engine already stands. */
async function go(ready: Primed, resumed: Promise<void>, token: number) {
  const next = ready.player;
  player = next;
  await resumed;
  if (token !== generation) return;
  next.setControl("intensity", intensity);
  next.setMutedTracks(arrangement.silencedTracks());
  await next.play();
  if (token !== generation) return;
  const snapshot = editor.snapshot();
  sounding = { ...ready.value, snapshot, version: 0, bar: 0 };
  playing = true;
  loading = false;
  lastLoud = performance.now();
  setPlayButton("playing");
  document.body.classList.add("is-playing");
  visualizer.setActive(true);
  status(
    `Playing.${missingText(ready.prepared)}${warningText(ready.value.compiled.warnings)}`,
    "playing",
  );
  editor.setSourceMap(snapshot, ready.value.compiled.spans);
  forget(sounding);
  highlight.reset(sounding);
  animate();
}
let frame = 0;
function animate() {
  cancelAnimationFrame(frame);
  frame = 0;
  if (!playing || !score || !player) return;
  followVersion();
  const position = player.position(),
    loop = player.loops();
  highlight.update(position, loop);
  const clock = time(position);
  if (clock !== lastClock) $("position").textContent = lastClock = clock;
  showLoop(score.loop ? loop : undefined);
  arrangement.setPosition(position);
  tape.setPosition(position);
  if (player.ended()) {
    stop();
    status("Finished. Press Play to hear it again.");
    return;
  }
  frame = requestAnimationFrame(animate);
}
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && playing) animate();
});

/* ---------- Examples ---------- */

async function choose(id: string, play = false) {
  const example = exampleById(id);
  if (!example) return;
  stop();
  dropPrimed();
  shown = undefined;
  arrangement.resetMix();
  if (id !== LESSON) lesson.end();
  const token = generation;
  currentExample = id;
  saveSession();
  editor.setText(drafts.get(id) ?? example.source);
  setDirty(drafts.has(id));
  $("filename").textContent = example.title;
  $("library-title").textContent = example.title;
  document
    .querySelectorAll<HTMLButtonElement>("[data-example]")
    .forEach((button) => {
      const selected = button.dataset.example === id;
      button.classList.toggle("selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
  if (play) return start();
  status("Getting the song ready…", "busy");
  try {
    const value = await compileSource();
    editor.release(value.snapshot);
    if (token !== generation) return;
    setCompileState("ok");
    showScore(value);
    shown = value;
    // The engine first: drawing the waveforms would compete with it for the processor.
    await Promise.race([
      prime(value),
      new Promise((done) => setTimeout(done, 4000)),
    ]);
    // An edit made meanwhile draws its own waveforms.
    if (token !== generation || score !== value.view) return;
    showAudio(value);
    status(`Press Play.${warningText(value.compiled.warnings)}`);
  } catch (error) {
    if (token !== generation) return;
    setCompileState("error", message(error));
    status(message(error), "error");
  }
}
/* ---------- Songs, Sounds, Guide: sheets opened from the top bar ---------- */

const library = $<HTMLDialogElement>("library"),
  guide = $<HTMLDialogElement>("guide"),
  soundsSheet = $<HTMLDialogElement>("sounds");
const sheets = [library, guide, soundsSheet];
const sheetOpen = () => sheets.some((s) => s.open);
for (const sheet of sheets) {
  // A click on the backdrop (the dialog element itself, outside its content) closes it.
  sheet.addEventListener("click", (e) => {
    const target = e.target as HTMLElement;
    if (target === sheet || target.closest("[data-close]")) sheet.close();
  });
  sheet.addEventListener("close", stopTry);
}
function openLibrary() {
  if (!sheetOpen()) library.showModal();
}
$("open-library").onclick = openLibrary;
$("close-library").onclick = () => library.close();
library.addEventListener("close", () => $("open-library").focus());
for (const button of library.querySelectorAll<HTMLButtonElement>(
  "[data-example]",
))
  button.onclick = () => {
    library.close();
    void choose(button.dataset.example!, true);
  };
function openGuide(section?: string) {
  library.close();
  if (!guide.open) guide.showModal();
  if (section) document.getElementById(section)?.scrollIntoView();
}
$("open-guide").onclick = () => openGuide();
document.addEventListener("click", (event) => {
  const target = event.target as HTMLElement;
  const menu = $<HTMLDetailsElement>("export-menu");
  if (menu.open && !target.closest("summary")) menu.open = false;
  const door = target.closest<HTMLElement>("[data-guide]");
  if (door) return openGuide(door.dataset.guide);
  if (target.closest("[data-lesson]")) return beginLesson();
  const link = target.closest<HTMLAnchorElement>(".guide-nav a");
  if (link) {
    event.preventDefault();
    document.querySelector(link.hash)?.scrollIntoView({ behavior: "smooth" });
  }
  const ask = target.closest<HTMLElement>("[data-ask]");
  if (ask)
    void navigator.clipboard.writeText(ask.dataset.ask!).then(
      () => (ask.querySelector("span")!.textContent = "Copied"),
      () => (ask.querySelector("span")!.textContent = "Select and copy"),
    );
});

/* ---------- Hear one thing: a sound or an idea from the guide ---------- */

let trying: WasmPlayer | undefined,
  tryButton: HTMLElement | undefined,
  tryId = 0;
function stopTry() {
  tryId++;
  trying?.dispose(false);
  trying = undefined;
  tryButton?.removeAttribute("data-on");
  tryButton = undefined;
}
/** Plays an expression by itself; the song waits. `loop` repeats it until stopped. */
async function tryOut(expression: string, loop: boolean, button?: HTMLElement) {
  const same = button && button === tryButton;
  stopTry();
  if (same) return;
  if (playing && !paused) void pause();
  const id = tryId;
  tryButton = button;
  button?.setAttribute("data-on", "");
  if (!audioContext || audioContext.state === "closed")
    audioContext = new AudioContext({ latencyHint: "interactive" });
  const context = audioContext;
  const resumed = context.resume();
  void resumed.catch(() => {});
  try {
    const compiled = await compileText(
      `export default song({ bpm: ${loop ? 110 : 90}, bars: ${loop ? 4 : 1}, loop: ${loop}, tail: 3 }, { one: ${expression} });`,
    );
    const prepared = await withSamples(compiled);
    if (id !== tryId) return;
    if (prepared.missing.length) throw new Error("This sound did not load.");
    const next = (trying = new WasmPlayer(context));
    await next.load(prepared);
    await resumed;
    if (id !== tryId) return;
    next.setControl("intensity", 1);
    await next.play();
  } catch (error) {
    if (id === tryId) {
      stopTry();
      status(message(error), "error");
    }
  }
}
/** One compile of text that is not the open song. */
function compileText(source: string) {
  const worker = compilerWorker();
  return new Promise<CompiledScore>((resolve, reject) => {
    const timeout = setTimeout(() => {
      worker.terminate();
      reject(new Error("That took too long to compile."));
    }, 4000);
    worker.onmessage = ({ data }) => {
      clearTimeout(timeout);
      worker.terminate();
      const reply = data as { error?: unknown };
      if (reply?.error !== undefined)
        return reject(new Error(String(reply.error).slice(0, 500)));
      try {
        resolve(checkCompiled(reply, source.length));
      } catch (error) {
        reject(error as Error);
      }
    };
    worker.onerror = (e) => {
      clearTimeout(timeout);
      worker.terminate();
      reject(new Error(e.message || "The compiler worker failed to start."));
    };
    worker.postMessage({
      source,
      packs: samplePacks(),
      maps: sampleMaps(),
      mine: mineForCompiler(),
    });
  });
}
for (const button of guide.querySelectorAll<HTMLElement>("[data-try]"))
  button.onclick = () =>
    void tryOut(GUIDE_TRIES[button.dataset.try!]!, true, button);

const sounds = new Sounds(soundsSheet, {
  hear: (sound) => void tryOut(sound.hear, false),
  add(sound) {
    addPart(sound.name, sound.part, `${sound.label}, added from Sounds.`);
  },
  changed: () => void preview(),
});
$("open-sounds").onclick = () => sounds.show();
function addPart(wish: string, code: string, comment: string) {
  const { name, changes } = addTrack(editor.text(), wish, code, comment);
  write(changes, `${name} joins at the next bar.`);
  whatIf.track = name;
  return name;
}

/* ---------- Your first beat ---------- */

/** Replaces the code with `text`, touching and lighting only what differs. */
function morph(text: string, said = "It joins at the next bar.") {
  const old = editor.text();
  if (old === text) return;
  let from = 0;
  while (from < old.length && from < text.length && old[from] === text[from])
    from++;
  let end = 0;
  while (
    end < old.length - from &&
    end < text.length - from &&
    old[old.length - 1 - end] === text[text.length - 1 - end]
  )
    end++;
  write(
    [
      {
        from,
        to: old.length - end,
        insert: text.slice(from, text.length - end),
      },
    ],
    said,
  );
}
const lesson = new Lesson($("lesson"), {
  text: () => editor.text(),
  morph,
  close: () => lesson.end(),
});
function beginLesson() {
  for (const sheet of sheets) sheet.close();
  drafts.delete(LESSON);
  void choose(LESSON, true);
  if (studio.classList.contains("code-collapsed")) setCodeCollapsed(false);
  lesson.go(0);
}

$("undo").onclick = () => editor.undo();
$("redo").onclick = () => editor.redo();
$("revert").onclick = () => {
  drafts.delete(currentExample);
  void choose(currentExample);
  editor.focus();
};

/* ---------- Controls ---------- */

play.onclick = playPause;
// The desktop Producer dispatches its restart shortcut at the window.
window.addEventListener("keydown", (event) => {
  if (
    event.target === window &&
    event.key === "Enter" &&
    (event.metaKey || event.ctrlKey)
  )
    void start();
});
arrangement.onSeek = seekTo;
$("stop").onclick = () => {
  stop();
  status("Stopped.");
  if (shown) void prime(shown);
};
intensityInput.oninput = () => {
  intensity = Number(intensityInput.value) / 100;
  $("intensity-value").firstChild!.textContent = String(
    Math.round(intensity * 100),
  );
  slider.setValue(intensity);
  player?.setControl("intensity", intensity);
  arrangement.setIntensity(intensity);
  saveSession();
};
/** The code collapses to a rail beside the timeline, like a sidebar. */
const codeKey = "walzer:code-collapsed";
function setCodeCollapsed(collapsed: boolean) {
  studio.classList.toggle("code-collapsed", collapsed);
  const toggle = $("code-toggle"),
    label = collapsed ? "Show code" : "Hide code";
  toggle.setAttribute("aria-expanded", String(!collapsed));
  toggle.setAttribute("aria-label", label);
  toggle.title = `${label} (E)`;
  try {
    localStorage.setItem(codeKey, collapsed ? "1" : "0");
  } catch {}
}
const toggleCode = () => {
  const collapsing = !studio.classList.contains("code-collapsed");
  // Focus would otherwise be left in the hidden editor.
  if (collapsing && $("editor-host").contains(document.activeElement))
    $("code-toggle").focus();
  setCodeCollapsed(collapsing);
};
$("code-toggle").onclick = toggleCode;
try {
  if (localStorage.getItem(codeKey) === "1") setCodeCollapsed(true);
} catch {}

const typing = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    /^(INPUT|SELECT|TEXTAREA)$/.test(target.tagName));
/** Text fields keep their own undo; sliders and buttons have none. The code editor's own
 * keymap handles its keys first, so what reaches here from it (Ctrl+Shift+Z) is ours. */
const textField = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  !target.closest(".cm-content") &&
  (target.isContentEditable ||
    target.tagName === "TEXTAREA" ||
    (target instanceof HTMLInputElement &&
      !/^(range|checkbox|radio|button|submit|reset|color|file)$/.test(
        target.type,
      )));
document.addEventListener("keydown", (e) => {
  if (e.defaultPrevented) return;
  const modKey = e.ctrlKey || e.metaKey;
  const key = e.key.toLowerCase();
  // The code's undo history works from anywhere, e.g. right after a timeline edit.
  if (
    modKey &&
    !e.altKey &&
    (key === "z" || key === "y") &&
    !textField(e.target)
  ) {
    e.preventDefault();
    if (key === "z" && !e.shiftKey) editor.undo();
    else editor.redo();
  } else if (modKey && e.key === "Enter") {
    e.preventDefault();
    void start();
  } else if (modKey && e.key === ".") {
    e.preventDefault();
    halt();
  } else if (modKey || e.altKey || typing(e.target)) return;
  else if (e.key === " " && e.target === document.body && !sheetOpen()) {
    e.preventDefault();
    loading ? halt() : playPause();
  } else if (
    score &&
    !sheetOpen() &&
    (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "Home")
  ) {
    e.preventDefault();
    // Step to the bar line before or after the playhead; the loop wraps.
    const bar = score.seconds / score.bars,
      length = score.seconds + score.tail,
      at = playing ? (player?.position() ?? 0) : cue;
    const next =
      e.key === "Home"
        ? 0
        : e.key === "ArrowLeft"
          ? Math.max(0, Math.ceil(at / bar - 0.05) - 1) * bar
          : (Math.floor(at / bar + 0.05) + 1) * bar;
    seekTo(score.loop && next >= length - 1e-6 ? 0 : next);
  } else if ((e.key === "o" || e.key === "O") && !sheetOpen()) {
    e.preventDefault();
    openLibrary();
  } else if ((e.key === "e" || e.key === "E") && !sheetOpen()) {
    e.preventDefault();
    toggleCode();
  } else if (e.key === "Escape")
    $<HTMLDetailsElement>("export-menu").open = false;
});

/* ---------- Export ---------- */

function download(bytes: BlobPart, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([bytes], { type })),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
async function busy(button: HTMLButtonElement, task: () => Promise<void>) {
  button.disabled = true;
  button.setAttribute("aria-busy", "true");
  try {
    await task();
  } catch (error) {
    if (!(error instanceof DOMException && error.name === "AbortError"))
      status(message(error), "error");
  } finally {
    button.disabled = false;
    button.removeAttribute("aria-busy");
  }
}
async function exportCompile(): Promise<Prepared> {
  let value: Compiled;
  try {
    value = await compileSource("export");
    editor.release(value.snapshot);
    setCompileState("ok");
    if (!playing && !loading) showScore(value);
  } catch (error) {
    setCompileState("error", message(error));
    throw error;
  }
  return withSamples(value.compiled, (text) => status(text, "busy"));
}
$<HTMLButtonElement>("export-score").onclick = () =>
  void busy($("export-score"), async () => {
    status("Packing score and samples…", "busy");
    const prepared = await exportCompile();
    download(
      packedScore(prepared, 2),
      `${currentExample}.json`,
      "application/json",
    );
    status(
      `Score exported as JSON with its samples.${missingText(prepared)}${unverifiedText(prepared)}`,
    );
  });
async function renderWav() {
  status("Rendering the loop…", "busy");
  const prepared = await exportCompile();
  const tail = exportTail(prepared.score);
  if (prepared.score.seconds + tail > 240)
    throw new Error("A recording can be up to four minutes; use fewer bars.");
  status("Rendering the loop…", "busy");
  const module = await wasmModule();
  renderWorker?.terminate();
  const worker = new Worker(new URL("./render.worker.ts", import.meta.url), {
    type: "module",
  });
  renderWorker = worker;
  const json = new TextEncoder().encode(JSON.stringify(prepared.score));
  const bytes = await new Promise<ArrayBuffer>((resolve, reject) => {
    const timeout = setTimeout(() => {
      worker.terminate();
      reject(new Error("Audio render timed out."));
    }, 180000);
    worker.onmessage = ({ data }) => {
      clearTimeout(timeout);
      worker.terminate();
      data.error ? reject(new Error(data.error)) : resolve(data.bytes);
    };
    worker.onerror = (e) => {
      clearTimeout(timeout);
      worker.terminate();
      reject(new Error(e.message || "The render worker failed."));
    };
    worker.postMessage(
      {
        score: json.buffer,
        samples: prepared.samples,
        module,
        intensity,
        tail,
      },
      [json.buffer],
    );
  });
  return {
    bytes,
    note: `${missingText(prepared)}${unverifiedText(prepared)}`,
  };
}
$<HTMLButtonElement>("export-wav").onclick = () =>
  void busy($("export-wav"), async () => {
    const { bytes, note } = await renderWav();
    download(bytes, `${currentExample}.wav`, "audio/wav");
    status(`WAV saved: one loop and its tail, stereo, 48 kHz.${note}`);
  });
$<HTMLButtonElement>("export-daw").onclick = () =>
  void busy($("export-daw"), async () => {
    const { bytes, note } = await renderWav();
    const name = `soundscrypt-${currentExample}-${Date.now()}.wav`;
    const reply = await fetch(`/v1/bounce?name=${encodeURIComponent(name)}`, {
      method: "POST",
      headers: { "Content-Type": "audio/wav" },
      body: bytes,
    });
    if (!reply.ok)
      throw new Error("AGENT DAW did not take the WAV. Save it instead.");
    const info = (await reply.json().catch(() => ({}))) as { file?: string };
    status(`In AGENT DAW’s Bounces: ${info.file ?? name}.${note}`);
  });
$("export-daw").hidden = import.meta.env.BASE_URL !== "/soundscrypt/";

/* ---------- Producer: the bot's side of this window ---------- */

const strip = new ProducerStrip($("producer"));
/** Compiles what is in the editor now, so an answer to Producer is the truth. */
async function verdict() {
  try {
    const value = await compileSource("export");
    editor.release(value.snapshot);
    const { missing } = await withSamples(value.compiled);
    const { warnings } = value.compiled;
    return {
      ok: true,
      tracks: value.view.tracks.map((t) => t.name),
      ...(warnings.length ? { warnings: [...warnings] } : {}),
      // Parts that name these play nothing.
      ...(missing.length ? { silent: missing } : {}),
    };
  } catch (error) {
    return { ok: false, error: message(error) };
  }
}
const api: StudioApi = {
  version: 2,
  state: () => ({
    title: score?.title || (exampleById(currentExample)?.title ?? ""),
    song: currentExample,
    code: editor.text(),
    playing: playing && !paused,
    status: $("status").textContent ?? "",
    error: $("editor-error").hidden ? null : $("editor-error").textContent,
    bpm: score?.bpm ?? null,
    bars: score?.bars ?? null,
    intensity,
    tracks: (score?.tracks ?? []).map((t, i) => ({
      name: t.name,
      drum: isDrum(score!, i),
      joinsAt: t.intensity,
      muted: arrangement.isSilenced(t.name),
      moves: movesFor(score!, i).map((m) => m.id),
    })),
  }),
  async setCode(
    code,
    { say = "Writing the song", play = true, typed = true } = {},
  ) {
    strip.say(say);
    lesson.end();
    for (const sheet of sheets) sheet.close();
    if (studio.classList.contains("code-collapsed")) setCodeCollapsed(false);
    const old = editor.text();
    if (typed && !playing) {
      // Written part by part, so the artist can follow; each part is lit as it lands.
      const parts = code.split(/(?<=\n)(?=\n)/);
      let built = "";
      for (const part of parts) {
        const from = built.length;
        built += part;
        editor.apply([{ from: 0, to: editor.text().length, insert: built }], {
          reveal: false,
          userEvent: "input.producer",
        });
        editor.flash(from, built.length);
        await new Promise((done) =>
          setTimeout(done, Math.min(420, 2600 / parts.length)),
        );
      }
    } else if (old !== code) {
      morph(code, say);
    }
    const result = await verdict();
    if (result.ok && play && !playing) void start();
    return result;
  },
  async addPart({ name, code, say }) {
    strip.say(say ?? `Adding ${name}`);
    try {
      const written = addPart(name, code, say ?? `${name}, added by Producer.`);
      return { ...(await verdict()), name: written };
    } catch (error) {
      return { ok: false, error: message(error) };
    }
  },
  whatIf(track, move, on) {
    const known = score?.tracks.findIndex((t) => t.name === track) ?? -1;
    if (known < 0) return { ok: false, error: `No part is called "${track}".` };
    const moves = movesFor(score!, known).map((m) => m.id);
    const found = moveById(move);
    if (!found || !moves.includes(move))
      return { ok: false, error: `No move "${move}" for ${track}.`, moves };
    strip.say(`${track}: ${found.label.toLowerCase()}`);
    whatIf.pick(track);
    markPicked();
    return { ok: whatIf.run(found, track, on), moves };
  },
  transport(mode) {
    if (mode === "stop") halt();
    else if (mode === "restart" || (!playing && !loading)) void start();
    else if (paused) void resume();
    strip.say(mode === "stop" ? "Stopping" : "Playing");
    return { ok: true };
  },
  async intensity(value) {
    const goal = Math.max(0, Math.min(1, value > 1 ? value / 100 : value));
    strip.say(`Intensity to ${Math.round(goal * 100)}%`);
    const from = intensity;
    for (let i = 1; i <= 14; i++) {
      intensityInput.value = String((from + ((goal - from) * i) / 14) * 100);
      intensityInput.dispatchEvent(new Event("input"));
      await new Promise((done) => setTimeout(done, 24));
    }
    return { ok: true, intensity };
  },
  load(name) {
    const wish = name.trim().toLowerCase();
    const found = songs.find((e) =>
      [e.id, e.title.toLowerCase(), e.kind.toLowerCase()].some((x) =>
        x.includes(wish),
      ),
    );
    if (!found)
      return {
        ok: false,
        error: `No song matches "${name}".`,
        songs: songs.map((e) => `${e.title} (${e.kind})`),
      };
    strip.say(`Opening ${found.title}`);
    void choose(found.id, playing);
    return { ok: true, selected: found.title };
  },
  mix(track, mode) {
    const button = [
      ...document.querySelectorAll<HTMLButtonElement>(`.lane-${mode}`),
    ].find((b) => b.getAttribute("aria-label")?.endsWith(` ${track}`));
    if (!button) return { ok: false, error: `No part is called "${track}".` };
    strip.say(`${mode === "solo" ? "Solo" : "Mute"} ${track}`);
    button.click();
    return { ok: true };
  },
  export(kind) {
    strip.say(kind === "daw" ? "Sending the loop to AGENT DAW" : "Exporting");
    $(kind === "json" ? "export-score" : `export-${kind}`).click();
    return { ok: true };
  },
  say: (text) => strip.say(text),
  addSound(sound) {
    addHostSound(sound);
    if (editor.text().includes("rom(")) void preview();
  },
  reference: () => ({
    songs: songs.map((e) => `${e.title} (${e.kind}, ${e.bpm} BPM)`),
    sounds: shelves.flatMap((s) => s.sounds.map((x) => x.name)),
    mySounds: mine().map((x) => x.name),
    chips: hostSounds().map(
      (x) => `${x.name}: ${x.label}, ${x.files.length} slices`,
    ),
    moves: allMoves.map((m) => `${m.id}: ${m.label} (.${m.call})`),
    language: LANGUAGE,
  }),
};
Object.assign(window, { SoundScrypt: api });

window.addEventListener("beforeunload", () => {
  arrangement.dispose();
  player?.dispose();
  for (const cancel of Object.values(cancels)) cancel?.();
  renderWorker?.terminate();
});
setPlayButton("idle");
intensityInput.value = String(Math.round(intensity * 100));
intensityInput.dispatchEvent(new Event("input"));
try {
  allCode = localStorage.getItem(allCodeKey) === "1";
} catch {}
showAllCode(allCode);
void loadMine().then(() => {
  void choose(currentExample);
  if (firstVisit) openLibrary();
});
