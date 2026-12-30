import { useLocale, useTranslations } from "next-intl";

import { SkyLink } from "@/sky/SkyLink";

import type { SourceData, Story } from "./data";
import { TONES } from "./tone-lines";
import { ToneSign } from "./ToneSign";

/** The four closest stand larger, as on the front page of a newspaper. */
const LEAD = 4;

/**
 * The posts closest to what dakwah needs, on a sheet of newspaper. The first ones stand in the page. With
 * a script the rest comes from /api/radar/<platform> when somebody asks for more; without one the same
 * links open the page with all of them.
 */
export function Stories(props: SourceData) {
  const { platform, scope, region, total, stories, storyCounts, toneFilter, allStories } = props;
  const t = useTranslations("RadarSource");
  const r = useTranslations("Radar");
  const locale = useLocale();
  const n = (value: number) => value.toLocaleString(locale);
  const here = new URLSearchParams();
  if (region) here.set("region", region);
  else if (scope !== "all") here.set("scope", scope);
  const link = (more: Record<string, string>) => {
    const query = new URLSearchParams([...here, ...Object.entries(more)]).toString();
    return `/radar/${platform}${query ? `?${query}` : ""}#daftar`;
  };
  return (
    <section className="bacaan" id="daftar" aria-labelledby="h-baca">
      <h2 className="gelar" id="h-baca">
        {t.rich("stories_title", { b: (words) => <b className="rona">{words}</b> })}
      </h2>
      <p className="ket">
        {total > storyCounts.all ? t("stories_note", { shown: n(storyCounts.all), total: n(total) }) : t("stories_note_all")}
      </p>
      <nav className="pilihan" aria-label={t("stories_label")} id="pilih-nada">
        {([null, ...TONES] as const).map((tone) => (
          <SkyLink
            key={tone ?? "all"}
            href={link(tone ? { nada: tone } : {})}
            data-n={tone ?? ""}
            aria-current={tone === toneFilter ? "true" : undefined}
          >
            {/* the key to the signs in the list below */}
            {tone && <ToneSign tone={tone} />}
            {tone ? r(tone) : t("tone_all")} <small>{n(tone ? storyCounts[tone] : storyCounts.all)}</small>
          </SkyLink>
        ))}
      </nav>
      <div className="koran-l" id="koran" aria-live="polite" data-url={`/api/radar/${platform}${here.size ? `?${here}` : ""}`}>
        <ul className="utama">
          {stories.slice(0, LEAD).map((story, i) => (
            <Item key={i} story={story} />
          ))}
        </ul>
        <ul>
          {stories.slice(LEAD).map((story, i) => (
            <Item key={i} story={story} />
          ))}
        </ul>
        <p id="kosong" hidden={stories.length > 0}>
          {t("stories_none", { tone: toneFilter ? r(toneFilter).toLowerCase() : "" })}
        </p>
      </div>
      <p className="deret">
        <SkyLink
          className="tombol"
          id="lagi"
          hidden={allStories}
          href={link({ ...(toneFilter ? { nada: toneFilter } : {}), daftar: "semua" })}
        >
          {t("more")}
        </SkyLink>
      </p>
      <p className="ket" id="gagal" role="status" data-pesan={t("failed")} />
    </section>
  );
}

function Item({ story }: { story: Story }) {
  const t = useTranslations("RadarSource");
  const r = useTranslations("Radar");
  const inside = (
    <>
      <span>{story.title}</span>
      <small>
        {story.tone && <ToneSign tone={story.tone} />}
        <span>
          {[story.author, story.theme, story.match !== null && t("match", { percent: story.match })].filter(Boolean).join(" · ")}
        </span>
        {story.tone && <span className="sr">, {t("tone_of", { tone: r(story.tone).toLowerCase() })}</span>}
      </small>
    </>
  );
  return (
    <li>
      {story.url ? (
        <a href={story.url} target="_blank" rel="noopener noreferrer">
          {inside}
        </a>
      ) : (
        <div>{inside}</div>
      )}
    </li>
  );
}
