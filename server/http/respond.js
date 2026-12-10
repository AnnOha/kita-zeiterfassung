import { HttpError } from './errors.js';

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

// A handler result without a body becomes 204 No Content.
export function sendResult(res, { body, cookie }) {
  if (cookie) res.setHeader('Set-Cookie', cookie);
  if (body === undefined) res.writeHead(204).end();
  else sendJson(res, 200, body);
}

export function sendError(res, error) {
  const expected = error instanceof HttpError;
  if (!expected) console.error(error);
  if (res.headersSent) res.destroy();
  else if (expected) {
    sendJson(res, error.status, { error: error.message, field: error.field, ...error.details });
  }
  else sendJson(res, 500, { error: 'Im Server ist ein Fehler aufgetreten.' });
}
