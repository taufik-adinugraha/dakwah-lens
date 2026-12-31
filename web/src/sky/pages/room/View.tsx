import { useTranslations } from "next-intl";

import { arrange, passagesOf } from "@/sky/reading/arrange";
import {
  ReadingMarks,
  Sheet,
  SheetEnd,
  Sizes,
  Tools,
  useReadingNames,
  useReadingWords,
  type ReadingData,
} from "@/sky/reading/ReadingParts";
import { Line, Passages, ReadingText } from "@/sky/reading/ReadingText";
import { halves } from "@/sky/reading/title";
import { Arrow } from "@/sky/chrome/Marks";
import { WithMessages } from "@/sky/messages";
import { SkyLink } from "@/sky/SkyLink";
import { ThemePicture } from "@/sky/SkyPicture";
import { themePicture } from "@/sky/themes";

import "@/sky/reading/baca.css";
import "./room.css";
import { Discussion, type DiscussionProps } from "./Discussion";
import { lensesOf } from "./lenses";
import { RoomScript } from "./RoomScript";

type Theme = { slug: string; name: string };

export type RoomProps = {
  /** The room's name, which is that of its briefing: "2026-12-24-hukum-keadilan". */
  room: string;
  theme: Theme;
  /** The question it is about; the weekly fiqh and tafsir have none, only a place to talk. */
  question: string;
  /** Markdown, straight from the database. */
  article: string;
  qa: { question: string; answer: string }[];
  /** The article's opening words, kept when somebody saves the page. */
  opening: string;
  date: string;
  older?: boolean;
  url: string;
  pdf: string;
  /** The QR code to this page: squares per side, and the squares in hexadecimal behind a leading 1. */
  qr: [number, string];
  discussion: Omit<DiscussionProps, "room">;
  others: { room: string; question: string; theme: Theme; date: string; comments: number; last?: string }[];
  /** Drawn for a PDF: without the sky. */
  paper?: boolean;
};

const TITLE = /^\s*#{1,6}[ \t]+([^\n]+)\n*/;
const inQuotes = (title: string) =>
  title
    .replace(/[*_]{1,2}/g, "")
    .trim()
    .replace(/^["“](.+)["”]$/, "$1");

/** The object of a lens: that of a theme, or a lantern, which burns the same at every hour. */
function LensPicture({ name }: { name: string }) {
  const size = { width: 118, height: 112, alt: "", draggable: false };
  if (!name.startsWith("lentera-")) return <ThemePicture slug={name} {...size} />;
  return <img src={`/langit/${name}.webp`} {...size} />;
}

