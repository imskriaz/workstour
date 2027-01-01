// What each industry shows on the home page. A new industry adds its own entry
// here and the same scenes, controls and answers serve it.
export const PRESENTATIONS = {
  "textile-garment": {
    machines: ["Lockstitch machine", "Overlock machine", "Flatlock machine"],
    // The floor whose own machines and crew stand in Watch and Ask.
    hall: 34,
    crew: {
      operator: "I join the cut pieces, check each seam and pass the bundle on",
      helper: "I bring cut bundles to the line and take sewn work to checking",
      desk: "I give out the work, balance the line and answer for its output",
    },
    trace: [
      ["Spin", 5, 0, "bobbin", "Prepared fibre is spun into yarn."],
      ["Knit", 12, 0, "cone", "Yarn becomes a tube of knitted fabric."],
      ["Dye", 22, 0, "roll", "Undyed knit comes out as dyed fabric."],
      [
        "Finish",
        25,
        1,
        "rope",
        "The stenter dries and sets the opened fabric.",
      ],
      ["Cut", 32, 1, "roll", "Finished fabric is cut into panels."],
      ["Sew", 34, 0, "panel", "Cut panels are sewn into a garment."],
      ["Pack", 50, 1, "garment", "A folded garment goes into a bag."],
    ],
    packed: "bagged",
  },
};
