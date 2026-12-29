// The strip at the top of the status tab: what is true at this moment. The
// server reads it from the project itself (server/status-live.js), so it is
// right even while the written record is catching up.
import { element, openStatusDetail } from "./status-detail.js";
import { relativeTime } from "./status-figures.js";

const DAY = 86_400_000;

function fact(name, value, { tone, at, focusKey, onClick } = {}) {
  const item = element(
    onClick ? "button" : "div",
    "ov-now-fact" + (tone ? ` ov-now-${tone}` : ""),
  );
  if (onClick) {
    item.type = "button";
    item.dataset.ovFocus = focusKey;
    item.setAttribute("aria-haspopup", "dialog");
    item.addEventListener("click", onClick);
  }
  if (at) item.title = new Date(at).toLocaleString();
  item.append(
    element("span", "ov-now-name", name),
    element("span", "ov-now-value", value),
  );
  return item;
}

export function buildNow(snapshot, root) {
  const live = snapshot?.live;
  if (!live) return null;
  const strip = element("section", "ov-now");
  strip.setAttribute("aria-label", "Right now");
  const { runs, running, active = running ? [running] : [] } = live.checks;
  const recent = runs.filter(
    (r) => !r.passed || Date.now() - Date.parse(r.at) < DAY,
  );
  const failed = recent.filter((r) => !r.passed);

  strip.append(
    fact("Project files changed", relativeTime(live.workAt), {
      at: live.workAt,
    }),
    fact(
      "Record written",
      relativeTime(live.recordAt) + (live.behind ? ", behind the work" : ""),
      { at: live.recordAt, tone: live.behind ? "warn" : null },
    ),
  );
  if (live.published)
    strip.append(
      fact(
        "Last published",
        `${relativeTime(live.published.at)}: ${live.published.subject}`,
        { at: live.published.at },
      ),
    );
  if (live.buildAt)
    strip.append(
      fact("This site's build", relativeTime(live.buildAt), {
        at: live.buildAt,
      }),
    );
  if (running || recent.length)
    strip.append(
      fact(
        "Browser checks",
        [
          active.length
            ? "running " + active.map((r) => r.name).join(", ")
            : "",
          recent.length &&
            `${recent.length - failed.length} passed, ${failed.length} failed`,
        ]
          .filter(Boolean)
          .join("; "),
        {
          tone: failed.length ? "warn" : null,
          focusKey: "now-checks",
          onClick: () =>
            openStatusDetail({
              kind: "checks",
              title: "Browser checks",
              rows: [
                ...active.map((r) => [
                  r.name,
                  `Running, started ${relativeTime(r.at)}`,
                ]),
                ...recent.map((r) => [
                  r.name,
                  `${r.passed ? "Passed" : "Failed"} ${relativeTime(r.at)}, took ${r.seconds} s`,
                ]),
              ],
              description:
                "Passes from the last 24 hours and any failures still awaiting a passing run.",
              returnTo: () =>
                root().querySelector('[data-ov-focus="now-checks"]'),
            }),
        },
      ),
    );
  return strip;
}
