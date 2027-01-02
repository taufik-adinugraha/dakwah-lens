# The sky pages

The new look of dakwah-lens.id: one sky by the clock of the reader (morning, day, evening, night), and what is said
stands in it. A page is moved here one at a time; until then it lives on in the old look.

- `src/app/[locale]/(sky)/`: the pages that have moved, with the root layout of the new look.
- `src/app/[locale]/(classic)/`: every other page and `/admin`, with the old layout and Tailwind.

The two never share a style: going from one to the other loads the whole page. Addresses don't change.

## What is where

| | |
|---|---|
| `pages/<name>/` | one page: `View.tsx` (all that is seen), `<name>.css`, `script.js` (what moves), `<Name>Script.tsx`, `View.test.tsx` |
| `pages.ts` | one line per address: name, part of the site (its colour), kind of sky, reading page or not |
| `chrome/` | the frame: header, foot, back arrow, account, notice, toast, deploy line |
| `engine/` | what paints and moves, as the design made it; `W` (below) is one run of it |
| `styles/base.css` | on every page. `buku.css` (the turning book), `bagian.css` (scroll, line with drawings), `grafik.css` (graphs): imported by the page that uses them |
| `SkyLink`, `ArabicText`, `SkyPicture`, `ThemePicture`, `Scroll`, `Book` | parts for a View |
| `Cover`, `styles/film.css`, `films.ts` | the cover of a video as a link, with what this browser has watched of it (videos, Progres) |
| `styles/petikan.css` | a passage of a kitab on the two pages of the book: Kitab and Tersimpan |
| `Quiet`, `styles/sepi.css` | a page that says one thing in the open sky: one object, one sentence, one button (login, the links from a mail, the 404, a page that failed) |
| `public/langit/` | pictures, each with a line in its `CREDITS.md` |
| `scripts/sky-preview/` | looks at a page without Next |

## Moving a page, step by step

The pilot is `/about` (`pages/about/`, `(sky)/about/page.tsx`). Open it beside this list.

1. **List what the live page does**: every feature and state (empty, error, signed in, many items), every text. Nothing
   is dropped. A text or feature the design lacks is added in the same spirit.
2. **`View.tsx`**: the markup of the design's page, everything between `<main>` and `</main>`, with real texts and data.
   A plain function `XxxView(props)`: not `async`, no database. Props are plain data (dates as text), because the preview
   feeds it from a json file. `useTranslations`, `useLocale` are fine. It imports its own css and renders its script last.
   - Links: `<SkyLink href="/contact">`, without the language. They are plain `<a>`; nothing is fetched ahead.
   - Arabic: `<ArabicText>{text}</ArabicText>`, straight from the data. A script that writes Arabic itself takes it from
     such an element, or through `openTanwin`. What is copied or shared comes from the data, not from the screen.
   - An object that exists in four lights: `<SkyPicture name="kitab" …>`; the object of a theme: `<ThemePicture slug=…>`.
     An ordinary picture: `<img>` with `width`, `height`, `alt`, and `loading="lazy"` below the first screen.
   - A part React has to change by itself (a form, comments) is a client component of its own. If it uses texts:
     `<WithMessages names={["Discussion"]}>` around it, because the sky pages don't send all texts to the browser.
3. **`<name>.css`**: `node ~/.dakwah/desain_2026/alat_pindah/css.mjs <design.css> src/sky/pages/x/x.css --halaman x`. It
   puts everything inside `:where([data-halaman="x"]) { … }`, so a class name can't reach another page. Write new
   rules inside it too; a condition on `<html>` becomes `&[data-cahaya="malam"] .thing`, `&:not(.hidup) .thing`.
   Only `@keyframes`, `@property` and `@font-face` stand outside: give those names the page's own prefix.
4. **`script.js`**: `node ~/.dakwah/desain_2026/alat_pindah/port.mjs <design.js> src/sky/pages/x/script.js start`, then put
   the comments in English and take data from `W.data`. `XxxScript.tsx` is four lines, as in the pilot. Exactly one
   such component on every page; a page without a script of its own renders `<SkyScript />`.
5. **`pages.ts`**: the line is there already; check it.
6. **`page.tsx`**: `git mv` it from `(classic)` to `(sky)`, keep everything above the markup (metadata, share picture,
   JSON-LD, no-index, `notFound()`, caches), and return `<XxxView …/>`. Its helpers in the old folder: move those the new
   page uses, delete those nobody uses any more. No `loading.tsx` in `(sky)`: the page before stays until the next is there.
7. **Example data**: `scripts/sky-preview/fixtures/x.json`, one more file for each state worth looking at (`x.empty.json`).
8. **Look and test** (below), then commit only your own paths: `git commit -m "…" -- <paths>`.

Texts live in `messages/id.json`, and the same keys in `en.json` (English is switched off, not gone).

