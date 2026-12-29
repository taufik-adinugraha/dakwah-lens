import { describe, expect, it } from "vitest";

import { messages, renderSky, textOf } from "@/sky/test/render";

import empty from "../../../../scripts/sky-preview/fixtures/transparency.empty.json";
import many from "../../../../scripts/sky-preview/fixtures/transparency.many.json";
import today from "../../../../scripts/sky-preview/fixtures/transparency.json";

import { booksOf, forStream, MOST_MONTHS } from "./books";
import { TransparencyView } from "./View";

const page = (props: Parameters<typeof TransparencyView>[0]) => renderSky(<TransparencyView {...props} />);
const plain = (words: string) => words.replace(/<\/?b>/g, "").replace(/\s/g, "");

describe("the ledger", () => {
  const given = (iso: string, amountIdr: number, more = {}) => ({
    receivedAt: new Date(iso),
    amountIdr,
    donor: "Hamba Allah",
    isAnonymous: false,
    channel: null,
    ...more,
  });
  const cost = (iso: string, amountIdr: number) => ({ periodStart: new Date(iso), amountIdr });

  it("counts a month in Jakarta's time, and leaves no month out in between", () => {
    const { months } = booksOf(
      // Half past five in the afternoon of the 31st in London is already the 1st in Jakarta.
      [given("2026-05-31T17:30:00Z", 100), given("2026-06-10T03:00:00Z", 50)],
      [cost("2026-11-30T17:00:00Z", 70), cost("2027-01-05T00:00:00Z", 5)],
    );
    expect(months.map((m) => m.month)).toEqual([
      "2026-06",
      "2026-07",
      "2026-08",
      "2026-09",
      "2026-10",
      "2026-11",
      "2026-12",
      "2027-01",
    ]);
    expect(months[0]).toEqual({ month: "2026-06", in: 150, out: 0 });
    expect(months[1]).toEqual({ month: "2026-07", in: 0, out: 0 });
    expect(months[6]).toEqual({ month: "2026-12", in: 0, out: 70 });
  });

  it("never sends the name of somebody who doesn't want to be named", () => {
    const books = booksOf([given("2026-06-10T03:00:00Z", 50, { isAnonymous: true })], []);
    expect(JSON.stringify(books)).not.toContain("Hamba Allah");
    expect(textOf(page({ books, donationsOpen: false }))).toContain("Anonim");
  });

  it("puts what is older than a year into one ribbon, and loses no rupiah", () => {
    const { months } = many.props.books;
    const stream = forStream(months);
    const sum = (rows: { in: number; out: number }[]) => rows.reduce((n, m) => n + m.in - m.out, 0);
    expect(months.length).toBeGreaterThan(MOST_MONTHS);
    expect(stream).toHaveLength(MOST_MONTHS);
    expect(stream.map((m) => m.earlier).lastIndexOf(true)).toBe(0);
    expect(sum(stream)).toBe(sum(months));
    expect(forStream(today.props.books.months).some((m) => m.earlier)).toBe(false);
  });
});

describe("Transparansi", () => {
  it("says every text of the page and every number without a script", () => {
    const html = page(today.props);
    const text =
      textOf(html).replace(/\s/g, "") +
      html
        .match(/aria-label="[^"]*"/g)!
        .join()
        .replace(/\s/g, "");
    const elsewhere = [
      "page_title",
      "hero_title",
      "no_donations_yet",
      "anonymous_donor",
      "closing_cta_donate",
    ];
    // For the script, and for channels nobody has used yet.
    const later = /^(balance|minus|share_copied|channel_(qris|cash|other))$/;
    const missing = Object.entries(messages.Transparency as Record<string, string>)
      .filter(([key, words]) => !elsewhere.includes(key) && !later.test(key) && !words.includes("{"))
      .filter(([, words]) => !text.includes(plain(words)))
      .map(([key]) => key);
    expect(missing).toEqual([]);
    for (const words of [
      "Rp9.800.000",
      "Rp10.678.572",
      "−Rp878.572",
      "dari7entri",
      "SaldosampaiDesember",
      "PutardariMei",
    ])
      expect(text, words).toContain(words);
    // Its own column: what was left after each month.
    expect(textOf(html)).toContain("September 2026 1.400.000 436.965 963.035 11.156");
    expect(textOf(html)).toContain("Rp 1.400.000 10 Desember 2026, transfer bank Sukses & Berkah Group");
  });

  it("asks for a donation only when there is somewhere to give", () => {
    expect(page(today.props)).not.toContain("#donate");
    expect(page(many.props)).toContain('href="/id#donate"');
  });

  it("without a single entry says so, and draws no stream", () => {
    const html = page(empty.props);
    expect(textOf(html).match(/Belum ada donasi yang tercatat/g)).toHaveLength(2);
    expect(html).not.toMatch(/id="(aliran|bulan|putar)"|<table/);
  });

  it("doesn't name a tool as in use that we stopped using", () => {
    expect(textOf(page(today.props))).toContain(
      "Apify (scraper), yang tidak dipakai lagi sejak 13 November 2026",
    );
  });
});
