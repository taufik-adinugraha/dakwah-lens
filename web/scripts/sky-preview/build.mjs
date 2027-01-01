/**
 * Draws sky pages without Next: every fixture (fixtures/*.json, a page's View with example data) becomes
 * a plain html page with its own css and js in web/.sky-preview, the way the site would send it. Takes a
 * second or two, needs no database and hardly any memory.
 *
 *   node scripts/sky-preview/build.mjs                 all fixtures
 *   node scripts/sky-preview/build.mjs about video     only these
 *   node scripts/sky-preview/build.mjs about --serve   and keep them at http://127.0.0.1:4321/about
 *   node scripts/sky-preview/build.mjs --all-videos    and a page for every video of lib/media-videos.ts
 *   SKY_PREVIEW=<folder> node …                        a copy of your own beside that one (photo.mjs, scroll.mjs too)
 *
 * What it shares with the site: the View, the frame, <html>, the texts, the css through the same Tailwind
 * step and the browsers Next builds for. What it doesn't: Next's own routing and server actions (stubs/),
 * and page.tsx itself. esbuild and lightningcss are there because vitest and Tailwind need them.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import tailwind from "@tailwindcss/postcss";
import { build } from "esbuild";
import { browserslistToTargets, transform } from "lightningcss";
import postcss from "postcss";

import { serve } from "./serve.mjs";

const HERE = import.meta.dirname;
const WEB = path.resolve(HERE, "../..");
const OUT = path.resolve(process.env.SKY_PREVIEW ?? path.join(WEB, ".sky-preview"));
const at = (...p) => path.join(WEB, ...p);

const names = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const all = fs
  .readdirSync(path.join(HERE, "fixtures"))
  .filter((f) => f.endsWith(".json"))
  .map((f) => f.slice(0, -5));
const wanted = names.length ? all.filter((n) => names.includes(n) || names.includes(n.split(".")[0])) : all;
if (!wanted.length) throw new Error(`No fixture for ${names.join(", ")}. There are: ${all.join(", ")}`);

const started = Date.now();
fs.mkdirSync(OUT, { recursive: true });

/** What only exists inside Next, replaced. */
const withoutNext = {
  name: "without-next",
  setup(b) {
    const stub = (file) => () => ({ path: path.join(HERE, "stubs", file) });
    b.onResolve({ filter: /^next\/navigation$/ }, stub("navigation.ts"));
    b.onResolve({ filter: /^next\/font\/local$/ }, stub("font.ts"));
    b.onResolve({ filter: /^server-only$/ }, stub("empty.ts"));
    // Reads the texts through Next; here every page has all of them.
    b.onResolve({ filter: /(^|\/)messages$/ }, stub("messages.tsx"));
    b.onResolve({ filter: /^@\// }, ({ path: p, ...rest }) => b.resolve(`./src/${p.slice(2)}`, { ...rest, resolveDir: WEB }));
    // Server actions answer nothing here, unless the page is given an answer: `globalThis.actions = { name: async (form) => … }`.
    b.onLoad({ filter: /\/web\/src\/.*\.tsx?$/ }, ({ path: file }) => {
      const code = fs.readFileSync(file, "utf8");
      if (!/^\s*(\/\*[\s\S]*?\*\/\s*|\/\/.*\n\s*)*["']use server["']/.test(code)) return undefined;
      const actions = [...code.matchAll(/export (?:async )?(?:function|const) (\w+)/g)].map((m) => m[1]);
      return { contents: actions.map((a) => `export const ${a} = async (...given) => globalThis.actions?.${a}?.(...given);`).join("\n"), loader: "js" };
    });
  },
};

/** A fixture: { page (its folder in src/sky/pages), path (its address without /id), props (for the View),
 *  visitor?, notice?, flash?, deploy?, now? }. "@now" becomes the moment of the build. */
const fixtures = wanted.map((name) => {
  const text = fs.readFileSync(path.join(HERE, "fixtures", `${name}.json`), "utf8");
  const { page: folder, ...given } = JSON.parse(text.replaceAll('"@now"', JSON.stringify(new Date())));
  const view = at("src/sky/pages", folder, "View.tsx");
  const component = /export (?:default )?function (\w*View)\b/.exec(fs.readFileSync(view, "utf8"))?.[1];
  if (!component) throw new Error(`${view} exports no function …View`);
  return { name, view, component, given };
});

const common = {
  bundle: true,
  write: false,
  absWorkingDir: WEB,
  jsx: "automatic",
  logLevel: "warning",
  plugins: [withoutNext],
  loader: { ".woff2": "empty" },
  // Pictures a page's css names: they are served from public/ under the same address.
  external: ["/langit/*", "/atlas-globe/*"],
  // The complete words of React when page and server don't agree.
  define: { "process.env.NODE_ENV": '"development"', "process.env": "{}" },
};

// Every video with its own text: they share the script and the css of the example "video".
if (process.argv.includes("--all-videos") && wanted.includes("video")) {
  const contents = `export { curatedVideos } from "@/lib/media-videos"; export { videoText } from "@/lib/video-texts";`;
  const lib = await build({ ...common, stdin: { contents, loader: "ts", resolveDir: WEB }, platform: "node", format: "esm", outfile: path.join(OUT, "videos.mjs") });
  fs.writeFileSync(path.join(OUT, "videos.mjs"), lib.outputFiles[0].contents);
  const { curatedVideos, videoText } = await import(`${pathToFileURL(path.join(OUT, "videos.mjs"))}?${Date.now()}`);
  const videos = curatedVideos();
  const example = fixtures.find(({ name }) => name === "video");
  for (const video of videos)
    fixtures.push({
      ...example,
      name: `video.${video.youtubeId}`,
      like: "video",
      given: { path: `/media/video/${video.youtubeId}`, props: { video, videos, text: videoText(video) } },
    });
}

const page = (f) =>
  `import { Page } from "./scripts/sky-preview/page.tsx";\n` +
  `import { ${f.component} as View } from ${JSON.stringify(f.view)};\n`;

// 1. The html, as the server would send it.
const [server] = (
  await build({
    ...common,
    stdin: {
      contents:
        `import { renderToString } from "react-dom/server.browser";\n` +
        fixtures.map((f, i) => page(f).replace(/\bView }/, `View${i} }`).replace(/\bPage }/, `Page as Page${i} }`)).join("") +
        `export { fontCss } from "./scripts/sky-preview/stubs/font.ts";\n` +
        `export const render = (i, data) => { globalThis.__SKY_PATH = data.path;\n` +
        `  const [Page, View] = [${fixtures.map((_, i) => `[Page${i}, View${i}]`).join(", ")}][i];\n` +
        `  return renderToString(<Page View={View} data={data} />); };\n`,
      loader: "tsx",
      resolveDir: WEB,
    },
    platform: "node",
    format: "esm",
    outfile: path.join(OUT, "server.mjs"),
    banner: { js: `import { createRequire } from "node:module"; const require = createRequire(${JSON.stringify(at("package.json"))});` },
  })
).outputFiles.filter((f) => f.path.endsWith(".mjs"));
fs.writeFileSync(server.path, server.contents);
const { render, fontCss } = await import(`${pathToFileURL(server.path)}?${Date.now()}`);

// 2. The css: the same steps as in the site's build.
const NEXT_BROWSERS = ["chrome 111", "edge 111", "firefox 111", "safari 16.4"];
const targets = browserslistToTargets(NEXT_BROWSERS);
async function css(file) {
  const { css: done } = await postcss([tailwind()]).process(fs.readFileSync(file, "utf8"), { from: file, to: file });
  return transform({ filename: path.relative(WEB, file), code: Buffer.from(done), minify: false, targets }).code;
}
const base = Buffer.concat([Buffer.from(fontCss("/fonts/")), await css(at("src/sky/styles/base.css"))]);
fs.writeFileSync(path.join(OUT, "base.css"), base);
fs.cpSync(at("src/sky/fonts"), path.join(OUT, "fonts"), { recursive: true });

const messages = JSON.parse(fs.readFileSync(at("messages/id.json"), "utf8"));
const addresses = {};
for (const [i, f] of fixtures.entries()) {
  const { name, view, given, like = name } = f;
  const data = { visitor: null, notice: null, flash: null, deploy: null, props: {}, ...given, messages };

  // 3. The script: the same tree again, made alive as in the site.
  if (like === name) {
    const bundle = await build({
      ...common,
      stdin: {
        contents:
          `import { hydrateRoot } from "react-dom/client";\n${page(f)}` +
          `const data = JSON.parse(document.getElementById("data").textContent);\n` +
          `globalThis.__SKY_PATH = data.path;\n` +
          `hydrateRoot(document, <Page View={View} data={data} />, { onRecoverableError: (e) => console.error("HYDRATION", e.message) });\n`,
        loader: "tsx",
        resolveDir: WEB,
      },
      platform: "browser",
      format: "iife",
      sourcemap: "inline",
      metafile: true,
      outfile: path.join(OUT, `${name}.js`),
    });
    fs.writeFileSync(path.join(OUT, `${name}.js`), bundle.outputFiles.find((o) => o.path.endsWith(".js")).contents);

    // The page's own css in the order in which its files import it.
    const own = Object.keys(bundle.metafile.inputs).filter((p) => p.endsWith(".css"));
    const parts = [];
    for (const file of cssInOrder(view, own.map((p) => at(p)))) parts.push(await css(file));
    fs.writeFileSync(path.join(OUT, `${name}.css`), Buffer.concat(parts));
  }

  // What Next puts into the head: charset, viewport (as in `(sky)/layout.tsx`), title, styles.
  const html = render(i, data)
    .replace("<head>", `<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`)
    .replace("</head>", `<title>${name}</title><link rel="stylesheet" href="/base.css"><link rel="stylesheet" href="/${like}.css"></head>`)
    .replace("</body>", () => `<script type="application/json" id="data">${JSON.stringify(data).replaceAll("<", "\\u003c")}</script><script src="/${like}.js"></script></body>`);
  fs.writeFileSync(path.join(OUT, `${name}.html`), `<!DOCTYPE html>${html}`);
  addresses[`/id${data.path === "/" ? "" : data.path}`] ??= name;
}
fs.writeFileSync(path.join(OUT, "addresses.json"), JSON.stringify(addresses, null, 1));
console.log(`${fixtures.length} page(s) in ${OUT}, ${Date.now() - started} ms: ${wanted.join(", ")}`);

/** The css files behind a View, depth first, as a bundler puts them. */
function cssInOrder(entry, known, seen = new Set(), found = []) {
  if (seen.has(entry)) return found;
  seen.add(entry);
  for (const [, wantedPath] of fs.readFileSync(entry, "utf8").matchAll(/^(?:import|export)\s[^"']*["']([^"']+)["']/gm)) {
    const target = wantedPath.startsWith("@/") ? at("src", wantedPath.slice(2)) : path.resolve(path.dirname(entry), wantedPath);
    if (target.endsWith(".css")) {
      if (known.includes(target) && !found.includes(target)) found.push(target);
      continue;
    }
    if (!wantedPath.startsWith("@/") && !wantedPath.startsWith(".")) continue;
    const file = ["", ".tsx", ".ts", ".js"].map((x) => target + x).find((x) => fs.existsSync(x) && fs.statSync(x).isFile());
    if (file) cssInOrder(file, known, seen, found);
  }
  return found;
}

if (process.argv.includes("--serve")) console.log(`http://127.0.0.1:${(await serve(4321)).port}/${wanted[0]}`);
else process.exit(0); // esbuild and Tailwind would keep it waiting
