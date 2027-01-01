import { useLocale, useTranslations } from "next-intl";

import { address } from "@/sky/address";
import { Arrow } from "@/sky/chrome/Marks";
import { WithMessages } from "@/sky/messages";
import { CopyAndShare, citedAs, PassagePages, WholeButton } from "@/sky/pages/kitab/Opening";
import { SkyLink } from "@/sky/SkyLink";
import { SkyPicture } from "@/sky/SkyPicture";

import { SHOWN, type SavedItem, type SavedProps, type Shown } from "./data";
import { ReleaseButton } from "./ReleaseButton";
import { SavedScript } from "./SavedScript";

import "@/sky/styles/buku.css";
import "@/sky/styles/petikan.css";
import "@/sky/styles/grafik.css";
import "./saved.css";

/**
 * Yang Anda simpan: one open book, and each saved thing is a ribbon hanging out of it. The server sends what is kept in
 * the account, every item as an opening of the book; readings kept on this device are added by the script. Without
 * scripts the openings stand one below the other.
 */
export function SavedView({ items, only, counts, opened }: SavedProps) {
  const t = useTranslations("SavedBook");
  const locale = useLocale();
  const all = items ?? [];
  const shown = all.filter((item) => !only || item.kind === only);
  const kinds = SHOWN.filter((k) => k !== "bacaan" && counts[k] > 0) as Exclude<Shown, "bacaan">[];
  const total = counts.kitab + counts.post;
  // What there is more than was sent has to be asked for from the server.
  const partly = total > all.length;
  const date = (when: string) =>
    new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(when));
  const here = only === "bacaan" ? "/saved?kind=bacaan" : "/saved";
  const signIn = `/login?callbackUrl=${encodeURIComponent(address(here, locale))}`;
  const empty = !shown.length;
  return (
    <>
      <section id="awal" className="baca" aria-labelledby="judul">
        <h1 className="gelar" id="judul">
          {t.rich("title", { b: (words) => <b className="rona">{words}</b> })}
        </h1>
        <div id="saklar">
          {!opened && kinds.length > 1 && (
            <nav className="pilihan" aria-label={t("shown")}>
              <SkyLink href="/saved" aria-current={only ? undefined : "page"}>
                {t("all", { count: total })}
              </SkyLink>
              {kinds.map((k) => (
                <SkyLink key={k} href={`/saved?kind=${k}`} aria-current={only === k ? "page" : undefined}>
                  {t(k, { count: counts[k] })}
                </SkyLink>
              ))}
            </nav>
          )}
        </div>
        <div className="buku" id="buku" hidden={empty}>
          <div className="kulit" aria-hidden="true" />
          <WithMessages names={["SavedBook"]}>
            {all.map((item) => (
              <ItemOpening key={item.id} item={item} date={date(item.when)} whole={opened} hidden={!shown.includes(item)} />
            ))}
          </WithMessages>
          <div className="lembar" id="lembar" aria-hidden="true" hidden>
            <div className="muka" />
            <div className="punggungnya" />
          </div>
          {/* They go along while a long passage is read, and stand still at its usual place before and after it. */}
          <div className="lintasan">
            <button type="button" className="arah kiri" id="mundur" aria-label={t("previous")} hidden>
              <Arrow to="left" />
            </button>
            <button type="button" className="arah kanan" id="maju" aria-label={t("next")} hidden>
              <Arrow to="right" />
            </button>
          </div>
        </div>
        <div className="gantung" id="gantung" role="group" aria-label={t("ribbons")} hidden>
          <ul />
        </div>
        <div className="hampa" id="hampa" hidden={!empty}>
          <SkyPicture name="kitab" width={608} height={418} alt="" loading="eager" />
          <p id="h-kata">{t(items ? `empty_${only ?? "all"}` : "sign_in_first")}</p>
          <SkyLink className="tombol" id="h-tombol" href={items ? EMPTY_LINK[only ?? "all"] : signIn}>
            {t(items ? `empty_${only ?? "all"}_link` : "sign_in")}
          </SkyLink>
        </div>
        <p className="sr" id="kabar" role="status" />
      </section>
      <section className="semuanya" id="semuanya" aria-labelledby="h-semua" hidden>
        <h2 className="gelar" id="h-semua">
          {t("all_ribbons")}
        </h2>
        <ul id="daftar" />
      </section>
      {opened && (
        <p className="ket kembali">
          <SkyLink href="/saved">{t("back_to_all")}</SkyLink>
        </p>
      )}
      {!opened && partly && <p className="ket">{t("newest", { count: shown.length })}</p>}
      <p className="ket" id="milik">
        {items
          ? t("private")
          : t.rich("on_this_device", { a: (words) => <SkyLink href={signIn}>{words}</SkyLink> })}
      </p>
      <div className="jeda" aria-hidden="true" />
      <SavedScript
        data={{
          signedIn: items !== null,
          only,
          partly,
          opened,
          words: {
            shown: t("shown"),
            kinds: { semua: t.raw("all"), kitab: t.raw("kitab"), post: t.raw("post"), bacaan: t.raw("bacaan") },
            counts,
            empty: Object.fromEntries(
              ([...SHOWN, "all"] as const).map((k) => [k, [t(`empty_${k}`), t(`empty_${k}_link`), address(EMPTY_LINK[k], locale)]]),
            ),
            reading: t("reading"),
            read: t("read"),
            copy: t("copy"),
            copied: t("copied"),
            notCopied: t("not_copied"),
            share: t("share"),
            release: t("release"),
            releaseName: t.raw("release_name"),
            putBack: t("put_back"),
            putBackName: t.raw("put_back_name"),
            released: t.raw("released"),
            savedAgain: t.raw("saved_again"),
            allReleased: t("all_released"),
            failed: t("failed"),
          },
        }}
      />
    </>
  );
}

