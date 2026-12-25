import { getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import type { WeekKhutbah } from "@/lib/landing-khutbah";
import { HubSection } from "./primitives";
import { Reveal } from "./Reveal";

type LandingT = Awaited<ReturnType<typeof getTranslations<"Landing">>>;

/** This week's khutbah, by title. The briefings are written in Indonesian only, hence lang="id". */
export function KhutbahList({ t, khutbah }: { t: LandingT; khutbah: WeekKhutbah[] }) {
  if (khutbah.length === 0) return null;
  return (
    <HubSection title={t("khutbah_title")} more={{ href: "/khutbah-kultum", label: t("khutbah_all") }}>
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
