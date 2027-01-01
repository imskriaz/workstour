// Works Tour Object Library (/library) controller. Chrome lives in
// library-chrome.js, Home view in library-home.js, Overview layouts in
// library-views.js, Content/References in library-materials.js, Discussion &
// History in library-community.js.
import {
  floorHas3dScene,
  modelIndex,
  viewerModels,
  shortCode,
} from "./status-installations.js";
import { withProductModels } from "../core/product-models.js";
import { globalRegister, objectProgress } from "./status-object.js";
import { objectPages } from "./status-object-info.js";
import "./info-blocks.css";
import { el, renderClusterHome, renderLibraryHome } from "./library-home.js";
import { renderLibraryListing } from "./library-listings.js";
import { renderProductDetail, renderProductsList } from "./library-product.js";
import { renderDocViewer, renderDocsList } from "./library-doc.js";
import { renderToolDetail } from "./library-toolkit.js";
import { renderArticleBlocks } from "./library-dossier.js";
import { loadTeaching } from "./teaching-text.js";
import { offerInstall } from "./install-app.js";
import { createShareBar } from "./share-bar.js";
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
  const selectedModel = sharedModels[modelIndex(sharedModels, modelKey)];
  const sharedLocations =
    type === "object"
      ? (item.otherLocations ?? []).map((loc) =>
          loc.clusterCode === "GLOBAL"
            ? globalRegister
            : `${loc.clusterCode} ${loc.clusterTitle} · ${loc.floorCode} ${loc.floorTitle}`,
        )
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
    ["history", `History (${changelogs.length || posts.length})`],
  ];

  function appendInlineDiscussion(container) {
    const disc = el("section", "lib-inline-discussion");
    disc.id = "lib-discussion";
    disc.append(
      el(
        "h2",
        "lib-section-title",
        posts.length ? `Discussion (${posts.length})` : "Discussion",
      ),
      renderCommunityTab({
        kind: "discussion",
        type,
        id,
        posts,
        changelogs,
        access,
        onPosted: reload,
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
    bodyHost.append(
      drawOverview({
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
      }),
    );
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

  const hero = el("section", "lib-hero");
  const top = el("div", "lib-hero-top");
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
  top.append(codeTag, el("span", "lib-kicker", type.toUpperCase()));
  if (type === "object") {
    const st = el("span", "lib-status-tag", item.status.status);
    st.dataset.lane = item.status.lane;
    top.append(st);
  }
  const heroTitle =
    type === "object"
      ? item.object.title
      : type === "building" || type === "formula"
        ? item.name
        : item.title;
  const heroRow = el("div", "lib-hero-row");
  heroRow.append(
    el("h1", "", heroTitle),
    createShareBar({ url: location.href, title: titleText }),
  );
  hero.append(top, heroRow);
  $("#lib-main").replaceChildren(hero, tabHost, bodyHost, discussionHost);
  drawTab(tab);

  const infobox = $("#lib-infobox");
  if (type === "cluster") {
    renderInfobox(
      infobox,
      [
        ["Code", item.code],
        ["Campuses", item.campusCount],
        ["Buildings", item.buildingCount],
        ["Floors", item.floorCount],
        ["Objects", item.objectCount?.toLocaleString("en")],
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
        ["Campus", item.code],
        ["Cluster", "CL-01"],
        ["Buildings", item.buildingCount],
        ["Floors", item.floorCount],
        ["Objects", item.stats.total],
        ["Processes", item.processCount ?? item.processes?.length ?? 0],
        ["Reviewed", item.stats.software + item.stats.accepted],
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
      [
        ["Building", item.code],
        ["Campus", item.clusterCode],
        ["Floors", item.floors.length],
        ["Objects", item.stats.total],
        ["Reviewed", item.stats.software + item.stats.accepted],
      ],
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
  } else if (type === "object") {
    const o = item.object;
    renderInfobox(
      infobox,
      [
        ["ID", o.id],
        ["Code", o.objectCode || tagText],
        ["Category", o.category],
        ["Qty", `${o.count} (${o.basis})`],
        ["Section", o.section],
        ["Status", item.status.status],
        ["Cluster", "CL-01"],
        ["Campus", item.clusterTitle],
        ["Floor", item.floorCode || "Commons"],
        [
          "3D",
          !selectedModel
            ? "Pending"
            : !access.canView3d
              ? "Locked"
              : selectedModel.reference
                ? "Reference only"
                : "Available",
        ],
      ],
      [
        ...(item.floorCode
          ? [
              {
                label: `↑ Floor ${item.floorCode}`,
                href: `/library/floor/${item.floorCode}`,
              },
            ]
          : []),
        ...item.otherLocations.map((loc) => ({
          label: `${loc.clusterCode} · ${loc.floorCode} (${loc.count})`,
          href: `/library/object/${encodeURIComponent(loc.id)}`,
        })),
      ],
    );
  } else if (type === "floor") {
    renderInfobox(
      infobox,
      [
        ["Floor", item.code],
        ["Setup", item.setup],
        ["Sections", item.sections.length],
        ["Objects", item.stats.total],
        ["Processes", item.processes?.length ?? 0],
        [
          "3D",
          !floorHas3dScene(item.code)
            ? "Pending"
            : access.canView3d
              ? "Open"
              : access.accessReason,
        ],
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
        ["Process", item.id],
        ["Kind", item.type],
        ["From floor", item.fromFloor?.code ?? item.from],
        ["To floor", item.toFloor?.code ?? item.to],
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
        ["Steps", item.steps?.length ?? 0],
        ["Sources", item.references?.length ?? 0],
        ["Linked floors", item.linkedFloors?.length ?? 0],
        ["Linked objects", item.linkedObjects?.length ?? 0],
        ["Process routes", item.processes?.length ?? 0],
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
      [
        ["Module", item.code ?? `M${item.id}`],
        ["Track", item.roleTrack],
        ["Chapters", item.chapterCount ?? 0],
        ["Lessons", item.lessons?.length ?? 0],
        ["Formulas", item.formulas?.length ?? 0],
        ["Processes", item.processes?.length ?? 0],
      ],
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
        ["Formula", item.code],
        ["Expression", item.expression],
        ["Units", item.units || "—"],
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

async function loadRoute(pathname) {
  const serial = ++routeSerial;
  const main = $("#lib-main");
  // Keep both live widgets across route replacements, including async loads.
  const docks = document.querySelectorAll(".wt-fb-dock, .wt-support");
  main.before(...docks);
  await renderRoute(pathname, serial);
  if (serial !== routeSerial) return;
  const row = main.querySelector(".lib-hero-row");
  let actions = row?.querySelector(".lib-cta-row");
  if (!actions) {
    actions = el("div", "lib-cta-row");
    if (row) {
      const share = row.querySelector(".wt-share-wrap");
      if (share) actions.append(share);
      row.append(actions);
    } else main.prepend(actions);
  }
  actions.append(...docks);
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
      main.replaceChildren(
        el("div", "lib-gate-card", err.message || "Could not load product."),
      );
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
        });
      else
        await renderDocViewer({
          slug: currentRoute.id,
          drawCrumbs,
          main,
          infobox: $("#lib-infobox"),
          renderArticleBlocks,
        });
    } catch (err) {
      if (serial !== routeSerial) return;
      main.replaceChildren(
        el("div", "lib-gate-card", err.message || "Could not load document."),
      );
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
    renderEntity(json);
    const anchor = decodeURIComponent(location.hash.slice(1));
    if (anchor)
      requestAnimationFrame(() =>
        document.getElementById(anchor)?.scrollIntoView({ block: "start" }),
      );
  } catch (err) {
    if (serial !== routeSerial) return;
    stopViewer();
    const card = el("div", "lib-gate-card");
    card.append(
      el("h3", "", "Could not load page"),
      el("p", "", err.message),
      Object.assign(el("a", "lib-btn", "Back to library"), {
        href: "/library",
      }),
    );
    main.replaceChildren(card);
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
offerInstall();
