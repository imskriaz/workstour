import "./practice-pass.css";

const $ = (selector) => document.querySelector(selector);
const issueDate = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" });

export function createPracticePass({ rest }) {
  const button = $("#practice-pass"),
    dialog = $("#practice-pass-dialog"),
    title = $("#practice-pass-title"),
    details = $("#practice-pass-details"),
    id = $("#practice-pass-id"),
    visitor = $("#practice-pass-visitor"),
    date = $("#practice-pass-date"),
    floor = $("#practice-pass-floor"),
    guide = $("#practice-pass-guide"),
    briefing = $("#practice-pass-briefing"),
    rules = $("#practice-pass-rules");

  function open(readBriefing = false) {
    if (button.hidden || dialog.open) return;
    if (readBriefing) details.before(briefing);
    else details.after(briefing);
    rest();
    dialog.showModal();
    dialog.scrollTop = 0;
    title.focus({ preventScroll: true });
  }

  button.addEventListener("click", () => open());
  return {
    update(state, { readBriefing = false } = {}) {
      const pass = state?.pass;
      button.hidden = !pass;
      if (!pass && dialog.open) dialog.close();
      id.textContent = pass?.id ?? "";
      visitor.textContent = pass?.visitor ?? "";
      date.dateTime = pass?.issuedAt ?? "";
      date.textContent = pass ? issueDate.format(new Date(pass.issuedAt)) : "";
      floor.textContent = pass ? `${pass.floor} · ${pass.destination}` : "";
      guide.textContent = pass?.guide ?? "";

      const instructions = pass
        ? state.records.find(({ id }) => id === "briefing")?.data.rules
        : null;
      briefing.hidden = !instructions?.length;
      rules.replaceChildren(
        ...(instructions ?? []).map((instruction) => {
          const line = document.createElement("li");
          line.textContent = instruction;
          return line;
        }),
      );
      if (readBriefing && !briefing.hidden) open(true);
    },
  };
}
