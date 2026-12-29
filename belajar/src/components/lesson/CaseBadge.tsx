import type { CaseState } from "@/content/schema";
import { CASE_META } from "@/lib/cases";
import type { Token } from "@/lib/terms";

import { MixedText } from "../library/MixedText";
import { TermText } from "../library/TermText";

/**
 * The case's gesture shape as an SVG at 1em, filled with the case colour
 * (shape vs its chip tint is 4.17–7.20:1). A Unicode glyph at chip size was
 * ~8px tall, so ▲ and ▼ differed only by orientation; a drawn shape stays
 * legible at every text size. Decorative: the label beside it carries the
 * meaning, so it is hidden from assistive tech.
 */
export function CaseShape({ state, className }: { state: CaseState; className?: string }) {
  const color = CASE_META[state].color;
  const cls = `inline-block h-[1em] w-[1em] shrink-0 ${className ?? ""}`;
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" className={cls}>
      {state === "marfu" && <polygon points="8,1.5 15,14 1,14" style={{ fill: color }} />}
      {state === "manshub" && <polygon points="8,0.5 15.5,8 8,15.5 0.5,8" style={{ fill: color }} />}
      {state === "majrur" && <polygon points="1,2 15,2 8,14.5" style={{ fill: color }} />}
      {state === "majzum" && <circle cx="8" cy="8" r="6.5" style={{ fill: color }} />}
      {state === "mabni" && <rect x="1.75" y="1.75" width="12.5" height="12.5" style={{ fill: color }} />}
      {state === "none" && (
        <circle cx="8" cy="8" r="5.75" style={{ fill: "none", stroke: color, strokeWidth: 1.5 }} />
      )}
    </svg>
  );
}

/** The chip (owner 2026-12-29: "the text inside this kind of content better to be centered"): the shape, the
 *  label and the sign centred, the sign on a line of its own when they don't fit on one, so its corners are
 *  round without being half circles, and no dot stands between the two (it was left hanging at the start of
 *  the second line). */
const CHIP =
  "inline-flex max-w-full flex-wrap items-center justify-center gap-x-[0.7rem] gap-y-0.5 rounded-[1.35rem] border-[1.5px] px-4 py-1 text-center text-sm font-semibold";

/**
 * Case chip: case-colour tint, ink label, 1.5px case-colour border, shape
 * then label then sign — never colour alone (WCAG 1.4.1). In a quiz the label
 * and the sign carry their Arabic from the verified term table ("majrur
 * (مَجْرُور) kasrah (كَسْرَة)", content/quiz; operator 2026-10-10: "write the
 * arabic word in quiz as well").
 */
export function CaseBadge({
  state,
  sign,
  label,
  labelTokens,
  signTokens,
}: {
  state: CaseState;
  sign?: string;
  label?: string;
  /** A word card's label and sign as marked tokens (2026-10-12: "majrūr (مَجْرُور) · kasrah (كَسْرَة)",
   *  the term table's Arabic; a letter sign as the ayah writes it, "ya' (ي)"): they win over
   *  `label` / `sign`. */
  labelTokens?: Token[] | null;
  signTokens?: Token[] | null;
}) {
  const m = CASE_META[state];
  if (labelTokens || signTokens) {
    return (
      <span className={`${CHIP} ${m.className}`}>
        <CaseShape state={state} />
        <span>{labelTokens ? <TermText tokens={labelTokens} links={false} /> : m.label}</span>
        {signTokens && signTokens.length ? (
          <span className="min-w-0 font-normal">
            <TermText tokens={signTokens} links={false} />
          </span>
        ) : null}
      </span>
    );
  }
  return (
    <span className={`${CHIP} ${m.className}`}>
      <CaseShape state={state} />
      {label ? (
        <span>
          <MixedText text={label} />
        </span>
      ) : (
        m.label
      )}
      {/* Not nowrap: "dibuangnya huruf 'illah (ya')" on one line made the word card wider than a phone
          (CI 2026-10-11); a long sign moves under the label (flex-wrap) and wraps there. */}
      {sign && sign !== "—" ? (
        <span className="min-w-0 font-normal">
          <MixedText text={sign} />
        </span>
      ) : null}
    </span>
  );
}
