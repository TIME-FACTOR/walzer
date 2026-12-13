// [impl->req~ao-dec-1229~1]
import type { SongView } from "../src/ui/view.ts";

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
  function theme(value: { kind?: string }) {
    if (value.kind === "dark" || value.kind === "light") {
      followsHost = true;
      root.dataset.theme = value.kind;
    }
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
  const events = new EventSource("/v1/events");
  events.addEventListener("theme", (e) => theme(JSON.parse(e.data)));
}
