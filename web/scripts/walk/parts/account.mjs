/** 1: sign up, the mail, sign in and out, a lost password. 10: what somebody who isn't signed in may not open. */
import { linkIn, mailTo } from "../server-log.mjs";
import { find, follow, isThere, must, pause, press, type, until, words } from "../walker.mjs";

/** The menu behind one's name in the header. */
export async function signOut(page) {
  await page.evaluate(() => scrollTo(0, 0));
  await press(page, ".akun button[aria-controls]");
  await press(page, "#akun form button[type=submit]");
  await until(page, () => !document.querySelector(".akun"), "still signed in after signing out");
}

export async function signIn(page, { email, password }) {
  await type(page, "#email", email);
  await type(page, "#password", password);
  await press(page, ".pintu form:has(#password) button.tombol[type=submit]");
}

const troubleSays = (page, wanted) =>
  until(
    page,
    (source) => new RegExp(source, "i").test(document.querySelector("#salah")?.textContent ?? ""),
    `no message like /${wanted}/`,
    wanted,
  );

export async function account({ person, step }, { fresh, seeded, slug }) {
  const guest = await person("a guest");
  const { page } = guest;
  const send = () => press(page, ".pintu form:has(#email) button.tombol[type=submit]");

  await step(guest, "1", "The door in the foot of the home page leads to the sign-in page", async () => {
    await guest.go("/id");
    await follow(page, 'footer a[href*="/login"]');
    must(new URL(page.url()).pathname === "/id/login", `came to ${page.url()}`);
  });
  const from = `/id/d/${slug}/khutbah`;
  await step(guest, "1", "Sign up: empty form", async () => {
    await guest.go(`/id/login?callbackUrl=${encodeURIComponent(from)}`);
    await press(page, ".ganti a");
    await find(page, "#name");
    await send();
    await troubleSays(page, "Tulis dulu nama");
  });
  await step(guest, "1", "Sign up: an address that is none", async () => {
    await type(page, "#name", fresh.name);
    await type(page, "#email", "warga.contoh");
    await type(page, "#password", fresh.password);
    await send();
    await troubleSays(page, "Alamat emailnya belum lengkap");
  });
  await step(guest, "1", "Sign up: a password that is too short", async () => {
    await type(page, "#email", fresh.email);
    await type(page, "#password", "pendek");
    await send();
    await troubleSays(page, "kurang dari 10");
  });
  await step(guest, "1", "Sign up: an address that already has an account", async () => {
    await type(page, "#email", seeded.reader.email);
    await type(page, "#password", fresh.password);
    await send();
    await troubleSays(page, "sudah terdaftar");
  });
  await step(guest, "1", "Sign up: all right, now check your mail", async () => {
    await type(page, "#email", fresh.email);
    await type(page, "#password", fresh.password);
    await send();
    await until(page, () => /cek email/i.test(document.querySelector("#judul")?.textContent ?? ""), "the page doesn't say that a mail was sent");
    must((await words(page, ".adegan")).includes(fresh.email), "the address isn't named");
  });
  await step(guest, "1", "Sign in before the mail was answered", async () => {
    await press(page, "a.tenang");
    await signIn(page, fresh);
    await troubleSays(page, "belum diverifikasi");
  });
  await step(guest, "1", "The link of the mail, cut off", async () => {
    await guest.go("/auth/verify?email=warga@example.com");
    must(/tidak lengkap/i.test(await words(page, "#judul")), "no word about the broken link");
  });
  let verify, opened;
  await step(guest, "1", "The link of the mail opens the account", async ({ note }) => {
    const mail = await mailTo(fresh.email, /Verifikasi email/);
    note(`mail: "${mail.subject}"`);
    verify = linkIn(mail, "/auth/verify");
    must(verify.startsWith("http://localhost:3000/"), "the link leads somewhere else");
    await guest.go(verify);
    must(/sudah terverifikasi/i.test(await words(page, "#judul")), "the page doesn't say that it worked");
    must((await (await find(page, "#email")).evaluate((e) => e.value)) === fresh.email, "the address isn't filled in");
    opened = page.url();
  });
  await step(guest, "1", "The same link once more", async () => {
    await guest.go(verify);
    must(/tidak berlaku/i.test(await words(page, "#judul")), "the used link isn't refused");
  });
  const arrived = async () => {
    await until(page, (to) => location.pathname === to && document.readyState === "complete", `didn't come to ${from}`, from);
    must(/Warga/.test(await page.$eval(".akun", (e) => e.textContent)), "the name isn't in the header");
  };
  await step(guest, "1", "Signs in for the first time, and comes to the page the account was made for", async () => {
    await guest.go(opened);
    await signIn(page, fresh);
    await arrived();
  });
  await step(guest, "1", "Sign out", async ({ note }) => {
    await signOut(page);
    note(`then on ${new URL(page.url()).pathname}`);
  });
  await step(guest, "1", "Wrong password", async () => {
    await guest.go("/id/login");
    await signIn(page, { email: fresh.email, password: "bukan-password-ini" });
    await troubleSays(page, "tidak tepat");
  });
  await step(guest, "1", "An address without an account", async () => {
    await signIn(page, { email: "tidak.ada@example.com", password: "bukan-password-ini" });
    await troubleSays(page, "belum terdaftar");
  });
  await step(guest, "1", "Signed in, back on the page one came from", async () => {
    await guest.go(from);
    await guest.go(`/id/login?callbackUrl=${encodeURIComponent(from)}`);
    await signIn(page, fresh);
    await arrived();
    await signOut(page);
  });
  await step(guest, "1", "The sixth try within five minutes has to wait", async () => {
    await guest.go("/id/login");
    await signIn(page, fresh);
    await troubleSays(page, "Terlalu banyak percobaan");
  });
  await guest.close();
  await forgotten({ person, step }, { fresh });
  await notSignedIn({ person, step });
}

