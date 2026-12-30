import type { ToneName } from "../radar/data";
import { TONE_LINES } from "./tone-lines";

/** The small line of a tone. The word for it stands beside it or, once for a whole list, above. */
export const ToneSign = ({ tone }: { tone: ToneName }) => (
  <svg className={`n-${tone}`} viewBox="0 0 21 14" aria-hidden="true">
    <path d={TONE_LINES[tone]} />
  </svg>
);
