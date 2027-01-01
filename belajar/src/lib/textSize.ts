/**
 * The size of the letters is one choice for the whole website: the "A" buttons of the reading pages (web/,
 * src/sky/reading/ukuran.js) keep it under this key as a step from 0 to 4, with 1 as the normal size. The module has
 * three sizes, so its own steps are the nearest ones; a choice made here changes the reading pages too.
 */
export type TextSize = "normal" | "besar" | "sangat-besar";

export const TEXT_SIZES: readonly TextSize[] = ["normal", "besar", "sangat-besar"];

export const SIZE_KEY = "khutbah-ukuran";
/** Where the module kept its own size before 30 December 2026: read as long as the shared choice is missing. */
export const OLD_SIZE_KEY = "belajar:v1:text-size";

const isTextSize = (v: unknown): v is TextSize => TEXT_SIZES.includes(v as TextSize);

/** What is stored for a size: its step on the reading pages. */
export const stepOf = (size: TextSize) => String(TEXT_SIZES.indexOf(size) + 1);

/** The size that is meant by what is stored under the two keys; null when nothing is. */
export function sizeOf(step: string | null, old: string | null): TextSize | null {
  if (step && /^[0-4]$/.test(step)) return TEXT_SIZES[Math.min(Math.max(Number(step) - 1, 0), 2)];
  return isTextSize(old) ? old : null;
}

/**
 * Before the first paint: the same rule as `sizeOf`, for the head of the page, so it never flashes at the wrong size.
 * It follows another script in the same <script>, so it begins with the semicolon that may be missing there.
 */
export const TEXT_SIZE_SCRIPT = `;(function(){try{var d=document.documentElement,g=function(k){return localStorage.getItem(k)},n=g("${SIZE_KEY}"),s=/^[0-4]$/.test(n||"")?["","","besar","sangat-besar","sangat-besar"][n]:g("${OLD_SIZE_KEY}");if(s==="besar"||s==="sangat-besar")d.dataset.textSize=s}catch(e){}})();`;
