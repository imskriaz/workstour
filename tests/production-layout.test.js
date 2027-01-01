import { test } from "node:test";
import assert from "node:assert/strict";
import { Object3D } from "three";
import { floorDetail } from "../server/floors.js";
import { stationSpec } from "../shared/station-forms.js";
import { stationOrder } from "../shared/floor-flow.js";
import { FORMS } from "../src/machines.js";
import { stationLayout } from "../src/station-layout.js";
import { initialState } from "../src/safety.js";

test("every operating route covers its floor, fits the actual equipment envelopes and leaves the aisle clear", () => {
  for (let id = 1; id <= 64; id++) {
    const f = floorDetail(id);
    assert.deepEqual(
      stationOrder(id).sort((a, b) => a - b),
      f.equipment.map((_, i) => i),
      f.code,
    );
    const sizes = f.equipment.map((title, i) => {
      const spec = stationSpec(f, i);
      const parts = {
        floor: f,
        spec,
        envelope(width, height, depth, opts = {}) {
          parts.bounds = { width, height, depth, ...opts };
        },
      };
      const probe = new Proxy(parts, {
        get: (obj, k) => (k in obj ? obj[k] : () => {}),
      });
      parts.moving = (x, y, z, update, build) => {
        const o = new Object3D();
        o.position.set(x, y, z);
        build(probe);
        for (const time of [0, 0.23, 0.51, 1.37]) {
          update(o, time * 2 * Math.PI, time, {
            ...initialState(),
            sampleProgress: time % 1,
          });
          o.updateMatrix();
          assert.ok(
            o.matrix.elements.every(Number.isFinite),
            f.code + " " + title,
          );
        }
        return o;
      };
      const model = FORMS[spec.key],
        [build, ...args] = Array.isArray(model) ? model : [model];
      build(probe, args);
      assert.ok(parts.bounds?.width > 0, f.code + " " + title);
      return parts.bounds;
    });
    const placed = stationLayout(f, sizes);
    for (const [i, p] of placed.entries()) {
      const a = sizes[p.source],
        x = p.x + (a.x || 0),
        z = p.z + (a.z || 0);
      assert.ok(
        Math.abs(x) - a.width / 2 >= 2.18,
        f.code + " aisle at " + p.title,
      );
      for (const q of placed.slice(0, i)) {
        const b = sizes[q.source];
        assert.ok(
          Math.abs(x - q.x - (b.x || 0)) >= (a.width + b.width) / 2 ||
            Math.abs(z - q.z - (b.z || 0)) >= (a.depth + b.depth) / 2,
          f.code + " overlap " + p.id + " and " + q.id,
        );
      }
    }
    assert.equal(placed.filter((p) => !p.repeat).length, f.equipment.length);
  }
});
