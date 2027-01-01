import assert from "node:assert/strict";
import { resolve } from "node:path";
import { audit, openPage, origin, results } from "./kit.mjs";

const pump = "/library/object/C5F3-yarn-dyeing-machine-dye-liquor-pump";
const beam = "/library/object/C5F15-dyeing-machine-beam-dyeing-machine";
const barrier = "/library/object/commons-main-gate-machine-boom-barrier";
const walkthrough =
  "/library/object/commons-main-gate-machine-walk-through-metal-detector";
const reference = "TD241E balanced reversible circulation pump";
const referencePath = `${pump}?model=td241e-balanced-reversible-circulation-pump`;
const context = "https://textile.bubt.edu.bd/page/curriculum";
const pumpSources = [
  [reference, "www.sellcobd.com"],
  ["Turbo pump, axial-flow liquor circulation", "www.dalalengineering.com"],
  ["Stainless centrifugal circulation pump", "evergreentechbd.com"],
  ["Belt-driven or direct-coupled pump arrangement", "www.textiletoday.com.bd"],
];
const beamSources = [
  ["THEN HST", "https://www.fongs.eu/machines/then-hst-beam-dyeing/"],
  ["FONG'S CBS", "https://www.fongs.eu/machines/fongs-cbs/"],
  ["KRANTZ BEAMDYE", "https://www.krantz.com.tr/en/products/beamdye"],
  [
    "Thies HT Fabric Beam Dyeing Machine",
    "https://www.thiestextilmaschinen.com/product-portfolio/fabric-dyeing/fabric-beam-dyeing-machine-and-winding-machine/beam-dyeing-machine/",
  ],
];
const barrierSources = [
  [
    "ZKTeco PB4130 automatic folding-arm barrier",
    "www.techlandbd.com",
    /closest match/i,
  ],
  ["ZKTeco BG1045 parking barrier", "touchit.com.bd", /alternative/i],
  ["FAAC B680H automatic barrier", "www.faac.biz", /alternative/i],
];
const walkthroughSources = [
  [
    "ZKTeco ZK-D1065S six-zone walk-through detector",
    "www.zkteco-bd.com",
    /closest match/i,
  ],
  ["Garrett PD6500i walk-through detector", "pae.com.bd", /alternative/i],
  [
    "Garrett PD6500i walk-through detector, manufacturer",
    "garrett.com",
    /alternative/i,
  ],
];
const gateEquipmentSources = [
  [
    "/library/object/commons-main-gate-machine-visitor-pass-printer",
    [
      ["Zebra ZC300 dual-sided card printer", "www.startech.com.bd"],
      ["Zebra ZC300 dual-sided card printer, RYANS supply", "www.ryans.com"],
      ["Zebra ZC300 dual-sided card printer, manufacturer", "www.zebra.com"],
    ],
  ],
  [
    "/library/object/commons-main-gate-machine-cctv-camera",
    [
      ["Hikvision DS-2CD1143G2-I 4MP fixed dome camera", "www.startech.com.bd"],
      [
        "Hikvision DS-2CD2142FWD-I(W)(S) 4MP dome camera",
        "www.startech.com.bd",
      ],
      ["AXIS M3067-P fixed dome network camera", "www.axis.com"],
    ],
  ],
  [
    "/library/object/commons-main-gate-equipment-under-vehicle-inspection-mirror",
    [
      ["ZKTeco ZK-M3 under-vehicle inspection mirror", "zktecobd.com"],
      ["Nova Global LED under-vehicle scanner mirror", "www.novaglobalbd.com"],
      ["CPM 1011 under-vehicle inspection mirror", "www.nobarunbd.com"],
    ],
  ],
  [
    "/library/object/commons-main-gate-equipment-security-post-cabin",
    [
      ["PGCB guard-house security post drawing", "erp.powergrid.gov.bd"],
      ["ARP FRP prefabricated security cabin", "www.arp-industries.com"],
      ["Prefabex prefabricated guard shack", "www.prefabex.com"],
    ],
  ],
  [
    "/library/object/commons-main-gate-equipment-visitor-register-book",
    [
      ["ICON register book, 200 pages", "www.rokomari.com"],
      ["Factory and security visitor registration book", "www.daraz.com.bd"],
      ["BookFactory visitor log book", "www.ubuy.com.bd"],
    ],
  ],
];
const securitySources = [
  [
    "/library/object/commons-main-gate-equipment-hand-held-metal-detector",
    [
      ["Garrett Super Scanner V hand-held detector", "labtexbd.com"],
      ["ZKTeco ZK-D100S hand-held detector", "gearybd.com"],
      ["ZKTeco ZK-D180 rechargeable detector", "www.creatus.com.bd"],
    ],
  ],
  [
    "/library/object/commons-main-gate-equipment-gate-pass-book",
    [
      ["Printed gate pass book, pack of 10", "khalidbazar.com"],
      ["QF-HRM-96 gate pass form", "erp.powergrid.gov.bd"],
      ["Printed serialised gate pass, triplicate", "www.dpp.gov.bd"],
    ],
  ],
  [
    "/library/object/C23F3-floor-security-machine-door-access-card-reader",
    [
      ["ZKTeco ProID10BE RFID card reader", "touchit.com.bd"],
      ["ZKTeco X7 fingerprint and RFID reader", "www.daraz.com.bd"],
      ["ZKTeco FR1500S fingerprint and RFID reader", "touchit.com.bd"],
    ],
  ],
  [
    "/library/object/C23F3-floor-security-machine-two-way-radio-handset",
    [
      ["Motorola GP3688 two-way radio", "tech-solutionbd.com"],
      ["Motorola MOTOTRBO DP1400 portable radio", "www.motorolasolutions.com"],
      ["Hytera HP60X DMR portable radio", "walkietalkiebangladesh.com"],
    ],
  ],
  [
    "/library/object/C23F3-floor-security-equipment-floor-entry-register",
    [
      [
        "BPDB visitor-control gate register procedure",
        "objectstorage.ap-dcc-gazipur-1.oraclecloud15.com",
      ],
      ["ICON 200-page hard-cover register book", "www.rokomari.com"],
      ["NIST PE-8 access records practice", "www.govinfo.gov"],
    ],
  ],
  [
    "/library/object/C23F3-floor-security-record-floor-entry-and-exit-log",
    [
      [
        "BPDB visitor in/out register procedure",
        "objectstorage.ap-dcc-gazipur-1.oraclecloud15.com",
      ],
      ["ICON 200-page entry and exit register", "www.rokomari.com"],
      ["NIST PE-8 access records and review", "www.govinfo.gov"],
    ],
  ],
];
const sewingSources = [
  [
    "/library/object/C8F31-sewing-lines-machine-single-needle-lockstitch-machine",
    [
      [
        "Bangladesh polo sewing line, single-needle station",
        "www.slideshare.net",
      ],
      ["Juki DDL-8700 lockstitch machine", "juki.com"],
      ["Juki DDL-8700 instruction manual", "juki.com"],
    ],
  ],
  [
    "/library/object/C8F31-sewing-lines-machine-overlock-3-thread",
    [
      ["Bangladesh polo sewing line, overlock station", "www.slideshare.net"],
      ["Juki MO-6800S overlock machine", "www.juki.co.jp"],
      ["Pegasus EX5214H-55/545 overlock machine", "pegasus.co.jp"],
    ],
  ],
  [
    "/library/object/C8F31-sewing-lines-machine-flatlock-machine-3-thread",
    [
      ["Bangladesh polo sewing line, flatlock station", "www.slideshare.net"],
      ["Juki MF-7500 flatseamer", "www.juki.co.jp"],
      ["Pegasus E52L-131/514-353W flatseamer", "www.pegasus.co.jp"],
    ],
  ],
  [
    "/library/object/C8F31-sewing-lines-machine-buttonhole-machine",
    [
      ["Bangladesh polo sewing line, buttonhole station", "www.slideshare.net"],
      ["Juki LBH-1790S buttonholing machine", "www.juki.co.jp"],
      ["Juki LBH-1790S series buttonholer", "www.juki.co.jp"],
    ],
  ],
  [
    "/library/object/C8F31-sewing-lines-machine-button-sewing-machine",
    [
      [
        "Bangladesh polo sewing line, button-attach station",
        "www.slideshare.net",
      ],
      ["Juki MB-1370 button sewing machine", "juki.com"],
      ["Juki MB-1370 button sewing series", "juki.com"],
    ],
  ],
  [
    "/library/object/C8F31-sewing-lines-machine-bartack-machine",
    [
      ["Bangladesh garment sewing line, bartack station", "www.slideshare.net"],
      ["Juki LK-1900 bartack machine", "juki.com"],
      ["Juki LK-1900 bartack series", "juki.com"],
    ],
  ],
  [
    "/library/object/C8F31-sewing-lines-machine-feed-off-the-arm-machine",
    [
      [
        "Bangladesh garment line, feed-off-the-arm station",
        "www.slideshare.net",
      ],
      ["Juki MF-7500 flatseamer family", "www.juki.co.jp"],
      ["Pegasus EX5204-24/445 overlock family", "pegasus.co.jp"],
    ],
  ],
];
const loomSources = [
  [
    "/library/object/C5F7-weaving-shed-machine-air-jet-loom",
    [
      ["SIM Group Bangladesh air-jet loom fleet", "www.simgroup-bd.com"],
      ["Tsudakoma ZAX001neo air-jet loom", "www.tsudakoma.co.jp"],
      ["Picanol OmniPlus-i Connect air-jet loom", "www.picanol.be"],
    ],
  ],
  [
    "/library/object/C6F7-weaving-shed-machine-denim-loom-3-1-twill",
    [
      ["Square Denims Bangladesh denim loom fleet", "www.squaredenims.com"],
      ["Picanol OptiMax 220 cm denim loom", "texfens.com"],
      ["Itema R9500 EVO denim loom", "www.itemagroup.com"],
    ],
  ],
  [
    "/library/object/C2F12-hessian-sacking-weaving-machine-hessian-loom",
    [
      [
        "SA Shamim Jute Mills Bangladesh heavy loom fleet",
        "sashamimjutemillsltd.com",
      ],
      ["Sellco TD788 jute fabric weaving machine", "www.sellcobd.com"],
      [
        "Tongda TD788 hessian and sacking loom",
        "www.textilemachinerychina.com",
      ],
    ],
  ],
  [
    "/library/object/C2F12-hessian-sacking-weaving-machine-sacking-loom",
    [
      [
        "SA Shamim Jute Mills Bangladesh sacking loom fleet",
        "sashamimjutemillsltd.com",
      ],
      ["Sellco TD788 sacking loom", "www.sellcobd.com"],
      ["JuteLoom heavy sacking loom", "www.juteloom.com"],
    ],
  ],
  [
    "/library/object/C7F7-terry-weaving-shed-machine-terry-loom",
    [
      ["SIM Group Bangladesh towel loom fleet", "www.simgroup-bd.com"],
      ["Tsudakoma ZAX001neo Terry loom", "ftp.tsudakoma.co.jp"],
      ["Itema R9500 EVO Terry loom", "www.itemagroup.com"],
    ],
  ],
  [
    "/library/object/C21F4-power-loom-sheds-machine-plain-shuttle-power-loom",
    [
      ["SIM Group Bangladesh shuttle-weaving context", "www.simgroup-bd.com"],
      ["Arun power shuttle loom", "www.aruntexeng.com"],
      ["Paramount Super Excel Plus shuttle loom", "www.paramountlooms.com"],
    ],
  ],
  [
    "/library/object/C17F8-weaving-shed-machine-power-loom-with-jacquard",
    [
      [
        "Spintex Bangladesh Picanol and Staubli jacquard loom line",
        "www.asiamachinery.net",
      ],
      ["Itema R9500 loom with electronic jacquard", "pdf.directindustry.com"],
      ["Paramount shuttle loom with jacquard option", "www.paramountlooms.com"],
    ],
  ],
  [
    "/library/object/C16F8-weaving-shed-machine-power-loom-woollen-shuttle",
    [
      ["Bangladesh shuttle-weaving supplier context", "www.simgroup-bd.com"],
      ["Blue Island plain power loom", "www.blueislandqd.com"],
      ["Paramount Super Excel Plus shuttle loom", "www.paramountlooms.com"],
    ],
  ],
];

