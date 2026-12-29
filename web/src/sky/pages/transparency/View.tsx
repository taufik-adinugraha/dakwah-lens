import type { CSSProperties } from "react";
import { useLocale, useTranslations } from "next-intl";

import { SITE_URL } from "@/lib/seo";
import { address } from "@/sky/address";
import { Scroll } from "@/sky/Scroll";
import { SkyLink } from "@/sky/SkyLink";
import { LOGOS } from "@/sky/pages/how-it-works/logos";

import { forStream, type Books, type Donation } from "./books";
import { TransparencyScript } from "./TransparencyScript";

import "@/sky/styles/buku.css";
import "@/sky/styles/bagian.css";
import "./transparency.css";

/** More donations than this don't stand on the scroll one by one. */
const MOST_DONATIONS = 60;
/** The highest column of the line of months, in pixels. */
const COLUMN = 44;
const CHANNELS = ["bank_transfer", "qris", "cash", "other"] as const;

/** The same in both languages, like the rupiah on paper: 1.400.000. A loss has a real minus sign. */
const n = (v: number) => (v < 0 ? "−" : "") + Math.abs(Math.round(v)).toLocaleString("id-ID");
const rp = (v: number) => `${v < 0 ? "−" : ""}Rp\u00a0${n(Math.abs(v))}`;
const sum = <T,>(rows: T[], of: (row: T) => number) => rows.reduce((total, row) => total + of(row), 0);

