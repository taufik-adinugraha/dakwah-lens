/* The ledger of /transparency, from the rows of the two tables. Only invoiced costs count as spending (VPS, domain,
 * subscriptions, top-ups); the use of each API is on /admin/system/api-costs. */

export type Month = {
  /** `2026-05`, in Jakarta's time. */
  month: string;
  in: number;
  out: number;
};
/** `donor` is null for somebody who asks not to be named: the name then never leaves the server. */
export type Donation = { date: string; amount: number; donor: string | null; channel: string | null };
export type Books = {
  /** From the first month with money to the last, without holes; the oldest first. */
  months: Month[];
  /** The newest first. */
  donations: Donation[];
};

type DonationRow = {
  receivedAt: Date;
  amountIdr: number;
  donor: string | null;
  isAnonymous: boolean;
  channel: string | null;
};
type CostRow = { periodStart: Date; amountIdr: number };

const JAKARTA = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const day = (date: Date) => JAKARTA.format(date);

const next = (month: string) => {
  const [y, m] = month.split("-").map(Number);
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
};

export function booksOf(donations: DonationRow[], costs: CostRow[]): Books {
  const sums = new Map<string, Month>();
  const add = (date: Date, side: "in" | "out", amount: number) => {
    const month = day(date).slice(0, 7);
    const sum = sums.get(month) ?? { month, in: 0, out: 0 };
    sum[side] += amount;
    sums.set(month, sum);
  };
  for (const d of donations) add(d.receivedAt, "in", d.amountIdr);
  for (const c of costs) add(c.periodStart, "out", c.amountIdr);

  const known = [...sums.keys()].sort();
  const months: Month[] = [];
  for (let m = known[0]; m && m <= known[known.length - 1]; m = next(m))
    months.push(sums.get(m) ?? { month: m, in: 0, out: 0 });

  return {
    months,
    donations: donations
      .map((d) => ({
        date: day(d.receivedAt),
        amount: d.amountIdr,
        donor: d.isAnonymous ? null : d.donor?.trim() || null,
        channel: d.channel,
      }))
      .sort((a, b) => b.date.localeCompare(a.date)),
  };
}

/** The stream has room for a year. What is older becomes one ribbon: the total stays the total. */
export const MOST_MONTHS = 12;
export function forStream(months: Month[]): (Month & { earlier: boolean })[] {
  const all = months.map((m) => ({ ...m, earlier: false }));
  if (all.length <= MOST_MONTHS) return all;
  const older = all.slice(0, all.length - MOST_MONTHS + 1);
  const sum = (side: "in" | "out") => older.reduce((n, m) => n + m[side], 0);
  return [
    { month: older[older.length - 1].month, in: sum("in"), out: sum("out"), earlier: true },
    ...all.slice(older.length),
  ];
}
