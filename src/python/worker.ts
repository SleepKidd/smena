import { evaluate, type Dataset } from "./sandbox";

self.onmessage = async (
  event: MessageEvent<{ code: string; cases: Dataset[]; indexURL: string }>,
) => {
  const { code, cases, indexURL } = event.data;
  try {
    const url = new URL("pyodide.mjs", indexURL).href;
    const { loadPyodide } = (await import(
      /* @vite-ignore */ url
    )) as typeof import("pyodide");
    const py = await loadPyodide({
      indexURL,
      jsglobals: Object.freeze({}),
      enableRunUntilComplete: false,
    });
    // После загрузки не нужны ни сеть, ни браузерное хранилище.
    for (const name of [
      "fetch",
      "XMLHttpRequest",
      "WebSocket",
      "EventSource",
      "indexedDB",
      "caches",
      "BroadcastChannel",
      "Worker",
      "SharedWorker",
    ]) {
      Object.defineProperty(self, name, {
        value: undefined,
        configurable: false,
        writable: false,
      });
    }
    self.postMessage(evaluate(py, code, cases));
  } catch {
    self.postMessage({
      output: "",
      error:
        "Не удалось запустить Python. Проверь загрузку рабочей среды и попробуй ещё раз.",
      passed: 0,
      total: cases.length,
    });
  }
};
