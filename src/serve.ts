import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
const dir = process.argv[2] ?? 'dist', port = Number(process.argv[3] ?? 4710), T: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
createServer((q, r) => {
  let f = join(dir, normalize(decodeURIComponent(new URL(q.url!, 'http://x').pathname))); if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
  const ok = existsSync(f); r.writeHead(ok ? 200 : 404, { 'Content-Type': T[extname(ok ? f : '.html')] ?? 'text/plain' }); createReadStream(ok ? f : join(dir, '404.html')).pipe(r);
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}/`));
