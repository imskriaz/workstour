// Renders the promotion kit: HTML and SVG sources in assets/src/ to PNG and
// PDF in assets/out/. Run from the repository root:
//
//   node assets/render.mjs                 prices read from http://127.0.0.1:4173
//   node assets/render.mjs --offline       prices from assets/src/prices.json
//   node assets/render.mjs --origin <url>  read prices from another park address
//
// Prices are read from /api/config (its access.plans, currency, months and how
// many sample floors are free). No wallet, phone number or account detail is
// read into the kit. The values used are saved in assets/src/prices.json so
// the kit can be rendered again when the site is down. The web address comes
// from assets/src/site.json; while it is empty no piece shows one.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { crc32 } from "node:zlib";
import { openBrowser } from "../tools/kit.mjs";
import { PUBLIC_CAMPUSES } from "../shared/campus.js";

const here = dirname(fileURLToPath(import.meta.url));
const src = resolve(here, "src");
const out = resolve(here, "out");
mkdirSync(out, { recursive: true });

const args = process.argv.slice(2);
const offline = args.includes("--offline");
const originArg = args[args.indexOf("--origin") + 1];
const origin =
  (args.includes("--origin") && originArg) ||
  process.env.PARK_URL ||
  "http://127.0.0.1:4173";

// Every piece: the source (with the version it should show after #), the
// output and its size in pixels. `from` cuts a part out of a longer page,
// `clear` keeps the ground transparent, `icon` draws an SVG at that size.
const MM = 300 / 25.4; // device pixels in a millimetre at 300 dpi
const A5 = { w: 1748, h: 2480, dpi: 300, zoom: MM / (96 / 25.4) };
const square = { w: 1080, h: 1080 };
const jobs = [
  { file: "profile.html", png: "facebook-profile-1024.png", w: 1024, h: 1024 },
  ...["sewing", "campus", "knitting"].map((name) => ({
    file: "cover.html#" + name,
    png: `facebook-cover-${name}-1640x624.png`,
    w: 1640,
    h: 624,
  })),
  {
    file: "post-launch.html",
    png: "facebook-post-a-launch-1080x1350.png",
    w: 1080,
    h: 1350,
  },
  {
    file: "post-feature.html",
    png: "facebook-post-b-bale-to-yarn-1080.png",
    ...square,
  },
  {
    file: "post-passes.html",
    png: "facebook-post-c-passes-1080.png",
    ...square,
  },
  // One for each kind of page; the server names them in a page's tags.
  ...["park", "library", "machine", "learn", "people"].map((kind) => ({
    file: "link.html#" + kind,
    png: `share-${kind}-1200x630.png`,
    site: `share/${kind}.jpg`,
    w: 1200,
    h: 630,
  })),
  // The pictures are cut to the trim, 3 mm inside the sheet.
  {
    file: "flyer-a5.html",
    png: "flyer-a5-front-300dpi.png",
    pdf: "flyer-a5-print-3mm-bleed.pdf",
    ...A5,
    from: [3, 3],
  },
  {
    file: "flyer-a5.html",
    png: "flyer-a5-back-300dpi.png",
    ...A5,
    from: [3, 219],
  },
  {
    file: "lockup.html",
    png: "logo-name-for-light.png",
    pdf: "logo-name-for-light.pdf",
    w: 1600,
    h: 420,
    clear: true,
  },
  {
    file: "lockup.html#dark",
    png: "logo-name-for-dark.png",
    w: 1600,
    h: 420,
    clear: true,
  },
  ...[1024, 512, 180, 48, 32, 16].map((size) => ({
    icon: size <= 32 ? "logo/mark-small.svg" : "logo/mark.svg",
    png: `logo-mark-${size}.png`,
    w: size,
    h: size,
    clear: true,
  })),
];

// ---- prices -----------------------------------------------------------------

async function readPrices() {
  const cacheFile = resolve(src, "prices.json");
  if (!offline) {
    try {
      const response = await fetch(origin + "/api/config", {
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) throw new Error("HTTP " + response.status);
      const config = await response.json();
      const access = config.access;
      const prices = {
        source: origin + "/api/config",
        readAt: new Date().toISOString(),
        currency: access.currency,
        months: access.months,
        freeFloors: access.freeFloors.length,
        plans: access.plans.map((plan) => ({ id: plan.id, price: plan.price })),
      };
      writeFileSync(cacheFile, JSON.stringify(prices, null, 2) + "\n");
      return prices;
    } catch (error) {
      console.warn(
        `Could not read ${origin}/api/config (${error.message}); using the saved prices.`,
      );
    }
  }
  if (!existsSync(cacheFile)) {
    throw new Error(
      "No prices: the park did not answer and src/prices.json is missing.",
    );
  }
  return JSON.parse(readFileSync(cacheFile, "utf8"));
}

// What is written into the pages. The sources hold only the labels; every
// number comes from the price record above.
function priceText(prices) {
  const money = (id) => {
    const plan = prices.plans.find((p) => p.id === id);
    if (!plan) throw new Error(`The config has no plan "${id}".`);
    return plan.price.toLocaleString("en-US");
  };
  return {
    sign: prices.currency,
    prices: {
      floor: money("floor"),
      campus: money("campus"),
      all: money("all"),
    },
    term: prices.months === 1 ? "a month" : `for ${prices.months} months`,
    // One sample floor is free on every campus, unless the park says otherwise.
    free: prices.freeFloors >= PUBLIC_CAMPUSES.length,
    address: JSON.parse(readFileSync(resolve(src, "site.json"), "utf8"))
      .address,
  };
}

// ---- PNG metadata -----------------------------------------------------------

// Adds a pHYs chunk so viewers and printers read the file as 300 dpi.
function withDpi(png, dpi) {
  const perMetre = Math.round(dpi / 0.0254);
  const data = Buffer.alloc(9);
  data.writeUInt32BE(perMetre, 0);
  data.writeUInt32BE(perMetre, 4);
  data[8] = 1; // metres
  const type = Buffer.from("pHYs");
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([type, data])) >>> 0, 0);
  const chunk = Buffer.concat([length, type, data, crc]);
  // The IHDR chunk is always first: 8 signature bytes + 25 bytes.
  return Buffer.concat([png.subarray(0, 33), chunk, png.subarray(33)]);
}

