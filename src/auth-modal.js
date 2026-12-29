// Shared in-place Log in / Create account modal so any login link on
// /library or /status opens right on the current page without going to Home.
let dialog;
let activeCallback = null;
let mode = "login";
let signupEnabled = true;

function el(tag, className, text) {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text !== undefined) n.textContent = text;
  return n;
}

function field(labelText, name, attrs = {}) {
  const wrap = el("div", attrs.wide ? "wt-auth-field wide" : "wt-auth-field");
  const id = `wt-auth-${name}`;
  const label = el("label", "", labelText);
  label.htmlFor = id;
  const input = document.createElement("input");
  input.id = id;
  input.name = name;
  input.required = true;
  if (attrs.type) input.type = attrs.type;
  if (attrs.placeholder) input.placeholder = attrs.placeholder;
  if (attrs.autocomplete) input.autocomplete = attrs.autocomplete;
  if (attrs.maxLength) input.maxLength = attrs.maxLength;
  if (attrs.minLength) input.minLength = attrs.minLength;
  if (attrs.noCap) {
    input.autocapitalize = "none";
    input.spellcheck = false;
  }
  wrap.append(label, input);
  return { wrap, input };
}

function ensureDialog() {
  if (dialog) return dialog;
  const d = document.createElement("dialog");
  d.className = "wt-auth-dialog";
  d.setAttribute("aria-label", "Log in or create an account");

  const head = el("header", "wt-auth-head");
  const brand = el("div", "wt-auth-brand");
  brand.append(el("span", "wt-auth-mark", "WT"), el("span", "", "Works Tour"));
  const close = el("button", "wt-auth-close", "×");
  close.type = "button";
  close.setAttribute("aria-label", "Close");
  close.onclick = () => d.close();
  head.append(brand, close);

  const body = el("div", "wt-auth-body");
  const tabs = el("div", "wt-auth-tabs");
  tabs.setAttribute("role", "tablist");
  const loginTab = el("button", "", "Log in");
  loginTab.type = "button";
  loginTab.setAttribute("role", "tab");
  const joinTab = el("button", "", "Create account");
  joinTab.type = "button";
  joinTab.setAttribute("role", "tab");
  tabs.append(loginTab, joinTab);

  const form = el("form", "wt-auth-form");
  const joinGroup = el("div", "wt-auth-join");
  const fName = field("Your name", "name", {
    wide: true,
    autocomplete: "name",
    maxLength: 80,
  });
  const fEmail = field("Email", "email", {
    type: "email",
    autocomplete: "email",
    maxLength: 254,
  });
  const fPhone = field("Phone", "phone", {
    type: "tel",
    autocomplete: "tel",
    maxLength: 24,
    placeholder: "01712 345678",
  });
  joinGroup.append(fName.wrap, fEmail.wrap, fPhone.wrap);

  const fUser = field("Username", "username", {
    autocomplete: "username",
    noCap: true,
  });
  const fPass = field("Password", "password", {
    type: "password",
    autocomplete: "current-password",
  });
  const pwWrap = el("div", "wt-auth-pw");
  fPass.wrap.replaceChild(pwWrap, fPass.input);
  const showBtn = el("button", "wt-auth-show", "Show");
  showBtn.type = "button";
  showBtn.onclick = () => {
    const showing = fPass.input.type === "text";
    fPass.input.type = showing ? "password" : "text";
    showBtn.textContent = showing ? "Show" : "Hide";
  };
  pwWrap.append(fPass.input, showBtn);

  const errBox = el("p", "wt-auth-err");
  errBox.setAttribute("role", "alert");
  errBox.hidden = true;

  const submit = el("button", "wt-auth-submit", "Log in");
  submit.type = "submit";

  function syncMode(next) {
    mode = next === "join" && signupEnabled ? "join" : "login";
    const joining = mode === "join";
    loginTab.setAttribute("aria-selected", String(!joining));
    joinTab.setAttribute("aria-selected", String(joining));
    joinTab.hidden = !signupEnabled;
    joinGroup.hidden = !joining;
    fName.input.disabled = !joining;
    fEmail.input.disabled = !joining;
    fPhone.input.disabled = !joining;
    fPass.input.autocomplete = joining ? "new-password" : "current-password";
    fPass.input.placeholder = joining ? "Min 8 characters" : "";
    if (joining) fPass.input.minLength = 8;
    else fPass.input.removeAttribute("minlength");
    submit.textContent = joining ? "Create account" : "Log in";
    errBox.hidden = true;
    errBox.textContent = "";
  }

  loginTab.onclick = () => syncMode("login");
  joinTab.onclick = () => syncMode("join");

  form.append(joinGroup, fUser.wrap, fPass.wrap, errBox, submit);
  body.append(tabs, form);
  d.append(head, body);

  form.onsubmit = async (event) => {
    event.preventDefault();
    errBox.hidden = true;
    submit.disabled = true;
    const joining = mode === "join";
    submit.textContent = joining ? "Creating…" : "Signing in…";
    try {
      const payload = Object.fromEntries(new FormData(form));
      const res = await fetch(joining ? "/api/register" : "/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok)
        throw new Error(
          json.error || "Could not complete sign-in. Please try again.",
        );
      form.reset();
      d.close();
      await activeCallback?.(json);
    } catch (err) {
      errBox.textContent = err.message;
      errBox.hidden = false;
    } finally {
      submit.disabled = false;
      submit.textContent = joining ? "Create account" : "Log in";
    }
  };

  // Close when clicking the backdrop itself.
  d.addEventListener("click", (event) => {
    if (event.target === d) d.close();
  });

  document.body.append(d);
  d.syncMode = syncMode;
  dialog = d;

  // Hide Create account tab if server switched signup off.
  fetch("/api/health", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : null))
    .then((h) => {
      if (h?.features && h.features.signup === false) {
        signupEnabled = false;
        syncMode("login");
      }
    })
    .catch(() => {});

  return d;
}

export function openAuthModal({ mode: nextMode = "login", onSignedIn } = {}) {
  const d = ensureDialog();
  activeCallback = onSignedIn ?? null;
  d.syncMode(nextMode);
  if (!d.open) d.showModal();
  d.querySelector(
    nextMode === "join" ? 'input[name="name"]' : 'input[name="username"]',
  )?.focus();
}

export function bindAuthLinks(onSignedIn) {
  document.addEventListener("click", (event) => {
    const a = event.target.closest('a[href="/#signin"], a[href="/#join"]');
    if (!a) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0)
      return;
    event.preventDefault();
    const isJoin = a.getAttribute("href") === "/#join";
    openAuthModal({ mode: isJoin ? "join" : "login", onSignedIn });
  });
}
