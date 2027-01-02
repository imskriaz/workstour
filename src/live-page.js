// Keeps an open page up to date without a reload or a server restart.
//
// `watchData` asks the server now and then whether an answer has changed. The
// server names each answer with a tag, so an unchanged one costs a few bytes.
// `watchRelease` does the same for the page's own file, in the background.

const EVERY = Object.freeze({ data: 15_000, release: 60_000 });

const typing = () => {
  const at = document.activeElement;
  return Boolean(
    at?.matches?.("input:not([type=range]), textarea, select") ||
      at?.isContentEditable,
  );
};
// Nothing may move under a reader who is writing or has a dialog open.
export const occupied = () =>
  typing() || Boolean(document.querySelector("dialog[open]"));

function repeat(task, every, { now = false } = {}) {
  let busy = false;
  const turn = async () => {
    if (busy) return;
    busy = true;
    // A lost connection is no news: the next turn asks again.
    await task().catch(() => {});
    busy = false;
  };
  const timer = setInterval(turn, every);
  addEventListener("online", turn);
  document.addEventListener("visibilitychange", turn);
  if (now) turn();
  return () => {
    clearInterval(timer);
    removeEventListener("online", turn);
    document.removeEventListener("visibilitychange", turn);
  };
}

// Calls `changed(response)` whenever the answer at `url` changes. `url` may be
// a function, for a page whose subject changes; it returns null when there is
// nothing to follow. `tag` is that of the copy the page already shows.
export function watchData(
  url,
  changed,
  { tag = null, every = EVERY.data } = {},
) {
  let known = tag,
    followed = typeof url === "function" ? null : url;
  return repeat(
    async () => {
      if (document.hidden || occupied()) return;
      const at = typeof url === "function" ? url() : url;
      if (at !== followed) known = null;
      followed = at;
      if (!at) return;
      const answer = await fetch(at, { cache: "no-cache" });
      if (!answer.ok) return answer.body?.cancel();
      // An answer without a tag is compared as it is.
      const now = answer.headers.get("etag") ?? (await answer.clone().text()),
        first = known === null,
        same = now === known;
      if (first) known = now;
      // A visitor who began to write while the answer was under way keeps their
      // words: the same change is found again at the next turn.
      if (first || same || occupied()) return answer.body?.cancel();
      await changed(answer);
      // Only now is it on the page; one that could not be drawn is tried again.
      if (followed === at) known = now;
    },
    every,
    { now: true },
  );
}

// `page` is the address of this page's own file. A new version is taken while
// nobody is looking at the page, without a word; one being read stays as it is,
// and the next page opened is the new one anyway.
export function watchRelease(page) {
  // The development server replaces files by itself.
  if (import.meta.env?.DEV) return () => {};
  // The first answer, asked at once, is the version on screen.
  let known = null;
  return repeat(
    async () => {
      if (known && (!document.hidden || occupied())) return;
      const { ok, headers } = await fetch(page, {
          method: "HEAD",
          cache: "no-cache",
        }),
        now = headers.get("etag");
      if (!ok || !now) return;
      known ??= now;
      if (now !== known && document.hidden) location.reload();
    },
    EVERY.release,
    { now: true },
  );
}
