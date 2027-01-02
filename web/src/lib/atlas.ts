/**
 * Atlas Sejarah Islam: static files of its own that Caddy serves from disk under this path
 * (deploy/Caddyfile), next to the Next.js app like /belajar. Link to it with a plain <a>
 * (a full page load), never with the locale-aware <Link>.
 */
export const ATLAS_URL = "/atlas/";
/** Opens the list of buildings one can walk into. */
export const ATLAS_ROOMS_URL = `${ATLAS_URL}#bangunan`;
