// Work that can wait for the browser to have nothing better to do, and no
// longer than `most` milliseconds. Safari has no idle callback of its own.
export const whenIdle = (work, most = 1200) =>
  window.requestIdleCallback
    ? requestIdleCallback(work, { timeout: most })
    : setTimeout(work, 60);
