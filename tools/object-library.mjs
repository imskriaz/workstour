// Stream a portable snapshot from exactly the source used by the status board.
// node tools/object-library.mjs > test-results/object-library.json
import { objectLibrary } from "../core/object-library.js";
import { objectKinds } from "../core/object-kinds.js";
import { statusInventory } from "../server/status-inventory.js";
import { fileURLToPath } from "node:url";

const { inventory, revision, errors } = await statusInventory(
  fileURLToPath(new URL("../", import.meta.url)),
);
if (errors.length) throw Error(errors.join("\n"));
const { entries, types } = objectLibrary(inventory);
console.log(
  JSON.stringify({
    revision,
    models: objectKinds.all(),
    types: Object.fromEntries(types),
    entries: Object.fromEntries(entries),
  }),
);
