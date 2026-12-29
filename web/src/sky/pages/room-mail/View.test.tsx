import { describe, expect, it } from "vitest";

import { messages, renderSky, textOf } from "@/sky/test/render";

import { RoomMailView, type RoomMailProps } from "./View";

const page = (props: Partial<RoomMailProps>) =>
  renderSky(<RoomMailView about="confirm" state="ask" room="2026-12-24-hukum-keadilan" token="t-1" {...props} />);

describe("the mails of a room", () => {
  it("changes nothing by itself: it asks, and the button sends the room and the token", () => {
    for (const about of ["confirm", "stop"] as const) {
      const html = page({ about });
      expect(html).toContain('type="hidden" name="slug" value="2026-12-24-hukum-keadilan"');
      expect(html).toContain('type="hidden" name="token" value="t-1"');
      expect(textOf(html)).toContain(messages.Discussion[`${about}_ask_button`]);
    }
  });

  it("has no button once it is done or the link is not known, only the way back to the room", () => {
    for (const about of ["confirm", "stop"] as const)
      for (const state of ["done", "unknown"] as const) {
        const html = page({ about, state, token: undefined });
        expect(html).not.toContain("<form");
        expect(html).toContain('href="/id/m/2026-12-24-hukum-keadilan"');
      }
    expect(page({ about: "stop", state: "unknown" })).toContain('href="/id/contact"');
  });
});
