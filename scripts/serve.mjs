// স্থানীয়ভাবে দেখার জন্য ছোট স্ট্যাটিক সার্ভার:  bun scripts/serve.mjs
import { join, normalize, extname } from 'path';

const ROOT = join(import.meta.dir, '..');
const PORT = Number(process.env.PORT) > 0 ? Number(process.env.PORT) : 4517;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8'
};

Bun.serve({
  port: PORT,
  hostname: '127.0.0.1',
  fetch(req) {
    const url = new URL(req.url);
    let pathname = decodeURIComponent(url.pathname);
    if (pathname === '/') pathname = '/index.html';
    const filePath = normalize(join(ROOT, pathname));
    if (!filePath.startsWith(ROOT)) return new Response('Forbidden', { status: 403 });
    const file = Bun.file(filePath);
    return file.exists().then(ok => {
      if (!ok) return new Response('404', { status: 404 });
      return new Response(file, {
        headers: { 'Content-Type': TYPES[extname(filePath).toLowerCase()] || 'application/octet-stream' }
      });
    });
  }
});

console.log('পড়ার প্ল্যান → http://127.0.0.1:' + PORT);
