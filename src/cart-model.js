// The electric passenger shuttle's body, wheels and steering wheel, built
// once for the visitor's own cart and again for another visitor's car seen
// in the park (visiting together). Dimensions are the cart's design values.
import * as T from "three";
import { Batch } from "./render-kit.js";
import { SHUTTLE_SIZE } from "../shared/shuttle.js";
import { passengerDisplay } from "../shared/cart-console.js";

export const CART_COLOURS = Object.freeze({
  bodyBlue: "#253f61",
  chassis: "#343d40",
  rubber: "#292e2e",
  steel: "#a4afab",
});
const { bodyBlue, chassis, rubber, steel } = CART_COLOURS;

function bonnet(parent) {
  const rings = [
    [-1.625, 0.44, 0.53, 0.74],
    [-1.53, 0.53, 0.49, 0.83],
    [-1.28, 0.57, 0.49, 0.91],
    [-0.99, 0.56, 0.51, 0.96],
    [-0.8, 0.5, 0.5, 0.91],
  ];
  const positions = [],
    indices = [];
  for (const [z, w, b, t] of rings) {
    for (const [x, y] of [
      [-0.82 * w, b],
      [0.82 * w, b],
      [w, b + 0.07],
      [w, t - 0.08],
      [0.82 * w, t],
      [-0.82 * w, t],
      [-w, t - 0.08],
      [-w, b + 0.07],
    ])
      positions.push(x, y, z);
  }
  for (let k = 0; k < rings.length - 1; k++)
    for (let i = 0; i < 8; i++) {
      const a = k * 8 + i,
        b = k * 8 + ((i + 1) % 8);
      indices.push(a, b, b + 8, a, b + 8, a + 8);
    }
  const end = (rings.length - 1) * 8;
  for (let i = 1; i < 7; i++)
    indices.push(0, i + 1, i, end, end + i, end + i + 1);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const hood = new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({
      color: bodyBlue,
      roughness: 0.32,
      metalness: 0.3,
    }),
  );
  hood.userData.owned = true;
  hood.castShadow = hood.receiveShadow = true;
  parent.add(hood);
}
// Builds the cart into `car`, pushing each wheel into `wheels`; returns the
// steering wheel, which turns with the front wheels.
export function cartModel(car, wheels = []) {
  const b = new Batch(car);
  bonnet(car);
  b.box(0, 0.26, 0.11, 0.96, 0.19, 2.48, chassis, "metal");
  b.add("rounded", 0, 0.335, 0.03, 1.15, 0.09, 2.84, "#414443");
  for (const x of [-0.55, 0.55])
    b.beam([x, 0.41, -1.66], [x, 0.51, -1.37], 0.058, rubber);
  for (const y of [0.39, 0.53])
    b.beam([-0.51, y, -1.676], [0.51, y, -1.676], 0.056, rubber);
  b.add("rounded", 0, 0.53, 1.22, 1.13, 0.32, 0.82, bodyBlue);
  for (const x of [-0.42, 0.42]) {
    b.add("rounded", x, 0.705, -1.58, 0.22, 0.185, 0.105, rubber);
    b.cyl(
      x,
      0.718,
      -1.633,
      0.12,
      0.025,
      0.12,
      "#f4e4b3",
      "glazing",
      Math.PI / 2,
    );
    b.cyl(
      x - Math.sign(x) * 0.072,
      0.685,
      -1.634,
      0.049,
      0.022,
      0.049,
      "#dc963a",
      "glazing",
      Math.PI / 2,
    );
    b.box(x, 0.61, 1.636, 0.15, 0.085, 0.035, "#ad483e");
  }
  for (const z of [-0.06, 0.72]) {
    b.add("rounded", 0, 0.49, z, 0.96, 0.26, 0.42, bodyBlue);
    b.add("rounded", 0, 0.67, z, 1.05, 0.17, 0.48, "#c6ab80");
    for (const x of [-0.263, 0.263])
      b.add(
        "rounded",
        x,
        0.99,
        z + 0.24,
        0.52,
        0.38,
        0.13,
        "#d3ba90",
        "enamel",
        -0.13,
      );
    for (const x of [-0.54, 0.54]) {
      b.beam([x, 0.7, z - 0.16], [x, 0.85, z + 0.075], 0.045, chassis);
      b.beam([x, 0.85, z + 0.075], [x, 0.86, z + 0.2], 0.045, chassis);
      b.beam([x, 0.86, z + 0.2], [x, 0.7, z + 0.2], 0.045, chassis);
    }
  }
  for (const x of [-0.55, 0.55]) {
    b.beam([x, 0.74, -1.19], [x, 1.76, -0.91], 0.055, chassis);
    b.beam([x, 0.74, 1.35], [x, 1.76, 1.28], 0.055, chassis);
    b.beam([x, 0.37, -0.46], [x, 0.36, 1.0], 0.059, steel);
  }
  b.add("rounded", 0, 1.763, 0.03, 1.214, 0.111, 2.73, "#343638", "enamel");
  for (const x of [-0.51, -0.25, 0, 0.25, 0.51])
    b.add("rounded", x, 1.817, 0.04, 0.032, 0.022, 2.45, "#47494a");
  for (const z of [1.15, 1.4, 1.64])
    b.box(0, 0.64, z, 1.12, 0.052, 0.245, "#ab916c", "textile");
  for (const x of [-0.57, 0.57]) {
    for (const y of [0.78, 0.925])
      b.box(x, y, 1.4, 0.055, 0.105, 0.58, "#c2a274", "textile");
    for (const z of [1.12, 1.67])
      b.box(x, 0.83, z, 0.067, 0.45, 0.062, steel, "metal");
    b.beam([x, 0.47, -1.52], [x, 0.48, -0.48], 0.059, chassis);
    b.beam([x, 0.5, -0.48], [x, 0.83, -0.68], 0.052, chassis);
  }
  for (const y of [0.78, 0.925])
    b.box(0, y, 1.685, 1.14, 0.105, 0.048, "#c2a274", "textile");
  const glass = new T.Mesh(
    new T.BoxGeometry(1.03, 0.73, 0.018),
    new T.MeshPhysicalMaterial({
      color: "#c7dcd9",
      roughness: 0.17,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    }),
  );
  glass.position.set(0, 1.31, -1.063);
  glass.rotation.x = 0.28;
  glass.userData.owned = true;
  car.add(glass);
  glass.raycast = () => {};
  b.add("rounded", 0, 0.91, -0.72, 1.06, 0.22, 0.31, chassis);
  b.beam([-0.29, 0.71, -0.83], [-0.29, 1.12, -0.56], 0.052, chassis);
  for (const [x, w, l] of [
    [-0.34, 0.12, 0.074],
    [-0.16, 0.061, 0.125],
  ])
    b.box(x, 0.4, -0.54, w, 0.031, l, rubber, "enamel", -0.25);
  const steering = new T.Group();
  steering.position.set(-0.29, 1.14, -0.56);
  steering.rotation.x = 0.92;
  car.add(steering);
  const rim = new Batch(steering);
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8,
      b = ((i + 1) * Math.PI) / 8;
    rim.beam(
      [0.16 * Math.cos(a), 0.16 * Math.sin(a), 0],
      [0.16 * Math.cos(b), 0.16 * Math.sin(b), 0],
      0.023,
      rubber,
    );
  }
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    rim.beam(
      [0, 0, 0],
      [0.16 * Math.cos(a), 0.16 * Math.sin(a), 0],
      0.023,
      rubber,
    );
  }
  rim.flush();
  const screen = passengerDisplay;
  b.beam([screen.x, 0.88, -0.68], [screen.x, 0.95, -0.44], 0.056, chassis);
  b.add(
    "rounded",
    screen.x,
    screen.y,
    screen.z - 0.037,
    screen.width + 0.035,
    screen.height + 0.027,
    0.061,
    chassis,
  );
  b.flush();
  for (const z of [-SHUTTLE_SIZE.wheelbase / 2, SHUTTLE_SIZE.wheelbase / 2])
    for (const x of z < 0 ? [-0.435, 0.435] : [-0.485, 0.485]) {
      const swivel = new T.Group(),
        wheel = new T.Group();
      swivel.position.set(x, 0.23, z);
      swivel.add(wheel);
      car.add(swivel);
      const wb = new Batch(wheel);
      wb.cyl(0, 0, 0, 0.46, 0.2, 0.46, rubber, "enamel", 0, 0, Math.PI / 2);
      wb.cyl(
        Math.sign(x) * 0.1,
        0,
        0,
        0.27,
        0.042,
        0.27,
        steel,
        "metal",
        0,
        0,
        Math.PI / 2,
      );
      for (let i = 0; i < 8; i++) {
        const theta = (i * Math.PI) / 4;
        wb.add(
          "rounded",
          Math.sign(x) * 0.125,
          0.082 * Math.cos(theta),
          0.082 * Math.sin(theta),
          0.014,
          0.075,
          0.022,
          "#505956",
          "metal",
          theta,
        );
      }
      for (let i = 0; i < 24; i++) {
        const angle = (i * Math.PI) / 12;
        wb.box(
          0,
          0.224 * Math.cos(angle),
          0.224 * Math.sin(angle),
          0.159,
          0.011,
          0.035,
          "#3a3b39",
          "enamel",
          angle,
        );
      }
      wb.flush();
      wheels.push({ swivel, wheel, steers: z < 0 });
    }
  return { steering, wheels, glass };
}
