import type { CSSProperties } from "react";
import { useTranslations } from "next-intl";

import { SOCIAL_ACCOUNTS, SOCIAL_ICON_PATHS, type SocialPlatform } from "@/sky/lib/social-accounts";

/** In this order on the sky pages; the addresses are the ones every page of the site uses. */
const SOCIAL_ORDER: readonly SocialPlatform[] = ["youtube", "instagram", "tiktok", "facebook"];

/** `--l` of a logo: its shape as a mask, so the metal in the css shows through it. */
const logoMask = (platform: SocialPlatform) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${SOCIAL_ICON_PATHS[platform]}"/></svg>`,
  )}")`;

/** The four accounts as metal logos: in the foot of every page, and in the sky of the home page. */
export function SocialLogos({
  as: Tag = "div",
  className = "",
  label,
}: {
  as?: "div" | "nav";
  className?: string;
  label?: string;
}) {
  const t = useTranslations("Footer");
  return (
    <Tag className={`logo ${className}`.trim()} aria-label={label}>
      {SOCIAL_ORDER.map((platform, i) => {
        const account = SOCIAL_ACCOUNTS.find((a) => a.platform === platform)!;
        return (
          <a
            key={platform}
            className={platform}
            href={account.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t("social_link", { platform: account.name })}
            style={{ "--i": i, "--l": logoMask(platform) } as CSSProperties}
          >
            <span />
          </a>
        );
      })}
    </Tag>
  );
}
