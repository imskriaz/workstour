// Shared browser storage helper remembering public commenter Name & Email
// across both Library Discussion and the floating Quick Feedback flyout.
export const COMMENTER_KEY = "wt_lib_commenter";

export function readSavedCommenter() {
  try {
    const raw = JSON.parse(localStorage.getItem(COMMENTER_KEY) || "null");
    return raw && typeof raw === "object"
      ? {
          name: typeof raw.name === "string" ? raw.name.slice(0, 60) : "",
          email: typeof raw.email === "string" ? raw.email.slice(0, 160) : "",
        }
      : { name: "", email: "" };
  } catch {
    return { name: "", email: "" };
  }
}

export function saveCommenter(name, email) {
  try {
    localStorage.setItem(
      COMMENTER_KEY,
      JSON.stringify({
        name: String(name || "").slice(0, 60),
        email: String(email || "").slice(0, 160),
      }),
    );
  } catch {
    // ignore private-mode storage errors
  }
}
