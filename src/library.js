// Works Tour Object Library (/library) controller. Chrome lives in
// library-chrome.js, Home view in library-home.js, Overview layouts in
// library-views.js, Content/References in library-materials.js, Discussion &
// History in library-community.js.
import { gone, openPage } from "./brand-mark.js";
import { syncFooterYear } from "./site-footer.js";
import {
  floorHas3dScene,
  viewerModels,
  shortCode,
} from "./status-installations.js";
import { withProductModels } from "../core/product-models.js";
import { globalRegister, objectProgress } from "./status-object.js";
import { objectPages } from "./status-object-info.js";
import "./info-blocks.css";
import {
  el,
  libraryHero,
  renderClusterHome,
  renderLibraryHome,
} from "./library-home.js";
import { renderLibraryListing } from "./library-listings.js";
import { renderProductDetail, renderProductsList } from "./library-product.js";
import { renderDocViewer, renderDocsList } from "./library-doc.js";
import { renderToolDetail } from "./library-toolkit.js";
import { renderArticleBlocks } from "./library-dossier.js";
import { loadTeaching } from "./teaching-text.js";
import { offerInstall } from "./install-app.js";
import { forgetFloorObjects } from "./library-tree-objects.js";
import { occupied, watchData, watchRelease } from "./live-page.js";
import { createClusterPicker } from "./cluster-picker.js";
import {
  bindLibrarySearch,
  makeWikiTabs,
  renderCrumbs,
  renderInfobox,
  renderTree,
} from "./library-chrome.js";
import { buildRelatedTags, drawOverview } from "./library-views.js";
import { renderCommunityTab } from "./library-community.js";
import { renderMaterialsTab } from "./library-materials.js";
import { mountSupportWidget } from "./support-widget.js";
import { createFeedbackFlyout } from "./feedback-flyout.js";
import { bindAuthLinks } from "./auth-modal.js";
import { mountSharedHeaderNav } from "./site-nav.js";

const sharedNav = mountSharedHeaderNav(
  document.querySelector(".lib-nav-primary"),
  "library",
  {
    brandEl: document.querySelector(".lib-brand-text"),
    onBeforeOpenMenu: () => setTreeDrawer(false),
  },
);

const $ = (s) => document.querySelector(s);
let indexData = null,
  activeViewer = null,
  currentRoute = null,
  activeCat = "all",
  routeSerial = 0;

const stopViewer = () => {
  activeViewer?.dispose();
  activeViewer = null;
};

