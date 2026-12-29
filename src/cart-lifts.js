import { Group, PointLight } from "three";
import { H, FLOORS } from "../shared/campus.js";
import { aabb, clamp } from "../shared/traversal.js";
import { Batch, sign, label, disposeGroup } from "./render-kit.js";
import { cartBay } from "../shared/cart-bay.js";

const pole = "#496261",
  wall = "#a9b8ad",
  amber = "#d6b36f";
const openTime = 1.2,
  closeTime = 1.4,
  dwell = 0.44,
  settle = 0.35;

function carriageGate(cab, z, side) {
  const sections = [];
  const width = (cartBay.platformWidth - 0.08) / 6;
  for (const direction of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const frame = new Group();
      const closed = direction * (i + 0.5) * width;
      const pocket = direction * 2.5 * width;
      frame.position.set(closed, 0, z - Math.sign(z) * (0.12 + i * 0.046));
      frame.name = side + " carriage gate section";
      cab.add(frame);
      const panel = new Batch(frame);
      panel.box(0, 0.35, 0, width, 0.62, 0.039, "#687c75", "metal");
      panel.box(0, 0.15, 0.02, width, 0.1, 0.028, amber);
      for (const y of [0.68, 1.04, 2.34])
        panel.box(0, y, 0, width, 0.047, 0.042, pole, "metal");
      for (const x of [-0.45, -0.19, 0.19, 0.45])
        panel.box(x * width, 1.49, 0, 0.023, 1.72, 0.032, pole, "metal");
      panel.flush();
      sections.push({ frame, closed, pocket });
    }
  }
  return {
    sections,
    open: 0,
    set(value) {
      this.open = value;
      for (const { frame, closed, pocket } of sections)
        frame.position.x = closed + (pocket - closed) * value;
    },
  };
}

