// [utest->req~ao-dec-1237~1]
// What the window writes into a song must work in that song: every "What if", every step
// of the first beat, every sound's Add, and every line the guide plays.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { evaluate } from "../src/core/run.ts";
import { compileProgram } from "../src/score/index.ts";
import { songView } from "../src/ui/view.ts";
import {
  addTrack,
  hasTrackCall,
  toggleTrackCall,
  type SourceChange,
} from "../src/ui/source-edit.ts";
import { steps } from "../web/lesson.ts";
import { GUIDE_TRIES } from "../web/guide.ts";
import { shelves } from "../web/sounds.ts";
import { movesFor } from "../web/whatif.ts";
import { soundName } from "../web/mine.ts";

const apply = (text: string, changes: SourceChange[]) =>
  [...changes]
    .sort((a, b) => b.from - a.from)
    .reduce((t, c) => t.slice(0, c.from) + c.insert + t.slice(c.to), text);
const compile = (code: string) => {
  const program = evaluate(code);
  const result = compileProgram(program);
  assert.deepEqual([...program.warnings, ...result.warnings], []);
  for (const [id, source] of Object.entries(result.sources))
    assert.equal(source.bundled, true, `${id} ships with the app`);
  return result.score;
};
const songs = readdirSync("examples").filter((f) => f.endsWith(".music.js"));

test("every What if changes the part it names, and pressing it again undoes it exactly", () => {
  for (const file of songs) {
    const code = readFileSync(`examples/${file}`, "utf8");
    const view = songView(compile(code));
    view.tracks.forEach((track, i) => {
      const own = (score: ReturnType<typeof compile>) =>
        JSON.stringify(score.events.filter((e) => e.track === i));
      const before = own(compile(code));
      for (const move of movesFor(view, i)) {
        const where = `${file} ${track.name} ${move.call}`;
        const edited = apply(
          code,
          toggleTrackCall(code, track.name, move.call),
        );
        assert.ok(hasTrackCall(edited, track.name, move.call), where);
        assert.ok(own(compile(edited)) !== before, `${where} is heard`);
        assert.equal(
          apply(edited, toggleTrackCall(edited, track.name, move.call)),
          code,
          `${where} comes off again`,
        );
      }
    });
  }
});

test("each step of the first beat plays, adds to the last, and its changes work", () => {
  let last = "";
  for (const step of steps) {
    const score = compile(step.code);
    assert.notEqual(step.code, last, step.title);
    last = step.code;
    for (const change of step.tries) {
      assert.ok(
        step.code.includes(change.find) && !step.code.includes(change.put),
        `${step.title}: “${change.label}” has something to change`,
      );
      assert.notDeepEqual(
        compile(step.code.replace(change.find, change.put)),
        score,
        `${step.title}: “${change.label}” is heard`,
      );
    }
  }
});

test("every sound can be heard by itself and added to every song under a free name", () => {
  const all = shelves.flatMap((s) => s.sounds);
  for (const sound of all)
    assert.ok(
      compile(`export default song({ bars: 1 }, { one: ${sound.hear} });`)
        .events.length,
      sound.name,
    );
  for (const file of songs) {
    let code = readFileSync(`examples/${file}`, "utf8");
    const tracks = compile(code).tracks.length;
    // Twice the same sound: the second needs another name.
    for (const sound of [all[0]!, all[0]!, all.at(-1)!]) {
      const { name, changes } = addTrack(
        code,
        sound.name,
        sound.part,
        "Added.",
      );
      code = apply(code, changes);
      assert.ok(compile(code).tracks.some((t) => t.name === name));
    }
    assert.equal(compile(code).tracks.length, tracks + 3, file);
  }
});

test("every line the guide plays is music", () => {
  for (const [id, code] of Object.entries(GUIDE_TRIES))
    assert.ok(
      compile(`export default song({ bars: 4 }, { one: ${code} });`).events
        .length,
      id,
    );
});

test("a file's name becomes a word a song can say", () => {
  const taken = new Set(["kick"]);
  const name = (file: string) => soundName(file, (n) => taken.has(n));
  assert.equal(name("Kick 01 (dry).wav"), "kick_01_dry");
  assert.equal(name("Kick.wav"), "kick_2");
  assert.equal(name("808.aif"), "s808");
  assert.equal(name("Ñandú — ♪.mp3"), "and");
});

test("rom() plays a chip's slices by number and leaves the rhythm alone", () => {
  const samples = {
    a1_dmx: Array.from({ length: 8 }, (_, i) => ({
      url: `https://x.invalid/${i}`,
    })),
  };
  const program = evaluate(
    `export default song({ bars: 1 }, { kit: rom("a1-dmx", "0*2 [~ 3] 1(3,8) 7@2") });`,
  );
  program.samples.unshift({ kind: "map", base: "", sounds: samples });
  const { score, warnings, sources } = compileProgram(program);
  assert.deepEqual(warnings, []);
  assert.deepEqual(
    [...new Set(Object.values(sources).map((s) => s.url?.at(-1)))].sort(),
    ["0", "1", "3", "7"],
  );
  assert.equal(score.events.length, 2 + 1 + 3 + 1);
});
