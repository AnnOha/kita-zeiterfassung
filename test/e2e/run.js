// npm run test:e2e
// Builds the interface (npm run build), then runs the end-to-end journeys in test/e2e/specs/
// with node:test. Each spec file starts its own server on a free port with a freshly seeded
// database in the temp folder and its own headless Microsoft Edge.
//
// Options (environment):
//   E2E_NO_BUILD=1   use the existing dist/ instead of building
//   E2E_ONLY=name    only spec files whose name contains this text
//   E2E_HEADED=1     show the browser window
//   E2E_TIMEOUT=ms   how long to wait for an element (default 6000)
import { spawnSync } from 'node:child_process';
import {
  existsSync, mkdtempSync, readdirSync, rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT } from './lib/stack.js';
import { findEdge } from './lib/browser.js';

// `npm test` runs every file under test/ with node --test, this one included. Do nothing there.
if (process.env.NODE_TEST_CONTEXT) process.exit(0);

function fail(message) {
  console.error(`\n[test:e2e] ${message}\n`);
  process.exit(1);
}

try {
  findEdge();
} catch (error) {
  fail(error.message);
}

if (process.env.E2E_NO_BUILD === '1') {
  if (!existsSync(join(ROOT, 'dist', 'index.html'))) fail('E2E_NO_BUILD=1, aber dist/index.html fehlt.');
  console.log('[test:e2e] Verwende vorhandenes dist/ (E2E_NO_BUILD=1).');
} else {
  console.log('[test:e2e] npm run build …');
  const build = spawnSync('npm run build', {
    cwd: ROOT, shell: true, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
  });
  if (build.status !== 0) {
    console.error(build.stdout);
    console.error(build.stderr);
    fail('„npm run build“ ist fehlgeschlagen (siehe oben). Die Oberfläche lässt sich so nicht '
      + 'testen. Erst den Build reparieren, dann erneut „npm run test:e2e“.');
  }
  if (!existsSync(join(ROOT, 'dist', 'index.html'))) fail('Nach dem Build fehlt dist/index.html.');
}

// Preflight: the seed script must work, otherwise every journey would only report "cancelled".
{
  const dir = mkdtempSync(join(tmpdir(), 'kita-e2e-preflight-'));
  const seed = spawnSync(process.execPath, ['server/seed.js'], {
    cwd: ROOT, encoding: 'utf8', env: { ...process.env, KITA_DB: join(dir, 'kita.db') },
  });
  rmSync(dir, { recursive: true, force: true });
  if (seed.status !== 0) {
    console.error(seed.stdout);
    console.error(seed.stderr);
    fail('„server/seed.js“ ist mit einer frischen Datenbank fehlgeschlagen (siehe oben). '
      + 'Ohne Testdaten laufen keine Oberflächentests; das ist ein Fehler im Server, nicht in der Oberfläche.');
  }
}

const specsDir = join(ROOT, 'test', 'e2e', 'specs');
const only = process.env.E2E_ONLY;
const files = readdirSync(specsDir)
  .filter((name) => name.endsWith('.test.js') && (!only || name.includes(only)))
  .sort()
  .map((name) => join('test', 'e2e', 'specs', name));
if (files.length === 0) fail(`Keine Testdateien${only ? ` mit „${only}“` : ''} in ${specsDir}.`);

const run = spawnSync(process.execPath, [
  '--test', '--test-concurrency=2', '--test-reporter=spec', ...files,
], {
  cwd: ROOT, stdio: 'inherit', env: { ...process.env, KITA_E2E: '1' },
});
process.exit(run.status ?? 1);
