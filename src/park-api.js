export async function api(path, data, signal) {
  const r = await fetch(
    "/api/" + path,
    data !== undefined
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
          signal,
        }
      : { cache: "no-store", signal },
  );
  const json = await r.json();
  if (!r.ok) {
    const e = new Error(json.error || "Request unavailable");
    e.status = r.status;
    throw e;
  }
  return json;
}
