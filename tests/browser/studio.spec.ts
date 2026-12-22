// [utest->req~ao-dec-1237~1] [utest->req~ao-dec-1228~1]
import { test, expect } from "@playwright/test";
import {
  code,
  meterAudio,
  open,
  peak,
  songOf,
  toneWav,
  write,
} from "./helpers.ts";

test.beforeEach(({ page }) => meterAudio(page));

test("a first visit opens on the songs, and one press plays", async ({
  page,
}) => {
  await page.goto("./");
  await expect(page.locator("#library")).toBeVisible();
  await expect(page.locator(".sleeve")).toHaveCount(8);
  await page.getByRole("button", { name: /^Play Rooftop/ }).click();
  await expect(page.locator("#library")).toBeHidden();
  await expect(page.locator("#title")).toHaveText("Rooftop");
  await expect.poll(() => peak(page), { timeout: 10000 }).toBeGreaterThan(0.01);
  // No model names, no repository, no credits in the working space.
  await expect(page.locator("body")).not.toContainText(
    /GitHub|Credits|\((Fable|Neon|Astra)\)/,
  );
});

test("the engine stands before Play, so Play is heard at once", async ({
  page,
}) => {
  await open(page);
  await page.locator(".lane-name").first().click();
  await expect
    .poll(() => page.evaluate(() => document.body.dataset.primed), {
      timeout: 15000,
    })
    .toBe("true");
  const wait = await page.evaluate(async () => {
    const play = document.querySelector<HTMLButtonElement>("#play")!;
    const from = performance.now();
    play.click();
    while (play.dataset.state !== "playing")
      await new Promise((done) => setTimeout(done, 5));
    return performance.now() - from;
  });
  expect(wait).toBeLessThan(400);
  await expect.poll(() => peak(page)).toBeGreaterThan(0.01);
});

test("What if writes its word into the part, plays it, and takes it off again", async ({
  page,
}) => {
  await open(page);
  await write(page, songOf(`drums: sound("bd sd"), tune: note("c4 e4 g4")`));
  await page.locator(".lane-name", { hasText: "tune" }).click();
  await expect(page.locator(".whatif-title")).toHaveText("What if tune…");
  const dark = page.locator('[data-move="darker"]');
  await dark.click();
  await expect(dark).toHaveAttribute("aria-pressed", "true");
  expect(await code(page)).toContain('note("c4 e4 g4").lpf(400)');
  await expect(page.locator(".cm-flash")).toHaveText(".lpf(400)");
  await expect.poll(() => peak(page)).toBeGreaterThan(0.01);
  await dark.click();
  expect(await code(page)).not.toContain("lpf");
  // A steady beat sounds the same backwards, so that is not offered.
  await write(page, songOf(`drums: sound("bd*4").gate(1)`));
  await expect(page.locator(".whatif-title")).toHaveText("What if drums…");
  await expect(page.locator('[data-move="faster"]')).toBeVisible();
});

test("the first beat grows step by step while it plays", async ({ page }) => {
  await open(page);
  await page.locator("#open-library").click();
  await page.locator(".door[data-lesson]").click();
  await expect(page.locator("#lesson h2")).toHaveText("Start with a heartbeat");
  await expect.poll(() => peak(page), { timeout: 10000 }).toBeGreaterThan(0.01);
  await page.locator(".lesson-next").click();
  await expect(page.locator(".lane-name")).toHaveText(["kick", "clap"]);
  const snare = page.getByRole("button", { name: "Snare instead" });
  await snare.click();
  expect(await code(page)).toContain("~ sd ~ sd");
  await snare.click();
  expect(await code(page)).toContain("~ cp ~ cp");
  for (let i = 0; i < 6; i++) await page.locator(".lesson-next").click();
  await expect(page.locator("#lesson h2")).toHaveText(
    "That is a song. It is yours.",
  );
  await page.locator(".lesson-next").click();
  await expect(page.locator("#lesson")).toBeHidden();
  await expect(page.locator("#play")).toHaveAttribute("data-state", "playing");
});

