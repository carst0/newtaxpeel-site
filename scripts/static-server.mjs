import fs from "node:fs";
import http from "node:http";
import { findAsset, matchRedirect } from "./dist.mjs";

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".woff2": "font/woff2",
};

export function startStaticServer() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    let pathname = decodeURIComponent(url.pathname);
    if (pathname.length > 1 && pathname.endsWith("/")) {
      res.writeHead(301, { Location: pathname.slice(0, -1) + url.search });
      res.end();
      return;
    }
    const redirect = matchRedirect(pathname);
    if (redirect) {
      res.writeHead(redirect.status, { Location: redirect.location });
      res.end();
      return;
    }
    const asset = findAsset(pathname);
    if (!asset) {
      const missing = findAsset("/404");
      const body = missing ? fs.readFileSync(missing) : "Not found";
      res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
      res.end(body);
      return;
    }
    const ext = asset.endsWith(".html") ? ".html" : asset.slice(asset.lastIndexOf("."));
    res.writeHead(200, { "Content-Type": TYPES[ext] ?? "application/octet-stream" });
    res.end(fs.readFileSync(asset));
  });
  return new Promise((resolve) => {
    server.listen(Number(process.env.PORT || 0), "127.0.0.1", () => {
      const address = server.address();
      resolve({ server, port: typeof address === "object" && address ? address.port : 0 });
    });
  });
}
