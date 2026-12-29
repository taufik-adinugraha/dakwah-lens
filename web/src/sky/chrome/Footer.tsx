import type { CSSProperties } from "react";
import { useLocale, useTranslations } from "next-intl";

import { ACTIVITY_FROM } from "@/lib/activity";
import { localeAwareFormat } from "@/lib/date-id";
import { DONATIONS_OPEN } from "@/lib/donations";
import { SOCIAL_ACCOUNTS, SOCIAL_ICON_PATHS, type SocialPlatform } from "@/lib/social-accounts";

import { SkyLink } from "../SkyLink";
import { FOOT_LINKS, MOSQUE, WIDE, type FootLink } from "./footer-lines";
import { LanguageChoice } from "./LanguageChoice";

/** In this order in the foot; the addresses are the ones every page of the site uses. */
const SOCIAL_ORDER: readonly SocialPlatform[] = ["youtube", "instagram", "tiktok", "facebook"];

/** `--l` of a logo: its shape as a mask, so the colours (styles/kaki.css) show through it. */
const logoMask = (platform: SocialPlatform) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${SOCIAL_ICON_PATHS[platform]}"/></svg>`,
  )}")`;

/**
 * The foot of every page: one line of light that draws the eight links and the small mosque. On a phone
 * it is a road that one walks along by scrolling (engine/kaki_jalan.js); without scripts, with reduced
 * motion and on paper the same links stand as a plain list.
 */
export function Footer({ now }: { now: number }) {
  const t = useTranslations("Sky");
  const tFooter = useTranslations("Footer");
  const locale = useLocale();
  // The privacy page promises two weeks' notice before a change in what we collect. It stands beside
  // the privacy link and not above the page (owner, 26 December 2026).
  const privacyChanges =
    now < ACTIVITY_FROM &&
    tFooter("privacy_changes", {
      date: localeAwareFormat(new Date(ACTIVITY_FROM), locale, {
        timeZone: "Asia/Jakarta",
        day: "numeric",
        month: "long",
      }),
    });

  return (
    <footer className="kaki-lapang" data-zone="footer">
      <div className="tapak">
        <Mosque />
        <nav className="denyut jalan" aria-label={t("other_pages")}>
          <WideLine />
          <img src="/langit/emblem.webp" width={284} height={284} alt="" loading="lazy" />
          {FOOT_LINKS.map((link) => (
            <RoadLink key={link.href} link={link} note={link.href === "/privacy" ? privacyChanges : false}>
              {t(`foot.${link.key}`)}
            </RoadLink>
          ))}
        </nav>
        <div className="penutup">
          <p className="moto" data-k={t.markup("tagline", { b: (words) => words })}>
            {t.rich("tagline", { b: (words) => <b>{words}</b> })}
          </p>
          <p className="gratis">
            {t("free")}
            {/* While there is no account number, nothing on the site asks for a donation. */}
            {DONATIONS_OPEN && (
              <>
                {" "}
                <SkyLink className="dukung" href="/#donate">
                  {t("donate")}
                </SkyLink>
              </>
            )}
          </p>
          <div className="logo bawah">
            {SOCIAL_ORDER.map((platform, i) => {
              const account = SOCIAL_ACCOUNTS.find((a) => a.platform === platform)!;
              return (
                <a
                  key={platform}
                  className={platform}
                  href={account.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={tFooter("social_link", { platform: account.name })}
                  style={{ "--i": i, "--l": logoMask(platform) } as CSSProperties}
                >
                  <span />
                </a>
              );
            })}
          </div>
          <LanguageChoice />
          <p className="hak">© {new Date(now).getFullYear()} Sukses &amp; Berkah Group</p>
        </div>
      </div>
    </footer>
  );
}

function RoadLink({ link, note, children }: { link: FootLink; note: string | false; children: string }) {
  const { href, x, t, j, l, r, road } = link;
  return (
    <SkyLink href={href} style={{ "--x": x, "--t": t } as CSSProperties}>
      <i />
      <svg className="ih" data-j={j} data-l={l} data-r={r} aria-hidden="true">
        <path id={`ih${j}`} d={road} />
        <use href={`#ih${j}`} />
        <use href={`#ih${j}`} />
      </svg>
      <span>
        {children}
        {note && <small>{note}</small>}
      </span>
    </SkyLink>
  );
}

/** The end of the road on a phone. */
function Mosque() {
  return (
    <div className="kj" aria-hidden="true">
      <canvas />
      <div className="rumah">
        <svg viewBox="-118 -164 236 164" fill="none" strokeLinejoin="round" strokeLinecap="round">
          <defs>
            <linearGradient id="kjg" gradientUnits="userSpaceOnUse" x1="-420" y1="0" x2="420" y2="0">
              <stop offset="0" className="w1" stopOpacity="0" />
              <stop offset=".34" className="w1" />
              <stop offset=".5" className="w2" />
              <stop offset=".66" className="w3" />
              <stop offset="1" className="w3" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path className="isi" d={MOSQUE.inside} />
          <path id="kjr" d={MOSQUE.line} />
          <use className="h1" href="#kjr" />
          <use className="h2" href="#kjr" />
          <use className="jauh" href="#kjr" />
          <use className="dekat" href="#kjr" />
        </svg>
        <img src="/langit/emblem.webp" width={284} height={284} alt="" loading="lazy" />
      </div>
    </div>
  );
}

/** The line across a computer's screen, with the pulse that runs along it. */
function WideLine() {
  return (
    <svg
      className="lebar"
      viewBox="0 0 1440 300"
      aria-hidden="true"
      fill="none"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <defs>
        <linearGradient id="gklebar" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1440" y2="0">
          <stop offset="0" className="w1" />
          <stop offset=".5" className="w2" />
          <stop offset="1" className="w3" />
        </linearGradient>
        <radialGradient id="gklebarr">
          <stop offset="0" className="s1" />
          <stop offset="1" className="s0" />
        </radialGradient>
      </defs>
      <ellipse className="napas" cx="720" cy="190" rx="300" ry="190" fill="url(#gklebarr)" />
      <path className="isi" d={WIDE.inside} />
      <path id="gklebarp" d={WIDE.line} pathLength={1000} />
      <g stroke="url(#gklebar)">
        <use href="#gklebarp" strokeWidth="11" opacity=".10" />
        <use href="#gklebarp" strokeWidth="5.5" opacity=".24" />
        <use href="#gklebarp" strokeWidth="2" />
      </g>
      {FOOT_LINKS.map((link, i) => (
        <path key={link.href} className={`ik ik${i + 1}`} d={link.wide} />
      ))}
      <g className="nyut">
        <use href="#gklebarp" strokeWidth="9" strokeDasharray="46 954" opacity=".35" />
        <use href="#gklebarp" strokeWidth="4" strokeDasharray="30 970" opacity=".75" />
        <use href="#gklebarp" strokeWidth="2.6" strokeDasharray="14 986" />
      </g>
    </svg>
  );
}
