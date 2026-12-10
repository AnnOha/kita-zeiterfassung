import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { STATES } from './calc/holidays.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

export function loadConfig(env = process.env) {
  const file = JSON.parse(readFileSync(join(ROOT, 'config.json'), 'utf8'));
  if (!STATES.includes(file.bundesland)) {
    throw new Error(`config.json: "bundesland" muss eines von ${STATES.join(', ')} sein.`);
  }
  return {
    state: file.bundesland,
    port: Number(env.PORT || file.port),
    dbPath: env.KITA_DB || join(ROOT, 'data', 'kita.db'),
    publicDir: join(ROOT, 'public'),
  };
}