export function cartLifts(parent, boxes, site) {
  const root = new Group();
  root.name = "Campus cart lifts";
  parent.add(root);
  const lifts = new Map();
  for (const d of site.buildings) {
    if (d.groundOnly) continue;
    const g = new Group(),
      cab = new Group(),
      architecture = new Batch(g);
    g.name = d.code + " cart lift";
    cab.name = d.code + " moving cart carriage";
    g.position.set(d.x + cartBay.x, 0, d.z + cartBay.cabinZ);
    g.add(cab);
    root.add(g);
    const floors = d.last - d.first + 1,
      height = floors * H,
      doorways = [];
    const side = (x, y, z, w, h, l, tint) => {
      architecture.box(x, y, z, w, h, l, tint, "metal");
      boxes.push(aabb(g.position.x + x, y, g.position.z + z, w, h, l));
    };
    const sideX = cartBay.platformWidth / 2 + 0.1;
    for (const x of [-sideX, sideX])
      side(x, height / 2, 0, 0.12, height, cartBay.platformLength + 0.12, wall);
    if (floors > 1)
      side(0, (height + H) / 2, 2.18, sideX * 2, height - H, 0.12, wall);
    for (let level = 0; level < floors; level++) {
      const y = level * H,
        f = FLOORS[d.first + level - 1];
      architecture.box(0, y - 0.1, -3.53, 2.9, 0.2, 2.85, wall, "concrete");
      for (const x of [-1.36, 1.36])
        architecture.box(x, y + 0.024, -4.05, 0.066, 0.026, 2.85, amber);
      sign(
        g,
        0,
        y + 2.82,
        -2.31,
        2.52,
        0.49,
        label("Cart lift · " + f.code, "Keep doorway clear"),
        { ry: Math.PI, width: 320 },
      );
      for (const end of level === 0 ? ["front", "rear"] : ["front"]) {
        const z = (end === "front" ? -1 : 1) * cartBay.shutterOffset;
        const carrier = new Group();
        carrier.name = f.code + " " + end + " landing shutter";
        carrier.position.set(0, y, z);
        g.add(carrier);
        const panel = new Batch(carrier);
        panel.box(
          0,
          1.19,
          0,
          cartBay.shutterWidth,
          2.37,
          0.075,
          "#7a8c87",
          "metal",
        );
        for (let i = 1; i < 11; i++)
          panel.box(
            0,
            i * 0.214,
            0,
            cartBay.shutterWidth,
            0.025,
            0.085,
            pole,
            "metal",
          );
        panel.box(0, 0.12, 0, cartBay.shutterWidth, 0.18, 0.084, amber);
        panel.flush();
        architecture.box(
          0,
          y - 0.035,
          z,
          cartBay.shutterWidth,
          0.07,
          0.19,
          pole,
          "metal",
        );
        for (const x of [-sideX + 0.045, sideX - 0.045])
          architecture.box(x, y + 1.3, z, 0.13, 2.6, 0.16, pole, "metal");
        doorways.push({
          group: carrier,
          y,
          level,
          z,
          side: end,
          open: 0,
          box: aabb(
            g.position.x,
            y + cartBay.shutterHeight / 2,
            g.position.z + z,
            cartBay.shutterWidth,
            cartBay.shutterHeight,
            0.13,
          ),
        });
      }
    }
    sign(
      g,
      0,
      2.82,
      cartBay.shutterOffset + 0.09,
      2.52,
      0.49,
      label("Cart lift · " + d.code, "Road entrance"),
      { width: 320 },
    );
    const platform = new Batch(cab);
    platform.box(
      0,
      -0.065,
      0,
      cartBay.platformWidth,
      0.13,
      cartBay.platformLength,
      pole,
      "metal",
    );
    for (const s of [1, -1]) {
      const x = s * (cartBay.platformWidth / 2 - 0.04);
      platform.box(x, 1.41, 0, 0.08, 2.82, 4.31, wall, "metal");
      platform.box(x - s * 0.065, 1.1, 0, 0.07, 0.12, 4.02, pole, "metal");
      platform.box(s * 0.84, 0.008, 0, 0.045, 0.016, 4.18, amber);
    }
    platform.box(0, 2.96, 0, cartBay.platformWidth, 0.12, 4.33, wall);
    platform.box(0, 2.87, 0, 0.27, 0.08, 2.05, "#fff2d0");
    const lamp = new PointLight(0xffe8be, 12, 4.4, 2);
    lamp.position.y = 2.75;
    lamp.visible = false;
    cab.add(lamp);
    platform.flush();
    architecture.flush();
    const gates = {
      front: carriageGate(cab, -cartBay.shutterOffset, "front"),
      rear: carriageGate(cab, cartBay.shutterOffset, "rear"),
    };
    lifts.set(d.id, {
      g,
      cab,
      lamp,
      doorways,
      gates,
      y: 0,
      dest: 0,
      side: null,
      active: null,
      openSide: null,
      moving: false,
      delay: 0,
      request(level, access) {
        if (this.dest === level && this.side === access) return;
        this.dest = level;
        this.side = access;
        this.delay = this.active ? dwell : 0;
      },
    });
  }
  function step(dt, visitor) {
    for (const lift of lifts.values()) {
      const dy = lift.dest * H - lift.y;
      const beside =
        visitor &&
        !visitor.seated &&
        Math.abs(visitor.y - lift.y) < 0.19 &&
        Math.abs(visitor.x - lift.g.position.x) <
          cartBay.shutterWidth / 2 + 0.15;
      const visitorZ = beside ? visitor.z - lift.g.position.z : Infinity;
      const inCarriage = Math.abs(visitorZ) < cartBay.platformLength / 2;
      const requested =
        Math.abs(dy) < 0.001
          ? lift.doorways.find(
              (door) => door.level === lift.dest && door.side === lift.side,
            )
          : null;
      lift.delay = Math.max(0, lift.delay - dt);
      if (!lift.active && requested && lift.delay === 0)
        lift.active = requested;
      const door = lift.active;
      if (door) {
        const obstructed = inCarriage || Math.abs(visitorZ - door.z) < 0.44;
        const opening = door === requested || obstructed;
        if (opening || lift.delay === 0) {
          door.open = clamp(
            door.open + dt * (opening ? 1 / openTime : -1 / closeTime),
            0,
            1,
          );
          door.group.position.y = door.y + door.open * cartBay.shutterRise;
          door.box.y0 = door.group.position.y;
          door.box.y1 = door.box.y0 + cartBay.shutterHeight;
          lift.gates[door.side].set(door.open);
          if (door.open === 0) {
            lift.active = null;
            lift.delay = settle;
          }
        }
      }
      lift.openSide = lift.active?.open >= 0.999 ? lift.active.side : null;
      lift.moving =
        Math.abs(dy) > 0.001 && !lift.active && !inCarriage && lift.delay === 0;
      if (lift.moving) {
        lift.y += clamp(dy, -1.35 * dt, 1.35 * dt);
        if (Math.abs(lift.y - lift.dest * H) < 0.001) {
          lift.y = lift.dest * H;
          lift.moving = false;
          lift.delay = settle;
        }
      }
      lift.cab.position.y = lift.y;
      lift.lamp.visible =
        Boolean(lift.side) &&
        Boolean(visitor) &&
        Math.hypot(
          visitor.x - lift.g.position.x,
          visitor.z - lift.g.position.z,
        ) < 17;
    }
  }
  return {
    lifts,
    step,
    near(p) {
      return [...lifts.values()]
        .filter(
          (l) =>
            Math.abs(l.g.position.x - p.x) < 7 &&
            Math.abs(l.g.position.z - p.z) < 8,
        )
        .flatMap((l) =>
          l.doorways
            .filter((d) => d.open < 0.98 && Math.abs(p.y - d.y) < 5)
            .map((d) => d.box),
        );
    },
    locality(p) {
      for (const l of lifts.values())
        l.g.visible =
          Math.hypot(l.g.position.x - p.x, l.g.position.z - p.z) < 58;
    },
    dispose: () => disposeGroup(root),
  };
}
