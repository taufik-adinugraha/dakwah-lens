import type { CSSProperties, ReactNode } from "react";

const STAR =
  "M0-20 5.86-14.14H14.14V-5.86L20 0 14.14 5.86V14.14H5.86L0 20-5.86 14.14H-14.14V5.86L-20 0-14.14-5.86V-14.14H-5.86Z";
const ARCH = "M8 660V236C8 130 92 52 220 8 348 52 432 130 432 236V660";

/** The gate of light with its two carved leaves open; what is said stands inside it. `full`: how far the
 *  form is filled in, 0 to 1; the light grows with it. */
export function Gate({ full, children }: { full: number; children: ReactNode }) {
  return (
    <div className="gerbang" style={{ "--isi": full.toFixed(2) } as CSSProperties}>
      <Leaf side="kiri" d="M120 0C68 40 24 116 0 214V600H120Z" />
      <Leaf side="kanan" d="M0 0C52 40 96 116 120 214V600H0Z" />
      <svg className="kusen" viewBox="0 0 440 660" preserveAspectRatio="none" aria-hidden="true">
        <radialGradient id="terang-p" cx=".5" cy=".42" r=".62">
          <stop offset="0" stopColor="#fffdf3" />
          <stop offset=".6" stopColor="#fff1c6" />
          <stop offset="1" stopColor="#fbd98a" />
        </radialGradient>
        <path style={{ fill: "url(#terang-p)" }} d={ARCH} />
        <path className="dalam-k" d="M24 660V240C24 142 102 68 220 26 338 68 416 142 416 240V660" />
      </svg>
      {children}
    </div>
  );
}

function Leaf({ side, d }: { side: string; d: string }) {
  return (
    <svg className={`daun ${side}`} viewBox="0 0 120 600" preserveAspectRatio="none" aria-hidden="true">
      <path className="kayu" d={d} />
      <g className="ukir">
        {[250, 350, 450, 550].map((y) => (
          <path key={y} d={STAR} transform={`translate(60 ${y}) scale(${y === 550 ? 1.4 : 1.7})`} />
        ))}
      </g>
    </svg>
  );
}

/** What an account is for, as one line: a bookmark that runs on into a phone and a computer. */
export function SavedEverywhere() {
  return (
    <svg viewBox="0 0 520 250" aria-hidden="true">
      <path
        className="pita-l"
        pathLength={1}
        d="M20 214H92V54H176V214L134 182 92 214H176C214 214 214 196 252 196M176 214C214 214 226 226 268 226"
      />
      <path
        className="alat-l"
        d="M268 226H300V92Q300 82 310 82H352Q362 82 362 92V226H398V112Q398 104 406 104H494Q502 104 502 112V200H388V212H512V200H502V226H520M322 206H340"
      />
      <path className="pita-k" d="M318 82V122L331 111 344 122V82M438 104V146L451 134 464 146V104" />
    </svg>
  );
}