function parseRoute(pathname) {
  const clean = String(pathname || "")
    .split(/[?#]/, 1)[0]
    .replace(/\/+$/, "");
  if (!clean || clean === "/library") {
    const hashMap = {
      "#formulas": { type: "list:formulas", id: "", path: "/library/formulas" },
      "#tools": { type: "list:tools", id: "", path: "/library/tools" },
      "#curriculum": {
        type: "list:modules",
        id: "",
        path: "/library/modules",
      },
      "#academy": { type: "list:lessons", id: "", path: "/library/lessons" },
      "#lessons": { type: "list:lessons", id: "", path: "/library/lessons" },
      "#processes": {
        type: "list:processes",
        id: "",
        path: "/library/processes",
      },
      "#campuses": {
        type: "list:campuses",
        id: "",
        path: "/library/campuses",
      },
      "#campus-scope-note": {
        type: "list:campuses",
        id: "",
        path: "/library/campuses",
      },
      "#products": { type: "products", id: "", path: "/products" },
      "#docs": { type: "docs", id: "", path: "/docs" },
    };
    const mapped = hashMap[location.hash.toLowerCase()];
    if (mapped) {
      history.replaceState(history.state, "", mapped.path);
      return { type: mapped.type, id: mapped.id };
    }
    return { type: "home", id: "" };
  }
  const parts = clean.split("/").filter(Boolean);
  if (parts[0] === "products" && !parts[1]) return { type: "products", id: "" };
  if (parts[0] === "product")
    return parts[1]
      ? { type: "product", id: decodeURIComponent(parts.slice(1).join("/")) }
      : { type: "products", id: "" };
  if (parts[0] === "docs")
    return {
      type: "docs",
      id: parts[1] ? decodeURIComponent(parts.slice(1).join("/")) : "",
    };
  if (parts[0] === "doc" && parts[1])
    return { type: "doc", id: decodeURIComponent(parts.slice(1).join("/")) };
  if (parts[0] !== "library") return { type: "home", id: "" };
  const type = parts[1];
  const id = decodeURIComponent(parts.slice(2).join("/"));
  const LIST_TYPES = [
    "campuses",
    "modules",
    "formulas",
    "tools",
    "lessons",
    "processes",
    "commons",
    "objects",
  ];
  if (LIST_TYPES.includes(type) && !id) return { type: `list:${type}`, id: "" };
  if (type === "curriculum" && !id) return { type: "list:modules", id: "" };
  return [
    "cluster",
    "campus",
    "building",
    "floor",
    "object",
    "process",
    "lesson",
    "curriculum",
    "formula",
    "tool",
  ].includes(type) && id
    ? { type, id }
    : { type: "home", id: "" };
}

function setTreeDrawer(open) {
  if (open) sharedNav?.closeMenu();
  const sidebar = $("#lib-sidebar");
  const backdrop = $("#lib-tree-backdrop");
  const toggle = $("#lib-tree-toggle");
  sidebar?.classList.toggle("is-open", open);
  if (backdrop) backdrop.hidden = !open;
  toggle?.setAttribute("aria-expanded", String(open));
  if (open) $("#lib-tree-close")?.focus({ preventScroll: true });
}

function navigate(href, push = true) {
  const target = new URL(href, location.href);
  const current = location.pathname + location.search + location.hash;
  const next = target.pathname + target.search + target.hash;
  if (push && current !== next) history.pushState(null, "", next);
  setTreeDrawer(false);
  loadRoute(location.pathname);
}

document.addEventListener("click", (event) => {
  const a = event.target.closest("a[href]");
  if (!a) return;
  const href = a.getAttribute("href");
  if (
    !href ||
    !(
      href.startsWith("/library") ||
      href.startsWith("/product") ||
      href.startsWith("/docs") ||
      href.startsWith("/doc/")
    )
  )
    return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0)
    return;
  event.preventDefault();
  navigate(href);
});
window.addEventListener("popstate", () => loadRoute(location.pathname));
window.addEventListener("hashchange", () => loadRoute(location.pathname));

$("#lib-tree-toggle").onclick = () =>
  setTreeDrawer(!$("#lib-sidebar").classList.contains("is-open"));
$("#lib-tree-close")?.addEventListener("click", () => {
  setTreeDrawer(false);
  $("#lib-tree-toggle")?.focus({ preventScroll: true });
});
$("#lib-tree-backdrop")?.addEventListener("click", () => setTreeDrawer(false));
document.addEventListener("keydown", (event) => {
  if (
    event.key === "Escape" &&
    $("#lib-sidebar")?.classList.contains("is-open")
  ) {
    setTreeDrawer(false);
    $("#lib-tree-toggle")?.focus({ preventScroll: true });
  }
});

const jumpToDiscussion = () => {
  const target = $("#lib-discussion");
  if (!target || target.closest("[hidden]")) return false;
  target.scrollIntoView({ behavior: "smooth", block: "start" });
  target.querySelector("textarea, input")?.focus({ preventScroll: true });
  return true;
};

const drawCrumbs = (crumbs) => renderCrumbs($("#lib-crumbs"), crumbs);

function syncPageSeo(title, description, path, breadcrumbs = []) {
  const url = `https://workstour.com${path}`;
  document.title = `${title} — Works Tour Library`;
  const setMeta = (sel, attr, val) => {
    const n = document.querySelector(sel);
    if (n && val) n.setAttribute(attr, val);
  };
  setMeta('meta[name="description"]', "content", description);
  setMeta('link[rel="canonical"]', "href", url);
  setMeta('meta[property="og:url"]', "content", url);
  setMeta(
    'meta[property="og:title"]',
    "content",
    `${title} — Works Tour Library`,
  );
  setMeta('meta[property="og:description"]', "content", description);
  setMeta(
    'meta[name="twitter:title"]',
    "content",
    `${title} — Works Tour Library`,
  );
  setMeta('meta[name="twitter:description"]', "content", description);
  const ld = document.querySelector("#lib-ld-json");
  if (ld) {
    ld.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "TechArticle",
          headline: title,
          description,
          url,
          publisher: {
            "@type": "Organization",
            name: "Works Tour",
            url: "https://workstour.com/",
          },
        },
        ...(breadcrumbs.length
          ? [
              {
                "@type": "BreadcrumbList",
                itemListElement: breadcrumbs.map((c, i) => ({
                  "@type": "ListItem",
                  position: i + 1,
                  name: c.label,
                  item: `https://workstour.com${c.href}`,
                })),
              },
            ]
          : []),
      ],
    });
  }
}

