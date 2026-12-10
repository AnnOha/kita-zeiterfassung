import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { HttpError } from './errors.js';

// Only these file types are served; everything else in dist/ stays private.
const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

// Vite puts a content hash into every file name under /assets/, so those never change.
const cacheControl = (pathname) => (pathname.startsWith('/assets/')
  ? 'public, max-age=31536000, immutable'
  : 'no-cache');

const NOT_BUILT = 'Die Oberfläche ist noch nicht gebaut. Bitte im Programmordner '
  + '„npm run build“ ausführen und die Seite neu laden.\n';

async function readDistFile(distDir, pathname) {
  try {
    const root = resolve(distDir);
    const file = resolve(root, `.${decodeURIComponent(pathname)}`);
    const type = CONTENT_TYPES[extname(file).toLowerCase()];
    // The check runs on the resolved path, after "..", "%2f" and "%5c" have taken effect.
    if (!type || !file.startsWith(root + sep)) return null;
    return { type, content: await readFile(file) };
  } catch {
    return null;
  }
}

export async function serveStatic(distDir, method, pathname, res) {
  const readable = method === 'GET' || method === 'HEAD';
  const file = readable
    && await readDistFile(distDir, pathname === '/' ? '/index.html' : pathname);
  if (file) {
    res.writeHead(200, { 'Content-Type': file.type, 'Cache-Control': cacheControl(pathname) });
    res.end(file.content);
  } else if (readable && pathname === '/') {
    res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(NOT_BUILT);
  } else {
    throw new HttpError(404, 'Seite nicht gefunden.');
  }
}