test("own files get a name, survive a reload and play in the song", async ({
  page,
}) => {
  await open(page);
  await write(page, songOf(`drums: sound("bd").gain(0)`));
  await page.locator("#open-sounds").click();
  await page.locator("#sound-files").setInputFiles([
    { name: "My Tone.wav", mimeType: "audio/wav", buffer: toneWav(440, 0.8) },
    { name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hi") },
  ]);
  await expect(page.locator("#sound-said")).toHaveText(
    /Added my_tone\. notes\.txt could not be read/,
  );
  await page.reload();
  await page.locator("#open-sounds").click();
  await page.getByRole("button", { name: "Add my_tone to the song" }).click();
  await expect(page.locator(".lane-name")).toContainText(["my_tone"]);
  await expect.poll(() => peak(page), { timeout: 10000 }).toBeGreaterThan(0.01);
  await expect(page.locator("#compile-state")).not.toHaveAttribute(
    "data-state",
    "error",
  );
});

test("Producer writes in the open and hears back what really happened", async ({
  page,
}) => {
  await open(page);
  const call = <T>(run: string) =>
    page.evaluate(
      (r) => new Function("s", `return ${r}`)((window as any).SoundScrypt),
      run,
    ) as Promise<T>;
  const good = await call<{ ok: boolean; tracks: string[] }>(
    `s.setCode('const kick = sound("bd*4");\\n\\nexport default song({ bars: 1 }, { kick });', { say: "A kick to start" })`,
  );
  expect(good).toEqual({ ok: true, tracks: ["kick"] });
  await expect(page.locator("#producer")).toContainText("A kick to start");
  await expect.poll(() => peak(page), { timeout: 10000 }).toBeGreaterThan(0.01);
  expect(
    await call(
      `s.addPart({ name: "hats", code: 'sound("hh*8")', say: "Hats on top" })`,
    ),
  ).toMatchObject({ ok: true, name: "hats", tracks: ["hats", "kick"] });
  expect(await call(`s.whatIf("hats", "echo", true)`)).toMatchObject({
    ok: true,
  });
  expect(await code(page)).toContain('sound("hh*8").delay(0.6)');
  expect(await call(`s.whatIf("drums", "echo")`)).toMatchObject({ ok: false });
  const bad = await call<{ ok: boolean; error: string }>(
    `s.setCode('const kick = sound("bd*4"', { say: "Oops" })`,
  );
  expect(bad.ok).toBe(false);
  expect(bad.error).toBeTruthy();
  expect(await call(`s.load("techno")`)).toMatchObject({
    ok: true,
    selected: "Warehouse",
  });
  expect(await call(`s.load("polka")`)).toMatchObject({ ok: false });
  await expect(page.locator("#title")).toHaveText("Warehouse");
});

test("the guide plays its own lines, and its keys and help are there", async ({
  page,
}) => {
  await open(page);
  await page.locator("#open-guide").click();
  const guide = page.locator("#guide");
  await expect(guide.locator("section")).toHaveCount(7);
  const first = guide.locator("[data-try]").first();
  await first.click();
  await expect.poll(() => peak(page), { timeout: 10000 }).toBeGreaterThan(0.01);
  await first.click();
  await expect(first).not.toHaveAttribute("data-on", "");
  await expect(
    guide.getByRole("link", { name: "Open-source notices" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(guide).toBeHidden();
});

test("a chip the host adds sounds in a song, and a sound that is missing is reported", async ({
  page,
}) => {
  await open(page);
  const bytes = [...toneWav(300, 0.4)];
  const answer = await page.evaluate(async (bytes) => {
    const s = (window as any).SoundScrypt;
    const file = new Blob([new Uint8Array(bytes)], { type: "audio/wav" });
    s.addSound({ name: "a1_test", label: "Test chip", files: [file, file] });
    const good = await s.setCode(
      'const chip = rom("a1-test", "0 1");\n\nexport default song({ title: "Chips", bpm: 120, bars: 1 }, { chip });',
      { typed: false },
    );
    return good;
  }, bytes);
  expect(answer).toEqual({ ok: true, tracks: ["chip"] });
  await expect.poll(() => peak(page), { timeout: 10000 }).toBeGreaterThan(0.01);
  await expect(page.locator("#library-title")).toHaveText("Chips");
  const gone = await page.evaluate(() =>
    (window as any).SoundScrypt.addPart({
      name: "lost",
      code: 'rom("a1-test", "7")',
    }),
  );
  // Slice numbers wrap around, so 7 is slice 1 of this two-slice chip.
  expect(gone).toMatchObject({ ok: true });
  const unknown = await page.evaluate(() =>
    (window as any).SoundScrypt.addPart({
      name: "gone",
      code: 'rom("nobody-has-this")',
    }),
  );
  expect(unknown.warnings?.join() ?? "").toMatch(/nobody_has_this/);
});
