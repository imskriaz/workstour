// How near the river must be to be drawn, and the ghat's steps and jetty.
// Design values: a Bangladesh river ghat is a flight of concrete steps
// down the bank with a pontoon for boats.
export const RIVERSIDE = Object.freeze({
  reach: 700,
  // The landing's top stands `rise` metres above the landscape's ground.
  ghat: Object.freeze({
    width: 14,
    rise: 0.9,
    // Seven steps to the water, broken by a landing.
    riser: 0.15,
    tread: 0.38,
    landing: 3.2,
    // The jetty runs out beside the steps, its last part a hinged gangway.
    beside: 9.4,
    jetty: 24,
    gangway: Object.freeze({ length: 14, width: 3 }),
    // Along the river and across it, as the steel pontoons at the terminals.
    pontoon: Object.freeze({ length: 36.5, width: 9.75, freeboard: 0.85 }),
  }),

  // A river passenger launch at the pontoon and country boats under sail.
  // Design values in the proportions of the double-deck launches and the
  // wooden nouka seen on Bangladesh rivers.
  launch: Object.freeze({ length: 32, beam: 7, decks: 2, deck: 2.4 }),
  boats: Object.freeze([
    { along: -140, out: 0.15, length: 11, sail: 6 },
    { along: 90, out: -0.2, length: 9, sail: 5 },
    { along: 260, out: 0.05, length: 12, sail: 6.5 },
  ]),
});
