import assert from "node:assert/strict";

export const penPoint = ({ tip, axis }, along) =>
  tip.map((value, i) => value + axis[i] * along);

const distance = (a, b) => Math.hypot(...a.map((n, i) => n - b[i]));

// Use the rendered pen transform and the actual bones, independent of the
// controller's requested path. Left and right pages face the visitor.
export function checkPenStroke(
  review,
  rested,
  dock,
  book,
  building,
  y,
  direction,
) {
  const status = direction === "entry" ? "Inside" : "Left";
  const pens = review.map(({ pose }) => pose.pen);
  const strokes = pens.filter((pen) => pen.contact);
  assert.ok(
    strokes.length >= 2,
    "The moving nib touched E115 over several frames",
  );
  const first = pens.indexOf(strokes[0]);
  const last = pens.indexOf(strokes.at(-1));
  assert.ok(
    pens
      .slice(0, first)
      .some((pen) => pen.grip === 1 && pen.tip[1] > dock[1] + 0.03),
    "Lifted clear of the holder",
  );
  assert.ok(
    pens
      .slice(last + 1)
      .some((pen) => pen.stage === "return" && pen.tip[1] > dock[1] + 0.03),
    "Raised the pen before returning it",
  );
  assert.ok(
    pens
      .slice(last + 1)
      .some((pen) => pen.grip === 0 && distance(pen.tip, dock) < 0.001),
    "Released the pen before standing",
  );
  let progress = 0;
  const gaps = [];
  for (const pen of strokes) {
    const [x, h, z] = pen.tip;
    assert.equal(pen.grip, 1);
    assert.equal(pen.stage, "mark");
    assert.ok(
      Math.abs(h - y - book.y - book.size[1]) < 0.0015,
      "Nib meets the page",
    );
    assert.ok(
      x < building.x + book.x && x > building.x + book.x - book.size[0] / 2,
    );
    assert.ok(Math.abs(z - building.z - book.z) < book.size[2] / 2);
    const mark = pen.marks.find((m) => m.status === status);
    assert.equal(mark?.pass, "FP-001");
    assert.equal(mark.progress, pen.progress);
    assert.ok(pen.progress >= progress);
    progress = pen.progress;
    const grip = penPoint(pen, book.pen.gripOffset);
    const fingers = [pen.index, pen.thumb].map((point) =>
      distance(point, grip),
    );
    assert.ok(
      fingers.every((gap) => gap < 0.035),
      "Index finger and thumb stay at the grip",
    );
    gaps.push(fingers);
  }
  assert.ok(
    strokes.at(-1).tip[0] - strokes[0].tip[0] > 0.025,
    "The stroke moved across the page",
  );
  assert.equal(rested.stage, "docked");
  assert.ok(distance(rested.tip, dock) < 0.001);
  assert.deepEqual(
    rested.marks,
    (direction === "entry" ? ["Inside"] : ["Inside", "Left"]).map((status) => ({
      pass: "FP-001",
      status,
      progress: 1,
    })),
  );
  return {
    start: strokes[0],
    end: strokes.at(-1),
    gaps,
    samples: strokes.length,
    marks: rested.marks,
  };
}