const EMPTY_LINK = { all: "/kitab", kitab: "/kitab", post: "/radar", bacaan: "/briefings" } as const;

/** One saved thing as an opening of the book. */
function ItemOpening({ item, date, whole, hidden }: { item: SavedItem; date: string; whole: boolean; hidden: boolean }) {
  const t = useTranslations("SavedBook");
  const k = useTranslations("Kitab");
  const locale = useLocale();
  const id = `s-${item.id}`;
  const foot = (name: string) => (
    <>
      <ReleaseButton id={item.id} name={name} />
      <time className="no" dateTime={item.when} title={t("saved_on", { date })}>
        {new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(item.when))}
        <span> {item.when.slice(0, 4)}</span>
      </time>
    </>
  );
  if (item.kind === "kitab") {
    const p = item.passage;
    const book = k(`kitab_${p.corpus}_title`);
    const name = [citedAs(p, book), p.chapter].filter(Boolean).join(" ");
    return (
      <article
        className={whole ? "terbuka utuh" : "terbuka"}
        id={id}
        aria-labelledby={`${id}-n`}
        data-jenis="kitab"
        data-nama={name}
        data-pita={citedAs(p, book)}
        data-alamat={p.address ? address(p.address, locale) : undefined}
        hidden={hidden}
      >
        <PassagePages passage={p} id={`${id}-n`} book={book} wholeAt={`/saved?buka=${item.id}`}>
          {!p.more && <WholeButton />}
          {foot(name)}
        </PassagePages>
      </article>
    );
  }
  const from = item.author || PLATFORM[item.platform] || t("post_one");
  const video = item.platform === "youtube";
  const title = (
    <h2 className={video ? "ruj" : undefined} id={`${id}-n`} tabIndex={-1}>
      {video && <YouTube />}
      {from}
    </h2>
  );
  return (
    <article
      className="terbuka"
      id={id}
      aria-labelledby={`${id}-n`}
      data-jenis="post"
      data-merek={video ? "youtube" : "koran"}
      data-nama={from}
      data-pita={from}
      data-judul={item.text}
      data-alamat={item.url || undefined}
      hidden={hidden}
    >
      <div className="hal kanan">
        <div className="isi arab">
          {video ? (
            <YouTube large />
          ) : (
            <div className="guntingan">
              {title}
              <p>{item.text}</p>
            </div>
          )}
        </div>
      </div>
      <div className="hal kiri">
        <div className="isi artinya pos">
          {video && title}
          <div className="arti">
            {video && <p>{item.text}</p>}
            {item.url && (
              <a className="tombol" href={item.url} target="_blank" rel="noopener noreferrer nofollow">
                {t(video ? "watch" : "read_original")}
              </a>
            )}
          </div>
          <div className="kakihal">
            <CopyAndShare />
            {foot(from)}
          </div>
        </div>
      </div>
    </article>
  );
}

const PLATFORM: Record<string, string> = { facebook: "Facebook", instagram: "Instagram", tiktok: "TikTok", x: "X", twitter: "X", youtube: "YouTube" };

function YouTube({ large }: { large?: boolean }) {
  return (
    <svg className={large ? "sendiri merek merek-youtube" : "merek merek-youtube"} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  );
}
