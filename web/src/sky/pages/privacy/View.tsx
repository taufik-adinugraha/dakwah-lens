import type { CSSProperties, ReactNode } from "react";
import { useTranslations } from "next-intl";

import { ArabicText } from "@/sky/ArabicText";
import { Scroll } from "@/sky/Scroll";
import { SkyLink } from "@/sky/SkyLink";
import { LOGOS } from "@/sky/pages/how-it-works/logos";
import { GoogleMark } from "@/sky/pages/login/GoogleMark";

import { PrivacyScript } from "./PrivacyScript";

import "@/sky/styles/buku.css";
import "@/sky/styles/bagian.css";
import "./privacy.css";

// The numbers of the texts in `messages`, in the order of the page. A new table with something about a
// visitor, or a new cookie, gets its line here: lib/privacy-page.test.ts looks for both.
/** What we keep (§1): about the account, then what is written, then visits, then our own books. */
export const KEPT = [1, 6, 2, 3, 10, 11, 12, 13, 4, 8, 9, 7, 5, 14] as const;
export const NEVER = [1, 2, 3] as const;
export const COOKIES = [1, 2, 3, 4, 5, 6] as const;
export const RETENTION = [1, 6, 7, 8, 2, 3, 5, 4, 9] as const;
const RIGHTS = [1, 2, 3, 4, 5] as const;
/** Apify stands in the text only: nothing goes to it today. */
const SERVICES = ["openai", "anthropic", "resend", "google", "apify", "youtube"] as const;

/** Each point has its thing in a jar. A point without one doesn't compile. */
const THINGS: Record<(typeof KEPT)[number], string> = {
  1: "M12 12.2a4.3 4.3 0 1 0 0-8.6 4.3 4.3 0 0 0 0 8.6ZM4 20.6c.6-4 3.8-6 8-6s7.4 2 8 6",
  2: "M6.5 3.5h11v17L12 16.2 6.5 20.5Z",
  3: "M3.5 8.5h17v11h-17ZM3.5 8.5 6 4.5h12l2.5 4M9.5 12.5h5",
  4: "M6 3.5h8.5l4 4v13H6ZM14.5 3.5v4h4M9 11.5h6.5M9 15h6.5",
  5: "M6 3.5h12v17l-2-1.6-2 1.6-2-1.6-2 1.6-2-1.6-2 1.6ZM9 8h6M9 11.5h6",
  6: "M15.2 8.8a5 5 0 1 0-4.6 5l1.7 1.7h2.1v2.1h2.1v2.1h3.6v-3.3l-5.2-5.3c.2-.7.3-1.5.3-2.3ZM8.6 7.8v.1",
  7: "M4 20h16M7 20v-6M12 20V8.5M17 20V4.5",
  8: "M3.5 6.5h12v11h-12ZM15.5 10.5l5-3v9l-5-3",
  9: "M6 3.5l12.5 8.2-5.6 1.2 3.2 6.2-2.7 1.4-3.2-6.3L6 18Z",
  10: "M4 5h16v11.5h-8.5L7 20.5v-4H4ZM8 9.2h8M8 12.5h5",
  11: "M10 5 4 11l6 6M4.4 11H14c4 0 6 2.5 6 7.5",
  12: "M3.5 5.5h17v13h-17ZM3.5 6.5 12 13l8.5-6.5",
  13: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17ZM7.9 15V8.8h2.1a1.8 1.8 0 0 1 0 3.6H7.9M10 12.4 12 15M14 17.3v-6.2M14 12.9a1.7 1.7 0 1 1 0 .3",
  14: "M4.5 19.5l1-4.6L16.6 3.8l3.6 3.6L9.1 18.5ZM14 6.4l3.6 3.6",
};
const NEVER_THINGS: Record<(typeof NEVER)[number], string> = {
  1: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17ZM3.5 12h17M12 3.5c3 2.6 4 5.4 4 8.5s-1 5.9-4 8.5c-3-2.6-4-5.4-4-8.5s1-5.9 4-8.5Z",
  2: "M5 11.5a7 7 0 0 1 14 0c0 2.8-.3 5-1 7.2M8 20c.8-2.4 1-5 1-8.2a3 3 0 0 1 6 0c0 3.4-.4 6-1.4 8.7M12 11.8c0 3.6-.3 6.2-1.2 8.7M5 15.5c0 1.2-.1 2-.4 2.9",
  3: "M12 21c-4.6-5-6.8-8.3-6.8-11.2a6.8 6.8 0 0 1 13.6 0C18.8 12.7 16.6 16 12 21ZM12 12.3a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2Z",
};
/** The longer a cookie lives, the bigger it is: the longest first. */
const SIZE: Record<(typeof COOKIES)[number], number> = { 1: 0.8, 2: 1, 3: 1, 4: 0.62, 5: 0.62, 6: 0.36 };
const BY_AGE = [...COOKIES].sort((a, b) => SIZE[b] - SIZE[a]);
/** The drawing of each right (engine/ikon.js). */
const RIGHT_DRAWING: Record<(typeof RIGHTS)[number], string> = {
  1: "kaca",
  2: "pena",
  3: "hapus",
  4: "bagi",
  5: "jeda",
};
/** Where Jakarta is on the map, in percent of its width and height. */
const JAKARTA = { x: 25.63, y: 71.59 };

