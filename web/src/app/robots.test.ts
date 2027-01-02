import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import robots from "./robots";

const rules = [robots().rules].flat();
const shut = rules.filter((r) => r.disallow === "/").flatMap((r) => [r.userAgent ?? []].flat());

describe("robots.txt", () => {
  it("says no to the crawlers that train an AI, the same ones the web server turns away", () => {
    const caddy = readFileSync(join(__dirname, "../../../deploy/Caddyfile"), "utf8");
    const from = caddy.indexOf("\n    @ai_training {");
    const door = caddy.slice(from, caddy.indexOf("\n    }", from)).match(/`\(\?i\)\((.+)\)`/)?.[1].split("|") ?? [];
    expect(door.length).toBeGreaterThan(10);
    for (const name of door) expect(shut.some((agent) => agent.toLowerCase().includes(name)), name).toBe(true);
    expect(shut).toContain("Google-Extended");
  });

  it("leaves the site open to everybody else", () => {
    const all = rules.find((r) => r.userAgent === "*");
    expect(all?.allow).toBe("/");
    expect(all?.disallow).not.toContain("/");
    for (const agent of ["Googlebot", "Bingbot", "OAI-SearchBot", "ChatGPT-User", "PerplexityBot", "Claude-SearchBot", "facebookexternalhit"])
      expect(shut, agent).not.toContain(agent);
  });
});
