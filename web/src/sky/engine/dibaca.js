/* Which part of a long text is being read: `tops` are the places of its parts, `y` how far the page is scrolled, `H` the
   height of the screen. It is the part whose heading stands in the upper half of the screen, the first when there are two;
   with none there, the part one is in the middle of. */
export function dibaca(tops, y, H) {
  let k = 0;
  tops.forEach((p, i) => {
    const d = p - y;
    if (d < -60 || (d < H * 0.5 && tops[k] - y < -60)) k = i;
  });
  return k;
}
