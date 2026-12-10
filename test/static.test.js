import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { get } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { startApp } from './helpers.js';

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

async function startWithFiles(t) {
  const folder = mkdtempSync(join(tmpdir(), 'kita-static-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const publicDir = join(folder, 'public');
  mkdirSync(join(publicDir, 'js'), { recursive: true });
  mkdirSync(join(folder, 'public-other'));
  writeFileSync(join(publicDir, 'index.html'), '<!doctype html><title>Kita</title>');
  writeFileSync(join(publicDir, 'js', 'app.js'), 'export {};');
  writeFileSync(join(publicDir, 'notes.txt'), 'GEHEIM');
  writeFileSync(join(folder, 'secret.js'), 'GEHEIM');
  writeFileSync(join(folder, 'public-other', 'secret.js'), 'GEHEIM');
  return startApp(t, { publicDir });
}

test('files from public/ are served with their type and security headers', async (t) => {
  const { port } = await startWithFiles(t);
  const page = await rawGet(port, '/');
  assert.equal(page.status, 200);
  assert.equal(page.headers['content-type'], 'text/html; charset=utf-8');
  assert.equal(page.headers['content-security-policy'], "default-src 'self'");
  assert.equal(page.headers['x-content-type-options'], 'nosniff');
  const script = await rawGet(port, '/js/app.js?v=1');
  assert.equal(script.headers['content-type'], 'text/javascript; charset=utf-8');
});

test('nothing outside public/ can be reached', async (t) => {
  const { port } = await startWithFiles(t);
  const paths = [
    '/../secret.js',
    '/%2e%2e/secret.js',
    '/..%2fsecret.js',
    '/%2e%2e%2fsecret.js',
    '/..%5csecret.js',
    '/..\\secret.js',
    '/js/..%2f..%2fsecret.js',
    '//..%2fsecret.js',
    '/..%2fpublic-other%2fsecret.js',
    '/%252e%252e%252fsecret.js',
    '/notes.txt',
    '/js',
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
