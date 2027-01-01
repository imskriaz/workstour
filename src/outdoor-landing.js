import { RIVERSIDE } from "../core/river-landing.js";
import { parkRiver } from "../core/park-region.js";
export const landingForms = {
  ghat(
    batch,
    {
      at = (d) => [0, d],
      edge = 0,
      heading = 0,
      ground = -0.22,
      waterY = -0.11,
    },
  ) {
    const { steps, width, rise } = RIVERSIDE.ghat,
      tread = parkRiver.bank / steps;
    for (let i = 0; i < steps; i++) {
      const [x, z] = at(edge - (i + 0.5) * tread);
      const top = rise - (i * (rise - waterY)) / (steps - 1);
      batch.box(
        x,
        (top + ground) / 2,
        z,
        width,
        top - ground,
        tread + 0.02,
        "#b8b2a2",
        "concrete",
        0,
        heading,
      );
    }
  },
  jetty(batch, { at = (d) => [0, d], heading = 0 }) {
    const { jetty, pontoon } = RIVERSIDE.ghat;
    const [jx, jz] = at(parkRiver.width / 2 - jetty / 2);
    batch.box(jx, -0.05, jz, 3, 0.2, jetty, "#7b6a55", "concrete", 0, heading);
    const [px, pz] = at(parkRiver.width / 2 - jetty - pontoon / 2);
    batch.box(
      px,
      -0.1,
      pz,
      pontoon * 1.6,
      0.35,
      pontoon,
      "#4f5c5e",
      "metal",
      0,
      heading,
    );
    batch.box(
      px,
      -0.02,
      pz,
      pontoon * 1.5,
      0.08,
      pontoon * 0.9,
      "#8a7a62",
      "concrete",
      0,
      heading,
    );
  },
  launch(batch, { lx = 0, lz = 0, along = 0 }) {
    const { launch } = RIVERSIDE,
      ux = Math.sin(along),
      uz = Math.cos(along);
    batch.box(
      lx,
      0.4,
      lz,
      launch.beam,
      1.6,
      launch.length,
      "#f1efe6",
      "enamel",
      0,
      along,
    );
    batch.box(
      lx,
      -0.1,
      lz,
      launch.beam * 1.02,
      0.6,
      launch.length * 1.01,
      "#3f6f8f",
      "enamel",
      0,
      along,
    );
    for (let d = 0; d < launch.decks; d++) {
      const y = 1.2 + d * launch.deck + launch.deck / 2;
      batch.box(
        lx,
        y,
        lz,
        launch.beam * 0.92,
        launch.deck * 0.9,
        launch.length * (0.8 - d * 0.12),
        "#f6f4ec",
        "enamel",
        0,
        along,
      );
      const reach = Math.floor(
        (launch.length * (0.8 - d * 0.12)) / 2 / 2.4 - 0.3,
      );
      for (let w = -reach; w <= reach; w++)
        for (const side of [-1, 1])
          batch.box(
            lx + ux * w * 2.4 + uz * side * launch.beam * 0.47,
            y + 0.2,
            lz + uz * w * 2.4 - ux * side * launch.beam * 0.47,
            0.06,
            0.8,
            1.4,
            "#2e4b5a",
            "glazing",
            0,
            along,
          );
    }
    batch.box(
      lx,
      1.2 + launch.decks * launch.deck + 0.12,
      lz,
      launch.beam,
      0.25,
      launch.length * 0.7,
      "#c45b3c",
      "metal",
      0,
      along,
    );
  },
  nouka(batch, { x = 0, z = 0, boat = RIVERSIDE.boats[0], along = 0 }) {
    const ux = Math.sin(along),
      uz = Math.cos(along);
    batch.box(
      x,
      0.05,
      z,
      2.2,
      0.7,
      boat.length,
      "#6b4f35",
      "concrete",
      0,
      along,
    );
    batch.box(
      x,
      0.45,
      z,
      1.6,
      0.3,
      boat.length * 0.3,
      "#8f7a52",
      "concrete",
      0,
      along,
    );
    batch.cyl(
      x,
      0.2 + boat.sail / 2,
      z,
      0.12,
      boat.sail,
      0.12,
      "#5b4631",
      "concrete",
    );
    batch.box(
      x + uz * 0.1,
      0.9 + boat.sail / 2,
      z - ux * 0.1,
      0.05,
      boat.sail * 0.8,
      boat.sail * 0.55,
      "#d9c9a3",
      "concrete",
      0,
      along,
    );
  },
};
