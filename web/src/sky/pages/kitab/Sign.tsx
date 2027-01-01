/** The small drawings at the foot of a page of the book. */
const SHAPES = {
  copy: ["M11 9V6a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-3", "M6 12a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2Z"],
  share: ["M19.5 7.5a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4.5 16a4 4 0 1 0 8 0a4 4 0 1 0-8 0M19.5 24.5a4 4 0 1 0 8 0a4 4 0 1 0-8 0", "m12 14 8-4.5M12 18l8 4.5"],
  ribbon: ["M9 5.5h14v21l-7-5.6-7 5.6z"],
  release: ["M10 4h12v17l-6-5-6 5Z", "M16 21v7m0 0-3.5-3.5M16 28l3.5-3.5"],
  whole: ["M16 8c-3-2.4-7-3-12-3v19c5 0 9 .6 12 3 3-2.4 7-3 12-3V5c-5 0-9 .6-12 3Z", "M16 8v19"],
} as const;

export function Sign({ name }: { name: keyof typeof SHAPES }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={`t-${name}`}>
      {SHAPES[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