export function RoomView(props: RoomProps) {
  const { room, theme, question, article, qa, opening, date, older, url, pdf, qr, discussion, others, paper } = props;
  const t = useTranslations("Room");
  const r = useTranslations("Reading");
  const d = useTranslations("Discussion");
  const names = useReadingNames();
  const words = useReadingWords();

  const title = TITLE.exec(article)?.[1];
  const reading = arrange(title ? article.replace(TITLE, "") : article, "article", names);
  const lenses = lensesOf(reading);
  const heading = title ? inQuotes(title) : t("article");
  const asked = question || (article && heading) || "";
  const [first, second] = halves(asked || theme.name);
  const talk = { id: "diskusi", name: d(discussion.muted ? "heading_closed" : "heading") };
  // A closed room can still be read, when there is something in it.
  const toTalk = !discussion.muted ? t("join") : discussion.items.length > 0 && t("read_talk");
  const contents = article
    ? [
        { id: "h-art", name: t("article") },
        ...(lenses.length ? lenses.map(({ id, name }) => ({ id, name })) : reading.contents),
        ...(qa.length ? [{ id: "h-qa", name: t("objections") }] : []),
        talk,
      ]
    : [];

  const data: { reading: ReadingData; room: object } = {
    reading: {
      ref: `m/${room}`,
      url,
      title: asked || theme.name,
      heading: title && heading,
      saved: { name: asked || theme.name, payload: { section: r("kind.genz"), theme: theme.name, text: opening } },
      words,
    },
    room: {
      room,
      parts: [first, second],
      picture: themePicture(theme.slug, "siang", true),
      qr,
      words: { ask: t("poster_ask"), scan: t("poster_scan") },
    },
  };

  return (
    <>
      {asked ? (
        <section id="awal" className="muka-b muka-r" aria-labelledby="judul">
          <div className="isi-muka">
            {/* On paper, where the buttons are gone. */}
            <p className="cetak">dakwah-lens.id</p>
            <p className="asal">
              <ThemePicture slug={theme.slug} width={60} height={60} alt="" />
              <b className="rona2">{theme.name}</b> <span>{date}</span>
            </p>
          </div>
          <div className="papan-q">
            <h1 id="judul" className="gelar">
              {first} <b className="rona">{second}</b>
            </h1>
          </div>
          {lenses.length > 0 && (
            <>
              <div className="rak-l perlu-skrip" role="group" aria-label={t("lenses", { n: lenses.length })}>
                {lenses.map((lens, i) => (
                  <button key={lens.id} type="button" data-t={lens.question} aria-pressed={i === 0}>
                    <i className="bd" aria-hidden="true">
                      <LensPicture name={lens.picture} />
                    </i>
                    <span>{lens.name}</span>
                  </button>
                ))}
              </div>
              <p className="tanya-l" aria-live="polite">
                {lenses[0].question}
              </p>
            </>
          )}
          {toTalk && (
            <p>
              <a className="tombol" href="#diskusi">
                {toTalk}
              </a>
            </p>
          )}
          {article && (
            <p className="alat-baca">
              <a className="taut" id="ke-lensa" href="#h-art">
                {t("read")}
              </a>
            </p>
          )}
        </section>
      ) : (
        <section id="awal" className="muka-b muka-r tanpa-artikel" aria-labelledby="judul">
          <div className="isi-muka">
            <ThemePicture className="benda-besar" slug={theme.slug} width={260} height={260} alt="" />
            <h1 id="judul" className="gelar">
              {first} <b className="rona">{second}</b>
            </h1>
            <p className="tanya-l">{t(older ? "no_question_older" : "no_question")}</p>
            <p>
              <SkyLink className="tombol" href={`/briefings/${room}`}>
                {t("read")}
              </SkyLink>
            </p>
            {toTalk && (
              <p className="alat-baca">
                <a className="taut" href="#diskusi">
                  {toTalk}
                </a>
              </p>
            )}
          </div>
        </section>
      )}

      {article ? (
        <Sheet contents={contents} end={<SheetEnd pdf={pdf}>{r("ai")}</SheetEnd>}>
          <header className="kepala-a">
            <h2 className="gelar" id="h-art">
              {heading}
            </h2>
            <p className="alat-baca">
              <span className="lama-b">{r("minutes", { n: reading.minutes })}</span>
              <span className="putus" />
              <Tools pdf={pdf} />
              <Sizes />
            </p>
            {older && (
              <p className="jaga">
                {r.rich("older", { date, a: (chunks) => <SkyLink href="/briefings">{chunks}</SkyLink> })}
              </p>
            )}
          </header>
          <ReadingText reading={reading} names={names} name={heading} />
          {qa.length > 0 && (
            <section className="naskah bantah pisah" aria-labelledby="h-qa">
              <h2 id="h-qa">{t("objections")}</h2>
              {qa.map((pair, i) => (
                <div key={i} className="tj">
                  <p>
                    <strong>
                      <Line>{pair.question}</Line>
                    </strong>
                  </p>
                  <Passages pieces={passagesOf(pair.answer, "article")} />
                </div>
              ))}
            </section>
          )}
        </Sheet>
      ) : (
        <div className="bacaan tanpa-artikel">
          <div className="kolom-n" />
        </div>
      )}

      {!paper && (
        <>
          <section id="diskusi" className="diskusi-l" aria-labelledby="h-dis">
            <div className="kolom-d">
              <h2 className="gelar" id="h-dis">
                {talk.name}
              </h2>
              <WithMessages names={["Discussion"]}>
                <Discussion room={room} {...discussion} />
              </WithMessages>
            </div>
          </section>

          {question && (
            <>
              <div className="celah tipis" aria-hidden="true" />
              <section id="poster" className="poster perlu-skrip" aria-labelledby="h-pos">
                <div className="kertas-p">
                  <canvas
                    id="lembar-p"
                    width={1080}
                    height={1080}
                    role="img"
                    aria-label={t("poster_label", { question, address: `dakwah-lens.id/m/${room}` })}
                  />
                </div>
                <div className="isi-p">
                  <h2 className="gelar" id="h-pos">
                    {t("poster_title")}
                  </h2>
                  <p>{t("poster_body")}</p>
                  <p>
                    <button type="button" className="tombol" id="unduh-p">
                      {t("poster_download")}
                    </button>
                  </p>
                  <p className="alat-baca">
                    <button type="button" className="taut cetak-d" id="cetak-p">
                      {t("poster_print")}
                    </button>
                    <button type="button" className="taut bagi-d" id="bagi-p">
                      {t("poster_share")}
                    </button>
                  </p>
                </div>
              </section>
            </>
          )}

          <div className="celah tipis" aria-hidden="true" />
          <section id="lain-r" className="lain-r" aria-labelledby="h-lr">
            <h2 className="gelar" id="h-lr">
              {t("others")}
            </h2>
            {others.length > 0 && (
              <>
                <div className="deret">
                  <ul>
                    {others.map((o) => (
                      <li key={o.room}>
                        <SkyLink href={`/m/${o.room}`} draggable={false}>
                          <ThemePicture slug={o.theme.slug} width={190} height={190} alt="" draggable={false} />
                          <b>{o.question}</b>{" "}
                          <small>
                            <b>{o.theme.name}</b>, {o.date}, {t("comments", { n: o.comments })}
                            {o.last && ` (${t("last", { when: o.last })})`}
                          </small>
                        </SkyLink>
                      </li>
                    ))}
                  </ul>
                  <button type="button" className="arah kiri perlu-skrip" aria-label={t("previous")}>
                    <Arrow to="left" />
                  </button>
                  <button type="button" className="arah kanan perlu-skrip" aria-label={t("next")}>
                    <Arrow to="right" />
                  </button>
                </div>
                <p className="gelar tanya-r" aria-live="polite" />
                <p className="ket-r" />
                <p className="buka-r">
                  <SkyLink className="tombol" id="buka-r" href={`/m/${others[0].room}`}>
                    {t("open")}
                  </SkyLink>
                </p>
              </>
            )}
            <p className="alat-baca">
              <SkyLink className="taut" href="/discussions">
                {t("all")}
              </SkyLink>
              <SkyLink className="taut" href="/briefings">
                {t("week")}
              </SkyLink>
            </p>
          </section>
          <div className="celah darat-lagi" aria-hidden="true" />
        </>
      )}

      <ReadingMarks />
      {!paper && <RoomScript data={data} />}
    </>
  );
}
