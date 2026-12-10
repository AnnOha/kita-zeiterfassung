import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { get } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { startApp } from './support/helpers.js';

// node:http sends the path exactly as given; fetch would tidy up the "..".
function rawGet(port, path) {
  return new Promise((resolve, reject) => {
    get({ host: '127.0.0.1', port, path }, (response) => {
      let body = '';
      response.on('data', (chunk) => { body += chunk; });
      response.on('end', () => resolve({
        status: response.statusCode, headers: response.headers, body,
      }));
    }).on('error', reject);
  });
}

// Laid out like the output of npm run build.
async function startWithFiles(t) {
  const folder = mkdtempSync(join(tmpdir(), 'kita-static-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const distDir = join(folder, 'dist');
  mkdirSync(join(distDir, 'assets'), { recursive: true });
  mkdirSync(join(folder, 'dist-other'));
  writeFileSync(join(distDir, 'index.html'), '<!doctype html><title>Kita</title>'
    + '<script type="module" crossorigin src="/assets/index-a1B2.js"></script>'
    + '<link rel="stylesheet" crossorigin href="/assets/index-c3D4.css">');
  writeFileSync(join(distDir, 'assets', 'index-a1B2.js'), 'export {};');
  writeFileSync(join(distDir, 'assets', 'index-c3D4.css'), 'body {}');
  writeFileSync(join(distDir, 'notes.txt'), 'GEHEIM');
  writeFileSync(join(folder, 'secret.js'), 'GEHEIM');
  writeFileSync(join(folder, 'dist-other', 'secret.js'), 'GEHEIM');
  return startApp(t, { distDir });
}

test('the page from dist/ is served with security headers and is always revalidated', async (t) => {
  const { port } = await startWithFiles(t);
  for (const path of ['/', '/index.html']) {
    const page = await rawGet(port, path);
    assert.equal(page.status, 200, path);
    assert.equal(page.headers['content-type'], 'text/html; charset=utf-8');
    assert.equal(page.headers['cache-control'], 'no-cache');
    assert.equal(page.headers['content-security-policy'], "default-src 'self'");
    assert.equal(page.headers['x-content-type-options'], 'nosniff');
  }
});

test('hashed assets are cached for a long time', async (t) => {
  const { port } = await startWithFiles(t);
  const script = await rawGet(port, '/assets/index-a1B2.js');
  assert.equal(script.headers['content-type'], 'text/javascript; charset=utf-8');
  assert.equal(script.headers['cache-control'], 'public, max-age=31536000, immutable');
  const style = await rawGet(port, '/assets/index-c3D4.css');
  assert.equal(style.headers['content-type'], 'text/css; charset=utf-8');
  assert.equal(style.headers['cache-control'], 'public, max-age=31536000, immutable');
});

test('without a build the start page explains what to do', async (t) => {
  const { port } = await startApp(t);
  const page = await rawGet(port, '/');
  assert.equal(page.status, 503);
  assert.equal(page.headers['content-type'], 'text/plain; charset=utf-8');
  assert.match(page.body, /npm run build/);
  assert.equal((await rawGet(port, '/assets/index-a1B2.js')).status, 404);
});

test('nothing outside dist/ can be reached', async (t) => {
  const { port } = await startWithFiles(t);
  const paths = [
    '/../secret.js',
    '/%2e%2e/secret.js',
    '/..%2fsecret.js',
    '/%2e%2e%2fsecret.js',
    '/..%5csecret.js',
    '/..\\secret.js',
    '/assets/..%2f..%2fsecret.js',
    '//..%2fsecret.js',
    '/..%2fdist-other%2fsecret.js',
    '/%252e%252e%252fsecret.js',
    '/notes.txt',
    '/assets',
    '/index.html%00.js',
    '/%zz',
    '/missing.js',
  ];
  for (const path of paths) {
    const response = await rawGet(port, path);
    assert.equal(response.status, 404, path);
    assert.doesNotMatch(response.body, /GEHEIM/, path);
  }
});
