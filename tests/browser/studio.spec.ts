// [utest->req~ao-dec-1237~1]
import { test, expect } from "@playwright/test";
import { open } from "./helpers.ts";

test("Studio inventory, local theme and code controls", async ({ page }) => {
  await open(page);
  for (const id of [
    "rooms",
    "open-library",
    "open-credits",
    "export-score",
    "export-wav",
    "style-labels",
    "style-module",
    "undo",
    "redo",
    "code-toggle",
    "position",
    "position-frac",
    "bar-beat",
    "loop-count",
    "play",
    "stop",
    "intensity",
    "viz-live",
    "track-labels",
    "roll",
  ])
    await expect(page.locator("#" + id)).toBeAttached();
  // The window switcher only appears inside AGENT DAW, where /v1/open exists.
  await expect(page.locator("#rooms")).toBeHidden();
  await expect(page.locator("#rooms button")).toHaveCount(3);
  await expect(page.getByLabel("Keyboard shortcuts").first()).toBeVisible();
  await expect(page.getByLabel("Source on GitHub")).toBeVisible();
  await expect(page.locator(".brand")).toHaveText("SOUNDSCRYPT");
  // The Agent One lockup heads every studio tool: official symbol, wordmark, then the tool.
  await expect(page.locator(".brand")).toHaveAttribute(
    "aria-label",
    /^Agent One · SoundScrypt/,
  );
  for (const part of ["symbol", "wordmark"])
    expect(
      await page
        .locator(".ao-lockup-" + part)
        .evaluate((e) => getComputedStyle(e).maskImage),
    ).toContain("agent-one-" + part);
  const source = page.locator(".cm-content");
  const initial = await source.textContent();
  for (const style of ["labels", "module"]) {
    const button = page.locator("#style-" + style);
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(button).toHaveAttribute("aria-pressed", "true");
  }
  expect(await source.textContent()).toBe(initial);
  await page.locator("#open-credits").click();
  await expect(page.locator("#credits")).toContainText("Dominik Scholz");
  await page.keyboard.press("Escape");
  await page.locator("#intensity").focus();
  await page.keyboard.press("Home");
  await expect(page.locator("#intensity")).toHaveValue("0");
  await page.locator("#intensity").dblclick();
  await expect(page.locator("#intensity")).toHaveValue("70");
  const fine = page.getByLabel("Intensity fine adjustment");
  await fine.focus();
  await page.keyboard.press("Shift+ArrowRight");
  await expect(page.locator("#intensity")).toHaveValue("71");
  await page.keyboard.press("ArrowLeft");
  await expect(page.locator("#intensity")).toHaveValue("66");
  await fine.dblclick();
  await expect(page.locator("#intensity")).toHaveValue("70");
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});
