/** 5: the flyers. 6: the buttons around a text, and Back closes what is open. */
import { downloaded, find, follow, isThere, must, pause, press, until, words } from "../walker.mjs";

export async function pages({ person, step, downloads, phone }, { slug }) {
  const reader = await person("a reader");
  const { page } = reader;
  const asked = () => page.evaluate(() => window.asked);
  const clipboard = () => page.evaluate(() => navigator.clipboard.readText());
  const picture = async (note, kind) => {
    const file = await downloaded(downloads, kind === "PDF" ? ".pdf" : ".png");
    const head = file.bytes.subarray(0, 5).toString("latin1");
    must(kind === "PDF" ? head === "%PDF-" : head.includes("PNG"), `${file.name} is no ${kind}`);
    note(`${file.name}, ${Math.round(file.bytes.length / 1024)} KB`);
    return file;
  };

  /* ---------- 5 ---------- */
  await step(reader, "5", "The gallery of flyers", async ({ note }) => {
    await reader.go("/id/flyers/public");
    await find(page, "#gantung li a");
    // The pictures are drawn by the server's own browser, one after the other.
    await until(page, () => [...document.querySelectorAll("#gantung img")].slice(0, 2).every((i) => i.complete && i.naturalWidth > 0), "the pictures don't come").catch((e) => note(e.message));
    note(`${await page.$$eval("#gantung li a", (all) => all.length)} on the line`);
  });
  await step(reader, "5", "One of them, large", async () => {
    await press(page, "#gantung li a");
    await find(page, "#lihat[open], #lihat:not([hidden])");
    await page.waitForFunction(() => document.querySelector("#l-gb")?.naturalWidth > 0, { timeout: 40_000 }).catch(() => {
      throw new Error("the picture doesn't come");
    });
  });
  await step(reader, "5", "Download it", async ({ note }) => {
    await press(page, "#l-unduh");
    await picture(note, "PNG");
  });
  await step(reader, "5", "Share it", async ({ note }) => {
    await press(page, "#l-bagi");
    await pause(2_500);
    note(`asked of the browser: ${(await asked()).join(", ") || "nothing"}; copied: ${await clipboard().catch(() => "")}`);
  });
  await step(reader, "5", "Back closes the flyer, not the page", async () => {
    await page.goBack();
    await until(page, () => !document.querySelector("#lihat")?.open, "it is still open");
    must(page.url().includes("/flyers/public"), "the page was left");
  });
  await step(reader, "5", "Only one theme, then one kind", async ({ note }) => {
    const themes = await page.$$("#tema button[data-t]");
    note(`${themes.length} themes`);
    if (themes.length > 1) {
      await press(page, themes[1]);
      await pause(900);
    }
    if (await isThere(page, "#jenis label")) {
      const kinds = await page.$$("#jenis label");
      note(`${kinds.length} kinds`);
      await press(page, kinds.at(-1));
      await pause(900);
    }
    note(`${await page.$$eval("#gantung li a", (all) => all.length)} on the line`);
  });
  await step(reader, "5", "The flyer maker of the old site", async ({ note }) => {
    await reader.go("/id/flyers/new");
    note(`leads to ${new URL(page.url()).pathname}`);
    must(page.url().includes("/flyers/public"), "it leads nowhere");
  });
  await step(reader, "5", "The poster of a briefing, as a picture and as a PDF", async ({ note }) => {
    await reader.go(`/id/briefings/${slug}`);
    const [png, pdf] = await page.$$eval(".poster-p a", (all) => all.map((a) => a.getAttribute("href")));
    must(png && pdf, "the page offers no poster");
    for (const [url, kind] of [[png, "PNG"], [pdf, "PDF"]]) {
      const got = await page.evaluate(async (u) => {
        const r = await fetch(u);
        const b = new Uint8Array(await r.arrayBuffer());
        return { status: r.status, type: r.headers.get("content-type"), size: b.length, head: String.fromCharCode(...b.slice(0, 5)) };
      }, url);
      note(`${kind}: ${got.status} ${got.type}, ${Math.round(got.size / 1024)} KB`);
      must(got.status === 200 && (kind === "PDF" ? got.head === "%PDF-" : got.head.includes("PNG")), `no ${kind}`);
    }
    await page.evaluate(() => document.querySelector(".poster-p").scrollIntoView({ block: "center" }));
  });
  await step(reader, "5", "The flyers in the briefing", async ({ note }) => {
    const all = await page.$$('a[data-file*="flyer"], .flyer a, [href*="variant="]');
    note(`${all.length} links to pictures`);
  });

  /* ---------- 6 ---------- */
  const text = `/id/d/${slug}/khutbah`;
  await step(reader, "6", "The khutbah", async () => {
    await reader.go(text);
    must(/Rumah yang Berat/.test(await words(page, "#judul")), "another title");
  });
  await step(reader, "6", "Share", async ({ note }) => {
    await press(page, ".kepala-baca [data-bagi]");
    await pause(500);
    if (phone) must((await asked()).some((a) => a.startsWith("share")), "the share menu isn't asked for");
    else {
      must((await clipboard()).includes(text), "the address isn't copied");
      note(`the button says: ${await words(page, ".kepala-baca [data-bagi]")}`);
    }
  });
  await step(reader, "6", "Download the PDF", async ({ note }) => {
    await press(page, ".kepala-baca [data-unduh]");
    await picture(note, "PDF");
  });
  await step(reader, "6", "Larger and smaller letters", async () => {
    const size = () => page.$eval(".naskah p", (e) => parseFloat(getComputedStyle(e).fontSize));
    const before = await size();
    await press(page, ".kepala-baca .besarkan");
    await pause(400);
    must((await size()) > before, "they don't grow");
    await press(page, ".kepala-baca .kecilkan");
    await pause(400);
    must((await size()) === before, "they don't come back");
  });
  await step(reader, "6", "The contents open and lead to a part", async ({ note }) => {
    await page.evaluate(() => scrollTo(0, document.querySelector(".naskah").getBoundingClientRect().top + scrollY + 500));
    await pause(700);
    if (phone) {
      // The bar with "Isi" comes when one scrolls back a little.
      for (let i = 0; i < 4; i++) {
        await page.evaluate(() => scrollBy(0, -40));
        await pause(120);
      }
      await press(page, ".bantu-b .buka-isi", { after: 700 });
    }
    const links = await page.$$("#daftar-b a");
    note(`${links.length} parts`);
    await press(page, links.at(-1));
    await pause(1_500);
    must(new URL(page.url()).hash.length > 1, "nothing happened");
  });
  await step(reader, "6", "On the pulpit, one paragraph after the other", async () => {
    await reader.go(text);
    await press(page, "[data-mimbar]");
    await until(page, () => document.documentElement.classList.contains("mimbar"), "it doesn't open");
    await pause(900);
    await press(page, "#terus");
    await press(page, "#terus", { after: 900 });
  });
  await step(reader, "6", "Back leaves the pulpit, not the page", async () => {
    await page.goBack();
    await until(page, () => !document.documentElement.classList.contains("mimbar"), "still on the pulpit");
    must(new URL(page.url()).pathname === text, "the page was left");
  });
  await step(reader, "6", "Copy and print at the end of the text", async ({ note }) => {
    await press(page, ".habis-b [data-salin]");
    const said = await words(page, ".habis-b [data-salin]");
    const copied = await clipboard();
    note(`the button says "${said}"; ${copied.length} letters copied, ending in ${copied.slice(-70)}`);
    must(copied.length > 5_000 && copied.includes("Rumah yang Berat"), "not the text");
    await press(page, ".habis-b [data-cetak]");
    must((await asked()).includes("print"), "printing wasn't asked for");
  });
  for (const part of ["kultum", "kajian", "kisah", "home", "content", "genz", "action"])
    await step(reader, "6", `The other pieces of the week: ${part}`, async ({ note }) => {
      const answer = await reader.go(`/id/d/${slug}/${part}`);
      must(answer.status() === 200, `answers ${answer.status()}`);
      note(await words(page, "#judul"));
      if (part === "genz") note(`came to ${new URL(page.url()).pathname}`);
    });
  await step(reader, "6", "The running script for the camera", async ({ note }) => {
    await reader.go(`/id/d/${slug}/content`);
    await press(page, "#rekam");
    await pause(900);
    note(`open: ${await page.evaluate(() => [...document.querySelectorAll("dialog[open], [role=dialog]")].map((e) => e.className || e.id).join() || document.documentElement.className)}`);
  });
  await step(reader, "6", "Back closes the running script", async () => {
    await page.goBack();
    await pause(700);
    must(page.url().includes("/content"), "the page was left");
    must(!(await page.evaluate(() => document.querySelector("dialog[open]"))), "it is still open");
  });
  await step(reader, "6", "A prayer: copy and share", async () => {
    await reader.go("/id/doa/rezeki");
    await press(page, ".salin-d");
    must(/[\u0600-\u06ff]{3}/.test(await clipboard()), "no Arabic was copied");
    await press(page, ".bagi-d");
    await pause(500);
  });
  await step(reader, "6", "A fiqh article and a tafsir article", async () => {
    const day = slug.slice(0, 10);
    for (const to of [`${day}-fiqh-pekan-ini/artikel-1`, `${day}-tafsir-pekan-ini/tafsir-1`]) {
      const answer = await reader.go(`/id/d/${to}`);
      must(answer.status() === 200, `${to} answers ${answer.status()}`);
    }
  });
  await step(reader, "6", "A video: open the player, Back closes it", async () => {
    await reader.go("/id/media/video");
    await follow(page, 'main a[href*="/media/video/"]');
    await press(page, "#putar");
    await until(page, () => document.documentElement.classList.contains("putar-video"), "the player doesn't open");
    await pause(1_200);
    await page.goBack();
    await until(page, () => !document.documentElement.classList.contains("putar-video"), "the player stays");
    must(/\/media\/video\//.test(page.url()), "the page was left");
  });
  await reader.close();
}