function renderEntity(payload) {
  stopViewer();
  const {
    type,
    id,
    breadcrumbs,
    item,
    posts,
    changelogs = [],
    access,
  } = payload;
  if (type === "object") {
    item.object = withProductModels(item.object);
    if (item.object.review?.state === "reset" && !item.object.acceptance)
      item.status = objectProgress(item.object);
  }
  drawCrumbs(breadcrumbs);
  const titleText =
    type === "object"
      ? item.object.title
      : type === "building"
        ? `${item.code} · ${item.name}`
        : type === "process"
          ? `${item.shortId ?? item.id} · ${item.title}`
          : type === "lesson"
            ? `${item.code ?? item.id} · ${item.title}`
            : type === "curriculum"
              ? `${item.code ?? `M${item.id}`} · ${item.title}`
              : type === "formula"
                ? `${item.code ?? item.id} · ${item.name}`
                : `${item.code} · ${item.title}`;
  const seoDesc =
    type === "object"
      ? `${item.object.title} (${item.object.category}) in ${item.location} — inventory, references and discussion on Works Tour Library.`
      : type === "process"
        ? `${item.title} (${item.type} flow): ${item.fromFloor?.code ?? item.from} to ${item.toFloor?.code ?? item.to} with merged academic guide and hierarchy tree.`
        : type === "lesson"
          ? `${item.title} lesson with steps, checks, formulas, sources and linked registered floors.`
          : type === "curriculum"
            ? `${item.title} LMS curriculum module (${item.roleTrack}) with ${item.chapterCount ?? 0} source chapters, lessons and formulas.`
            : type === "formula"
              ? `${item.name}: ${item.expression} (${item.units}) — linked textile modules, lessons and processes.`
              : `${titleText} (${type}) in the Works Tour public industrial cluster Library with interactive 3D view.`;
  syncPageSeo(titleText, seoDesc, location.pathname, breadcrumbs);

  const reload = () => loadRoute(location.pathname, false);
  let tab =
    location.hash === "#content" ||
    (type === "object" && location.hash === "#products-models")
      ? "content"
      : "overview";
  let pageStops = [];
  const stopPage = () => {
    pageStops.forEach((s) => s());
    pageStops = [];
  };
  const tabHost = el("div", "lib-tabs-row"),
    bodyHost = el("div");

  const sharedModels =
    type === "object" ? viewerModels(item.object, item.floorDescriptor) : [];
  const modelKey = new URLSearchParams(location.search).get("model");
  const sharedLocations =
    type === "object"
      ? (item.otherLocations ?? []).map((loc) => ({
          name:
            loc.clusterCode === "GLOBAL"
              ? globalRegister
              : `${loc.clusterCode} ${loc.clusterTitle} · ${loc.floorCode} ${loc.floorTitle}`,
          href: `/library/object/${encodeURIComponent(loc.id)}`,
        }))
      : [];
  const INLINE_ORDER = ["About", "Actions", "Notes", "Locations"];
  const INLINE_TITLES = new Set(INLINE_ORDER);
  const sharedPages =
    type === "object"
      ? objectPages(item.object, item.location, sharedLocations, sharedModels)
      : [];
  const inlinePages = sharedPages
    .filter((p) => INLINE_TITLES.has(p.title))
    .sort(
      (a, b) => INLINE_ORDER.indexOf(a.title) - INLINE_ORDER.indexOf(b.title),
    );
  const extraPages = sharedPages.filter((p) => !INLINE_TITLES.has(p.title));
  const tabs = [
    ["overview", "Overview"],
    ["content", "Content"],
    // An empty record has no tab.
    ...(changelogs.length || posts.length
      ? [["history", `History (${changelogs.length || posts.length})`]]
      : []),
  ];

  function appendInlineDiscussion(container) {
    const disc = el("section", "lib-inline-discussion");
    disc.id = "lib-discussion";
    const discHead = el("div", "lib-disc-head");
    discHead.append(
      el(
        "h2",
        "lib-section-title",
        posts.length ? `Discussion (${posts.length})` : "Discussion",
      ),
    );
    if (!posts.length)
      discHead.append(
        el(
          "span",
          "lib-muted lib-empty-note",
          "No comments yet — start below.",
        ),
      );
    disc.append(
      discHead,
      renderCommunityTab({
        kind: "discussion",
        type,
        id,
        posts,
        changelogs,
        access,
        onPosted: reload,
        showEmptyNote: false,
      }),
    );
    container.append(disc);
  }

  const discussionHost = el("div");
  appendInlineDiscussion(discussionHost);

  function drawTab(next) {
    if (next === "content" && !location.hash) {
      history.replaceState(
        history.state,
        "",
        location.pathname + location.search + "#content",
      );
    } else if (
      next !== "content" &&
      (location.hash === "#content" ||
        (type === "object" && location.hash === "#products-models"))
    ) {
      history.replaceState(
        history.state,
        "",
        location.pathname + location.search,
      );
    }
    stopViewer();
    stopPage();
    tab = next;
    const mainEl = $("#lib-main");
    discussionHost.classList.remove("lib-ov-discussion");
    if (mainEl && discussionHost.parentElement !== mainEl)
      mainEl.append(discussionHost);
    discussionHost.hidden = tab === "history";
    tabHost.replaceChildren(makeWikiTabs(tabs, tab, drawTab));
    bodyHost.replaceChildren();
    if (tab === "content") {
      const mat = renderMaterialsTab({
        type,
        id,
        item,
        code: tagText,
        posts,
        access,
        extraPages,
        onPosted: reload,
        onEditingChange: (editing) => {
          discussionHost.hidden = editing || tab === "history";
        },
      });
      if (mat.toolbar) tabHost.append(mat.toolbar);
      pageStops = mat.stops ?? [];
      return bodyHost.append(mat);
    }
    if (tab !== "overview")
      return bodyHost.append(
        renderCommunityTab({
          kind: tab,
          type,
          id,
          posts,
          changelogs,
          access,
          onPosted: reload,
        }),
      );
    const overview = drawOverview({
      type,
      item,
      access,
      activeCat,
      models: sharedModels,
      modelKey,
      inlinePages,
      pageStops,
      onOpenContent: () => drawTab("content"),
      onSetViewer: (v) => (activeViewer = v),
    });
    bodyHost.append(overview);
    // Keep desktop object pages balanced: fill the left column under info beside the sticky 3D viewer.
    if (
      !overview.classList.contains("is-single-col") &&
      !overview.querySelector(".lib-ov-wide") &&
      overview.querySelector(":scope > .lib-ov-view > :not(.lib-view-pending)")
    ) {
      discussionHost.classList.add("lib-ov-discussion");
      overview.append(discussionHost);
    }
    const tags = buildRelatedTags(type, item);
    if (tags.length) {
      const strip = el("div", "lib-rel-tags");
      strip.setAttribute("aria-label", "Related tags");
      for (const t of tags) {
        const node = el(t.href ? "a" : "span", "lib-rel-tag");
        if (t.href) node.href = t.href;
        node.append(el("small", "", t.kind), el("span", "", t.label));
        strip.append(node);
      }
      bodyHost.append(strip);
    }
  }

  const tagText =
    type === "object"
      ? shortCode(item.object, item.floorDescriptor, indexData)
      : type === "process"
        ? (item.shortId ?? item.id)
        : type === "lesson"
          ? (item.code ?? item.id)
          : type === "curriculum"
            ? (item.code ?? `M${item.id}`)
            : type === "formula"
              ? (item.code ?? item.id)
              : item.code;
  const codeTag = el("span", `lib-code-tag is-${type}`, tagText);
  const tags = [codeTag, el("span", "lib-kicker", type.toUpperCase())];
  if (type === "object") {
    const st = el("span", "lib-status-tag", item.status.status);
    st.dataset.lane = item.status.lane;
    tags.push(st);
  }
  const heroTitle =
    type === "object"
      ? item.object.title
      : type === "building" || type === "formula"
        ? item.name
        : item.title;
  const hero = libraryHero(heroTitle, { tags, shareTitle: titleText });
  $("#lib-main").replaceChildren(hero, tabHost, bodyHost, discussionHost);
  drawTab(tab);

  const infobox = $("#lib-infobox");
  if (type === "cluster") {
    renderInfobox(
      infobox,
      [
        ["Processes", item.processCount ?? 0],
        ["Modules", item.curriculumCount ?? 0],
      ],
      [
        { label: "Open live map", href: "/" },
        { label: "Teaching modules", href: "/library/modules" },
        { label: "Process tree", href: "/library/processes" },
      ],
    );
  } else if (type === "campus") {
    renderInfobox(
      infobox,
      [
        ["Cluster", "CL-01"],
        ["Processes", item.processCount ?? item.processes?.length ?? 0],
      ],
      [
        { label: "↑ Cluster CL-01", href: "/library/cluster/textile-garment" },
        ...(item.buildings ?? []).slice(0, 8).map((b) => ({
          label: `${b.code} · ${b.name}`,
          href: `/library/building/${encodeURIComponent(b.key || `${item.slug}--${b.code}`)}`,
        })),
      ],
    );
  } else if (type === "building") {
    renderInfobox(
      infobox,
      [["Campus", item.clusterCode]],
      [
        {
          label: `↑ Campus ${item.clusterCode}`,
          href: `/library/campus/${item.clusterSlug}`,
        },
        ...(item.floors ?? []).map((f) => ({
          label: `${f.code} · ${f.title}`,
          href: `/library/floor/${f.code}`,
        })),
      ],
    );
  } else if (type === "floor") {
    renderInfobox(
      infobox,
      [
        ["Campus", item.clusterCode],
        ["Building", item.buildingCode],
        ...(floorHas3dScene(item.code)
          ? [["3D", access.canView3d ? "Open" : access.accessReason]]
          : []),
      ],
      [
        {
          label: `↑ ${item.buildingCode} ${item.buildingName}`,
          href: `/library/building/${encodeURIComponent(`${item.clusterSlug}--${item.buildingCode}`)}`,
        },
      ],
    );
  } else if (type === "process") {
    renderInfobox(
      infobox,
      [
        ...(item.id !== item.shortId ? [["Process ID", item.id]] : []),
        [
          "Campuses",
          (item.campuses ?? []).map((c) => c.code).join(", ") || "—",
        ],
      ],
      [
        ...(item.fromFloor?.code
          ? [
              {
                label: `Origin ${item.fromFloor.code}`,
                href: `/library/floor/${item.fromFloor.code}`,
              },
            ]
          : []),
        ...(item.toFloor?.code
          ? [
              {
                label: `Destination ${item.toFloor.code}`,
                href: `/library/floor/${item.toFloor.code}`,
              },
            ]
          : []),
        ...(item.campuses ?? []).map((c) => ({
          label: `${c.code} · ${c.title}`,
          href: `/library/campus/${c.slug}`,
        })),
        ...(item.relatedProcesses ?? []).slice(0, 6).map((p) => ({
          label: `${p.shortId ?? p.id} · ${p.title}`,
          href: `/library/process/${p.id}`,
        })),
      ],
    );
  } else if (type === "lesson") {
    renderInfobox(
      infobox,
      [
        ["Lesson", item.id],
        ["Category", item.category],
        ["Sources", item.references?.length ?? 0],
        ["Linked objects", item.linkedObjects?.length ?? 0],
      ],
      [
        ...(item.linkedFloors ?? []).map((floor) => ({
          label: `${floor.code} · ${floor.title}`,
          href: `/library/floor/${encodeURIComponent(floor.code)}`,
        })),
        ...(item.processes ?? []).map((process) => ({
          label: `${process.shortId ?? process.id} · ${process.title}`,
          href: `/library/process/${encodeURIComponent(process.id)}`,
        })),
        ...(item.linkedObjects ?? []).map((object) => ({
          label: `${object.code || object.id} · ${object.title}`,
          href: `/library/object/${encodeURIComponent(object.id)}`,
        })),
      ],
    );
  } else if (type === "curriculum") {
    renderInfobox(
      infobox,
      [["Track", item.roleTrack]],
      [
        ...(item.lessons ?? []).slice(0, 10).map((l) => ({
          label: `${l.code} · ${l.title}`,
          href: `/library/lesson/${encodeURIComponent(l.id)}`,
        })),
        ...(item.formulas ?? []).slice(0, 6).map((f) => ({
          label: `${f.code} · ${f.name}`,
          href: `/library/formula/${encodeURIComponent(f.id)}`,
        })),
      ],
    );
  } else if (type === "formula") {
    renderInfobox(
      infobox,
      [
        ["Modules", item.modules?.length ?? 0],
        ["Lessons", item.lessons?.length ?? 0],
        ["Processes", item.processes?.length ?? 0],
      ],
      [
        ...(item.modules ?? []).map((m) => ({
          label: `${m.code} · ${m.title}`,
          href: `/library/curriculum/${encodeURIComponent(m.id)}`,
        })),
        ...(item.lessons ?? []).map((l) => ({
          label: `${l.code} · ${l.title}`,
          href: `/library/lesson/${encodeURIComponent(l.id)}`,
        })),
      ],
    );
  } else infobox.hidden = true;
}

