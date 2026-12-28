import { describe, expect, it } from "vitest";

import { NOTICE_MAX_MS, showDeployNotice } from "@/lib/deploy-notice";
import type { DeployStatus } from "@/lib/deploy-status";

const start = Date.parse("2026-12-28T03:56:41Z");
const status = (over: Partial<DeployStatus>): DeployStatus => ({
  state: "deploying",
  startedAt: new Date(start).toISOString(),
  finishedAt: null,
  commitSha: null,
  commitMessage: null,
  workflowRunUrl: null,
  ...over,
});

describe("showDeployNotice", () => {
  it("shows while an update runs", () => {
    expect(showDeployNotice(status({}), start + 5 * 60_000)).toBe(true);
  });
  it("stays away when nothing runs or an update failed: the old version still works", () => {
    expect(showDeployNotice(status({ state: "idle" }), start + 1000)).toBe(false);
    expect(showDeployNotice(status({ state: "failed" }), start + 1000)).toBe(false);
    expect(showDeployNotice(null, start)).toBe(false);
  });
  it("goes away by itself when the finish message never came", () => {
    expect(showDeployNotice(status({}), start + NOTICE_MAX_MS + 1)).toBe(false);
  });
  it("does not show without a readable start time", () => {
    expect(showDeployNotice(status({ startedAt: null }), start)).toBe(false);
    expect(showDeployNotice(status({ startedAt: "nonsense" }), start)).toBe(false);
  });
});
