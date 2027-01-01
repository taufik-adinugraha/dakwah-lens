/** A kite whose thread has snapped. script.js lets it fly over the page; without a script it stands still above the words. */
export function Kite() {
  return (
    <svg className="layangan" viewBox="0 0 560 640" aria-hidden="true">
      <defs>
        <linearGradient id="ly-merah" x1="0" y1="0" x2=".7" y2="1">
          <stop offset="0" stopColor="#ff9a86" />
          <stop offset=".45" stopColor="#f0444e" />
          <stop offset="1" stopColor="#c8203c" />
        </linearGradient>
        <linearGradient id="ly-krem" x1="1" y1="0" x2=".2" y2="1">
          <stop offset="0" stopColor="#fffdf2" />
          <stop offset=".6" stopColor="#ffeec2" />
          <stop offset="1" stopColor="#f0cf8a" />
        </linearGradient>
        <linearGradient id="ly-pasir" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff3d2" />
          <stop offset="1" stopColor="#dfb468" />
        </linearGradient>
        <linearGradient id="ly-tua" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d32540" />
          <stop offset="1" stopColor="#8d0c28" />
        </linearGradient>
        <linearGradient id="ly-kilap" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset=".5" stopColor="#fff" stopOpacity=".62" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="ly-emas" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff3bd" />
          <stop offset=".5" stopColor="#ffc93c" />
          <stop offset="1" stopColor="#c47a0c" />
        </linearGradient>
        <clipPath id="ly-bentuk">
          <path d="M0-150 112-40 0 170-112-40Z" />
        </clipPath>
      </defs>
      <path
        id="benang"
        d="M271 128Q190 190 172 292T96 470"
        fill="none"
        stroke="#fff"
        strokeOpacity=".85"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        id="ekor"
        d="M309 336Q330 400 296 452T314 610"
        fill="none"
        stroke="url(#ly-tua)"
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <g id="pitanya" />
      <g id="layang" transform="translate(280 170) rotate(-10)">
        <path d="M0-150-112-40H0Z" fill="url(#ly-merah)" />
        <path d="M0-150 112-40H0Z" fill="url(#ly-krem)" />
        <path d="M-112-40 0 170V-40Z" fill="url(#ly-pasir)" />
        <path d="M112-40 0 170V-40Z" fill="url(#ly-tua)" />
        <g clipPath="url(#ly-bentuk)">
          <path d="M-190-190h64L60 210H-4Z" fill="url(#ly-kilap)" />
        </g>
        <path d="M0-150V170M-112-40H112" stroke="#8a4a10" strokeWidth="3.2" strokeLinecap="round" />
        <path
          d="M0-150 112-40 0 170-112-40Z"
          fill="none"
          stroke="url(#ly-emas)"
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <g transform="translate(0 -40)">
          <path d="M-24-24H24V24H-24Z" fill="url(#ly-emas)" />
          <path d="M-24-24H24V24H-24Z" fill="url(#ly-emas)" transform="rotate(45)" />
          <circle r="13" fill="#c8203c" />
          <circle r="13" fill="none" stroke="#fff3bd" strokeWidth="2" />
          <ellipse cx="-4" cy="-5" rx="5" ry="3" fill="#fff" opacity=".7" />
        </g>
      </g>
    </svg>
  );
}
