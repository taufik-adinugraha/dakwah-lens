import { Star } from "@/components/Star";
import { MixedText } from "@/components/library/MixedText";
import { Link } from "@/i18n/navigation";
import { introHref } from "@/lib/routes";
import { BA_FATHAH } from "@/lib/star";

/**
 * The door to LESSON ZERO — "Pengantar: harakat dan tiga jenis kata", the curriculum's lesson
 * with no ayah that opens the course (kurikulum-dasar.md decision 1, operator-approved
 * 2026-10-13) — listed FIRST on the track page and on the page of the surah that hosts it
 * (Al-Fatihah), before ayah 1: a learner who has never read a harakah starts here, and ayah 1
 * no longer opens with the primer. All of it is ONE link, and its golden button is the page's one main step.
 * Its star carries ba with fathah, as on the front page (owner 2026-12-29); it cites no Arabic, the lesson has
 * no ayah. Text through MixedText: nothing is cut inside a word.
 */
export function IntroCard({ eyebrow, title, hint, cta }: { eyebrow: string; title: string; hint: string; cta: string }) {
  return (
    <Link href={introHref()} data-intro-card className="group flex items-start gap-4 sm:gap-6">
      <Star>{BA_FATHAH}</Star>
      <span className="block min-w-0">
        <span className="block text-sm text-ink-muted">{eyebrow}</span>
        <span className="block font-display text-2xl text-ink group-hover:underline group-hover:decoration-1 group-hover:underline-offset-8">
          <MixedText text={title} />
        </span>
        <span className="mt-1 block max-w-prose text-pretty text-base text-ink-muted">
          <MixedText text={hint} />
        </span>
        <span className="btn-primary mt-4">{cta}</span>
      </span>
    </Link>
  );
}
