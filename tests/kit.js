// Stand-ins shared by the unit tests and the headless sweep.
import { CAMPUSES, FLOORS, H } from "../shared/campus.js";
import { cartBay } from "../shared/cart-bay.js";
import { aabb } from "../core/boxes.js";
import { siteOf } from "../shared/site.js";

// Reception and both buying floors in Offices, one sample everywhere else.
export const expectedFreeFloors = () =>
  CAMPUSES.flatMap((campus) =>
    campus.arrival
      ? ["C23F1", "C23F2", "C23F6"].map(
          (code) => FLOORS.find((floor) => floor.code === code).id,
        )
      : [campus.floors[0]],
  );

// Someone making an account, with all the park asks for.
export const newcomer = (username, password = "a-good-password") => ({
  username,
  password,
  name: "Amina Khatun",
  email: "amina@example.com",
  phone: "01712 345678",
});

// The park as a site: its walking, roads, carts and truck circuit.
export const park = siteOf("park");

// A document whose canvases accept any drawing, for scenes built in a test.
export function canvas(t, fillText) {
  const previous = globalThis.document;
  const noop = () => {};
  globalThis.document = {
    createElement: () => ({
      getContext: () =>
        new Proxy(
          {
            fillText,
            createImageData: (w, h) => ({
              data: new Uint8ClampedArray(w * h * 4),
            }),
            measureText: (text) => ({ width: String(text).length * 10 }),
          },
          { get: (methods, name) => methods[name] ?? noop },
        ),
    }),
  };
  t.after(() => {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  });
}

export function fakeCanvas(t) {
  const renderedText = [],
    noop = () => {},
    context = {
      save: noop,
      restore: noop,
      fillRect: noop,
      beginPath: noop,
      moveTo: noop,
      lineTo: noop,
      stroke: noop,
      fillText: (value) => renderedText.push(value),
      measureText: (value) => ({ width: value.length * 10 }),
    };
  globalThis.document = {
    createElement: () => ({ getContext: () => context }),
  };
  t.after(() => delete globalThis.document);
  return renderedText;
}

// A goods lift reduced to what the cart reads: level, open side and motion.
export const fakeLift = () => ({
  y: 0,
  dest: 0,
  side: null,
  open: 0,
  door: null,
  openSide: null,
  moving: false,
  request(level, side) {
    this.dest = level;
    this.side = side;
  },
  step(dt) {
    const dy = this.dest * H - this.y,
      want = Math.abs(dy) < 0.001 ? this.side : null;
    if (this.door && this.door !== want) {
      this.open = Math.max(0, this.open - dt / 1.2);
      if (!this.open) this.door = null;
    } else if (want) {
      this.door = want;
      this.open = Math.min(1, this.open + dt / 1.2);
    }
    this.openSide = this.open >= 0.999 ? this.door : null;
    this.moving = Math.abs(dy) > 0.001 && !this.door;
    if (this.moving) {
      this.y += Math.max(-1.35 * dt, Math.min(1.35 * dt, dy));
      if (Math.abs(this.y - this.dest * H) < 0.001) {
        this.y = this.dest * H;
        this.moving = false;
      }
    }
  },
});
export const fakeLifts = (site) =>
  new Map(site.buildings.map((d) => [d.id, fakeLift()]));

// The side walls of a goods-lift shaft, as built in src/cart-lifts.js: 0.12 m
// thick, just outside the platform, running the length of the carriage.
export const shaftWalls = (d) =>
  [-1, 1].map((side) =>
    aabb(
      d.x + cartBay.x + side * (cartBay.platformWidth / 2 + 0.1),
      16,
      d.z + cartBay.cabinZ,
      0.12,
      32,
      2 * cartBay.shutterOffset + 0.02,
    ),
  );
export const allShaftWalls = (site) => site.buildings.flatMap(shaftWalls);
