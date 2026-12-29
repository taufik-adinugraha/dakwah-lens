import type { ReactNode } from "react";
import { useTranslations } from "next-intl";

import type { DeployStatus } from "@/lib/deploy-status";
import type { Flash } from "@/lib/flash";

import { FIRST_PICTURES } from "../SkyPicture";
import type { Visitor } from "./Account";
import { BackToTop } from "./BackToTop";
import { DeployLine } from "./DeployLine";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { Marks } from "./Marks";
import { Notice, type SiteNotice } from "./Notice";
import { Toast } from "./Toast";

export type FrameProps = {
  visitor: Visitor | null;
  notice: SiteNotice | null;
  flash: Flash | null;
  deploy: DeployStatus | null;
  now: number;
  children: ReactNode;
};

/**
 * Everything of a sky page around its content: what the layout puts into <body>. No Next and no
 * database in here, so scripts/sky-preview draws exactly this too. The empty #panggung is the
 * engine's: its canvases go there and nowhere else, so they never get into React's way.
 */
export function Frame({ visitor, notice, flash, deploy, now, children }: FrameProps) {
  const t = useTranslations("Sky");
  return (
    <>
      <div id="panggung" aria-hidden="true" suppressHydrationWarning />
      <a className="lompat" href="#isi">
        {t("skip")}
      </a>
      <Header visitor={visitor} />
      {notice && <Notice notice={notice} termsLabel={t("foot.terms")} />}
      <main id="isi" tabIndex={-1}>
        {children}
      </main>
      <Marks />
      <script dangerouslySetInnerHTML={{ __html: FIRST_PICTURES }} />
      <Footer now={now} signedIn={visitor !== null} />
      <BackToTop />
      <Toast initial={flash} />
      <DeployLine initialStatus={deploy} />
    </>
  );
}
