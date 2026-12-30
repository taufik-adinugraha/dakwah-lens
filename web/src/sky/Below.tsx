import type { ReactNode } from "react";

import { Arrow } from "./chrome/Marks";

/** At the foot of a first screen that looks finished: the page goes on below. With `children` they lead there too.
 *  Styles: bagian.css. */
export const Below = ({ to, label, children }: { to: string; label?: string; children?: ReactNode }) => (
  <a className="ke-bawah" href={`#${to}`} aria-label={label}>
    {children}
    <span className="arah">
      <Arrow to="down" />
    </span>
  </a>
);
