import manifest from "../package.json" with { type: "json" };

export function fillReleaseVersion(html) {
  return html.replaceAll("{{releaseVersion}}", () => manifest.version);
}
