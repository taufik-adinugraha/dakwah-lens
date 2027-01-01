import { useTranslations } from "next-intl";

import { SkyLink } from "@/sky/SkyLink";
import { ThemePicture } from "@/sky/SkyPicture";

import { DiscussionsScript } from "./DiscussionsScript";

import "@/sky/styles/grafik.css";
import "./discussions.css";

export type Room = {
  /** Of its briefing, `2026-12-24-ekonomi-bisnis`; the room is `/m/<slug>`. */
  slug: string;
  /** Or, for a room without one, its name; then `topic` is empty. */
  question: string;
  topic: string;
  /** The day of its briefing: `2026-12-24`, and as one reads it. */
  week: string;
  weekName: string;
  comments: number;
  /** Somebody wrote in the last seven days, and the room is open. */
  lively: boolean;
  /** The day of the last comment. */
  last: string | null;
  closed: boolean;
};

/** The room that stands in the middle at first: one with others on both sides. */
const middle = (count: number) => Math.min(3, count >> 1);

const Arrow = ({ d }: { d: string }) => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <path className="b" d={d} />
    <path className="m" d={d} />
    <path className="k" d={d} />
  </svg>
);

/** Every open room: its question in the sky, the object of its theme on a cloud, and all questions once more to read. */
export function DiscussionsView({ rooms }: { rooms: Room[] }) {
  const t = useTranslations("Discussion");
  const weeks = [...new Map(rooms.map((r) => [r.week, r.weekName]))].sort((a, b) => b[0].localeCompare(a[0]));
  const newest = weeks[0]?.[0];
  const said = (r: Room) =>
    r.closed
      ? t("discussions_closed")
      : r.comments && r.last
        ? t("discussions_so_far", { n: r.comments, date: r.last })
        : t("discussions_none_yet");
  const thisWeek = rooms.filter((r) => r.week === newest);
  const first = thisWeek[middle(thisWeek.length)];

  const title = (
    <h1 className="gelar" id="judul">
      {t.rich("discussions_title", { b: (words) => <b className="rona">{words}</b> })}
    </h1>
  );
  if (!first)
    return (
      <>
        <section id="awal" aria-labelledby="judul">
          {title}
          <div className="hampa">
            <p>{t("discussions_empty_all")}</p>
            <SkyLink className="tombol" href="/briefings">
              {t("discussions_to_briefings")}
            </SkyLink>
          </div>
        </section>
        <div className="jeda" aria-hidden="true" />
        <DiscussionsScript />
      </>
    );

  return (
    <>
      <section id="awal" aria-labelledby="judul">
        {title}
        <div className="pilah">
          <div id="saklar" />
          {weeks.length > 1 && (
            <label className="pekan" id="pekan-l">
              <span className="sr">{t("discussions_filter_week")}</span>
              <select id="pekan" defaultValue={newest} autoComplete="off">
                {weeks.map(([week, name]) => (
                  <option key={week} value={week}>
                    {name}
                  </option>
                ))}
                <option value="">{t("discussions_week_all")}</option>
              </select>
            </label>
          )}
        </div>
        <p className="gelar tanya" id="tanya" aria-live="polite">
          {first.question}
        </p>
        <div className="ring" id="ring" role="group" aria-label={t("discussions_rooms_label")}>
          <ul>
            {rooms.map((r) => (
              <li key={r.slug}>
                <SkyLink href={`/m/${r.slug}`} aria-label={r.question}>
                  <ThemePicture slug={r.slug.slice(11)} alt="" width={260} height={260} draggable={false} />
                </SkyLink>
              </li>
            ))}
          </ul>
          <button type="button" className="arah kiri" aria-label={t("discussions_previous")}>
            <Arrow d="M29 11 16 24 29 37" />
          </button>
          <button type="button" className="arah kanan" aria-label={t("discussions_next")}>
            <Arrow d="M19 11 32 24 19 37" />
          </button>
        </div>
        <p className="siapa">
          <b id="topik">{first.topic}</b>
          <span id="ramai">{said(first)}</span>
        </p>
        <SkyLink className="tombol" id="masuk" href={`/m/${first.slug}`}>
          {t(first.closed ? "discussions_read" : "discussions_join")}
        </SkyLink>
        <div className="hampa" id="hampa" hidden>
          <p id="h-kata" role="status" />
          <button type="button" className="tombol" id="ulang">
            {t("discussions_all_rooms")}
          </button>
        </div>
      </section>
      <section className="semua" id="semua" aria-labelledby="h-semua">
        <h2 className="gelar" id="h-semua">
          {t(weeks.length > 1 ? "discussions_rooms" : "discussions_rooms_week", { n: rooms.length })}
        </h2>
        <ul id="daftar">
          {rooms.map((r) => (
            <li key={r.slug}>
              <SkyLink href={`/m/${r.slug}`}>
                <ThemePicture slug={r.slug.slice(11)} alt="" width={88} height={88} />
                <span>
                  <b>{r.question}</b>
                  <small>
                    {[r.topic, r.week !== newest && r.weekName].filter(Boolean).join(", ")}
                  </small>
                </span>
              </SkyLink>
            </li>
          ))}
        </ul>
        <p className="ket">{t("discussions_anyone")}</p>
      </section>
      <div className="jeda" aria-hidden="true" />
      <DiscussionsScript
        data={{
          rooms: rooms.map((r) => ({
            slug: r.slug,
            topic: r.topic,
            week: r.week,
            said: said(r),
            lively: r.lively,
            closed: r.closed,
          })),
          newest,
          first: middle(thisWeek.length),
          words: {
            show: t("discussions_show"),
            all: t("discussions_filter_all"),
            active: t("discussions_filter_active"),
            quiet: t("discussions_filter_dormant"),
            mine: t("discussions_filter_mine"),
            join: t("discussions_join"),
            read: t("discussions_read"),
            rooms: t("discussions_rooms", { n: "#" }),
            roomsWeek: t("discussions_rooms_week", { n: "#" }),
            roomsMine: t("discussions_rooms_mine", { n: "#" }),
            none: t("discussions_empty"),
            noneActive: t("discussions_empty_active"),
            noneMine: t("discussions_empty_mine"),
          },
        }}
      />
    </>
  );
}
