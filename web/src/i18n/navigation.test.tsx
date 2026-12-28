import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// Next's link fetched every page it could see on the screen, and the server drew each of them:
// 14 to 25 pages nobody had asked for with every visit.

vi.mock("next-intl/navigation", () => ({
  createNavigation: () => ({
    Link: ({ prefetch, href, children }: { prefetch?: unknown; href: string; children?: string }) =>
      createElement("a", { href, "data-prefetch": String(prefetch) }, children),
  }),
}));

const { Link } = await import("./navigation");

describe("the shared link", () => {
  it("fetches nothing before it is tapped, also when a caller passes nothing on", () => {
    expect(renderToStaticMarkup(<Link href="/doa">Doa</Link>)).toBe('<a href="/doa" data-prefetch="false">Doa</a>');
    expect(renderToStaticMarkup(<Link href="/doa" prefetch={undefined} />)).toContain('data-prefetch="false"');
  });

  it("is the only link there is, and nobody fetches ahead beside it", () => {
    const src = fileURLToPath(new URL("..", import.meta.url));
    const offenders = readdirSync(src, { recursive: true, encoding: "utf8" })
      .filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f) && f !== join("i18n", "navigation.ts"))
      .filter((f) => {
        const code = readFileSync(join(src, f), "utf8");
        return (
          /from ["']next\/link["']/.test(code) ||
          /\.prefetch\(/.test(code) ||
          /^\s*prefetch(=\{true\})?\s*$/m.test(code) ||
          /<Link[^>]*\sprefetch(=\{true\})?[\s>]/.test(code)
        );
      });
    expect(offenders).toEqual([]);
  });
});
