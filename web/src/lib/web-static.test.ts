import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

/* The website's own files are sent by Caddy from disk (deploy/web-static.sh), and by this program when
 * they are not there. Both must say the same, and the three lists of folders must be one list. */

const read = (path: string) => readFileSync(join(__dirname, "../../..", path), "utf8");
const caddy = read("deploy/Caddyfile");
const block = caddy.slice(caddy.indexOf("@web_static {"), caddy.indexOf("# Everything else"));
const pictures = read("deploy/web-static.sh").match(/^PICTURES=\((.*)\)$/m)![1].split(" ");

describe("the files Caddy sends", () => {
  it("are the folders that are copied and made smaller", () => {
    expect(block).toContain(`path /_next/static/* ${pictures.map((p) => `/${p}/*`).join(" ")}\n`);
    expect(read("web/Dockerfile")).toContain(
      `press-static.mjs .next/static ${pictures.map((p) => `public/${p}`).join(" ")}\n`,
    );
  });

  it("stay as long in the browser as the website program says", () => {
    const config = read("web/next.config.ts");
    for (const p of pictures) {
      const ours = config.match(new RegExp(`source: "/${p}/:path\\*",\\s+headers: \\[\\{ key: "Cache-Control", value: "([^"]+)"`));
      expect(ours, p).not.toBeNull();
      expect(block).toContain(`header /${p}/* Cache-Control "${ours![1]}"`);
    }
    expect(block).toContain('header /_next/static/* Cache-Control "public, max-age=31536000, immutable"');
  });

  it("go to the website program when they are not on disk", () => {
    expect(block).toMatch(/@web_static \{[^}]*file \{/);
    expect(read("deploy/deploy.sh")).toMatch(/web-static\.sh" dakwah-lens-web \\\n\s+\|\| say/);
  });
});
