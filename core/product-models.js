import { YARN_PRODUCTS } from "./yarn-products.js";

// Named replacement and configuration references for registered objects.
// These are candidate variants, never proof of the installed local model.
const VARIANTS = new Map([
  [
    "beam dyeing machine",
    [
      {
        name: "THEN HST",
        source: "FONG'S Europe",
        url: "https://www.fongs.eu/machines/then-hst-beam-dyeing/",
        note: "Matches the woven mill process. A pump circulates liquor through fabric wound on a perforated beam. Narrow fabrics can run on several beams in line.",
        match: "closest",
      },
      {
        name: "FONG'S CBS",
        source: "FONG'S Europe",
        url: "https://www.fongs.eu/machines/fongs-cbs/",
        note: "A horizontal vessel with reversible flow for fabrics that need dye liquor to pass through the winding in both directions.",
        match: "alternative",
      },
      {
        name: "KRANTZ BEAMDYE",
        source: "KTM Krantz",
        url: "https://www.krantz.com.tr/en/products/beamdye",
        note: "Single- and double-beam configurations for high-temperature dyeing and bleaching of woven and knitted fabrics.",
        match: "alternative",
      },
      {
        name: "Thies HT Fabric Beam Dyeing Machine",
        source: "Thies Textilmaschinen",
        url: "https://www.thiestextilmaschinen.com/product-portfolio/fabric-dyeing/fabric-beam-dyeing-machine-and-winding-machine/beam-dyeing-machine/",
        note: "For exhaust dyeing with winding diameters from 230 to 1,570 mm. Check the wound roll diameter before selecting a size.",
        match: "alternative",
      },
    ],
  ],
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
      },
      {
        name: "Enmos Profix C",
        source: "Enmos",
        url: "https://enmos.com/en/urunler/kimyasal-otomasyon/sivi-kimyasal-otomasyon-2/",
        note: "Meters liquid chemicals from a tank farm and delivers them to dyeing vessels through a shared line. Check dye preparation separately.",
        match: "alternative",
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

// Context citations (including curricula and registers) belong to the review.
// Only named configurations may appear in the model list.
const PRODUCT_VARIANTS = new Map([...VARIANTS, ...YARN_PRODUCTS]);

export function variantsForObject(title) {
  const rows = PRODUCT_VARIANTS.get(
    String(title ?? "")
      .trim()
      .toLowerCase(),
  );
  return (rows ?? []).map((row) => ({
    ...row,
    id:
      row.id ||
      String(row.name)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, ""),
    level: "reference",
  }));
}

// During a rolling release the API may still send a review citation as its
// only variant, or map several product names to the same generic assembly.
// Resolve the named catalogue in both consumers before offering a 3D link.
export function withProductModels(object) {
  const variants = variantsForObject(object.title);
  if (variants.length) return { ...object, variants };
  if (!object.variants?.some((v) => v.match === "closest-reference"))
    return object;
  return {
    ...object,
    variants: object.variants.filter((v) => v.match !== "closest-reference"),
  };
}
