// Answers sent small. A visitor's browser says which packing it can open; text
// goes out packed that way, and a browser that already holds the same answer is
// told so instead of being sent it again. The Status record alone is 27 MB as
// plain text and half a megabyte packed.
import { promisify } from "node:util";
import { brotliCompress, constants, gzip } from "node:zlib";

const PACK = {
  // Anything smaller gains nothing from being packed.
  leastBytes: 1024,
  // Near the best size for text at a small part of the time of the top level.
  brotliQuality: 5,
  // Packed answers kept ready; a rebuilt site starts a fresh set.
  keep: 400,
};
const packers = {
  br: (bytes) =>
    promisify(brotliCompress)(bytes, {
      params: { [constants.BROTLI_PARAM_QUALITY]: PACK.brotliQuality },
    }),
  gzip: (bytes) => promisify(gzip)(bytes),
};
const ready = new Map();

// The best packing this request accepts, or null for none.
export function packingFor(req) {
  const accepted = new Map(
    String(req.headers["accept-encoding"] ?? "")
      .toLowerCase()
      .split(",")
      .map((entry) => {
        const [name, ...rules] = entry.trim().split(/\s*;\s*/),
          weight = rules.find((rule) => rule.startsWith("q="));
        return [name, weight ? Number(weight.slice(2)) : 1];
      }),
  );
  return ["br", "gzip"].find((name) => accepted.get(name) > 0) ?? null;
}

// `key` names an answer that many visitors share and `tag` its present content:
// it is made and packed once, until the tag changes. `body` may be a function,
// called only when the answer has to be made.
export async function sendPacked(
  req,
  res,
  { status = 200, headers, body, key, tag, pack = true },
) {
  const mark = tag && `W/"${tag}"`;
  if (mark) headers = { ...headers, ETag: mark };
  if (pack) headers = { ...headers, Vary: "Accept-Encoding" };
  const held = String(req.headers["if-none-match"] ?? "").split(/\s*,\s*/);
  if (mark && status === 200 && held.includes(mark)) {
    res.writeHead(304, headers);
    return res.end();
  }
  const packing = pack ? packingFor(req) : null,
    name = key && `${packing}:${key}`;
  let made = name && ready.get(name);
  if (!made || made.tag !== tag) {
    const work = (async () => {
      const plain = Buffer.from(typeof body === "function" ? body() : body);
      return packing && plain.length >= PACK.leastBytes
        ? { bytes: await packers[packing](plain), packing }
        : { bytes: plain };
    })();
    made = { tag, work };
    if (name) {
      if (ready.size >= PACK.keep) ready.clear();
      ready.set(name, made);
      work.catch(() => ready.delete(name));
    }
  }
  const { bytes, packing: used } = await made.work;
  res.writeHead(status, {
    ...headers,
    ...(used ? { "Content-Encoding": used } : {}),
    "Content-Length": bytes.length,
  });
  res.end(req.method === "HEAD" ? undefined : bytes);
}
