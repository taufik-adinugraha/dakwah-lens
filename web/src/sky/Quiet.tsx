import type { ReactNode } from "react";

import "./styles/sepi.css";

/** A page that says one thing: an open sky, one object, one sentence and what to do next (styles/sepi.css).
 *  The heading inside has the id "judul". */
export function Quiet({ children }: { children: ReactNode }) {
  return (
    <>
      <section id="awal" className="sepi" aria-labelledby="judul">
        <div className="keadaan">{children}</div>
      </section>
      <div className="jeda" aria-hidden="true" />
    </>
  );
}
