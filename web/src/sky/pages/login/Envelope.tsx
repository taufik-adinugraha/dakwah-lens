const FOLD = "M26 272 184 154q16-12 32 0L374 272";

/**
 * One sealed envelope: `buka` opens and its letter comes up with a tick, `pudar` is dull with the seal
 * off (a link that no longer works), `terbang` flies in (a mail on its way).
 */
export function Envelope({ look = "" }: { look?: string }) {
  return (
    <div className={`amplop ${look}`} aria-hidden="true">
      <svg viewBox="0 0 400 300">
        <defs>
          <linearGradient id="dalam-a" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f6e6c4" />
            <stop offset="1" stopColor="#d9bb84" />
          </linearGradient>
          <linearGradient id="muka-a" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fffaf0" />
            <stop offset="1" stopColor="#f1dfb8" />
          </linearGradient>
          <linearGradient id="sisi-a" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fffdf6" />
            <stop offset=".5" stopColor="#f7e9ca" />
            <stop offset="1" stopColor="#e3c793" />
          </linearGradient>
          <radialGradient id="lak-a" cx=".36" cy=".28" r=".8">
            <stop offset="0" stopColor="#ff9a9a" />
            <stop offset=".35" stopColor="#d92a3e" />
            <stop offset="1" stopColor="#7f0a1f" />
          </radialGradient>
          <radialGradient id="sinar-a">
            <stop offset="0" stopColor="#fff" />
            <stop offset=".4" stopColor="#fff2b8" stopOpacity=".9" />
            <stop offset="1" stopColor="#ffd766" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect x="20" y="30" width="360" height="244" rx="12" fill="url(#dalam-a)" />
        <path d="M20 42 200 176 380 42V30H20Z" fill="#b98f52" opacity=".55" />
        <g className="surat">
          <rect x="44" y="44" width="312" height="206" rx="7" fill="#fffef9" />
          <circle className="sinar-s" cx="200" cy="118" r="92" fill="url(#sinar-a)" />
          <path
            className="centang"
            d="M158 120l29 29 57-62"
            fill="none"
            stroke="#128a57"
            strokeWidth="17"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
        <path d="M20 48 178 168 20 268Z" fill="url(#sisi-a)" />
        <path d="M380 48 222 168 380 268Z" fill="url(#sisi-a)" />
        <path d={`${FOLD}q-3 2-8 2H34q-5 0-8-2Z`} fill="url(#muka-a)" />
        <path d={FOLD} fill="none" stroke="#c9a666" strokeWidth="1.6" />
      </svg>
      <svg className="tutup-a" viewBox="0 0 400 180">
        <path d="M20 42q0-12 12-12H368q12 0 12 12L216 164q-16 12-32 0Z" fill="url(#sisi-a)" />
        <path d="M20 42 184 164q16 12 32 0L380 42" fill="none" stroke="#c9a666" strokeWidth="1.6" />
      </svg>
      <svg className="segel" viewBox="0 0 90 90">
        <path
          d="M45 4c9 0 12 6 19 9s14 5 17 13-1 13 0 20-1 14-7 19-6 12-14 16-14 0-20 1-15-1-19-8-10-8-12-16 3-13 3-20 1-15 8-19 9-6 14-10 6-5 11-5Z"
          fill="url(#lak-a)"
        />
        <g fill="none" stroke="#ffd9d0" strokeWidth="2.4" opacity=".9">
          <path d="M31 31H59V59H31Z" />
          <path d="M31 31H59V59H31Z" transform="rotate(45 45 45)" />
        </g>
      </svg>
    </div>
  );
}
