// Single source of truth for the footer copyright year across pages.
export function syncFooterYear(root = document) {
  const year = String(new Date().getFullYear());
  for (const node of root.querySelectorAll("footer [data-copyright]")) {
    node.textContent = `© ${year} Works Tour`;
  }
  for (const node of root.querySelectorAll(
    "footer > span:not([data-copyright])",
  )) {
    if (/©\s*\d{4}\b/.test(node.textContent))
      node.textContent = node.textContent.replace(/©\s*\d{4}\b/, `© ${year}`);
  }
}
