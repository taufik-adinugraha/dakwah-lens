import { describe, expect, it } from "vitest";

import { readUndoToken, undoToken } from "./saved-undo";

const row = {
  id: "a1",
  userId: "u1",
  kind: "kitab",
  refId: "quran:QS. Al-Baqarah: 153",
  payload: { corpus: "quran", citation: "QS. Al-Baqarah: 153", arabic: "نص", translation: "“Sabar”" },
  createdAt: "2026-12-28T01:02:03.000Z",
};

describe("putting back what was let go", () => {
  it("gives the row back as it was", () => expect(readUndoToken(undoToken(row), "u1")).toEqual(row));

  it("takes nothing from another account, and nothing that was changed", () => {
    const token = undoToken(row);
    expect(readUndoToken(token, "u2")).toBeNull();
    const body = Buffer.from(JSON.stringify({ ...row, payload: { citation: "QS 1:1" } })).toString("base64url");
    expect(readUndoToken(`${body}.${token.split(".")[1]}`, "u1")).toBeNull();
    expect(readUndoToken("", "u1")).toBeNull();
    expect(readUndoToken("x.y.z", "u1")).toBeNull();
  });
});
