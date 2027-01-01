// Single source of truth for the shared site brand and top navigation bar
// used across Library, Community (Feed, Articles, People, Profile, Groups,
// Messages), and future unified shells (Status, Admin).
import { mountAdminBell } from "./admin-notify.js";
export const SITE_BRAND = "Works Tour";

export const SITE_NAV = Object.freeze([
  Object.freeze({ key: "community", label: "Community", href: "/feed" }),
  Object.freeze({ key: "library", label: "Library", href: "/library" }),
]);

const MOBILE_MENU_ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';

export function mountSharedHeaderNav(
  navEl,
  activeKey,
  { brandEl = null, onBeforeOpenMenu = null } = {},
) {
  if (brandEl) brandEl.textContent = SITE_BRAND;
  if (!navEl) return { closeMenu() {} };
  navEl.replaceChildren();
  for (const item of SITE_NAV) {
    const a = document.createElement("a");
    a.href = item.href;
    a.dataset.nav = item.key;
    a.textContent = item.label;
    if (item.key === activeKey) a.setAttribute("aria-current", "page");
    navEl.append(a);
  }

  const header = navEl.closest("header");
  if (!header) return { closeMenu() {} };

  // Reuse existing mobile menu wiring if mountSharedHeaderNav is called again.
  let btn = header.querySelector(".lib-nav-menu-btn");
  let drawer = header.querySelector(".lib-mobile-nav");
  if (!btn) {
    btn = document.createElement("button");
    btn.type = "button";
    btn.className = "lib-nav-menu-btn";
    btn.setAttribute("aria-label", "Main navigation");
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-controls", "wt-mobile-nav");
    btn.innerHTML = MOBILE_MENU_ICON;
    header.append(btn);
  }
  if (!drawer) {
    drawer = document.createElement("nav");
    drawer.className = "lib-mobile-nav";
    drawer.id = "wt-mobile-nav";
    drawer.setAttribute("aria-label", "Main navigation");
    drawer.hidden = true;
    header.append(drawer);
  }

  drawer.replaceChildren();
  for (const item of [{ key: "home", label: "Home", href: "/" }, ...SITE_NAV]) {
    const a = document.createElement("a");
    a.href = item.href;
    a.dataset.nav = item.key;
    a.textContent = item.label;
    if (item.key === activeKey) a.setAttribute("aria-current", "page");
    drawer.append(a);
  }

  const closeMenu = () => {
    drawer.hidden = true;
    btn.setAttribute("aria-expanded", "false");
  };
  const setOpen = (open) => {
    if (open) onBeforeOpenMenu?.();
    drawer.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
  };

  if (!header.dataset.mobileNavReady) {
    header.dataset.mobileNavReady = "1";
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      setOpen(drawer.hidden);
    });
    drawer.addEventListener("click", (e) => {
      if (e.target.closest("a")) closeMenu();
    });
    document.addEventListener("click", (e) => {
      if (!drawer.contains(e.target) && !btn.contains(e.target)) closeMenu();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !drawer.hidden) {
        closeMenu();
        btn.focus({ preventScroll: true });
      }
    });
    matchMedia("(min-width: 761px)").addEventListener("change", (e) => {
      if (e.matches) closeMenu();
    });
  }

  const syncAccess = (access) => {
    // A separate Admin Deck cookie can outlive a visitor login.
    const allowed =
      access?.signedIn === true &&
      Boolean(access.username) &&
      access.role === "admin" &&
      access.isAdmin === true;
    mountAdminBell(header, { isAdmin: allowed });
  };
  return { closeMenu, syncAccess };
}

export function mountSharedFooterLinks(footerEl) {
  if (!footerEl || footerEl.querySelector("[data-shared-nav]")) return;
  const wrap = document.createElement("span");
  wrap.dataset.sharedNav = "1";
  wrap.style.cssText = "display:inline-flex;gap:10px;align-items:center;";
  for (const item of SITE_NAV) {
    const a = document.createElement("a");
    a.href = item.href;
    a.textContent = item.label;
    a.style.cssText = "color:#62cbe0;text-decoration:none;font-size:0.75rem;";
    wrap.append(a);
  }
  footerEl.append(wrap);
}
