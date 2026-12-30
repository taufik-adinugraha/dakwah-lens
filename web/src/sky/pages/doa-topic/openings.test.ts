import { expect, test } from "vitest";

import { duasForTopic, TOPICS } from "@/lib/doa";

import { openings } from "./openings";

test("a heading is the beginning of the prayer's own meaning, up to the end of a clause", () => {
  for (const { slug } of TOPICS) {
    const meanings = duasForTopic(slug).map((d) => d.translation_id);
    openings(meanings).forEach((heading, i) => {
      const own = meanings[i].trim().replace(/\s+/g, " ");
      const start = heading.replace(/ …$/, "");
      expect(own.startsWith(start)).toBe(true);
      if (start !== own) expect(own.slice(start.length)).toMatch(/^[,;:.!?]/);
    });
  }
});

test("a heading never stops before the one who is excepted", () => {
  const [one] = openings(["Di rumah itu tidak ada yang bangun, kata mereka, selain ibu, dan malam masih panjang."]);
  expect(one).toBe("Di rumah itu tidak ada yang bangun, kata mereka, selain ibu …");
});

test("prayers that begin alike get as many words as it takes to tell them apart", () => {
  const [one, two] = openings([
    "Ya Allah, ampunilah aku, sayangilah aku, berilah aku afiat, dan berilah aku rezeki.",
    "Ya Allah, ampunilah aku, sayangilah aku, berilah aku petunjuk, dan berilah aku rezeki.",
  ]);
  expect(one).toBe("Ya Allah, ampunilah aku, sayangilah aku, berilah aku afiat …");
  expect(two).toBe("Ya Allah, ampunilah aku, sayangilah aku, berilah aku petunjuk …");
});