// The page on screen follows the Library's own changes. An entry is drawn
// again only when its own record differs, so its 3D view is left alone.
let shownEntry = null;
async function refreshLibrary(answer) {
  indexData = await answer.json();
  forgetFloorObjects();
  const { type, id } = currentRoute ?? {};
  if (!type) return;
  const listing =
    ["home", "cluster", "docs", "products"].includes(type) ||
    type.startsWith("list:");
  if (!listing && !["doc", "tool", "product"].includes(type)) {
    const res = await fetch(
        `/api/library/item/${encodeURIComponent(type)}/${encodeURIComponent(id)}`,
        { cache: "no-store" },
      ),
      now = res.ok ? JSON.stringify(await res.json()) : null;
    if (now && now !== shownEntry) return redrawInPlace();
  }
  if (listing) return redrawInPlace();
  renderTree({
    indexData,
    currentRoute,
    treeEl: $("#lib-tree"),
    sideCountEl: $("#lib-side-count"),
    category: activeCat,
  });
}
async function redrawInPlace() {
  // Whoever began to write since keeps their form. The watcher asks again at
  // its next turn, because this one did not end.
  if (occupied()) throw Error("The reader is writing.");
  const main = $("#lib-main"),
    at = [scrollY, main.scrollTop];
  await loadRoute(location.pathname);
  scrollTo(0, at[0]);
  main.scrollTop = at[1];
}

