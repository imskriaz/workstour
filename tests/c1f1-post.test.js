import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Scene, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DOOR_READER, READER, TAP } from "../core/door-reader.js";
import { doorPostBox } from "../core/door-post.js";
import { statusInventory } from "../server/status-inventory.js";
import { siteOf } from "../shared/site.js";
import { campusWorld } from "../src/campus-world.js";
import { createCardTap } from "../src/card-reader.js";
import { DOOR_GUARD } from "../src/guard-station.js";
import { installations } from "../src/status-installations.js";
import { canvas } from "./kit.js";

const fixtures = {
  "Guard desk and stool at the floor entrance": [901, 902],
  "Floor entry register": [903],
  "Two-way radio handset": [904],
  "Hand-held metal detector, floor": [905],
  "Torch and whistle": [906, 907],
  "Emergency exit key box": [908],
  "Floor entry and exit log": [909],
  "Material movement gate pass, floor copy": [910],
  "Exit and aisle check sheet": [911],
  "Incident note": [912],
};
const fields = {
  909: /ID checked.*Time in.*Time out/,
  910: /Quantity.*Authorised by/,
  911: /Unlocked.*Clear.*Opens from inside/,
  912: /What happened.*Who was told/,
};

test("C1F1 security groups resolve to the registered pieces at the receiving door", async (t) => {
  const standard = JSON.parse(
    readFileSync(
      new URL("../docs/campus-register/site-standard.json", import.meta.url),
      "utf8",
    ),
  ).sections.find((s) => s.id === "floor-security");
  const { inventory } = await statusInventory(process.cwd());
  const floor = inventory.campuses
    .flatMap((c) => c.floors)
    .find((f) => f.code === "C1F1");
  const groups = floor.objects.filter((o) =>
    o.id.startsWith("C1F1-floor-security-"),
  );
  assert.equal(groups.length, 12);
  canvas(t, () => {});
  t.mock.method(GLTFLoader.prototype, "loadAsync", async () => ({
    scene: new Scene(),
  }));
  const scene = new Scene();
  const world = campusWorld(scene, siteOf("spinning"), [], {
    trucks: false,
    door: (r) => r,
  });
  t.after(() => world.dispose());
  world.root.updateMatrixWorld(true);
  const door = world.doors.get(Number(floor.id));
  const { d, y, reader } = door;
  const guard = world.floorGuard;
  guard.step(1 / 60, reader.userData.stand, false);
  const categories = {
    machine: standard.machines,
    equipment: standard.equipment,
    role: standard.people,
    record: standard.records.map((name) => ({ name, count: 1 })),
  };
  for (const [category, entries] of Object.entries(categories))
    for (const { name, role, count } of entries) {
      const title = name ?? role;
      await t.test(title, () => {
        const group = groups.find((o) => o.title === title);
        assert.equal(group.category, category);
        assert.equal(group.count, count);
        assert.equal(group.section, standard.name);
        const models = installations(group, floor);
        assert.equal(models.length, 1);
        const [model] = models;
        if (category === "role") {
          assert.equal(group.target, "door-guard");
          assert.equal(model.pieces.length, 1);
          assert.equal(model.pieces[0].name, role);
          assert.ok(world.people.includes(guard.group));
          assert.equal(guard.group.userData.contact.floor, door.f.id);
          assert.equal(guard.state().code, floor.code);
          assert.equal(guard.state().x, d.x + DOOR_GUARD.post.x);
          assert.equal(guard.state().z, d.z + DOOR_GUARD.post.z);
          assert.deepEqual(
            guard.state().log.map((r) => r.granted),
            [false, true],
          );
          return;
        }
        if (title === "Door access card reader") {
          assert.equal(group.target, "door-reader");
          assert.deepEqual(model, {
            doorReader: true,
            code: "C1F1 · Reader (design)",
          });
          assert.ok(world.targets.includes(reader.userData.body));
          assert.equal(reader.userData.body.userData.use(), door);
          assert.deepEqual(reader.getWorldPosition(new Vector3()).toArray(), [
            d.x + DOOR_READER.x,
            y + READER.mount,
            d.z + DOOR_READER.z,
          ]);
          const tap = createCardTap(scene, 0);
          try {
            for (const grant of [false, true]) {
              assert.ok(
                tap.start(
                  reader,
                  () => new Vector3(),
                  grant,
                  (answer) => guard.checked(door, answer),
                ),
              );
              tap.update(TAP.out + TAP.hold + TAP.back);
              assert.equal(
                reader.userData.state,
                grant ? "granted" : "refused",
              );
              assert.equal(guard.state().turningAway, !grant);
            }
          } finally {
            tap.dispose();
          }
          return;
        }
        assert.equal(group.target, "panel");
        assert.deepEqual(
          model.pieces.map((p) => p.code),
          fixtures[title].map((n) => "C1F1E" + n),
        );
        for (const piece of model.pieces) {
          const mesh = world.targets.find((o) => o.name === piece.code);
          const { subject } = mesh.userData.use();
          assert.equal(subject.registeredAs, title);
          assert.equal(subject.floor, door.f.id);
          assert.equal(subject.code, piece.code);
          assert.equal(subject.use, piece.note);
          assert.deepEqual(mesh.getWorldPosition(new Vector3()).toArray(), [
            d.x + piece.x,
            y + piece.y,
            d.z + piece.z,
          ]);
          const n = Number(piece.code.split("E")[1]);
          if (n <= 902)
            assert.ok(
              world.boxes.some(
                (box) =>
                  JSON.stringify(box) ===
                  JSON.stringify(doorPostBox(piece, door)),
              ),
            );
          else if (n === 908) assert.equal(piece.mount, "wall");
          else assert.equal(piece.on, "desk");
          if (category === "record")
            assert.match(
              [subject.page.heading, ...subject.page.lines].join(" "),
              fields[n],
            );
        }
      });
    }
});
