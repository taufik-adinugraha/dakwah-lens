import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";

import { JsonLd } from "@/components/JsonLd";
import { dzikirOf } from "@/lib/dzikir";
import { localeAlternates, SITE_URL } from "@/lib/seo";
import { breadcrumbSchema } from "@/lib/seo-schema";
import { shared } from "@/lib/share";
import { oldPlaces } from "@/sky/pages/dzikir-pintu/old";
import { DzikirPintuView } from "@/sky/pages/dzikir-pintu/View";

/** The door to the two lists. Until January 2027 the du'a themselves stood here: old links to one of them go on to its place. */
const PATH = "/doa/pagi-petang";
const TITLE = "Dzikir Pagi dan Petang: Arab, Latin dan Artinya Sesuai Sunnah";

type Props = PageProps<"/[locale]/doa/pagi-petang">;

const names = (time: "pagi" | "petang") => dzikirOf(time).map(({ id, name, times }) => ({ id, name, times }));

const description = () =>
  `${names("pagi").length} bacaan dzikir pagi dan ${names("petang").length} bacaan dzikir petang, berurutan: tulisan Arab, latin, arti, ` +
  "jumlah bacaan dan sumber haditsnya, dengan audio dan penghitung.";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return {
    title: TITLE,
    description: description(),
    alternates: localeAlternates({ locale, canonicalPath: PATH, hasEn: false, canonicalLocale: "id" }),
    openGraph: shared({ locale, picture: PATH, title: TITLE, description: description() }),
  };
}

export default async function DzikirPintuPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Dakwah-Lens", url: `${SITE_URL}/id` },
          { name: "Kumpulan Doa Harian", url: `${SITE_URL}/id/doa` },
          { name: "Dzikir Pagi dan Petang", url: `${SITE_URL}/id${PATH}` },
        ])}
      />
      <DzikirPintuView lists={{ pagi: names("pagi"), petang: names("petang") }} old={oldPlaces()} />
    </>
  );
}
