import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import manifest from "./package.json" with { type: "json" };
import { fillReleaseVersion } from "./tools/release-version.mjs";

// Authoritative server modules are outside the client import graph. Only dist is served.
export default defineConfig({
  plugins: [
    { name: "release-version", transformIndexHtml: fillReleaseVersion },
    {
      // The app's offline copy is named after everything in this build, so any
      // change to it starts a fresh one.
      name: "service-worker",
      apply: "build",
      generateBundle(options, bundle) {
        const release = createHash("sha256")
          .update([manifest.version, ...Object.keys(bundle).sort()].join("\n"))
          .digest("hex")
          .slice(0, 12);
        this.emitFile({
          type: "asset",
          fileName: "sw.js",
          source: readFileSync("src/service-worker.js", "utf8").replace(
            "{{release}}",
            release,
          ),
        });
      },
    },
    {
      name: "installed-map-stations",
      resolveId(id) {
        if (id === "virtual:map-stations") return "\0" + id;
      },
      async load(id) {
        if (id !== "\0virtual:map-stations") return;
        const { mapStationData } = await import("./tools/map-stations.mjs");
        return "export default " + JSON.stringify(mapStationData());
      },
    },
  ],
  build: {
    rollupOptions: {
      // Independent entry points keep the 3D renderer out of the status page.
      input: {
        main: "index.html",
        admin: "admin.html",
        status: "status.html",
        library: "library.html",
        people: "people.html",
      },
      output: {
        manualChunks(id) {
          if (id.includes("/node_modules/three/")) return "three-renderer";
        },
      },
    },
  },
});
