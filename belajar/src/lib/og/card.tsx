import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";

import { OG_SIZE } from "@/lib/share";

import type { CardText } from "./text";

/**
 * Draws a share card (Open Graph / Twitter image, 1200×630 PNG) for the hub, the Qur'an track
 * and every lesson: the Dakwah-Lens logo and wordmark, the card's words (lib/og/text.ts — Latin
 * only: satori cannot shape Arabic) and the module's address. A card is one picture for everyone,
 * so it is always day: the day's sky, white words, the green of a meaning and the yellow of the
 * main button (light.css and globals.css; satori reads no stylesheet, so the values are written
 * here and og.test.ts holds them equal).
 *
 * Fonts are files in the repo, assets/og/ (the module's own faces, src/app/fonts: Marcellus and
 * Nunito Sans Regular as Google Fonts serves them, and Nunito Sans's digits for titles, whose
 * order below is the order a letter is looked up in; SIL OFL 1.1, licences beside them). With its
 * own fonts, satori never fetches one: next/og's default face has no ḥ ṣ ṭ ḍ, and a missing glyph
 * makes it download a fallback from Google at render time.
 *
 * Read from process.cwd(), the app root both in `next build` (where every card is drawn: the
 * og routes are force-static, dynamicParams false) and in the standalone server (the Dockerfile
 * copies assets/ next to public/, in case a card is ever drawn at request time).
 */
export const CARD_COLOURS = {
  "--sky-1": "#072c6b",
  "--sky-2": "#0f4c9c",
  "--sky-3": "#134b80",
  "--sky-ink-muted": "#deebff",
  "--sky-ink-soft": "#c4dcfb",
  "--color-ink": "#ffffff",
  "--color-good": "#a6fbdf",
  "--color-forest": "#ffce45",
} as const;
const C = CARD_COLOURS;
const TITLE = "Digits, Marcellus, Nunito Sans";

type Assets = { body: Buffer; title: Buffer; digits: Buffer; logo: string };
let assets: Promise<Assets> | null = null;

function loadAssets(): Promise<Assets> {
  assets ??= (async () => {
    const root = process.cwd();
    const [body, title, digits, logo] = await Promise.all([
      readFile(join(root, "assets/og/NunitoSans-Regular.ttf")),
      readFile(join(root, "assets/og/Marcellus-Regular.ttf")),
      readFile(join(root, "assets/og/NunitoSans-Digits.ttf")),
      readFile(join(root, "public/dakwah-lens-logo-short-removebg.png")),
    ]);
    return { body, title, digits, logo: `data:image/png;base64,${logo.toString("base64")}` };
  })();
  return assets;
}

export async function cardResponse(card: CardText): Promise<ImageResponse> {
  const { body, title, digits, logo } = await loadAssets();
  // Long lines step down a size so the longest ayah (Al-Fatihah 7) still fits the card.
  const translitSize = (card.translit?.length ?? 0) > 48 ? 30 : 36;
  const bodySize = card.body.length > 110 ? 28 : 32;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          padding: "52px 72px 40px",
          backgroundColor: C["--sky-2"],
          backgroundImage: `linear-gradient(172deg, ${C["--sky-1"]}, ${C["--sky-2"]} 54%, ${C["--sky-3"]})`,
          borderBottom: `14px solid ${C["--color-forest"]}`,
          color: C["--color-ink"],
          fontFamily: "Nunito Sans",
        }}
      >
        <div style={{ display: "flex", alignItems: "center" }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- satori draws a plain <img>, not next/image */}
          <img src={logo} width={92} height={91} alt="" />
          <div style={{ display: "flex", flexDirection: "column", marginLeft: 22 }}>
            <div style={{ fontFamily: TITLE, fontSize: 38, lineHeight: 1.1 }}>Dakwah-Lens</div>
            <div style={{ fontSize: 26, lineHeight: 1.3, marginTop: 4, color: C["--sky-ink-muted"] }}>{card.eyebrow}</div>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, justifyContent: "center" }}>
          <div style={{ fontFamily: TITLE, fontSize: 66, lineHeight: 1.12 }}>{card.title}</div>
          {card.translit ? (
            <div style={{ fontSize: translitSize, lineHeight: 1.3, marginTop: 18, color: C["--color-good"] }}>{card.translit}</div>
          ) : null}
          <div style={{ fontSize: bodySize, lineHeight: 1.4, marginTop: 18, color: card.translit ? C["--color-ink"] : C["--sky-ink-muted"] }}>
            {card.body}
          </div>
          {card.source ? (
            <div style={{ fontSize: 20, lineHeight: 1.3, marginTop: 10, color: C["--sky-ink-soft"] }}>{card.source}</div>
          ) : null}
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", fontSize: 22, color: C["--sky-ink-soft"] }}>
          <div>dakwah-lens.id/belajar</div>
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: [
        { name: "Nunito Sans", data: body, weight: 400, style: "normal" },
        { name: "Marcellus", data: title, weight: 400, style: "normal" },
        { name: "Digits", data: digits, weight: 400, style: "normal" },
      ],
      headers: { "cache-control": "public, max-age=86400" },
    },
  );
}
