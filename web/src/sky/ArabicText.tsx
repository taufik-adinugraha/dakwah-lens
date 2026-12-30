import type { ComponentProps, ElementType } from "react";

import { keepPauses, openTanwin } from "./arabic";

/**
 * Arabic from our data, never typed in a page: its language and direction, the font and line height of
 * `.ar`, the open tanwin as the mushaf has it, and every pause mark beside its word. A page script that puts Arabic on the screen itself
 * takes it from an ArabicText in the page, or runs it through `openTanwin` first.
 */
export function ArabicText({
  as: Tag = "p",
  className,
  children,
  ...rest
}: Omit<ComponentProps<"p">, "children" | "lang" | "dir"> & { as?: ElementType; children: string }) {
  return (
    <Tag className={className ? `ar ${className}` : "ar"} lang="ar" dir="rtl" {...rest}>
      {keepPauses(openTanwin(children))}
    </Tag>
  );
}
