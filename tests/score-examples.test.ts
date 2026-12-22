// The example songs through the runner and the Score v2 compiler.
//
// Every example is a song in Walzer's language: it must run and
// compile without warnings into a valid score, loop (or play once) over the length it
// was written for, play only sounds that ship with Walzer (so it renders offline and in
// games), and give every named track something to play.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { evaluate } from "../src/core/run.ts";
import { compileProgram, validateScore } from "../src/score/index.ts";

/** Length in bars, tempo in bpm, a sane range for the event count, and whether
 * the song plays once instead of looping. */
const EXPECTED: Record<
  string,
  { bars: number; bpm: number; events: [number, number]; once?: true }
> = {
  "concrete.music.js": { bars: 16, bpm: 140, events: [340, 510] },
  "first-beat.music.js": { bars: 4, bpm: 120, events: [16, 16] },
  "first-light.music.js": { bars: 16, bpm: 72, events: [70, 115] },
  "golden-hour.music.js": { bars: 16, bpm: 112, events: [450, 690] },
  "night-drive.music.js": { bars: 16, bpm: 104, events: [400, 620] },
  "rainy-tape.music.js": { bars: 12, bpm: 76, events: [310, 480] },
  "rooftop.music.js": { bars: 16, bpm: 122, events: [700, 1070] },
  "undercurrent.music.js": { bars: 16, bpm: 172, events: [440, 690] },
  "warehouse.music.js": { bars: 16, bpm: 134, events: [620, 940] },
};

const files = readdirSync("examples")
  .filter((f) => f.endsWith(".music.js"))
  .sort();

const compiled = (file: string) => {
  const program = evaluate(readFileSync(`examples/${file}`, "utf8"));
  return { program, ...compileProgram(program) };
};

test("every example is listed", () => {
  assert.deepEqual(files, Object.keys(EXPECTED).sort());
});

test("every example compiles cleanly", () => {
  for (const file of files) {
    const { program, score, warnings, sources, deferred } = compiled(file);
    const expected = EXPECTED[file]!;
    assert.deepEqual(program.warnings, [], `${file}: runs without warnings`);
    assert.deepEqual(warnings, [], `${file}: compiles without warnings`);
    assert.deepEqual(validateScore(score), [], `${file}: valid score`);
    assert.ok(score.title, `${file}: title`);
    assert.equal(score.loop === false, !!expected.once, `${file}: loops`);
    assert.equal(score.bars, expected.bars, `${file}: bars`);
    assert.equal(score.bpm, expected.bpm, `${file}: tempo`);
    const [low, high] = expected.events;
    assert.ok(
      score.events.length >= low && score.events.length <= high,
      `${file}: ${score.events.length} events`,
    );
    // Named tracks, each of which plays.
    for (const [index, track] of score.tracks.entries()) {
      assert.match(
        track.name,
        /^[a-z][A-Za-z]*$/,
        `${file}: track name ${track.name}`,
      );
      assert.ok(
        score.events.some((e) => e.track === index),
        `${file}: ${track.name} is silent`,
      );
    }
    // Only bundled sounds: no network, nothing to load later.
    for (const [id, asset] of Object.entries(sources))
      assert.equal(asset.bundled, true, `${file}: ${id} is bundled`);
    assert.deepEqual(deferred, [], `${file}: nothing deferred`);
  }
});