export function TransparencyView({
  books: { months, donations },
  donationsOpen,
}: {
  books: Books;
  donationsOpen: boolean;
}) {
  const t = useTranslations("Transparency");
  const locale = useLocale();
  const written = (date: string, options: Intl.DateTimeFormatOptions) =>
    new Date(`${date.length === 7 ? `${date}-01` : date}T00:00:00Z`).toLocaleDateString(
      locale === "en" ? "en-GB" : "id-ID",
      { ...options, timeZone: "UTC" },
    );
  const month = (m: string) => written(m, { month: "long", year: "numeric" });
  const monthOnly = (m: string) => written(m, { month: "long" });
  const day = (d: string) => written(d, { day: "numeric", month: "long", year: "numeric" });
  const donor = (d: Donation) => d.donor ?? t("anonymous_donor");
  const channel = (d: Donation) => {
    const known = CHANNELS.find((c) => c === d.channel);
    return known ? t(`channel_${known}`) : d.channel?.replace(/_/g, " ");
  };

  const received = sum(donations, (d) => d.amount);
  const spent = sum(months, (m) => m.out);
  const stream = forStream(months);
  const last = stream.at(-1);
  // The columns of the older months together would dwarf the others: that one only has its name.
  const highest = Math.max(1, ...stream.filter((m) => !m.earlier).flatMap((m) => [m.in, m.out]));
  const donationsOf = (m: string) => {
    const those = donations.filter((d) => d.date.startsWith(m));
    if (those.length !== 1)
      return t("donations_line", {
        count: those.length,
        month: month(m),
        total: rp(sum(those, (d) => d.amount)),
      });
    const [d] = those;
    const about = { date: day(d.date), donor: donor(d) };
    const way = channel(d);
    return way ? t("donation_line", { ...about, channel: way }) : t("donation_line_plain", about);
  };
  const steps = stream.map((m) => {
    const short = written(m.month, { month: "short" });
    return {
      name: m.earlier ? t("earlier", { month: month(m.month) }) : month(m.month),
      month: monthOnly(m.month),
      short: m.earlier ? `…${short}` : short,
      in: m.in,
      out: m.out,
      donations: m.earlier
        ? t("month_line", { month: t("earlier", { month: month(m.month) }), in: rp(m.in), out: rp(m.out) })
        : donationsOf(m.month),
    };
  });

  return (
    <>
      <section id="awal" aria-labelledby="judul">
        <h1 className="gelar" id="judul">
          {t.rich("title", { b: (words) => <b className="rona">{words}</b> })}
        </h1>
        {last ? (
          <>
            <figure className="aliran" id="aliran" aria-label={t("flow_label")}>
              <p className="ujung masuk">
                <i />
                {t("flow_in")}
                <b id="n-masuk">{rp(received)}</b>
              </p>
              <p className="ujung keluar">
                <i />
                {t("flow_out")}
                <b id="n-keluar">{rp(spent)}</b>
              </p>
              <svg id="sungai" aria-hidden="true" />
              <canvas id="butir" aria-hidden="true" />
              <p className="saldo">
                <span id="k-saldo">{t("balance_until", { month: monthOnly(last.month) })}</span>
                <b id="n-saldo">{rp(received - spent)}</b>
              </p>
            </figure>
            <p className="uraian" id="uraian" />
            <div
              className="waktu"
              id="waktu"
              style={{ "--n": steps.length, "--k": steps.length - 1 } as CSSProperties}
            >
              <ul aria-hidden="true">
                {stream.map((m, i) => (
                  <li
                    key={m.month}
                    style={
                      {
                        "--a": m.earlier ? 0 : ((m.in / highest) * COLUMN).toFixed(1),
                        "--b": m.earlier ? 0 : ((m.out / highest) * COLUMN).toFixed(1),
                      } as CSSProperties
                    }
                  >
                    <i />
                    <i />
                    <span>{steps[i].short}</span>
                  </li>
                ))}
              </ul>
              <label className="sr" htmlFor="bulan">
                {t("slider")}
              </label>
              <input
                type="range"
                id="bulan"
                min={0}
                max={steps.length - 1}
                step={1}
                defaultValue={steps.length - 1}
              />
              <i className="pegang" />
            </div>
            <p className="putar">
              <button type="button" className="tombol" id="putar">
                {t("play", { month: monthOnly(stream[0].month) })}
              </button>
            </p>
          </>
        ) : (
          <p className="ket">{t("no_donations_yet")}</p>
        )}
      </section>

      <Gap />
      <section className="buku-kas" aria-labelledby="h-kas">
        <h2 className="gelar" id="h-kas">
          {t.rich("books_title", { b: (words) => <b className="rona">{words}</b> })}
        </h2>
        <p className="ket">{t("updated")}</p>
        <Scroll id="g-kas" open={t("open_books")}>
          <p>{t("hero_subtitle")}</p>
          <h3>{t("totals_title")}</h3>
          <dl>
            <Total
              name={t("stat_donations_label")}
              amount={received}
              hint={t("stat_donations_hint", { count: donations.length })}
            />
            <Total name={t("stat_spend_label")} amount={spent} hint={t("stat_spend_hint")} />
            <Total name={t("stat_net_label")} amount={received - spent} hint={t("stat_net_hint")} />
          </dl>
          {months.length > 0 && (
            <>
              <h3 id="h-bulan">{t("monthly_heading")}</h3>
              <p>{t("monthly_subtitle")}</p>
              {/* On a narrow phone the table is wider than the paper: it scrolls by itself, with the keyboard too. */}
              <div className="geser-t" role="region" aria-labelledby="h-bulan" tabIndex={0}>
                <table>
                  <thead>
                    <tr>
                      {(["month", "donations", "spend", "net", "balance"] as const).map((head) => (
                        <th key={head} scope="col">
                          {t(`th_${head}`)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {months.map((m, i) => (
                      <tr key={m.month}>
                        <th scope="row">{month(m.month)}</th>
                        <td>{n(m.in)}</td>
                        <td>{n(m.out)}</td>
                        <td>{n(m.in - m.out)}</td>
                        <td>{n(sum(months.slice(0, i + 1), (x) => x.in - x.out))}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <th scope="row">{t("all")}</th>
                      <td>{n(received)}</td>
                      <td>{n(spent)}</td>
                      <td>{n(received - spent)}</td>
                      <td />
                    </tr>
                  </tfoot>
                </table>
              </div>
            </>
          )}
          <h3>
            {donations.length > MOST_DONATIONS
              ? t("last_donations", { count: MOST_DONATIONS })
              : t("all_donations")}
          </h3>
          {donations.length === 0 ? (
            <p>{t("no_donations_yet")}</p>
          ) : (
            <ul>
              {donations.slice(0, MOST_DONATIONS).map((d, i) => (
                <li key={i}>
                  <b>{rp(d.amount)}</b> {[day(d.date), channel(d)].filter(Boolean).join(", ")}
                  <br />
                  {donor(d)}
                </li>
              ))}
            </ul>
          )}
          <p>{t("anonymous_note")}</p>
          <h3>{t("prepaid_title")}</h3>
          <p>{t("prepaid_body")}</p>
        </Scroll>
      </section>

      <Gap />
      <section className="prabayar" aria-labelledby="h-pra">
        <h2 className="gelar" id="h-pra">
          {t.rich("prepaid_heading", { b: (words) => <b className="rona">{words}</b> })}
        </h2>
        <p className="ket">{t("prepaid_line")}</p>
        <ul className="empat">
          <li>
            <Mark logo="openai" />
            <b>OpenAI</b>
            <span>{t("tool_openai")}</span>
          </li>
          <li>
            <Mark logo="claude" />
            <b>Anthropic Claude</b>
            <span>{t("tool_claude")}</span>
          </li>
          <li>
            {/* A plain drawing: we have no official mark of it, and none is made up. */}
            <svg className="merek garis-a" viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3" y="3.5" width="18" height="7" rx="1.8" />
              <rect x="3" y="13.5" width="18" height="7" rx="1.8" />
              <path d="M6.5 7h.01M9.5 7h.01M6.5 17h.01M9.5 17h.01M14 7h4M14 17h4" />
            </svg>
            <b>IDCloudHost</b>
            <span>{t("tool_idcloudhost")}</span>
          </li>
        </ul>
      </section>

      <Gap />
      <section className="tutup-t" aria-labelledby="h-dukung">
        <h2 className="gelar" id="h-dukung">
          {t("closing_title")}
        </h2>
        <p className="ket">{t("closing_body")}</p>
        <p className="deret">
          {donationsOpen && (
            <SkyLink className="tombol" href="/#donate">
              {t("closing_cta_donate")}
            </SkyLink>
          )}
          <button
            type="button"
            className="tombol"
            id="bagikan"
            data-url={SITE_URL + address("/", locale)}
            data-tersalin={t("share_copied")}
          >
            {t("share_site")}
          </button>
          <SkyLink className="tombol putih" href="/about">
            {t("closing_cta_about")}
          </SkyLink>
        </p>
      </section>
      <Gap />
      <TransparencyScript
        data={
          last && {
            months: steps,
            words: {
              balance: t("balance"),
              minus: t("minus"),
              balance_until: t("balance_until", { month: "{month}" }),
              month_line: t("month_line", { month: "{month}", in: "{in}", out: "{out}" }),
              month_value: t("month_value", {
                month: "{month}",
                in: "{in}",
                out: "{out}",
                balance: "{balance}",
              }),
            },
          }
        }
      />
    </>
  );
}

function Total({ name, amount, hint }: { name: string; amount: number; hint: string }) {
  return (
    <div>
      <dt>{name}</dt>
      <dd>
        <b>{rp(amount)}</b> {hint}
      </dd>
    </div>
  );
}

function Mark({ logo }: { logo: "openai" | "claude" }) {
  return (
    <svg className={`merek merek-${logo}`} viewBox="0 0 24 24" aria-hidden="true">
      <path d={LOGOS[logo].path} />
    </svg>
  );
}

const Gap = () => <div className="jeda" aria-hidden="true" />;
