export class AuthError extends Error {
  constructor(message, field = null, fieldErrors = {}) {
    super(message);
    this.field = field;
    this.fieldErrors = fieldErrors;
  }
}

export function assertSuccessfulBody(body, fallbackMessage) {
  if (body?.success === false || body?.status === false || body?.error) {
    throw new AuthError(body?.message ?? fallbackMessage);
  }
}

export function normalizeHttpError(error, { fallbackMessage } = {}) {
  return new AuthError(error?.message ?? fallbackMessage ?? 'Request failed.');
}
