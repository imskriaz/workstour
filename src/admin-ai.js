// The admin works with draft values. Provider responses belong to that draft.
export function createAiAdmin({ api, fail, form }) {
  const byId = (id) => document.getElementById(id);
  const {
    aiEndpoint: endpoint,
    aiKey: key,
    aiModel: model,
    aiFallback: fallback,
    clearAiKey: removeKey,
  } = form.elements;
  const options = byId("ai-model-options");
  const optionsField = byId("ai-model-options-field");
  const modelField = byId("ai-model-field");
  const modelLabel = byId("ai-model-label");
  const removeField = byId("ai-remove-key");
  const savedState = byId("ai-connection-state");
  const actionState = byId("ai-action-state");
  const loadButton = byId("ai-load-models");
  const testButton = byId("ai-test-model");
  let locked = false;
  let active = null;
  let resultKind = "";

  function syncControls() {
    for (const control of [endpoint, model, options, fallback, removeKey])
      control.disabled = locked;
    key.disabled = locked || removeKey.checked;
    loadButton.disabled = testButton.disabled =
      locked || removeKey.checked || active !== null;
  }

  function showResult(kind = "", message = "") {
    resultKind = kind;
    actionState.hidden = !message;
    actionState.textContent = message;
  }

  function showOptions(models = []) {
    options.replaceChildren(
      ...models.map((id) => new Option(id, id)),
      new Option("Custom model ID", ""),
    );
    options.value = models.includes(model.value) ? model.value : "";
    optionsField.hidden = models.length === 0;
    modelField.hidden = Boolean(options.value);
    modelLabel.textContent = models.length ? "Custom model ID" : "AI model";
  }

  function providerChanged() {
    active = null;
    showOptions();
    showResult(
      "",
      removeKey.checked ? "Save settings to remove the saved key." : "",
    );
    syncControls();
  }

  function modelChanged() {
    if (active?.kind === "test") active = null;
    if (resultKind === "test") showResult();
    syncControls();
  }

  function draft() {
    return {
      aiEndpoint: endpoint.value.trim(),
      aiModel: model.value.trim(),
      ...(key.value.trim() &&
        !removeKey.checked && { aiKey: key.value.trim() }),
    };
  }

  async function check(kind) {
    if (locked || removeKey.checked || active || !endpoint.reportValidity())
      return;
    if (kind === "test" && !model.value.trim()) {
      showResult(kind, "Enter a model ID before testing.");
      model.focus();
      return;
    }
    const request = { kind };
    active = request;
    syncControls();
    showResult(kind, kind === "models" ? "Loading models…" : "Testing model…");
    try {
      const response = await api(`ai/${kind}`, draft());
      if (active !== request) return;
      if (kind === "models") {
        showOptions(response.models);
        showResult(
          kind,
          response.models.length
            ? "Models loaded. Choose a model or enter a custom ID."
            : "The provider returned no models. Enter a custom model ID.",
        );
      } else {
        showResult(kind, "Test passed. The provider returned a chat response.");
      }
    } catch (error) {
      if (active !== request) return;
      if (error.status === 401) return fail(error);
      showResult(kind, error.message);
    } finally {
      if (active === request) {
        active = null;
        syncControls();
      }
    }
  }

  for (const control of [endpoint, key])
    control.addEventListener("input", providerChanged);
  removeKey.addEventListener("change", providerChanged);
  model.addEventListener("input", modelChanged);
  options.addEventListener("change", () => {
    if (options.value) model.value = options.value;
    modelField.hidden = Boolean(options.value);
    if (!modelField.hidden) model.focus();
    modelChanged();
  });
  loadButton.addEventListener("click", () => check("models"));
  testButton.addEventListener("click", () => check("test"));

  function clear() {
    key.value = "";
    removeKey.checked = false;
    providerChanged();
  }

  return {
    clear,
    setLocked(value) {
      locked = value;
      syncControls();
    },
    update(settings, communication) {
      endpoint.value = settings.aiEndpoint || "";
      model.value = settings.aiModel || "";
      fallback.value = settings.aiFallback || "floor-notes";
      clear();
      removeField.hidden = !communication?.savedKey;
      key.placeholder = communication?.savedKey
        ? "Leave blank to keep saved key"
        : "Enter provider API key";
      savedState.textContent = communication?.savedKey
        ? "A key is saved. Enter a new key to replace it."
        : communication?.environmentKey
          ? "A server environment key is configured."
          : communication?.ai
            ? "AI is enabled without an API key."
            : "Saved settings use the selected fallback.";
      if (communication?.persistent === false)
        savedState.textContent += " Changes reset when the server stops.";
    },
    settings() {
      return {
        ...draft(),
        aiFallback: fallback.value,
        ...(removeKey.checked && { clearAiKey: true }),
      };
    },
  };
}
