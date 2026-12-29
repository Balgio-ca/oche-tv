// Runs the built app in a desktop browser: arrows, Enter, and Escape for Back.
import './build.mjs';
import http from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, normalize, extname } from 'node:path';
const root = new URL('../dist/app/', import.meta.url).pathname.replace(/%20/g, ' '), port = +process.env.PORT || 8126;
const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png' };
http.createServer((q, r) => {
  const f = join(root, normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^\/$/, '/index.html'));
  if (!f.startsWith(root) || !existsSync(f) || !statSync(f).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': type[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(readFileSync(f));
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}`));
