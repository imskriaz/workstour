import { createInterior } from "./machines.js";
import { stepCuttingState } from "./cutting-state.js";
import { DIVISIONS, H } from "../shared/campus.js";
export class FloorSector {
  constructor(scene, grants, sound, fetchFloor, createPeople) {
    this.scene = scene;
    this.grants = grants;
    this.sound = sound;
    this.fetchFloor = fetchFloor;
    this.createPeople = createPeople;
    this.active = null;
    this.saved = new Map();
    this.seq = 0;
    this.request = null;
    this.disposed = false;
  }
  async load(f) {
    if (this.disposed || !this.grants.includes(f.id)) return false;
    if (this.active?.f.id === f.id) return true;
    if (this.request?.id === f.id) return this.request.promise;
    const seq = ++this.seq;
    const promise = (async () => {
      const detail = await this.fetchFloor(f.id);
      if (seq !== this.seq || this.disposed) return false;
      const d = DIVISIONS[f.division - 1],
        y = f.level * H;
      const record = this.saved.get(f.id);
      const seconds = record ? (performance.now() - record.at) / 1000 : 0;
      const saved = record
        ? {
            states: record.states.map((s, i) => {
              if (record.keys) {
                const state = { ...s };
                stepCuttingState(state, seconds);
                return state;
              }
              if (s.sample) {
                const progress = Math.min(
                  1,
                  (s.sampleProgress || 0) + seconds * 0.33,
                );
                const completed = progress === 1 && s.sampleProgress < 1;
                return {
                  ...s,
                  sampleProgress: progress,
                  phase: progress,
                  count: s.count + (completed ? 1 : 0),
                  feedback:
                    progress === 1 ? "Sample record complete" : s.feedback,
                };
              }
              if (!s.poweredCycle && s.running) {
                const remaining = Math.max(0, s.seamTime - seconds);
                return {
                  ...s,
                  running: remaining > 0,
                  pauseMenu: remaining > 0 && s.pauseMenu,
                  seamTime: remaining,
                  count: s.count + (remaining ? 0 : 1),
                  phase: (s.phase + Math.min(seconds, s.seamTime) * 2) % 1,
                  feedback: remaining
                    ? s.feedback
                    : f.template === 43
                      ? "Cycle complete"
                      : "Seam complete",
                };
              }
              const phase =
                s.phase +
                (s.running ? seconds * (s.rate ?? 0.22 + (i % 5) * 0.07) : 0);
              return {
                ...s,
                phase: phase % 1,
                count: s.count + Math.floor(phase),
              };
            }),
          }
        : null;
      if (saved && record.keys)
        saved.byKey = Object.fromEntries(
          record.keys.map((key, i) => [key, saved.states[i]]),
        );
      const inner = await createInterior(detail, {
        saved,
        isCurrent: () => seq === this.seq && !this.disposed,
        onSound: (k, x, ly, z) => this.sound.ping(k, d.x + x, y + ly, d.z + z),
      });
      if (!inner || seq !== this.seq || this.disposed) {
        inner?.dispose();
        return false;
      }
      inner.group.position.set(d.x, y, d.z);
      inner.group.traverse((object) => object.layers.enable(1));
      inner.group.visible = false;
      const fixed = inner.boxes.map((b) => ({
        x0: b.x0 + d.x,
        x1: b.x1 + d.x,
        y0: b.y0 + y,
        y1: b.y1 + y,
        z0: b.z0 + d.z,
        z1: b.z1 + d.z,
      }));
      // Both pointer planning and physical movement must see the same live thresholds.
      if (inner.roomDoors)
        Object.defineProperty(inner, "worldBoxes", {
          get: () => fixed.concat(inner.roomDoors.blocks()),
        });
      else inner.worldBoxes = fixed;
      let people;
      try {
        people = this.createPeople?.(
          inner.group,
          detail,
          inner.stations,
          inner.boxes,
        );
      } catch (error) {
        inner.dispose();
        throw error;
      }
      this.drop();
      this.scene.add(inner.group);
      this.active = { f, d, inner, people };
      return true;
    })();
    this.request = { id: f.id, promise };
    try {
      return await promise;
    } finally {
      if (this.request?.promise === promise) this.request = null;
    }
  }
  drop() {
    if (!this.active) return;
    const { inner, f, people } = this.active;
    this.saved.set(f.id, { ...inner.snapshot(), at: performance.now() });
    people?.dispose();
    inner.dispose();
    this.active = null;
  }
  dispose() {
    this.disposed = true;
    this.seq++;
    this.drop();
    this.saved.clear();
  }
}
