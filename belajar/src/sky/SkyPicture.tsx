import type { ComponentProps } from "react";

import { themeObject, themePicture } from "./themes";

type Img = Omit<ComponentProps<"img">, "src" | "width" | "height" | "alt"> & {
  width: number;
  height: number;
  /** Empty for something that only decorates. */
  alt: string;
};

/**
 * An object in the light of the hour: `/belajar/langit/<name>-<pagi|siang|sore|malam>.webp`, all four of the
 * same size. The server sends the one of the day; FIRST_PICTURES in the frame, and later the engine
 * (engine/ruang.js, R.gambar), put the right one in its place. `lazy`, because the browser would
 * otherwise fetch the day's picture first and then the right one as well.
 */
export function SkyPicture({ name, alt, ...rest }: Img & { name: string }) {
  return (
    <img
      data-benda={name}
      src={`/belajar/langit/${name}-siang.webp`}
      alt={alt}
      loading="lazy"
      suppressHydrationWarning
      {...rest}
    />
  );
}

/** The object of a theme (themes.ts); a theme without one gets the paper scroll. */
export function ThemePicture({ slug, alt, ...rest }: Img & { slug: string }) {
  return (
    <img
      data-benda={themeObject(slug)}
      src={themePicture(slug, "siang", false)}
      alt={alt}
      loading="lazy"
      suppressHydrationWarning
      {...rest}
    />
  );
}

/** Runs right after the page's html, before its pictures are drawn: the same choice as R.gambar. */
export const FIRST_PICTURES =
  `(function(d){var c=d.documentElement.dataset.cahaya;d.querySelectorAll("img[data-benda]").forEach(function(i){` +
  `var u=i.getAttribute("src"),l=/^tema-/.test(i.dataset.benda)&&c!="malam"?"siang":c,` +
  `v=u.replace(/-siang(?=[-.])/,"-"+l);if(v!=u)i.src=v})})(document)`;
