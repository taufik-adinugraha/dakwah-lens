/* The pictures of the ring on the home page: five pieces in each light, and what doesn't depend on the light
 * (maps of their slopes, the writing on the scroll, the words that rise from the mushaf). The three video covers come from
 * the page itself, see orbit.js. */
const light = (c) =>
  Object.fromEntries(
    ["rol", "lembar", "mushaf", "kitab", "lup"].map((n) => [n, `/langit/orbit-${c}-${n}.webp`]),
  );

export const ORBIT = {
  pagi: light("pagi"),
  siang: light("siang"),
  sore: light("sore"),
  malam: light("malam"),
  n: {
    rol: "/langit/orbit-lereng-rol.webp",
    mushaf: "/langit/orbit-lereng-mushaf.webp",
    kitab: "/langit/orbit-lereng-kitab.webp",
    lup: "/langit/orbit-lereng-lup.webp",
    tinta: "/langit/orbit-tinta.webp",
    kata: "/langit/orbit-kata.webp",
  },
  awal: "/langit/orbit-gulungan.webp",
};
