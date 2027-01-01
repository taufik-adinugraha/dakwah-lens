/**
 * One part of the walk on one screen, on a site that runs (see .github/workflows/design-walk.yml):
 *
 *   node scripts/walk/walk.mjs --part account --screen phone --out /tmp/walk
 *
 * Every step ends in a picture. At the end a table for the report; the run fails when a step failed or something went
 * wrong meanwhile.
 */
import fs from "node:fs";
import { parseArgs } from "node:util";

import { account } from "./parts/account.mjs";
import { admin } from "./parts/admin.mjs";
import { search } from "./parts/find.mjs";
import { pages } from "./parts/pages.mjs";
import { room } from "./parts/room.mjs";
import { saved } from "./parts/saved.mjs";
import { dayOf, openWalk, SCREENS } from "./walker.mjs";

const PARTS = { account, saved, room, pages, search, admin };
const { values: ask } = parseArgs({
  options: {
    part: { type: "string" },
    screen: { type: "string" },
    out: { type: "string", default: "/tmp/walk" },
  },
});
if (!Object.hasOwn(PARTS, ask.part ?? "") || !Object.hasOwn(SCREENS, ask.screen ?? "")) {
  console.error(`--part ${Object.keys(PARTS).join("|")} --screen ${Object.keys(SCREENS).join("|")}`);
  process.exit(2);
}

const secrets = JSON.parse(fs.readFileSync(process.env.WALK_SECRETS, "utf8"));
const walk = await openWalk(ask);
// The day the seed wrote its briefings on: three hours ago.
const day = dayOf(new Date(Date.now() - 3 * 3_600_000));
let broken = null;
try {
  await PARTS[ask.part](walk, { ...secrets, day, slug: `${day}-sosial-keluarga` });
} catch (e) {
  broken = e;
  console.error(e);
}
const steps = await walk.close();

const cell = (words) => String(words).replaceAll("|", "\\|").replaceAll("\n", " ");
const table = [
  `### ${ask.part}, ${ask.screen}`,
  "",
  "| | No. | Step | What was seen |",
  "|---|---|---|---|",
  ...steps.map(
    (s) =>
      `| ${s.ok ? (s.faults.length ? "⚠️" : "✅") : "❌"} | ${s.no} | ${cell(s.title)} | ${cell([s.error, ...s.faults, ...s.notes].filter(Boolean).join("; "))} |`,
  ),
  "",
].join("\n");
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, table);
const failed = steps.filter((s) => !s.ok).length;
const doubtful = steps.filter((s) => s.ok && s.faults.length).length;
console.log(`\n${steps.length} steps: ${failed} failed, ${doubtful} with something to look at.`);
process.exit(broken || failed || doubtful ? 1 : 0);
