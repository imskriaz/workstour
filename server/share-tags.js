// The tags that Facebook, WhatsApp, LinkedIn and X read from a shared link.
// Their readers run no scripts, so the server writes the title, the words and
// the picture of the very page into its HTML. A page without a record of its
// own keeps the words its HTML file already has.
import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { libraryShare } from "./share-library.js";

const ORIGIN = "https://workstour.com",
  TITLE = 70,
  DESCRIPTION = 200,
  NAME = " | Works Tour";
// One picture for each kind of page, drawn by assets/render.mjs.
const PICTURES = {
  park: {
    file: "park.jpg",
    alt: "A factory park seen from the air, with the words: Walk a working factory.",
  },
  library: {
    file: "library.jpg",
    alt: "A machine on its floor, with the words: Every machine, explained.",
  },
  machine: {
    file: "machine.jpg",
    alt: "A machine at work, with the words: See inside the machine.",
  },
  learn: {
    file: "learn.jpg",
    alt: "A production hall, with the words: Follow the work, step by step.",
  },
  people: {
    file: "people.jpg",
    alt: "People at work on a factory floor, with the words: Learn with people of the trade.",
  },
};
const LIBRARY = /^\/(library|docs?|products?|toolkit)(\/|$)/,
  PEOPLE =
    /^\/(people|profile|feed|groups|articles|journal|messages|certificate)(\/|$)/;

const escape = (value) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
// Plain words on one line, cut between two of them.
function cut(value, most) {
  const text = String(value ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`#]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= most) return text;
  const short = text.slice(0, most);
  return short.slice(0, Math.max(short.lastIndexOf(" "), most >> 1)).trim();
}

// The start of the picture's SHA-256 is in its address: the networks keep a
// picture for weeks and only fetch one again under another address.
const versions = new Map();
function pictureAddress(folder, name) {
  for (const file of new Set([name, PICTURES.park.file])) {
    const path = join(folder, file);
    try {
      const { size, mtimeMs } = statSync(path),
        known = versions.get(path);
      if (known?.size !== size || known.mtimeMs !== mtimeMs)
        versions.set(path, {
          size,
          mtimeMs,
          hash: createHash("sha256")
            .update(readFileSync(path))
            .digest("hex")
            .slice(0, 8),
        });
      return `${ORIGIN}/share/${file}?v=${versions.get(path).hash}`;
    } catch {
      // Not delivered yet: the park's picture stands in.
    }
  }
  return `${ORIGIN}/share/${PICTURES.park.file}`;
}

// What the record behind an address says, or nothing. Only what a visitor
// without an account can open is ever looked at.
async function recordOf({ pathname, searchParams }, data) {
  if (pathname === "/") {
    const campus = searchParams.get("campus"),
      item = campus && (await data.getLibrary?.())?.clusterBySlug.get(campus);
    return (
      item && {
        title: item.title,
        description: item.description,
        image: "park",
        query: `?campus=${encodeURIComponent(campus)}`,
      }
    );
  }
  if (LIBRARY.test(pathname)) return libraryShare(pathname, data);
  const [, kind, id] = pathname.split("/");
  if (!id) return;
  switch (kind) {
    case "people": {
      const person = await data.getPublicAccount?.(id);
      return (
        person && {
          title: person.name,
          description: person.headline || person.bio,
        }
      );
    }
    case "articles":
    case "journal": {
      const article = data.getArticle?.(id);
      return (
        article && {
          title: article.title,
          description: article.summary || article.body,
          type: "article",
        }
      );
    }
    case "groups": {
      const group = data.getGroup?.(id);
      return group && { title: group.name, description: group.description };
    }
    case "certificate": {
      const award = await data.getCertificate?.(id);
      return award && { title: award.title, description: award.earned };
    }
  }
}

const attribute = (html, pattern) => html.match(pattern)?.[1] ?? "";
// Each replacement is a function: a name may hold "$&".
function put(html, pattern, tag) {
  return pattern.test(html)
    ? html.replace(pattern, () => tag)
    : html.replace("</head>", () => `  ${tag}\n  </head>`);
}

// `address` is the path and query asked for; `folder` holds the pictures.
export async function shareTags(html, address, data, folder) {
  const url = new URL(address, ORIGIN);
  url.pathname = url.pathname.replace(/(.)\/+$/, "$1");
  // A record that cannot be read costs the page its own words, never itself.
  const record = await recordOf(
      { pathname: decoded(url.pathname), searchParams: url.searchParams },
      data,
    ).catch(() => undefined),
    picture =
      PICTURES[
        record?.image ??
          (LIBRARY.test(url.pathname)
            ? "library"
            : PEOPLE.test(url.pathname)
              ? "people"
              : "park")
      ],
    title = record?.title
      ? escape(cut(record.title, TITLE - NAME.length) + NAME)
      : attribute(html, /<title>([^<]*)<\/title>/),
    words = cut(record?.description, DESCRIPTION),
    description =
      escape(words.slice(0, 1).toUpperCase() + words.slice(1)) ||
      attribute(html, /<meta\s+name="description"\s+content="([^"]*)"/),
    here = escape(ORIGIN + url.pathname + (record?.query ?? "")),
    image = pictureAddress(folder, picture.file);

  html = put(html, /<title>[^<]*<\/title>/, `<title>${title}</title>`);
  html = put(
    html,
    /<link\s+rel="canonical"[^>]*>/,
    `<link rel="canonical" href="${here}" />`,
  );
  for (const [kind, name, content] of [
    ["name", "description", description],
    ["property", "og:type", record?.type ?? "website"],
    ["property", "og:site_name", "Works Tour"],
    ["property", "og:url", here],
    ["property", "og:title", title],
    ["property", "og:description", description],
    ["property", "og:image", image],
    ["property", "og:image:width", "1200"],
    ["property", "og:image:height", "630"],
    ["property", "og:image:alt", escape(picture.alt)],
    ["name", "twitter:card", "summary_large_image"],
    ["name", "twitter:title", title],
    ["name", "twitter:description", description],
    ["name", "twitter:image", image],
    ["name", "twitter:image:alt", escape(picture.alt)],
  ])
    html = put(
      html,
      new RegExp(`<meta\\s+${kind}="${name}"[^>]*>`),
      `<meta ${kind}="${name}" content="${content}" />`,
    );
  return html;
}

function decoded(path) {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}
