import type { MaterialKind } from "@/lib/materials";
import { ikon } from "@/sky/engine/ikon";

import { DRAWINGS } from "./asked";

type Ikon = { d: (name: string, x: number, y: number, size: number) => string };
const { Ikon: lines } = (() => {
  const W = {} as { Ikon: Ikon };
  ikon(W);
  return W;
})();

/** The drawing of a kind, made of one line; `on`: how far that line goes on to the left and the right, to its
 *  neighbours. */
export function Drawing({ kind, on = 0 }: { kind: MaterialKind; on?: number }) {
  const drawing = `M${on ? `${-on},0L` : ""}${lines.d(DRAWINGS[kind], 0, 0, 1)}${on ? `L${on},0` : ""}`;
  return (
    <svg className="gores" viewBox="-44 -66 88 70" aria-hidden="true">
      <path d={drawing} />
    </svg>
  );
}
