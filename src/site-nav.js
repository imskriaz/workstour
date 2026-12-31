// Single source of truth for the shared site brand and top navigation bar
// used across Library, Community (Feed, Articles, People, Profile, Groups,
// Messages), and future unified shells (Status, Admin).
export const SITE_BRAND = "Works Tour";

export const SITE_NAV = Object.freeze([
  Object.freeze({ key: "community", label: "Community", href: "/feed" }),
  Object.freeze({ key: "library", label: "Library", href: "/library" }),
  Object.freeze({ key: "status", label: "Status", href: "/status" }),
]);

export function mountSharedHeaderNav(
  navEl,
  activeKey,
  { brandEl = null } = {},
) {
  if (brandEl) brandEl.textContent = SITE_BRAND;
  if (!navEl) return;
  navEl.replaceChildren();
  for (const item of SITE_NAV) {
    const a = document.createElement("a");
    a.href = item.href;
    a.dataset.nav = item.key;
    a.textContent = item.label;
    if (item.key === "status") a.id = "lib-status-link";
    if (item.key === activeKey) a.setAttribute("aria-current", "page");
    navEl.append(a);
  }
}
