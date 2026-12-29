/**
 * A soft light from above, behind the hub, the Qur'an track and its lesson pages, over the sky every page
 * has (globals.css: `body::before` is the sky, `.sky-glow` this light). Decorative: aria-hidden, no
 * pointer events. Render it as the first child of a `relative isolate` wrapper.
 *
 * The layer reaches down through the footer's top margin (layout.tsx: `mt-16`), so it ends on the
 * footer's border line, not in mid-air; at the top it starts on the header's border. The wrapper must not
 * clip with `overflow: hidden`: that would make it the scroll container of the lesson's sticky controls
 * bar. The gradient never paints outside this layer, so nothing needs clipping.
 */
export function SkyGlow() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -bottom-16 -z-10 overflow-hidden">
      <div className="sky-glow absolute inset-0" />
    </div>
  );
}
