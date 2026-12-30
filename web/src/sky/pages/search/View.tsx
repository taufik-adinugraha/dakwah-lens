import type { ReactNode } from "react";
import { useTranslations } from "next-intl";

import { WithMessages } from "@/sky/messages";
import { SHELF } from "@/sky/pages/kitab/shelf";

import type { Shown } from "./asked";
import { Search, type Start } from "./Search";
import { SearchScript } from "./SearchScript";

import "@/sky/styles/film.css";
import "./search.css";

/** One field for the whole site: the week's materials, the du'a, the videos, the atlas, the course, the kitab, the pages. */
export function SearchView(shown: Shown & Start) {
  const t = useTranslations("Search");
  return (
    <>
      <section id="awal" className="cari tepi" aria-labelledby="judul">
        <h1 className="gelar" id="judul">
          {t.rich("title", { b: (words: ReactNode) => <b className="rona">{words}</b> })}
        </h1>
        <WithMessages names={["Search"]}>
          <Search {...shown} books={SHELF.length} />
        </WithMessages>
      </section>
      <div className="celah darat-lagi" aria-hidden="true" />
      <SearchScript />
    </>
  );
}
