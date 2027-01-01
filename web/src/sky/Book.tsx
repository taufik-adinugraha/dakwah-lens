import { useTranslations } from "next-intl";

import { ArabicText } from "./ArabicText";
import { Arrow } from "./chrome/Marks";

export type Evidence = { source: string; arabic: string; translation: string; note: string };

/**
 * The book of evidences whose pages turn (styles/buku.css and bagian.css, engine/bagian.js: `buku`).
 * The list below it holds all of it: that is what is read without scripts, and by a screen reader.
 */
export function Book({ id, title, items }: { id: string; title: string; items: readonly Evidence[] }) {
  const t = useTranslations("Sky");
  return (
    <section className="dalil baca" id={id} aria-labelledby={`h-${id}`}>
      <h2 className="sr" id={`h-${id}`}>
        {title}
      </h2>
      <div className="buku" data-berikut={t("daleel_next")} data-sebelum={t("daleel_previous")}>
        <div className="kulit" aria-hidden="true" />
        <div className="terbuka">
          <div className="hal kiri" />
          <div className="hal kanan" />
        </div>
        <div className="lembar" hidden aria-hidden="true">
          <div />
          <div />
        </div>
        {/* With Arabic the pages turn as in a kitab: the next one is on the left. */}
        <button type="button" className="arah kiri" aria-label={t("daleel_next")}>
          <Arrow to="left" />
        </button>
        <button type="button" className="arah kanan" aria-label={t("daleel_previous")}>
          <Arrow to="right" />
        </button>
      </div>
      <ol className="sumber-dalil">
        {items.map(({ source, arabic, translation, note }) => (
          <li key={source}>
            <h3>{source}</h3>
            <ArabicText>{arabic}</ArabicText>
            <blockquote>{translation}</blockquote>
            <p>{note}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
