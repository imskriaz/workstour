// Catalogue references for the registered yarn dye-house machine groups.
export const YARN_PRODUCTS = new Map([
  [
    "soft winder",
    [
      {
        name: "Fadis SINCRO T FT 306 Premium",
        source: "Paramount Textile PLC ESIA, Bangladesh",
        url: "https://paramountgroupbd.com/public/frontend/assets/img/documents/ESIA_Paramount_Textile_PLC.pdf#page=196",
        note: "Paramount lists this configuration for soft winding. Fadis specifies electronic yarn laying and density control for dye packages in the SINCRO T FT/FC Premium range.",
        match: "closest",
      },
      {
        name: "Coral HS-101CS",
        source: "MFG yarn dyeing machinery list, Bangladesh",
        url: "https://mfgbd.net/wp-content/uploads/2025/10/MFG-Brochure.pdf#page=35",
        note: "MFG lists this model in its soft winding and hard winding groups. Check the winding setup and dye-tube fit for the soft application.",
        match: "alternative",
      },
      {
        name: "SSM NEO-FW precision package winder",
        source: "SSM",
        url: "https://www.ssm.ch/products/winding-solutions/dye-packages-and-rewinding-machines",
        note: "Programmable dye-package winding for staple or textured filament yarn, with electronic yarn laying and adjustable traverse.",
        match: "alternative",
      },
    ],
  ],
  [
    "yarn dryer",
    [
      {
        name: "Loris Bellini ARSPV pressure dryer",
        source: "Loris Bellini",
        url: "https://www.lorisbellini.com/e/products/drying/",
        note: "Accepts dyeing carriers directly. It extracts water in the vessel, dries the packages with hot air and conditions them before unloading.",
        match: "closest",
      },
      {
        name: "Stalam RF 150",
        source: "MFG yarn dyeing machinery list, Bangladesh",
        url: "https://mfgbd.net/wp-content/uploads/2025/10/MFG-Brochure.pdf#page=35",
        note: "Bangladesh radio-frequency dryer reference. The same machinery list includes separate hydroextractors.",
        match: "alternative",
      },
      {
        name: "Stalam TCRF batch dryer",
        source: "Stalam",
        url: "https://www.stalam.com/en/textile/dryers-for-yarn-packages-and-tops/tcrf-series-dryers/",
        note: "Loads yarn packages by trolley, combines radio frequency with forced air and ends the batch at a target weight.",
        match: "alternative",
      },
      {
        name: "Stalam RF/C carousel dryer",
        source: "Stalam",
        url: "https://www.stalam.com/wp-content/uploads/2023/06/RF-C.pdf#page=1",
        note: "Moves upright dye columns through a radio-frequency drying chamber on a stepwise carousel after hydroextraction.",
        match: "alternative",
      },
    ],
  ],
  [
    "rewinder",
    [
      {
        name: "SSM CWX-W drum rewinder",
        source: "SSM",
        url: "https://www.ssm.ch/products/winding-solutions/dye-packages-and-rewinding-machines",
        note: "Random-winds staple yarn onto take-up cones for weaving using a grooved drum. Hossain Dyeing reports random winding in its Bangladesh woven yarn dyeing unit.",
        match: "closest",
      },
      {
        name: "Fadis SINCRO T FT 306 Premium",
        source: "Paramount Textile PLC ESIA, Bangladesh",
        url: "https://paramountgroupbd.com/public/frontend/assets/img/documents/ESIA_Paramount_Textile_PLC.pdf#page=196",
        note: "Paramount lists this configuration for hard winding as well as soft winding. Confirm the take-up cone and finished package specification for hard winding.",
        match: "alternative",
      },
      {
        name: "Coral HS-101CS",
        source: "MFG yarn dyeing machinery list, Bangladesh",
        url: "https://mfgbd.net/wp-content/uploads/2025/10/MFG-Brochure.pdf#page=35",
        note: "MFG lists this model in its hard winding and soft winding groups. Confirm the hard winding setup for the finished cone.",
        match: "alternative",
      },
      {
        name: "SSM PWX-MTC muff-to-cone winder",
        source: "SSM",
        url: "https://www.ssm.ch/products/winding-solutions/dye-packages-and-rewinding-machines",
        note: "Purpose-built to rewind elastic polyamide or polyester textured yarn after dyeing, with a driven unwinder and online tension control.",
        match: "alternative",
      },
    ],
  ],
]);
