import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { Link } from "@/i18n/navigation";
import type { BriefingHub, HubKhutbah, HubKultum } from "@/lib/briefing-hub";
import { splitCitation } from "@/lib/khutbah-kultum";
import { HubHeading } from "./HubHeading";

type T = Awaited<ReturnType<typeof getTranslations<"Briefing">>>;

const BUTTON =
  "mt-6 inline-flex min-h-11 items-center self-start rounded-full px-5 font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2";

/** The khutbah, kultum and short story to start with this week. The briefings are written in
 *  Indonesian only, hence lang="id". */
export function WeekPicks({ t, hub }: { t: T; hub: BriefingHub }) {
  const { khutbah, kultum, kisah } = hub;
  if (!khutbah && !kultum && !kisah) return null;
  return (
    <section data-zone="picks" className="pb-6 sm:pb-9">
      <HubHeading title={t("hub_picks")} more={{ href: "/khutbah-kultum", label: t("hub_all_scripts") }} />
      <div className={`grid gap-4 ${khutbah && kultum ? "lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]" : ""}`}>
        {khutbah && <KhutbahCard t={t} khutbah={khutbah} />}
        {kultum && <KultumCard t={t} kultum={kultum} />}
      </div>
      {kisah && (
        <Link
          href={kisah.href}
          className="group mt-4 grid items-center gap-x-7 gap-y-1 rounded-2xl border border-hairline bg-white px-5 py-5 sm:px-8 lg:grid-cols-[8rem_minmax(0,1fr)_auto]"
        >
          <span className="text-[15px] font-semibold text-forest">{t("hub_kisah")}</span>
          <span lang="id" className="min-w-0">
            <span className="block text-balance font-display text-[1.35rem] font-semibold leading-tight tracking-[-0.01em] transition group-hover:text-forest">
              {kisah.title}
            </span>
            {kisah.text && <span className="mt-1 block text-pretty text-ink-muted">{kisah.text}</span>}
          </span>
          <span className="inline-flex min-h-11 items-center text-[15px] font-semibold text-forest group-hover:underline group-hover:underline-offset-4">
            {t("hub_read_kisah")}
          </span>
        </Link>
      )}
    </section>
  );
}

function KhutbahCard({ t, khutbah }: { t: T; khutbah: HubKhutbah }) {
  return (
    <article className="flex flex-col rounded-2xl bg-[linear-gradient(160deg,#11694a,#0a4a31)] p-6 text-paper sm:p-9">
      <p className="text-[15px] font-semibold text-[#cfe3d6]">{t("hub_khutbah")}</p>
      <h3
        lang="id"
        className="mb-3.5 mt-2 text-balance font-display text-[clamp(1.75rem,3.4vw,2.6rem)] font-semibold leading-[1.1] tracking-[-0.012em]"
      >
        {khutbah.title}
      </h3>
      {khutbah.text && (
        <p lang="id" className="max-w-[54ch] text-pretty text-[#e4efe8]">
          “{khutbah.text}”
        </p>
      )}
      {khutbah.steps.length > 0 && (
        <>
          <h4 className="mb-2 mt-6 text-[15px] font-semibold text-[#cfe3d6]">{t("hub_steps")}</h4>
          <ul lang="id">
            {khutbah.steps.map((step) => (
              <li
                key={step}
                className="relative border-t border-white/[0.17] py-2.5 pl-6 before:absolute before:left-1 before:top-[1.15rem] before:h-2 before:w-2 before:rounded-full before:bg-[#cfe3d6]"
              >
                {step}
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="mt-auto pt-4">
        <Cites cites={khutbah.cites} className="text-[#cfe3d6]" />
      </div>
      <Link href={khutbah.href} className={`${BUTTON} bg-paper text-forest-hover hover:bg-[#cfe3d6] focus-visible:outline-paper`}>
        {t("hub_read_khutbah")}
      </Link>
    </article>
  );
}

function KultumCard({ t, kultum }: { t: T; kultum: HubKultum }) {
  const { passage } = kultum;
  return (
    <article className="flex flex-col rounded-2xl border border-hairline bg-paper-deep p-6 sm:p-9">
      <p className="text-[15px] font-semibold text-forest">{t("hub_kultum")}</p>
      <h3
        lang="id"
        className="mt-1.5 text-balance font-display text-[clamp(1.45rem,2.5vw,1.8rem)] font-semibold leading-[1.18] tracking-[-0.012em]"
      >
        {kultum.title}
      </h3>
      {kultum.text && (
        <p lang="id" className="mt-3 text-pretty text-ink-muted">
          “{kultum.text}”
        </p>
      )}
      {passage && (
        <>
          <p lang="ar" dir="rtl" className="mb-1.5 mt-3.5 text-pretty font-arabic text-[clamp(1.5rem,2.4vw,1.8rem)] leading-[2.15] text-forest-hover">
            {passage.arabic}
          </p>
          <p lang="id" className="text-pretty text-ink-muted">
            “{passage.translation}”
          </p>
          <div className="mt-auto pt-4">
            <Cites cites={[passage.cite]} className="text-ink-muted" />
          </div>
        </>
      )}
      <Link
        href={kultum.href}
        className={`${BUTTON} bg-forest text-paper hover:bg-forest-hover focus-visible:outline-forest ${passage ? "" : "mt-auto"}`}
      >
        {t("hub_read_kultum")}
      </Link>
    </article>
  );
}

/** Citations as the briefing prints them; an Arabic chapter name keeps its own direction. */
function Cites({ cites, className }: { cites: string[]; className: string }): ReactNode {
  if (cites.length === 0) return null;
  return (
    <p className={`text-sm ${className}`}>
      {cites.map((cite, i) => {
        const { name, locator } = splitCitation(cite);
        return (
          <span key={cite}>
            {i > 0 && " · "}
            {name}
            {locator && (
              <>
                {" — "}
                <bdi lang="ar" className="font-arabic">
                  {locator}
                </bdi>
              </>
            )}
          </span>
        );
      })}
    </p>
  );
}
