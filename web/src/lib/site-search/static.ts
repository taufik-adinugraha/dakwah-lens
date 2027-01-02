/**
 * What the search knows without the database: the pages of the site, the du'a, the course, the atlas and the shelf of the
 * kitab. Ilmu Waris, the inheritance calculator, is hidden by the owner's choice and must not be added.
 */
import messages from "../../../messages/id.json";

import atlas from "@/data/search-atlas.json";
import lessons from "@/data/search-lessons.json";
import { ATLAS_URL } from "@/lib/atlas";
import { BRIEFING_GROUPS } from "@/lib/briefing-data";
import { slugifyGroup } from "@/lib/dashboard-metrics";
import { formatIdDate } from "@/lib/date-id";
import { type Dua, duaAnchor, PUBLISHED, sourceLine, TOPICS } from "@/lib/doa";
import { DZIKIR_TOPIC, dzikirOf, dzikirPath, placeOfDzikir, standsUnder, TIMES } from "@/lib/dzikir";
import { type KitabReference, MAX_AYAT, surahName, surahNames } from "@/lib/kitab-reference";
import type { MediaVideo as Video } from "@/lib/media-videos";
import { videoPath } from "@/lib/video";
import { SHELF } from "@/sky/pages/kitab/shelf";

import type { SiteEntry } from "./things";

const { About, Auth, Briefing, Contact, Discussion, Doa, Dzikir, Flyers, HowItWorks, Kitab, Media, MediaVideo } = messages;
const { KhutbahKultum, MyProgress, Privacy, SavedBook, Terms, Transparency } = messages;
const plain = (words: string) => words.replace(/<[^>]+>/g, "");

/** The pages of the site: the address, the name, what the page says about itself, and other words people use for it. */
const PAGES: [string, string, string, string][] = [
  ["/briefings", Briefing.page_title, Briefing.page_description, "briefing materi ceramah topik tema"],
  ["/khutbah-kultum", KhutbahKultum.heading, KhutbahKultum.meta_description, "perpustakaan khutbah jumat kultum kajian kisah naskah ceramah jumatan khatib arsip"],
  ["/flyers/public", Flyers.page_title_public, Flyers.meta_description_public, "poster gambar status story ig instagram wa"],
  ["/media", plain(Media.title), Media.meta_description, "poster gambar"],
  ["/media/video", MediaVideo.meta_title, MediaVideo.meta_description, "youtube tiktok reels shorts film nonton"],
  ["/doa", Doa.title, "", "dzikir wirid kumpulan"],
  ["/kitab", Kitab.page_title, Kitab.meta_description, "dalil ayat hadits tafsir rujukan"],
  ["/radar", Briefing.explore_page_title, Briefing.explore_subtitle, "statistik grafik angka sentimen trending viral berita"],
  ["/discussions", plain(Discussion.discussions_title), Discussion.discussions_index_subtitle, "forum komentar tanya jawab"],
  [ATLAS_URL, "Atlas Sejarah Islam", "", "peta globe dunia islam kota"],
  ["/dashboard", MyProgress.meta_title, "", "progress kemajuan riwayat tersimpan"],
  ["/saved", SavedBook.meta_title, "", "simpanan bookmark favorit tersimpan"],
  ["/about", About.page_title, "", "tentang kami siapa pembuat pendiri yayasan"],
  ["/how-it-works", HowItWorks.page_title.split(" — ")[0], "", "ai sumber data teknologi metode"],
  ["/transparency", Transparency.page_title, "", "biaya keuangan laporan"],
  ["/contact", Contact.page_title, "", "kontak email alamat saran kritik lapor bantuan"],
  ["/privacy", Privacy.page_title, "", "kebijakan data pribadi"],
  ["/terms", Terms.page_title, "", "syarat hak cipta izin pakai"],
  ["/login", Auth.page_title_signin, "", "login daftar akun password kata sandi lupa"],
];

/** The pages of the course, by what somebody would call them. */
const COURSE: [string, string, string][] = [
  ["/belajar/id/quran", "Belajar Al-Qur'an", "kursus pelajaran mengaji ngaji membaca memahami tajwid"],
  ["/belajar/id/quran/kurikulum", "Kurikulum Belajar Al-Qur'an", "urutan pelajaran materi"],
  ["/belajar/id/konsep", "Konsep bahasa Arab Al-Qur'an", "nahwu shorof sharaf tata bahasa grammar"],
  ["/belajar/id/kosakata", "Kosakata Al-Qur'an", "kata arti kamus mufradat hafalan"],
];

