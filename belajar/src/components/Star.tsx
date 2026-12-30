import clsx from "clsx";

import { star } from "@/lib/star";

/** A lesson as a star with its mark, the number of the ayah in the mushaf's figures. Drawn only: the words
 *  beside it say which lesson it is. */
export function Star({ children, className }: { children: string; className?: string }) {
  return (
    <span className={clsx("bintang", className)} aria-hidden="true">
      <svg viewBox="0 0 52 52">
        <path d={star()} />
      </svg>
      <span lang="ar" className="arabic-inline">
        {children}
      </span>
    </span>
  );
}
