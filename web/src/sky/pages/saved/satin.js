/* A satin ribbon as svg: `length` long, `width` wide, its end cut like a swallow's tail, its edges sewn with gold; it
 * waves a little more towards the end. Hanging (Yang Anda simpan, the one on Progres) or lying (the names on Progres).
 *
 *   satin(236, 104, SATIN.kitab)                          hanging, calm enough to read a name on it
 *   satin(300, 50, SATIN.kitab, { lying: true, gloss: 1 }) lying, shining
 */
export const SATIN = {
  red: ["#5e0716", "#b5122c", "#ff6a72"],
  kitab: ["#04392c", "#0a6b4d", "#15795a"],
  post: ["#3c0b4a", "#74208a", "#8a35a0"],
  bacaan: ["#4f1805", "#93390f", "#a9481a"],
};

let no = 0;
export function satin(length, width, [dark, plain, light], { lying = false, gloss = 0 } = {}) {
  const TAU = Math.PI * 2,
    id = "satin" + no++,
    n = 26,
    swing = width * (gloss ? 0.05 : 0.035),
    waves = (length / width) * 0.3,
    fold = (u) => Math.sin(u * TAU * waves + 0.8) * Math.min(1, u * 1.8),
    at = (along, across) => (lying ? [along, across] : [across, along]).map((v) => v.toFixed(1)).join(","),
    line = (v, to = length) =>
      Array.from({ length: n + 1 }, (_, i) => at((i / n) * to, v * width + swing * fold(((i / n) * to) / length))),
    along = lying ? `x1="0" y1="0" x2="${length}" y2="0"` : `x1="0" y1="0" x2="0" y2="${length}"`,
    across = lying ? `x1="0" y1="0" x2="0" y2="${width}"` : `x1="0" y1="0" x2="${width}" y2="0"`,
    stop = (o, colour, opacity) =>
      `<stop offset="${o}" stop-color="${colour}"${opacity === undefined ? "" : ` stop-opacity="${opacity}"`}/>`,
    stops = gloss
      ? [[0, dark], [0.09, plain], [0.27, light], [0.4, plain], [0.78, dark], [0.92, plain], [1, dark]]
      : [[0, dark], [0.08, plain], [0.3, light], [0.62, plain], [0.9, dark], [0.95, plain], [1, dark]],
    body = `M${line(0).join("L")}L${at(length - width * (gloss ? 0.4 : 0.28), width / 2 + swing * fold(1))}L${line(1).reverse().join("L")}Z`,
    folds = Array.from({ length: 23 }, (_, i) => {
      const s = fold(i / 22);
      return stop((i / 22).toFixed(3), s > 0 ? "#fff" : "#000018", (Math.abs(s) * (s > 0 ? (gloss ? 0.14 : 0.06) : gloss ? 0.28 : 0.24)).toFixed(3));
    }).join(""),
    edge = gloss ? 0.1 : 0.055,
    thread = gloss ? Math.max(0.9, width * 0.02).toFixed(2) : 1.8,
    to = length - width * 0.05;
  return (
    `<svg width="${lying ? length : width}" height="${lying ? width : length}" aria-hidden="true" focusable="false"><defs>` +
    `<linearGradient id="${id}a" gradientUnits="userSpaceOnUse" ${across}>${stops.map(([o, c]) => stop(o, c)).join("")}</linearGradient>` +
    `<linearGradient id="${id}b" gradientUnits="userSpaceOnUse" ${along}>${folds}</linearGradient></defs>` +
    `<path d="${body}" fill="url(#${id}a)"/><path d="${body}" fill="url(#${id}b)"/>` +
    `<g fill="none" stroke="#ffe3a0" stroke-width="${thread}" opacity=".92"><path d="M${line(edge, to).join("L")}"/>` +
    `<path d="M${line(1 - edge, to).join("L")}"/></g></svg>`
  );
}