// An entry that did not come. Without a connection it is simply not on this
// device yet, and it loads by itself once the connection is back.
function notLoaded(main, error, back, href) {
  const card = el("div", "lib-gate-card is-error"),
    lost = !navigator.onLine;
  card.append(
    el("p", "lib-error-text", error.message || "Could not load this."),
    Object.assign(el("a", "lib-btn", back), { href }),
  );
  main.replaceChildren(card);
  if (lost)
    addEventListener(
      "online",
      () => card.isConnected && loadRoute(location.pathname),
      { once: true },
    );
}

async function loadRoute(pathname) {
  const serial = ++routeSerial;
  const main = $("#lib-main");
  // Preserve the live widgets and breadcrumb links when replacing the page.
  const strip = $(".lib-top-strip");
  const infoToggle = $("#lib-info-toggle");
  const docks = document.querySelectorAll(".wt-fb-dock, .wt-support");
  if (infoToggle) strip.append(infoToggle);
  main.before(strip, ...docks);
  await renderRoute(pathname, serial);
  if (serial !== routeSerial) return;
  const hero = main.querySelector(".lib-hero");
  if (!hero) return;
  hero.prepend(strip);
  const heroRow = hero.querySelector(".lib-hero-row");
  const actions = heroRow.querySelector(".lib-cta-row");
  actions.append(...docks);
  if (infoToggle) heroRow.append(infoToggle);
  const support = actions.querySelector(".wt-support-fab");
  if (support) {
    support.title = "Support";
    support.setAttribute("aria-label", "Support");
  }
  // The same controls can share the breadcrumb line on short screens.
  const controls = hero.nextElementSibling;
  if (controls?.matches(".lib-tabs-row, .lib-tool-bar, .lib-list-toolbar")) {
    const head = el("div", "lib-page-head");
    hero.before(head);
    head.append(hero, controls);
  }
}

