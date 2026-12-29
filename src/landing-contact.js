// Website contact / feedback form extracted from landing.js so both files
// stay compact and single-purpose.
const $ = (selector) => document.querySelector(selector);

export function bindWebsiteFeedbackForm() {
  const fbForm = $("#website-feedback-form");
  const fbFile = $("#contact-image-input");
  const fbPreview = $("#contact-image-preview");
  const fbStatus = $("#contact-status");
  let fbImageData = null;

  if (fbFile) {
    fbFile.onchange = () => {
      const file = fbFile.files?.[0];
      if (!file) {
        fbImageData = null;
        fbPreview.hidden = true;
        fbPreview.replaceChildren();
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

  if (fbForm) {
    fbForm.onsubmit = async (event) => {
      event.preventDefault();
      const submitBtn = $("#contact-submit");
      const data = new FormData(fbForm);
      const message = String(data.get("message") || "").trim();
      if (message.length < 3) {
        fbStatus.textContent =
          "Please write a message (at least 3 characters).";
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
            name: String(data.get("name") || "").trim(),
            email: String(data.get("email") || "").trim(),
            category: String(data.get("category") || "general"),
            message,
            context: { page: location.pathname },
            imageData: fbImageData,
          }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Could not send message.");
        fbStatus.textContent = `Received (${json.id}). Thank you for your feedback!`;
        fbForm.reset();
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
}
