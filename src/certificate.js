// A certificate of the park: the full sheet, as it is shown, shared and
// printed, and the short form of it on a profile. Both carry the same seal.
import "./certificate.css";
import { sectorOf } from "../core/visit-clusters.js";
import { svgNode } from "./map-art.js";
import { el } from "./library-home.js";
import { createShareBar } from "./share-bar.js";

// What each kind of certificate calls itself.
const NAMES = {
  Visit: "Certificate of visit",
  Campus: "Certificate of completion",
  Contribution: "Certificate of contribution",
  Stewardship: "Certificate of service",
};
const day = new Intl.DateTimeFormat("en-GB", { dateStyle: "long" });

export const certificatePath = ({ verifyId }) =>
  `/certificate/${encodeURIComponent(verifyId)}`;

// Every certificate carries a seal drawn from its own number: the same number
// always draws the same one. Each motif draws one square repeat of 12 by 12,
// alike in all four quarters, as [colour, path] layers on a dark ground.
const HALF = 6,
  SIZE = 2 * HALF,
  GROUND = "#123a46",
  LIGHT = "#f7efd6",
  BRASS = "#f2b45f";
function bitsOf(verifyId) {
  const digits = String(verifyId)
    .replace(/^WT-CERT-/, "")
    .padEnd(10, "0");
  const bits = [...digits].flatMap((digit) => {
      const value = parseInt(digit, 16) || 0;
      return [8, 4, 2, 1].map((bit) => Boolean(value & bit));
    }),
    fold = (i) => (i < HALF ? i : SIZE - 1 - i);
  return (x, y) => bits[fold(y) * HALF + fold(x)];
}
const MOTIFS = {
  // Warp over weft. A plain weave lies underneath, so that every thread is
  // held down somewhere.
  weave(bit, x, y) {
    return bit(x, y) !== ((x + y) % 2 === 0)
      ? [LIGHT, `M${x + 0.14} ${y}h.72v1h-.72z`]
      : [BRASS, `M${x} ${y + 0.14}h1v.72h-1z`];
  },
  // Any industry without a pattern of its own.
  tiles(bit, x, y) {
    return bit(x, y)
      ? [LIGHT, `M${x + 0.08} ${y + 0.08}h.84v.84h-.84z`]
      : [BRASS, `M${x + 0.5} ${y + 0.2}l.3 .3-.3 .3-.3-.3z`];
  },
};

// One repeat of the seal.
function seal(cert, name) {
  const bit = bitsOf(cert.verifyId),
    motif = MOTIFS[sectorOf(cert.sector)?.motif] ?? MOTIFS.tiles,
    paths = new Map(),
    svg = svgNode("svg", {
      xmlns: "http://www.w3.org/2000/svg",
      viewBox: `0 0 ${SIZE} ${SIZE}`,
      ...(name ? { role: "img", "aria-label": name } : { "aria-hidden": true }),
    });
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const [colour, d] = motif(bit, x, y);
      paths.set(colour, (paths.get(colour) ?? "") + d);
    }
  svg.append(
    svgNode("rect", { width: SIZE, height: SIZE, fill: GROUND }),
    ...[...paths].map(([fill, d]) => svgNode("path", { d, fill })),
  );
  return svg;
}

function fact(term, value) {
  const pair = el("div");
  pair.append(el("dt", "", term), el("dd", "", value));
  return pair;
}

const earnedOn = ({ issuedAt }) =>
  issuedAt ? day.format(new Date(issuedAt)) : "";

export function certificateSheet(cert) {
  const sheet = el("article", "cert-sheet"),
    edge = el("div", "cert-edge"),
    body = el("div", "cert-body"),
    brand = el("div", "cert-brand"),
    mark = Object.assign(new Image(), { src: "/tour-factory.svg", alt: "" }),
    award = el("div", "cert-award"),
    stamp = el("div", "cert-seal"),
    facts = el("dl", "cert-facts");
  edge.style.backgroundImage = `url("data:image/svg+xml,${encodeURIComponent(seal(cert).outerHTML)}")`;
  brand.append(mark, el("span", "", "Works Tour"));
  award.append(
    el("h1", "", NAMES[cert.category] ?? "Certificate"),
    el("p", "cert-to", "Awarded to"),
    el("p", "cert-name", cert.recipient || cert.username),
    el("p", "cert-title", cert.title),
    el("p", "cert-for", cert.earned || cert.criteria),
  );
  stamp.append(seal(cert, `Seal of ${cert.verifyId}`));
  // A long name is set smaller, so that the sheet always holds it.
  award
    .querySelector(".cert-name")
    .style.setProperty(
      "--fit",
      Math.min(1, 22 / (cert.recipient || cert.username).length),
    );
  const date = earnedOn(cert),
    sector = sectorOf(cert.sector);
  if (sector) facts.append(fact("Industry", sector.title));
  if (date) facts.append(fact("Earned on", date));
  facts.append(fact("Check it at", location.host + certificatePath(cert)));
  body.append(brand, award, stamp, facts);
  sheet.append(edge, body);
  return sheet;
}

export const shareCertificate = (cert) =>
  createShareBar({
    url: certificatePath(cert),
    title: `${cert.recipient} earned ${cert.title} on Works Tour`,
  });

export function certificateRow(cert) {
  const row = el("article", "cert-row"),
    stamp = el("div", "cert-row-seal"),
    words = el("div", "cert-row-words"),
    link = el("a", "", cert.title),
    date = earnedOn(cert);
  stamp.append(seal(cert));
  link.href = certificatePath(cert);
  words.append(
    link,
    el("span", "", date ? `Earned on ${date}` : cert.verifyId),
  );
  row.append(stamp, words, shareCertificate(cert));
  return row;
}
