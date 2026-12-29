// The liaison office's guide offer is session-local. A guide is assigned only
// after the visitor accepts the offer, and every destination still goes
// through the visitor's own grants and route checks.
const GUIDE_ROLE = "Campus liaison guide";

export function campusGuideFor(campus) {
  if (!campus?.slug && !campus?.id) return null;
  const slug = String(campus.slug ?? campus.id);
  return Object.freeze({
    id: `GUIDE-${slug.toUpperCase().replace(/[^A-Z0-9]+/g, "-")}`,
    role: GUIDE_ROLE,
    campus: slug,
    name: `${campus.name ?? slug} liaison guide`,
    office: "Liaison office",
  });
}

export function createCampusGuide({
  campus,
  hasGuide = false,
  canVisit = () => false,
  onChange,
} = {}) {
  let guide = campusGuideFor(campus);
  let decision = null,
    destination = null,
    following = false,
    riding = false;
  const state = () =>
    Object.freeze({
      offer: Boolean(guide),
      guide: decision === "accepted" ? guide : null,
      guideDecision: decision,
      destination,
      following,
      riding,
    });
  const changed = (event, message) => {
    const next = state();
    onChange?.(event, next);
    return { changed: true, blocked: false, event, message, state: next };
  };
  const blocked = (message, event = "guide:blocked") => ({
    changed: false,
    blocked: true,
    event,
    message,
    state: state(),
  });
  function offer() {
    if (!guide) return blocked("This campus has no liaison office.");
    if (decision) return blocked("The guide offer was already answered.");
    if (!hasGuide)
      return blocked(
        "The Campus Guide add-on is required.",
        "guide:purchase-needed",
      );
    decision = "pending";
    return changed(
      "guide:offered",
      `${guide.name} is available at the liaison office.`,
    );
  }
  function accept() {
    if (decision !== "pending")
      return blocked("Ask the liaison office for a guide first.");
    decision = "accepted";
    following = true;
    return changed(
      "guide:follow-started",
      `${guide.name} will accompany this visit.`,
    );
  }
  function decline() {
    if (decision !== "pending")
      return blocked("There is no guide offer waiting.");
    decision = "declined";
    return changed("guide:declined", "You can continue without an escort.");
  }
  function ask(destinationId) {
    if (decision !== "accepted")
      return blocked("Accept a guide before asking for a destination.");
    if (!canVisit(destinationId))
      return blocked("That destination is not on this visitor's pass.");
    destination = destinationId;
    following = true;
    return changed(
      "guide:destination-requested",
      `${guide.name} is taking you to ${destinationId}.`,
    );
  }
  function board() {
    if (decision !== "accepted")
      return blocked("A guide is not accompanying this visit.");
    riding = true;
    return changed("guide:ride-boarded", `${guide.name} is riding with you.`);
  }
  function leave() {
    if (!riding) return blocked("The guide is not riding in the cart.");
    riding = false;
    return changed("guide:ride-left", `${guide.name} left the cart with you.`);
  }
  function arrived() {
    if (!destination) return blocked("Choose a destination first.");
    following = false;
    return changed("guide:arrived", `${guide.name} arrived at ${destination}.`);
  }
  function setCampus(nextCampus) {
    const next = campusGuideFor(nextCampus);
    if (!next || next.id === guide?.id) return state();
    guide = next;
    decision = null;
    destination = null;
    following = false;
    riding = false;
    return changed("guide:campus-changed", `${guide.name} is available.`).state;
  }
  return Object.freeze({
    state,
    offer,
    accept,
    decline,
    ask,
    board,
    leave,
    arrived,
    setCampus,
  });
}
