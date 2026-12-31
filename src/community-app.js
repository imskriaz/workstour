// Client entrypoint for /profile, /people, /people/:username, /feed,
// /groups, /groups/:slug, /journal, /journal/:slug, /messages, /certificate/:id.
import {
  renderCertificateView,
  renderDirectoryView,
  renderPublicProfileView,
  renderSelfProfileView,
} from "./profile-page.js";
import {
  renderFeedView,
  renderGroupsView,
  renderJournalView,
  renderMessagesView,
} from "./community-social.js";

const main = document.querySelector("#ppl-main");
const loginEl = document.querySelector("#ppl-login");
const meEl = document.querySelector("#ppl-me");

async function boot() {
  const access = await fetch("/api/me/access", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : {}))
    .catch(() => ({}));
  const signedIn = Boolean(access.signedIn && access.username);
  if (loginEl) loginEl.hidden = signedIn;
  if (meEl) {
    meEl.hidden = !signedIn;
    if (signedIn) {
      document.querySelector("#ppl-me-init").textContent = access.username
        .charAt(0)
        .toUpperCase();
      document.querySelector("#ppl-me-name").textContent = access.username;
    }
  }

  const parts = location.pathname
    .replace(/\/+$/, "")
    .split("/")
    .filter(Boolean);
  const root = parts[0] || "people";
  const sub = decodeURIComponent(parts.slice(1).join("/"));
  for (const a of document.querySelectorAll(".ppl-nav a[data-nav]")) {
    if (a.dataset.nav === root) a.setAttribute("aria-current", "page");
  }

  if (root === "profile") return renderSelfProfileView(main, access);
  if (root === "certificate" && sub) return renderCertificateView(main, sub);
  if (root === "feed") return renderFeedView(main, access);
  if (root === "groups") return renderGroupsView(main, access, sub);
  if (root === "journal") return renderJournalView(main, access, sub);
  if (root === "messages") return renderMessagesView(main, access);
  if (root === "people" && sub) return renderPublicProfileView(main, sub);
  return renderDirectoryView(main);
}

boot();
