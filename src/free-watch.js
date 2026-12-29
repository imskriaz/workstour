// Every floor is free for a time after signing up. When that ends during a
// visit, the pass on the card becomes the visitor's own, as the server has it.
const MAX_WAIT = 2 ** 31 - 1; // the longest a browser timer holds, 24.8 days
const ASK_AGAIN = 60_000; // this device's clock runs ahead of the park's

// `current()` is who is visiting, `session()` asks the server for them, and
// `ended(visitor)` shows the pass that is left.
export function createFreeWatch({ current, session, ended }) {
  let timer = 0;
  function wait(ms) {
    clearTimeout(timer);
    timer = setTimeout(check, Math.min(Math.max(ms, 0), MAX_WAIT));
  }
  async function check() {
    const here = current();
    if (!here?.freeUntil) return;
    const left = Date.parse(here.freeUntil) - Date.now();
    if (left > 0) return wait(left);
    try {
      const fresh = await session();
      if (current() !== here || fresh.username !== here.username) return;
      if (fresh.freeUntil) return wait(ASK_AGAIN);
      here.grants.splice(0, here.grants.length, ...fresh.grants);
      delete here.freeUntil;
      ended(here);
    } catch (error) {
      // Signed out: the next door says so. No network: ask again shortly.
      if (error.status !== 401 && current() === here) wait(ASK_AGAIN);
    }
  }
  return { start: check, stop: () => clearTimeout(timer) };
}
