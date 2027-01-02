// The largest file anyone may attach, for the page that reads it and the
// server that keeps it.
const MB = 4;
export const UPLOAD_LIMIT_BYTES = MB * 1024 * 1024;
export const UPLOAD_LIMIT_TEXT = `${MB} MB`;
// A file travels as base64 text, a third longer, beside the words sent with it.
export const UPLOAD_REQUEST_BYTES =
  Math.ceil(UPLOAD_LIMIT_BYTES / 3) * 4 + 256 * 1024;
