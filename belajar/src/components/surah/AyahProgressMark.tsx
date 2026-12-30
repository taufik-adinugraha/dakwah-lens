"use client";

import { CheckCircle2 } from "lucide-react";
import { useTranslations } from "next-intl";

import { useProgress } from "@/hooks/useProgress";
import { exercisesDone } from "@/lib/autoplay/exercises";

/** How far this browser is with an ayah's exercises (`ids`, useProgress): "2 dari 4 latihan", and the check
 *  only once every one of them is done. Nothing before the first. */
export function AyahProgressMark({ ids }: { ids: readonly string[] }) {
  const t = useTranslations("Surah");
  const { progress } = useProgress();
  const done = exercisesDone(progress, ids);
  if (done === 0) return null;
  if (done < ids.length) return <span className="mt-1 block text-sm text-ink-muted">{t("exercises_done", { done, total: ids.length })}</span>;
  return (
    <span className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-forest">
      <CheckCircle2 aria-hidden="true" className="h-5 w-5 shrink-0" />
      {t("ayah_done")}
    </span>
  );
}
