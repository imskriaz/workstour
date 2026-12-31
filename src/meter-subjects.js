// Match the registered operation as well as the instrument. Inline effluent
// probes and UV-visible analysers have different sampling geometries.
const meters = [
  {
    kind: "ph-meter",
    titles: ["pH meter"],
    sections: ["quality-lab", "chemical-testing"],
    name: "Orion Versa Star",
    url: "https://gau.edu.bd/dwmcl/lab-instruments/",
    scope:
      "Gazipur Agricultural University lists the benchtop meter. Probe mounting and sample placement are design examples.",
  },
  {
    kind: "spectrophotometer",
    titles: ["Spectrophotometer", "Spectrophotometer, colour measurement"],
    sections: ["lab-dip", "quality-lab", "shade-lab", "colour-measurement"],
    name: "Datacolor Spectro 1050",
    url: "https://niter.edu.bd/research/central-research-lab/",
    scope:
      "NITER lists this instrument for shade assessment. The sample holder and finish are design examples.",
  },
];
export function meterSubject({ category, title, id }) {
  if (category !== "machine" || !id) return;
  return meters.find(
    (m) =>
      m.titles.includes(title) &&
      m.sections.some((section) => id.includes("-" + section + "-machine-")),
  );
}
