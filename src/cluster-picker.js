// Reusable Cluster Picker modal triggered by clicking the website header
// logo/title or Visit buttons. Syncs live sectorClusters from /api/library/index
// so newly added industry clusters appear automatically.
import "./cluster-picker.css";
import { SECTOR_CLUSTER, SECTORS, visitPath } from "../core/visit-clusters.js";

const PLANNED = SECTORS.filter((sector) => sector.planned);

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

export function createClusterPicker() {
  let loaded = false;
  let liveClusters = [
    {
      ...SECTOR_CLUSTER,
      campusCount: 21,
      buildingCount: 340,
      floorCount: 489,
    },
  ];

  const dialog = el("dialog", "wt-cp-dialog");
  dialog.id = "cluster-picker-dialog";
  dialog.setAttribute("aria-labelledby", "wt-cp-title");

  const head = el("header", "wt-cp-head");
  const title = el("h2", "", "Choose an industry");
  title.id = "wt-cp-title";
  const closeBtn = el("button", "wt-cp-close", "×");
  closeBtn.type = "button";
  closeBtn.setAttribute("aria-label", "Close");
  closeBtn.onclick = () => dialog.close();
  head.append(title, closeBtn);

  const body = el("div", "wt-cp-grid");
  const foot = el("footer", "wt-cp-foot");
  const libAll = el("a", "wt-cp-link", "Browse the whole Library");
  libAll.href = "/library";
  foot.append(libAll);

  dialog.append(head, body, foot);
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });
  document.body.append(dialog);

  function render() {
    body.replaceChildren();
    for (const c of liveClusters) {
      const card = el("article", "wt-cp-card is-live");
      const top = el("div", "wt-cp-top");
      top.append(
        el("span", "wt-cp-code", c.code),
        el("span", "wt-cp-badge is-live", "Open"),
      );
      const stats = `${c.campusCount ?? 21} campuses, ${c.buildingCount ?? 340} buildings and ${c.floorCount ?? 489} floors`;
      const actions = el("div", "wt-cp-actions");
      const enterBtn = el("a", "wt-cp-btn is-primary", "Visit park");
      enterBtn.href =
        visitPath(c) + (location.pathname === "/" ? location.search : "");
      enterBtn.onclick = () => dialog.close();
      const libBtn = el("a", "wt-cp-btn", "Open Library");
      libBtn.href = `/library/cluster/${encodeURIComponent(c.slug)}`;
      actions.append(enterBtn, libBtn);
      card.append(top, el("h3", "", c.title), el("p", "", stats), actions);
      body.append(card);
    }
    for (const p of PLANNED) {
      if (liveClusters.some((c) => c.slug === p.slug || c.code === p.code))
        continue;
      const card = el("article", "wt-cp-card is-planned");
      const top = el("div", "wt-cp-top");
      top.append(
        el("span", "wt-cp-code", p.code),
        el("span", "wt-cp-badge", "Planned"),
      );
      const actions = el("div", "wt-cp-actions");
      const req = el("a", "wt-cp-btn is-ghost", "Ask for it");
      req.href = location.pathname === "/" ? "#contact" : "/#contact";
      req.onclick = () => dialog.close();
      actions.append(req);
      card.append(
        top,
        el("h3", "", p.title),
        el("p", "", p.description),
        actions,
      );
      body.append(card);
    }
  }

  async function sync() {
    if (loaded) return;
    loaded = true;
    try {
      const r = await fetch("/api/library/index", { cache: "no-cache" });
      if (!r.ok) return;
      const data = await r.json();
      if (Array.isArray(data?.sectorClusters) && data.sectorClusters.length) {
        liveClusters = data.sectorClusters;
        render();
      }
    } catch {
      // keep initial live cluster fallback
    }
  }

  render();

  return {
    open() {
      sync();
      if (!dialog.open) dialog.showModal();
    },
    close() {
      if (dialog.open) dialog.close();
    },
  };
}
