import type { Dataset, Result } from "./sandbox";

function start(code: string, cases: Dataset[], timeout: number) {
  let stop = () => {};
  const promise = new Promise<Result>((resolve) => {
    const finishError = (error: string) =>
      resolve({ output: "", error, passed: 0, total: cases.length });
    if (
      code.length > 32000 ||
      JSON.stringify(cases).length > 128000 ||
      !cases.length
    ) {
      finishError("Проверь размер программы и входные данные.");
      return;
    }
    let worker: Worker;
    try {
      worker = new Worker(new URL("./worker.ts", import.meta.url), {
        type: "module",
      });
    } catch {
      finishError(
        "Браузер не смог открыть среду Python. Обнови страницу и попробуй ещё раз.",
      );
      return;
    }
    let finished = false;
    const settle = (result: Result) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      worker.terminate();
      resolve(result);
    };
    const fail = (error: string) =>
      settle({ output: "", error, passed: 0, total: cases.length });
    const timer = setTimeout(
      () =>
        fail(
          "Время выполнения истекло. Проверь условие выхода из цикла и повтори запуск.",
        ),
      timeout,
    );
    stop = () => fail("Выполнение остановлено.");
    worker.onmessage = (event: MessageEvent<Result>) => settle(event.data);
    worker.onerror = () => fail("Не удалось загрузить Python. Повтори запуск.");
    worker.onmessageerror = () =>
      fail("Не удалось прочитать результат. Повтори запуск.");
    const indexURL = new URL(
      import.meta.env.BASE_URL + "pyodide/",
      location.href,
    ).href;
    worker.postMessage({ code, cases, indexURL });
  });
  return { promise, stop };
}

export function run(
  code: string,
  files: Record<string, string>,
  input: string,
  timeout = 15000,
) {
  return start(code, [{ files, input }], timeout);
}

export function check(
  code: string,
  cases: (Dataset & { expected: string })[],
  timeout = 15000,
) {
  return start(code, cases, timeout);
}