async function openProducts(page, press) {
  await press(page.getByRole("tab", { name: "Content", exact: true }));
  const dossier = page.locator(".lib-dossier");
  const card = dossier.locator(".lib-dossier-card").filter({
    has: page.getByRole("heading", { name: "Products & models", exact: true }),
  });
  await card.waitFor();
  assert.equal(await card.count(), 1, "one products and models card");
  assert.equal(
    await dossier
      .getByRole("heading", { name: /models, closest match/i })
      .count(),
    0,
    "the old variants card is consolidated",
  );
  assert.equal(
    await page
      .locator('.lib-hero .lib-status-tag[data-lane="unverified"]')
      .textContent(),
    "Unverified",
  );
  return card;
}

async function captureProducts(card, caption, viewport) {
  const layout = await card.evaluate((element) => {
    const { left, right } = element.getBoundingClientRect();
    return {
      page: document.documentElement.scrollWidth,
      card: element.scrollWidth,
      cardWidth: element.clientWidth,
      left,
      right,
    };
  });
  assert.ok(
    layout.page <= viewport.width &&
      layout.card <= layout.cardWidth + 1 &&
      layout.left >= -1 &&
      layout.right <= viewport.width + 1,
    `${caption} at ${viewport.width}×${viewport.height} has horizontal overflow: ${JSON.stringify(layout)}`,
  );
  await card.evaluate((element) => element.scrollIntoView({ block: "start" }));
  await card.page().screenshot({
    path: resolve(results, `product-models-${caption}-${viewport.width}.png`),
    animations: "disabled",
  });
}

