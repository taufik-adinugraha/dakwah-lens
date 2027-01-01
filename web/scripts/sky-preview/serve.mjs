/** A small server for what build.mjs drew: `/about` (a fixture) or `/id/about` (its address on the site). */
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const WEB = path.resolve(import.meta.dirname, "../..");
const ROOTS = [path.resolve(process.env.SKY_PREVIEW ?? path.join(WEB, ".sky-preview")), path.join(WEB, "public")];
const TYPES = {
  html: "text/html; charset=utf-8",
  css: "text/css",
  js: "text/javascript",
  json: "application/json",
  webp: "image/webp",
  png: "image/png",
  jpg: "image/jpeg",
  svg: "image/svg+xml",
  woff2: "font/woff2",
  mp3: "audio/mpeg",
  mp4: "video/mp4",
};

export function serve(port = 0) {
  const server = http.createServer((request, response) => {
    if (request.url === "/favicon.ico") return void response.writeHead(204).end();
    let wanted = decodeURIComponent(new URL(request.url, "http://x").pathname).replace(/(?<=.)\/$/, "");
    const addresses = JSON.parse(fs.readFileSync(path.join(ROOTS[0], "addresses.json"), "utf8"));
    if (addresses[wanted]) wanted = `/${addresses[wanted]}`;
    for (const root of ROOTS)
      for (const file of [path.join(root, wanted), path.join(root, `${wanted}.html`)]) {
        if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) continue;
        response.writeHead(200, { "content-type": TYPES[file.split(".").pop()] ?? "application/octet-stream" });
        fs.createReadStream(file).pipe(response);
        return;
      }
    response.writeHead(404).end("404");
  });
  return new Promise((done) => server.listen(port, "127.0.0.1", () => done({ port: server.address().port, close: () => server.close() })));
}
