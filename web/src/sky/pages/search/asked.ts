import type { Answer, Group } from "@/lib/site-search";

/** What stands in the address: `?q=words` and, for all results of one kind, `&jenis=doa`. */
export type Asked = { query: string; only: Group | null };

/** What the page shows. `busy`: too many searches from one address; `broken`: the search could not be reached. */
export type Shown = Asked & { answer: Answer | null; trouble?: "busy" | "broken" };

/** As many lines of each kind at first, and of one kind alone. */
export const EACH = 4;
export const ALL = 60;

/** The address of a search, without its language. */
export function searchPath(query: string, only?: Group): string {
  const asked = new URLSearchParams({ q: query, ...(only && { jenis: only }) });
  return query ? `/cari?${asked}` : "/cari";
}

/** The search in the texts of the kitab itself. Each one costs a call to the model that knows their meaning, so it runs
 *  only when somebody asks for the books. */
export const inTheBooks = (query: string) => `/kitab?${new URLSearchParams({ q: query })}`;
