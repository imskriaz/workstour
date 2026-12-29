// Where a request comes from. The park listens on this machine only, so
// visitors from the internet arrive through a tunnel or proxy beside it and
// would all look like one address; the limits on sign-in attempts would then
// be shared by everyone. PARK_CLIENT_HEADER names the header that proxy
// writes the visitor's own address in, and it is believed only from here.
import { isIP } from "node:net";

const HERE = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);

export function clientAddress(header = "") {
  const name = header.toLowerCase();
  return (req) => {
    const from = req.socket.remoteAddress,
      told = name && HERE.has(from) && req.headers[name];
    return told && isIP(told) ? told : from;
  };
}
// A cookie from a page opened over HTTPS is never sent over plain HTTP.
export const secureMark = (req) =>
  req.headers["x-forwarded-proto"] === "https" ? "; Secure" : "";