async function renderRoute(pathname, serial) {
  currentRoute = parseRoute(pathname);
  renderTree({
    indexData,
    currentRoute,
    treeEl: $("#lib-tree"),
    sideCountEl: $("#lib-side-count"),
    category: activeCat,
  });
  const main = $("#lib-main");
  if (currentRoute.type === "home") {
    if (!indexData) return;
    stopViewer();
    renderLibraryHome(indexData, drawCrumbs, main, $("#lib-infobox"));
    return;
  }
  if (currentRoute.type.startsWith("list:")) {
    if (!indexData) return;
    stopViewer();
    renderLibraryListing(
      indexData,
      currentRoute.type.slice(5),
      drawCrumbs,
      main,
      $("#lib-infobox"),
    );
    return;
  }
  if (currentRoute.type === "cluster") {
    if (!indexData) return;
    stopViewer();
    renderClusterHome(
      indexData,
      currentRoute.id,
      drawCrumbs,
      main,
      $("#lib-infobox"),
    );
    const hash = location.hash.slice(1);
    if (hash)
      requestAnimationFrame(() => {
        const target = document.getElementById(hash);
        if (target?.tagName === "DETAILS") target.open = true;
        target?.scrollIntoView({ block: "start" });
      });
    return;
  }
  if (currentRoute.type === "products" || currentRoute.type === "product") {
    main.replaceChildren(el("p", "lib-loading", "Loading product…"));
    try {
      stopViewer();
      if (currentRoute.type === "products")
        await renderProductsList({
          drawCrumbs,
          main,
          infobox: $("#lib-infobox"),
          isCurrent: () => serial === routeSerial,
        });
      else
        await renderProductDetail({
          id: currentRoute.id,
          drawCrumbs,
          main,
          infobox: $("#lib-infobox"),
          onSetViewer: (v) => {
            stopViewer();
            activeViewer = v;
          },
          isCurrent: () => serial === routeSerial,
        });
    } catch (err) {
      if (serial !== routeSerial) return;
      notLoaded(main, err, "Back to products", "/products");
    }
    return;
  }
  if (currentRoute.type === "tool") {
    stopViewer();
    renderToolDetail({
      id: currentRoute.id,
      drawCrumbs,
      main,
      infobox: $("#lib-infobox"),
    });
    return;
  }
  if (currentRoute.type === "docs" || currentRoute.type === "doc") {
    main.replaceChildren(el("p", "lib-loading", "Loading document…"));
    try {
      stopViewer();
      if (currentRoute.type === "docs")
        await renderDocsList({
          drawCrumbs,
          main,
          infobox: $("#lib-infobox"),
          folder: currentRoute.id,
          isCurrent: () => serial === routeSerial,
        });
      else
        await renderDocViewer({
          slug: currentRoute.id,
          drawCrumbs,
          main,
          infobox: $("#lib-infobox"),
          renderArticleBlocks,
          isCurrent: () => serial === routeSerial,
        });
    } catch (err) {
      if (serial !== routeSerial) return;
      notLoaded(main, err, "Back to docs", "/docs");
    }
    return;
  }
  main.replaceChildren(el("p", "lib-loading", "Loading entry…"));
  try {
    const [res] = await Promise.all([
      fetch(
        `/api/library/item/${encodeURIComponent(currentRoute.type)}/${encodeURIComponent(currentRoute.id)}`,
        { cache: "no-store" },
      ),
      // The entry still opens without its guide.
      currentRoute.type === "object" && loadTeaching().catch(() => {}),
    ]);
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Entry not found.");
    if (serial !== routeSerial) return;
    shownEntry = JSON.stringify(json);
    renderEntity(json);
    const anchor = decodeURIComponent(location.hash.slice(1));
    if (anchor)
      requestAnimationFrame(() =>
        document.getElementById(anchor)?.scrollIntoView({ block: "start" }),
      );
  } catch (err) {
    if (serial !== routeSerial) return;
    stopViewer();
    notLoaded(main, err, "Back to library", "/library");
  }
}

