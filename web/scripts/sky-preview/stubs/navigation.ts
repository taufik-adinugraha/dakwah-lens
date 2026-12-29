/* next/navigation without Next: the address comes from the fixture. */
const path = () => `/id${(globalThis as { __SKY_PATH?: string }).__SKY_PATH ?? "/"}`.replace(/\/$/, "");

export const usePathname = path;
export const useSearchParams = () => new URLSearchParams(typeof location === "undefined" ? "" : location.search);
export const useParams = () => ({ locale: "id" });
export const useRouter = () => ({
  push: (href: string) => location.assign(href),
  replace: (href: string) => location.replace(href),
  refresh: () => location.reload(),
  back: () => history.back(),
  forward: () => history.forward(),
  prefetch: () => {},
});
export function notFound(): never {
  throw new Error("notFound()");
}
export function redirect(href: string): never {
  throw new Error(`redirect(${href})`);
}
/** lib/form-failure.ts: nothing here redirects, and no action is from an older release. */
export const unstable_rethrow = (_err: unknown) => {};
export const unstable_isUnrecognizedActionError = (_err: unknown) => false;
