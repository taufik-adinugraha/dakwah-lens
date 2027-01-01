import { describe, expect, it } from "vitest";

import { messages, renderSky, textOf } from "@/sky/test/render";

import many from "../../../../scripts/sky-preview/fixtures/discussions.many.json";
import week from "../../../../scripts/sky-preview/fixtures/discussions.json";

import { DiscussionsView } from "./View";

const t = messages.Discussion;
const page = (rooms: Parameters<typeof DiscussionsView>[0]["rooms"]) =>
  renderSky(<DiscussionsView rooms={rooms} />);

describe("the discussions", () => {
  it("stand in the page with their question, every room twice: on its cloud and in the list", () => {
    const html = page(week.props.rooms);
    for (const { slug, question } of week.props.rooms) {
      expect(html.split(`href="/id/m/${slug}"`).length - 1).toBeGreaterThanOrEqual(2);
      expect(textOf(html)).toContain(question);
    }
  });

  it("only ask for a week when there is more than one", () => {
    expect(page(week.props.rooms)).not.toContain('id="pekan"');
    const html = page(many.props.rooms);
    const weeks = [...new Set(many.props.rooms.map((room) => room.week))].sort().reverse();
    expect(weeks.length).toBeGreaterThan(1);
    expect([...html.matchAll(/<option value="([\d-]+)"/g)].map(([, value]) => value)).toEqual(weeks);
  });

  it("say what each room is: empty, talked in, or closed", () => {
    const [room] = week.props.rooms;
    const first = (more: object) => textOf(page([{ ...room, ...more }]));
    expect(first({ comments: 0, last: null, closed: false })).toContain(t.discussions_none_yet);
    expect(first({ comments: 3, last: "28 Desember", closed: false })).toContain(
      "3 komentar, terakhir 28 Desember",
    );
    const closed = first({ closed: true });
    expect(closed).toContain(t.discussions_closed);
    expect(closed).toContain(t.discussions_read);
    expect(closed).not.toContain(t.discussions_join);
  });

  it("lead on when there is no room at all", () => {
    const html = page([]);
    expect(textOf(html)).toContain(t.discussions_empty_all);
    expect(html).toContain('href="/id/briefings"');
  });
});
