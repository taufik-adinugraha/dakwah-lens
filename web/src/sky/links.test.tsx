import { describe, expect, it } from "vitest";

import { address } from "./address";
import { SkyLink } from "./SkyLink";
import { renderSky } from "./test/render";

describe("links of the sky pages", () => {
  it.each([
    ["/", "/id"],
    ["/#donate", "/id#donate"],
    ["/?a=1", "/id?a=1"],
    ["/contact", "/id/contact"],
    ["/kitab#cari", "/id/kitab#cari"],
    ["/media/video?q=x", "/id/media/video?q=x"],
    // Other apps under the same address, and what has no language.
    ["/atlas/", "/atlas/"],
    ["/belajar/id", "/belajar/id"],
    ["/api/health", "/api/health"],
    ["/share/id/about.png", "/share/id/about.png"],
    // A page of ours that only begins like one of those.
    ["/atlas-lama", "/id/atlas-lama"],
    ["#isi", "#isi"],
    ["mailto:a@b.id", "mailto:a@b.id"],
    ["https://manhajuna.com/", "https://manhajuna.com/"],
    ["//cdn.example/x", "//cdn.example/x"],
  ])("%s goes to %s", (href, to) => {
    expect(address(href, "id")).toBe(to);
  });

  it("are plain <a> elements that keep what they are given", () => {
    expect(renderSky(<SkyLink className="tombol" href="/contact">Kontak</SkyLink>)).toBe(
      '<a href="/id/contact" class="tombol">Kontak</a>',
    );
  });
});
