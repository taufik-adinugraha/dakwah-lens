/* next/font/local without Next: the same five font files under a name of their own. */
type Options = {
  src: string;
  variable: string;
  weight?: string;
  display?: string;
  declarations?: { prop: string; value: string }[];
};
const fonts: Options[] = [];

export default function localFont(options: Options) {
  fonts.push(options);
  return { variable: `font-${fonts.length}`, className: "", style: { fontFamily: `sky-${fonts.length}` } };
}

export const fontCss = (folder: string) =>
  fonts
    .map(({ src, variable, weight, display = "swap", declarations = [] }, i) => {
      const more = [...declarations, ...(weight ? [{ prop: "font-weight", value: weight }] : [])];
      return (
        `@font-face{font-family:sky-${i + 1};src:url(${folder}${src.split("/").pop()}) format("woff2");` +
        `font-display:${display};${more.map((d) => `${d.prop}:${d.value};`).join("")}}\n` +
        `.font-${i + 1}{${variable}:sky-${i + 1}}\n`
      );
    })
    .join("");
