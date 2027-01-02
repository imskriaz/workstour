// Builds and serves the park for the photographer, apart from the park in
// service: its own client in test-results/photo-client, its own data and its
// own port. The client is the park's own source with one addition made while
// building: the engine hands its camera to `window.darkroom`, so a photo can
// be taken from a tripod or a drone instead of the visitor's eyes. Nothing in
// src/ is changed, and no machine, person, light or material differs.
import { spawn } from "node:child_process";
import { build } from "vite";

export const PORT = process.env.PARK_PHOTO_PORT || "4197";
export const origin = "http://127.0.0.1:" + PORT;
const CLIENT = "test-results/photo-client";

// What is changed on the way through the bundler. Each text must be there
// exactly once, so a change in the engine stops the build by name.
const EDITS = {
  "/src/engine.js": [
    [
      "\n    renderer.render(scene, cam);\n",
      "\n    globalThis.darkroom?.frame?.({ scene, cam, renderer, p, sector, world, body, sun, hub });\n    renderer.render(scene, cam);\n",
    ],
  ],
  "/src/campus-world.js": [
    // From the air every building keeps the detail it has close by.
    [
      "group.visible = dist < (shell ? 45 : 211);",
      "group.visible = dist < (globalThis.darkroom?.detail ?? (shell ? 45 : 211));",
    ],
  ],
};

const darkroom = {
  name: "darkroom",
  enforce: "pre",
  transform(code, id) {
    const path = Object.keys(EDITS).find((file) =>
      id.replaceAll("\\", "/").endsWith(file),
    );
    if (!path) return;
    let text = code.replaceAll("\r\n", "\n");
    for (const [from, to] of EDITS[path]) {
      if (text.split(from).length !== 2)
        throw Error(`Photo build: expected once in ${path}: ${from.trim()}`);
      text = text.replace(from, () => to);
    }
    return { code: text, map: null };
  },
};

export async function servePark({ rebuild = true } = {}) {
  if (rebuild)
    await build({
      mode: "audit",
      logLevel: "error",
      plugins: [darkroom],
      build: { outDir: CLIENT, emptyOutDir: true },
    });
  const server = spawn(process.execPath, ["server/start.js"], {
    stdio: ["ignore", "ignore", "inherit"],
    env: {
      ...process.env,
      PORT,
      PARK_FILES: CLIENT,
      PARK_DATABASE_URL: "memory",
      // Never read the park's own settings file: no wallet is on this server.
      PARK_ENV_FILE: "",
      // The park's own picture settings at their highest.
      PARK_RENDER_QUALITY: "high",
      PARK_RENDER_MAX_PIXEL_RATIO: "2",
      PARK_RENDER_MIN_PIXEL_RATIO: "2",
      PARK_RENDER_SHADOW_MAP: "4096",
      PARK_RENDER_VIEW_DISTANCE: "900",
    },
  });
  // A minute and a half: a busy computer takes long over the first start.
  for (let i = 0; i < 360 && server.exitCode === null; i++) {
    const up = await fetch(origin + "/api/health").catch(() => null);
    if (up?.ok) return () => server.kill();
    await new Promise((done) => setTimeout(done, 250));
  }
  server.kill();
  throw Error("The photo server did not start on port " + PORT);
}