const searchIn = $("#lib-search");
bindLibrarySearch({
  searchIn,
  resultsBox: $("#lib-search-results"),
  getCat: () => activeCat,
});
const catSelect = $("#lib-cat-filters");
if (catSelect) {
  catSelect.addEventListener("change", () => {
    activeCat = catSelect.value || "all";
    catSelect.toggleAttribute("data-filtered", activeCat !== "all");
    if (activeCat === "process" || activeCat === "teaching") {
      const target =
        activeCat === "process" ? "/library/processes" : "/library/modules";
      history.pushState(null, "", target);
      loadRoute(target);
      return;
    }
    renderTree({
      indexData,
      currentRoute,
      treeEl: $("#lib-tree"),
      sideCountEl: $("#lib-side-count"),
      category: activeCat,
    });
    if (currentRoute?.type === "floor") loadRoute(location.pathname);
    if (searchIn.value.trim()) searchIn.oninput();
  });
}

const clusterPicker = createClusterPicker();

const avatarWrap = $("#lib-account-wrap");
const avatarBtn = $("#lib-avatar-btn");
const avatarMenu = $("#lib-avatar-menu");
const closeAvatarMenu = () => {
  if (avatarMenu) avatarMenu.hidden = true;
  avatarBtn?.setAttribute("aria-expanded", "false");
};
avatarBtn?.addEventListener("click", () => {
  if (!avatarMenu) return;
  const open = avatarMenu.hidden;
  avatarMenu.hidden = !open;
  avatarBtn.setAttribute("aria-expanded", String(open));
  if (open) avatarMenu.querySelector("button, a")?.focus();
});
$("#lib-menu-visit")?.addEventListener("click", () => {
  closeAvatarMenu();
  clusterPicker.open();
});
$("#lib-menu-logout")?.addEventListener("click", async () => {
  closeAvatarMenu();
  try {
    await fetch("/api/logout", { method: "POST" });
  } catch {
    // refresh UI regardless
  }
  try {
    localStorage.removeItem("tourfactory.signed-in");
  } catch {
    // ignore storage errors
  }
  await syncAccessUi();
  await loadRoute(location.pathname);
});
document.addEventListener("pointerdown", (e) => {
  if (avatarWrap && !avatarWrap.contains(e.target)) closeAvatarMenu();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && avatarMenu && !avatarMenu.hidden) {
    closeAvatarMenu();
    avatarBtn?.focus();
  }
});

