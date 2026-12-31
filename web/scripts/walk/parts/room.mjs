/** 3: the discussion room, from the first comment to the last mail. 4: the letter to the owner. */
import { linkIn, mailTo } from "../server-log.mjs";
import { downloaded, find, follow, isThere, must, pause, press, save, type, until, words } from "../walker.mjs";
import { signIn } from "./account.mjs";

const VOICE = "Menurut saya anaknya harus tetap sekolah, dan tetangga bisa ikut mengantar.";
const ANSWER = "Setuju, di RT kami dua keluarga bergantian mengantar.";

export async function room({ person, step, downloads, phone }, { seeded, slug, own }) {
  const at = `/id/m/${slug}`;
  const mail = `warga-${own}@example.com`;
  /** The page only takes a comment three seconds after it was opened, as a person needs at least that long. */
  const enter = async (who) => {
    await who.go(at);
    await pause(3_200);
  };
  const notice = (page, tone, wanted) =>
    until(
      page,
      (cls, source) => [...document.querySelectorAll(`.${cls}`)].some((e) => new RegExp(source, "i").test(e.textContent)),
      `no answer of the kind "${tone}" with /${wanted}/`,
      tone,
      wanted,
    );
  const write = async (page, name, said) => {
    await type(page, "#pikiran", said);
    await type(page, "#nama", name);
    await press(page, "#tulis button.tombol");
  };
  const voiceWith = (page, part, options) => find(page, ".suara", { text: part, ...options });

  const first = await person("a visitor");
  const { page } = first;
  await step(first, "3", "The room, with its question, article and objections", async () => {
    await first.go(at);
    must(await isThere(page, "#judul"), "no question");
    await page.evaluate(() => document.querySelector("#tulis")?.scrollIntoView({ block: "center" }));
  });
  await step(first, "3", "Send without words", async () => {
    await press(page, "#tulis button.tombol");
    must(/pendapat/i.test(await words(page, ".kurang")), "nothing says what is lacking");
  });
  await step(first, "3", "Wants news by mail, with an address that is none", async () => {
    await type(page, "#pikiran", VOICE);
    await type(page, "#nama", "Bu Contoh");
    await press(page, "#kabari");
    await type(page, "#email", "bukan-alamat");
    await press(page, "#tulis button.tombol");
    must(/email/i.test(await words(page, ".kurang")), "nothing says that the address is wrong");
  });
  await step(first, "3", "A comment as a guest, with news by mail", async () => {
    await type(page, "#email", mail);
    await press(page, "#tulis button.tombol");
    await notice(page, "baik", "sudah tampil");
    await voiceWith(page, VOICE);
  });
  await step(first, "3", "Changes the own comment", async () => {
    const mine = await voiceWith(page, VOICE);
    await press(page, await mine.$('[data-k="edit"]'));
    await type(page, ".form-s textarea", `${VOICE} Insya Allah.`);
    await press(page, ".form-s button.tombol, .form-s button[type=submit]");
    await notice(page, "baik", "diperbarui");
    await voiceWith(page, "Insya Allah");
  });
  await step(first, "3", "After loading again it is still there", async () => {
    await first.go(at);
    await voiceWith(page, "Insya Allah");
    await page.evaluate(() => document.querySelector("#suara")?.scrollIntoView({ block: "center" }));
  });
  let confirm;
  await step(first, "3", "The mail asks whether the address is really theirs", async ({ note }) => {
    const got = await mailTo(mail, /Konfirmasi email/);
    note(`mail: "${got.subject}"`);
    confirm = linkIn(got, "/confirm");
    await first.go(confirm);
    must(/membalas/i.test(await words(page, "#judul")), "the page doesn't ask");
  });
  await step(first, "3", "Yes, send me news", async () => {
    await follow(page, ".ks form button");
    must(/akan dikabari/i.test(await words(page, "#judul")), "no word that it worked");
  });
  await step(first, "3", "A confirm link that is invented", async () => {
    await first.go(`/id/m/${slug}/confirm?token=tidak-ada`);
    must(/berlaku/i.test(await words(page, "#judul")), "an invented link isn't refused");
  });

  const second = await person("somebody who answers");
  await step(second, "3", "Answers that comment", async () => {
    await enter(second);
    const there = await voiceWith(second.page, "Insya Allah");
    await press(second.page, await there.$('[data-k="balas"]'));
    await type(second.page, ".form-s textarea", ANSWER);
    await type(second.page, ".form-s input", "Pak Contoh");
    await press(second.page, ".form-s button.tombol, .form-s button[type=submit]");
    await notice(second.page, "baik", "sudah tampil");
    await find(second.page, ".balasan .suara", { text: ANSWER });
  });
  await second.close();

  const rude = await person("somebody rude");
  await step(rude, "3", "An insult is held back", async () => {
    await enter(rude);
    await write(rude.page, "Marah", "Dasar kamu goblok, tulisan begini saja salah.");
    await notice(rude.page, "tunda", "belum tampil");
    must(!(await isThere(rude.page, ".suara", { text: "goblok" })), "it stands in the room");
  });
  await step(rude, "3", "An advert for gambling is held back", async () => {
    await write(rude.page, "Admin Slot", "Slot gacor hari ini gampang menang, daftar sekarang di situs terpercaya kami.");
    await notice(rude.page, "tunda", "belum tampil");
    await rude.go(at);
    must(!(await isThere(rude.page, ".suara", { text: /gacor|goblok/ })), "it stands in the room");
  });
  await rude.close();
  const topic = await person("somebody who talks about gambling");
  await step(topic, "3", "The same words as a topic are welcome", async () => {
    await enter(topic);
    await write(topic.page, "Mas Contoh", "Judi online dan pinjol juga membuat anak berhenti sekolah di kampung saya.");
    await notice(topic.page, "baik", "sudah tampil");
  });
  await topic.close();

  const reader = await person("a reader with an account");
  await step(reader, "3", "Signs in and comes back into the room", async () => {
    await reader.go(`/id/login?callbackUrl=${encodeURIComponent(at)}`);
    await signIn(reader.page, seeded.reader);
    await until(reader.page, (to) => location.pathname === to, "didn't come back into the room", at);
    await pause(3_500);
  });
  await step(reader, "3", "A comment while signed in", async () => {
    await write(reader.page, "Pembaca", "Masjid kami sudah punya daftar anak yang perlu ditemani berangkat.");
    await notice(reader.page, "baik", "sudah tampil");
    must(!(await isThere(reader.page, '[data-k="hapus"]')), "a reader can delete");
  });
  await reader.close();

  const admin = await person("the admin");
  await step(admin, "3", "The admin answers in /admin/rooms", async () => {
    await admin.go("/id/login?callbackUrl=/admin/rooms");
    await signIn(admin.page, seeded.admin);
    await until(admin.page, () => location.pathname.endsWith("/admin/rooms"), "didn't come to the rooms");
    const mark = `form:has(input[name=slug][value="${slug}"]):has(textarea)`;
    await type(admin.page, `${mark} textarea`, "Terima kasih. Kami senang membaca pengalaman Anda.");
    await save(admin.page, `${mark} button[type=submit]`);
  }, { english: false });
  let stop;
  await step(first, "3", "The mail that the admin answered, with a link to stop", async ({ note }) => {
    const got = await mailTo(mail, /membalas/i);
    note(`mail: "${got.subject}"`);
    stop = linkIn(got, "/unsubscribe");
    await first.go(linkIn(got, `/m/${slug}`));
    await first.go(at);
    await voiceWith(page, "Kami senang membaca");
    await page.evaluate(() => document.querySelector("#suara")?.scrollIntoView({ block: "start" }));
  });
  await step(first, "3", "Stop the news: the page asks first", async () => {
    await first.go(stop);
    must(await isThere(page, ".ks form button"), "no button");
  });
  await step(first, "3", "Stopped", async ({ note }) => {
    await press(page, ".ks form button");
    await until(page, () => !document.querySelector(".ks form"), "the button stays");
    note(await words(page, ".ks"));
  });
  await step(admin, "3", "The admin deletes a comment in the room", async ({ note }) => {
    await admin.go(at);
    const it = await voiceWith(admin.page, "Judi online dan pinjol");
    await press(admin.page, await it.$('[data-k="hapus"]'));
    note(`asked: "${admin.said.at(-1)}"`);
    await pause(1_200);
    await admin.go(at);
    must(!(await isThere(admin.page, ".suara", { text: "Judi online dan pinjol" })), "it is still there");
  });
  await step(admin, "3", "The admin closes the room", async ({ note }) => {
    await admin.go("/id/admin/rooms");
    await save(admin.page, `form:has(input[name=slug][value="${slug}"]):has(input[name=target][value=mute]) button`, note);
    note(`asked: "${admin.said.at(-1)?.slice(0, 80)}"`);
    await find(admin.page, `form:has(input[name=slug][value="${slug}"]):has(input[value=unmute])`);
  }, { english: false });
  await step(first, "3", "Closed: everything can be read, nothing written", async () => {
    await first.go(at);
    await find(page, ".terkunci");
    must(!(await isThere(page, "#tulis")), "the form is still there");
    must((await words(page, '#awal a[href="#diskusi"]')) === "Baca diskusinya", "the button at the top still asks to take part");
    await page.evaluate(() => document.querySelector(".terkunci")?.scrollIntoView({ block: "center" }));
  });
  await step(admin, "3", "And opens it again", async ({ note }) => {
    await admin.go("/id/admin/rooms");
    await save(admin.page, `form:has(input[name=slug][value="${slug}"]):has(input[name=target][value=unmute]) button`, note);
    await find(admin.page, `form:has(input[name=slug][value="${slug}"]):has(input[value=mute])`);
  }, { english: false });
  await admin.close();

  await step(first, "3", "The poster for the notice board: picture, print, share", async ({ note }) => {
    await first.go(at);
    await press(page, "#unduh-p");
    const file = await downloaded(downloads, ".png");
    must(file.bytes.subarray(1, 4).toString() === "PNG", "no picture");
    note(`${file.name}, ${Math.round(file.bytes.length / 1024)} KB`);
    await press(page, "#cetak-p");
    await press(page, "#bagi-p");
    await pause(1_000);
    note(`asked of the browser: ${(await page.evaluate(() => window.asked)).join(", ") || "nothing"}`);
  });
  await step(first, "3", "All rooms, and into one of them", async () => {
    await first.go("/id/discussions");
    await follow(page, "#masuk");
    must(/\/m\//.test(page.url()), "not in a room");
  });

  /* ---------- 4: the letter ---------- */
  const writer = await person("somebody who writes to us");
  const letter = writer.page;
  const says = (wanted) =>
    until(
      letter,
      (source) => [...document.querySelectorAll("#surat .salah")].some((e) => new RegExp(source, "i").test(e.textContent)),
      `no message like /${wanted}/`,
      wanted,
    );
  await step(writer, "4", "An empty letter", async () => {
    await writer.go("/id/contact");
    await press(letter, "#surat button[type=submit]");
    await says("Tulis dulu nama");
  });
  await step(writer, "4", "An address that is none", async () => {
    await type(letter, "#name", "Warga Contoh");
    await type(letter, "#email", "warga");
    await type(letter, "#message", "Assalamu'alaikum, terima kasih atas bahan khutbahnya.");
    await press(letter, "#surat button[type=submit]");
    await says("belum lengkap");
  });
  await step(writer, "4", "Too short", async () => {
    await type(letter, "#email", `surat-${own}@example.com`);
    await type(letter, "#message", "Halo");
    await press(letter, "#surat button[type=submit]");
    await says("terlalu pendek");
  });
  await step(writer, "4", "Sent", async ({ note }) => {
    await type(letter, "#subject", "Bahan khutbah");
    await type(letter, "#message", "Assalamu'alaikum, terima kasih atas bahan khutbahnya. Boleh dipakai di masjid kami?");
    await press(letter, "#surat button[type=submit]");
    await find(letter, ".sampai", { timeout: 15_000 });
    const got = await mailTo(seeded.admin.email, /contact/i);
    note(`the owner's mail: "${got.subject}"`);
  });
  await step(writer, "4", "Another letter: the paper is empty again", async () => {
    await press(letter, ".sampai .lagi");
    await until(letter, () => !document.querySelector("#surat").inert, "the paper doesn't come back");
    must((await (await find(letter, "#message")).evaluate((e) => e.value)) === "", "the old words are still there");
  });
  await writer.close();
  await first.close();
  void phone;
}
