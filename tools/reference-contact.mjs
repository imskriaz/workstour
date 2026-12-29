// Inspect photographs on an isolated, local contact sheet. Never execute a reference site's scripts.
// Pictures are review inputs, not runtime assets or a license to redistribute images.
import { chromium } from "playwright";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
const root = "https://www.rieter.com",
  wiki = "https://en.wikipedia.org/wiki/";
const batches = {
  works: [
    [
      "bale-opener",
      root + "/products/systems/fiber-preparation/bale-opener-unifloc-a-12",
      "unifloc-working",
    ],
    [
      "opener-mast",
      root + "/products/systems/fiber-preparation/bale-opener-unifloc-a-12",
      "unifloc-operator",
    ],
    [
      "card",
      root + "/products/systems/fiber-preparation",
      "cards-c-80-with-cgc",
    ],
    [
      "mixer",
      root + "/products/systems/fiber-preparation",
      "uniblend-a-81-70319",
    ],
    [
      "ring-frame",
      root + "/products/systems/ring-spinning-machines",
      "g-37-ring-spinning",
    ],
    [
      "winder",
      root + "/products/systems/winding-machines",
      "autoconer-x6-with-preci",
    ],
    ["cotton-bale", wiki + "Cotton_bale", "Bale_of_cotton_at"],
    [
      "draw-frame",
      root + "/products/systems/fiber-preparation/bale-opener-unifloc-a-12",
      "rsb-d-45-draw-frame",
    ],
  ],
  site: [
    ["PV-roof", wiki + "Photovoltaic_system", "Adam_Hall_Firmengeb"],
    ["boiler", wiki + "Fire-tube_boiler", "Kewanee_Fire-Tube"],
    ["clarifier", wiki + "Clarifier", "Wastewater_Clarifiers"],
    ["aeration", wiki + "Wastewater_treatment", "Belebungsbecken"],
    ["transformer", wiki + "Distribution_transformer", "Transformator_ohne"],
    ["generator", wiki + "Diesel_generator", "Cumminspower"],
    ["bioretention", wiki + "Rain_garden", "Parkdale"],
    ["forklift", wiki + "Forklift", "Geneo_005"],
  ],
  people: [
    ["walk-cycle", wiki + "Walking", "Muybridge_human_male_walking_animated"],
    ["gait-events", wiki + "Walking", "Walking_gait_cycle"],
    ["walk-clothing", wiki + "Walking", "Women_walking_in_Hyderabad"],
    ["run-cycle", wiki + "Running", "Muybridge"],
  ],
};
batches.textile = [
  [
    "knit-cylinder",
    wiki + "Knitting_machine",
    "Rundstrickmaschine_Zungennadeln",
  ],
  ["creel", wiki + "Knitting_machine", "Knitting_machine_yarn_bobbins"],
  ["overlock", wiki + "Sewing_machine", "Overlockerindustrial"],
  ["sewing-table", wiki + "Sewing_machine", "Industrialvdomesticsewing"],
  ["lockstitch-motion", wiki + "Sewing_machine", "Lockstitch.gif"],
  [
    "card-envelope",
    root + "/products/systems/fiber-preparation",
    "card-c-81-rieter-95602",
  ],
];
const bd = "https://apexknitting.com/our_strength",
  sus = "https://apexknitting.com/our_sustainability",
  ilo = "https://www.ilo.org/regions-and-countries/asia-and-pacific/bangladesh",
  vsl =
    "https://www.viyellatexgroup.com/sister-concern/viyellatex-spinning-ltd/";
batches.bangladesh = [
  ["BD spinning I", vsl, "VSL-Slider-1"],
  ["BD spinning II", vsl, "VSL-Slider-3"],
  ["BD cutting", bd, "cutting_banner"],
  ["BD sewing", bd, "sewing_banner"],
  ["BD finishing", bd, "finishing_banner"],
  ["BD fabric", bd, "fabric_banner"],
  ["BD dyeing", bd, "dyeing_banner"],
  ["BD print", bd, "print_banner"],
  ["BD embroidery", bd, "emblishments_banner"],
];
batches.bangladeshSite = [
  ["BD ETP", sus, "etp_banner"],
  ["BD energy", sus, "energy_banner"],
  ["BD clinic", sus, "medical_center.jpg"],
  ["BD canteen", sus, "canteen.jpg"],
  ["BD childcare", sus, "day_care.jpg"],
  ["BD laboratory", bd, "testing_laboratory"],
  ["BD worker station", ilo, "Specialized garment worker"],
  ["BD garment hall", ilo, "Bangladeshi women in a garment"],
  ["BD grounds", wiki + "Textile_industry_in_Bangladesh", "Remi_Holdings"],
];
const chrome = [
  process.env.PARK_BROWSER,
  chromium.executablePath(),
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
].find((p) => p && existsSync(p));
const browser = await chromium.launch({
  executablePath: chrome,
  headless: true,
});
const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
await page.route("http://localhost/__reference__", (r) =>
  r.fulfill({
    contentType: "text/html",
    body: '<!doctype html><body style="margin:0;background:#fff"><canvas></canvas></body>',
  }),
);
await page.goto("http://localhost/__reference__");
const manifests = {},
  dest = resolve("test-results/reference-checks");