## `W`, what a page script gets

`export function start(W)` runs once the page is there. Use `W`'s own versions of what has to end with the page:
`W.on(target, type, fn)`, `W.setTimeout`, `W.setInterval`, `W.requestAnimationFrame`, `new W.ResizeObserver` (and the
other observers), `W.gl(canvas, "webgl", …)`, `W.atEnd(undo)`. `port.mjs` puts them in by itself.

| | |
|---|---|
| `W.data` | what `<XxxScript data={…} />` was given |
| `W.Situs` | `$`, `$$`, `W` `H` `y` (screen and scroll), `TENANG` (reduced motion), `saatUkur(fn)` (now and whenever sizes change), `atur(fn)` (every picture), `posisi(el)`, `minta()`, `ukur()`; `pasangBumi`, `lapisBumi` for a globe |
| `W.Ruang` | `pasang({ rapat, awan, bulan, bulanRendah, bulanDi, diam, lukis })` once: the sky of this page; `tinta([...])`: texts whose colour follows the sky behind them |
| `W.Lapang` | `lapis(Situs)`, `titip(canvas, …)`, `mendarat(…)`: objects, clouds and ground that stand in the page |
| not started by itself | import and call it first: `ikon(W)`, `bagian(W)`, `b_bersama(W)` (copy, share, screen stays on), `ketik(W)` (search field that types its own examples), `grafik(W)`, `batang(W)` (graphs), `bumi(W)` (large globe), `orbit(W)` (the home page's objects) |

What belongs to a place on the page must never be painted by the canvas behind it (`#langit`): it comes one picture late
and seems to shake. Give it a canvas in the page.

A script never moves or removes something that a client component drew. It may write into elements of the View.

Class names the frame and the engine use everywhere: `lapis`, `alam`, `awan-sela`, `bulan-sela`, `tempel`,
`panggung-bumi`, `kanvas-bumi`, `kaca-kanvas`, `akun`, `balik`, `ke-atas`, `kabar-kaca`, `pengumuman`, and those in `styles/`.

## Looking and testing

```bash
node scripts/sky-preview/build.mjs x            # 1-2 seconds: the page as plain html, css and script, in .sky-preview/
node scripts/sky-preview/build.mjs x --serve    # and open it: http://127.0.0.1:4321/x?cahaya=malam
node scripts/sky-preview/photo.mjs x --at 0,.part,end     # four lights, laptop and phone; prints every fault of the console
node scripts/sky-preview/scroll.mjs x           # must say "steady" and "stops clean" four times
npx vitest run src/sky                          # among others: rules every moved page has to keep (pages.test.tsx)
npx tsc --noEmit && npx eslint src/sky
```

Look at every photo beside the design's own page in the same light and size. Also once each: `--nojs` (all texts are
there and can be read), `--query gl=0` (without WebGL), `--calm` (reduced motion), the keyboard, a signed-in reader.
`HYDRATION` in the console means the View came out differently on the server and in the browser.

The preview is not Next: routing, server actions, caches and `page.tsx` itself run only in the real site.

## Not to do

- No Tailwind classes, no `next/link`, no `next/image`, no icon library here.
- No cards, pills, chips, label badges. Yellow (`.tombol`) is only for what one can press.
- No clock and no chance (`Date.now()`, `Math.random()`) in a View: server and browser would differ. Hand it in.
- No change of a picture under the same name (a week in the browser's cache): new name, new line in `CREDITS.md`.
- Nothing that only a script can show: `hidup` on `<html>` is there when scripts run; without it the page must be complete.
  What a script places (`left: calc(var(--x) * 1px)`) needs a plain place too: `&:not(.hidup) .thing { position: static }`,
  as in `about.css`; the shared parts have theirs.

## Where the engine comes from

It was made as plain scripts in `~/.dakwah/desain_2026/d_bumi` (the owner's design trial, not in this repository), and
its names were kept, so a repair there can be carried over: `alat_pindah/ambil.sh baru`, then
`git merge-file web/src/sky/engine/x.js dasar_port/js/x.js baru/js/x.js` (styles likewise), then `baru` replaces `dasar_port`.
What the design's `lapang.js` draws of the home page's objects stands in `orbit.js` here: carry a change there over by hand.

Left out on purpose, because no page of the site uses it: the painter of the older sky with water (`langit.js`; the engine's
file keeps only the light and the colours), the older foot, the classes `.layar .kilat .main .cermin .bumi .nama-tempat
.uji-coba` of `dasar.css`. A page that needs one of them (the single video: `.layar`) takes it into its own css.
Not moved yet: `simpanan.js` (saved readings, on this site that is `lib/progress.ts` and the bookmarks), `a4_koran.js` (a list
the server can draw), `a_bersama.js` (the large glass word on the progress page). The page that uses them brings them.