/** The year as the atlas counts it, both ways. */
export function inYears(year: number): string {
  const hijri = Math.max(1, Math.round((year - 621.57) * 1.0307));
  return year < 0 ? `${-year} SM` : year < 622 ? `${year} M` : `${year} M, sekitar ${hijri} H`;
}

type Row = (string | number)[];
const PLACES = new Map((atlas.places as Row[]).map(([id, name]) => [id, String(name)]));
const on = (id: string | number, more: string | number = "") => `${ATLAS_URL}#${id}${more === "" ? "" : `-${more}`}`;

function ofTheAtlas(): SiteEntry[] {
  const places = (atlas.places as Row[]).map(([id, name, what]): SiteEntry => {
    return { title: String(name), text: String(what), thing: { group: "atlas", kind: "place", href: on(id) } };
  });
  const seen = new Set<string>();
  const stories = (atlas.stories as Row[]).flatMap(([place, year, title, text]): SiteEntry[] => {
    const href = on(place, year);
    // Two stories of one year have one address, which opens the first.
    if (seen.has(href)) return [];
    seen.add(href);
    const detail = `${PLACES.get(place)}, ${inYears(Number(year))}`;
    return [{ title: String(title), names: PLACES.get(place), text: String(text), boost: 0.5, thing: { group: "atlas", kind: "story", href, detail } }];
  });
  const events = (atlas.events as Row[]).map(([place, id, name, year]): SiteEntry => {
    const detail = `${PLACES.get(place)}, ${inYears(Number(year))}`;
    return { title: String(name), names: PLACES.get(place), boost: 0.6, thing: { group: "atlas", kind: "event", href: on(place, id), detail } };
  });
  const journeys = (atlas.journeys as Row[]).map(([id, name, , , about]): SiteEntry => {
    return { title: String(name), text: String(about), thing: { group: "atlas", kind: "journey", href: on("bola", id) } };
  });
  const buildings = (atlas.buildings as Row[]).map(([id, name, city, when]): SiteEntry => {
    const detail = when === "kini" ? String(city) : `${city}, ${when}`;
    return { title: String(name), names: `${city} masuk bangunan 3d`, thing: { group: "atlas", kind: "building", href: on("ruang", id), detail } };
  });
  return [...places, ...journeys, ...buildings, ...events, ...stories];
}

function ofTheCourse(): SiteEntry[] {
  const thing = (kind: "course" | "surah" | "ayah" | "concept" | "word", href: string, more = {}) =>
    ({ group: "belajar", kind, href, ...more }) as const;
  const surahs = new Map((lessons.surahs as Row[]).map(([slug, name]) => [slug, String(name)]));
  return [
    ...COURSE.map(([href, title, names]): SiteEntry => ({ title, names, boost: 1.2, thing: thing("course", href) })),
    ...(lessons.surahs as Row[]).map(([slug, name]): SiteEntry => {
      return { title: `Surah ${name}`, names: "surat", boost: 1.2, thing: thing("surah", `/belajar/id/quran/${slug}`) };
    }),
    ...(lessons.ayat as Row[]).map(([slug, n, arabic, meaning]): SiteEntry => {
      const title = `${surahs.get(slug)}: ${n}`;
      return { title, names: `ayat ${arabic}`, text: String(meaning), thing: thing("ayah", `/belajar/id/quran/${slug}/${n}`, { arabic }) };
    }),
    ...(lessons.concepts as Row[]).map(([id, title, summary]): SiteEntry => {
      return { title: String(title), names: "bahasa arab", text: String(summary), thing: thing("concept", `/belajar/id/konsep/${id}`) };
    }),
    // A word of the Qur'an is for somebody who asks for it, seldom for one who looks for a talk: it comes late.
    ...(lessons.words as Row[]).map(([arabic, latin, meaning], i): SiteEntry => {
      const more = { arabic, detail: String(latin) };
      return { title: String(meaning), names: `${latin} ${arabic}`, boost: 0.35, foreign: true, thing: thing("word", `/belajar/id/kosakata/kata/${i + 1}`, more) };
    }),
  ];
}

