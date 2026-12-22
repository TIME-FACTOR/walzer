import { test, expect } from "@playwright/test";
import { open, songOf, write } from "./helpers.ts";

test("code on the left; wheel, tracks and What if stacked beside it; no overflow on a phone", async ({
  page,
}) => {
  await open(page);
  await write(page, songOf(`drums: sound("bd sd")`));
  const box = async (selector: string) =>
    (await page.locator(selector).boundingBox())!;
  for (const size of [
    { width: 1360, height: 1050 },
    { width: 1340, height: 840 },
    { width: 1100, height: 760 },
  ]) {
    await page.setViewportSize(size);
    const editor = await box(".editor-pane"),
      deck = await box(".deck"),
      tracks = await box(".arrangement"),
      whatif = await box(".whatif"),
      intensity = await box(".intensity");
    expect(deck.x).toBeGreaterThanOrEqual(editor.x + editor.width);
    expect(Math.abs(deck.y - editor.y)).toBeLessThan(2);
    expect(tracks.y).toBeGreaterThanOrEqual(deck.y + deck.height);
    expect(whatif.y).toBeGreaterThanOrEqual(tracks.y + tracks.height);
    // Everything fits the window, and at least two parts show without scrolling.
    expect(whatif.y + whatif.height).toBeLessThanOrEqual(size.height);
    expect(tracks.height).toBeGreaterThan(130);
    expect(intensity.y + intensity.height).toBeLessThanOrEqual(
      deck.y + deck.height,
    );
    // Nothing in the top bar lies over its neighbour.
    const bar = await page.locator(".topbar > *:visible").evaluateAll((all) =>
      all
        .map((e) => e.getBoundingClientRect())
        .filter((r) => r.width)
        .map((r) => [r.left, r.right]),
    );
    for (let i = 1; i < bar.length; i++)
      expect(bar[i]![0]).toBeGreaterThanOrEqual(bar[i - 1]![1]! - 0.5);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    )
    .toBe(true);
});
