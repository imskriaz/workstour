// Catches what the formatter and tests do not: names that are never used and
// names that do not exist. The globals each folder may use follow the code
// rule: core and shared must run in the browser, on the server and in tests,
// so they get only what all three provide.
import js from "@eslint/js";
import globals from "globals";

const unused = [
  "error",
  {
    args: "after-used",
    argsIgnorePattern: "^_",
    caughtErrors: "none",
    // { claims, ...rest } is how a field is left out on purpose.
    ignoreRestSiblings: true,
  },
];

export default [
  {
    ignores: [
      "dist/",
      "output/",
      "dist-audit/",
      "dist-dev/",
      "dist-check/",
      "website-dist/",
      "test-results/",
      "docs/",
      "node_modules/",
    ],
  },
  js.configs.recommended,
  {
    languageOptions: { ecmaVersion: "latest", sourceType: "module" },
    rules: {
      "no-unused-vars": unused,
      "no-empty": ["error", { allowEmptyCatch: true }],
      // Line breaks are the formatter's business.
      "no-unexpected-multiline": "off",
    },
  },
  {
    files: ["core/**", "shared/**"],
    languageOptions: { globals: globals["shared-node-browser"] },
  },
  {
    files: ["src/**", "website/**", "tools/*-probe.js", "tools/panel-check.js"],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ["server/**", "tests/**", "tools/**", "assets/**", "*.js"],
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.browser,
        // Probes an audit loads into its page before calling them.
        SectorProbe: "readonly",
        CirculationProbe: "readonly",
        StaffProbe: "readonly",
        StationProbe: "readonly",
      },
    },
  },
];
