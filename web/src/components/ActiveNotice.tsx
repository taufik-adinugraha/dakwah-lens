import { and, desc, gte, lte } from "drizzle-orm";
import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import { db, schema } from "@/db";
import { ACTIVITY_FROM } from "@/lib/activity";
import { localeAwareFormat } from "@/lib/date-id";

/**
 * Site-wide banner. Reads the most recent active notice from
 * `app_notices` and renders it between Header and main in the root
 * layout. Renders nothing when no notice is active — the layout's
 * existing margins stay correct.
 *
 * Without one, and until the counting of lib/activity.ts begins, it shows the
 * two weeks' notice that the privacy page promises.
 *
 * Server component: cached as part of the layout render, revalidated
 * when an action calls `revalidatePath("/", "layout")`.
 */
export async function ActiveNotice({ locale }: { locale: string }) {
  const now = new Date();
  const [notice] = await db
    .select()
    .from(schema.appNotices)
    .where(
      and(
        lte(schema.appNotices.startsAt, now),
        gte(schema.appNotices.endsAt, now),
      ),
    )
    .orderBy(desc(schema.appNotices.createdAt))
    .limit(1);

  if (!notice) return now.getTime() < ACTIVITY_FROM ? <PrivacyNotice locale={locale} /> : null;

  const message = locale === "id" ? notice.messageId : notice.messageEn;
  const Icon =
    notice.severity === "warning"
      ? AlertTriangle
      : notice.severity === "success"
        ? CheckCircle2
        : Info;
  const tone =
    notice.severity === "warning"
      ? "border-amber-200 bg-amber-50 text-amber-900"
      : notice.severity === "success"
        ? "border-hairline bg-forest-tint text-ink"
        : "border-brand-200 bg-brand-50 text-brand-900";

  return (
    <div
      role="status"
      aria-live="polite"
      className={`relative z-20 border-b ${tone} print:hidden`}
    >
      <div className="mx-auto flex max-w-6xl items-start gap-3 px-4 py-3 sm:px-6">
        <Icon className="mt-0.5 h-4 w-4 shrink-0" />
        <p className="flex-1 text-pretty text-sm leading-relaxed">
          {message}
          {notice.kind === "terms_update" && (
            <>
              {" "}
              <Link
                href="/terms"
                className="font-semibold underline decoration-current/40 underline-offset-2 hover:decoration-current"
              >
                /terms
              </Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}

/** One line, 40px high. The home page's first screen makes itself that much lower (`--notice`), so
 *  its doors stay in view. */
async function PrivacyNotice({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "App" });
  const date = localeAwareFormat(new Date(ACTIVITY_FROM), locale, {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "long",
  });
  return (
    <div
      role="status"
      className="relative z-20 flex h-10 items-center justify-center gap-2 border-b border-hairline bg-forest-tint px-4 font-body text-sm text-ink print:hidden"
    >
      <style>{":root{--notice:40px}"}</style>
      <span className="truncate">{t("privacy_notice", { date })}</span>
      <Link href="/privacy#aktivitas" className="shrink-0 font-semibold text-forest underline underline-offset-2">
        {t("privacy_notice_link")}
      </Link>
    </div>
  );
}
