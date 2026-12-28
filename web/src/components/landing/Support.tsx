import { ArrowUpRight, Play } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import { DONATIONS_OPEN } from "@/lib/donations";
import { Eyebrow, Lede, Section, Title } from "./primitives";
import { Reveal } from "./Reveal";

type LandingT = Awaited<ReturnType<typeof getTranslations<"Landing">>>;
type DonateT = Awaited<ReturnType<typeof getTranslations<"Donate">>>;

const TEXT_LINK =
  "group inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-forest transition hover:text-forest-hover";

/** The page's quiet close: how all this is made (the three-minute video and the page that explains
 *  it), and how to support it once there is an account to give to. */
export function Support({ t, tDonate }: { t: LandingT; tDonate: DonateT }) {
  const methods = [
    { label: tDonate("bank_label"), status: tDonate("bank_status") },
    { label: tDonate("qris_label"), status: tDonate("qris_status") },
  ];

  return (
    <Section id="donate">
      <div className={DONATIONS_OPEN ? "grid gap-14 lg:grid-cols-2 lg:gap-20" : undefined}>
        <Reveal>
          <Eyebrow>{t("how_eyebrow")}</Eyebrow>
          <Title>{t("made_title")}</Title>
          <Lede>{t("made_body")}</Lede>

          <div className="mt-8 flex flex-col items-start gap-3">
            {/* "Apa Itu Dakwah-Lens?" (2:55; owner 2026-11-27): it opens the Short on YouTube in a
                new tab, so the page loads nothing from YouTube. */}
            <a
              href="https://www.youtube.com/shorts/jGSlhTQlZBc"
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex h-12 items-center gap-3 rounded-full border-[1.5px] border-forest/30 bg-white/80 pl-1.5 pr-5 text-sm font-semibold text-ink transition hover:border-forest hover:bg-forest-tint"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-forest text-paper">
                <Play aria-hidden className="h-4 w-4 translate-x-px fill-current" />
              </span>
              {t("hero_video_cta")}
              <span className="sr-only">{t("hero_video_where")}</span>
            </a>
            <Link href="/how-it-works" className={TEXT_LINK}>
              {t("how_technical_link")}
              <ArrowUpRight aria-hidden className="h-3.5 w-3.5 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>
        </Reveal>

        {DONATIONS_OPEN && (
          <Reveal delay={100}>
            <Eyebrow>{tDonate("badge")}</Eyebrow>
            <Title>{tDonate("title")}</Title>
            <Lede>{tDonate("body")}</Lede>

            <ul className="mt-8 divide-y divide-hairline border-y border-hairline">
              {methods.map((m) => (
                <li key={m.label} className="flex items-baseline justify-between gap-6 py-4">
                  <span className="text-sm font-semibold text-ink">{m.label}</span>
                  <span className="text-right text-xs leading-relaxed text-ink-faint">{m.status}</span>
                </li>
              ))}
            </ul>

            <Link href="/transparency" className={`${TEXT_LINK} mt-4`}>
              {tDonate("transparency_link")}
              <ArrowUpRight aria-hidden className="h-3.5 w-3.5 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </Reveal>
        )}
      </div>
    </Section>
  );
}
