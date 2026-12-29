// The campus the interface shows, as one object that a car's arrival can
// point at another campus. The parts of the interface hold this view and read
// the campus when they use it, so the park stays one page and one map
// (request 214).
export function liveSite(first) {
  let current = first;
  const view = new Proxy(
    {},
    {
      get: (_, key) => current[key],
      has: (_, key) => key in current,
      ownKeys: () => Reflect.ownKeys(current),
      getOwnPropertyDescriptor: (_, key) => {
        const own = Reflect.getOwnPropertyDescriptor(current, key);
        return own && { ...own, configurable: true };
      },
    },
  );
  return {
    view,
    get current() {
      return current;
    },
    set(next) {
      current = next;
    },
  };
}