async function checkProducts(page, { touch = false } = {}) {
  page.setDefaultTimeout(15000);
  const viewport = page.viewportSize();
  const press = (control) => (touch ? control.tap() : control.click());
  await page.goto(origin + pump);
  const pumpCard = await openProducts(page, press);
  const pumpRows = pumpCard.locator(".lib-ref-item");
  assert.equal(await pumpRows.count(), pumpSources.length);
  for (const [label, hostname] of pumpSources) {
    const row = pumpRows.filter({ hasText: label });
    assert.equal(await row.count(), 1, label);
    assert.deepEqual(
      await row
        .locator('a[href^="https://"]')
        .evaluateAll((links) =>
          links.map((link) => new URL(link.href).hostname),
        ),
      [hostname],
      label,
    );
    await row
      .getByText(label === reference ? /closest match/i : /alternative/i)
      .waitFor();
  }
  assert.equal(
    await pumpCard.getByText(/no commercial model linked/i).count(),
    0,
  );
  const view = pumpCard.getByRole("link", { name: /view .*3d/i });
  assert.equal(await view.count(), 1);
  assert.equal(await view.getAttribute("href"), referencePath);
  if (touch) {
    const target = await view.boundingBox();
    assert.ok(target?.height >= 44, "the model link is a 44px touch target");
  }
  await captureProducts(pumpCard, "pump", viewport);

  await press(view);
  await page.waitForURL(origin + referencePath);
  const viewer = page.locator(".lib-viewer-box");
  await viewer.getByText(/^reference only$/i).waitFor();
  assert.ok(
    (await viewer.locator("canvas").getAttribute("aria-label")).endsWith(
      reference,
    ),
  );
  await page.screenshot({
    path: resolve(results, `product-models-reference-${viewport.width}.png`),
    animations: "disabled",
  });

  await page.goto(origin + beam);
  await viewer.getByText(/^3D view pending$/i).waitFor();
  assert.equal(await viewer.locator("canvas").count(), 0);
  const productsLink = viewer.getByRole("link", { name: "Products & models" });
  assert.equal(
    await productsLink.getAttribute("href"),
    beam + "#products-models",
  );
  await press(productsLink);
  await page.locator("#products-models").waitFor();
  const beamCard = await openProducts(page, press);
  assert.equal(
    await beamCard.getByRole("link", { name: /view .*3d/i }).count(),
    0,
  );
  assert.equal(await beamCard.locator(`a[href="${context}"]`).count(), 0);
  assert.equal(await beamCard.getByText(/BUBT/i).count(), 0);
  await page.locator(`.lib-dossier a[href="${context}"]`).waitFor();
  const beamRows = beamCard.locator(".lib-ref-item");
  assert.equal(await beamRows.count(), beamSources.length);
  for (const [label, url] of beamSources) {
    const row = beamRows.filter({ hasText: label });
    assert.equal(await row.count(), 1, label);
    await row.locator(`a[href="${url}"]`).waitFor();
    await row
      .getByText(label === "THEN HST" ? /closest match/i : /alternative/i)
      .waitFor();
  }
  await captureProducts(beamCard, "beam", viewport);
  await page.goto(origin + barrier);
  await viewer.getByText(/^3D view pending$/i).waitFor();
  assert.equal(await viewer.locator("canvas").count(), 0);
  const barrierLink = viewer.getByRole("link", { name: "Products & models" });
  await press(barrierLink);
  await page.locator("#products-models").waitFor();
  const barrierCard = await openProducts(page, press);
  assert.equal(
    await barrierCard.getByRole("link", { name: /view .*3d/i }).count(),
    0,
  );
  const barrierRows = barrierCard.locator(".lib-ref-item");
  assert.equal(await barrierRows.count(), barrierSources.length);
  for (const [label, hostname, match] of barrierSources) {
    const row = barrierRows.filter({ hasText: label });
    assert.equal(await row.count(), 1, label);
    assert.deepEqual(
      await row
        .locator('a[href^="https://"]')
        .evaluateAll((links) =>
          links.map((link) => new URL(link.href).hostname),
        ),
      [hostname],
      label,
    );
    await row.locator(".lib-product-match").getByText(match).waitFor();
    await row.locator(".lib-product-id").waitFor();
  }
  await captureProducts(barrierCard, "barrier", viewport);
  await page.goto(origin + walkthrough);
  await viewer.getByText(/^3D view pending$/i).waitFor();
  assert.equal(await viewer.locator("canvas").count(), 0);
  await press(viewer.getByRole("link", { name: "Products & models" }));
  await page.locator("#products-models").waitFor();
  const walkthroughCard = await openProducts(page, press);
  assert.equal(
    await walkthroughCard.getByRole("link", { name: /view .*3d/i }).count(),
    0,
  );
  const walkthroughRows = walkthroughCard.locator(".lib-ref-item");
  assert.equal(await walkthroughRows.count(), walkthroughSources.length);
  for (const [label, hostname, match] of walkthroughSources) {
    const row = walkthroughRows.filter({
      has: page.getByText(label, { exact: true }),
    });
    assert.equal(await row.count(), 1, label);
    assert.deepEqual(
      await row
        .locator('a[href^="https://"]')
        .evaluateAll((links) =>
          links.map((link) => new URL(link.href).hostname),
        ),
      [hostname],
      label,
    );
    await row.locator(".lib-product-match").getByText(match).waitFor();
    await row.locator(".lib-product-id").waitFor();
  }
  await captureProducts(walkthroughCard, "walkthrough", viewport);
  for (const [path, sources] of gateEquipmentSources) {
    await page.goto(origin + path);
    const stateLabel = viewer.getByText(/^(3D view pending|reference only)$/i);
    await stateLabel.waitFor();
    const referenceOnly = /reference only/i.test(await stateLabel.innerText());
    assert.equal(
      await viewer.locator("canvas").count(),
      referenceOnly ? 1 : 0,
      path,
    );
    const productsLink = viewer.getByRole("link", {
      name: "Products & models",
    });
    if (await productsLink.count()) await press(productsLink);
    else await press(page.getByRole("tab", { name: "Content", exact: true }));
    await page.locator("#products-models").waitFor();
    const equipmentCard = await openProducts(page, press);
    assert.equal(
      await equipmentCard.getByRole("link", { name: /view .*3d/i }).count(),
      0,
      path,
    );
    const rows = equipmentCard.locator(".lib-ref-item.lib-product");
    assert.equal(await rows.count(), sources.length, path);
    for (const [label, hostname] of sources) {
      const row = rows.filter({ has: page.getByText(label, { exact: true }) });
      assert.equal(await row.count(), 1, `${path} ${label}`);
      assert.deepEqual(
        await row
          .locator('a[href^="https://"]')
          .evaluateAll((links) =>
            links.map((link) => new URL(link.href).hostname),
          ),
        [hostname],
        `${path} ${label}`,
      );
      await row.locator(".lib-product-id").waitFor();
    }
    await captureProducts(
      equipmentCard,
      `gate-equipment-${path.split("/").at(-1)}`,
      viewport,
    );
  }
  for (const [path, sources] of securitySources) {
    await page.goto(origin + path);
    const stateLabel = viewer.getByText(/^(3D view pending|reference only)$/i);
    await stateLabel.waitFor();
    const referenceOnly = /reference only/i.test(await stateLabel.innerText());
    assert.equal(
      await viewer.locator("canvas").count(),
      referenceOnly ? 1 : 0,
      path,
    );
    const productsLink = viewer.getByRole("link", {
      name: "Products & models",
    });
    if (await productsLink.count()) await press(productsLink);
    else await press(page.getByRole("tab", { name: "Content", exact: true }));
    await page.locator("#products-models").waitFor();
    const equipmentCard = await openProducts(page, press);
    assert.equal(
      await equipmentCard.getByRole("link", { name: /view .*3d/i }).count(),
      0,
      path,
    );
    const rows = equipmentCard.locator(".lib-ref-item.lib-product");
    assert.equal(await rows.count(), sources.length, path);
    for (const [label, hostname] of sources) {
      const row = rows.filter({ has: page.getByText(label, { exact: true }) });
      assert.equal(await row.count(), 1, `${path} ${label}`);
      assert.deepEqual(
        await row
          .locator('a[href^="https://"]')
          .evaluateAll((links) =>
            links.map((link) => new URL(link.href).hostname),
          ),
        [hostname],
        `${path} ${label}`,
      );
      await row.locator(".lib-product-id").waitFor();
    }
    await captureProducts(
      equipmentCard,
      `security-${path.split("/").at(-1)}`,
      viewport,
    );
  }
  for (const [path, sources] of sewingSources) {
    await page.goto(origin + path);
    await viewer.getByText(/^3D view pending$/i).waitFor();
    assert.equal(await viewer.locator("canvas").count(), 0, path);
    const productsLink = viewer.getByRole("link", {
      name: "Products & models",
    });
    await press(productsLink);
    await page.locator("#products-models").waitFor();
    const sewingCard = await openProducts(page, press);
    assert.equal(
      await sewingCard.getByRole("link", { name: /view .*3d/i }).count(),
      0,
      path,
    );
    const rows = sewingCard.locator(".lib-ref-item.lib-product");
    assert.equal(await rows.count(), sources.length, path);
    for (const [label, hostname] of sources) {
      const row = rows.filter({ has: page.getByText(label, { exact: true }) });
      assert.equal(await row.count(), 1, `${path} ${label}`);
      assert.deepEqual(
        await row
          .locator('a[href^="https://"]')
          .evaluateAll((links) =>
            links.map((link) => new URL(link.href).hostname),
          ),
        [hostname],
        `${path} ${label}`,
      );
      await row.locator(".lib-product-id").waitFor();
    }
    await captureProducts(
      sewingCard,
      `sewing-${path.split("/").at(-1)}`,
      viewport,
    );
  }
  for (const [path, sources] of loomSources) {
    await page.goto(origin + path);
    await viewer.getByText(/^3D view pending$/i).waitFor();
    assert.equal(await viewer.locator("canvas").count(), 0, path);
    await press(viewer.getByRole("link", { name: "Products & models" }));
    await page.locator("#products-models").waitFor();
    const loomCard = await openProducts(page, press);
    assert.equal(
      await loomCard.getByRole("link", { name: /view .*3d/i }).count(),
      0,
      path,
    );
    const rows = loomCard.locator(".lib-ref-item.lib-product");
    assert.equal(await rows.count(), sources.length, path);
    for (const [label, hostname] of sources) {
      const row = rows.filter({ has: page.getByText(label, { exact: true }) });
      assert.equal(await row.count(), 1, `${path} ${label}`);
      assert.deepEqual(
        await row
          .locator('a[href^="https://"]')
          .evaluateAll((links) =>
            links.map((link) => new URL(link.href).hostname),
          ),
        [hostname],
        `${path} ${label}`,
      );
      await row.locator(".lib-product-id").waitFor();
    }
    await captureProducts(loomCard, `loom-${path.split("/").at(-1)}`, viewport);
  }
  if (!touch) {
    for (const path of [
      pump + "?model=turbo-pump-axial-flow-liquor-circulation",
      pump + "?model=unknown",
      "/library/object/C5F3-yarn-dyeing-machine-dye-dosing-unit",
    ]) {
      await page.goto(origin + path);
      await viewer.getByText(/^3D view pending$/i).waitFor();
      assert.equal(await viewer.locator("canvas").count(), 0, path);
      await page
        .locator("#lib-infobox")
        .getByText("Pending", { exact: true })
        .waitFor();
    }
  }
}

