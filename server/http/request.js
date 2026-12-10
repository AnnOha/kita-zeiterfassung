import { HttpError } from './errors.js';

const MAX_BODY_BYTES = 64 * 1024;

export function parseUrl(req) {
  if (!req.url.startsWith('/')) throw new HttpError(400, 'Ungültige Adresse.');
  return new URL(`http://localhost${req.url}`);
}

// Another website can make the browser send requests here, but it can neither set this
// content type without permission nor fake the Origin header.
function assertOwnPage(req) {
  const { origin, host } = req.headers;
  if (origin !== undefined && origin.toLowerCase() !== `http://${host}`.toLowerCase()) {
    throw new HttpError(403, 'Anfrage von einer fremden Seite abgelehnt.');
  }
  const type = (req.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase();
  if (type !== 'application/json') {
    throw new HttpError(400, 'Die Anfrage muss als JSON gesendet werden.');
  }
}

async function readText(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    // Keep reading after the limit so that the error response still reaches the client.
    if (size <= MAX_BODY_BYTES) chunks.push(chunk);
  }
  if (size > MAX_BODY_BYTES) throw new HttpError(400, 'Die Anfrage ist zu groß.');
  return Buffer.concat(chunks).toString('utf8');
}

function parseObject(text) {
  if (text === '') return {};
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    throw new HttpError(400, 'Die Anfrage enthält kein gültiges JSON.');
  }
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new HttpError(400, 'Die Anfrage muss ein JSON-Objekt sein.');
  }
  return value;
}

// Body of a request that changes something.
export async function readBody(req) {
  assertOwnPage(req);
  return parseObject(await readText(req));
}
