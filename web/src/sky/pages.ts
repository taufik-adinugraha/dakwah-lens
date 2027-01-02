/**
 * What the frame has to know about each page: which part of the site it belongs to (its colour, and
 * the name that is marked in the header) and which kind of sky it has. The address decides, so header
 * and <html> are right on the server already. One line per page; a new page gets its line here.
 */
export type Part = "atlas" | "video" | "bahan" | "belajar" | "kitab";

export type PageLook = {
  /** `<html data-halaman>`: the page's own css stands under this name (README.md, step 4). */
  name: string;
  /** `<html data-bagian>`: the colour of the page (styles/warna.css). */
  part: Part;
  /** The part is marked in the header, with the small Earth beside it. */
  marked: boolean;
  /** `ruang`: climbs from the ground into the deep sky (engine/ruang.js). `bilah`: only the header and
   *  the foot of those pages. `none`: the page has a sky of its own (home). */
  sky: "ruang" | "bilah" | "none";
  /** Reading pages: `<html data-baca>`. */
  reading?: "1" | "bawah";
  /** The page one step up: where the arrow back leads somebody who came from outside (a shared link, Google); home without it. */
  above?: string;
};

const page = (name: string, part: Part, more: Partial<PageLook> = {}): PageLook => ({
  name,
  part,
  marked: false,
  sky: "ruang",
  ...more,
});
const marked = { marked: true };

const PAGES: readonly (readonly [RegExp, PageLook])[] = [
  [/^\/$/, page("home", "atlas", { sky: "none" })],
  [/^\/about$/, page("about", "kitab")],
  [/^\/how-it-works$/, page("how-it-works", "bahan")],
  [/^\/transparency$/, page("transparency", "atlas")],
  [/^\/contact$/, page("contact", "atlas")],
  [/^\/privacy$/, page("privacy", "atlas")],
  [/^\/terms$/, page("terms", "atlas")],
  [/^\/login$/, page("login", "atlas")],
  [/^\/login\/reset$/, page("reset", "atlas", { above: "/login" })],
  [/^\/auth\/verify$/, page("verify", "atlas", { above: "/login" })],
  [/^\/briefings$/, page("briefings", "bahan", marked)],
  [/^\/(briefings|d)\/[^/]+$/, page("briefing", "bahan", { ...marked, above: "/briefings" })],
  [/^\/(briefings|d)\/[^/]+\/.+$/, page("deliverable", "bahan", { ...marked, reading: "1", above: "/briefings" })],
  [/^\/m\/[^/]+$/, page("room", "bahan", { ...marked, reading: "bawah", above: "/briefings" })],
  [/^\/m\/[^/]+\/.+$/, page("room-mail", "bahan", { ...marked, above: "/discussions" })],
  [/^\/discussions$/, page("discussions", "bahan", { ...marked, above: "/briefings" })],
  [/^\/khutbah-kultum$/, page("khutbah-kultum", "bahan", { ...marked, above: "/briefings" })],
  [/^\/radar$/, page("radar", "bahan", { ...marked, above: "/briefings" })],
  [/^\/radar\/.+$/, page("radar-source", "bahan", { ...marked, above: "/radar" })],
  [/^\/groups\/.+$/, page("topic", "bahan", { ...marked, above: "/radar" })],
  [/^\/flyers\/public$/, page("flyers", "bahan", { ...marked, above: "/briefings" })],
  [/^\/media$/, page("media", "bahan", { ...marked, above: "/briefings" })],
  [/^\/media\/video$/, page("videos", "video", marked)],
  [/^\/media\/video\/.+$/, page("video", "video", { ...marked, reading: "bawah", above: "/media/video" })],
  [/^\/kitab$/, page("kitab", "kitab", marked)],
  [/^\/doa$/, page("doa", "kitab", { ...marked, above: "/kitab" })],
  [/^\/doa\/pagi-petang$/, page("dzikir-pintu", "kitab", { ...marked, above: "/doa" })],
  [/^\/doa\/dzikir-(pagi|petang)$/, page("dzikir", "kitab", { ...marked, reading: "1", above: "/doa/pagi-petang" })],
  [/^\/doa\/.+$/, page("doa-topic", "kitab", { ...marked, reading: "1", above: "/doa" })],
  [/^\/cari$/, page("search", "atlas")],
  [/^\/saved$/, page("saved", "kitab", { above: "/dashboard" })],
  [/^\/dashboard$/, page("dashboard", "belajar", { sky: "bilah" })],
];

/** An address nobody has a page for. */
const LOST = page("lost", "atlas");

/** `pathname` with or without its language: `/id/about`, `/about`. */
export function pageLook(pathname: string | null): PageLook {
  const path = (pathname ?? "/").replace(/^\/(id|en)(?=\/|$)/, "").replace(/\/+$/, "") || "/";
  return PAGES.find(([address]) => address.test(path))?.[1] ?? LOST;
}
