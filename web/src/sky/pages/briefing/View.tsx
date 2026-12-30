import { Fragment, type CSSProperties, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";

import type { HubPart } from "@/lib/briefing-hub";
import { leadParagraph } from "@/lib/khutbah-kultum";
import { ArabicText } from "@/sky/ArabicText";
import { Arrow } from "@/sky/chrome/Marks";
import { KitabText } from "@/sky/pages/kitab/KitabText";
import { passagesOf } from "@/sky/reading/arrange";
import { shownNote } from "@/sky/reading/labels";
import { Sizes } from "@/sky/reading/ReadingParts";
import { Line, Passages } from "@/sky/reading/ReadingText";
import { sourceForEye } from "@/sky/source-name";
import { halves } from "@/sky/reading/title";
import { SkyLink } from "@/sky/SkyLink";
import { SkyPicture, ThemePicture } from "@/sky/SkyPicture";
import { Title } from "@/sky/Title";

import { BriefingScript } from "./BriefingScript";
import type { BriefingProps, Piece, WaitingProps } from "./data";
import { Numbers, numbersData } from "./Numbers";
import type { Chapters, Evidence, Point, Theme } from "./text";

import "@/sky/styles/alat.css";
import "@/sky/styles/buku.css";
import "@/sky/styles/bagian.css";
import "@/sky/styles/grafik.css";
import "./briefing.css";

const variables = (values: Record<string, string | number>) => values as CSSProperties;

/** The materials in the order of the line, with their drawing (engine/ikon.js) and their name on /briefings. */
const KINDS: Partial<Record<Piece["part"], [drawing: string, name: Exclude<HubPart, "flyer">]>> = {
  khutbah: ["khutbah", "khutbah"],
  kultum: ["kultum", "kultum"],
  kajian: ["kajian", "kajian"],
  kisah: ["kisah", "kisah"],
  home: ["rumah", "home"],
  content: ["video", "content"],
  genz: ["kampus", "genz"],
  action: ["aksi", "action"],
};

/** After "Bidayatul Hidayah — " stands the Arabic title of a chapter: too long for a link. */
const arabicTitle = (source: string) => /\s+[—–]\s+(.*\p{Script=Arabic}.*)$/u.exec(source);
const shortSource = (source: string, locale: string) =>
  sourceForEye(source.slice(0, arabicTitle(source)?.index) || source, locale);

/** A list whose every point opens with its title in bold; in any other the bold words are part of a sentence. */
const titled = (list: string) => (list.match(/^[-*] .*/gm) ?? []).every((point) => /^. \*\*/.test(point));

const Text = ({ children }: { children: string }) => <Passages pieces={passagesOf(children, "article")} />;

export function BriefingView(props: BriefingProps | WaitingProps) {
  return "waiting" in props ? <Waiting {...props.waiting} /> : <Whole {...props} />;
}

function Waiting({ theme, group }: WaitingProps["waiting"]) {
  const t = useTranslations("Briefing");
  return (
    <>
      <section id="awal" className="belum" aria-labelledby="judul">
        <ThemePicture className="benda-tema" slug={theme} width={600} height={600} alt="" loading="eager" />
        <h1 className="gelar" id="judul">
          {t("brief_awaiting_title", { group })}
        </h1>
        <p>{t("brief_awaiting_body")}</p>
        <p>
          <SkyLink className="tombol" href="/briefings">
            {t("b_all")}
          </SkyLink>
        </p>
      </section>
      <BriefingScript />
    </>
  );
}

function Whole(props: BriefingProps) {
  const { briefing, theme, name, period, date, made, minutes, older, url, onlyIndonesian, chapters, numbers } = props;
  const { weeks, weeksInRow, posts, references, pieces, flyers, poster, others } = props;
  const t = useTranslations("Briefing");
  const r = useTranslations("Reading");
  const [first, second] = halves(name);
  const { summary, themes, points, daleel } = chapters;
  const more = chapters.others.map((chapter, i) => ({ ...chapter, id: `bagian-${i + 1}` }));

  const contents: [id: string, name: string][] = [
    ...(summary ? ([["ringkasan", t("b_ringkasan")]] as [string, string][]) : []),
    ...(numbers || chapters.numbers ? ([["angka", t("b_angka")]] as [string, string][]) : []),
    ...(themes ? ([["tema", t("b_tema")]] as [string, string][]) : []),
    ...more.filter((c) => c.title).map((c): [string, string] => [c.id, c.title]),
    ...(points ? ([["poin", t("b_poin")]] as [string, string][]) : []),
    ...(daleel || references.length ? ([["dalil", t("b_dalil")]] as [string, string][]) : []),
    ...(pieces.length ? ([["bahan", t("b_bahan")]] as [string, string][]) : []),
  ];
  const quoted = daleel?.evidence.filter((e) => e.quote) ?? [];

  return (
    <>
      <section id="awal" aria-labelledby="judul">
        <header className="kepala-p">
          <ThemePicture className="benda-tema" slug={theme} width={600} height={600} alt="" loading="eager" />
          <div>
            <h1 className="gelar" id="judul">
              {first} {first ? <b className="rona">{second}</b> : second}
            </h1>
            <p className="masa">
              <span>{period}</span>
              <span className="menit">{t("brief_reading_time", { minutes })}</span>
              <span className="alat-baca perlu-skrip">
                <button type="button" className="taut" data-simpan="" aria-pressed="false">
                  {r("save")}
                </button>
                <button type="button" className="taut" data-bagi="">
                  {r("share")}
                </button>
              </span>
              <Sizes />
              <span className="ukuran sr" role="status" />
            </p>
          </div>
        </header>
        <nav className="garis-isi" aria-label={t("b_contents")} data-samping={t("b_contents_side")}>
          <ol style={variables({ "--n": contents.length, "--n2": Math.ceil(contents.length / 2) })}>
            {contents.map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`}>
                  <span>{label}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
        {older && (
          <p className="lama">
            {r.rich("older", {
              date,
              a: (words) => <SkyLink href="/briefings">{words}</SkyLink>,
            })}
          </p>
        )}
        {onlyIndonesian && (
          <p className="lama" role="note">
            <b>{t("brief_lang_fallback_title")}</b> {t("brief_lang_fallback_body")}
          </p>
        )}
        {summary && (
          <section className="ringkasan" id="ringkasan" aria-labelledby="h-ringkasan">
            <h2 className="gelar" id="h-ringkasan">
              {t("b_ringkasan")}
            </h2>
            <div className="teks" lang="id">
              <Text>{withNumbers(summary)}</Text>
            </div>
          </section>
        )}
      </section>

      {numbers ? (
        <Chapter id="angka" className="numerik" name={t("b_angka")}>
          <Numbers numbers={numbers} weeks={weeks} inRow={weeksInRow} posts={posts}>
            {chapters.numbers && (
              <details className="versi">
                <summary>{t("b_text_version")}</summary>
                <div className="teks" lang="id">
                  <Text>{chapters.numbers}</Text>
                </div>
              </details>
            )}
          </Numbers>
        </Chapter>
      ) : (
        chapters.numbers && (
          <Chapter id="angka" className="numerik" name={t("b_angka")}>
            <div className="teks" lang="id">
              <Text>{chapters.numbers}</Text>
            </div>
          </Chapter>
        )
      )}

      {themes && (
        <Chapter id="tema" className="peta" name={t("b_tema")}>
          <Themes {...themes} />
        </Chapter>
      )}

      {more.map(({ id, title, text }) => (
        <Chapter key={id} id={id} className="lain-b" name={title}>
          <div className="teks" lang="id">
            <Text>{text}</Text>
          </div>
        </Chapter>
      ))}

      {points && (
        <Chapter id="poin" className="poin" name={t("b_poin")}>
          {"points" in points ? (
            <Points points={points.points} evidence={quoted.map((e) => e.source)} />
          ) : (
            <div className={titled(points.list) ? "teks daftar-poin berjudul" : "teks daftar-poin"} lang="id">
              <Text>{points.list}</Text>
            </div>
          )}
        </Chapter>
      )}

      {(daleel || references.length > 0) && (
        <Chapter id="dalil" className="dalil baca" name={t("b_dalil")}>
          {quoted.length > 2 && <EvidenceBook items={quoted} />}
          <References
            references={references}
            evidence={quoted.length > 2 ? (daleel?.evidence ?? []).filter((e) => !e.quote) : (daleel?.evidence ?? [])}
          />
          {daleel?.rest && (
            <div className="catatan" lang="id">
              <Text>{shownNote(daleel.rest)}</Text>
            </div>
          )}
        </Chapter>
      )}

      {pieces.length > 0 && (
        <Chapter id="bahan" className="siap-pakai" name={t("b_bahan")}>
          <Materials {...{ briefing, theme, older, pieces, flyers, poster }} lead={chapters.materials} />
        </Chapter>
      )}

      {/* Every briefing says it, in its own words under its evidences or in ours. */}
      {!/\bAI\b/.test(daleel?.rest ?? "") && <p className="catatan">{r("ai")}</p>}
      <p className="kecil dibuat">
        {t("b_made", { date: made })}
        <span className="perlu-skrip">
          <button type="button" id="salin-l" data-tersalin={t("brief_share_copied")} data-gagal={r("not_copied")}>
            {t("brief_share_copy_link")}
          </button>
          <button type="button" id="salin-p" data-tersalin={t("brief_share_copied")} data-gagal={r("not_copied")}>
            {t("brief_share_copy_markdown")}
          </button>
          <button type="button" id="cetak-p">
            {r("print")}
          </button>
        </span>
      </p>

      <Chapter id="briefing-lain" className="lainnya" name={t("brief_nav_title")}>
        {others.peers.length > 0 && (
          <ul className="serupa">
            {others.peers.map((peer) => (
              <li key={peer.href}>
                <SkyLink href={peer.href} title={peer.group} lang="id">
                  <ThemePicture slug={peer.slug} width={640} height={640} alt="" />
                  <b>{peer.name}</b>
                </SkyLink>
              </li>
            ))}
          </ul>
        )}
        <p className="deret-t">
          <SkyLink className="tombol" href="/briefings">
            {t("brief_nav_view_all")}
          </SkyLink>
          {others.previous && (
            <SkyLink className="tombol putih" href={others.previous.href} rel="prev">
              {t("brief_nav_previous_edition")}, {others.previous.date}
            </SkyLink>
          )}
          {others.next && (
            <SkyLink className="tombol putih" href={others.next.href} rel="next">
              {t("brief_nav_next_edition")}, {others.next.date}
            </SkyLink>
          )}
        </p>
      </Chapter>

      <BriefingScript
        data={{
          briefing,
          sizes: [r("size_1"), r("size_2"), r("size_3"), r("size_4"), r("size_5")],
          numbers: numbersData(props),
          share: { title: name, text: t("b_share_text", { name, period }), url },
          keep: {
            ref: `briefings/${briefing}`,
            saved: {
              name,
              payload: { section: "Briefing", theme: period, text: leadParagraph(summary ?? "", { max: 260 }) ?? "" },
            },
            words: { save: r("save"), saved: r("saved"), putBack: r("put_back"), cantSave: r("cant_save") },
          },
        }}
      />
    </>
  );
}

/** Every chapter stands in the open sky with some air before it. */
function Chapter({
  id,
  name,
  className,
  children,
}: {
  id: string;
  name: string;
  className: string;
  children: ReactNode;
}) {
  return (
    <>
      <div className="jeda" aria-hidden="true" />
      <section className={className} id={id} aria-labelledby={name ? `h-${id}` : undefined}>
        {name && (
          <h2 className="gelar" id={`h-${id}`}>
            {name}
          </h2>
        )}
        {children}
      </section>
    </>
  );
}

/** Numbers with their unit stand out in the summary (owner 2026-11-25): bold in the markdown, unless they are already. */
const NUMBER =
  /(\*\*[^*\n]+\*\*)|(\d+(?:[.,]\d+)*\s?(?:%|persen\b|poin(?:\s+persentase)?\b|unggahan\b|postingan\b|posts?\b|percentage points?\b|points?\b))/gi;
const withNumbers = (text: string) => text.replace(NUMBER, (_, bold, number) => bold ?? `**${number}**`);

/** What the news have in common, told on the map: a town's light, a line down to its name, and the text of the theme. */
function Themes({ lead, themes }: NonNullable<Chapters["themes"]>) {
  const t = useTranslations("Briefing");
  const withTowns = themes.filter((theme) => theme.towns.length);
  const map = withTowns.length > 1 && withTowns.reduce((n, theme) => n + theme.towns.length, 0) > 2;
  const names = (theme: Theme) => theme.towns.slice(0, 4);
  return (
    <>
      {lead && (
        <div className="teks" lang="id">
          <Text>{lead}</Text>
        </div>
      )}
      <div className={map ? "papan-t" : "papan-t tanpa-peta"}>
        {map && (
          <div className="nus">
            <img src="/langit/nusantara.webp" width={1400} height={533} alt="" loading="lazy" />
            <svg className="garis-kota" aria-hidden="true" />
          </div>
        )}
        <div className="tiga-kabar" lang="id">
          {themes.map((theme, i) => {
            const about = map && !theme.towns.length && i === themes.length - 1;
            const list = about ? withTowns : names(theme);
            return (
              <article key={i} className={i === 0 ? "kabar-tema kini" : "kabar-tema"}>
                <h3 className="gelar">
                  <Title>{theme.title}</Title>
                </h3>
                {map && list.length > 0 && (
                  <ul style={variables({ "--n": list.length })}>
                    {about
                      ? withTowns.map((other) => (
                          <li key={other.title}>
                            <button type="button" data-ke={themes.indexOf(other)}>
                              <b>{other.title}</b>{" "}
                              {names(other)
                                .map((town) => town.name)
                                .join(", ")}
                            </button>
                          </li>
                        ))
                      : names(theme).map((town) => (
                          <li key={town.name} data-x={town.x} data-y={town.y}>
                            <b>{town.name}</b>
                          </li>
                        ))}
                  </ul>
                )}
                <div className="teks">
                  <Text>{theme.text}</Text>
                  {themes[i + 1] && (
                    <button type="button" className="lanjut-t perlu-skrip" data-ke={i + 1}>
                      <small>{t("b_next")}</small> {themes[i + 1].title}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
        {themes.length > 1 && (
          <>
            <button type="button" className="arah kiri" id="t-kiri" aria-label={t("b_theme_previous")}>
              <Arrow to="left" />
            </button>
            <button type="button" className="arah kanan" id="t-kanan" aria-label={t("b_theme_next")}>
              <Arrow to="right" />
            </button>
          </>
        )}
      </div>
    </>
  );
}

/** The points as drawings on one line; under it the one that was chosen: what is the matter, and what one can do. */
function Points({ points, evidence }: { points: Point[]; evidence: string[] }) {
  const locale = useLocale();
  return (
    <div lang="id">
      <div className="enam">
        <svg className="lintas" aria-hidden="true">
          <path className="garis" />
          <g className="ikon" />
        </svg>
        <ul className="pilih-enam perlu-skrip">
          {points.map((point, i) => (
            <li key={i}>
              <button type="button" data-g={point.drawing} aria-pressed={i === 0} aria-controls={`poin-${i + 1}`}>
                <span>{point.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="isi-poin">
        {points.map((point, i) => (
          <article key={i} id={`poin-${i + 1}`} className={i === 0 ? "p1 kini" : "p1"}>
            <p className="masalah">
              <Line>{point.problem}</Line>
            </p>
            <p className="aksi gelar">
              <Line>{point.action}</Line>
            </p>
            {point.daleel.length > 0 && (
              <p>
                {point.daleel.map((source) => {
                  const page = evidence.indexOf(source);
                  return (
                    <SkyLink
                      key={source}
                      className="ke-dalil"
                      href={`/kitab?q=${encodeURIComponent(source)}`}
                      rel="nofollow"
                      data-d={page < 0 ? undefined : page}
                    >
                      <SkyPicture name="kitab" width={600} height={600} alt="" />
                      {shortSource(source, locale)}
                    </SkyLink>
                  );
                })}
              </p>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}

/** The evidences in a book whose pages turn: the words on the left, what they are there for on the right. */
function EvidenceBook({ items }: { items: Evidence[] }) {
  const t = useTranslations("Sky");
  const locale = useLocale();
  return (
    <>
      <div className="buku" data-berikut={t("daleel_next")} data-sebelum={t("daleel_previous")}>
        <div className="kulit" aria-hidden="true" />
        <div className="terbuka" lang="id">
          <div className="hal kiri" />
          <div className="hal kanan" />
        </div>
        <div className="lembar" hidden aria-hidden="true">
          <div />
          <div />
        </div>
        <button type="button" className="arah kiri" aria-label={t("daleel_previous")}>
          <Arrow to="left" />
        </button>
        <button type="button" className="arah kanan" aria-label={t("daleel_next")}>
          <Arrow to="right" />
        </button>
      </div>
      <ol className="sumber-dalil" lang="id">
        {items.map(({ source, arabic, quote, note }) => (
          <li key={source}>
            <h3>
              <Line>{sourceForEye(source, locale)}</Line>
            </h3>
            {arabic && <ArabicText>{arabic}</ArabicText>}
            <blockquote>
              <Line>{quote}</Line>
            </blockquote>
            <p>
              <Line>{note}</Line>
            </p>
          </li>
        ))}
      </ol>
    </>
  );
}

/** Every passage the briefing was written from, whole: Arabic, translation, what a kitab says of its strength, and the way
 *  to its place in the kitab. One opens at a time. */
function References({
  references,
  evidence,
}: Pick<BriefingProps, "references"> & { evidence: { source: string; note: string }[] }) {
  const t = useTranslations("Briefing");
  const k = useTranslations("Kitab");
  const locale = useLocale();
  // Named in the text, but not among the passages kept with the briefing.
  const alone = evidence
    .filter((e) => !references.some((ref) => ref.source === e.source))
    .map(
      (e) =>
        ({
          ...e,
          grade: null,
          arabic: "",
          translation: "",
          language: "id",
          other: "",
          markdown: false,
          about: "",
        }) as const,
    );
  const all = [...references, ...alone];
  if (!all.length) return null;
  return (
    <div className="rujukan">
      <h3 id="h-rujukan">{t("b_references", { count: all.length })}</h3>
      <ul>
        {all.map((ref) => (
          <li key={ref.source}>
            <details name="rujukan">
              <summary>
                <span lang="id">{shortSource(ref.source, locale)}</span>
                {ref.about && <small lang={ref.language}>{ref.about}</small>}
              </summary>
              <div>
                {!!arabicTitle(ref.source)?.index && (
                  <p className="bab-k">
                    <ArabicText as="span">{arabicTitle(ref.source)![1]}</ArabicText>
                  </p>
                )}
                {ref.note && (
                  <div className="ket-d" lang="id">
                    <Text>{ref.note}</Text>
                  </div>
                )}
                {ref.arabic && <ArabicText>{ref.arabic}</ArabicText>}
                {ref.translation && (
                  <KitabText markdown={ref.markdown} lang={ref.language}>
                    {ref.translation}
                  </KitabText>
                )}
                {ref.grade && <p className="derajat">{k(`grade_${ref.grade}`)}</p>}
                {ref.other && (
                  <details className="lain-bahasa">
                    <summary>
                      {t(locale === "en" ? "exec_daleel_translation_id_label" : "exec_daleel_translation_en_label")}
                    </summary>
                    <KitabText markdown={ref.markdown} lang={locale === "en" ? "id" : "en"}>
                      {ref.other}
                    </KitabText>
                  </details>
                )}
                <p>
                  <SkyLink className="ke-kitab" href={`/kitab?q=${encodeURIComponent(ref.source)}`} rel="nofollow">
                    {t("b_in_kitab")}
                  </SkyLink>
                </p>
              </div>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Materials({
  briefing,
  theme,
  older,
  lead,
  pieces,
  flyers,
  poster,
}: Pick<BriefingProps, "briefing" | "theme" | "older" | "pieces" | "flyers" | "poster"> & { lead: string | null }) {
  const t = useTranslations("Briefing");
  const onLine = pieces.filter((p) => KINDS[p.part]);
  const articles = pieces.filter((p) => !KINDS[p.part]);
  const room = pieces.find((p) => p.part === "genz");
  return (
    <>
      {lead && (
        <div className="teks" lang="id">
          <Text>{lead}</Text>
        </div>
      )}
      {onLine.length > 0 && (
        <div className="enam sembilan">
          <svg className="lintas" aria-hidden="true">
            <path className="garis" />
            <g className="ikon" />
          </svg>
          <ul className="pilih-enam">
            {onLine.map((piece) => {
              const [drawing, name] = KINDS[piece.part]!;
              return (
                <li key={piece.part}>
                  <SkyLink href={piece.href} data-g={drawing}>
                    <span>{t(`hub_kind_${name}`)}</span>
                    <em lang="id">{piece.title}</em>
                  </SkyLink>
                </li>
              );
            })}
            {flyers.length > 0 && (
              <li>
                <a href="#flyer" data-g="flyer">
                  <span>{t("hub_kind_flyer")}</span>
                  <em>{t("b_flyers_count", { count: flyers.length })}</em>
                </a>
              </li>
            )}
          </ul>
        </div>
      )}
      {onLine.length > 0 && (
        <p className="judul-b perlu-skrip" aria-live="polite" lang="id">
          <SkyLink className="lanjut-t" id="judul-b" href={onLine[0].href}>
            {onLine[0].title}
          </SkyLink>
        </p>
      )}
      {articles.length > 0 && (
        <ol className="artikel-b" lang="id">
          {articles.map((piece) => (
            <li key={piece.part}>
              <SkyLink href={piece.href}>
                <Title>{piece.title}</Title>
              </SkyLink>
            </li>
          ))}
        </ol>
      )}
      <p className="deret-t">
        {onLine.length > 0 && !older && (
          <SkyLink className="tombol" id="buka-b" href={onLine[0].href}>
            {t("b_open_materials")}
          </SkyLink>
        )}
        {room && (
          <SkyLink className="tombol putih" href={room.href}>
            {t("b_join")}
          </SkyLink>
        )}
        {articles.length > 0 && (
          <SkyLink className="tombol putih" href={`/m/${briefing}`}>
            {t("b_join")}
          </SkyLink>
        )}
      </p>
      {flyers.length > 0 && (
        <div className="flyer-p" id="flyer">
          <h3>{t("b_flyers")}</h3>
          <ul style={variables({ "--n": flyers.length })}>
            {flyers.map((flyer) => (
              <li key={flyer.full}>
                <a
                  href={flyer.full}
                  data-nama={flyer.name}
                  data-file={flyer.file}
                  data-teks={flyer.text.join("\n\n")}
                  aria-label={`${flyer.name}. ${flyer.kind}`}
                >
                  <span className="kertas" lang="id" aria-hidden="true">
                    {flyer.name}
                  </span>
                  <img src={flyer.small} alt="" width={540} height={540} loading="lazy" decoding="async" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
      {poster && (
        <p className="poster-p">
          {t("b_poster")}{" "}
          <a href={poster.picture} data-nama={t("b_poster")} data-file={`${poster.file}.png`} data-tegak="">
            {t("b_poster_picture")}
          </a>{" "}
          <a href={poster.pdf} download={`${poster.file}.pdf`}>
            PDF
          </a>
        </p>
      )}
      {(flyers.length > 0 || poster) && (
        <dialog className="lihat" id="lihat" aria-labelledby="l-judul">
          <div className="l-isi">
            <div className="l-gb">
              <img id="l-gb" width={1080} height={1080} alt="" />
              <p className="kertas" lang="id" aria-hidden="true" />
            </div>
            <div className="l-ket">
              <h2 className="gelar" id="l-judul" />
              <p>
                <a className="tombol" id="l-unduh" href={flyers[0]?.full ?? poster?.picture}>
                  {t("brief_download")}
                </a>
                <button type="button" className="tombol putih bagi-d" id="l-bagi">
                  {t("brief_share")}
                </button>
              </p>
            </div>
          </div>
          <button type="button" className="tutup-l" aria-label={t("brief_flyer_close")}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 5 19 19M19 5 5 19" />
            </svg>
          </button>
        </dialog>
      )}
    </>
  );
}
