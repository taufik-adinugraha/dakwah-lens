import { useTranslations } from "next-intl";

import { SkyLink } from "../SkyLink";
import { Account, type Visitor } from "./Account";
import { Back } from "./Back";
import { Parts } from "./Parts";

/**
 * The header: emblem, the five parts of the site, search and progress. It leaves while one reads on and
 * comes back on the way up (`html.turun`, engine/situs.js). On a phone the five names stand at the
 * bottom of the screen. A new feature goes inside one of the five, not in this row.
 *
 * There is no login here on purpose: signing up is paused, and the door in the foot leads to /login.
 */
export function Header({ visitor }: { visitor: Visitor | null }) {
  const t = useTranslations("Sky");
  const tail = { i: (words: React.ReactNode) => <i>{words}</i> };
  return (
    <header className={visitor ? "atas berakun" : "atas"} data-zone="header">
      <Back />
      <SkyLink className="nama" href="/">
        <img src="/langit/emblem-kecil.webp" width={52} height={52} alt="" />
        Dakwah-Lens
      </SkyLink>
      <Parts />
      <div className="alat">
        <SkyLink href="/kitab#cari">{t("search")}</SkyLink>
        <SkyLink className="progres" href="/dashboard">
          {t.rich("progress", tail)}
        </SkyLink>
        {visitor && <Account visitor={visitor} />}
      </div>
    </header>
  );
}