async function checkStatus(page) {
  await page.goto(origin + "/status");
  await page.locator("#tab-campuses").click();
  await page
    .locator('[data-campus-select="woven-fabric-mill"] .card-title')
    .click();
  for (const [building, floor, path, available] of [
    ["D03", "C5F3", pump, true],
    ["D15", "C5F15", beam, false],
  ]) {
    await page
      .locator(`[data-building-select^="${building}"] .card-title`)
      .click();
    await page.locator(`[data-campus-floor="${floor}"] .card-title`).click();
    const button = page.locator(`[data-object-id="${path.split("/").at(-1)}"]`);
    assert.equal(
      await button.getAttribute("data-has-model"),
      String(available),
    );
    await button.press("Enter");
    const detail = page.locator("#status-detail");
    assert.equal(
      await detail.locator(".status-detail-badge").textContent(),
      "Unverified",
    );
    await detail
      .getByText(available ? /^reference only$/i : /^3D view pending$/i)
      .waitFor();
    assert.equal(await detail.locator("canvas").count(), Number(available));
    await detail.getByRole("tab", { name: "Notes" }).click();
    await detail
      .getByRole("heading", { name: "Products & models", exact: true })
      .waitFor();
    assert.equal(
      await detail
        .locator("summary")
        .filter({ hasText: /closest match/i })
        .count(),
      1,
    );
    await page.screenshot({
      path: resolve(results, `product-models-status-${floor}.png`),
      animations: "disabled",
    });
    await page.keyboard.press("Escape");
  }
  await page
    .locator('[data-common-select="commons"] .card-title')
    .first()
    .click();
  const barrierButton = page.locator(
    '[data-object-id="commons-main-gate-machine-boom-barrier"]',
  );
  await barrierButton.press("Enter");
  const barrierDetail = page.locator("#status-detail");
  await barrierDetail.getByText(/^3D view pending$/i).waitFor();
  await barrierDetail.getByRole("tab", { name: "Notes" }).click();
  await barrierDetail
    .getByRole("heading", { name: "Products & models", exact: true })
    .waitFor();
  const barrierProducts = barrierDetail.locator("details.product-note");
  assert.ok((await barrierProducts.count()) >= 3);
  for (const label of barrierSources.map(([name]) => name)) {
    await barrierProducts.filter({ hasText: label }).waitFor();
  }
  assert.equal(await barrierDetail.locator("canvas").count(), 0);
  await page.keyboard.press("Escape");
}

