import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";

import { arrange, type ReadingKind } from "@/sky/reading/arrange";
import { hasLabels, shownLabel } from "@/sky/reading/labels";
import {
  LineIcon,
  ReadingHead,
  ReadingMarks,
  Sheet,
  SheetEnd,
  useReadingNames,
  useReadingWords,
  type ReadingData,
} from "@/sky/reading/ReadingParts";
import { ReadingText } from "@/sky/reading/ReadingText";
import { SkyLink } from "@/sky/SkyLink";
import { ThemePicture } from "@/sky/SkyPicture";

import "@/sky/reading/baca.css";
import "./deliverable.css";
import { DeliverableScript } from "./DeliverableScript";

/** The nine things made for one theme, in the order they are offered. */
export type Kind = "khutbah" | "kultum" | "kajian" | "kisah" | "home" | "content" | "genz" | "action";
type Theme = { slug: string; name: string };

export type DeliverableProps = {
  /** The part in the address: "khutbah", "artikel-2". */
  part: string;
  /** The briefing it belongs to: "2026-12-24-sosial-keluarga". */
  briefing: string;
  theme: Theme;
  title: string;
  /** Markdown, straight from the database. */
  body: string;
  /** The opening words, kept when somebody saves the page. */
  opening: string;
  date: string;
  /** Its week has passed: the text still says "this week". */
  older?: boolean;
  url: string;
  pdf: string;
  /** Everything that was made for the same theme, this one too, in the order of the briefing. */
  pieces: { part: string; title: string }[];
  /** The newest khutbah of the other themes. */
  khutbah?: { href: string; title: string; theme: Theme }[];
  /** Whether that is the week of this text. */
  sameWeek?: boolean;
  /** Has flyers of its own. */
  flyers?: boolean;
  /** Drawn for a PDF: without the sky. */
  paper?: boolean;
};

const ICONS: Record<string, string> = {
  khutbah: "khutbah",
  kultum: "kultum",
  kajian: "kajian",
  kisah: "kisah",
  home: "rumah",
  content: "video",
  genz: "kampus",
  action: "aksi",
};

const kindOf = (part: string): ReadingKind =>
  part.startsWith("artikel-") ? "fiqh" : part.startsWith("tafsir-") ? "tafsir" : (part as ReadingKind);

