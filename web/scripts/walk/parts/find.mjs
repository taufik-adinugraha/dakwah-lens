/** 7: the search. 8: the library, the radar, the kitab, and whether every link leads to a page. */
import { contrasts } from "../contrast.mjs";
import { BASE, find, follow, isThere, must, pause, press, type, until, words } from "../walker.mjs";

/** Other programs behind the same address on the live site: the atlas and the Qur'an module. */
const ELSEWHERE = /^\/(?:atlas|belajar)(?:\/|$)/;

export async function search({ person, step, phone }, { slug }) {
  const seeker = await person("somebody who looks for something");
  const { page } = seeker;
  const found = () =>
    page.$$eval(".temuan", (all) => all.map((s) => `${s.dataset.jenis}: ${s.querySelectorAll("li").length}`).join(", "));

  /* ---------- 7 ---------- */
  await step(seeker, "7", "The search, empty", async () => {
    await seeker.go("/id");
    await follow(page, phone ? '.alat a[href*="/cari"]' : '.alat a[href*="/cari"]');
    must(await isThere(page, "nav.pintu, .pintu"), "nothing to begin with");
  });
  await step(seeker, "7", "While one types", async ({ note }) => {
    await type(page, "#q", "tetangga");
    await find(page, ".temuan li a");
    await pause(600);
    note(await found());
    must(new URL(page.url()).searchParams.get("q") === "tetangga", "the words aren't in the address");
  });
  await step(seeker, "7", "Into the first thing found, and back", async ({ note }) => {
    await follow(page, ".temuan li a");
    note(new URL(page.url()).pathname);
    await page.goBack({ waitUntil: "load" });
    await find(page, ".temuan li a");
    must((await page.$eval("#q", (e) => e.value)) === "tetangga", "the words are gone");
  });
  await step(seeker, "7", "All of one kind", async ({ note }) => {
    if (!(await isThere(page, ".semua-h a"))) return note("no kind has more than fits");
    await follow(page, ".semua-h a");
    note(await found());
  });
  await step(seeker, "7", "A word that nobody wrote", async ({ note }) => {
    await seeker.go("/id/cari");
    await type(page, "#q", "zzxqwv");
    await press(page, 'form[role="search"] button[type="submit"]');
    await until(page, () => /\S/.test(document.querySelector(".kabar-cari")?.textContent ?? ""), "no word about it");
    note(await words(page, ".kabar-cari"));
  });
  await step(seeker, "7", "A typing mistake", async ({ note }) => {
    await seeker.go("/id/cari?q=tetanga");
    note(`${await words(page, ".kabar-cari").catch(() => "no word")}; ${await found()}`);
  });
  await step(seeker, "7", "A verse by its number leads to the kitab", async () => {
    await seeker.go("/id/cari");
    await type(page, "#q", "2:153");
    await follow(page, 'form[role="search"] button[type="submit"]');
    must(page.url().includes("/kitab"), "not in the kitab");
    await find(page, "article.terbuka");
  });

  /* ---------- 8: the kitab ---------- */
  await step(seeker, "8", "The kitab, a hadith by its number", async ({ note }) => {
    await seeker.go("/id/kitab");
    await type(page, "#cari #q", "Bukhari 1302");
    await follow(page, "#cari button[type=submit]");
    note(await words(page, "article.terbuka h2"));
    must(/1302/.test(await words(page, "article.terbuka h2")), "another passage");
  });
  await step(seeker, "8", "Copy the passage", async () => {
    await press(page, "article.terbuka [data-salin]");
    must(/[\u0600-\u06ff]{3}/.test(await page.evaluate(() => navigator.clipboard.readText())), "no Arabic was copied");
  });
  await step(seeker, "8", "The kitab, a number that doesn't exist", async ({ note }) => {
    await seeker.go("/id/kitab?q=Bukhari+99999");
    note((await words(page, "#awal")).slice(0, 200));
  });
  await step(seeker, "8", "The kitab by words, without the key that this needs", async ({ note }) => {
    await seeker.go("/id/kitab?q=sabar");
    note((await words(page, "#awal")).slice(0, 220));
    must(!/tidak ada|tidak ditemukan/i.test(await words(page, "#awal")), "it says there is nothing, but it couldn't look");
  });

  /* ---------- 8: the library ---------- */
  const rows = () => page.$$eval(".pustaka .daftar-naskah li", (all) => all.filter((e) => e.checkVisibility()).length);
  /** After a choice one sees what changed: the kind that was chosen, and the first of the list. */
  const inSight = async (what) => {
    await pause(1_100);
    const [chosen, first, screen] = await page.evaluate(() => [
      document.querySelector(".semua-jenis [aria-current]").getBoundingClientRect().top,
      [...document.querySelectorAll(".pustaka .daftar-naskah > li, .pustaka .kabar-cari")].find((e) => e.checkVisibility()).getBoundingClientRect().bottom,
      innerHeight,
    ]);
    must(chosen >= 0 && first <= screen, `after ${what} the chosen kind is at ${Math.round(chosen)} and the first of the list ends at ${Math.round(first)} of ${screen}`);
  };
  await step(seeker, "8", "The library of khutbah and kultum", async ({ note }) => {
    await seeker.go("/id/khutbah-kultum");
    await pause(1_200);
    note(`rack: ${await words(page, ".pekan-kini")}; list: ${await rows()}`);
    must((await rows()) > 0, "the list is empty");
  });
  await step(seeker, "8", "The rack turns to the next scroll, and one is opened", async () => {
    if (await isThere(page, ".rak .arah.kanan")) await press(page, ".rak .arah.kanan");
    await pause(1_200);
    await press(page, ".rak .gulung");
    await pause(1_400);
  });
  await step(seeker, "8", "The other of the two: kultum", async () => {
    await press(page, '.dua-jenis a[data-j="kultum"]');
    await until(page, () => document.querySelector('.dua-jenis a[data-j="kultum"]')?.getAttribute("aria-current") === "true", "it isn't chosen");
    await pause(900);
  });
  await step(seeker, "8", "Another kind: kajian", async ({ note }) => {
    await press(page, '.semua-jenis a[href*="jenis=kajian"]');
    await until(page, () => new URL(location.href).searchParams.get("jenis") === "kajian", "it isn't in the address");
    await inSight("another kind");
    note(`${await rows()} rows`);
    must((await rows()) > 0, "the list is empty");
  });
  await step(seeker, "8", "Only one theme", async ({ note }) => {
    await find(page, "select[name=tema]");
    await page.select("select[name=tema]", "sosial-keluarga");
    await until(page, () => new URL(location.href).searchParams.get("tema") === "sosial-keluarga", "it isn't in the address");
    await inSight("a theme");
    note(`${await rows()} rows`);
    must((await rows()) > 0, "the list is empty");
  });
  await step(seeker, "8", "A word in the library", async ({ note }) => {
    await press(page, ".semua-jenis a:first-child");
    await page.select("select[name=tema]", "");
    await type(page, '.pustaka input[name="q"]', "nafkah");
    await until(page, () => document.querySelector(".pustaka mark"), "nothing is found");
    await page.keyboard.press("Enter");
    await inSight("a search");
    note(`${await rows()} rows`);
  });
  await step(seeker, "8", "A word that the library doesn't have", async ({ note }) => {
    await type(page, '.pustaka input[name="q"]', "zzxqwv");
    await until(page, () => /zzxqwv/.test(document.querySelector(".pustaka .kabar-cari")?.textContent ?? ""), "no word about it");
    note(await words(page, ".pustaka .kabar-cari"));
  });
  await step(seeker, "8", "Into a text and back: the choice is still there", async () => {
    await type(page, '.pustaka input[name="q"]', "nafkah");
    await find(page, ".pustaka mark");
    await pause(500);
    const link = await find(page, ".pustaka .daftar-naskah li:nth-child(4) a");
    await link.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
    await pause(500);
    const place = await page.evaluate(() => scrollY);
    await follow(page, link);
    must(/\/d\//.test(page.url()), "no text");
    await page.goBack({ waitUntil: "load" });
    await find(page, ".pustaka mark");
    await pause(900);
    const now = await page.evaluate(() => scrollY);
    must(Math.abs(now - place) < 120, `the page stood at ${Math.round(place)}, and after going back at ${Math.round(now)}`);
  });
  await step(seeker, "8", "The week before", async ({ note }) => {
    await seeker.go("/id/khutbah-kultum");
    const links = await page.$$eval(".pekan-lain a", (all) => all.map((a) => a.textContent.trim()));
    note(`other weeks: ${links.join(", ") || "none"}`);
    if (links.length) await follow(page, ".pekan-lain a");
    must((await rows()) > 0, "that week is empty");
  });

  /* ---------- 8: the news ---------- */
  await step(seeker, "8", "The radar", async ({ note }) => {
    await seeker.go("/id/radar");
    await pause(1_500);
    note((await words(page, "#awal")).slice(0, 160));
  });
  for (const to of ["/id/radar/mainstream", "/id/radar/youtube", "/id/radar/mainstream?scope=regional", "/id/radar/tiktok", "/id/groups/sosial-keluarga", "/id/groups/hukum-keadilan"])
    await step(seeker, "8", `News: ${to}`, async ({ note }) => {
      const answer = await seeker.go(to);
      must(answer.status() === 200, `answers ${answer.status()}`);
      await pause(to.includes("/groups/") ? 2_200 : 900);
      note((await words(page, "main")).slice(0, 120));
    });
  await step(seeker, "8", "Every theme: the words on its hill can be read", async ({ note }) => {
    await seeker.go("/id/radar");
    const themes = [...new Set(await page.$$eval('a[href*="/groups/"]', (all) => all.map((a) => a.pathname)))];
    must(themes.length > 5, `only ${themes.length} themes`);
    const wrong = [];
    for (const theme of themes) {
      await seeker.go(theme);
      if (!(await page.$("#bukit"))) {
        note(`${theme}: no posts`);
        continue;
      }
      await find(page, "#bukit svg", { timeout: 20_000 });
      // A hill of one source has no names; the numbers are always there.
      await page
        .waitForFunction(
          () => {
            const names = [...document.querySelectorAll("#bukit .nama-l")];
            return [...document.querySelectorAll("#bukit .atas-n"), ...(names.length > 1 ? names : [])].every((e) => getComputedStyle(e).opacity > 0.9);
          },
          { timeout: 25_000, polling: 200 },
        )
        .catch(() => wrong.push(`${theme}: the words never came`));
      await pause(400);
      const seen = await page.evaluate(() => {
        const layers = [...document.querySelectorAll("#bukit .lp path:not(.lp-licin)")];
        const box = (e) => e.getBoundingClientRect();
        return [...document.querySelectorAll("#bukit .nama-l, #bukit .belum")]
          .filter((e) => getComputedStyle(e).opacity > 0.9)
          .map((e, i) => {
            const r = box(e);
            const inside = layers.map((path) => {
              const toPath = path.getScreenCTM().inverse();
              return [0, 0.25, 0.5, 0.75, 1].flatMap((kx) => [0, 1].map((ky) => path.isPointInFill(new DOMPoint(r.left + r.width * kx, r.top + r.height * ky).matrixTransform(toPath))));
            });
            const out = e.matches(".luar, .belum");
            const covered = [...document.querySelectorAll("#bukit .atas-n")].some((n) => {
              const q = box(n);
              return q.left < r.right && q.right > r.left && q.top + 3 < r.bottom && q.bottom - 3 > r.top;
            });
            const good = out ? !inside.flat().some(Boolean) && !covered : inside[i].every(Boolean);
            return { name: e.textContent, out, good: good && r.left >= 0 && r.right <= innerWidth };
          });
      });
      const contrast = new Map(await contrasts(page, "#bukit .nama-l, #bukit .belum"));
      note(`${theme.split("/").pop()}: ${seen.map((n) => `${n.name} ${n.out ? "beside" : "inside"} (${contrast.get(n.name)})`).join(", ") || "one source, nothing to say"}`);
      for (const n of seen) if (!n.good || !(contrast.get(n.name) >= 4.5)) wrong.push(`${theme}: ${n.name} (${contrast.get(n.name)})`);
    }
    must(!wrong.length, `can't be read: ${wrong.join(", ")}`);
  });

  /* ---------- 8: menu, bar, foot, and every link ---------- */
  for (const [name, part] of [["video", "/media/video"], ["bahan", "/briefings"], ["kitab", "/kitab"]])
    await step(seeker, "8", `The ${phone ? "bar at the bottom" : "menu"}: ${name}`, async () => {
      await seeker.go("/id/about");
      await follow(page, `nav.bagian a[href$="${part}"]`);
      must(new URL(page.url()).pathname.endsWith(part), `came to ${page.url()}`);
      must(await isThere(page, 'nav.bagian a[aria-current="page"]'), "the part isn't marked");
    });
  await step(seeker, "8", "The foot of a page", async () => {
    await seeker.go("/id/about");
    await page.evaluate(async () => {
      for (let y = scrollY; y < document.documentElement.scrollHeight; y += innerHeight * 0.7) {
        scrollTo(0, y);
        await new Promise((done) => setTimeout(done, 120));
      }
      scrollTo(0, document.documentElement.scrollHeight);
    });
    await pause(1_500);
    await follow(page, phone ? '.nama-kaki a[href*="/how-it-works"]' : 'nav.denyut a[href*="/how-it-works"]');
  });
  const day = slug.slice(0, 10);
  const START = [
    "/id", "/id/about", "/id/briefings", `/id/briefings/${slug}`, `/id/briefings/${day}-ekonomi-bisnis`, `/id/briefings/${day}-fiqh-pekan-ini`,
    `/id/briefings/${day}-tafsir-pekan-ini`, `/id/d/${slug}/khutbah`, `/id/d/${slug}/genz`, `/id/m/${slug}`, "/id/discussions", "/id/khutbah-kultum",
    "/id/doa", "/id/doa/rezeki", "/id/kitab", "/id/media", "/id/media/video", "/id/flyers/public", "/id/radar", "/id/radar/mainstream",
    "/id/groups/sosial-keluarga", "/id/how-it-works", "/id/transparency", "/id/contact", "/id/privacy", "/id/terms", "/id/saved", "/id/dashboard",
    "/id/login", "/id/cari",
  ];
  await step(seeker, "8", "Every page, and every link on it leads to a page", async ({ note }) => {
    const from = new Map();
    const elsewhere = new Set();
    const wide = [];
    for (const at of START) {
      const answer = await page.goto(BASE + at, { waitUntil: "load" });
      must(answer.status() === 200, `${at} answers ${answer.status()}`);
      await pause(250);
      const { links, over } = await page.evaluate(() => ({
        links: [...document.querySelectorAll("a[href]")].map((a) => a.href),
        over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      }));
      if (over > 1) wide.push(`${at} by ${over}`);
      for (const link of links) {
        const url = new URL(link);
        if (url.origin !== BASE) continue;
        if (ELSEWHERE.test(url.pathname)) elsewhere.add(url.pathname);
        else if (!from.has(url.pathname + url.search)) from.set(url.pathname + url.search, at);
      }
    }
    // Pictures of the server's own browser are slow and were looked at before.
    const all = [...from].filter(([to]) => !/\/api\/.*(flyer|pdf)/.test(to));
    const dead = [];
    for (let i = 0; i < all.length; i += 6)
      await Promise.all(
        all.slice(i, i + 6).map(async ([to, at]) => {
          const got = await fetch(BASE + to, { redirect: "follow", headers: { "x-forwarded-for": `198.51.100.${(i % 200) + 1}` } }).catch((e) => ({ status: e.message }));
          if (got.status !== 200) dead.push(`${to} (on ${at}): ${got.status}`);
          await got.arrayBuffer?.();
        }),
      );
    note(`${START.length} pages, ${all.length} links; served by other programs: ${[...elsewhere].slice(0, 12).join(", ")}${elsewhere.size > 12 ? ` and ${elsewhere.size - 12} more` : ""}`);
    must(!wide.length, `too wide: ${wide.join(", ")}`);
    must(!dead.length, dead.slice(0, 12).join("; "));
  });
  await step(seeker, "8", "A page that doesn't exist", async ({ note }) => {
    const answer = await seeker.go("/id/tidak-ada-halaman-ini");
    must(answer.status() === 404, `answers ${answer.status()}`);
    note(await words(page, "#judul"));
  }, { expect: [404] });
  await seeker.close();
}
