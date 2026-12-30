import clsx from "clsx";
import type { ReactNode } from "react";

import { Link } from "@/i18n/navigation";

import { LetterSize } from "./LetterSize";

/**
 * The head of a page, in the sky, as on the site's reading pages: on one line the page above this one and
 * "A A", then the title. `up.hint` is read before the visible words ("Kembali ke daftar ayat Al-Fatihah"),
 * so a link's name still holds what is on the screen. `children`: what stands under the title.
 */
export function PageHead({
  up,
  meta,
  title,
  children,
  className,
}: {
  up?: { href: string; label: string; hint?: string };
  /** Beside `up`, after a dot; or alone. */
  meta?: ReactNode;
  title: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <header className={clsx("kepala-h", !up && !meta && "tanpa-asal", className)} data-page-head="">
      <div className="asal-h">
        {up || meta ? (
        <p>
          {up ? (
            <Link href={up.href}>
              {up.hint ? <span className="sr-only">{up.hint} </span> : null}
              {up.label}
            </Link>
          ) : null}
          {meta ? <span>{meta}</span> : null}
        </p>
        ) : null}
        <LetterSize />
      </div>
      <h1 className="gelar">{title}</h1>
      {children}
    </header>
  );
}

/**
 * The calm ground for what is read: from edge to edge, in the light of the hour, like the sheet of the site's
 * reading pages. It melts into the sky above and below it. Inside it every colour name means the right thing
 * on this ground (globals.css, `lembar`). `wide`: tables and lists of many columns.
 */
export function Sheet({ children, wide = false, className, ...rest }: { children: ReactNode; wide?: boolean; className?: string; id?: string }) {
  return (
    <div className={clsx("lembar", className)} data-lembar="" {...rest}>
      <div className={wide ? "lembar-luas" : "lembar-isi"}>{children}</div>
    </div>
  );
}
