import type { Asked, Shelf } from "@/lib/library";
import type { MaterialKind } from "@/lib/materials";

/** Every kind of material, in the order of the line, with its drawing (engine/ikon.js), as the hub of the week has it. */
export const DRAWINGS = {
  khutbah: "khutbah",
  kultum: "kultum",
  kajian: "kajian",
  kisah: "kisah",
  content: "video",
  home: "rumah",
  genz: "kampus",
  action: "aksi",
  fiqh: "timbangan",
  tafsir: "pena",
} as const satisfies Record<MaterialKind, string>;
export const KINDS = Object.keys(DRAWINGS) as MaterialKind[];

/** The two that hang on the rack as scrolls. */
export type Scroll = "khutbah" | "kultum";
export const SCROLLS = ["khutbah", "kultum"] as const satisfies readonly Scroll[];
export const isScroll = (kind: MaterialKind): kind is Scroll => kind === "khutbah" || kind === "kultum";
/** Articles of their own, outside the themes. */
export const hasThemes = (kind: MaterialKind) => kind !== "fiqh" && kind !== "tafsir";

export type Week = { start: string; name: string; now: boolean };

/** What the list shows. No shelf: the scrolls of the week themselves, which stand in the page. */
export type Shown = { asked: Asked; shelf: Shelf | null; trouble?: "busy" | "broken" };

/** A plain list: one kind of one week. */
export const isPlain = ({ theme, query }: Asked) => !theme && !query;

type Query = Record<string, string | string[] | undefined>;
const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

/**
 * What an address asks for: `?jenis=kajian&tema=ekonomi-bisnis&q=utang`. Of the addresses from before there were more
 * than two kinds, `?tab=kultum` and `?week=` mean what they meant, and `?theme=` is the scroll that hangs in front.
 */
export function askedOf(query: Query, themes: readonly { slug: string }[]): Omit<Asked, "week"> & { scroll: Scroll } {
  const scroll = one(query.tab) === "kultum" ? "kultum" : "khutbah";
  const kind = KINDS.find((k) => k === one(query.jenis)) ?? scroll;
  const theme = themes.find(({ slug }) => slug === one(query.tema))?.slug ?? null;
  return {
    kind,
    theme: hasThemes(kind) ? theme : null,
    query: one(query.q).trim().slice(0, 120),
    scroll: isScroll(kind) ? kind : scroll,
  };
}

/** What stands in the address; `week` only when somebody chose one. */
export function askedQuery({ kind, week, theme, query }: Asked): Record<"week" | "tab" | "jenis" | "tema" | "q", string | null> {
  return {
    week,
    tab: kind === "kultum" ? kind : null,
    jenis: isScroll(kind) ? null : kind,
    tema: theme,
    q: query || null,
  };
}

/** The address of the library, without its language. */
export function libraryPath(asked: Partial<Asked>): string {
  const query = Object.entries(askedQuery({ kind: "khutbah", week: null, theme: null, query: "", ...asked }));
  const said = new URLSearchParams(query.flatMap(([name, value]) => (value ? [[name, value]] : [])));
  return `/khutbah-kultum${said.size ? `?${said}` : ""}`;
}
