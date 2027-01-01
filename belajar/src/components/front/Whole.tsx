import { Fragment } from "react";

import { pieces } from "./pieces";

/** A text in which a line never breaks inside a hyphenated word (front.js does the same with `say`). */
export function Whole({ children }: { children: string }) {
  return pieces(children).map((piece, i) =>
    i % 2 ? (
      <span key={i} className="u">
        {piece}
      </span>
    ) : (
      <Fragment key={i}>{piece}</Fragment>
    ),
  );
}
