// The park's own desk, for the audits that start a park of their own: it
// signs in as that park's administrator and does what the administration page
// does. The audit parks keep their records in memory, so nothing outside the
// running server can reach them.
import { randomBytes } from "node:crypto";

// A password made up for this run. Give it to the server as
// PARK_ADMIN_PASSWORD.
export const deskPassword = () => randomBytes(9).toString("hex");

export async function parkDesk(origin, password) {
  async function ask(path, data, cookie) {
    const response = await fetch(`${origin}/api/admin/${path}`, {
        ...(data && { method: "POST", body: JSON.stringify(data) }),
        headers: { "Content-Type": "application/json", Cookie: cookie ?? "" },
      }),
      json = await response.json();
    if (!response.ok) throw Error(`${path}: ${json.error}`);
    return { json, cookie: response.headers.get("set-cookie")?.split(";")[0] };
  }
  const { cookie } = await ask("login", { password }),
    get = async (path) => (await ask(path, null, cookie)).json,
    post = async (path, data) => (await ask(path, data, cookie)).json;
  return {
    payments: async () => (await get("state")).payments,
    verify: (id) => post(`payments/${id}`, { verdict: "verified" }),
    coupon: (coupon) => post("coupons", { coupon }),
    reports: async () => (await get("presence/reports")).entries,
  };
}
