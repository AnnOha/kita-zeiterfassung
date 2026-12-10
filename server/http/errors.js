// message is shown to the user, so it is German.
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
