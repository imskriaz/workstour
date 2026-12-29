// The framework everything else plugs into. It is deliberately small: three
// ideas, no dependencies, the same in the browser, on the server and in tests.
//
//   Services   Named parts with declared needs. The kernel starts them in
//              dependency order and stops them in reverse. A part asks for
//              what it needs instead of importing a global.
//   Events     Parts announce what happened; others listen. Neither knows
//              the other exists, so either can be replaced.
//   Registries Named collections of definitions (campuses, floor templates,
//              machine forms). Adding content is registering a definition,
//              checked when it is registered rather than when it breaks.

// A named, checked collection. `check(definition, id)` throws to refuse one.
export function createRegistry(kind, check = () => {}) {
  const items = new Map();
  return Object.freeze({
    kind,
    define(id, definition) {
      if (typeof id !== "string" || !/^[a-z][a-z0-9-]*$/.test(id))
        throw Error(
          `${kind} id must be lower-case words joined by hyphens: ${id}`,
        );
      if (items.has(id)) throw Error(`${kind} "${id}" is already defined`);
      try {
        check(definition, id);
      } catch (error) {
        throw Error(`${kind} "${id}" is not valid: ${error.message}`, {
          cause: error,
        });
      }
      items.set(id, Object.freeze({ ...definition, id }));
      return items.get(id);
    },
    get(id) {
      const found = items.get(id);
      if (!found)
        throw Error(
          `No ${kind} called "${id}". Known: ${[...items.keys()].join(", ") || "none"}`,
        );
      return found;
    },
    has: (id) => items.has(id),
    all: () => [...items.values()],
    ids: () => [...items.keys()],
  });
}

export function createKernel(config = {}) {
  const specs = new Map(),
    running = new Map(),
    listeners = new Map();
  let order = [],
    state = "idle";

  function on(event, listener) {
    if (!listeners.has(event)) listeners.set(event, new Set());
    listeners.get(event).add(listener);
    return () => listeners.get(event)?.delete(listener);
  }
  // One listener failing must not stop the others, or the part that spoke.
  function emit(event, payload) {
    for (const listener of [...(listeners.get(event) ?? [])]) {
      try {
        listener(payload);
      } catch (error) {
        if (event === "error") continue;
        emit("error", { during: event, error });
      }
    }
  }

  // Dependency order, with the chain named when something is missing or circular.
  function plan() {
    const sorted = [],
      done = new Set(),
      path = [];
    const visit = (name, wantedBy) => {
      if (done.has(name)) return;
      const spec = specs.get(name);
      if (!spec)
        throw Error(
          `Service "${wantedBy}" needs "${name}", which is not provided`,
        );
      if (path.includes(name))
        throw Error(
          `Services depend on each other in a circle: ${[...path.slice(path.indexOf(name)), name].join(" → ")}`,
        );
      path.push(name);
      for (const need of spec.needs) visit(need, name);
      path.pop();
      done.add(name);
      sorted.push(name);
    };
    for (const name of specs.keys()) visit(name, name);
    return sorted;
  }

  const kernel = {
    config,
    on,
    emit,
    get state() {
      return state;
    },
    get services() {
      return [...order];
    },
    // `create(needs, kernel)` returns the service. It may be async, and the
    // service may have start(), stop() and step(dt).
    provide(name, create, { needs = [] } = {}) {
      if (state !== "idle")
        throw Error(`Cannot add "${name}" after the kernel has started`);
      if (specs.has(name)) throw Error(`Service "${name}" is already provided`);
      specs.set(name, { create, needs });
      return kernel;
    },
    get(name) {
      if (!running.has(name))
        throw Error(
          specs.has(name)
            ? `Service "${name}" has not started`
            : `No service called "${name}"`,
        );
      return running.get(name);
    },
    async start() {
      if (state !== "idle") throw Error("The kernel has already been started");
      state = "starting";
      order = [];
      try {
        for (const name of plan()) {
          const { create, needs } = specs.get(name);
          const service =
            (await create(
              Object.fromEntries(needs.map((n) => [n, running.get(n)])),
              kernel,
            )) ?? {};
          await service.start?.();
          running.set(name, service);
          order.push(name);
          emit("service:started", { name });
        }
      } catch (error) {
        // Leave nothing half-running.
        await kernel.stop();
        throw error;
      }
      state = "running";
      emit("started", { services: [...order] });
      return kernel;
    },
    // Reverse order, and every service gets its chance even if one fails.
    async stop() {
      if (state === "stopped" || state === "idle") return;
      state = "stopping";
      const failures = [];
      for (const name of [...order].reverse()) {
        try {
          await running.get(name).stop?.();
        } catch (error) {
          failures.push({ name, error });
          emit("error", { during: "stop:" + name, error });
        }
        running.delete(name);
        emit("service:stopped", { name });
      }
      order = [];
      state = "stopped";
      emit("stopped", { failures });
    },
    // Advance every running service that has a step, in start order.
    step(dt) {
      if (state !== "running") return;
      for (const name of order) {
        const service = running.get(name);
        if (!service.step) continue;
        try {
          service.step(dt);
        } catch (error) {
          emit("error", { during: "step:" + name, error });
        }
      }
    },
  };
  return kernel;
}
