// The visitor's own figure: what they chose, remembered in this browser, and
// the dialog where they choose it while watching the figure itself. The stage
// is loaded only when the dialog opens, so the sign-in page stays light.
import { AVATAR, CARDS, cleanAvatar } from "../core/identity.js";

const KEY = "tourfactory.avatar";
const $ = (selector) => document.querySelector(selector);
const colour = (tint) => "#" + tint.toString(16).padStart(6, "0");

// `onChange` hears a figure the visitor has confirmed; `onOpen` is told when
// the dialog is about to cover the view.
export function createFigure({ onChange = () => {}, onOpen = () => {} } = {}) {
  let figure = cleanAvatar();
  try {
    figure = cleanAvatar(JSON.parse(localStorage.getItem(KEY)));
  } catch {
    // No saved choice, or storage is unavailable: the default figure.
  }
  const dialog = $("#figure-dialog"),
    stage = $("#figure-stage"),
    note = $("#figure-note"),
    walk = $("#figure-walk");
  let draft = figure,
    preview = null,
    visit = 0,
    // The card and ribbon are the park's to issue; they are shown, not chosen.
    issued = CARDS.visitor;
  function issue(card) {
    issued = card ?? CARDS.visitor;
    dialog.querySelector(".id-chip").style.background = issued.colour;
    $("#figure-issued").textContent = issued.label;
  }
  issue();

  const choices = [
    ["body", AVATAR.bodies, (i) => i],
    ["headwear", AVATAR.headwearNames, (i) => AVATAR.headwear[i]],
    ["colour", AVATAR.colours, (i) => i],
  ];
  for (const [key, labels, value] of choices)
    labels.forEach((label, i) => {
      const item = document.createElement("label"),
        input = document.createElement("input");
      input.type = "radio";
      input.name = "figure-" + key;
      input.value = value(i);
      input.onchange = () => {
        draft = cleanAvatar({ ...draft, [key]: input.value });
        preview?.set(draft);
      };
      item.append(input);
      if (key === "colour") {
        const swatch = document.createElement("span");
        swatch.className = "swatch";
        swatch.style.background = colour(AVATAR.tints[i]);
        item.append(swatch);
      }
      item.append(label);
      $("#figure-" + key).append(item);
    });

  function setWalking(on) {
    walk.setAttribute("aria-pressed", String(on));
    walk.textContent = on ? "Stand" : "Walk";
    preview?.walk(on);
  }
  walk.onclick = () => setWalking(walk.getAttribute("aria-pressed") !== "true");
  $("#figure-left").onclick = () => preview?.turn(-1);
  $("#figure-right").onclick = () => preview?.turn(1);
  $("#figure-cancel").onclick = () => dialog.close("cancel");

  async function open() {
    if (dialog.open) return;
    onOpen();
    draft = figure;
    for (const [key] of choices)
      for (const input of dialog.querySelectorAll(
        `input[name="figure-${key}"]`,
      ))
        input.checked = input.value === String(draft[key]);
    setWalking(false);
    note.textContent = "Bringing your figure in…";
    dialog.returnValue = "";
    dialog.showModal();
    const mine = ++visit;
    try {
      const { figurePreview } = await import("./figure-preview.js");
      // Closed, or closed and opened again, while the stage was loading.
      if (!dialog.open || mine !== visit) return;
      preview = figurePreview(stage, draft, issued.colour);
      note.textContent =
        "Drag the figure, or use the turn buttons, to see every side.";
    } catch (error) {
      console.warn("The figure stage could not start", error);
      note.textContent =
        "The live view could not start on this device. Your choices still apply.";
    }
  }
  // Only "Use this figure" keeps the choice; Cancel and Escape leave it as it was.
  dialog.addEventListener("close", () => {
    preview?.dispose();
    preview = null;
    if (dialog.returnValue !== "use") return;
    figure = draft;
    try {
      localStorage.setItem(KEY, JSON.stringify(figure));
    } catch {
      // The choice still holds for this visit.
    }
    onChange(figure);
  });

  return { avatar: () => figure, open, issue };
}
