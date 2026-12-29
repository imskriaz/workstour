import { node } from "./map-controls.js";
import { sectionRegisters } from "./section-register.js";

export function mapRegister(content, catalogue, selection, showPlan) {
  const cache = new Map();
  let request;
  function load() {
    const { campus, floor, allowed } = selection();
    if (!floor?.section || !allowed) return;
    const slot = content.querySelector("[data-section]");
    if (!slot) return;
    const slug = campus.slug,
      selected = floor;
    const show = (records) => {
      const rec = records.get(selected.id);
      if (rec?.address !== selected.address || !rec?.register)
        throw Error("Incomplete section");
      // A shared floor lists each of its sections, from the door back.
      slot.replaceChildren(...sectionRegisters(rec, { folded: true }));
      if (selection().allowed) showPlan(rec);
    };
    const fail = () => {
      const retry = node("button", "Retry register");
      retry.type = "button";
      retry.onclick = load;
      slot.replaceChildren(node("p", "Section register unavailable."), retry);
    };
    if (cache.has(slug)) {
      try {
        show(cache.get(slug));
        return;
      } catch {
        cache.delete(slug);
      }
    }
    request?.abort();
    const current = new AbortController();
    request = current;
    slot.textContent = "Loading section register…";
    catalogue(
      slug,
      AbortSignal.any([current.signal, AbortSignal.timeout(10000)]),
    )
      .then((data) => {
        if (current.signal.aborted || selection().floor !== selected) return;
        if (data.slug !== slug) throw Error("Unexpected campus");
        const records = new Map(
          data.buildings.flatMap((b) => b.floors.map((f) => [f.id, f])),
        );
        show(records);
        cache.set(slug, records);
      })
      .catch(() => {
        if (!current.signal.aborted && selection().floor === selected) fail();
      })
      .finally(() => {
        if (request === current) request = undefined;
      });
  }
  return { load, abort: () => request?.abort() };
}
