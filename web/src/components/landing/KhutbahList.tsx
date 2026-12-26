import { getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import type { WeekKhutbah } from "@/lib/landing-khutbah";
import { HubSection } from "./primitives";
import { Reveal } from "./Reveal";

type LandingT = Awaited<ReturnType<typeof getTranslations<"Landing">>>;

/** The week's da'wah material, by the titles of its khutbah: one per theme, and the page behind each
 *  leads to the rest of that theme. The briefings are written in Indonesian only, hence lang="id". */
export function KhutbahList({ t, khutbah }: { t: LandingT; khutbah: WeekKhutbah[] }) {
  if (khutbah.length === 0) return null;
  return (
    <HubSection
      title={t("kit_title")}
      lede={t("kit_lede")}
      more={{ href: "/briefings", label: t("kit_all") }}
    >
      <Reveal as="ul" className="border-t border-hairline">
        {khutbah.map((k) => (
          <li key={k.href} lang="id" className="border-b border-hairline">
            <Link
              href={k.href}
              className="group grid gap-x-6 gap-y-1 py-4 lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-baseline"
            >
              <span className="text-sm text-ink-muted lg:text-base">{k.themeGroup}</span>
              <span className="font-display text-[1.22rem] font-semibold leading-[1.3] tracking-[-0.01em] text-ink transition group-hover:text-forest">
                {k.title}
              </span>
            </Link>
          </li>
        ))}
      </Reveal>
    </HubSection>
  );
}