async function checkRetry(page) {
  // Refuse the first canvas only, then let Chrome create a real WebGL context.
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    let failedCanvas;
    HTMLCanvasElement.prototype.getContext = function (kind, ...options) {
      if (kind === "webgl2" && this.closest(".lib-viewer-box")) {
        failedCanvas ??= this;
        if (this === failedCanvas) return null;
      }
      return getContext.call(this, kind, ...options);
    };
  });
  await page.goto(origin + referencePath);
  await page
    .getByRole("button", { name: "Retry 3D view" })
    .click({ position: { x: 9, y: 12 } });
  const viewer = page.locator(".lib-viewer-box");
  await viewer.getByText(/^reference only$/i).waitFor();
  assert.ok(
    (await viewer.locator("canvas").getAttribute("aria-label")).endsWith(
      reference,
    ),
  );
  assert.equal(page.url(), origin + referencePath);
}

await audit("product-models", async ({ page, mark }) => {
  await checkProducts(page);
  mark(
    "Desktop click, pump and beam source cards, and reference viewer passed (1152×720)",
  );

  const { page: phone, errors } = await openPage(page.context().browser(), {
    touch: true,
    viewport: { width: 390, height: 844 },
  });
  try {
    for (const [width, height] of [
      [390, 844],
      [844, 390],
    ]) {
      await phone.setViewportSize({ width, height });
      await checkProducts(phone, { touch: true });
      mark(
        `Touch, compact source cards, and reference viewer passed (${width}×${height})`,
      );
    }
    assert.deepEqual(errors, []);
  } finally {
    await phone.close();
  }
  await checkStatus(page);
  mark(
    "Status matches the Library for the pump and beam, including model availability and review labels",
  );
  await checkRetry(page);
  mark("Retry after WebGL startup failure preserves the selected model");
});
