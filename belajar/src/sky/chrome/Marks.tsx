/** The yellow metal of the arrows, once in every page: `stroke: url(#emas)` in styles/ruang.css. */
export function Marks() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
      <linearGradient id="emas" gradientUnits="userSpaceOnUse" x1="0" y1="6" x2="0" y2="42">
        <stop offset="0" stopColor="#fff3bd" />
        <stop offset=".30" stopColor="#ffcf3f" />
        <stop offset=".62" stopColor="#ffb70f" />
        <stop offset="1" stopColor="#ffd964" />
      </linearGradient>
    </svg>
  );
}

const SHAPES = {
  left: ["M30 9.5 17 24l13 14.5", "M29.4 8.8 17 22.6"],
  right: ["M18 9.5 31 24 18 38.5", "M18.6 8.8 31 22.6"],
  up: ["M9.5 30 24 17l14.5 13", "M8.8 29.4 22.6 17"],
  down: ["M9.5 18 24 31l14.5-13", "M8.8 17.4 22.6 29.8"],
} as const;

/** The metal arrow inside a `<button class="arah">`: dark edge, metal, gleam. */
export function Arrow({ to }: { to: keyof typeof SHAPES }) {
  const [shape, gleam] = SHAPES[to];
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path className="b" d={shape} />
      <path className="m" d={shape} />
      <path className="k" d={gleam} />
    </svg>
  );
}
