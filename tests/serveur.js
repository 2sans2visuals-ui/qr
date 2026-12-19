// Petit serveur local : sert le site sous /qr/, comme GitHub Pages.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
const racine = fileURLToPath(new URL('..', import.meta.url));
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
export function demarrer(port = 0) {
  const s = createServer(async (q, r) => {
    let p = new URL(q.url, 'http://x').pathname;
    if (!p.startsWith('/qr/')) { r.writeHead(404).end(); return; }
    p = p.slice(4) || 'index.html';
    try {
      const b = await readFile(join(racine, normalize(p)));
      r.writeHead(200, { 'content-type': types[extname(p)] ?? 'application/octet-stream' }).end(b);
    } catch { r.writeHead(404).end(); }
  });
  return new Promise(ok => s.listen(port, '127.0.0.1', () => ok(s)));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await demarrer(4173);
  console.log('http://localhost:4173/qr/');
}
