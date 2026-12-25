import { useTranslations } from "next-intl";
import { useId } from "react";

import { SOCIAL_ACCOUNTS, SOCIAL_ICON_PATHS, type SocialPlatform } from "@/lib/social-accounts";

/**
 * The four official accounts, by their logos only (owner 2026-12-26: "just the logo link"), in the
 * brands' own colours: grey read as switched off. The footer keeps them quiet in one colour.
 */
export function SocialLinks({ className = "" }: { className?: string }) {
  const t = useTranslations("Footer");
  return (
    <ul className={`flex ${className}`.trim()}>
      {SOCIAL_ACCOUNTS.map(({ platform, name, url }) => (
        <li key={platform}>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t("social_link", { platform: name })}
            title={name}
            className="grid h-11 w-11 place-items-center rounded-full transition hover:bg-ink/[0.07]"
          >
            <Logo platform={platform} />
          </a>
        </li>
      ))}
    </ul>
  );
}

function Logo({ platform }: { platform: SocialPlatform }) {
  // Two copies of the row are on the page (computer and phone), so the gradient needs its own id.
  const id = `ig${useId().replace(/\W/g, "")}`;
  const d = SOCIAL_ICON_PATHS[platform];
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="h-[22px] w-[22px] overflow-visible">
      {platform === "youtube" && <path d={d} fill="#FF0000" />}
      {platform === "facebook" && <path d={d} fill="#0866FF" />}
      {platform === "instagram" && (
        <>
          <linearGradient id={id} x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#FA9A2E" />
            <stop offset="0.3" stopColor="#FA4F3C" />
            <stop offset="0.55" stopColor="#D62976" />
            <stop offset="0.8" stopColor="#962FBF" />
            <stop offset="1" stopColor="#4F5BD5" />
          </linearGradient>
          <path d={d} fill={`url(#${id})`} />
        </>
      )}
      {platform === "tiktok" && (
        <>
          <path d={d} fill="#25F4EE" transform="translate(-0.9 -0.6)" />
          <path d={d} fill="#FE2C55" transform="translate(0.9 0.6)" />
          <path d={d} fill="#000000" />
        </>
      )}
    </svg>
  );
}
