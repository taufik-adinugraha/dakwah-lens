const LAMPS = [
  [120, 150],
  [154.1, 161.1],
  [175.2, 190.1],
  [175.2, 225.9],
  [154.1, 254.9],
  [120, 266],
  [85.9, 254.9],
  [64.8, 225.9],
  [64.8, 190.1],
  [85.9, 161.1],
];
/** As many lamps as a password needs characters. */
export const PASSWORD_MIN = LAMPS.length;

/**
 * The padlock of a password: `mati` is shut and dull, `buka` stands open. `lit`: how many of its ten
 * lamps are on, one for each character of a new password.
 */
export function Padlock({ look = "", lit = 0 }: { look?: string; lit?: number }) {
  const steel = "M66 176V82a54 54 0 0 1 108 0v52";
  return (
    <svg className={`gembok ${look}`} viewBox="0 0 240 310" aria-hidden="true">
      <defs>
        <linearGradient id="baja" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#5d6f8e" />
          <stop offset=".22" stopColor="#f7fbff" />
          <stop offset=".42" stopColor="#a8b8d2" />
          <stop offset=".62" stopColor="#e9f1ff" />
          <stop offset="1" stopColor="#4b5b79" />
        </linearGradient>
        <linearGradient id="emas" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff0b0" />
          <stop offset=".2" stopColor="#ffcf4a" />
          <stop offset=".62" stopColor="#e79a16" />
          <stop offset="1" stopColor="#a35c06" />
        </linearGradient>
        <radialGradient id="kilau" cx=".34" cy=".2" r=".8">
          <stop offset="0" stopColor="#fff" stopOpacity=".85" />
          <stop offset=".45" stopColor="#fff" stopOpacity=".12" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="lubang">
          <stop offset="0" stopColor="#6b3a04" />
          <stop offset="1" stopColor="#2c1402" />
        </radialGradient>
      </defs>
      <g className="sengkang" fill="none">
        <path d={steel} stroke="#33415d" strokeWidth="27" />
        <path d={steel} stroke="url(#baja)" strokeWidth="23" />
      </g>
      <rect x="18" y="116" width="204" height="182" rx="34" fill="#7a4304" />
      <rect x="18" y="112" width="204" height="180" rx="34" fill="url(#emas)" />
      <rect x="18" y="112" width="204" height="180" rx="34" fill="url(#kilau)" />
      <rect
        x="26"
        y="120"
        width="188"
        height="164"
        rx="27"
        fill="none"
        stroke="#fff3c4"
        strokeOpacity=".75"
        strokeWidth="2"
      />
      <circle cx="120" cy="208" r="38" fill="#c57d0d" stroke="#fff0b4" strokeWidth="2" />
      <path
        d="M120 187a14 14 0 0 1 7.500 25.800L132 233h-24l4.500-20.200A14 14 0 0 1 120 187Z"
        fill="url(#lubang)"
      />
      {LAMPS.map(([x, y], i) => (
        <circle key={i} className={i < lit ? "lampu ya" : "lampu"} cx={x} cy={y} r="5.4" />
      ))}
    </svg>
  );
}
