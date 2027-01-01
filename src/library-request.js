// Compact reusable "+ Request" button & native <dialog> modal so visitors can
// propose a new formula, tool, object, product, floor, building, campus,
// process, lesson or doc from any listing without cluttering the page.
// Submissions route straight to POST /api/feedback (Admin Inbox + Bell + MCP hook).
import { readSavedCommenter, saveCommenter } from "./commenter-store.js";

const REQUEST_TYPES = [
  ["formula", "Formula / calculator"],
  ["tool", "Interactive tool / workbench"],
  ["object", "Machine / equipment / role / record"],
  ["product", "Reference product / model"],
  ["floor", "Floor / section"],
  ["building", "Building"],
  ["campus", "Campus"],
  ["process", "Process flow"],
  ["lesson", "Academic lesson"],
  ["doc", "Documentation page"],
];

let dialogEl = null;
let dialogApi = null;
let accessPromise = null;

function fetchSignedIn() {
  if (!accessPromise) {
    accessPromise = fetch("/api/me/access", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => Boolean(d?.signedIn || d?.isAdmin))
      .catch(() => false);
  }
  return accessPromise;
}

function ensureDialog() {
  if (dialogEl && dialogApi) return dialogApi;
  dialogEl = document.createElement("dialog");
  dialogEl.className = "lib-req-dialog";
  dialogEl.setAttribute("aria-labelledby", "lib-req-title");

  const form = document.createElement("form");
  form.className = "lib-req-form";

  const head = document.createElement("div");
  head.className = "lib-req-head";
  const title = document.createElement("h2");
  title.id = "lib-req-title";
  title.textContent = "Submit new request";
  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "lib-req-close";
  closeBtn.setAttribute("aria-label", "Close");
  closeBtn.textContent = "×";
  head.append(title, closeBtn);

  const typeSel = document.createElement("select");
  typeSel.name = "reqType";
  typeSel.className = "lib-req-input";
  for (const [val, label] of REQUEST_TYPES) {
    const o = document.createElement("option");
    o.value = val;
    o.textContent = label;
    typeSel.append(o);
  }
  const typeWrap = document.createElement("label");
  typeWrap.className = "lib-req-field";
  typeWrap.append(
    Object.assign(document.createElement("span"), { textContent: "Type" }),
    typeSel,
  );

  const nameIn = document.createElement("input");
  nameIn.type = "text";
  nameIn.required = true;
  nameIn.maxLength = 120;
  nameIn.placeholder = "e.g. Ring frame TPI calculator or Carding room floor";
  nameIn.className = "lib-req-input";
  const nameWrap = document.createElement("label");
  nameWrap.className = "lib-req-field";
  nameWrap.append(
    Object.assign(document.createElement("span"), {
      textContent: "Title / name",
    }),
    nameIn,
  );

  const detailIn = document.createElement("textarea");
  detailIn.rows = 3;
  detailIn.required = true;
  detailIn.maxLength = 1800;
  detailIn.placeholder =
    "Details, formula/spec, campus/floor, or reference URL…";
  detailIn.className = "lib-req-input";
  const detailWrap = document.createElement("label");
  detailWrap.className = "lib-req-field";
  detailWrap.append(
    Object.assign(document.createElement("span"), {
      textContent: "Details & reference",
    }),
    detailIn,
  );

  const idRow = document.createElement("div");
  idRow.className = "lib-req-row";
  const saved = readSavedCommenter();
  const whoIn = document.createElement("input");
  whoIn.type = "text";
  whoIn.maxLength = 60;
  whoIn.placeholder = "Your name (optional)";
  whoIn.value = saved.name;
  whoIn.className = "lib-req-input";
  const emailIn = document.createElement("input");
  emailIn.type = "email";
  emailIn.maxLength = 160;
  emailIn.placeholder = "Email (optional)";
  emailIn.value = saved.email;
  emailIn.className = "lib-req-input";
  idRow.append(whoIn, emailIn);

  const status = document.createElement("p");
  status.className = "lib-req-status";
  status.setAttribute("role", "status");

  const foot = document.createElement("div");
  foot.className = "lib-req-foot";
  const cancelBtn = document.createElement("button");
  cancelBtn.type = "button";
  cancelBtn.className = "lib-btn quiet";
  cancelBtn.textContent = "Cancel";
  const submitBtn = document.createElement("button");
  submitBtn.type = "submit";
  submitBtn.className = "lib-btn";
  submitBtn.textContent = "Submit request";
  foot.append(cancelBtn, submitBtn);

  form.append(head, typeWrap, nameWrap, detailWrap, idRow, status, foot);
  dialogEl.append(form);
  document.body.append(dialogEl);

  const close = () => dialogEl.close();
  closeBtn.onclick = close;
  cancelBtn.onclick = close;
  dialogEl.addEventListener("click", (e) => {
    if (e.target === dialogEl) close();
  });

  let signedIn = false;
  const syncAuth = (on) => {
    signedIn = Boolean(on);
    idRow.hidden = signedIn;
  };
  void fetchSignedIn().then(syncAuth);

  form.onsubmit = async (e) => {
    e.preventDefault();
    const itemTitle = nameIn.value.trim();
    const itemDetail = detailIn.value.trim();
    if (itemTitle.length < 2 || itemDetail.length < 3) {
      status.textContent = "Enter a title and brief details.";
      status.classList.add("is-err");
      return;
    }
    submitBtn.disabled = true;
    status.classList.remove("is-err");
    status.textContent = "Sending…";
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "library",
          category: "feature",
          ...(signedIn
            ? {}
            : { name: whoIn.value.trim(), email: emailIn.value.trim() }),
          message: `[NEW ${typeSel.value.toUpperCase()} REQUEST] ${itemTitle}\n${itemDetail}`,
          context: {
            requestType: typeSel.value,
            page: location.pathname,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not submit request.");
      if (!signedIn && (whoIn.value.trim() || emailIn.value.trim()))
        saveCommenter(whoIn.value.trim(), emailIn.value.trim());
      status.textContent = `Submitted (${json.id}). Added to admin review queue.`;
      nameIn.value = "";
      detailIn.value = "";
      setTimeout(() => {
        if (dialogEl.open) close();
      }, 1100);
    } catch (err) {
      status.textContent = err?.message || "Could not submit request.";
      status.classList.add("is-err");
    } finally {
      submitBtn.disabled = false;
    }
  };

  dialogApi = {
    open(defaultType = "object") {
      typeSel.value = REQUEST_TYPES.some(([k]) => k === defaultType)
        ? defaultType
        : "object";
      status.textContent = "";
      status.classList.remove("is-err");
      void fetchSignedIn().then(syncAuth);
      if (!dialogEl.open) dialogEl.showModal();
      nameIn.focus();
    },
  };
  return dialogApi;
}

export function createRequestButton({
  defaultType = "object",
  label = "Request",
} = {}) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "lib-btn quiet lib-req-trigger";
  btn.title = "Request a new item for the Library";
  btn.setAttribute("aria-label", `Submit new ${defaultType} request`);
  btn.textContent = `+ ${label}`;
  btn.onclick = () => ensureDialog().open(defaultType);
  return btn;
}