export function DeliverableView(props: DeliverableProps) {
  const {
    part,
    briefing,
    theme,
    title,
    body,
    opening,
    date,
    older,
    url,
    pdf,
    pieces,
    khutbah = [],
    sameWeek,
    flyers,
    paper,
  } = props;
  const t = useTranslations("Reading");
  const names = useReadingNames();
  const words = useReadingWords();
  const reading = arrange(body, kindOf(part), names);
  const kept = hasLabels(kindOf(part), useLocale()) ? shownLabel(opening) : opening;
  const label = (of: string, group: "kind" | "short") => {
    const numbered = /^(artikel|tafsir)-(\d)$/.exec(of);
    if (numbered) return t(`${group}.${numbered[1] === "artikel" ? "article" : "tafsir"}`, { n: numbered[2] });
    return t(`${group}.${of as Kind}`);
  };
  const href = (of: string) => (of === "genz" ? `/m/${briefing}` : `/d/${briefing}/${of}`);

  const sermon = part === "khutbah" || part === "kultum";
  const script = part === "content" && reading.spoken.length > 0;
  const at = pieces.findIndex((p) => p.part === part);
  const next = pieces.length > 1 ? pieces[(at + 1) % pieces.length] : null;
  const rest = pieces.filter((p) => p.part !== part && p !== next);

  const notes: ReactNode[] = [];
  if (older) notes.push(t.rich("older", { date, a: (chunks) => <SkyLink href="/briefings">{chunks}</SkyLink> }));
  /** The same line on every material: above it, before anyone reads, and at its end. */
  const ai = t("ai_sermon");
  notes.push(ai);

  const data: ReadingData = {
    ref: `d/${briefing}/${part}`,
    url,
    title,
    saved: { name: title, payload: { section: label(part, "kind"), theme: theme.name, text: kept } },
    words,
  };

  return (
    <>
      <ReadingHead
        theme={theme}
        kind={label(part, "kind")}
        date={date}
        minutes={reading.minutes}
        title={title}
        pdf={pdf}
        notes={notes}
        main={
          sermon ? (
            <button type="button" className="tombol perlu-skrip" data-mimbar="">
              {t("pulpit")}
            </button>
          ) : script ? (
            <button type="button" className="tombol perlu-skrip" id="rekam">
              {t("record")}
            </button>
          ) : undefined
        }
      />
      <Sheet contents={reading.contents} end={<SheetEnd pdf={pdf}>{ai}</SheetEnd>}>
        <ReadingText reading={reading} names={names} name={title} />
      </Sheet>

      <section className="lanjut-b" aria-labelledby="h-lanjut">
        {next ? (
          <>
            <h2 id="h-lanjut">{t("up_next", { what: label(next.part, "short").toLowerCase() })}</h2>
            <SkyLink className="utama-l" href={href(next.part)}>
              {next.title}
            </SkyLink>
          </>
        ) : (
          <h2 id="h-lanjut">{t("others")}</h2>
        )}
        {ICONS[part] ? (
          <ul className="lain-l" aria-label={t("others")}>
            {rest.map((p) => (
              <li key={p.part}>
                <SkyLink href={href(p.part)}>
                  <LineIcon name={ICONS[p.part] ?? "kisah"} />
                  {label(p.part, "short")}
                </SkyLink>
              </li>
            ))}
            {flyers && (
              <li>
                {/* the gallery has only the newest; those of an older briefing stand on its own page */}
                <SkyLink href={older ? `/briefings/${briefing}#flyer` : `/flyers/public?topic=${encodeURIComponent(theme.name)}`}>
                  <LineIcon name="flyer" />
                  {t("short.flyer")}
                </SkyLink>
              </li>
            )}
          </ul>
        ) : (
          <ul className="tulisan-l" aria-label={t("others")}>
            {rest.map((p) => (
              <li key={p.part}>
                <SkyLink href={href(p.part)}>{p.title}</SkyLink>
              </li>
            ))}
          </ul>
        )}
        <p className="semua-l">
          <SkyLink className="tombol" href={`/briefings/${briefing}`}>
            {t(older ? "all_theme" : "all_week")}
          </SkyLink>
        </p>
        {khutbah.length > 0 && (
          <>
            <h2 className="h-kl" id="h-khutbah">
              {t(sameWeek ? "more_khutbah" : "week_khutbah")}
            </h2>
            <ul className="khutbah-l" aria-labelledby="h-khutbah">
              {khutbah.map((k) => (
                <li key={k.href}>
                  <SkyLink href={k.href}>
                    <ThemePicture slug={k.theme.slug} width={124} height={124} alt="" />
                    <b>{k.title}</b>
                    <small>{k.theme.name}</small>
                  </SkyLink>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {script && (
        <dialog className="prompter" aria-label={t("script")}>
          <div className="gerbong">
            {reading.spoken.map((words, i) => (
              <p key={i}>{words}</p>
            ))}
          </div>
          <i className="garis-baca" aria-hidden="true" />
          <b id="p-hitung" aria-live="assertive" />
          <p className="kendali">
            <button type="button" className="taut" id="p-lambat">
              {t("slower")}
            </button>
            <button type="button" className="tombol" id="p-jalan">
              {t("begin")}
            </button>
            <button type="button" className="taut" id="p-cepat">
              {t("faster")}
            </button>
            <button type="button" className="taut" id="p-selesai">
              {t("done")}
            </button>
            <span id="p-laju" aria-live="polite">
              {t("pace", { count: 2 })}
            </span>
          </p>
        </dialog>
      )}
      <ReadingMarks pulpit={sermon} />
      {!paper && <DeliverableScript data={{ reading: data }} />}
    </>
  );
}
