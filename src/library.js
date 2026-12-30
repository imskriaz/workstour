// Works Tour Object Library (/library) controller. Chrome lives in
// library-chrome.js, Home view in library-home.js, Overview layouts in
// library-views.js, Content/References in library-materials.js, Discussion &
// History in library-community.js.
import { installations, shortCode } from "./status-installations.js";
import { globalRegister } from "./status-object.js";
import { objectPages } from "./status-object-info.js";
import "./info-blocks.css";
import { el, renderLibraryHome } from "./library-home.js";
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
  if (!clean || clean === "/library") return { type: "home", id: "" };
  const parts = clean.split("/").filter(Boolean);
  if (parts[0] !== "library") return { type: "home", id: "" };
  const type = parts[1];
  const id = decodeURIComponent(parts.slice(2).join("/"));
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
  ].includes(type) && id
    ? { type, id }
    : { type: "home", id: "" };
}

function navigate(href, push = true) {
  const target = new URL(href, location.href);
  const current = location.pathname + location.search + location.hash;
  const next = target.pathname + target.search + target.hash;
  if (push && current !== next) history.pushState(null, "", next);
  $("#lib-sidebar")?.classList.remove("is-open");
  $("#lib-tree-toggle")?.setAttribute("aria-expanded", "false");
  loadRoute(location.pathname);
}

document.addEventListener("click", (event) => {
  const a = event.target.closest("a[href]");
  if (!a) return;
  const href = a.getAttribute("href");
  if (!href || !href.startsWith("/library")) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0)
    return;
  event.preventDefault();
  navigate(href);
});
window.addEventListener("popstate", () => loadRoute(location.pathname));
window.addEventListener("hashchange", () => loadRoute(location.pathname));

$("#lib-tree-toggle").onclick = () => {
  const open = $("#lib-sidebar").classList.toggle("is-open");
  $("#lib-tree-toggle").setAttribute("aria-expanded", String(open));
};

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
      ? `${item.object.title} (${item.object.category}) in ${item.location} — interactive 3D inspection, technical specs and discussion on Works Tour Library.`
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
    type === "lesson" && location.hash.slice(1) === "content"
      ? "content"
      : "overview";
  let pageStops = [];
  const stopPage = () => {
    pageStops.forEach((s) => s());
    pageStops = [];
  };
  const tabHost = el("div"),
    bodyHost = el("div");

  const sharedModels =
    type === "object" && item.floorDescriptor
      ? installations(item.object, item.floorDescriptor)
      : [];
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
  const pageByKey = new Map(extraPages.map((p, i) => [`info-${i}`, p]));

  const tabs = [
    ["overview", "Overview"],
    ["content", "Content"],
    ...extraPages.map((p, i) => [`info-${i}`, p.title]),
    ["history", `History (${changelogs.length || posts.length})`],
  ];

  function appendInlineDiscussion(container) {
    const tags = buildRelatedTags(type, item);
    if (tags.length) {
      const strip = el("div", "lib-rel-tags");
      strip.setAttribute("aria-label", "Related tags");
      for (const t of tags) {
        const node = t.href
          ? el("a", "lib-rel-tag")
          : el("span", "lib-rel-tag");
        if (t.href) node.href = t.href;
        node.append(el("small", "", t.kind), el("span", "", t.label));
        strip.append(node);
      }
      container.append(strip);
    }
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
    stopViewer();
    stopPage();
    tab = next;
    discussionHost.hidden = tab === "history";
    tabHost.replaceChildren(makeWikiTabs(tabs, tab, drawTab));
    bodyHost.replaceChildren();
    const shared = pageByKey.get(tab);
    if (shared) {
      const content = shared.draw();
      pageStops = content.map((n) => n.stop).filter(Boolean);
      const wrap = el("div", "info-body lib-shared-page");
      wrap.append(...content);
      return bodyHost.append(wrap);
    }
    if (tab === "content")
      return bodyHost.append(
        renderMaterialsTab({
          type,
          id,
          item,
          code: tagText,
          posts,
          access,
          onPosted: reload,
        }),
      );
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
        inlinePages,
        pageStops,
        onOpenContent: () => drawTab("content"),
        onSetViewer: (v) => (activeViewer = v),
      }),
    );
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
  hero.append(top, el("h1", "", titleText));
  $("#lib-main").replaceChildren(hero, tabHost, bodyHost, discussionHost);
  drawTab(tab);

  const infobox = $("#lib-infobox");
  if (type === "object") {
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
        ["3D", access.canView3d ? "Unlocked" : access.accessReason],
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
        ["3D", access.canView3d ? "Unlocked" : access.accessReason],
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
    renderLibraryHome(indexData, drawCrumbs, main, $("#lib-infobox"));
    const hash = location.hash.slice(1);
    if (hash)
      requestAnimationFrame(() =>
        document.getElementById(hash)?.scrollIntoView({ block: "start" }),
      );
    return;
  }
  main.replaceChildren(el("p", "lib-loading", "Loading entry…"));
  try {
    const res = await fetch(
      `/api/library/item/${encodeURIComponent(currentRoute.type)}/${encodeURIComponent(currentRoute.id)}`,
      { cache: "no-store" },
    );
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Entry not found.");
    if (serial !== routeSerial) return;
    renderEntity(json);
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
for (const btn of document.querySelectorAll("#lib-cat-filters button"))
  btn.onclick = () => {
    activeCat = btn.dataset.cat;
    for (const b of document.querySelectorAll("#lib-cat-filters button"))
      b.setAttribute("aria-pressed", String(b === btn));
    if (activeCat === "process" || activeCat === "teaching") {
      const anchor = activeCat === "process" ? "processes" : "curriculum";
      history.pushState(null, "", `/library#${anchor}`);
      loadRoute("/library");
      return;
    }
    if (currentRoute?.type === "floor") loadRoute(location.pathname);
    if (searchIn.value.trim()) searchIn.oninput();
  };

async function syncAccessUi() {
  try {
    const accRes = await fetch("/api/me/access", { cache: "no-store" });
    if (!accRes.ok) return;
    const acc = await accRes.json();
    const statusLink = $("#lib-status-link");
    if (statusLink) statusLink.hidden = !(acc.signedIn || acc.isAdmin);
    const authLink = $("#lib-account-link");
    if (authLink && acc.signedIn && acc.username) {
      authLink.textContent = acc.username;
      authLink.href = "/#enter";
    }
  } catch {
    // keep logged-out defaults
  }
}

async function boot() {
  bindAuthLinks(async () => {
    await syncAccessUi();
    await loadRoute(location.pathname);
  });
  const libFeedback = createFeedbackFlyout({
    source: "library",
    getContext: () => ({ page: location.pathname, title: document.title }),
    onTrigger: jumpToDiscussion,
  });
  libFeedback.setInWorld(true);
  fetch("/api/config", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => libFeedback.setEnabled(d?.platform?.feedbackEnabled !== false))
    .catch(() => libFeedback.setEnabled(true));
  mountSupportWidget({ onFeedback: () => libFeedback.open() });
  try {
    const [idxRes] = await Promise.all([
      fetch("/api/library/index", { cache: "no-store" }),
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
