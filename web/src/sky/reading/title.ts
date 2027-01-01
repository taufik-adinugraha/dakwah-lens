/**
 * A title in two colours: its two halves, the second one coloured. It is cut at the comma, colon or
 * question mark nearest to the middle, otherwise between two words, so every title of the week gets
 * the look that the design gives by hand.
 */
export function halves(title: string): [string, string] {
  const words = title.trim().split(/\s+/);
  if (words.length < 2) return ["", title.trim()];
  const size = title.trim().length;
  let best = 1;
  let least = Infinity;
  let length = 0;
  for (let i = 1; i < words.length; i += 1) {
    length += words[i - 1].length + 1;
    // A little right of the middle is best: the coloured half is the shorter one.
    const pause = /[,:?!;—–]$/.test(words[i - 1]) ? size * 0.3 : 0;
    // A short word ("di", "dan", "yang") begins the second half, it doesn't end the first.
    const hanging = /^(?:di|ke|dari|dan|yang|untuk|pada|atau|dengan|itu|si|para|tak|tidak|bukan)$/i.test(words[i - 1])
      ? size * 0.2
      : 0;
    const off = Math.abs(length - size * 0.55) + hanging - pause;
    if (off < least) [best, least] = [i, off];
  }
  return [words.slice(0, best).join(" "), words.slice(best).join(" ")];
}
