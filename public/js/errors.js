// An error whose message is meant to be read by the person using the app.
export class UserError extends Error {
  constructor(message, { status, input } = {}) {
    super(message);
    this.status = status;
    this.input = input;
  }
}

// Requests are aborted when the session ends; there is nothing left to report then.
export const isAbort = (error) => error.name === 'AbortError';

export function errorMessage(error) {
  if (error instanceof UserError) return error.message;
  console.error(error);
  return 'Da ist etwas schiefgegangen. Bitte die Seite neu laden.';
}
