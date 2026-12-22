// `rom("a1-electro-dmx-cc0", "0 ~ 1 ~")`: a chip from the host's Chip Vault, played by the
// number of its slice. The host adds each chip as a sound with one variant per slice
// (web/mine.ts), so a chip is a sound like any other: `.speed()` clocks it, `.crush()` bends it.
import { sound, type Part } from "./part.ts";

/** The sound name a chip gets: "a1-ppg-wave-cc0" → a1_ppg_wave_cc0. */
export const romName = (chip: string) =>
  chip
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

export function rom(chip: string, steps = "0"): Part {
  const name = romName(String(chip));
  if (!/^[a-z]/.test(name))
    throw new Error(
      'rom() needs a chip from Chip Vault, like rom("a1-electro-dmx-cc0", "0 ~ 1 ~").',
    );
  // Slice numbers become variants; numbers after * / @ ! ? : or inside (3,8) are rhythm.
  const written = String(steps).replace(
    /(\([^)]*\))|([*/@!?:.]\s*[\d.]+)|\d+/g,
    (all, group, rhythm) => (group || rhythm ? all : `${name}:${all}`),
  );
  return sound(written);
}
