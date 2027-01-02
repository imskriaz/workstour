// Reads a file somebody attaches, held to the server's own size limit.
import {
  UPLOAD_LIMIT_BYTES,
  UPLOAD_LIMIT_TEXT,
} from "../shared/upload-limit.js";

export { UPLOAD_LIMIT_TEXT };

export function readUpload(file) {
  return new Promise((resolve, reject) => {
    if (!file) return resolve(null);
    if (file.size > UPLOAD_LIMIT_BYTES)
      return reject(new Error(`Choose a file up to ${UPLOAD_LIMIT_TEXT}.`));
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read the file."));
    reader.readAsDataURL(file);
  });
}
