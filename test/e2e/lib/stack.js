// The app under test: the real server (server/server.js) on a free port, with a fresh database
// seeded by server/seed.js in the temp folder, serving the built dist/.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { setTimeout as sleep } from 'node:timers/promises';

export const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
// The password of every seeded demo account (server/seed.js).
export const DEMO_PASSWORD = 'Sonnenschein-Test';

export function assertBuilt() {
  if (!existsSync(join(ROOT, 'dist', 'index.html'))) {
    throw new Error('dist/index.html fehlt. Die Oberfläche ist nicht gebaut: '
      + '„npm run test:e2e“ verwenden (baut zuerst) oder „npm run build“ ausführen.');
  }
}

export async function startStack() {
  assertBuilt();
  const dir = mkdtempSync(join(tmpdir(), 'kita-e2e-db-'));
  const dbPath = join(dir, 'kita.db');
  const env = { ...process.env, KITA_DB: dbPath, PORT: '0' };

  const seed = spawnSync(process.execPath, ['server/seed.js'], { cwd: ROOT, env, encoding: 'utf8' });
  if (seed.status !== 0) {
    rmSync(dir, { recursive: true, force: true });
    throw new Error(`server/seed.js ist fehlgeschlagen:\n${seed.stdout}\n${seed.stderr}`);
  }

  const server = spawn(process.execPath, ['server/server.js'], {
    cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true,
  });
  let output = '';
  const url = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Server startet nicht:\n${output}`)), 15_000);
    const onData = (chunk) => {
      output += chunk;
      const match = /http:\/\/localhost:(\d+)/.exec(output);
      if (match) {
        clearTimeout(timer);
        resolve(`http://127.0.0.1:${match[1]}`);
      }
    };
    server.stdout.on('data', onData);
    server.stderr.on('data', onData);
    server.on('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`Server beendet (Code ${code}):\n${output}`));
    });
  });
  server.removeAllListeners('exit');

  const stack = {
    url,
    dbPath,
    serverOutput: () => output,
    // Signs in through the API, for preparing data and for reading what the server says.
    async api(username, password = DEMO_PASSWORD) {
      const client = apiClient(url);
      const response = await client.post('/login', { username, password });
      if (response.status !== 200) throw new Error(`API-Anmeldung ${username}: ${response.status}`);
      client.user = response.body.user;
      return client;
    },
    // Direct database access, only for things a test cannot wait for (30 minutes idle).
    withDb(work) {
      const db = new DatabaseSync(dbPath, { timeout: 5000 });
      try {
        return work(db);
      } finally {
        db.close();
      }
    },
    async stop() {
      if (server.exitCode === null) {
        server.kill();
        const deadline = Date.now() + 5000;
        while (server.exitCode === null && Date.now() < deadline) await sleep(50);
      }
      for (let attempt = 0; attempt < 10; attempt += 1) {
        try {
          rmSync(dir, { recursive: true, force: true });
          break;
        } catch {
          await sleep(200);
        }
      }
    },
  };
  return stack;
}

export function apiClient(base) {
  let cookie = '';
  async function request(method, path, body) {
    const response = await fetch(`${base}/api${path}`, {
      method,
      headers: {
        ...(method !== 'GET' && { 'Content-Type': 'application/json' }),
        ...(cookie && { Cookie: cookie }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    cookie = response.headers.get('set-cookie')?.split(';')[0] ?? cookie;
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  }
  const ok = async (method, path, body) => {
    const response = await request(method, path, body);
    if (response.status >= 400) {
      throw new Error(`${method} ${path}: ${response.status} ${JSON.stringify(response.body)}`);
    }
    return response.body;
  };
  return {
    request,
    get: (path) => ok('GET', path),
    post: (path, body) => request('POST', path, body),
    postOk: (path, body) => ok('POST', path, body ?? {}),
    put: (path, body) => ok('PUT', path, body),
    patch: (path, body) => ok('PATCH', path, body),
    del: (path) => ok('DELETE', path),
  };
}
