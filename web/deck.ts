// The beat wheel: the bar as a clock. Every part is a ring, every note a mark on it, and
// the hand passes a mark exactly when its note sounds. Same interface as a transport
// display: the player's position drives it.
import type { SongView } from "../src/ui/view.ts";

const TAU = Math.PI * 2;
const MAX_RINGS = 7;

export class BeatWheel {
  private score: SongView | undefined;
  private colors: string[] = [];
  /** Per ring, per bar: each note's place in the bar (0–1) and its length. */
  private rings: {
    color: string;
    track: string;
    bars: [number, number][][];
  }[] = [];
  private position: number | undefined;
  private bar = -1;
  private ctx: CanvasRenderingContext2D;
  /** Tracks not heard now (muted, or above the intensity). */
  silent: (track: string) => boolean = () => false;

  constructor(
    private canvas: HTMLCanvasElement,
    private readout: { bar: HTMLElement; frac: HTMLElement },
  ) {
    this.ctx = canvas.getContext("2d")!;
    new ResizeObserver(() => this.draw()).observe(canvas);
  }

  setColors(colors: string[]) {
    this.colors = colors;
  }

  setScore(score: SongView) {
    this.score = score;
    const bar = score.seconds / Math.max(1, score.bars);
    this.rings = score.tracks.slice(0, MAX_RINGS).map((track, i) => {
      const bars: [number, number][][] = Array.from(
        { length: Math.ceil(score.bars) },
        () => [],
      );
      for (const e of score.events)
        if (e.track === i) {
          const at = Math.min(bars.length - 1, Math.floor(e.time / bar + 1e-6));
          bars[at]?.push([
            Math.max(0, e.time / bar - at),
            e.drum ? 0 : Math.min(1, e.duration / bar),
          ]);
        }
      return {
        color: this.colors[i % this.colors.length] ?? "#5b8cff",
        track: track.name,
        bars,
      };
    });
    this.setPosition(undefined);
  }

  /** Undefined parks the hand at the top. */
  setPosition(position: number | undefined) {
    this.position = position;
    const score = this.score;
    if (!score) return;
    const seconds = score.seconds / Math.max(1, score.bars);
    const t = Math.max(0, position ?? 0);
    const bar = Math.min(Math.ceil(score.bars) - 1, Math.floor(t / seconds));
    const beat = Math.min(
      score.beatsPerBar,
      Math.floor(((t % seconds) / seconds) * score.beatsPerBar) + 1,
    );
    const text = `${String(bar + 1).padStart(2, "0")}.${beat}`;
    if (this.readout.bar.textContent !== text)
      this.readout.bar.textContent = text;
    this.readout.frac.textContent = `.${String(Math.floor((t % 1) * 100)).padStart(2, "0")}`;
    this.bar = bar;
    this.draw();
  }

  private draw() {
    const { canvas, ctx } = this;
    const size = Math.min(canvas.clientWidth, canvas.clientHeight);
    if (!size) return;
    const dpr = devicePixelRatio || 1;
    const px = Math.round(size * dpr);
    if (canvas.width !== px || canvas.height !== px)
      canvas.width = canvas.height = px;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    const styles = getComputedStyle(canvas);
    const ink = styles.getPropertyValue("--a-ink").trim() || "#f7f9fc";
    const blue = styles.getPropertyValue("--a-blue").trim() || "#2f63ed";
    const c = size / 2;
    const outer = c - 5;
    const phase = this.phase();
    // The clock face: sixteen steps, the four beats longer.
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU - Math.PI / 2;
      const long = i % 4 === 0;
      ctx.strokeStyle = ink;
      ctx.globalAlpha = long ? 0.55 : 0.2;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(a) * outer, c + Math.sin(a) * outer);
      const inner = outer - (long ? 7 : 4);
      ctx.lineTo(c + Math.cos(a) * inner, c + Math.sin(a) * inner);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // How far into the bar we are.
    if (this.position !== undefined) {
      ctx.strokeStyle = blue;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(c, c, outer + 2.5, -Math.PI / 2, phase * TAU - Math.PI / 2);
      ctx.stroke();
    }
    const first = outer - 13;
    const last = 41;
    const gap = Math.min(
      11,
      (first - last) / Math.max(1, this.rings.length - 1),
    );
    this.rings.forEach((ring, i) => {
      const r = first - i * gap;
      const silent = this.silent(ring.track);
      ctx.strokeStyle = ink;
      ctx.globalAlpha = 0.09;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(c, c, r, 0, TAU);
      ctx.stroke();
      for (const [at, length] of ring.bars[Math.max(0, this.bar)] ?? []) {
        const since = (phase - at + 1) % 1;
        const hot =
          this.position !== undefined && !silent
            ? length > 0.02
              ? since < length
                ? 1
                : 0
              : Math.max(0, 1 - since / 0.07)
            : 0;
        const a = at * TAU - Math.PI / 2;
        ctx.globalAlpha = silent ? 0.16 : 0.5 + hot * 0.5;
        ctx.strokeStyle = ctx.fillStyle = ring.color;
        if (length > 0.03) {
          ctx.lineWidth = 2 + hot * 1.6;
          ctx.beginPath();
          ctx.arc(c, c, r, a, a + Math.max(0.03, length * TAU - 0.05));
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(
            c + Math.cos(a) * r,
            c + Math.sin(a) * r,
            2 + hot * 2.2,
            0,
            TAU,
          );
          ctx.fill();
        }
      }
    });
    // The hand.
    if (this.position !== undefined) {
      const a = phase * TAU - Math.PI / 2;
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(a) * 36, c + Math.sin(a) * 36);
      ctx.lineTo(c + Math.cos(a) * outer, c + Math.sin(a) * outer);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  private phase() {
    if (!this.score || this.position === undefined) return 0;
    const bar = this.score.seconds / Math.max(1, this.score.bars);
    return (this.position % bar) / bar;
  }
}

/** A song's sleeve: its own drum steps as rings, drawn once. */
export function sleeve(rings: string[], color: string): string {
  const marks = rings
    .map((steps, i) => {
      const r = 44 - i * 11;
      return (
        `<circle cx="50" cy="50" r="${r}" class="sleeve-ring"/>` +
        [...steps]
          .map((step, n) => {
            if (step !== "x") return "";
            const a = (n / steps.length) * TAU - Math.PI / 2;
            return `<circle cx="${(50 + Math.cos(a) * r).toFixed(1)}" cy="${(50 + Math.sin(a) * r).toFixed(1)}" r="${i ? 2 : 3}"/>`;
          })
          .join("")
      );
    })
    .join("");
  return `<svg viewBox="0 0 100 100" aria-hidden="true" style="fill:${color}">${marks}<path d="M46 43.5 57 50 46 56.5Z"/></svg>`;
}