/** The footer's note about the change links to #aktivitas. */
const keptId = (n: number) => (n === 9 ? "aktivitas" : `simpan-${n}`);
const paper = {
  terms: (words: ReactNode) => <SkyLink href="/terms">{words}</SkyLink>,
  contact: (words: ReactNode) => <SkyLink href="/contact">{words}</SkyLink>,
};

export function PrivacyView() {
  const t = useTranslations("Privacy");
  return (
    <>
      <section id="awal" aria-labelledby="judul">
        <h1 className="gelar" id="judul">
          {t.rich("title", { b: (words) => <b className="rona">{words}</b> })}
        </h1>
        <p className="tgl">{t("hero_last_updated")}</p>
        <div className="dua-toples" id="toples">
          <Jar className="banyak" title={t("jar_kept_title")} tall>
            {KEPT.map((n, i) => (
              <Thing key={n} i={i} text={keptId(n)} drawing={THINGS[n]} name={t(`jar_kept_${n}`)} />
            ))}
          </Jar>
          <p className="secarik" id="s-toples" aria-live="polite">
            <span className="petunjuk">{t("jar_hint")}</span>
          </p>
          <Jar className="kosong" title={t("jar_never_title")}>
            {NEVER.map((n, i) => (
              <Thing key={n} i={i} text={`tidak-${n}`} drawing={NEVER_THINGS[n]} name={t(`jar_never_${n}`)} />
            ))}
          </Jar>
        </div>
      </section>
      <Gap />
      <section className="cookie" id="cookie" aria-labelledby="h-cookie">
        <h2 className="gelar" id="h-cookie">
          {t("cookies_title")}
        </h2>
        <ul className="kue-kue">
          {BY_AGE.map((n) => (
            <li key={n}>
              <button
                type="button"
                className="kue"
                data-isi={`cookie-${n}`}
                aria-pressed="false"
                style={{ "--s": SIZE[n] } as CSSProperties}
              >
                <i aria-hidden="true" />
                <b>{t(`cookie_${n}_life`)}</b>
                <span>{t(`cookie_${n}_short`)}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="secarik" id="s-cookie" aria-live="polite">
          <span>{t("s3_footer")}</span>
        </p>
      </section>
      <Gap />
      <section className="tempat-data" id="tempat" aria-labelledby="h-tempat">
        <h2 className="gelar" id="h-tempat">
          {t("place_title")}
        </h2>
        <p className="terang">{t("s5_p1").split(/(?<=\.) /)[0]}</p>
        <div className="nus" data-x={JAKARTA.x} data-y={JAKARTA.y}>
          <img src="/langit/nusantara.webp" width={1400} height={533} alt="" loading="lazy" />
        </div>
        <svg className="garis-data" aria-hidden="true" />
        <ul className="layanan" aria-label={t("services_label")}>
          <Service id="openai" name="OpenAI" logo="openai" />
          <Service id="anthropic" name="Anthropic Claude" logo="claude" />
          <Service id="resend" name="Resend" logo="resend" />
          <Service id="google" name="Google" logo="google" />
          <Service id="youtube" name="YouTube" logo="youtube" />
        </ul>
        <p className="secarik" id="s-layanan" aria-live="polite">
          <span>{t("s4_p1")}</span>
        </p>
      </section>
      <Gap />
      <section className="hak" id="hak" aria-labelledby="h-hak">
        <h2 className="gelar" id="h-hak">
          {t("rights_title")}
        </h2>
        <div className="enam">
          <svg className="lintas" aria-hidden="true">
            <path className="garis" />
            <g className="ikon" />
          </svg>
          <ul className="pilih-enam">
            {RIGHTS.map((n) => (
              <li key={n}>
                <button
                  type="button"
                  data-g={RIGHT_DRAWING[n]}
                  data-isi={`hak-${n}`}
                  aria-pressed={n === RIGHTS[0]}
                >
                  <span>{t(`right_${n}`)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <p className="terang petunjuk" aria-live="polite">
          {t("s6_item_1")}
        </p>
        <p>
          <SkyLink className="tombol" href="/contact">
            {t("write_us")}
          </SkyLink>
        </p>
      </section>
      <Gap />
      <section className="utuh" aria-labelledby="h-utuh">
        <h2 className="sr" id="h-utuh">
          {t("full_title")}
        </h2>
        <ArabicText className="ayat-tutup">{t("closing_arabic")}</ArabicText>
        <p className="arti-tutup">
          {t("closing_translation")}
          <br />
          {t("closing_reference")}
        </p>
        <Scroll id="g-privasi" open={t("open_full")}>
          <FullText />
        </Scroll>
        <p className="lanjut">
          <SkyLink href="/terms">{t("closing_cta_terms")}</SkyLink>
        </p>
      </section>
      <Gap />
      <PrivacyScript />
    </>
  );
}

/** A jar of glass with a wooden lid; `tall` is the one that holds fourteen things. */
function Jar({
  className,
  title,
  tall,
  children,
}: {
  className: string;
  title: string;
  tall?: boolean;
  children: ReactNode;
}) {
  const h = tall ? 640 : 400;
  return (
    <div className={`toples-b ${className}`}>
      <ul>{children}</ul>
      <svg className="kaca-t" viewBox={`0 0 520 ${h}`} preserveAspectRatio="none" aria-hidden="true">
        <path
          className="badan"
          d={`M84 70C44 82 20 112 20 160V${h - 66}C20 ${h - 24} 46 ${h - 12} 88 ${h - 12}H432C474 ${h - 12} 500 ${h - 24} 500 ${h - 66}V160C500 112 476 82 436 70Z`}
        />
        <path className="kilap" d={tall ? "M37 150V320" : "M37 150V200"} />
        <path className="dasar-t" d={`M64 ${h - 34}C150 ${h - 24} 370 ${h - 24} 456 ${h - 34}`} />
        <rect className="leher" x="92" y="46" width="336" height="28" rx="12" />
        <rect className="tutup-t" x="70" y="-14" width="380" height="66" rx="16" />
        <path className="kilap tutup-k" d="M92 -3H428" />
      </svg>
      <h2 className="gelar">{title}</h2>
    </div>
  );
}

function Thing({ i, text, drawing, name }: { i: number; text: string; drawing: string; name: string }) {
  return (
    <li>
      <button
        type="button"
        className="isi-t"
        style={{ "--i": i } as CSSProperties}
        data-isi={text}
        aria-pressed="false"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d={drawing} />
        </svg>
        <span>{name}</span>
      </button>
    </li>
  );
}

function Service({
  id,
  name,
  logo,
}: {
  id: Exclude<(typeof SERVICES)[number], "apify">;
  name: string;
  logo: keyof typeof LOGOS | "google";
}) {
  const t = useTranslations("Privacy");
  return (
    <li>
      <button type="button" data-isi={`layanan-${id}`} aria-pressed="false">
        <span className="bintang-logo">
          {logo === "google" ? (
            <GoogleMark className="lg-asli" />
          ) : (
            <svg className="lg-asli" viewBox="0 0 24 24" aria-hidden="true" fill={LOGOS[logo].colour}>
              <path d={LOGOS[logo].path} />
            </svg>
          )}
        </span>
        <b>{name}</b>
        {t(`service_${id}`)}
      </button>
    </li>
  );
}

/** Every word of the policy, on the scroll. The things above show their own point from here. */
function FullText() {
  const t = useTranslations("Privacy");
  return (
    <>
      <h3>{t("badge")}</h3>
      <p>{t("hero_subtitle")}</p>
      <p>{t("hero_last_updated")}</p>
      <h3>{t("preamble_lede")}</h3>
      <p>{t("preamble_p1")}</p>
      <p>{t("preamble_p2")}</p>
      <p>{t.rich("preamble_p3", paper)}</p>
      <h3>{t("s1_title")}</h3>
      <p>{t("s1_p1")}</p>
      <ul>
        {KEPT.map((n) => (
          <li key={n} id={keptId(n)}>
            {t(`s1_item_${n}`)}
          </li>
        ))}
      </ul>
      <h3>{t("s2_title")}</h3>
      <p>{t("s2_p1")}</p>
      <ul>
        {NEVER.map((n) => (
          <li key={n} id={`tidak-${n}`}>
            {t(`s2_item_${n}`)}
          </li>
        ))}
      </ul>
      <h3>{t("s3_title")}</h3>
      <p>{t("s3_p1")}</p>
      <dl>
        {COOKIES.map((n) => (
          <div key={n} id={`cookie-${n}`}>
            <dt>{t(`s3_cookie_${n}_name`)}</dt>
            <dd>{t(`s3_cookie_${n}_purpose`)}</dd>
          </div>
        ))}
      </dl>
      <p>{t("s3_footer")}</p>
      <h3>{t("s4_title")}</h3>
      <p>{t("s4_p1")}</p>
      <ul>
        {SERVICES.map((id) => (
          <li key={id} id={`layanan-${id}`}>
            <strong>{t(`s4_p_${id}_label`)}</strong> — {t(`s4_p_${id}_body`)}
          </li>
        ))}
      </ul>
      <p>{t("s4_footer")}</p>
      <h3>{t("s5_title")}</h3>
      <p>{t("s5_p1")}</p>
      <p>{t("s5_p2")}</p>
      <h3>{t("s6_title")}</h3>
      <p>{t("s6_p1")}</p>
      <ul>
        {RIGHTS.map((n) => (
          <li key={n} id={`hak-${n}`}>
            {t(`s6_item_${n}`)}
          </li>
        ))}
      </ul>
      <p>{t.rich("s6_p2", paper)}</p>
      <h3>{t("s7_title")}</h3>
      <p>{t("s7_p1")}</p>
      <ul>
        {RETENTION.map((n) => (
          <li key={n}>{t(`s7_item_${n}`)}</li>
        ))}
      </ul>
      <h3>{t("s8_title")}</h3>
      <p>{t("s8_body")}</p>
      <h3>{t("s9_title")}</h3>
      <p>{t.rich("s9_body", paper)}</p>
      <p>{t("closing_body")}</p>
    </>
  );
}

const Gap = () => <div className="jeda" aria-hidden="true" />;
