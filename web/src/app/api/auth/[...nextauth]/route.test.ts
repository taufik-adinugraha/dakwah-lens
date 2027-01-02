import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({ GET: vi.fn(), POST: vi.fn() }));
vi.mock("@/auth", () => ({ handlers: auth }));

import { POST } from "./route";

const post = (...nextauth: string[]) =>
  POST(new NextRequest(`https://dakwah-lens.id/api/auth/${nextauth.join("/")}`, { method: "POST" }), {
    params: Promise.resolve({ nextauth }),
  });

beforeEach(() => {
  auth.POST.mockReset().mockResolvedValue(new Response("ok"));
});

describe("the addresses of Auth.js", () => {
  it("do not take a password: that goes through the form, which counts the tries", async () => {
    expect((await post("callback", "credentials")).status).toBe(404);
    expect((await post("callback", "Credentials")).status).toBe(404);
    expect((await post("signin", "credentials")).status).toBe(404);
    expect(auth.POST).not.toHaveBeenCalled();
  });

  it("stay open for Google and for signing out", async () => {
    expect((await post("signin", "google")).status).toBe(200);
    expect((await post("signout")).status).toBe(200);
  });
});