async function syncAccessUi() {
  try {
    const accRes = await fetch("/api/me/access", { cache: "no-store" });
    if (!accRes.ok) return sharedNav.syncAccess?.(null);
    const acc = await accRes.json();
    sharedNav.syncAccess?.(acc);
    const statusLink = $("#lib-status-link");
    if (statusLink) statusLink.hidden = false;
    const authLink = $("#lib-account-link");
    const signedIn = Boolean(acc.signedIn && acc.username);
    if (authLink) authLink.hidden = signedIn;
    if (avatarWrap) avatarWrap.hidden = !signedIn;
    if (signedIn) {
      const label = String(acc.username);
      const init = $("#lib-avatar-initial");
      const name = $("#lib-avatar-name");
      if (init) init.textContent = label.trim().charAt(0).toUpperCase();
      if (name) name.textContent = label;
      const pubLink = $("#lib-menu-public");
      if (pubLink)
        pubLink.href = `/people/${encodeURIComponent(label.toLowerCase())}`;
      const modLink = $("#lib-menu-mod");
      if (modLink) modLink.hidden = !(acc.isAdmin || acc.canModerate);
    } else {
      closeAvatarMenu();
    }
  } catch {
    sharedNav.syncAccess?.(null);
  }
}

async function boot() {
  bindAuthLinks(async () => {
    await syncAccessUi();
    await loadRoute(location.pathname);
  });
  const libFeedback = createFeedbackFlyout({
    source: "library",
    showTab: true,
    getContext: () => ({ page: location.pathname, title: document.title }),
    onTrigger: jumpToDiscussion,
  });
  libFeedback.setInWorld(true);
  const support = mountSupportWidget({
    platform: null,
    onFeedback: () => setTimeout(() => libFeedback.open(), 0),
  });
  document.addEventListener("library-ai-tool", () => {
    // Open after the originating card click has finished bubbling so the
    // support widget's outside-click handler does not immediately close it.
    setTimeout(() => support.open(), 0);
  });
  fetch("/api/config", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      const p = d?.platform;
      support.update(p);
      libFeedback.setEnabled(p?.feedbackEnabled !== false);
      libFeedback.setShowTab(p?.feedbackEnabled !== false);
    })
    .catch(() => {
      libFeedback.setEnabled(true);
      libFeedback.setShowTab(true);
    });
  try {
    const [idxRes] = await Promise.all([
      fetch("/api/library/index", { cache: "no-cache" }),
      syncAccessUi(),
    ]);
    if (!idxRes.ok) throw new Error("Library unavailable.");
    indexData = await idxRes.json();
    await loadRoute(location.pathname);
    watchData("/api/library/index", refreshLibrary, {
      tag: idxRes.headers.get("etag"),
    });
    // An article open on screen follows its own text.
    watchData(
      () =>
        currentRoute?.type === "doc"
          ? `/api/library/doc?path=${encodeURIComponent(currentRoute.id)}`
          : null,
      redrawInPlace,
    );
    watchRelease("/library");
    const q = new URLSearchParams(location.search).get("q");
    if (q) {
      searchIn.value = q;
      searchIn.oninput();
    }
  } catch (err) {
    $("#lib-main").replaceChildren(
      el("p", "lib-msg err", err.message || "Could not load Library."),
    );
  }
}
boot();
// The opening logo stays until the first page of the Library is drawn.
openPage(gone("#lib-main > .lib-loading"));
syncFooterYear();
offerInstall();
