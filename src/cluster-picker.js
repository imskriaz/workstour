// Reusable Cluster Picker modal triggered by clicking the website header
// logo/title or Visit buttons. Syncs live sectorClusters from /api/library/index
// so newly added industry clusters appear automatically.
import "./cluster-picker.css";

export const PLANNED_CLUSTERS = [
  {
    code: "CL-02",
    slug: "food-beverage",
    title: "Food & Beverage",
    desc: "Clean-room processing, cold-chain bays, bottling lines and QA rooms.",
  },
  {
    code: "CL-03",
    slug: "pharmaceuticals",
    title: "Pharmaceuticals",
    desc: "GMP production suites, airlocks, granulation lines and stability labs.",
  },
  {
    code: "CL-04",
    slug: "custom",
    title: "Custom Sector Cluster",
    desc: "Request a dedicated digital twin cluster for your own industrial park.",
  },
];
const PLANNED = PLANNED_CLUSTERS;

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

export function createClusterPicker({ onEnterCluster } = {}) {
  let loaded = false;
  let liveClusters = [
    {
      slug: "textile-garment",
      code: "CL-01",
      title: "Textile & Garment",
      campusCount: 21,
      buildingCount: 340,
      floorCount: 489,
    },
  ];

  const dialog = el("dialog", "wt-cp-dialog");
  dialog.id = "cluster-picker-dialog";
  dialog.setAttribute("aria-labelledby", "wt-cp-title");

  const head = el("header", "wt-cp-head");
  const titleWrap = el("div");
  titleWrap.append(
    el("p", "wt-cp-kicker", "INDUSTRIAL CLUSTERS"),
    Object.assign(el("h2", "", "Choose a cluster"), { id: "wt-cp-title" }),
  );
  const closeBtn = el("button", "wt-cp-close", "×");
  closeBtn.type = "button";
  closeBtn.setAttribute("aria-label", "Close cluster picker");
  closeBtn.onclick = () => dialog.close();
  head.append(titleWrap, closeBtn);

  const body = el("div", "wt-cp-grid");
  const foot = el("footer", "wt-cp-foot");
  const libAll = el("a", "wt-cp-link", "Browse full Library →");
  libAll.href = "/library";
  foot.append(
    el(
      "span",
      "wt-cp-note",
      "Select a live cluster to enter 3D or explore its wiki.",
    ),
    libAll,
  );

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
        el(
          "span",
          "wt-cp-badge is-live",
          `Live · ${c.campusCount ?? 21} campuses`,
        ),
      );
      const stats = `${c.campusCount ?? 21} campuses · ${c.buildingCount ?? 340} buildings · ${c.floorCount ?? 489} floors`;
      const actions = el("div", "wt-cp-actions");
      const enterBtn = el("button", "wt-cp-btn is-primary", "Visit 3D");
      enterBtn.type = "button";
      enterBtn.onclick = () => {
        dialog.close();
        onEnterCluster?.(c.slug);
      };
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
      const req = el("a", "wt-cp-btn is-ghost", "Request cluster");
      req.href = location.pathname === "/" ? "#contact" : "/#contact";
      req.onclick = () => dialog.close();
      actions.append(req);
      card.append(top, el("h3", "", p.title), el("p", "", p.desc), actions);
      body.append(card);
    }
  }

  async function sync() {
    if (loaded) return;
    loaded = true;
    try {
      const r = await fetch("/api/library/index", { cache: "no-store" });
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
