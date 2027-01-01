import { ThemePicture } from "@/sky/SkyPicture";

/** The object of a theme; an occasion has none and gets a lantern. */
export function Emblem({ theme, special, size = 78 }: { theme: string; special: boolean; size?: number }) {
  return special ? (
    <img src="/langit/lentera-ungu.webp" loading="lazy" width={size} height={size} alt="" />
  ) : (
    <ThemePicture slug={theme} width={size} height={size} alt="" />
  );
}
