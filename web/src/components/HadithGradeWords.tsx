import { useTranslations } from "next-intl";

import { hadithGrade } from "@/lib/hadith-grade";

/** ", dinilai lemah" right after a hadith's number, where the book's own text says so. */
export function HadithGradeWords({ corpus, arabic }: { corpus: string; arabic: string }) {
  const t = useTranslations("Kitab");
  const grade = hadithGrade(corpus, arabic);
  return grade && <span className="font-semibold text-ink">, {t(`grade_${grade}`)}</span>;
}
