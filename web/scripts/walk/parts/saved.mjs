/** 2: what one saves, as a guest and with an account, and the page of one's progress. */
import { find, follow, must, pause, press, type, until, words } from "../walker.mjs";
import { signIn, signOut } from "./account.mjs";

export async function saved({ person, step, phone }, { seeded, slug }) {
  const guest = await person("a guest who saves");
  const { page } = guest;
  const pressed = (on, yes) =>
    until(on, (want) => document.querySelector("[data-simpan]")?.getAttribute("aria-pressed") === String(want), `the button doesn't say ${yes ? "saved" : "not saved"}`, yes);
  /** The names of the ribbons in the book. */
  const ribbons = (on) => on.$$eval("#gantung .pt", (all) => all.map((b) => b.getAttribute("aria-label")));
  const count = (on, n) =>
    until(on, (want) => document.querySelectorAll("#gantung .pt:not(.lepas)").length === want, `not ${n} ribbons`, n);

  await step(guest, "2", "Nothing saved yet", async () => {
    await guest.go("/id/saved");
    must(/masuk|belum ada/i.test(await words(page, "#hampa")), "no word about it");
  });
  await step(guest, "2", "A khutbah, as a guest", async () => {
    await guest.go(`/id/d/${slug}/khutbah`);
    await press(page, ".kepala-baca [data-simpan]");
    await pressed(page, true);
    must((await words(page, ".kepala-baca [data-simpan]")) === "Tersimpan", "the button doesn't say so");
  });
  await step(guest, "2", "Pressed again it is let go, and offered back", async () => {
    await press(page, ".kepala-baca [data-simpan]");
    await pressed(page, false);
    must((await words(page, ".kepala-baca [data-simpan]")) === "Kembalikan", "it isn't offered back");
    await press(page, ".kepala-baca [data-simpan]");
    await pressed(page, true);
  });
  await step(guest, "2", "Prayers of a topic, as a guest", async () => {
    await guest.go("/id/doa");
    await follow(page, "#buka-doa");
    await press(page, ".kepala-baca [data-simpan]");
    await pressed(page, true);
  });
  await step(guest, "2", "A discussion room, as a guest", async () => {
    await guest.go(`/id/m/${slug}`);
    await press(page, "[data-simpan]");
    await pressed(page, true);
  });
  await step(guest, "2", "A video, as a guest", async ({ note }) => {
    await guest.go("/id/media/video");
    await follow(page, 'main a[href*="/media/video/"]');
    await press(page, "#nonton");
    await until(page, () => document.querySelector("#nonton").getAttribute("aria-pressed") === "true", "it isn't marked as watched");
    await press(page, "#isinya", { after: 1_200 });
    await press(page, "[data-simpan]");
    await pressed(page, true);
    note(new URL(page.url()).pathname);
  });
  await step(guest, "2", "The book of what is saved has all four", async ({ note }) => {
    await guest.go("/id/saved");
    await count(page, 4);
    note((await ribbons(page)).join(" | "));
    note(await words(page, "#milik"));
  });
  await step(guest, "2", "The video in the book, with its cover", async () => {
    const all = await ribbons(page);
    await press(page, (await page.$$("#gantung .pt"))[all.findIndex((name) => /video/i.test(name))]);
    await pause(1_300);
    await until(page, () => [...document.querySelectorAll('article.terbuka:not([hidden]) img.sampul-video')].some((i) => i.naturalWidth > 0), "the video's page has no cover");
    must(/\/media\/video\//.test(await page.$eval("article.terbuka:not([hidden]) .arti a.tombol", (a) => a.href)), "it leads somewhere else");
  });
  await step(guest, "2", "Another ribbon opens another page", async () => {
    const before = await words(page, "article.terbuka:not([hidden]) h2");
    await press(page, (await page.$$("#gantung .pt")).at(-1));
    await pause(1_300);
    must((await words(page, "article.terbuka:not([hidden]) h2")) !== before, "the page stays the same");
  });
  await step(guest, "2", "Let one go", async () => {
    await press(page, "article.terbuka:not([hidden]) [data-lepas]");
    await count(page, 3);
    await find(page, "#gantung .pt.lepas", { text: "Kembalikan" });
    await pause(1_300);
    const air = await page.$eval("#gantung .pt.lepas", (ribbon) => {
      const word = document.createRange();
      word.selectNodeContents(ribbon.querySelector(".nm"));
      const { left, right } = word.getBoundingClientRect();
      const [a, b] = [...ribbon.querySelectorAll("svg g path")].map((thread) => thread.getBoundingClientRect());
      return [left - a.right, b.left - right, left, innerWidth - right].map(Math.round);
    });
    must(Math.min(...air) >= 3, `the word touches the edge of its ribbon or of the screen: ${air.join(", ")}`);
  });
  await step(guest, "2", "And put it back", async () => {
    await press(page, "#gantung .pt.lepas");
    await count(page, 4);
  });
  await step(guest, "2", "Read one of them", async ({ note }) => {
    await press(page, (await page.$$("#gantung .pt"))[0]);
    await pause(1_300);
    await follow(page, "article.terbuka:not([hidden]) .arti a.tombol");
    note(new URL(page.url()).pathname);
    await pressed(page, true);
  });
  await step(guest, "2", "Signs in: what the guest saved is still there", async ({ note }) => {
    await guest.go("/id/saved");
    await follow(page, "#milik a");
    await signIn(page, seeded.reader);
    await until(page, () => location.pathname.endsWith("/saved") && document.readyState === "complete", "didn't come back to what is saved");
    await count(page, 4);
    note(await words(page, "#milik"));
  });
  await step(guest, "2", "A passage from the kitab, signed in", async () => {
    await guest.go(`/id/kitab?q=${encodeURIComponent("Bukhari 1302")}`);
    const save = await find(page, ".terbuka .kakihal form button[aria-pressed]");
    await press(page, save);
    await until(page, () => document.querySelector(".kakihal form button[aria-pressed]")?.getAttribute("aria-pressed") === "true", "it isn't saved");
  });
  await step(guest, "2", "Both kinds in one book", async ({ note }) => {
    await guest.go("/id/saved");
    await count(page, 5);
    note((await ribbons(page)).join(" | "));
    note(`choice: ${await words(page, "#saklar")}`);
  });
  await step(guest, "2", "Only the kitab", async () => {
    await press(page, "#saklar label", { text: "Kitab" });
    await count(page, 1);
  });
  await step(guest, "2", "Let the passage go and put it back, kept by the account", async () => {
    await press(page, "article.terbuka:not([hidden]) .kakihal button", { text: "Lepas" });
    await find(page, "#gantung .pt.lepas");
    await pause(1_200);
    await press(page, "#gantung .pt.lepas");
    await count(page, 1);
    await pause(1_200);
    await guest.go("/id/saved?kind=kitab");
    await count(page, 1);
  });
  await step(guest, "2", "The progress of somebody signed in", async ({ note }) => {
    await guest.go("/id/dashboard");
    await pause(1_500);
    note((await words(page, "main")).slice(0, 200));
    await press(page, "#pita");
    await pause(1_200);
  });
  await step(guest, "2", "Signed out: the readings stay on this device, the passage is gone", async () => {
    await signOut(page);
    await guest.go("/id/saved");
    await count(page, 4);
  });

  /* The same account on another device has the passage, and not the readings: they are kept in the browser. */
  const elsewhere = await person("the same reader on another device");
  await step(elsewhere, "2", "The same account on another device", async ({ note }) => {
    await elsewhere.go("/id/login?callbackUrl=/id/saved");
    await signIn(elsewhere.page, seeded.reader);
    await until(elsewhere.page, () => location.pathname.endsWith("/saved") && document.readyState === "complete", "didn't come to what is saved");
    await count(elsewhere.page, 1);
    note((await ribbons(elsewhere.page)).join(" | "));
  });
  await elsewhere.close();

  const kitab = await person("a guest in the kitab");
  await step(kitab, "2", "A passage from the kitab as a guest: sign in first, then back to it", async ({ note }) => {
    await kitab.go(`/id/kitab?q=${encodeURIComponent("Bukhari 1302")}`);
    await follow(kitab.page, '.terbuka .kakihal a[href*="/login"]');
    note(await words(kitab.page, ".pengantar"));
    await signIn(kitab.page, seeded.waiting);
    await until(kitab.page, () => location.pathname.endsWith("/kitab") && location.search.includes("q="), "didn't come back to the passage");
    await find(kitab.page, ".terbuka .kakihal form button[aria-pressed=false]");
  });
  await kitab.close();

  await step(guest, "2", "The progress of a guest", async ({ note }) => {
    await guest.go("/id/dashboard");
    await pause(1_500);
    note((await words(page, "main")).slice(0, 200));
  });
  await guest.close();
  void phone;
  void type;
}
