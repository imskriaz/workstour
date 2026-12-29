// Read the small Markdown conventions used by the project records. Line numbers
// refer to the source file on either platform.
export function plain(value) {
  return value
    .replace(/<!--.*?-->/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\*\*|~~/g, "")
    .replace(/\x60/g, "")
    .replace(/^\*([^*]+)\*$/, "$1")
    .trim();
}

export function cells(line) {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split(/(?<!\\)\|/)
    .map((cell) => cell.replace(/\\\|/g, "|").trim());
}

export const isDivider = (row) =>
  row.length > 0 && row.every((cell) => /^:?-{3,}:?$/.test(cell));

// Starting at the exact header avoids mistaking a different table (or an old
// test baseline further down the same file) for the active record.
export function readTable(lines, path, header, errors) {
  const start = lines.findIndex(
    (line) =>
      line.trimStart().startsWith("|") &&
      cells(line).join("|") === header.join("|"),
  );
  const separator = cells(lines[start + 1] ?? "");
  if (
    start < 0 ||
    separator.length !== header.length ||
    !isDivider(separator)
  ) {
    errors.push(path + " is missing its " + header[0] + " table.");
    return [];
  }
  const rows = [];
  let end = start + 2;
  for (; end < lines.length && lines[end].trimStart().startsWith("|"); end++) {
    const values = cells(lines[end]);
    if (values.length !== header.length || values.some((value) => !value)) {
      errors.push(path + ":" + (end + 1) + " has an incomplete row.");
      continue;
    }
    rows.push({
      fields: Object.fromEntries(
        header.map((name, index) => [name, values[index]]),
      ),
      source: { path, line: end + 1 },
    });
  }
  if (header[0] === "#") {
    for (let i = end; i < lines.length && !/^#{1,3}\s/.test(lines[i]); i++) {
      if (/^\s*\|\s*\d+\s*\|/.test(lines[i])) {
        errors.push(path + ":" + (i + 1) + " is outside the request table.");
        break;
      }
    }
  }
  if (!rows.length)
    errors.push(path + " has no entries in its " + header[0] + " table.");
  return rows;
}

export function readPublicChecks(lines, path, errors) {
  const header = ["Check", "Date", "Result", "Local report"];
  return readTable(lines, path, header, errors).map(({ fields, source }) => ({
    check: plain(fields.Check),
    date: fields.Date,
    result: plain(fields.Result),
    report: plain(fields["Local report"]),
    source,
  }));
}

export const states = ["built", "partly", "in-progress", "queued", "recorded"];
