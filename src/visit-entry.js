import { CAMPUSES, linkCode } from "../shared/campus.js";
import { siteOf } from "../shared/site.js";

// The park is one canvas: a visit starts at the visitor centre, or where the
// visitor last stood (request 219), and a car moves it in this page. The
// address never chooses a campus; only the audit build reads one, to seed its
// fixtures and to resume a test visit it reloaded.
export function visitEntry(search, auditEntry) {
  const query = new URLSearchParams(search),
    requestedCampus = auditEntry ? query.get("campus") : null,
    continuing =
      auditEntry &&
      query.get("visit") === "continue" &&
      CAMPUSES.some((campus) => campus.slug === requestedCampus),
    preview = query.get("view"),
    selectedCampus =
      CAMPUSES.find((campus) => campus.slug === requestedCampus) ||
      CAMPUSES.find((campus) => campus.arrival),
    fixtureEntry = auditEntry && selectedCampus.slug === requestedCampus,
    entrance = siteOf(selectedCampus.slug),
    linkedFloor =
      auditEntry &&
      entrance.floors.find(
        (floor) =>
          floor.code === linkCode(query.get("floor"), selectedCampus.id),
      );
  return { query, continuing, preview, fixtureEntry, entrance, linkedFloor };
}