/** The lost password, some time later: another device, so the tries count anew. */
async function forgotten({ person, step }, { fresh }) {
  const guest = await person("the same person, later");
  const { page } = guest;
  await step(guest, "1", "Forgot the password: an address that nobody has", async () => {
    await guest.go("/id/login");
    await press(page, ".dua-lupa a");
    await type(page, "#email", "siapa.ini@example.com");
    await press(page, ".adegan form button[type=submit]");
    await until(page, () => /cek email/i.test(document.querySelector("#judul")?.textContent ?? ""), "no word that a mail may come");
  });
  let reset;
  await step(guest, "1", "Forgot the password: the mail comes", async ({ note }) => {
    await press(page, "button.tenang");
    await type(page, "#email", fresh.email);
    await press(page, ".adegan form button[type=submit]");
    await until(page, () => /cek email/i.test(document.querySelector("#judul")?.textContent ?? ""), "no word that a mail comes");
    const mail = await mailTo(fresh.email, /Reset password/);
    note(`mail: "${mail.subject}"`);
    reset = linkIn(mail, "/login/reset");
  });
  await step(guest, "1", "New password: too short", async () => {
    await guest.go(reset);
    await type(page, "#password", "pendek");
    await press(page, "form button[type=submit]");
    await troubleSays(page, "Kurang \\d+ huruf");
  });
  await step(guest, "1", "New password", async () => {
    await type(page, "#password", fresh.second);
    await press(page, "form button[type=submit]");
    await until(page, () => /sudah diganti/i.test(document.querySelector("#judul")?.textContent ?? ""), "no word that it changed");
  });
  await step(guest, "1", "The old password no longer works", async () => {
    await follow(page, "a.tombol");
    await signIn(page, fresh);
    await troubleSays(page, "tidak tepat");
  });
  await step(guest, "1", "The new one does", async ({ note }) => {
    await signIn(page, { email: fresh.email, password: fresh.second });
    await until(page, () => !location.pathname.endsWith("/login") && document.querySelector(".akun"), "not signed in");
    note(`then on ${new URL(page.url()).pathname}`);
  });
  await step(guest, "1", "The used reset link", async () => {
    await guest.go(reset);
    await type(page, "#password", `${fresh.second}x`);
    await press(page, "form button[type=submit]");
    await until(page, () => /tidak berlaku/i.test(document.querySelector("#judul")?.textContent ?? ""), "the used link isn't refused");
  });
  await step(guest, "1", "Sign-in page while signed in", async () => {
    await guest.go("/id/login");
    must(/sudah masuk/i.test(await words(page, "#judul")), "the page doesn't say that one is signed in");
  });
  await step(guest, "10", "A plain account in /admin", async ({ note }) => {
    await guest.go("/id/admin/system");
    note(`came to ${new URL(page.url()).pathname}${new URL(page.url()).search}`);
    must(!page.url().includes("/admin"), "a reader is in /admin");
    await guest.go("/id/admin/users");
    note(`/admin/users: ${new URL(page.url()).pathname}, "${(await words(page, "main")).slice(0, 90)}"`);
    must(!(await isThere(page, "#users-search")), "a reader sees the users");
  });
  await guest.close();
}

async function notSignedIn({ person, step }) {
  const other = await person("somebody else");
  for (const to of ["/admin", "/admin/users", "/admin/rooms", "/admin/system", "/admin/system/costs", "/id/admin/system/inbox", "/en/admin/users"])
    await step(other, "10", `Not signed in: ${to}`, async () => {
      await other.go(to);
      const at = new URL(other.page.url());
      must(/\/login$/.test(at.pathname), `came to ${at.pathname}`);
      must(/admin/.test(at.searchParams.get("callbackUrl") ?? ""), "the way back is lost");
    });
  await step(other, "10", "Not signed in: /dashboard shows only what this browser knows", async ({ note }) => {
    await other.go("/dashboard");
    await pause(800);
    note(`${new URL(other.page.url()).pathname}: ${(await words(other.page, "main")).slice(0, 160)}`);
    must(!(await isThere(other.page, ".akun")), "an account in the header");
  });
  await step(other, "10", "Not signed in: files of the owner", async ({ note }) => {
    for (const to of ["/api/admin/attachments/costs/x.pdf", "/api/internal/deploy-event"]) {
      const got = await other.page.evaluate((url) => fetch(url, { redirect: "manual" }).then((r) => r.status || r.type), to);
      note(`${to}: ${got}`);
      must(got !== 200, `${to} answers`);
    }
  }, { expect: [401, 403, 404, 405, 400] });
  await other.close();
}
