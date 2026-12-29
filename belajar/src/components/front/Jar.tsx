import type { CSSProperties } from "react";

import { openTanwin } from "@/sky/arabic";

import { jar } from "./shapes";

const GLASS = "M31 20C31 27 14 31 14 46V130C14 141 21 147 31 147H89C99 147 106 141 106 130V46C106 31 89 27 89 20Z";
const f1 = (v: number) => v.toFixed(1);

/** A glass jar with glowing words. `id`: its own name on the page. `pull`: the words know how high they lie
 *  (data-y), so the script can take the upper ones out while the graph is pulled. */
export function Jar({ id, words, percent, seed, pull }: { id: string; words: readonly string[]; percent: number; seed: number; pull?: boolean }) {
  const { glow, words: pile, dust } = jar(words, percent, seed);
  return (
    <svg className="toples" viewBox="0 0 120 156" aria-hidden="true">
      <defs>
        <clipPath id={`tk-${id}`}>
          <path d={GLASS} />
        </clipPath>
        <radialGradient id={`tc-${id}`} gradientUnits="userSpaceOnUse" cx="60" cy="136" r={glow}>
          <stop offset="0" stopColor="#ffd777" stopOpacity=".62" />
          <stop offset=".5" stopColor="#ffc06a" stopOpacity=".26" />
          <stop offset="1" stopColor="#a9c8ff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="60" cy="149" rx="50" ry="5" fill="rgb(3 14 46/.35)" />
      <path d={GLASS} fill="url(#t-badan)" />
      <g clipPath={`url(#tk-${id})`}>
        <rect width="120" height="156" fill={`url(#tc-${id})`} />
        <g className="kata-t" textAnchor="middle" direction="rtl">
          {pile.map((w, i) => (
            <text
              key={i}
              x={f1(w.x)}
              y={f1(w.y)}
              fontSize={f1(w.size)}
              transform={`rotate(${Math.round(w.turn)} ${f1(w.x)} ${f1(w.y)})`}
              data-y={pull ? w.part : undefined}
              style={{ "--d": `-${f1(w.delay)}s` } as CSSProperties}
            >
              {openTanwin(w.text)}
            </text>
          ))}
        </g>
        <g className="bintik" fill="#fffbe6">
          {dust.map((c, i) => (
            <circle key={i} cx={f1(c.x)} cy={f1(c.y)} r={c.r} style={{ "--d": `-${f1(c.delay)}s` } as CSSProperties} />
          ))}
        </g>
      </g>
      <path d={GLASS} fill="none" stroke="url(#t-tepi)" strokeWidth="2" />
      <path d="M24 50C24 42 30 38 34 36C31 42 30 50 30 60V122C30 130 24 128 24 120Z" fill="#fff" opacity=".42" />
      <path d="M97 56V118" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity=".42" />
      <path d="M29 13C29 9 91 9 91 13V20C91 24 29 24 29 20Z" fill="url(#t-bibir)" stroke="rgb(255 255 255/.7)" strokeWidth=".8" />
    </svg>
  );
}

type Stop = readonly [offset: string, color: string, opacity?: string];
/** The glass of the jars and the three greens and yellows of the leaves, once in the page. */
const PAINTS: readonly { id: string; down?: boolean; stops: readonly Stop[] }[] = [
  { id: "t-badan", stops: [["0", "#bfe0ff", ".42"], [".22", "#eaf6ff", ".12"], [".78", "#cfe6ff", ".10"], ["1", "#9cc8ff", ".46"]] },
  { id: "t-tepi", down: true, stops: [["0", "#fff"], [".5", "#cfe7ff", ".55"], ["1", "#fff"]] },
  { id: "t-bibir", stops: [["0", "#d9ecff", ".9"], [".4", "#fff", ".45"], ["1", "#a9d0ff", ".9"]] },
  { id: "t-daun", down: true, stops: [["0", "#fff"], ["1", "#a9d4ff"]] },
  { id: "t-daun2", down: true, stops: [["0", "#d6ffe6"], ["1", "#4fd69b"]] },
  { id: "t-daun3", down: true, stops: [["0", "#fff0b3"], ["1", "#ffb61c"]] },
];

export function Paints() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
      <defs>
        {PAINTS.map(({ id, down, stops }) => (
          <linearGradient key={id} id={id} x1="0" x2="1" y1="0" y2={down ? "1" : "0"}>
            {stops.map(([offset, color, opacity]) => (
              <stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />
            ))}
          </linearGradient>
        ))}
      </defs>
    </svg>
  );
}
