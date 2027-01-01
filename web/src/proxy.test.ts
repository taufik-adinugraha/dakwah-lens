import { NextRequest, type NextFetchEvent } from "next/server";
import { describe, expect, it, vi } from "vitest";

const who = vi.hoisted(() => ({ auth: null as null | { user: { role: string } } }));

// The real wrapper gives the request the site's public address (NEXTAUTH_URL); so does this one.
vi.mock("@/auth", () => ({
  auth: (site: (req: NextRequest) => Response) => (req: NextRequest) =>
    site(Object.assign(new NextRequest(req.url.replace("0.0.0.0:3000", "dakwah-lens.id"), req), { auth: who.auth })),
}));
vi.mock("next-intl/middleware", async () => {
  const { NextResponse } = await import("next/server");
  return { default: () => () => NextResponse.next() };
});

const { default: proxy } = await import("./proxy");

const open = (path: string, headers: Record<string, string> = {}) =>
  proxy(new NextRequest(`https://0.0.0.0:3000${path}`, { headers: { accept: "text/html", ...headers } }), {} as NextFetchEvent) as Promise<Response>;

describe("the proxy and the pages kept ready", () => {
  it("sends a newcomer to the kept page inside this server, never out through the public address", async () => {
    const r = await open("/id/briefings?utm_source=wa");
    expect(r.headers.get("x-middleware-rewrite")).toBe("https://0.0.0.0:3000/api/ready-page/id/briefings");
  });

  it("draws the page for somebody who is signed in, and for a click inside the site", async () => {
    const visits: Record<string, string>[] = [{ cookie: "__Secure-authjs.session-token=x" }, { accept: "*/*" }];
    for (const headers of visits) {
      const r = await open("/id/briefings", headers);
      expect(r.headers.get("x-middleware-rewrite")).toBeNull();
      expect(r.headers.get("x-middleware-next")).toBe("1");
    }
  });

  it("still sends English and retired addresses on", async () => {
    expect((await open("/en/briefings")).headers.get("location")).toBe("https://dakwah-lens.id/id/briefings");
    expect((await open("/id/kajian")).headers.get("location")).toBe("https://dakwah-lens.id/id/briefings");
    expect((await open("/id/admin/users")).headers.get("location")).toContain("/login?callbackUrl=");
  });

  it("opens /admin only to admins; a reader who is signed in comes to the dashboard, which says so", async () => {
    for (const [role, to] of [
      ["user", "https://dakwah-lens.id/id/dashboard?error=forbidden"],
      ["admin", null],
      ["superadmin", null],
    ] as const) {
      who.auth = { user: { role } };
      expect((await open("/id/admin/system/costs")).headers.get("location")).toBe(to);
      expect((await open("/id/dashboard", { cookie: "__Secure-authjs.session-token=x" })).headers.get("location")).toBeNull();
    }
    who.auth = null;
  });
});
