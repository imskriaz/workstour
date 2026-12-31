// Named replacement and configuration references for registered objects.
// These are candidate variants, never proof of the installed local model.
const VARIANTS = new Map([
  [
    "dye liquor pump",
    [
      {
        name: "TD241E balanced reversible circulation pump",
        source: "Sellco Bangladesh",
        url: "https://www.sellcobd.com/product/high-temperature-high-pressure-dyeing-machine-td241e",
        note: "Integrated pump and reversing heat-exchanger arrangement for package dyeing.",
        match: "closest",
        renderKind: "dye-liquor-pump",
      },
      {
        name: "Turbo pump, axial-flow liquor circulation",
        source: "Dalal Engineering",
        url: "https://www.dalalengineering.com/wp-content/uploads/2018/06/Dalal_Textile_MachineryNew.pdf#page=5",
        note: "Low-head, high-flow package-dyeing pump reference.",
        match: "alternative",
      },
      {
        name: "Stainless centrifugal circulation pump",
        source: "Evergreen Technology Bangladesh",
        url: "https://evergreentechbd.com/hthp-yarn-dyeing-machine/",
        note: "Heavy-duty stainless pump with optional inverter drive.",
        match: "alternative",
      },
      {
        name: "Belt-driven or direct-coupled pump arrangement",
        source: "Textile Today Bangladesh",
        url: "https://www.textiletoday.com.bd/uniquely-featured-nozzle-pump-of-ides-dyeing-machine-helps-factories-to-be-more-efficient",
        note: "Bangladesh comparison of belt-driven and motor-over-pump layouts.",
        match: "alternative",
      },
    ],
  ],
  [
    "package dyeing machine (fong's or thies type)",
    [
      {
        name: "TD241E high-temperature package dyeing machine",
        source: "Sellco Bangladesh",
        url: "https://www.sellcobd.com/product/high-temperature-high-pressure-dyeing-machine-td241e",
        note: "Vertical pressure vessel, auxiliary tank, lower pump and control cabinet.",
        match: "closest",
        renderKind: "package-dyeing-machine",
      },
      {
        name: "ALLWIN Plus high-temperature package dyeing machine",
        source: "Fong's National Engineering",
        url: "https://www.fongs.eu/site/assets/files/1053/fnecl_allwin_plus-en_022017.pdf",
        note: "Fong's package-dyeing configuration with vessel, pump assembly and piping.",
        match: "alternative",
      },
      {
        name: "DF241E package dyeing machine",
        source: "Faith Tex Corporation Bangladesh",
        url: "https://www.faithtex-bd.com/?id=260&p=product-details",
        note: "Bangladesh supplier reference for counter-balanced circulation and reversing heat exchange.",
        match: "alternative",
      },
    ],
  ],
  [
    "dye dosing unit",
    [
      {
        name: "Enmos automatic dosing and Profix distribution",
        source: "Tropical Knitex, Bangladesh",
        url: "https://www.textiletoday.com.bd/embracing-dyeing-automation-at-tropical-knitex-ltd-drives-itself-towards-precision-and-sustainability",
        note: "Bangladesh installation reference for colour, chemical, salt and soda dosing to dyeing machines.",
        match: "closest",
        renderKind: "dye-dosing-unit",
      },
      {
        name: "Three-tank automatic chemical dosing system",
        source: "Envirotech Solutions Bangladesh",
        url: "https://envirotechsolutionsbd.com/product/chemical-dosing-system/",
        note: "Mixing, ageing and storage tanks with liquid injection and control.",
        match: "alternative",
        renderKind: "dye-dosing-unit",
      },
      {
        name: "TecnoDos textile dosing system",
        source: "EAS Escarré",
        url: "https://escarre.com/en/tecnodos/",
        note: "Metered pump, flow meter and collector distribution reference.",
        match: "alternative",
      },
    ],
  ],
]);

export function variantsForObject(title, fallback) {
  const rows = VARIANTS.get(
    String(title ?? "")
      .trim()
      .toLowerCase(),
  );
  const withIds = (items) =>
    items.map((row) => ({
      ...row,
      id:
        row.id ||
        String(row.name)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, ""),
      level: "reference",
    }));
  if (rows) return withIds(rows);
  if (fallback?.url)
    return withIds([
      {
        name: fallback.name || `${title} reference configuration`,
        source: fallback.name || "Registered source",
        url: fallback.url,
        note:
          fallback.scope ||
          "Closest sourced reference. Check the installed variant before use.",
        match: "closest-reference",
        level: "reference",
      },
    ]);
  return [];
}
