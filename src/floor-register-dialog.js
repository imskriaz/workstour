const dateTime = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "medium",
});

const TITLE = "Floor entry register";

export function createFloorRegisterDialog(register, rest, notices) {
  const dialog = document.createElement("section");
  dialog.className = "floor-register";
  dialog.setAttribute("aria-label", TITLE);
  dialog.tabIndex = -1;
  dialog.setAttribute("aria-describedby", "floor-register-note");
  dialog.innerHTML = `
    <p id="floor-register-note">This training register records crossings during your current sign-in. The guard compares your account and practice purpose. Pass references do not grant access.</p>
    <p class="floor-register-empty">No crossings recorded.</p>
    <div class="floor-register-scroll" role="region" aria-label="Visit records" tabindex="0">
      <table aria-label="Floor register visits">
        <thead><tr>${[
          "Pass",
          "Visitor",
          "Floor",
          "Entry",
          "Exit",
          "Purpose",
          "Status",
          "Guard check",
        ]
          .map((heading) => `<th scope="col">${heading}</th>`)
          .join("")}</tr></thead>
        <tbody></tbody>
      </table>
    </div>
    <div class="register-marks" hidden>
      <strong></strong>
      <span>Entry <canvas width="288" height="72" role="img"></canvas></span>
      <span>Exit <canvas width="288" height="72" role="img"></canvas></span>
    </div>`;
  const empty = dialog.querySelector(".floor-register-empty"),
    scroll = dialog.querySelector(".floor-register-scroll"),
    table = dialog.querySelector("tbody");
  const marks = dialog.querySelector(".register-marks");
  const panels = marks.querySelectorAll("canvas");
  let displayed, view, unsubscribe;

  function clearMarks() {
    unsubscribe?.();
    unsubscribe = view = undefined;
    marks.hidden = true;
    marks.querySelector("strong").textContent = "";
    for (const panel of panels) {
      panel.getContext("2d").clearRect(0, 0, panel.width, panel.height);
      panel.removeAttribute("aria-label");
    }
  }

  function drawMarks() {
    const pass = register.rows(displayed).at(-1)?.pass;
    marks.hidden = !view || !pass;
    if (marks.hidden) return;
    marks.querySelector("strong").textContent = "Practice marks · " + pass;
    for (const [i, status] of ["Inside", "Left"].entries()) {
      const panel = panels[i];
      const state = view.draw(panel, pass, status);
      panel.setAttribute("aria-label", (i ? "Exit" : "Entry") + " · " + state);
    }
  }

  function update(floor) {
    const rows = register.rows(floor);
    empty.hidden = rows.length > 0;
    scroll.hidden = rows.length === 0;
    const entries = document.createDocumentFragment();
    for (const {
      pass,
      visitor,
      floor,
      entry,
      exit,
      purpose,
      status,
      checked,
    } of rows) {
      const row = entries.appendChild(document.createElement("tr"));
      const reference = row.appendChild(document.createElement("th"));
      reference.scope = "row";
      reference.textContent = pass;
      row.insertCell().textContent = visitor;
      row.insertCell().textContent = floor;
      for (const stamp of [entry, exit]) {
        const cell = row.insertCell();
        if (stamp) {
          const time = cell.appendChild(document.createElement("time"));
          time.dateTime = stamp;
          time.textContent = dateTime.format(new Date(stamp));
        } else cell.textContent = "—";
      }
      row.insertCell().textContent = purpose;
      row.insertCell().textContent = status;
      row.insertCell().textContent = checked
        ? "Account and purpose checked"
        : "No check recorded";
    }
    table.replaceChildren(entries);
    drawMarks();
  }

  const off = register.listen((floor) => {
    if (dialog.isConnected && displayed === floor) update(floor);
  });
  return {
    open(floor, ink) {
      if (dialog.isConnected) return;
      clearMarks();
      view = ink;
      unsubscribe = view?.listen(drawMarks);
      displayed = floor;
      update(floor);
      rest();
      notices.show(dialog, "Register", clearMarks);
      dialog.scrollTop = 0;
      scroll.scrollLeft = 0;
      dialog.focus({ preventScroll: true });
    },
    close() {
      if (dialog.isConnected) notices.close();
    },
    dispose() {
      if (dialog.isConnected) notices.close();
      off();
    },
  };
}
