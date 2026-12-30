import type { CSSProperties, ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";

import { ATLAS_ROOMS_URL, ATLAS_URL } from "@/lib/atlas";
import { KOSAKATA_TOKENS, KOSAKATA_TOP, wordVoice } from "@/lib/belajar";
import { address } from "@/sky/address";
import { ArabicText } from "@/sky/ArabicText";
import { SocialLogos } from "@/sky/chrome/SocialLogos";
import { SkyLink } from "@/sky/SkyLink";
import { themeObject, themePicture } from "@/sky/themes";
import { Title } from "@/sky/Title";

import { fridayOf, type HomeKhutbah, type HomeVideo } from "./data";
import { HomeScript } from "./HomeScript";

import "./home.css";

/** One city through time and four buildings; each opens the atlas right there. The pictures are taken from the atlas. */
const ROOMS = [
  { id: "haram", at: "ruang-haram" },
  { id: "qibli", at: "ruang-qibli" },
  { id: "baghdad", at: "baghdad-3d" },
  { id: "kordoba", at: "ruang-kordoba" },
  { id: "kapal", at: "ruang-kapal" },
] as const;

/** Five occasions for a du'a, each a glass lantern: its topic, its colour, and where it hangs on the string
 *  (from the left, below the string's top, length of its wire; then the same on a phone). */
const LANTERNS = [
  { topic: "ampunan", picture: "hijau", light: "#2fe0b0", at: ["12%", 35.3, 34], phone: ["17%", 29.8, 18] },
  { topic: "waktu-sulit", picture: "biru", light: "#7fb0ff", at: ["31%", 61.3, 64], phone: ["50%", 45, 44] },
  { topic: "sakit-syifa", picture: "mawar", light: "#ff8fa6", at: ["50%", 70, 28], phone: ["83%", 29.8, 18] },
  { topic: "rezeki", picture: "kuning", light: "#ffc54a", at: ["69%", 61.3, 70], phone: ["30%", 39.4, 22] },
  { topic: "keluarga-anak", picture: "ungu", light: "#d3a0ff", at: ["88%", 35.3, 38], phone: ["70%", 39.4, 40] },
] as const;

/** Where a visitor of this page is counted as coming from (belajar/src/components/visits/visit-count.ts, HERO_UTM). */
const TAG = "utm_source=dakwah-lens&utm_medium=hero";

const number = (n: number, locale: string) => n.toLocaleString(locale === "en" ? "en-GB" : "id-ID");

const nowrap = { u: (words: ReactNode) => <span className="u">{words}</span> };

export function HomeView({
  videos,
  khutbah,
  thisWeek,
  kitabCount,
  donationsOpen,
}: {
  /** The newest of the channel, at most three; none when YouTube can't be reached. */
  videos: HomeVideo[];
  /** Of the newest edition, at most five; none when there is no edition to show. */
  khutbah: HomeKhutbah[];
  thisWeek: boolean;
  kitabCount: number;
  donationsOpen: boolean;
}) {
  const t = useTranslations("Home");
  const tOld = useTranslations("Landing");
  const tNav = useTranslations("Nav");
  const tSky = useTranslations("Sky");
  const tDaleel = useTranslations("Daleel");
  const tDonate = useTranslations("Donate");
  const locale = useLocale();
  const thin = { i: (words: ReactNode) => <i>{words}</i> };
  const parts = [
    { key: "atlas", href: ATLAS_URL, name: tNav("atlas") },
    { key: "video", href: "/media/video", name: tNav("video") },
    { key: "belajar", href: `/belajar/${locale}`, name: tNav("belajar") },
    { key: "bahan", href: "/briefings", name: tNav("dakwah_kit") },
    { key: "kitab", href: "/kitab", name: tNav("kitab_doa") },
  ] as const;
  const [main, ...others] = khutbah;
  // "Jumat ini" is another Friday for who reads it on a Wednesday or on a Saturday: it says which one.
  const friday = main && fridayOf(main);
  const khutbahFor = friday
    ? t("khutbah_for", {
        date: friday.toLocaleDateString(locale === "en" ? "en-GB" : "id-ID", { day: "numeric", month: "long", timeZone: "UTC" }),
      })
    : t("khutbah_newest");
  // The ring always has three screens: with one or two videos they come round again.
  const films = videos.length ? [0, 1, 2].map((i) => videos[i % videos.length]) : [];

  return (
    <>
      <section id="awal" aria-labelledby="judul">
        <h1 id="judul" className="sr">
          {t("title")}
        </h1>
        <p className="ini-apa">
          <span>{t.rich("what", nowrap)}</span> <span>{tSky("free")}</span>
        </p>
        <canvas className="darat" aria-hidden="true" />
        {/* What moves can be stopped first: before the ring in the keyboard's order, in the corner to the eye. */}
        <div className="waktu-c">
          <span aria-hidden="true" />
          <button type="button" aria-label={t("pause")}>
            <svg className="jeda" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M3 1h3.4v14H3zM9.6 1H13v14H9.6z" />
            </svg>
            <svg className="lanjutkan" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M3 .8 14.4 8 3 15.2z" />
            </svg>
          </button>
        </div>
        <button type="button" className="suara-c" aria-label={t("sound_on")} title={t("sound_on")}>
          <svg viewBox="0 0 28 28" aria-hidden="true">
            <path
              className="c"
              d="M4.2 10.4h4.3l6-5a.6.6 0 0 1 1 .5v16.2a.6.6 0 0 1-1 .5l-6-5H4.2a1 1 0 0 1-1-1v-5.2a1 1 0 0 1 1-1z"
            />
            <path className="k" d="M5 11.9h4.1l4.8-4" />
            <path className="x" d="m19.4 11.2 5.6 5.6m0-5.6-5.6 5.6" />
            <path className="g" d="M19 10.6a5 5 0 0 1 0 6.8" />
            <path className="g dua" d="M22 7.6a9.2 9.2 0 0 1 0 12.8" />
          </svg>
        </button>
        <nav className="cincin" aria-label={tSky("parts")} data-zone="doors">
          <span className="takar" aria-hidden="true" />
          <span className="takar s" style={{ width: "var(--s)", height: "var(--s)" }} aria-hidden="true" />
          <ul className="lima">
            {parts.map(({ key, href, name }) => (
              <li key={key} data-bagian={key}>
                <SkyLink
                  href={href}
                  className={key === "atlas" ? "depan" : undefined}
                  aria-label={name}
                  style={
                    key === "video" && films.length
                      ? ({ "--sampul": `url(${films[0].small})` } as CSSProperties)
                      : undefined
                  }
                >
                  {(key === "atlas" || key === "kitab") && <span className="diam" />}
                  <b>{tSky.rich(`part.${key}`, thin)}</b>
                </SkyLink>
              </li>
            ))}
          </ul>
        </nav>
        <ArrowButton side="kiri" label={t("previous")} d="M30 9.5 17 24l13 14.5" shine="M29.4 8.8 17 22.6" />
        <ArrowButton side="kanan" label={t("next")} d="M18 9.5 31 24 18 38.5" shine="M18.6 8.8 31 22.6" />
        <p className="kabar" aria-hidden="true" />
        <div className="papar" data-zone="doors">
          <article data-bagian="atlas" className="kini masa">
            <h2>{tNav("atlas")}</h2>
            <p className="tahun" aria-hidden="true">
              <b>
                <Digits>1240</Digits>&nbsp;M
              </b>
              <s>·</s>
              <span>
                <Digits>637–638</Digits> H
              </span>
            </p>
            <a className="tombol" href={ATLAS_URL}>
              {t("atlas_open")}
            </a>
          </article>
          <article data-bagian="video">
            <h2>{tNav("video")}</h2>
            {films.length ? (
              <>
                <p className="judul3" lang="id">
                  {films.map((v, i) => (
                    <span key={i} className={i ? undefined : "kini"}>
                      {v.title}
                    </span>
                  ))}
                </p>
                <SkyLink
                  className="tombol"
                  href={films[0].href}
                  aria-label={t("watch_this", { title: films[0].title })}
                >
                  {t("watch_now")}
                </SkyLink>
              </>
            ) : (
              <>
                <p>{tOld("door_video")}</p>
                <SkyLink className="tombol" href="/media/video">
                  {tOld("videos_all")}
                </SkyLink>
              </>
            )}
          </article>
          <article data-bagian="belajar">
            <h2>{t.rich("belajar_name", nowrap)}</h2>
            <p>{t.rich("belajar_line", nowrap)}</p>
            <a className="tombol" href={`/belajar/${locale}`}>
              {t("belajar_start")}
            </a>
          </article>
          <article data-bagian="bahan">
            <h2>{tNav("dakwah_kit")}</h2>
            {main ? (
              <>
                <p>
                  {khutbahFor}
                  <b className="judul-dalam" lang="id">
                    {main.title}
                  </b>
                </p>
                <SkyLink className="tombol" href={main.href}>
                  {t("khutbah_read")}
                </SkyLink>
              </>
            ) : (
              <>
                <p>{tOld("door_kit")}</p>
                <SkyLink className="tombol" href="/briefings">
                  {t("kit_open")}
                </SkyLink>
              </>
            )}
          </article>
          <article data-bagian="kitab">
            <h2>{tNav("kitab_doa")}</h2>
            <p className="cari-k">
              <span className="sr">{t("kitab_found_said", { kitab: number(kitabCount, locale) })}</span>
              <span className="ck a" aria-hidden="true">
                {t("kitab_typing", { kitab: number(kitabCount, locale) })}{" "}
                <span className="ck-k">
                  <b>{t("kitab_word")}</b>
                  <i />
                </span>
              </span>
              <span className="ck b" aria-hidden="true">
                <b className="judul-dalam">{t("kitab_found")}</b>
                <small>Sahih Muslim 223</small>
              </span>
            </p>
            {/* By its number, which is a free look-up and finds exactly what the ring has just shown. */}
            <SkyLink className="tombol" href="/kitab?q=Sahih+Muslim+223">
              {t("kitab_search")}
            </SkyLink>
          </article>
        </div>
        <SocialLogos as="nav" label={t("accounts")} />
      </section>

      <div className="lanjutan">
        <Gap after="satu" />

        {videos.length > 0 && (
          <>
            <section id="video" data-bagian="video" className="tepi" aria-labelledby="h-video">
              <Film video={videos[0]} place="utama" />
              <div className="ket">
                <h2 className="h" id="h-video">
                  {t("newest", { count: videos.length })}
                </h2>
                <p className="terbaru" lang="id">
                  {t("newest_one")}
                  <b className="judul-dalam">
                    <Title>{videos[0].title}</Title>
                  </b>
                </p>
                <p className="deret">
                  <SkyLink className="tombol" href={videos[0].href}>
                    {t("watch_it")}
                  </SkyLink>
                  <SkyLink className="taut" href="/media/video">
                    {tOld("videos_all")}
                  </SkyLink>
                </p>
              </div>
              {videos[1] && <Film video={videos[1]} place="dua" />}
              {videos[2] && <Film video={videos[2]} place="tiga" />}
            </section>
            <Gap after="video" />
          </>
        )}

        <section id="ruang" data-bagian="atlas" className="tepi" aria-labelledby="h-ruang">
          <h2 className="h" id="h-ruang">
            {tOld("atlas_rooms_title")}
          </h2>
          <ul className="pintu-lima">
            {ROOMS.map(({ id, at }) => (
              <li key={id} className={id === "baghdad" ? "kota" : undefined}>
                <a href={`${ATLAS_URL}#${at}`}>
                  <span className="bingkai">
                    <img
                      src={`/atlas-globe/${id}.webp`}
                      width={id === "baghdad" ? 1400 : 880}
                      height={id === "baghdad" ? 672 : 660}
                      alt=""
                      loading="lazy"
                    />
                  </span>
                  <b>
                    <Title>{tOld(`atlas_door_${id}`)}</Title>
                  </b>
                  <small>{tOld(`atlas_door_${id}_when`)}</small>
                </a>
              </li>
            ))}
          </ul>
          <p className="deret">
            <a className="tombol" href={ATLAS_URL}>
              {t("atlas_open")}
            </a>
            <a className="taut" href={ATLAS_ROOMS_URL}>
              {tOld("atlas_rooms_all")}
            </a>
          </p>
        </section>
        <Gap after="ruang" />

        {main && (
          <section id="khutbah" data-bagian="bahan" className="tepi" aria-labelledby="h-khutbah">
            <div className="kiri">
              <p className="pembuka">{khutbahFor}</p>
              <h2 className="h judul-dalam" id="h-khutbah" lang="id">
                <Title>{main.title}</Title>
              </h2>
              <p className="deret">
                <SkyLink className="tombol" href={main.href}>
                  {t("khutbah_read")}
                </SkyLink>
                <SkyLink className="taut" href="/briefings">
                  {t(thisWeek ? "kit_other" : "kit_other_newest")}
                </SkyLink>
              </p>
            </div>
            <div className="gulungan" aria-hidden="true" />
          </section>
        )}

        {others.length > 0 && (
          <section id="tema" data-bagian="bahan" className="tepi" aria-labelledby="h-tema">
            <h2 id="h-tema">{t(thisWeek ? "busy" : "busy_newest")}</h2>
            <ul className={others.length < 4 ? "sedikit" : undefined}>
              {others.map((k) => (
                <li key={k.href}>
                  <SkyLink href={k.briefing}>
                    <ThemeObject slug={k.slug} />
                    <b lang="id">
                      <Title>{k.theme}</Title>
                    </b>
                  </SkyLink>
                </li>
              ))}
            </ul>
            <p className="deret">
              <SkyLink className="tombol" href="/radar">
                {t("statistics")}
              </SkyLink>
            </p>
          </section>
        )}
        <Gap after="tema" />

        <section id="belajar" data-bagian="belajar" className="tepi" aria-labelledby="h-belajar">
          <h2 className="h" id="h-belajar">
            {t.rich("words_title", nowrap)}
          </h2>
          <ol className="bintang" dir="rtl">
            {KOSAKATA_TOP.map((w) => (
              <li key={w.ar}>
                <button type="button" aria-expanded="false">
                  <ArabicText as="span">{w.ar}</ArabicText>
                  <i dir="ltr">{w[locale === "en" ? "en" : "id"].replace(/ \(.*\)$/, "")}</i>
                </button>
              </li>
            ))}
          </ol>
          <div className="seperempat" aria-hidden="true">
            <span className="sp-isi">
              {KOSAKATA_TOP.map((w) => (
                <i key={w.ar} style={{ "--p": ((w.count / KOSAKATA_TOKENS) * 100).toFixed(3) } as CSSProperties} />
              ))}
            </span>
            <b>
              {(KOSAKATA_SHARE * 100).toLocaleString(locale === "en" ? "en-GB" : "id-ID", {
                minimumFractionDigits: 1,
                maximumFractionDigits: 1,
              })}
              %
            </b>
            <small>{t("words_all", { count: number(KOSAKATA_TOKENS, locale) })}</small>
          </div>
          <p id="hitung" role="status">
            {t("words_hint")}
          </p>
          <p className="deret">
            <a className="tombol" href={`/belajar/${locale}/kosakata/bertahap?${TAG}`}>
              {t("belajar_start")}
            </a>
            <a className="taut" href={`/belajar/${locale}/quran/al-fatihah/1?${TAG}`}>
              {tOld("belajar_fatihah_cta")}
            </a>
          </p>
        </section>
        <Gap after="belajar" />

        <section id="doa" data-bagian="kitab" className="lentera" aria-labelledby="h-doa">
          <h2 id="h-doa">{t("doa_title")}</h2>
          <nav aria-labelledby="h-doa">
            <Strings />
            {LANTERNS.map(({ topic, picture, light, at, phone }, i) => (
              <SkyLink
                key={topic}
                href={`/doa/${topic}`}
                style={
                  {
                    "--x": at[0],
                    "--y": `${at[1]}px`,
                    "--k": `${at[2]}px`,
                    "--xh": phone[0],
                    "--yh": `${phone[1]}px`,
                    "--kh": `${phone[2]}px`,
                    "--a": light,
                    "--i": i,
                  } as CSSProperties
                }
              >
                <span className="ayun">
                  <i className="kawat" />
                  <img src={`/langit/lentera-${picture}.webp`} width={258} height={420} alt="" loading="lazy" />
                </span>
                <b>{t(`doa_${topic}`)}</b>
              </SkyLink>
            ))}
          </nav>
          <p className="deret">
            <SkyLink className="taut" href="/doa">
              {tOld("kitab_all")}
            </SkyLink>
          </p>
        </section>
        <Gap after="doa" />

        <section id="kitab" data-bagian="kitab" className="tepi" aria-labelledby="h-kitab">
          <form role="search" action={address("/kitab", locale)} method="get">
            <label className="h" htmlFor="q" id="h-kitab">
              {t.rich("search_label", nowrap)}
            </label>
            <span className="papan">
              <input
                id="q"
                name="q"
                type="search"
                required
                maxLength={200}
                autoComplete="off"
                enterKeyHint="search"
                placeholder={t("search_examples").split("|")[0]}
                data-ketik={t("search_examples")}
              />
              <button className="tombol">{t("search")}</button>
            </span>
          </form>
          <div className="daleel">
            <h2 className="h">{tOld("daleel_moment_eyebrow")}</h2>
            <ArabicText>{tDaleel("verse_1_arabic")}</ArabicText>
            <p>{tDaleel("verse_1_translation")}</p>
            <p className="asal">{tDaleel("verse_1_source")}</p>
          </div>
        </section>
        <Gap after="kitab" />

        <section id="cara" data-bagian="bahan" className="tepi" aria-labelledby="h-cara">
          <h2 className="h" id="h-cara">
            {tOld("made_title")}
          </h2>
          <p className="kata">{tOld("made_body")}</p>
          <p className="deret">
            <SkyLink className="tombol" href="/media/video/jGSlhTQlZBc">
              {tOld("hero_video_cta")}
            </SkyLink>
            <SkyLink className="taut" href="/how-it-works">
              {t("how_link")}
            </SkyLink>
          </p>
          {donationsOpen && (
            <div className="donasi" id="donate">
              <h3 className="h">{tDonate("title")}</h3>
              <p className="kata">{tDonate("body")}</p>
              <dl>
                {(["bank", "qris"] as const).map((way) => (
                  <div key={way}>
                    <dt>{tDonate(`${way}_label`)}</dt>
                    <dd>{tDonate(`${way}_status`)}</dd>
                  </div>
                ))}
              </dl>
              <p className="deret">
                <SkyLink className="taut" href="/transparency">
                  {tDonate("transparency_link")}
                </SkyLink>
              </p>
            </div>
          )}
        </section>
        <Gap after="darat-lagi" />
      </div>

      <SpeakerMetal />
      <HomeScript
        data={{
          films: films.map((v) => ({
            href: address(v.href, locale),
            watch: t("watch_this", { title: v.title }),
            cover: v.small,
            wide: v.wide,
          })),
          videos_href: address("/media/video", locale),
          videos_name: tNav("video"),
          atlas_href: ATLAS_URL,
          pause: t("pause"),
          resume: t("resume"),
          sound_on: t("sound_on"),
          sound_off: t("sound_off"),
          before_hijra: t("before_hijra"),
          words: KOSAKATA_TOP.map((w) => ({
            ...wordVoice(w.v),
            times: t("words_times", { count: number(w.count, locale) }),
          })),
          opened: t("words_opened", { count: "#" }),
          all_open: t("words_done"),
        }}
      />
    </>
  );
}

/** How much of the Qur'an the ten words are. */
const KOSAKATA_SHARE = KOSAKATA_TOP.reduce((sum, w) => sum + w.count, 0) / KOSAKATA_TOKENS;

/** Every digit in a cell of its own, all as wide, so the running year doesn't shake (years.js writes the same). */
function Digits({ children }: { children: string }) {
  return [...children].map((c, i) =>
    /\d/.test(c) ? (
      <i key={i} className={c === "0" ? "o" : undefined}>
        {c}
      </i>
    ) : (
      c
    ),
  );
}

/** The object of a theme, floating; laser.js walks its light along it. */
function ThemeObject({ slug }: { slug: string }) {
  const picture = (light: "siang" | "malam", large: boolean) => `url(${themePicture(slug, light, large)})`;
  return (
    <i
      className="bt"
      data-t={themeObject(slug).replace(/^tema-/, "")}
      aria-hidden="true"
      style={
        {
          "--siang": picture("siang", true),
          "--malam": picture("malam", true),
          "--siang-k": picture("siang", false),
          "--malam-k": picture("malam", false),
        } as CSSProperties
      }
    />
  );
}

function Film({ video, place }: { video: HomeVideo; place: "utama" | "dua" | "tiga" }) {
  return (
    <SkyLink className={`film ${place}`} href={video.href}>
      <span className="kaca">
        <img
          className={video.wide ? "lebar" : undefined}
          src={place === "utama" ? video.large : video.small}
          width={540}
          height={960}
          alt={video.title}
          loading="lazy"
        />
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M7 4.6v14.8L20 12z" />
        </svg>
      </span>
    </SkyLink>
  );
}

/** The seam between two screens, where clouds pass (CELAH in script.js); it takes no room itself. */
function Gap({ after }: { after: "satu" | "video" | "ruang" | "tema" | "belajar" | "doa" | "kitab" | "darat-lagi" }) {
  return <div className="celah" data-celah={after} aria-hidden="true" />;
}

function ArrowButton({ side, label, d, shine }: { side: "kiri" | "kanan"; label: string; d: string; shine: string }) {
  return (
    <button type="button" className={`arah ${side}`} aria-label={label}>
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <path className="b" d={d} />
        <path className="m" d={d} />
        <path className="k" d={shine} />
      </svg>
    </button>
  );
}

/** What the lanterns hang on: one string on a computer, two on a phone. */
function Strings() {
  const string = (className: string, height: number, low: number) => (
    <svg className={className} viewBox={`0 0 1000 ${height}`} preserveAspectRatio="none" aria-hidden="true">
      <path d={`M0 10Q500 ${low} 1000 10`} />
      <path d={`M0 10Q500 ${low} 1000 10`} />
    </svg>
  );
  return (
    <>
      {string("tali", 100, 130)}
      {string("tali hp", 60, 80)}
      {string("tali hp dua", 60, 80)}
    </>
  );
}

/** The metal of the speaker, the same as that of the logos. */
function SpeakerMetal() {
  const stop = (offset: string, colour: string) => <stop offset={offset} style={{ stopColor: `var(--${colour})` }} />;
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
      <linearGradient id="logam" gradientUnits="userSpaceOnUse" x1="0" y1="4" x2="0" y2="24">
        {stop("0", "lo1")}
        {stop(".34", "lo2")}
        {stop(".54", "lo3")}
        {stop(".68", "lo2")}
        {stop("1", "lo1")}
      </linearGradient>
    </svg>
  );
}
