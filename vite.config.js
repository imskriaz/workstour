import { defineConfig } from "vite";
import { fillReleaseVersion } from "./tools/release-version.mjs";

// Authoritative server modules are outside the client import graph. Only dist is served.
export default defineConfig({
  plugins: [
    { name: "release-version", transformIndexHtml: fillReleaseVersion },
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
