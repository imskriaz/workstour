// Website contact / feedback form sharing wt_lib_commenter persistence and
// the compact WhatsApp-style pill composer layout with Library Discussion.
import { readSavedCommenter, saveCommenter } from "./commenter-store.js";

const $ = (selector) => document.querySelector(selector);

export function bindWebsiteFeedbackForm() {
  const fbForm = $("#website-feedback-form");
  const fbFile = $("#contact-image-input");
  const fbPreview = $("#contact-image-preview");
  const fbStatus = $("#contact-status");
  if (!fbForm) return;
  const nameIn = fbForm.querySelector('input[name="name"]');
  const emailIn = fbForm.querySelector('input[name="email"]');
  const idRow =
    nameIn?.closest(".wt-fb-id-row") || emailIn?.closest(".wt-fb-id-row");
  const msgIn = fbForm.querySelector('textarea[name="message"]');
  const clipLbl = fbForm.querySelector(".wt-fb-clip");
  const saved = readSavedCommenter();
  if (nameIn && !nameIn.value) nameIn.value = saved.name;
  if (emailIn && !emailIn.value) emailIn.value = saved.email;
  let signedIn = false;
  void fetch("/api/me/access", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      if (!d?.signedIn && !d?.isAdmin) return;
      signedIn = true;
      if (idRow) idRow.hidden = true;
      else {
        if (nameIn) nameIn.hidden = true;
        if (emailIn) emailIn.hidden = true;
      }
      if (nameIn) nameIn.required = false;
      if (emailIn) emailIn.required = false;
    })
    .catch(() => {});
  let fbImageData = null;

  if (msgIn) {
    msgIn.addEventListener("input", () => {
      msgIn.style.height = "auto";
      msgIn.style.height = Math.min(msgIn.scrollHeight, 120) + "px";
    });
    msgIn.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        fbForm.requestSubmit?.();
      }
    });
  }

  if (fbFile) {
    fbFile.onchange = () => {
      const file = fbFile.files?.[0];
      if (!file) {
        fbImageData = null;
        clipLbl?.classList.remove("has-file");
        if (fbPreview) {
          fbPreview.hidden = true;
          fbPreview.replaceChildren();
        }
        return;
      }
      if (file.size > 1_500_000) {
        fbStatus.textContent = "Image must be 1.5 MB or smaller.";
        fbStatus.classList.add("err");
        fbFile.value = "";
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        fbImageData = typeof reader.result === "string" ? reader.result : null;
        clipLbl?.classList.toggle("has-file", Boolean(fbImageData));
        if (!fbPreview) return;
        fbPreview.replaceChildren();
        if (fbImageData) {
          const img = document.createElement("img");
          img.src = fbImageData;
          img.alt = "Attached preview";
          const label = document.createElement("span");
          label.textContent = file.name;
          const rm = document.createElement("button");
          rm.type = "button";
          rm.textContent = "Remove";
          rm.onclick = () => {
            fbImageData = null;
            fbFile.value = "";
            clipLbl?.classList.remove("has-file");
            fbPreview.hidden = true;
            fbPreview.replaceChildren();
          };
          fbPreview.append(img, label, rm);
          fbPreview.hidden = false;
        }
      };
      reader.readAsDataURL(file);
    };
  }

  fbForm.onsubmit = async (event) => {
    event.preventDefault();
    const submitBtn = $("#contact-submit");
    const data = new FormData(fbForm);
    const name = String(data.get("name") || "").trim();
    const email = String(data.get("email") || "").trim();
    const message = String(data.get("message") || "").trim();
    if (message.length < 3) {
      fbStatus.textContent = "Please write a message (at least 3 characters).";
      fbStatus.classList.add("err");
      return;
    }
    submitBtn.disabled = true;
    fbStatus.classList.remove("err");
    fbStatus.textContent = "Sending…";
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "website",
          ...(signedIn ? {} : { name, email }),
          category: String(data.get("category") || "general"),
          message,
          context: { page: location.pathname },
          imageData: fbImageData,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not send message.");
      if (name || email) saveCommenter(name, email);
      fbStatus.textContent = `Received (${json.id}). Thank you for your feedback!`;
      if (msgIn) {
        msgIn.value = "";
        msgIn.style.height = "";
      }
      if (fbFile) fbFile.value = "";
      clipLbl?.classList.remove("has-file");
      fbImageData = null;
      if (fbPreview) {
        fbPreview.hidden = true;
        fbPreview.replaceChildren();
      }
    } catch (err) {
      fbStatus.classList.add("err");
      fbStatus.textContent = err.message || "Could not send message.";
    } finally {
      submitBtn.disabled = false;
    }
  };
}
