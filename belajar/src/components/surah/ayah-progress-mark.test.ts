import { createElement, type ComponentProps } from "react";
import { NextIntlClientProvider } from "next-intl";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { availableExercises, exerciseProgressId } from "@/lib/autoplay/exercises";
import { quizAyah } from "@/lib/quiz-content";

import en from "../../../messages/en.json";
import id from "../../../messages/id.json";
import { AyahProgressMark } from "./AyahProgressMark";

// The server render reads no storage, so what the browser has kept is given to the hook.
let kept: Record<string, { score: number; at: number }> = {};
vi.mock("@/hooks/useProgress", () => ({ useProgress: () => ({ progress: kept, markDone: () => {} }) }));

const idsOf = (ayah: number) => availableExercises(quizAyah("al-fatihah", ayah)).map((k) => exerciseProgressId(`al-fatihah/${ayah}`, k));
const mark = (ayah: number, done: readonly string[], locale: "id" | "en" = "id") => {
  kept = Object.fromEntries(done.map((x) => [x, { score: 1, at: 1 }]));
  const intl: ComponentProps<typeof NextIntlClientProvider> = {
    locale,
    messages: { id, en }[locale],
    timeZone: "Asia/Jakarta",
    children: createElement(AyahProgressMark, { ids: idsOf(ayah) }),
  };
  const html = renderToStaticMarkup(createElement(NextIntlClientProvider, intl));
  return { text: html.replace(/<[^>]+>/g, ""), check: html.includes("<svg") };
};

describe("an ayah's mark on the surah page", () => {
  it("knows the exercises of Al-Fatihah 2 as the lesson names them", () => {
    expect(idsOf(2)).toEqual(["al-fatihah/2/kind", "al-fatihah/2/tap", "al-fatihah/2/sort", "al-fatihah/2/role"]);
  });

  it("does not call an ayah finished after one exercise", () => {
    expect(mark(2, ["al-fatihah/2/kind"])).toEqual({ text: "1 dari 4 latihan", check: false });
    expect(mark(2, ["al-fatihah/2/kind"], "en")).toEqual({ text: "1 of 4 exercises", check: false });
  });

  it("shows the check when all are done, and nothing before the first", () => {
    expect(mark(2, idsOf(2))).toEqual({ text: "Semua latihan selesai", check: true });
    expect(mark(2, [])).toEqual({ text: "", check: false });
  });

  it("reads older notes: what the page still has counts, an exercise that is gone or another ayah's does not", () => {
    // Before the warm-up came (2026-10-14) a learner had finished tap, sort and role, and a wazn exercise that is gone.
    expect(mark(2, ["al-fatihah/2/tap", "al-fatihah/2/sort", "al-fatihah/2/role", "al-fatihah/2/wazn"])).toEqual({ text: "3 dari 4 latihan", check: false });
    expect(mark(2, ["al-fatihah/2/wazn", "al-fatihah/3/tap", "al-ikhlas/2/tap", "al-fatihah/2"])).toEqual({ text: "", check: false });
  });
});
