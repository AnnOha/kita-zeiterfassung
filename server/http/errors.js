// message is shown to the user, so it is German. field names the request field it is about;
// details are further properties of the error response, such as { weekday } or { code }.
export class HttpError extends Error {
  constructor(status, message, field, details = {}) {
    super(message);
    this.status = status;
    this.field = field;
    this.details = details;
  }
}
