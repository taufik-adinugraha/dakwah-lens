import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";

import { SiteLink } from "@/components/SiteLink";
import { Reveal } from "./Reveal";

/**
 * Shared layout primitives for the landing redesign — every section
 * speaks the same quiet language: hairline separator, generous air,
 * uppercase eyebrow, Fraunces display title, muted lede. Keeping them
 * here (instead of per-section copies) is what keeps the page feeling
 * like ONE composed document rather than stacked cards.
 */

export function Section({
  id,
  children,
  className = "",
}: {
  id?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      className={`border-t border-hairline py-20 sm:py-28 ${className}`.trim()}
    >
      <div className="mx-auto max-w-5xl px-6">{children}</div>
    </section>
  );
}

/** The sections right under the first screen: what is new in one part of the site, with the way to
 *  all of it beside the title. Wider than `Section` and without its line: pictures, not prose. */
export function HubSection({
  title,
  lede,
  more,
  children,
  className = "",
}: {
  title: string;
  lede?: string;
  more: { href: string; label: string };
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`pt-[clamp(2.75rem,6vw,5.25rem)] ${className}`.trim()}>
      <div className="mx-auto max-w-[77.5rem] px-4 sm:px-6 lg:px-[clamp(1.5rem,3.2vw,3rem)]">
        <Reveal className="mb-5 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 lg:mb-6">
          <div>
            <h2 className="text-balance font-display text-[clamp(1.7rem,3.1vw,2.6rem)] font-semibold leading-[1.1] tracking-[-0.018em] text-ink">
              {title}
            </h2>
            {lede && <p className="mt-3 max-w-xl text-pretty leading-[1.7] text-ink-muted">{lede}</p>}
          </div>
          <SiteLink
            href={more.href}
            className="group inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold text-forest hover:text-forest-hover"
          >
            {more.label}
            <ArrowRight aria-hidden className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </SiteLink>
        </Reveal>
        {children}
      </div>
    </section>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-ink-faint">
      {children}
    </p>
  );
}

export function Title({ children }: { children: ReactNode }) {
  return (
    <h2 className="mt-4 text-balance font-display text-[clamp(1.75rem,3.5vw,2.5rem)] font-medium leading-[1.15] tracking-[-0.015em] text-ink">
      {children}
    </h2>
  );
}

export function Lede({ children }: { children: ReactNode }) {
  return (
    <p className="mt-4 max-w-xl text-pretty leading-[1.7] text-ink-muted">
      {children}
    </p>
  );
}
