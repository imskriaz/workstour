// A car has reached another campus: the session is checked again before the
// visit goes on there, in the same page (request 214). A visitor whose
// session has ended is signed out instead.
export function checkedSession(api, controller) {
  return api(
    "session",
    undefined,
    AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]),
  );
}

// `current()` is the park and visitor now; `go(slug, session, ride)` builds
// the destination; `ended()` signs the visitor out.
export function createCampusArrival({ api, current, go, ended }) {
  let check;
  return {
    abort: () => check?.abort(),
    async arrive(slug, floorCode, { rideWith } = {}) {
      const { park, visitor } = current(),
        mine = new AbortController();
      check?.abort();
      check = mine;
      const stale = () => mine.signal.aborted || current().park !== park;
      try {
        let fresh;
        try {
          fresh = await checkedSession(api, mine);
          if (stale()) return;
          if (fresh.username !== visitor?.username)
            throw Object.assign(Error("Session changed"), { status: 401 });
        } catch (error) {
          if (stale()) return;
          if (error.status !== 401) throw error;
          ended();
          return;
        }
        await go(slug, fresh, { floorCode, rideWith });
      } finally {
        if (check === mine) check = undefined;
      }
    },
  };
}
