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
]);

export function variantsForObject(title, fallback) {
  const rows = VARIANTS.get(
    String(title ?? "")
      .trim()
      .toLowerCase(),
  );
  if (rows) return rows.map((row) => ({ ...row, level: "reference" }));
  if (fallback?.url)
    return [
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
    ];
  return [];
}
