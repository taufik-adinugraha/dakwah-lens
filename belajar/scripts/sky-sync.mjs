// The front page of Belajar has the sky of the main site (web/src/sky, its README.md explains it). The two
// apps are built apart and share no code, so the files the front page needs are copied:
//
//   node scripts/sky-sync.mjs            copy them again (after a change in web/src/sky)
//   node scripts/sky-sync.mjs --check    say which copies differ, and fail if one does
//
// Never edit a copy (src/sky/, public/langit/): change web's file and copy it again. What belongs to
// Belajar alone stands in src/components/front/. scripts/sky-sync.test.mjs fails while a copy differs.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = join(dirname(fileURLToPath(import.meta.url)), "..");
const WEB = join(HERE, "../web");

const SKY = [
  ...["sky", "start", "langit", "bumi_kecil", "lapang", "situs", "ruang", "layar", "per_layar", "kaki_jalan", "pictures", "grafik"].map((f) => `engine/${f}.js`),
  ...["base", "dasar", "lapang", "ruang", "warna", "kaki", "kaki_jalan", "chrome", "grafik"].map((f) => `styles/${f}.css`),
  ...["Footer.tsx", "footer-lines.ts", "SocialLogos.tsx", "Marks.tsx", "BackToTop.tsx"].map((f) => `chrome/${f}`),
  "SkyScript.tsx",
  "SkyPicture.tsx",
  "SkyLink.tsx",
  "ArabicText.tsx",
  "pages/lost/Kite.tsx",
  "address.ts",
  "arabic.ts",
  "fonts.ts",
  "light.ts",
  "themes.ts",
];
/** What the copied files take from web/src/lib. */
const LIB = ["activity.ts", "date-id.ts", "donations.ts", "social-accounts.ts", "step-back.ts"];
/** The lesson pages have most of these fonts already (src/app/fonts), so the front page shares them. */
const FONTS = ["langit-arab.woff2", "marcellus-latin-ext.woff2", "marcellus-latin.woff2", "nunito-sans-digits.woff2", "nunito-sans-latin.woff2"];
const PICTURES = [
  "awan-gumul",
  "awan-hampar",
  "awan-panjang",
  "bumi-kecil",
  "emblem",
  "emblem-kecil",
  "peta-bumi-kecil",
  ...["pagi", "siang", "sore", "malam"].map((light) => `mushaf-${light}`),
].map((name) => `${name}.webp`);
/** The texts of the frame, from web/messages: these keys, under the same names. */
const TEXTS = {
  Sky: ["skip", "parts", "part", "search", "progress", "other_pages", "foot", "tagline", "free", "donate", "account"],
  App: ["back", "back_to_top"],
  Footer: ["privacy_changes", "social_link"],
};

/** The only differences between a file of web and its copy: where this app keeps its pictures, the
 *  few files of web/src/lib, and its fonts. */
const rewritten = (code) =>
  code
    .replaceAll("/langit/", "/belajar/langit/")
    .replaceAll('from "@/lib/', 'from "@/sky/lib/')
    .replaceAll('"./fonts/', '"../app/fonts/');

const texts = (locale) => {
  const all = JSON.parse(readFileSync(join(WEB, `messages/${locale}.json`), "utf8"));
  const picked = Object.fromEntries(Object.entries(TEXTS).map(([ns, keys]) => [ns, Object.fromEntries(keys.map((k) => [k, all[ns][k]]))]));
  return `${JSON.stringify(picked, null, 2)}\n`;
};

/** [the copy, how it is made]; the copies' paths are relative to belajar/. */
const COPIES = [
  ...SKY.map((f) => [`src/sky/${f}`, () => rewritten(readFileSync(join(WEB, "src/sky", f), "utf8"))]),
  ...LIB.map((f) => [`src/sky/lib/${f}`, () => rewritten(readFileSync(join(WEB, "src/lib", f), "utf8"))]),
  ...["id", "en"].map((locale) => [`src/sky/messages/${locale}.json`, () => texts(locale)]),
  ...FONTS.map((f) => [`src/app/fonts/${f}`, () => readFileSync(join(WEB, "src/sky/fonts", f))]),
  ["src/app/fonts/OFL-langit-arab.txt", () => readFileSync(join(WEB, "src/sky/fonts/OFL-langit-arab.txt"))],
  ...PICTURES.map((f) => [`public/langit/${f}`, () => readFileSync(join(WEB, "public/langit", f))]),
];
/** Files of ours in the folders of the copies: a language choice (here there is none), the pictures' list. */
const OWN = new Set(["src/sky/chrome/LanguageChoice.tsx"]);

const filesIn = (dir) =>
  existsSync(dir)
    ? readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile())
        .map((f) => relative(HERE, join(f.parentPath, f.name)))
    : [];

/** Is the main site's code here at all? (Not in the Docker build, which only gets belajar/.) */
export const hasWeb = existsSync(join(WEB, "src/sky"));

/** Every copy that is not what it should be, in words. */
export function drift() {
  const names = new Set(COPIES.map(([to]) => to));
  const wrong = COPIES.flatMap(([to, make]) => {
    const file = join(HERE, to);
    if (!existsSync(file)) return [`${to}: missing`];
    return Buffer.from(make()).equals(readFileSync(file)) ? [] : [`${to}: differs from web's`];
  });
  const extra = filesIn(join(HERE, "src/sky")).filter((f) => !names.has(f) && !OWN.has(f));
  return [...wrong, ...extra.map((f) => `${f}: not in the list`)];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!hasWeb) {
    console.error("web/src/sky is not here: nothing to compare with");
    process.exit(1);
  }
  if (!process.argv.includes("--check")) {
    for (const [to, make] of COPIES) {
      const file = join(HERE, to);
      const content = Buffer.from(make());
      if (existsSync(file) && content.equals(readFileSync(file))) continue;
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, content);
      console.log(`copied ${to}`);
    }
    for (const f of filesIn(join(HERE, "src/sky"))) {
      if (COPIES.some(([to]) => to === f) || OWN.has(f)) continue;
      rmSync(join(HERE, f));
      console.log(`removed ${f}`);
    }
  }
  const wrong = drift();
  if (wrong.length) {
    console.error(`The sky of Belajar differs from the main site's:\n${wrong.join("\n")}\nRun: node scripts/sky-sync.mjs`);
    process.exit(1);
  }
  console.log(`${COPIES.length} copies of the main site's sky are the same`);
}
