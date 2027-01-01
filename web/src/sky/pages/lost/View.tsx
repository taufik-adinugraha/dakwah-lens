import { useTranslations } from "next-intl";

import { Quiet } from "@/sky/Quiet";
import { SkyLink } from "@/sky/SkyLink";

import { Kite } from "./Kite";
import { LostScript } from "./LostScript";

/** An address nobody has a page for, and a briefing or a room that is gone. The other ways on stand in the header. */
export function LostView() {
  const t = useTranslations("Errors");
  return (
    <>
      <Quiet>
        <Kite />
        <h1 className="gelar" id="judul">
          {t.rich("lost_title", { b: (words) => <b className="rona">{words}</b> })}
        </h1>
        <p>{t("lost_line")}</p>
        <SkyLink className="tombol" href="/">
          {t("lost_home")}
        </SkyLink>
        <SkyLink className="tenang" href="/briefings">
          {t("lost_briefings")}
        </SkyLink>
      </Quiet>
      <LostScript />
    </>
  );
}
