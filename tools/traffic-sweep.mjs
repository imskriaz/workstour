// Dense check of cart trips against delivery traffic, without a browser.
// Sends the cart to every building in the regression park and back for many truck
// starting positions. Usage: node tools/traffic-sweep.mjs [phase step in metres, default 4]
import { cartJourney } from "../shared/cart-journey.js";
import { shuttleEnvelope, shuttleOverlaps } from "../shared/shuttle.js";
import { allShaftWalls, fakeLifts, park } from "../tests/kit.js";
import {
  TRUCK,
  trafficStep,
  truckFleet,
  truckObstacle,
} from "../shared/traffic.js";

const deliveryLoop = park.loop;
const tick = 1 / 60,
  step = Number(process.argv[2] || 4);
const walls = allShaftWalls(park);
const LEN = deliveryLoop.length / TRUCK.count;
const fails = [];
let trips = 0,
  hard = 0,
  overlaps = 0,
  maxWait = 0;
for (const d of park.buildings) {
  const floor = d.first;
  for (let phase = 0; phase < LEN; phase += step) {
    const lifts = fakeLifts(park);
    const cart = cartJourney(park, [floor], lifts);
    const drives = truckFleet(deliveryLoop, phase);
    const run = (label) => {
      trips++;
      let still = 0;
      for (let n = 0; n < 300 / tick && cart.phase !== "parked"; n++) {
        const pose = cart.pose;
        trafficStep(drives, tick, null, {
          ...shuttleEnvelope(pose).footprint,
          y: pose.y,
        });
        for (const l of lifts.values()) l.step(tick);
        const boxes = drives
          .filter(
            (t) =>
              Math.abs(t.pose.x - pose.x) < 30 &&
              Math.abs(t.pose.z - pose.z) < 30,
          )
          .map(truckObstacle);
        const before = cart.pose;
        cart.step(tick, boxes.concat(walls));
        if (
          cart.pose === before ||
          (cart.pose.x === before.x &&
            cart.pose.z === before.z &&
            cart.pose.y === before.y)
        )
          still += tick;
        else {
          maxWait = Math.max(maxWait, still);
          still = 0;
        }
        if (boxes.some((b) => shuttleOverlaps(cart.pose, b))) overlaps++;
      }
      if (cart.phase !== "parked")
        fails.push(
          `${d.code} ${label} phase ${phase}: ${cart.phase} cart ${cart.pose.x.toFixed(2)},${cart.pose.z.toFixed(2)} trucks ${drives.map((t) => t.pose.x.toFixed(1) + "," + t.pose.z.toFixed(1) + "@" + t.speed.toFixed(1)).join(" | ")}`,
        );
    };
    cart.board();
    cart.select(floor);
    run("out");
    if (cart.phase === "parked") {
      cart.select(0);
      run("back");
    }
    hard += drives.reduce((a, t) => a + t.hardStops, 0);
  }
}
console.log({
  trips,
  failed: fails.length,
  overlapTicks: overlaps,
  truckEmergencyStops: hard,
  longestCartWaitSeconds: +maxWait.toFixed(1),
});
if (fails.length || overlaps) process.exitCode = 1;
fails.slice(0, 12).forEach((f) => console.log("  ", f));
