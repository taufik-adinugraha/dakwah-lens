"use client";

import { useTranslations } from "next-intl";

import type { DeployStatus } from "@/lib/deploy-status";
import { useDeployNotice } from "@/lib/use-deploy-notice";

import { Close } from "./Toast";

/** While a new version is being installed: one line that can be closed and never covers the page. */
export function DeployLine({ initialStatus }: { initialStatus: DeployStatus | null }) {
  const t = useTranslations("Deploy");
  const { visible, close } = useDeployNotice(initialStatus);
  if (!visible) return null;
  return (
    <div className="kabar-kaca" role="status">
      <p>{t("notice")}</p>
      <button type="button" onClick={close} aria-label={t("close")}>
        <Close />
      </button>
    </div>
  );
}