function pngSize(png) {
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
}

// ---- render -----------------------------------------------------------------

const prices = await readPrices();
const text = priceText(prices);
// The flyer's code must lead where its words do. qr.mjs writes the address in.
if (
  !readFileSync(resolve(src, "qr.svg"), "utf8").includes(
    `<title>https://${text.address}/</title>`,
  )
)
  throw Error(`src/qr.svg is not for ${text.address}: run assets/qr.mjs`);
const browser = await openBrowser();

const results = [];
for (const job of jobs) {
  const page = await browser.newPage({
    viewport: { width: job.w, height: job.h },
    deviceScaleFactor: 1,
  });
  if (job.icon) {
    const svg = pathToFileURL(resolve(src, job.icon)).href;
    await page.goto(pathToFileURL(resolve(src, "lockup.html")).href);
    await page.evaluate(
      async ({ svg, size }) => {
        document.body.innerHTML = `<img src="${svg}" style="position:absolute;left:0;top:0;width:${size}px;height:${size}px">`;
        await document.images[0].decode();
      },
      { svg, size: job.w },
    );
  } else {
    const [file, version] = job.file.split("#");
    await page.goto(
      pathToFileURL(resolve(src, file)).href + (version ? "#" + version : ""),
      { waitUntil: "load" },
    );
    await page.evaluate(async (t) => {
      const write = (selector, value) => {
        for (const el of document.querySelectorAll(selector))
          el.textContent = value;
      };
      for (const [id, price] of Object.entries(t.prices))
        for (const el of document.querySelectorAll(`[data-price="${id}"]`)) {
          const sign = document.createElement("span");
          sign.className = "sign";
          sign.textContent = t.sign;
          el.replaceChildren(sign, price);
        }
      write("[data-term]", t.term);
      write("[data-address]", t.address);
      if (!t.free)
        for (const el of document.querySelectorAll("[data-free]")) el.remove();
      await document.fonts.ready;
      await Promise.all([...document.images].map((img) => img.decode()));
    }, text);
  }
  // Nothing may run off its sheet or be cut by the words beside it.
  const spilt = await page.evaluate(() =>
    [...document.querySelectorAll("h1, h2, h3, p, li, b, .lockup, .price")]
      .filter(
        (el) =>
          (el.scrollWidth > el.clientWidth + 2 && el.clientWidth) ||
          el.getBoundingClientRect().right >
            document.body.getBoundingClientRect().right,
      )
      .map((el) => el.textContent.trim().slice(0, 40)),
  );
  if (spilt.length) throw Error(`${job.file}: text too wide: ${spilt}`);

  const row = {};
  if (job.pdf) {
    // The print file is laid out at true size, before any zoom.
    const pdf = await page.pdf({
      printBackground: true,
      preferCSSPageSize: true,
    });
    writeFileSync(resolve(out, job.pdf), pdf);
    row.pdf = { file: "out/" + job.pdf, bytes: pdf.length };
  }
  if (job.zoom)
    await page.evaluate((zoom) => {
      document.documentElement.style.zoom = String(zoom);
    }, job.zoom);
  await page.waitForTimeout(200);
  const [x, y] = (job.from ?? [0, 0]).map((mm) => Math.round(mm * MM));
  let png = await page.screenshot({
    clip: { x, y, width: job.w, height: job.h },
    fullPage: Boolean(job.from),
    omitBackground: Boolean(job.clear),
  });
  if (job.dpi) png = withDpi(png, job.dpi);
  writeFileSync(resolve(out, job.png), png);
  if (job.site) {
    const path = resolve(here, "../public", job.site);
    mkdirSync(dirname(path), { recursive: true });
    await page.screenshot({ path, type: "jpeg", quality: 88 });
    // The name that links shared before these pictures still ask for.
    if (job.site === "share/park.jpg")
      writeFileSync(resolve(here, "../public/link-image.png"), png);
  }
  const size = pngSize(png);
  results.push({
    file: "out/" + job.png,
    px: `${size.width} x ${size.height}`,
    bytes: png.length,
    ...row,
  });
  await page.close();
}

await browser.close();
console.log(
  JSON.stringify(
    { origin: offline ? "offline" : origin, text, files: results },
    null,
    2,
  ),
);
