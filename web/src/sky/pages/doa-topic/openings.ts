/** How much of a meaning stands in a heading, in letters: at least, and at most to tell it from another. */
const LEAST = 22;
const MOST = 130;

/** "Tidak ada tuhan" must never stand there without its "selain Allah": is the exception still to come after `end`? */
const NONE = /tidak ada|tiada|tidaklah/gi;
const BUT = /selain|kecuali|melainkan/i;
const half = (own: string, end: number) =>
  own.search(NONE) >= 0 &&
  own.search(NONE) < end &&
  !BUT.test(own.slice(0, end).split(NONE).at(-1)!) &&
  BUT.test(own.slice(end).split(/tidak ada|tiada|tidaklah|[.!?]/i)[0]);

/**
 * The heading of every prayer of a page: the beginning of its own meaning, up to the end of a clause. As many clauses as
 * it takes to tell it from the others, for many begin alike ("Ya Allah, ampunilah aku, …").
 */
export function openings(meanings: readonly string[]): string[] {
  const texts = meanings.map((meaning) => meaning.trim().replace(/\s+/g, " "));
  return texts.map((own) => {
    const alike = (start: string) => texts.some((other) => other !== own && other.startsWith(start));
    const ends = [...own.matchAll(/[,;:.!?]+(?= )/g)].map(({ index }) => index);
    const good = ends.filter((end) => end >= LEAST && !half(own, end));
    const end = good.find((end) => !alike(own.slice(0, end))) ?? own.length;
    if (end <= MOST) return end === own.length ? own : `${own.slice(0, end)} …`;
    // No clause ends in time: the last end that fits, though another begins with it too, or the whole.
    const last = good.findLast((end) => end <= MOST);
    return last ? `${own.slice(0, last)} …` : own;
  });
}
