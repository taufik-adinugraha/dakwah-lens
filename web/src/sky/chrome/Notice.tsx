import { SkyLink } from "../SkyLink";

export type SiteNotice = { message: string; severity: string; aboutTerms: boolean };

/** A message to everybody that an admin has switched on (`app_notices`): one line of text above the
 *  page, in its flow, so it covers nothing. */
export function Notice({ notice, termsLabel }: { notice: SiteNotice; termsLabel: string }) {
  return (
    <p className={`pengumuman pengumuman-${notice.severity}`} role="status">
      {notice.message}
      {notice.aboutTerms && (
        <>
          {" "}
          <SkyLink href="/terms">{termsLabel}</SkyLink>
        </>
      )}
    </p>
  );
}
