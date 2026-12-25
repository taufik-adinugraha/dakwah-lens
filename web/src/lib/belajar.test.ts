import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { expect, it } from "vitest";

import { KOSAKATA_FIRST, KOSAKATA_WORDS } from "./belajar";

const list = fileURLToPath(new URL("../../../belajar/content/kosakata/index.json", import.meta.url));

it("says of the Belajar word list what the list says", () => {
  const { rows } = JSON.parse(readFileSync(list, "utf8")) as {
    rows: Array<{ rank: number; ar: string; id: string; en: string }>;
  };
  expect(rows).toHaveLength(KOSAKATA_WORDS);
  const { ar, id, en } = rows.find((r) => r.rank === 1)!;
  expect({ ar, id: id.split(";")[0], en: en.split(";")[0] }).toEqual(KOSAKATA_FIRST);
});
