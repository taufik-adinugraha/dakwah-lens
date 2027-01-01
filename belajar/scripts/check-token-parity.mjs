// What /belajar and the main site must keep in step, because a visitor walks from one to the other
// (owner 2026-12-29: one site, one sky): the four lights at the same hours under the same names, and the
// same Arabic font. The colours themselves are each app's own (src/app/light.css here,
// web/src/sky/styles/ there): a lesson is read on a white card, which the main site's pages do not have. The hours
// are a copy of the main site's own file (scripts/sky-sync.mjs), compared here too: this check runs in every workflow.
//
// The two apps share no code, so the values are read out of the two sources.
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";

const at = (p) => new URL(p, import.meta.url);
const read = (p) => readFile(at(p), "utf8");
const squeeze = (s) => s?.replace(/\s+/g, "") ?? null;

const problems = [];
const same = (what, web, mine) => {
  if (!mine) problems.push(`${what}: not found in belajar/`);
  else if (web !== mine) problems.push(`${what}: web=${web} belajar=${mine}`);
};

const arabic = (css) => squeeze(/--font-arabic:\s*([^;]+);/.exec(css)?.[1]);
same("--font-arabic", arabic(await read("../../web/src/app/globals.css")), arabic(await read("../src/app/globals.css")));

const LIGHT = "../../web/src/sky/light.ts";
if (existsSync(at(LIGHT))) {
  const [web, mine] = [await read(LIGHT), await read("../src/sky/light.ts")];
  const lights = (ts) => squeeze(/LIGHTS = (\[[^\]]*\])/.exec(ts)?.[1]);
  const hours = (ts) => squeeze(/FROM[^=]*= (\[[\s\S]*?\n\]);/.exec(ts)?.[1]);
  same("the four lights", lights(web), lights(mine));
  same("their hours", hours(web), hours(mine));
} else {
  console.log("the main site has no four lights yet (web/src/sky/light.ts): their hours are not compared");
}

if (problems.length) {
  console.error("Drift between web/ and belajar/:\n" + problems.join("\n"));
  process.exit(1);
}
console.log("parity with web/ ok");
