/**
 * Atlas Dunia Islam: static files of its own that Caddy serves from disk under /atlas/ (Indonesian)
 * and /atlas/en/ (English) (deploy/Caddyfile), next to the Next.js app like /belajar. Link to it with
 * a plain <a> (a full page load), never with the locale-aware <Link>.
 *
 * `at` opens one place: `baghdad-3d` (a land), `ruang-qibli` (a building), or ATLAS_ROOMS, the list
 * of buildings one can walk into.
 */
export const atlasUrl = (locale: string, at = "") => `/atlas/${locale === "en" ? "en/" : ""}${at && `#${at}`}`;
export const ATLAS_ROOMS = "bangunan";