function ofTheDoa(): SiteEntry[] {
  const themes = (tags: string[]) => TOPICS.filter((t) => tags.includes(t.slug)).map((t) => t.query);
  return [
    ...TOPICS.map((t): SiteEntry => {
      return { title: t.query, text: t.lead, boost: 1.4, thing: { group: "doa", kind: "doa_topic", object: t.slug, href: `/doa/${t.slug}` } };
    }),
    ...TIMES.map((time): SiteEntry => {
      const names = `zikir doa ${dzikirOf(time).map((d) => d.name).join(" ")}`;
      return { title: Dzikir[time], names, text: Dzikir[`${time}_when`], boost: 1.5, thing: { group: "doa", kind: "doa_topic", object: `dzikir-${time}`, href: dzikirPath(time) } };
    }),
    ...PUBLISHED.map((d): SiteEntry => {
      const anchor = duaAnchor(d.entries[0]);
      const topic = TOPICS.find((t) => d.tags.includes(t.slug) && standsUnder(t.slug, anchor))!;
      const href = (topic.slug === DZIKIR_TOPIC && placeOfDzikir(anchor)) || `/doa/${topic.slug}#${anchor}`;
      // A prayer from two books is found by the words of both, and quoted as it stands on its page.
      const all = (of: (e: Dua) => string | undefined) => [...new Set(d.entries.map(of))].join(" ");
      return {
        title: "",
        names: [all((e) => e.transliteration), d.arabic, ...themes(d.tags)].join(" "),
        text: all((e) => e.translation_id),
        foreign: true,
        thing: { group: "doa", kind: "doa", object: topic.slug, href, detail: sourceLine(d), quote: d.translation_id, named: false },
      };
    }),
  ];
}

/** A verse or a hadith that was asked for by its number: "2:282", "Bukhari 1469". */
export function passageEntry(ref: KitabReference): SiteEntry {
  if (ref.corpus === "quran") {
    const verses = ref.from === ref.to ? `${ref.from}` : `${ref.from}-${ref.to}`;
    return { title: `${surahName(ref.surah)}: ${verses}`, thing: { group: "kitab", kind: "quran", href: `/kitab?q=${ref.surah}%3A${verses}`, detail: `surah ke-${ref.surah}` } };
  }
  const name = (Kitab as Record<string, string>)[`kitab_${ref.corpus}_title`];
  const title = `${name} ${ref.number}${ref.letter ?? ""}`;
  return { title, thing: { group: "kitab", kind: "hadith", href: `/kitab?${new URLSearchParams({ q: `${ref.corpus} ${ref.number}${ref.letter ?? ""}` })}` } };
}

/** Each kitab of the library, and each surah by its name: the first verses, read from the database at no cost. */
function ofTheKitab(): SiteEntry[] {
  const names = Kitab as Record<string, string>;
  const books = SHELF.map((corpus): SiteEntry => {
    return { title: names[`kitab_${corpus}_title`], names: "kitab", thing: { group: "kitab", kind: "book", href: `/kitab?kitab=${corpus}` } };
  });
  const surahs = surahNames().map(([name, ...others], i): SiteEntry => {
    const href = `/kitab?${new URLSearchParams({ q: `${name} 1-${MAX_AYAT}` })}`;
    return { title: `Surah ${name}`, names: ["surat", ...others].join(" "), thing: { group: "kitab", kind: "quran", href, detail: `surah ke-${i + 1}` } };
  });
  // The one verse that people look for by a name.
  const throne: SiteEntry = { title: "Ayat Kursi", names: "ayatul al-baqarah 255", boost: 1.2, thing: { group: "kitab", kind: "quran", href: "/kitab?q=2%3A255", detail: "Al-Baqarah: 255" } };
  return [...books, throne, ...surahs];
}

export function videoEntry(v: Video): SiteEntry {
  // As the Video page names it: the series, and of the news the day.
  const series = v.about ?? MediaVideo[`series_${v.series}`];
  const day = formatIdDate(new Date(v.published), { timeZone: "Asia/Jakarta", day: "numeric", month: "long" });
  return {
    title: v.title,
    names: [series, v.place?.name, ...(v.topics ?? [])].filter(Boolean).join(" "),
    text: v.blurb,
    boost: 1.1,
    thing: { group: "video", kind: "video", href: videoPath(v.youtubeId), cover: { youtubeId: v.youtubeId, shape: v.shape }, detail: v.series === "kabar" ? `${series}, ${day}` : series },
  };
}

export function staticEntries(): SiteEntry[] {
  const pages = PAGES.map(([href, title, text, names]): SiteEntry => {
    return { title, text, names, boost: 1.1, thing: { group: "halaman", kind: "page", href } };
  });
  const themes = BRIEFING_GROUPS.map((name): SiteEntry => {
    return { title: name, names: "tema topik", thing: { group: "halaman", kind: "theme", href: `/groups/${slugifyGroup(name)}` } };
  });
  return [...pages, ...themes, ...ofTheDoa(), ...ofTheAtlas(), ...ofTheCourse(), ...ofTheKitab()];
}
