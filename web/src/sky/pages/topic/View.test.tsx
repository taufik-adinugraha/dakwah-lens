import { describe, expect, it, vi } from "vitest";

import { messages, renderSky, textOf } from "@/sky/test/render";

import empty from "../../../../scripts/sky-preview/fixtures/topic.empty.json";
import many from "../../../../scripts/sky-preview/fixtures/topic.many.json";
import one from "../../../../scripts/sky-preview/fixtures/topic.one.json";
import whole from "../../../../scripts/sky-preview/fixtures/topic.json";

import { TopicView } from "./View";

vi.mock("@/app/[locale]/(sky)/groups/[slug]/actions", () => ({
  loadGroupPosts: async () => ({ posts: [], more: false, next: 0 }),
}));

type Props = Parameters<typeof TopicView>[0];
const page = ({ props }: { props: unknown }) => renderSky(<TopicView {...(props as Props)} />);

describe("the page of a theme", () => {
  it("has the numbers of its hill and its tone as tables, for those who don't see the graph", () => {
    const html = page(whole);
    expect(html.match(/<table class="sr"/g)).toHaveLength(2);
    expect(html.match(/<th scope="row">/g)).toHaveLength(whole.props.days.length + 3);
  });

  it("has the first posts in it, so they are there without a script", () => {
    const html = page(whole);
    expect(whole.props.posts.length).toBeGreaterThan(5);
    for (const { url } of whole.props.posts.slice(0, 5))
      expect(html).toContain(`href="${url?.replaceAll("&", "&amp;")}"`);
  });

  it("shows one topic as its words, two or more as bars", () => {
    expect(page(whole)).toContain('class="kata-t"');
    expect(page(many)).toContain('id="topik"');
    expect(page(many)).toContain(`/groups/${many.props.slug}?topic=${many.props.topics[0].id}`);
  });

  it("leads back to the whole theme from one topic", () => {
    expect(page(one)).toContain(`href="/id/groups/${one.props.slug}"`);
    expect(page(whole)).not.toContain(`href="/id/groups/${whole.props.slug}"`);
  });

  it("says so when there is nothing, once in the sky and once on the sheet", () => {
    const text = textOf(page(empty));
    expect(text.split(messages.Theme.empty)).toHaveLength(3);
    expect(page(empty)).not.toContain('id="bukit"');
    // and the page goes on somewhere: to the other themes (only then, one golden button a screen)
    expect(page(empty)).toContain('href="/id/radar#h-tema"');
    expect(page(whole)).not.toContain('href="/id/radar#h-tema"');
  });
});
