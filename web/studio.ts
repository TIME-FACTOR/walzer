// [impl->req~ao-dec-1237~1]
import type { SongView } from "../src/ui/view.ts";
import { FINISHES } from "./finishes.ts";

export function trackColor(view: SongView, index: number): string {
  const name = view.tracks[index]!.name.toLowerCase();
  if (/bass|sub|low/.test(name)) return "#2F63ED";
  if (/hat|tick|shaker|clock|rim|perc/.test(name)) return "#FFB34D";
  if (
    /kick|snare|drum|clap|tom/.test(name) ||
    view.events.find((e) => e.track === index)?.drum
  )
    return "#FF6678";
  if (/fx|air|wash|bell|drip|verb/.test(name)) return "#38BDF8";
  if (/pad|chord|keys|strings|sweep/.test(name)) return "#A78BFA";
  return "#42D99B";
}

export function bindStudio() {
  const root = document.documentElement;
  const media = matchMedia("(prefers-color-scheme: light)");
  let followsHost = false;
  function local() {
    if (!followsHost) root.dataset.theme = media.matches ? "light" : "dark";
  }
  // A finish theme in AGENT DAW (Walnut Atelier, Verdigris …) sets the whole palette; any other theme
  // only sets light or dark, as before.
  const tokens = [
    "canvas",
    "inset",
    "card",
    "raised",
    "ink",
    "secondary",
    "rule",
    "blue",
    "edge",
    "wash",
    "audio",
    "pitch",
    "gate",
    "cv",
    "aux",
    "trigger",
  ];
  function finish(id?: string) {
    const f = id ? FINISHES[id] : undefined;
    if (!f) {
      for (const t of tokens) root.style.removeProperty("--a-" + t);
      return;
    }
    const s = f.signal;
    const values: Record<string, string> = {
      canvas: f.canvas,
      inset: f.inset,
      card: f.surface,
      raised: f.raised,
      ink: f.ink,
      secondary: f.secondary,
      rule: f.rule,
      blue: f.accent,
      edge: f.accent,
      wash: `color-mix(in srgb, ${f.accent} 24%, ${f.surface})`,
      audio: s.audio,
      pitch: s.pitch,
      gate: s.gate,
      cv: s.cv,
      aux: s.aux,
      trigger: s.accent,
    };
    for (const t of tokens) root.style.setProperty("--a-" + t, values[t]!);
    root.dataset.theme = f.kind;
  }
  function theme(value: { id?: string; kind?: string }) {
    if (value.kind === "dark" || value.kind === "light") {
      followsHost = true;
      root.dataset.theme = value.kind;
    }
    finish(value.id);
  }
  local();
  media.addEventListener("change", local);
  if (import.meta.env.BASE_URL !== "/soundscrypt/") return;
  // Inside AGENT DAW: the switcher asks the host to bring the chosen window forward.
  const rooms = document.querySelector<HTMLElement>("#rooms")!;
  const status = document.querySelector<HTMLElement>("#room-status")!;
  rooms.hidden = false;
  rooms.addEventListener("click", async (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>(
      "button[data-room]",
    );
    const target = button?.dataset.room;
    if (!target || target === "soundscrypt") return;
    try {
      const response = await fetch("/v1/open", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target }),
      });
      if (!response.ok) throw Error(String(response.status));
      status.textContent = "";
    } catch {
      status.textContent = "AGENT DAW did not answer. Try again in a moment.";
    }
  });
  void fetch("/v1/theme")
    .then((r) => r.json())
    .then(theme)
    .catch(() => {});
  // The host script keeps the one event stream and passes theme changes on.
  window.addEventListener("studio-theme", (e) =>
    theme((e as CustomEvent<{ id?: string; kind?: string }>).detail),
  );
}
