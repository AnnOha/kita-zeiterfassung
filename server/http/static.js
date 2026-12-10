import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { HttpError } from './errors.js';

// Only these file types are served; everything else in public/ stays private.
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

async function readPublicFile(publicDir, pathname) {
  try {
    const root = resolve(publicDir);
    const file = resolve(root, `.${decodeURIComponent(pathname)}`);
    const type = CONTENT_TYPES[extname(file).toLowerCase()];
    // The check runs on the resolved path, after "..", "%2f" and "%5c" have taken effect.
    if (!type || !file.startsWith(root + sep)) return null;
    return { type, content: await readFile(file) };
  } catch {
    return null;
  }
}

export async function serveStatic(publicDir, method, pathname, res) {
  const readable = method === 'GET' || method === 'HEAD';
  const file = readable
    && await readPublicFile(publicDir, pathname === '/' ? '/index.html' : pathname);
  if (!file) throw new HttpError(404, 'Seite nicht gefunden.');
  res.writeHead(200, { 'Content-Type': file.type });
  res.end(file.content);
}