mkdirSync(dest, { recursive: true });
const cache = new Map();
async function entry([id, source, pattern]) {
  try {
    if (!cache.has(source))
      cache.set(
        source,
        fetch(source, { signal: AbortSignal.timeout(14000) }).then((r) =>
          r.text(),
        ),
      );
    const s = await cache.get(source),
      a = Array.from(
        s.matchAll(/<img\b[^>]*?\bsrc="([^"]+)"/gi),
        (m) => new URL(m[1].split("?")[0], source),
      );
    const gallery = Array.from(
      s.matchAll(
        /https:\/\/www\.viyellatexgroup\.com\/wp-content\/uploads\/[a-zA-Z0-9/_.-]+\.jpg/gi,
      ),
      (m) => new URL(m[0]),
    );
    const u = [...a, ...gallery].find((v) =>
      decodeURI(v.href).toLowerCase().includes(pattern.toLowerCase()),
    );
    if (!u) throw Error("No matching image");
    if (
      ![
        "upload.wikimedia.org",
        "thumb.wikimedia.org",
        "www.rieter.com",
        "apexknitting.com",
        "www.viyellatexgroup.com",
        "www.ilo.org",
        "www.lmwglobal.com",
      ].includes(u.hostname)
    )
      throw Error("Unapproved image host");
    const r = await fetch(u, { signal: AbortSignal.timeout(16000) });
    if (!r.ok) throw Error("HTTP " + r.status);
    const type = r.headers.get("content-type").split(";")[0];
    if (!["image/jpeg", "image/png", "image/gif", "image/webp"].includes(type))
      throw Error("Not a raster photograph");
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > 5e6) throw Error("Image too large");
    return { id, source, image: u.href, type, data: buf.toString("base64") };
  } catch (e) {
    return { id, source, error: e.message };
  }
}
try {
  for (const [batch, requests] of Object.entries(batches)) {
    const entries = [];
    for (let i = 0; i < requests.length; i += 2)
      entries.push(...(await Promise.all(requests.slice(i, i + 2).map(entry))));
    const meta = await page.evaluate(async (entries) => {
      const canvas = document.querySelector("canvas"),
        tiles = [];
      for (const e of entries) {
        if (e.error) {
          tiles.push([e.id, e.error, null]);
          continue;
        }
        const bin = Uint8Array.from(atob(e.data), (c) => c.charCodeAt(0));
        if (e.type === "image/gif" && "ImageDecoder" in window) {
          const dec = new ImageDecoder({ data: bin, type: e.type });
          await dec.tracks.ready;
          const n = dec.tracks.selectedTrack.frameCount;
          for (const i of [
            ...new Set([
              0,
              Math.floor(n * 0.25),
              Math.floor(n * 0.5),
              Math.floor(n * 0.75),
            ]),
          ]) {
            const f = await dec.decode({ frameIndex: i });
            tiles.push([
              e.id,
              `frame ${i + 1}/${n}`,
              await createImageBitmap(f.image),
            ]);
            f.image.close();
          }
          dec.close();
        } else {
          tiles.push([
            e.id,
            "",
            await createImageBitmap(new Blob([bin], { type: e.type })),
          ]);
        }
      }
      const cols = 3,
        tw = 354,
        th = 240;
      canvas.width = cols * tw;
      canvas.height = Math.ceil(tiles.length / cols) * th;
      const c = canvas.getContext("2d");
      c.fillStyle = "#eef1ec";
      c.fillRect(0, 0, canvas.width, canvas.height);
      for (let j = 0; j < tiles.length; j++) {
        const [id, cap, img] = tiles[j],
          x = (j % cols) * tw,
          y = Math.floor(j / cols) * th;
        if (img) {
          const k = Math.min((tw - 8) / img.width, (th - 30) / img.height);
          c.drawImage(
            img,
            x + (tw - img.width * k) / 2,
            y + 3,
            img.width * k,
            img.height * k,
          );
          img.close();
        }
        c.fillStyle = "#123947";
        c.font = "bold 16px sans-serif";
        c.fillText(id + " " + cap, x + 7, y + th - 9);
      }
      return tiles.map((t) => t[0] + " " + t[1]);
    }, entries);
    await page
      .locator("canvas")
      .screenshot({ path: resolve(dest, batch + ".png"), timeout: 20000 });
    manifests[batch] = entries.map(({ data, ...v }) => v);
    console.log(batch, meta);
  }
} finally {
  writeFileSync(
    resolve(dest, "sources.json"),
    JSON.stringify(manifests, null, 2),
  );
  await browser.close();
}
