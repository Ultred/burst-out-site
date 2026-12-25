// Serves public/ the way the live site does, security headers included. `node tools/serve.mjs [port]`
import { createServer } from "node:http";
import { createReadStream, readFileSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const port = Number(process.argv[2]) || 8137;
const rules = JSON.parse(readFileSync(join(root, "vercel.json"), "utf8")).headers.map((r) => [new RegExp(`^${r.source}$`), r.headers]);
const kinds = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml",
  ".vtt": "text/vtt; charset=utf-8", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2",
  ".mp4": "video/mp4", ".m4a": "audio/mp4",
};
const look = (file) => { try { const s = statSync(file); return s.isFile() ? s : null; } catch { return null; } };

createServer((ask, answer) => {
  const path = decodeURIComponent(new URL(ask.url, "http://localhost").pathname);
  let file = join(root, "public", normalize(path));
  if (path.endsWith("/")) file = join(file, "index.html");
  let state = look(file);
  if (!state && look(join(file, "index.html"))) {
    answer.writeHead(308, { Location: `${path}/` }).end();
    return;
  }
  const status = state ? 200 : 404;
  if (!state) { file = join(root, "public", "404.html"); state = look(file); }
  for (const [match, headers] of rules) if (match.test(path)) for (const { key, value } of headers) answer.setHeader(key, value);
  if (!state) { answer.writeHead(404).end("Not found"); return; }
  answer.setHeader("Content-Type", kinds[extname(file)] || "application/octet-stream");
  answer.setHeader("Accept-Ranges", "bytes");
  const range = /^bytes=(\d*)-(\d*)$/.exec(ask.headers.range || "");
  if (range && status === 200) {
    const from = range[1] ? Number(range[1]) : state.size - Number(range[2]);
    const to = range[1] && range[2] ? Math.min(Number(range[2]), state.size - 1) : state.size - 1;
    answer.writeHead(206, { "Content-Range": `bytes ${from}-${to}/${state.size}`, "Content-Length": to - from + 1 });
    createReadStream(file, { start: from, end: to }).pipe(answer);
    return;
  }
  answer.writeHead(status, { "Content-Length": state.size });
  createReadStream(file).pipe(answer);
}).listen(port, "127.0.0.1", () => console.log(`http://127.0.0.1:${port}/`));
