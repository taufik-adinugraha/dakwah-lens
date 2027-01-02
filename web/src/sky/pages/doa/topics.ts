import { duasForTopic, TOPICS } from "@/lib/doa";
import { DZIKIR_COUNT, DZIKIR_TOPIC } from "@/lib/dzikir";

/** The lantern of a topic: its name in one or two words (the same on the home page, `Home.doa_*`, and at the foot of Pustaka
    Kitab), the colour of its glass, and that colour as ink on the sky. */
const LANTERNS: Record<(typeof TOPICS)[number]["slug"], readonly [short: string, glass: string, ink: string]> = {
  ampunan: ["Ampunan", "#a3d9ff", "#a3d9ff"],
  perlindungan: ["Perlindungan", "#3363ff", "#bccbff"],
  tobat: ["Taubat", "#ab61ff", "#ddc0ff"],
  "wafat-kubur": ["Yang wafat", "#d1f3ff", "#d1f3ff"],
  "waktu-sulit": ["Saat susah", "#6857ff", "#ccc6ff"],
  syukur: ["Syukur", "#ffcc24", "#ffdf77"],
  rezeki: ["Rezeki", "#47ff97", "#8dffbe"],
  hidayah: ["Hidayah", "#faff73", "#fcffa8"],
  "pagi-petang": ["Pagi & petang", "#ff7729", "#ffbe98"],
  fitnah: ["Fitnah", "#42ecff", "#8af3ff"],
  sabar: ["Sabar", "#4dffdb", "#90ffe9"],
  "sakit-syifa": ["Orang sakit", "#ff66a3", "#ffb9d5"],
  safar: ["Bepergian", "#42b4ff", "#93d4ff"],
  "keluarga-anak": ["Anak & keluarga", "#ff6d57", "#ffbcb2"],
  ilmu: ["Ilmu", "#b8ff4d", "#d3ff90"],
  hutang: ["Hutang", "#ff70ff", "#ffb2ff"],
};

export type Lantern = {
  slug: string;
  /** What people search for, and the page's title: "Doa Minta Rezeki". */
  name: string;
  /** The same in two halves, the second one coloured. */
  parts: [string, string];
  lead: string;
  short: string;
  glass: string;
  ink: string;
  count: number;
};

export const lanternName = (slug: (typeof TOPICS)[number]["slug"]): string => LANTERNS[slug][0];

export function halvesOfTopic(name: string): [string, string] {
  const first = /^(?:Doa|Dzikir)(?: (?:Minta|untuk|Terhindar|Menuntut))? /.exec(name)?.[0] ?? "";
  return [first, name.slice(first.length)];
}

/** How much can be read behind a lantern: on its own page, or on the two of the dzikir. */
export const countOfTopic = (slug: string): number =>
  slug === DZIKIR_TOPIC ? DZIKIR_COUNT : duasForTopic(slug).length;

export const lanterns = (): Lantern[] =>
  TOPICS.map(({ slug, query, lead }) => {
    const [short, glass, ink] = LANTERNS[slug];
    return {
      slug,
      name: query,
      parts: halvesOfTopic(query),
      lead,
      short,
      glass,
      ink,
      count: countOfTopic(slug),
    };
  });
