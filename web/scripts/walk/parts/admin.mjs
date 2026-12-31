/** 9: the pages of the owner. They keep their old look and their English; what counts is that they open and answer. */
import { find, follow, isThere, must, pause, press, send, type, until, words } from "../walker.mjs";
import { signIn } from "./account.mjs";

const OLD = { english: false };
const PAGES = [
  "/admin/users", "/admin/rooms", "/admin/system", ...["analytics", "api-costs", "audit", "costs", "discussion", "donations", "flyer-assets", "followups", "inbox", "infra", "pipeline", "queries", "rss", "scrapers", "user-analytics", "youtube-channels"].map((p) => `/admin/system/${p}`),
];

export async function admin({ person, step }, { seeded, slug, own }) {
  /* Something for the owner to find: a letter and a comment that is held back. */
  const visitor = await person("a visitor");
  await step(visitor, "9", "First a letter and an insult, for the owner to find", async () => {
    await visitor.go("/id/contact");
    await type(visitor.page, "#name", "Warga Contoh");
    await type(visitor.page, "#email", `surat-${own}@example.com`);
    await type(visitor.page, "#message", "Assalamu'alaikum, ini surat percobaan.");
    await press(visitor.page, "#surat button[type=submit]");
    await find(visitor.page, ".sampai", { timeout: 15_000 });
    await visitor.go(`/id/m/${slug}`);
    await pause(3_200);
    await type(visitor.page, "#pikiran", "Dasar kamu goblok, tulisan begini saja salah.");
    await type(visitor.page, "#nama", "Marah");
    await press(visitor.page, "#tulis button.tombol");
    await find(visitor.page, ".kata.tunda");
  });
  await visitor.close();

  const owner = await person("the owner");
  const { page } = owner;
  const sent = async () => {
    await pause(1_600);
    await page.waitForFunction(() => document.readyState === "complete");
  };
  /** It stands in the list; says so when that takes loading the page again. */
  const listed = async (words) => {
    const there = () => page.waitForFunction((w) => [...document.querySelectorAll("td, li, tr, p, span, div")].some((e) => e.children.length < 3 && !e.closest("[role=status], [role=alert]") && e.textContent.includes(w)), { timeout: 8_000 }, words);
    if (await there().catch(() => null)) return;
    await page.reload({ waitUntil: "load" });
    must(await there().catch(() => null), "it isn't in the list, also after loading the page again");
    throw new Error("the list only shows it after loading the page again");
  };
  await step(owner, "9", "Signs in on the way to /admin", async () => {
    await owner.go("/admin/system");
    await signIn(page, seeded.owner);
    await until(page, () => location.pathname.endsWith("/admin/system"), "didn't come to /admin/system");
  }, OLD);
  await step(owner, "9", "The way there through the new header", async () => {
    await owner.go("/id");
    await press(page, ".akun button[aria-controls]");
    await follow(page, '#akun a[href*="/admin/users"]');
  }, OLD);
  for (const to of PAGES)
    await step(owner, "9", to, async ({ note }) => {
      const answer = await owner.go(`/id${to}`);
      must(answer.status() === 200, `answers ${answer.status()}`);
      must(new URL(page.url()).pathname === `/id${to}`, `came to ${page.url()}`);
      const text = await words(page, "body");
      must(!/Application error|Internal Server Error|This page couldn/i.test(text), "an error page");
      must(!(await isThere(page, "header.atas")), "it has the new header");
      note(await words(page, "h1"));
    }, OLD);
  await step(owner, "9", "The number of users per page is clickable, and the old menu leads back", async ({ note }) => {
    await owner.go("/id/admin/system");
    const links = await page.$$eval("a[href]", (all) => [...new Set(all.map((a) => new URL(a.href)).filter((u) => u.origin === location.origin).map((u) => u.pathname + u.search))]);
    const dead = await page.evaluate(async (all) => {
      const out = [];
      for (const to of all) {
        if (/^\/(atlas|belajar)/.test(to)) continue;
        const r = await fetch(to);
        if (!r.ok) out.push(`${to}: ${r.status}`);
      }
      return out;
    }, links);
    note(`${links.length} links`);
    must(!dead.length, dead.join("; "));
  }, OLD);

  /* ---------- the forms ---------- */
  await step(owner, "9", "Users: look for one", async () => {
    await owner.go("/id/admin/users");
    await type(page, "#users-search", seeded.waiting.email);
    await follow(page, 'form:has(#users-search) button[type="submit"]');
    must((await words(page, "main, body")).includes(seeded.waiting.email), "not found");
  }, OLD);
  const nothing = () => page.$$eval('form:has(input[name="user_id"]) button', (all) => all.map((b) => b.innerText.trim()));
  await step(owner, "9", "Users: make an admin, and a user again", async ({ note }) => {
    note((await nothing()).join(", "));
    await send(page, 'form:has(input[name="user_id"]) button', note, { text: /admin/i });
    await sent();
    note(`then: ${(await nothing()).join(", ")}`);
  }, OLD);
  await step(owner, "9", "Users: block, then let in again", async ({ note }) => {
    await send(page, 'form:has(input[name="user_id"]) button', note, { text: /blok|block/i });
    await sent();
    note(`then: ${(await nothing()).join(", ")}`);
    await send(page, 'form:has(input[name="user_id"]) button', note, { text: /reinstate|pulih|aktif/i });
    await sent();
    note(`then: ${(await nothing()).join(", ")}`);
  }, OLD);
  await step(owner, "9", "Costs: write one down", async ({ note }) => {
    await owner.go("/id/admin/system/costs");
    await type(page, '#manual-cost-form input[name="vendor"]', "Contoh Hosting");
    await type(page, '#manual-cost-form input[name="amount_idr"]', "150000");
    for (const [field, day] of [["period_start", "2026-12-01"], ["period_end", "2026-12-31"]])
      await page.$eval(`#manual-cost-form input[name="${field}"]`, (e, v) => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(e, v);
        e.dispatchEvent(new Event("input", { bubbles: true }));
      }, day);
    await send(page, '#manual-cost-form button[type="submit"]', note);
    await listed("Contoh Hosting");
  }, OLD);
  await step(owner, "9", "Donations: write one down, and it stands on /transparency", async ({ note }) => {
    await owner.go("/id/admin/system/donations");
    await type(page, 'input[name="amount_idr"]', "250000");
    await type(page, 'input[name="donor"]', "Hamba Allah Contoh");
    await send(page, 'form:has(input[name="received_at"]) button[type="submit"]', note);
    await listed("Hamba Allah Contoh");
    const got = await page.evaluate(() => fetch("/id/transparency").then((r) => r.text()));
    note(`on /transparency: ${/Hamba Allah Contoh/.test(got) ? "yes" : "not (yet)"}`);
  }, OLD);
  await step(owner, "9", "Inbox: the letter, read and put away", async ({ note }) => {
    await owner.go("/id/admin/system/inbox");
    must((await words(page, "body")).includes("ini surat percobaan"), "the letter isn't there");
    await send(page, 'form:has(input[name="status"][value="read"]) button', note);
    await sent();
    await owner.go("/id/admin/system/inbox?show=read");
    await send(page, 'form:has(input[name="status"][value="archived"]) button', note);
    await sent();
    await owner.go("/id/admin/system/inbox?show=archived");
    must((await words(page, "body")).includes("ini surat percobaan"), "it isn't among those put away");
  }, OLD);
  await step(owner, "9", "Moderation: the insult is there; let it through, then block it", async ({ note }) => {
    await owner.go("/id/admin/system/discussion");
    must((await words(page, "body")).includes("goblok"), "the comment isn't there");
    await send(page, 'form:has(input[name="status"][value="approved"]) button', note);
    await sent();
    note(`asked: "${owner.said.at(-1)}"`);
    const inRoom = await page.evaluate((to) => fetch(to).then((r) => r.text()), `/id/m/${slug}`);
    must(/goblok/.test(inRoom), "let through, but not in the room");
    await owner.go("/id/admin/system/discussion?show=approved");
    await send(page, 'form:has(input[name="status"][value="blocked"]) button', note);
    await sent();
    const after = await page.evaluate((to) => fetch(to).then((r) => r.text()), `/id/m/${slug}`);
    must(!/goblok/.test(after), "blocked, but still in the room");
  }, OLD);
  await step(owner, "9", "Search words: add one", async ({ note }) => {
    await owner.go("/id/admin/system/queries");
    await type(page, 'form:has(input[name="platforms"]) input[name="query"]', "contoh kata");
    await send(page, 'form:has(input[name="platforms"]) button[type="submit"]', note);
    await sent();
    await type(page, 'form:not(:has(input[name="platforms"])) input[name="q"]', "contoh kata");
    await press(page, 'form:has(input[name="q"]) button[type="submit"]');
    await until(page, () => [...document.querySelectorAll("td")].some((e) => e.textContent.includes("contoh kata")), "it isn't in the list");
  }, OLD);
  await step(owner, "9", "News feeds: add one, switch it off", async ({ note }) => {
    await owner.go("/id/admin/system/rss");
    await type(page, 'form:has(input[name="url"]) input[name="name"]', "Contoh Kabar");
    await type(page, 'input[name="url"]', "https://example.com/rss");
    await send(page, 'form:has(input[name="url"]) button[type="submit"]', note);
    await listed("Contoh Kabar");
    await send(page, 'button[aria-label="Disable Contoh Kabar"]', note);
    await find(page, 'button[aria-label="Enable Contoh Kabar"]');
  }, OLD);
  await step(owner, "9", "YouTube channels: add one", async ({ note }) => {
    await owner.go("/id/admin/system/youtube-channels");
    await type(page, 'input[name="channel_id"]', "UCaaaaaaaaaaaaaaaaaaaaaa");
    await type(page, 'form:has(input[name="channel_id"]) input[name="name"]', "Contoh Channel");
    await page.select('form:has(input[name="channel_id"]) select[name="category"]', "education");
    await send(page, 'form:has(input[name="channel_id"]) button[type="submit"]', note);
    await listed("Contoh Channel");
  }, OLD);
  await step(owner, "9", "The rate of the dollar", async ({ note }) => {
    await owner.go("/id/admin/system");
    await type(page, 'input[name="usd_to_idr"]', "16500");
    await send(page, 'form:has(input[name="usd_to_idr"]) button', note);
    await sent();
    await owner.go("/id/admin/system");
    must((await page.$eval('input[name="usd_to_idr"]', (e) => e.value)) === "16500", "it wasn't kept");
  }, OLD);
  await step(owner, "9", "The log knows what was done", async ({ note }) => {
    await owner.go("/id/admin/system/audit");
    note(`${await page.$$eval("tbody tr, main li", (all) => all.length)} lines`);
  }, OLD);
  await step(owner, "9", "From an old page to a new one and back", async () => {
    await owner.go("/id/admin/users");
    await owner.go("/id/briefings");
    must(await isThere(page, "header.atas"), "the new header isn't there");
    await page.goBack({ waitUntil: "load" });
    await find(page, "#users-search");
  }, OLD);
  await step(owner, "9", "Signs out from an old page", async ({ note }) => {
    await owner.go("/id/admin/users");
    await press(page, "header button[aria-haspopup], header button[aria-expanded]:last-of-type", { text: /Pemilik|PC/ });
    await press(page, "header form button, [role=menu] form button, form button", { text: /keluar|sign out/i });
    await until(page, () => !location.pathname.includes("/admin") && document.readyState === "complete", "still in /admin");
    await pause(1_500);
    note(`then on ${new URL(page.url()).pathname}`);
    must(await isThere(page, "header.atas"), "not on a page of the site");
    must(!(await isThere(page, ".akun")), "still signed in");
  }, OLD);
  await owner.close();

  const helper = await person("an admin who isn't the owner");
  await step(helper, "9", "An admin sees the system pages, without the forms of the owner", async ({ note }) => {
    await helper.go("/id/login?callbackUrl=/admin/system");
    await signIn(helper.page, seeded.admin);
    await until(helper.page, () => location.pathname.endsWith("/admin/system"), "didn't come to /admin/system");
    await helper.go("/id/admin/system/queries");
    note(`form to add: ${(await isThere(helper.page, 'input[name="platforms"]')) ? "yes" : "no"}`);
  }, OLD);
  await helper.close();
}
