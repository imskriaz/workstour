// A register edge expresses adjacency only. Never turn it into a shipment.
const checks = {
  material: ["Lot identity", "Quantity and unit", "Release status"],
  design: ["Revision", "Approved reference", "Recipient"],
  sample: ["Specimen ID", "Test method", "Result record"],
  service: ["Request", "Responsible team", "Completion record"],
  utility: ["Supply point", "Demand", "Meter reading"],
  effluent: ["Stream identity", "Flow", "Sampling point"],
  recycling: ["Fibre composition", "Contamination", "Recovered mass"],
  register: [
    "Section names",
    "Registered equipment",
    "Documented handoff, if any",
  ],
};
const references = {
  material: [
    {
      title: "Textile Manufacturing Processes, The Textile Institute",
      url: "https://www.textileinstitute.org/",
    },
  ],
  design: [
    {
      title: "Bangladesh University of Textiles",
      url: "https://www.butex.edu.bd/",
    },
  ],
  sample: [
    {
      title: "ASTM textile standards",
      url: "https://www.astm.org/textile-standards.html",
    },
  ],
  service: [
    {
      title: "ISO 55001 asset management",
      url: "https://www.iso.org/standard/55088.html",
    },
  ],
  utility: [
    {
      title: "ISO 45001 occupational safety",
      url: "https://www.iso.org/iso-45001-occupational-health-and-safety.html",
    },
  ],
  effluent: [
    {
      title: "ISO 14001 environmental management",
      url: "https://www.iso.org/iso-14001-environmental-management.html",
    },
  ],
  recycling: [
    {
      title: "ISO 14021 environmental labels",
      url: "https://www.iso.org/standard/66690.html",
    },
  ],
  register: [
    {
      title: "ISO 9001 quality management",
      url: "https://www.iso.org/iso-9001-quality-management.html",
    },
  ],
};
export function processContentFor({ type, label }, from, to) {
  const order = type === "register";
  const a = from.title,
    b = to.title;
  if (!checks[type]) throw Error("Unknown route type " + type);
  return {
    category: order ? "Register order" : type,
    lesson: order
      ? "These sections follow each other in the register. Their order alone does not establish a production transfer."
      : label + " connects " + a + " to " + b + ".",
    inputs: a,
    outputs: b,
    steps: order
      ? [
          "Locate " + from.code + " in the register.",
          "Compare its equipment and roles with " + to.code + ".",
          "Look for a documented transfer before tracing material between sections.",
        ]
      : [
          "Identify the starting operation at " + from.code + ".",
          "Trace " + label + " along the " + type + " route.",
          "Check the receiving operation at " + to.code + ".",
        ],
    checks: checks[type],
    references: references[type],
  };
}
