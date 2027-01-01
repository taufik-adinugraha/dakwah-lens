import { useLocale, useTranslations } from "next-intl";

import { ATLAS_URL } from "@/lib/atlas";
import { address } from "@/sky/address";
import { SkyLink } from "@/sky/SkyLink";

import type { ProgressProps } from "./data";
import { ProgressScript } from "./ProgressScript";

import "./dashboard.css";

const RINGS = ["kata", "ayat", "tempat", "video", "bahan"] as const;
/** The learning path exists in Indonesian only: its English address answers 404. */
const PATH = "/belajar/id/kosakata/bertahap";

/**
 * Progres saya: five rings of glass, each filled with light as far as the visitor has come. What is counted is kept in
 * the visitor's own browser (lib/progress.ts) and never sent, so the rings are drawn by the script; the server sends the
 * names of this week's briefings and of the videos, and what belongs to the account. Without scripts the five
 * parts are links.
 */
export function ProgressView({ name, videos, week, saved, refused }: ProgressProps) {
  const t = useTranslations("MyProgress");
  const locale = useLocale();
  const to = (path: string) => address(path, locale);
  const surah = `/belajar/${locale}/quran/al-fatihah`;
  const start = { kata: PATH, ayat: surah, tempat: ATLAS_URL, video: "/media/video", bahan: "/briefings" };
  return (
    <>
      <section id="lima" className="mula" data-bagian="belajar" aria-labelledby="judul">
        <h1 id="judul" className="sr">
          {t("title")}
        </h1>
        <table className="sr" id="tabel" hidden>
          <caption>{t("title")}</caption>
          <thead>
            <tr>
              <th scope="col">{t("part")}</th>
              <th scope="col">{t("so_far")}</th>
              <th scope="col">{t("all")}</th>
            </tr>
          </thead>
          <tbody />
        </table>
        <canvas className="darat" aria-hidden="true" />
        <ul className="tanpa">
          {RINGS.map((k) => (
            <li key={k}>
              <SkyLink href={start[k]}>{t(`ring_${k}`)}</SkyLink>
            </li>
          ))}
          <li className="tanpa-k">{t("needs_script")}</li>
        </ul>
        <div className="lima5" id="lima5" role="group" aria-label={t("rings")} />
        <button type="button" className="pita tiada" id="pita" aria-expanded="false" hidden>
          <span>
            <i />
            <b />
          </span>
          {/* a number alone on a ribbon says nothing */}
          <small>{t("ribbon")}</small>
        </button>
        <div className="sisi" id="kanan" inert />
        <div className="sisi" id="kiri" inert />
        <div className="pusat" id="pusat" hidden>
          <div aria-hidden="true">
            <p className="angka" id="angka" />
            <button type="button" className="satu" id="satu" tabIndex={-1}>
              <span />
              <svg viewBox="0 0 24 24">
                <path d="M5 9l7 7 7-7" />
              </svg>
            </button>
          </div>
          <p className="sr" id="kabar" aria-live="polite" />
          <a className="tombol" id="b-tombol" href={PATH}>
            {t("go_on")}
          </a>
        </div>
        <div className="lain" id="lain" inert />
        <p className="salam">{name ? t("greeting", { name }) : t("greeting_guest")}</p>
      </section>
      {refused && (
        <p className="disini tolak" role="alert">
          {t("refused")}
        </p>
      )}
      <p className="disini">{t("where_kept")}</p>
      <ProgressScript
        data={{
          videos,
          week: week.map((b) => ({ slug: b.slug, name: b.name, to: to(`/briefings/${b.slug}`) })),
          account: saved && {
            total: saved.total,
            newest: saved.newest.map((s) => ({
              k: s.kind,
              n: s.name,
              when: s.when,
              to: to(s.kind === "kitab" ? `/saved?buka=${s.id}` : "/saved?kind=post"),
            })),
          },
          to: {
            path: PATH,
            surah,
            atlas: ATLAS_URL,
            video: to("/media/video"),
            briefings: to("/briefings"),
            khutbah: to("/khutbah-kultum"),
            saved: to("/saved"),
            readings: to("/saved?kind=bacaan"),
          },
          words: Object.fromEntries(WORDS.map((k) => [k, t.raw(k)])),
        }}
      />
    </>
  );
}

/** The words of the script, with their places left open: "{done} dari {total}". */
const WORDS = [
  ...(["kata", "ayat", "tempat", "video", "bahan"] as const).flatMap(
    (k) => [`name_${k}`, `ring_${k}`, `unit_${k}`] as const,
  ),
  "of",
  "levels_done",
  "covers",
  "times",
  "level",
  "level_words",
  "all_levels",
  "words_begin",
  "words_go_on",
  "words_all",
  "words_done",
  "ayah",
  "ayah_done",
  "ayah_open",
  "ayah_first",
  "ayah_go_on",
  "ayah_next",
  "ayah_again",
  "exercises",
  "opened",
  "not_opened",
  "left",
  "place_open",
  "atlas_open",
  "watch",
  "watch_again",
  "resume",
  "videos_done",
  "videos_all",
  "clear",
  "clear_ask",
  "clear_yes",
  "clear_no",
  "read",
  "read_again",
  "parts",
  "khutbah",
  "briefings_all",
  "saved",
  "saved_all",
  "saved_kitab",
  "saved_post",
  "saved_bacaan",
  "next",
  "nothing_this_week",
] as const;
